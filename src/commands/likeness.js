/**
 * likeness — 「像不像」验收（2026-12-16）
 *
 *   origami likeness <model.fold | image.png> --reference <ref.png> [--json]
 *
 * 1) model 是 .fold 时：本地 FoldSimulator 折到 --percent（默认 1.0）→
 *    CommercialRenderer 渲染一张 PNG（临时文件）
 *    model 是图片时：直接用（跳过折叠/渲染）
 * 2) 两张图各自：按边缘均值估背景 → 二值化 → 取最大连通域 → 裁 bbox → 归一 48×48
 * 3) 8 种旋转/镜像里取 Dice 最大 = 「像不像」分数（0..1）
 * 4) score ≥ --min-score（默认 0.55）→ PASS（exit 0），否则 FAIL（exit 1）
 *
 * ⚠️ 这只是「剪影相似」的可执行代理指标；不是人眼审美判定，也不看内部细节。
 */
'use strict';

const path = require('path');
const fs = require('fs');
const os = require('os');

const { FoldSimulator } = require('../utils/fold-simulator');
const { CommercialRenderer } = require('../utils/commercial-renderer');
const {
  rgbaToMask, silhouetteMask, largestComponent, normalizeMask, bestDice, chamferDistance, aspectPenalty,
} = require('../utils/likeness');

const SIZE = 48;

const IMG_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function mimeFor(p) {
  const e = path.extname(p).toLowerCase();
  if (e === '.jpg' || e === '.jpeg') return 'image/jpeg';
  if (e === '.webp') return 'image/webp';
  return 'image/png';
}

async function loadImageRGBA(page, imgPath, maxDim = 120) {
  const b64 = fs.readFileSync(imgPath).toString('base64');
  const dataUrl = `data:${mimeFor(imgPath)};base64,${b64}`;
  return page.evaluate(async ({ dataUrl, maxDim }) => {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    return { w, h, data: Array.from(d) };
  }, { dataUrl, maxDim });
}

function toGrid(rgbaInfo) {
  const { w, h, data } = rgbaInfo;
  let mask = silhouetteMask(data, w, h);
  mask = largestComponent(mask, w, h);
  return normalizeMask(mask, w, h, SIZE);
}

async function renderFoldedModel(foldPath, outPng, options = {}) {
  const fold = JSON.parse(fs.readFileSync(foldPath, 'utf8'));
  const pct = options.percent === undefined ? 1.0 : Number(options.percent);
  const sim = new FoldSimulator(fold, { angle: 90, mountainUp: true, rootFace: 0 });
  const folded = sim.simulate(pct);
  const r = new CommercialRenderer({
    width: Number(options.width) || 480,
    height: Number(options.height) || 360,
    material: 'cardboard',
    hdri: 'studio',
    angle: '45',
    format: 'png',
    outputPath: outPng,
  });
  const res = await r.render(folded);
  if (!res || !res.success) throw new Error((res && res.error) || 'render failed');
  return outPng;
}

async function computeLikeness(modelPath, referencePath, options = {}) {
  const { chromium } = require('playwright');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'origami-likeness-'));

  let modelImage = modelPath;
  try {
    if (path.extname(modelPath).toLowerCase() === '.fold') {
      modelImage = path.join(tmpDir, 'model.png');
      await renderFoldedModel(modelPath, modelImage, options);
    }
    if (options.saveRender) {
      fs.copyFileSync(modelImage, options.saveRender);
    }

    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 400, height: 300 } });

      // helper page for both images
      await page.setContent('<!doctype html><html><body></body></html>');
      const mInfo = await loadImageRGBA(page, modelImage);
      const rInfo = await loadImageRGBA(page, referencePath);

      const mg = toGrid(mInfo);
      const rg = toGrid(rInfo);
      const best = bestDice(mg.grid, rg.grid, SIZE);
      // aspect penalty: shape 高了/宽了就不像 → score = dice × sqrt(min/max aspect)
      const ap = aspectPenalty(mg.aspect, rg.aspect);
      const similarity = best.score * ap;

      return {
        ok: true,
        model: modelPath,
        reference: referencePath,
        modelImage,
        similarity: Number(similarity.toFixed(4)),
        silhouetteDice: Number(best.score.toFixed(4)),
        chamferDistance: Number((chamferDistance(mg.grid, rg.grid, SIZE) || 0).toFixed(2)),
        aspectPenalty: Number(ap.toFixed(3)),
        rotation: best.rotation,
        mirrored: best.mirrored,
        modelAspect: Number(mg.aspect.toFixed(3)),
        referenceAspect: Number(rg.aspect.toFixed(3)),
        ...(mg.empty ? { modelEmpty: true } : {}),
        ...(rg.empty ? { referenceEmpty: true } : {}),
      };
    } finally {
      await browser.close();
    }
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) { /* ignore */ }
  }
}

function registerLikenessCommand(program) {
  program
    .command('likeness')
    .description('「像不像」验收：折后模型渲染 vs 参考图的剪影相似度 (Dice, best of 8 transforms)')
    .argument('<model>', '.fold 或图片(png/jpg/webp)')
    .requiredOption('-r, --reference <image>', '参考图 (png/jpg/webp)')
    .option('--percent <pct>', 'fold percent for model rendering (default 1.0)', '1')
    .option('--width <px>', 'render width (default 480)', '480')
    .option('--height <px>', 'render height (default 360)', '360')
    .option('--min-score <n>', 'PASS threshold for silhouette similarity (default 0.55)', '0.55')
    .option('--save-render <path>', 'copy the rendered model image here')
    .option('--json', 'Output JSON report')
    .action(async (model, options) => {
      const modelPath = path.resolve(model);
      const refPath = path.resolve(options.reference);
      if (!fs.existsSync(modelPath)) { console.error(`❌ model not found: ${modelPath}`); process.exit(1); }
      if (!fs.existsSync(refPath)) { console.error(`❌ reference not found: ${refPath}`); process.exit(1); }
      if (!IMG_EXT.has(path.extname(refPath).toLowerCase())) {
        console.error(`❌ reference must be an image (png/jpg/webp): ${refPath}`);
        process.exit(1);
      }
      const mext = path.extname(modelPath).toLowerCase();
      if (mext !== '.fold' && !IMG_EXT.has(mext)) {
        console.error(`❌ model must be .fold or an image: ${modelPath}`);
        process.exit(1);
      }

      let r;
      try {
        r = await computeLikeness(modelPath, refPath, options);
      } catch (e) {
        console.error(`❌ likeness error: ${e.message}`);
        process.exit(1);
      }

      const minScore = Number(options.minScore);
      const passed = r.similarity >= minScore;
      r.minScore = minScore;
      r.passed = passed;

      if (options.json) {
        console.log(JSON.stringify(r, null, 2));
      } else {
        console.log(`🔍 likeness — ${path.basename(modelPath)} vs ${path.basename(refPath)}`);
        console.log(`   similarity (silhouette dice): ${r.similarity}   (best rotation ${r.rotation}°, mirrored=${r.mirrored})`);
        console.log(`   aspect model/ref: ${r.modelAspect} / ${r.referenceAspect}`);
        console.log(`   ${passed ? '✅ PASS' : '❌ FAIL'}  (threshold ${minScore})`);
        if (r.modelEmpty) console.log('   ⚠️ model silhouette is empty');
        if (r.referenceEmpty) console.log('   ⚠️ reference silhouette is empty');
      }
      if (!passed) process.exitCode = 1;
    });
}

module.exports = { registerLikenessCommand, computeLikeness };
