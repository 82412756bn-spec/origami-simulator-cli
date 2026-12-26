/**
 * Deliver Command (v2.59.0)
 *
 * `origami deliver <file.fold>` turns a FOLD file into **deliverables**:
 *
 *   <base>.animation.svg   single-file animated SVG (CSS @keyframes frame cycle)
 *   <base>.steps.svg       teaching step grid (N snapshots + labels)
 *   <base>.mp4             optional (--video): Playwright screenshots + FFmpeg
 *
 * Design notes / boundaries
 * -------------------------
 *   - Geometry correctness stays with `analyze` / `kawasaki` / `maekawa`.
 *     This command does NOT claim a pattern folds flat: it only runs
 *     FoldAnalyzer.validateFlatFoldability() and puts the numbers in the report.
 *   - The "single SVG code document" idea (CSS keyframes for motion, <text>
 *     for captions) is borrowed from Qwen-SVG's CodeVideo/CodeLanguage format
 *     (arXiv:2612.15631, 2026-12-09) — without the model: as of 2026-12-15
 *     QwenLM/Qwen-SVG released only a README + tech report, no weights/code.
 *   - Projection: isometric-ish (x, y - z*0.5), one shared bounding box across
 *     all frames so the sheet does not jitter between frames.
 *   - No network. `--video` is the only path touching Playwright + FFmpeg.
 *
 * Usage:
 *   origami deliver templates/birdBase.fold --output-dir ./out
 *   origami deliver out/crane.fold --frames 48 --steps 5 --duration 4
 *   origami deliver out/crane.fold --video --json
 */

'use strict';

const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawnSync } = require('child_process');

const { FoldAnalyzer } = require('../utils/fold-analyzer');

const DEFAULTS = {
  frames: 48,
  steps: 5,
  duration: 4,
  solver: 'kinematic',
  width: 640,
  height: 640,
  angle: 90,
};

const COLORS = { M: '#cc0000', V: '#0033cc', B: '#111111' };
const OTHER_COLOR = '#555555';

// ────────────────────────────────────────────────────────────────────────
// small helpers
// ────────────────────────────────────────────────────────────────────────

function fmt(n) {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? '0' : String(v);
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Isometric-ish projection: y shifts by -z * 0.5 (same as fold --animate). */
function projectVertex(v) {
  return [v[0] || 0, (v[1] || 0) - (v[2] || 0) * 0.5];
}

function boundsOfFrames(frames) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const f of frames) {
    for (const v of f.vertices_coords || []) {
      const [x, y] = projectVertex(v);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (!isFinite(minX)) return { minX: 0, maxX: 1, minY: 0, maxY: 1 };
  return { minX, maxX, minY, maxY };
}

/** Fit projected bounds into a rect {x,y,w,h}, preserving aspect ratio (centered). */
function makeTransform(bounds, rect) {
  const bw = Math.max(bounds.maxX - bounds.minX, 1e-6);
  const bh = Math.max(bounds.maxY - bounds.minY, 1e-6);
  const s = Math.min(rect.w / bw, rect.h / bh);
  const offX = rect.x + (rect.w - bw * s) / 2 - bounds.minX * s;
  const offY = rect.y + (rect.h - bh * s) / 2 - bounds.minY * s;
  return {
    scale: s,
    sx: (x) => offX + x * s,
    sy: (y) => offY + y * s,
  };
}

/** Draw one frame (faces → edges → vertices) with a given transform. */
function drawFrame(frame, tf, opts = {}) {
  const strokeW = opts.strokeWidth || 1.2;
  const faceFill = opts.faceFill || '#f2f4f7';
  const faceStroke = opts.faceStroke || '#cfd6df';
  const vertexRadius = opts.vertexRadius === undefined ? 1.6 : opts.vertexRadius;
  const verts = frame.vertices_coords || [];
  const proj = verts.map((v) => {
    const [x, y] = projectVertex(v);
    return [tf.sx(x), tf.sy(y)];
  });

  let out = '';

  for (const face of frame.faces_vertices || []) {
    if (!face || face.length < 3) continue;
    const pts = face
      .filter((i) => proj[i])
      .map((i) => `${fmt(proj[i][0])},${fmt(proj[i][1])}`)
      .join(' ');
    if (!pts) continue;
    out += `<polygon points="${pts}" fill="${faceFill}" fill-opacity="0.9" stroke="${faceStroke}" stroke-width="${fmt(strokeW * 0.5)}"/>\n`;
  }

  const ev = frame.edges_vertices || [];
  const ea = frame.edges_assignment || [];
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i] || [];
    const a = proj[e[0]];
    const b = proj[e[1]];
    if (!a || !b) continue;
    const as = ea[i] || 'B';
    const color = COLORS[as] || OTHER_COLOR;
    const sw = as === 'B' ? strokeW * 0.8 : strokeW;
    out += `<line x1="${fmt(a[0])}" y1="${fmt(a[1])}" x2="${fmt(b[0])}" y2="${fmt(b[1])}" stroke="${color}" stroke-width="${fmt(sw)}" stroke-linecap="round"/>\n`;
  }

  if (vertexRadius > 0) {
    for (const p of proj) {
      out += `<circle cx="${fmt(p[0])}" cy="${fmt(p[1])}" r="${fmt(vertexRadius)}" fill="#222222"/>\n`;
    }
  }

  return out;
}

/** Sample `steps` frame indices (evenly) out of N frames. Dedupes when N < steps. */
function pickStepIndices(frameCount, steps) {
  const n = Math.max(1, frameCount);
  const k = Math.max(1, steps);
  if (k === 1) return [n - 1];
  const seen = new Set();
  const idx = [];
  for (let j = 0; j < k; j++) {
    const i = Math.round((j * (n - 1)) / (k - 1));
    if (!seen.has(i)) {
      seen.add(i);
      idx.push(i);
    }
  }
  return idx;
}

// ────────────────────────────────────────────────────────────────────────
// animation SVG
// ────────────────────────────────────────────────────────────────────────

function buildAnimationSvg(frames, options = {}) {
  const width = options.width || DEFAULTS.width;
  const height = options.height || DEFAULTS.height;
  const duration = options.duration || DEFAULTS.duration;
  const title = options.title || 'origami fold animation';
  const n = frames.length;
  const headerH = 56;
  const footerH = 38;
  const padX = 20;

  const bounds = options.bounds || boundsOfFrames(frames);
  const rect = { x: padX, y: headerH, w: width - padX * 2, h: Math.max(40, height - headerH - footerH) };
  const tf = makeTransform(bounds, rect);

  // One cycle per frame: opacity=1 during [0, 1/N), 0 afterwards.
  const visiblePct = (100 / Math.max(n, 1)).toFixed(4);
  const keyframes = n > 1
    ? `@keyframes deliver-cycle { 0% { opacity: 1; } ${visiblePct}% { opacity: 0; } 100% { opacity: 0; } }`
    : '';
  const animRule = n > 1
    ? `.frame { opacity: 0; animation: deliver-cycle ${duration}s steps(1, end) infinite; }`
    : `.frame { opacity: 1; }`;

  const frameGroups = frames.map((frame, i) => {
    const pct = n > 1 ? Math.round((i * 100) / (n - 1)) : 100;
    const delay = n > 1 ? (i * duration / n).toFixed(4) : '0';
    const cls = `frame${i === n - 1 ? ' is-last' : ''}`;
    return (
      `<g class="${cls}" data-frame="${i}" data-percent="${pct}" style="animation-delay:${delay}s">\n` +
      drawFrame(frame, tf, { strokeWidth: 1.2 }) +
      `<text class="pct" x="${width - padX}" y="${height - footerH + 24}" text-anchor="end">${pct}%</text>\n` +
      `</g>`
    );
  }).join('\n');

  const legendY = height - footerH + 24;
  const legend =
    `<g class="legend">` +
    `<line x1="${padX}" y1="${legendY - 4}" x2="${padX + 22}" y2="${legendY - 4}" stroke="${COLORS.M}" stroke-width="2"/>` +
    `<text x="${padX + 28}" y="${legendY}" class="lg">M</text>` +
    `<line x1="${padX + 58}" y1="${legendY - 4}" x2="${padX + 80}" y2="${legendY - 4}" stroke="${COLORS.V}" stroke-width="2"/>` +
    `<text x="${padX + 86}" y="${legendY}" class="lg">V</text>` +
    `<line x1="${padX + 116}" y1="${legendY - 4}" x2="${padX + 138}" y2="${legendY - 4}" stroke="${COLORS.B}" stroke-width="2"/>` +
    `<text x="${padX + 144}" y="${legendY}" class="lg">B</text>` +
    `</g>`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="deliver-title deliver-desc">`,
    `<title id="deliver-title">${esc(title)}</title>`,
    `<desc id="deliver-desc">Animated folding sequence: ${n} frames, ${duration}s loop, generated by origami deliver.</desc>`,
    `<style>`,
    `.bg { fill: #ffffff; }`,
    `.t { font: 600 18px system-ui, -apple-system, "Segoe UI", sans-serif; fill: #1b2430; }`,
    `.sub { font: 12px system-ui, sans-serif; fill: #6b7684; }`,
    `.pct { font: 600 13px system-ui, sans-serif; fill: #4a5568; font-variant-numeric: tabular-nums; }`,
    `.lg { font: 12px system-ui, sans-serif; fill: #4a5568; }`,
    keyframes,
    animRule,
    `@media (prefers-reduced-motion: reduce) { .frame { animation: none; } .frame.is-last { opacity: 1; } }`,
    `</style>`,
    `<rect class="bg" x="0" y="0" width="${width}" height="${height}"/>`,
    `<text class="t" x="${padX}" y="34">${esc(title)}</text>`,
    `<text class="sub" x="${padX}" y="50">${n} frames · ${duration}s loop</text>`,
    legend,
    frameGroups,
    `</svg>`,
    '',
  ].join('\n');
}

// ────────────────────────────────────────────────────────────────────────
// teaching steps SVG
// ────────────────────────────────────────────────────────────────────────

function buildStepsSvg(frames, options = {}) {
  const steps = options.steps || DEFAULTS.steps;
  const title = options.title || '折叠步骤';
  const indices = options.stepIndices || pickStepIndices(frames.length, steps);
  const n = frames.length;

  const cols = Math.min(indices.length, indices.length <= 4 ? indices.length : 3);
  const rows = Math.ceil(indices.length / cols);
  const CELL = 280;
  const GAP = 16;
  const CAPTION = 26;
  const PAD = 20;
  const HEADER = 56;
  const width = PAD * 2 + cols * CELL + (cols - 1) * GAP;
  const height = HEADER + rows * (CELL + CAPTION) + (rows - 1) * GAP + PAD;

  const bounds = options.bounds || boundsOfFrames(frames);

  const cells = indices.map((frameIdx, j) => {
    const c = j % cols;
    const r = Math.floor(j / cols);
    const cx = PAD + c * (CELL + GAP);
    const cy = HEADER + r * (CELL + CAPTION + GAP);
    const tf = makeTransform(bounds, { x: cx + 10, y: cy + 10, w: CELL - 20, h: CELL - 20 });
    const pct = n > 1 ? Math.round((frameIdx * 100) / (n - 1)) : 100;
    return (
      `<g data-step="${j + 1}" data-frame="${frameIdx}">` +
      `<rect x="${cx}" y="${cy}" width="${CELL}" height="${CELL}" rx="10" fill="#ffffff" stroke="#d9dee6" stroke-width="1"/>` +
      drawFrame(frames[frameIdx], tf, { strokeWidth: 1.0, vertexRadius: 1.2 }) +
      `<text class="cap" x="${cx + CELL / 2}" y="${cy + CELL + 18}" text-anchor="middle">步骤 ${j + 1} · ${pct}%</text>` +
      `</g>`
    );
  }).join('\n');

  return {
    svg: [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="steps-title">`,
      `<title id="steps-title">${esc(title)} — 折叠步骤</title>`,
      `<desc>${indices.length} teaching steps sampled from ${n} frames, generated by origami deliver.</desc>`,
      `<style>`,
      `.t { font: 600 18px system-ui, -apple-system, "Segoe UI", sans-serif; fill: #1b2430; }`,
      `.cap { font: 13px system-ui, -apple-system, "Segoe UI", sans-serif; fill: #3b4656; }`,
      `</style>`,
      `<rect x="0" y="0" width="${width}" height="${height}" fill="#f6f8fa"/>`,
      `<text class="t" x="${PAD}" y="34">${esc(title)} — 折叠步骤</text>`,
      cells,
      `</svg>`,
      '',
    ].join('\n'),
    stepIndices: indices,
    width,
    height,
  };
}

/**
 * buildStepsMarkdown — 「分步解说稿」（文字；和 steps.svg 同一批 stepIndices 帧）
 * 每步写：折叠进度 %、折角（平均/最大）、已动折线数、本步新动的折线（边号+赋值+角度）。
 */
function buildStepsMarkdown(frames, options = {}) {
  const steps = options.steps || DEFAULTS.steps;
  const title = options.title || '折叠步骤';
  const indices = options.stepIndices || pickStepIndices(frames.length, steps);
  const n = frames.length;
  const f0 = frames[0] || {};
  const EA = f0.edges_assignment || [];
  const ang0 = f0.edges_foldAngle || [];

  // 目标折角（按赋值汇总）: M / V
  const byA = {};
  for (let i = 0; i < EA.length; i++) {
    const a = EA[i];
    if (a !== 'M' && a !== 'V') continue;
    (byA[a] = byA[a] || []).push(Math.round(ang0[i] || 0));
  }
  const angStr = Object.entries(byA)
    .map(([k, arr]) => `${k} ${arr.length} 条（${[...new Set(arr)].join('/')}°）`).join(' · ');
  const hist = {};
  for (const a of EA) hist[a] = (hist[a] || 0) + 1;
  const histStr = Object.entries(hist).map(([k, v]) => `${k} ${v}`).join(' · ');

  const lines = [];
  lines.push(`# ${title} — 折叠步骤（文字解说）`);
  lines.push('');
  lines.push(`- 顶点 ${(f0.vertices_coords || []).length} · 面 ${(f0.faces_vertices || []).length} · 边 ${EA.length}（${histStr}）`);
  lines.push(`- 目标折角：${angStr || '（无 M/V 折痕）'}`);
  lines.push(`- 取样：${n} 帧 → ${indices.length} 步（与 steps.svg 图解一一对应）`);
  lines.push('');

  let prev = new Set();
  indices.forEach((frameIdx, j) => {
    const fr = frames[frameIdx] || {};
    const zs = (fr.vertices_coords || []).map((p) => Math.abs(Number(p[2]) || 0));
    const zmax = zs.length ? Math.max(...zs) : 0;
    const moved = [];
    for (let i = 0; i < zs.length; i++) if (zs[i] > 1e-6) moved.push(i);
    const newOnes = moved.filter((i) => !prev.has(i));
    const pct = n > 1 ? Math.round((frameIdx * 100) / (n - 1)) : 100;

    lines.push(`## 步骤 ${j + 1} · ${pct}%（帧 ${frameIdx + 1}/${n}）`);
    lines.push(`- 折叠深度：max |z| = ${zmax.toFixed(3)}`);
    lines.push(`- 离开平面的顶点：${moved.length} / ${zs.length}`
      + (newOnes.length ? ` · 本步新增：${newOnes.map((i) => '#' + i).join(' ')}` : ''));
    lines.push('');
    prev = new Set(moved);
  });
  lines.push('> 说明：OrigamiSimulator 是「所有折线同时折」；这里的「步」是按折叠进度等分取样的教学切片（与 steps.svg 同批帧）。');
  lines.push('');
  return lines.join('\n');
}

// ────────────────────────────────────────────────────────────────────────
// folding frames (reuse the repo's simulators)
// ────────────────────────────────────────────────────────────────────────

function makeFrameFn(foldData, options = {}) {
  const solver = options.solver || DEFAULTS.solver;
  const angle = options.angle === undefined ? DEFAULTS.angle : options.angle;

  if (solver === 'spring-mass' || solver === 'spring-mass-cyclic') {
    const { SpringMassSolver } = require('../utils/spring-mass-solver');
    const sim = new SpringMassSolver(foldData, {
      foldAngle: angle,
      mountainUp: true,
      rootFace: 0,
      cyclic: solver === 'spring-mass-cyclic',
    });
    return (pct) => sim.simulate(pct);
  }

  if (solver !== 'kinematic') {
    throw new Error(`Invalid solver: ${solver} (valid: kinematic, spring-mass, spring-mass-cyclic)`);
  }

  const { FoldSimulator } = require('../utils/fold-simulator');
  const sim = new FoldSimulator(foldData, { angle, mountainUp: true, rootFace: 0 });
  return (pct) => sim.simulate(pct);
}

function buildFrames(foldData, options = {}) {
  const count = Math.max(1, options.frames || DEFAULTS.frames);
  const frameFn = makeFrameFn(foldData, options);
  const frames = [];
  for (let i = 0; i < count; i++) {
    const pct = count === 1 ? 1.0 : i / (count - 1);
    frames.push(frameFn(pct));
  }
  return frames;
}

// ────────────────────────────────────────────────────────────────────────
// optional mp4 (Playwright screenshots → FFmpeg)
// ────────────────────────────────────────────────────────────────────────

function buildVideoHtml(frames, options = {}) {
  const width = options.width || DEFAULTS.width;
  const height = options.height || DEFAULTS.height;
  const title = options.title || 'origami deliver';
  const bounds = options.bounds || boundsOfFrames(frames);
  const tf = makeTransform(bounds, { x: 20, y: 56, w: width - 40, h: height - 96 });

  const groups = frames.map((frame, i) => {
    const pct = frames.length > 1 ? Math.round((i * 100) / (frames.length - 1)) : 100;
    return (
      `<g class="vframe" id="vf-${i}" style="display:${i === 0 ? 'inline' : 'none'}">\n` +
      drawFrame(frame, tf, { strokeWidth: 1.2 }) +
      `\n<text x="${width - 20}" y="${height - 24}" text-anchor="end" font-family="system-ui,sans-serif" font-size="20" fill="#4a5568">${pct}%</text>\n` +
      `</g>`
    );
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="utf-8">
<title>origami deliver</title>
<style>html,body{margin:0;padding:0;background:#fff;overflow:hidden;}</style>
</head>
<body>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff"/>
<text x="20" y="34" font-family="system-ui,sans-serif" font-size="18" font-weight="600" fill="#1b2430">${esc(title)}</text>
${groups}
</svg>
<script>
window.showFrame = function (i) {
  var els = document.querySelectorAll('.vframe');
  for (var k = 0; k < els.length; k++) els[k].style.display = (k === i) ? 'inline' : 'none';
};
</script>
</body>
</html>`;
}

async function renderVideo(frames, options, outPath) {
  const { chromium } = require('playwright');
  const { spawnSync: run } = require('child_process');
  const width = options.width || DEFAULTS.width;
  const height = options.height || DEFAULTS.height;
  const duration = options.duration || DEFAULTS.duration;
  const html = buildVideoHtml(frames, options);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'origami-deliver-video-'));

  try {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      await page.setContent(html, { waitUntil: 'load' });
      for (let i = 0; i < frames.length; i++) {
        await page.evaluate((idx) => /** @type {any} */ (window).showFrame(idx), i);
        await page.screenshot({ path: path.join(tmp, `f_${String(i).padStart(4, '0')}.png`) });
      }
    } finally {
      await browser.close();
    }

    const fps = Math.max(1, Math.round(frames.length / duration));
    const args = [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-framerate', String(fps),
      '-i', path.join(tmp, 'f_%04d.png'),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2',
      outPath,
    ];
    const r = run('ffmpeg', args, { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`ffmpeg failed: ${(r.stderr || '').slice(0, 300)}`);
    return { path: outPath, fps, frames: frames.length };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// ────────────────────────────────────────────────────────────────────────
// one-shot input: intent / template / pattern → standard .fold + .svg
// (reuses the same generators as `origami generate`, so verification A–F runs)
// ────────────────────────────────────────────────────────────────────────

function generateInput(options, outputDir) {
  const { generatePattern, generateFromFoldData } = require('./generate');
  const { findTemplate, loadTemplateFold, transformTemplate } = require('../utils/template-transform');

  const genOpts = {
    outputDir,
    format: 'both',
    seed: options.seed !== undefined ? options.seed : undefined,
    thickness: options.thickness !== undefined ? options.thickness : undefined,
    // pattern-specific params (same names as `origami generate`)
    arms: options.arms,
    rings: options.rings,
    radius: options.radius,
    grid: options.grid,
    rows: options.rows,
    cols: options.cols,
    layers: options.layers,
    spikeHeight: options.spikeHeight,
    spikeCount: options.spikeCount,
    unitLength: options.unitLength,
    paperSize: options.paperSize,
    // generate's --width/--height are pattern dims; in deliver those names are
    // the canvas size — use --pattern-width/--pattern-height for generator dims.
    width: options.patternWidth,
    height: options.patternHeight,
  };

  if (options.pattern) {
    const res = generatePattern(options.pattern, genOpts);
    return {
      kind: 'pattern',
      name: res.pattern,
      foldData: res.foldData,
      foldPath: res.artifacts.fold,
      svgPath: res.artifacts.svg,
      verification: res.verification,
    };
  }

  if (options.intent) {
    const { loadFamilies, mapIntent } = require('../utils/intent-map');
    const families = loadFamilies();
    const mapped = mapIntent({
      family: options.intent,
      motif: options.motif,
      symmetry: options.symmetry !== undefined ? Number(options.symmetry) : undefined,
      rotation: options.rotation !== undefined ? Number(options.rotation) : undefined,
      scale: options.scale !== undefined ? Number(options.scale) : undefined,
    }, families);
    if (!mapped.ok) {
      throw new Error(`意图无法映射：${/** @type {any} */ (mapped).reason}（支持：${/** @type {any} */ (mapped).supported.join(', ')}）`);
    }
    const plan = mapped.plan;
    const loaded = loadTemplateFold({ id: plan.template, file: `${plan.template}.fold` });
    const base = loaded.foldData || loaded;
    const transformed = transformTemplate(base, {
      copies: plan.copies,
      rotate: plan.rotate,
      scale: plan.scale,
    });
    const res = generateFromFoldData(plan.template, transformed, genOpts);
    return {
      kind: 'intent',
      name: plan.template,
      plan,
      foldData: res.foldData,
      foldPath: res.artifacts.fold,
      svgPath: res.artifacts.svg,
      verification: res.verification,
    };
  }

  if (options.template) {
    const found = findTemplate(options.template);
    if (!found.template) {
      throw new Error(
        found.candidates.length > 1
          ? `模板名 "${options.template}" 匹配到多个：${found.candidates.join(', ')}`
          : `未知模板 "${options.template}"`
      );
    }
    const copies = options.copies !== undefined ? Number(options.copies) : 1;
    const rotate = options.rotate !== undefined ? Number(options.rotate) : 0;
    const scale = options.scale !== undefined ? Number(options.scale) : 1;
    const loaded = loadTemplateFold(found.template);
    const base = loaded.foldData || loaded;
    const transformed = transformTemplate(base, { copies, rotate, scale });
    const res = generateFromFoldData(found.template.id, transformed, genOpts);
    return {
      kind: 'template',
      name: found.template.id,
      foldData: res.foldData,
      foldPath: res.artifacts.fold,
      svgPath: res.artifacts.svg,
      verification: res.verification,
    };
  }

  return null;
}

// ────────────────────────────────────────────────────────────────────────
// orchestration
// ────────────────────────────────────────────────────────────────────────

/**
 * Build all deliverables from foldData.
 * @param {Object} foldData  parsed FOLD JSON
 * @param {string} fullPath  absolute input path (for report + default title)
 * @param {Object} options   CLI options
 * @returns {Promise<Object>} report
 */
/**
 * Build a local preview page (`<base>.preview.html`) that links the sibling
 * artifacts (crease pattern SVG, animation SVG, steps SVG, optional mp4).
 * Pure HTML + relative file links — no network, no external assets.
 */
function buildPreviewHtml(info) {
  const { title, validation, frames, steps, durationSeconds, solver, files, bytes } = info;
  const v = validation && !validation.error ? validation : null;

  const meta = [
    v ? `可平折必要条件 ${v.passCount}/${v.checkedVertices}（${v.passRate}）` : (validation && validation.error ? `校验错误: ${validation.error}` : '未校验'),
    `${frames} frames · ${steps} steps · ${durationSeconds}s · ${solver}`,
  ].map((t) => `<span class="pill">${esc(t)}</span>`).join('\n      ');

  const sections = [];

  if (files.animation) {
    sections.push(`<section class="card wide">
      <h2>折叠动画 <span class="hint">${esc(files.animation)}</span></h2>
      <object class="art" data="${esc(files.animation)}" type="image/svg+xml" aria-label="folding animation"></object>
      <p class="note">打不开动画时可直接打开文件：<a href="${esc(files.animation)}">${esc(files.animation)}</a></p>
    </section>`);
  }

  if (files.steps) {
    sections.push(`<section class="card wide">
      <h2>步骤教学图 <span class="hint">${esc(files.steps)}</span></h2>
      <img class="art" src="${esc(files.steps)}" alt="teaching steps">
    </section>`);
  }

  if (files.video) {
    sections.push(`<section class="card wide">
      <h2>折叠视频 <span class="hint">${esc(files.video)}</span></h2>
      <video class="art" controls preload="metadata" src="${esc(files.video)}"></video>
    </section>`);
  }

  if (files.crease) {
    sections.push(`<section class="card">
      <h2>折痕图 <span class="hint">${esc(files.crease)}</span></h2>
      <img class="art small" src="${esc(files.crease)}" alt="crease pattern">
    </section>`);
  }

  const list = Object.entries(files)
    .filter(([, f]) => Boolean(f))
    .map(([k, f]) => `<li><span class="k">${esc(k)}</span><a href="${esc(f)}">${esc(f)}</a><span class="sz">${bytes && bytes[k] ? `${bytes[k]} B` : ''}</span></li>`)
    .join('\n      ');

  sections.push(`<section class="card wide">
      <h2>文件</h2>
      <ul class="files">
      ${list}
      </ul>
    </section>`);

  return `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — origami deliver</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 28px 20px 48px; background: #f5f7fa; color: #1b2430;
         font: 15px/1.5 system-ui, -apple-system, "Segoe UI", "Noto Sans SC", sans-serif; }
  header { max-width: 1040px; margin: 0 auto 20px; }
  h1 { margin: 0 0 8px; font-size: 26px; letter-spacing: .2px; }
  .meta { display: flex; flex-wrap: wrap; gap: 8px; }
  .pill { background: #e8eef6; border: 1px solid #d5dfea; color: #3b4656;
          border-radius: 999px; padding: 3px 10px; font-size: 12px; }
  main { max-width: 1040px; margin: 0 auto; display: grid; gap: 16px;
         grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
  .card { background: #fff; border: 1px solid #dfe5ec; border-radius: 12px;
          padding: 14px 16px 16px; box-shadow: 0 1px 2px rgba(20,30,50,.04); }
  .card.wide { grid-column: 1 / -1; }
  h2 { margin: 0 0 10px; font-size: 15px; font-weight: 600; display: flex;
       align-items: baseline; gap: 8px; }
  .hint { font-weight: 400; color: #8491a4; font-size: 12px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .art { display: block; width: 100%; height: auto; border-radius: 8px; background: #fff;
         border: 1px solid #eef1f5; }
  .art.small { max-width: 520px; }
  object.art { height: 520px; }
  .note { margin: 8px 0 0; color: #6b7684; font-size: 12px; }
  .note a { color: #2456a6; }
  ul.files { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  ul.files li { display: flex; gap: 10px; align-items: baseline; font-size: 13px; }
  .k { width: 86px; color: #6b7684; }
  .sz { color: #8b96a6; font-variant-numeric: tabular-nums; font-size: 12px; }
  a { color: #1f4f9a; text-decoration: none; }
  a:hover { text-decoration: underline; }
  footer { max-width: 1040px; margin: 26px auto 0; color: #98a2b3; font-size: 12px; }
</style>
</head>
<body>
<header>
  <h1>${esc(title)}</h1>
  <div class="meta">
      ${meta}
  </div>
</header>
<main>
    ${sections.join('\n    ')}
</main>
<footer>generated by <code>origami deliver</code> · 本地预览页（相对路径引用同目录文件）</footer>
</body>
</html>
`;
}

async function deliverFold(foldData, fullPath, options = {}) {
  const outputDir = path.resolve(options.outputDir || './delivered');
  fs.mkdirSync(outputDir, { recursive: true });

  const base = path.basename(fullPath).replace(/\.fold$/i, '');
  const title = options.title || base;
  const frames = buildFrames(foldData, options);
  const bounds = boundsOfFrames(frames);

  // Validation report (informational — NOT a gate; see module header).
  let validation = null;
  try {
    const analyzer = new FoldAnalyzer(foldData);
    validation = analyzer.validateFlatFoldability();
  } catch (e) {
    validation = { error: e.message };
  }

  const animPath = path.join(outputDir, `${base}.animation.svg`);
  const animSvg = buildAnimationSvg(frames, {
    width: options.width,
    height: options.height,
    duration: options.duration,
    title,
    bounds,
  });
  fs.writeFileSync(animPath, animSvg, 'utf8');

  const stepsSvgRes = buildStepsSvg(frames, {
    steps: options.steps,
    title,
    bounds,
  });
  const stepsPath = path.join(outputDir, `${base}.steps.svg`);
  fs.writeFileSync(stepsPath, stepsSvgRes.svg, 'utf8');

  // 分步解说稿（文字；和 steps.svg 同批 stepIndices 帧）
  const stepsMd = buildStepsMarkdown(frames, { steps: options.steps, title, stepIndices: stepsSvgRes.stepIndices });
  const stepsMdPath = path.join(outputDir, `${base}.steps.md`);
  fs.writeFileSync(stepsMdPath, stepsMd, 'utf8');

  let videoPath = null;
  let videoInfo = null;
  let videoError = null;
  if (options.video) {
    videoPath = path.join(outputDir, `${base}.mp4`);
    try {
      videoInfo = await renderVideo(frames, Object.assign({}, options, { title }), videoPath);
    } catch (e) {
      videoError = e.message;
      videoPath = null;
      videoInfo = null;
    }
  }

  // Preview page: links the sibling files if they live in outputDir.
  const creasePath = path.join(outputDir, `${base}.svg`);
  const files = {
    crease: fs.existsSync(creasePath) ? path.basename(creasePath) : null,
    animation: path.basename(animPath),
    steps: path.basename(stepsPath),
    stepsMd: path.basename(stepsMdPath),
    video: videoPath ? path.basename(videoPath) : null,
  };
  const previewPath = path.join(outputDir, `${base}.preview.html`);
  const previewHtml = buildPreviewHtml({
    title,
    validation,
    frames: frames.length,
    steps: stepsSvgRes.stepIndices.length,
    durationSeconds: options.duration || DEFAULTS.duration,
    solver: options.solver || DEFAULTS.solver,
    files,
    bytes: {
      animation: Buffer.byteLength(animSvg, 'utf8'),
      steps: Buffer.byteLength(stepsSvgRes.svg, 'utf8'),
      video: videoPath ? fs.statSync(videoPath).size : null,
    },
  });
  fs.writeFileSync(previewPath, previewHtml, 'utf8');

  const report = {
    command: 'deliver',
    input: fullPath,
    outputDir,
    title,
    solver: options.solver || DEFAULTS.solver,
    frames: frames.length,
    steps: stepsSvgRes.stepIndices.length,
    stepIndices: stepsSvgRes.stepIndices,
    durationSeconds: options.duration || DEFAULTS.duration,
    validation: validation ? {
      totalVertices: validation.totalVertices,
      checkedVertices: validation.checkedVertices,
      skipped: validation.skipped,
      passCount: validation.passCount,
      failCount: validation.failCount,
      passRate: validation.passRate,
      ...(validation.error ? { error: validation.error } : {}),
    } : null,
    artifacts: {
      animation: animPath,
      steps: stepsPath,
      stepsMd: stepsMdPath,
      video: videoPath,
      preview: previewPath,
    },
    bytes: {
      animation: Buffer.byteLength(animSvg, 'utf8'),
      steps: Buffer.byteLength(stepsSvgRes.svg, 'utf8'),
      stepsMd: Buffer.byteLength(stepsMd, 'utf8'),
      video: videoPath ? fs.statSync(videoPath).size : null,
      preview: Buffer.byteLength(previewHtml, 'utf8'),
    },
    ...(videoInfo ? { video: videoInfo } : {}),
    ...(videoError ? { videoError } : {}),
  };

  return report;
}

// ────────────────────────────────────────────────────────────────────────
// CLI registration
// ────────────────────────────────────────────────────────────────────────

function registerDeliverCommand(program) {
  program
    .command('deliver [file]')
    .description('Turn a .fold (or an intent/template/pattern) into deliverables: animated SVG + teaching step grid (+ optional mp4)')
    .option('-o, --output-dir <path>', 'Output directory (default: ./delivered)')
    .option('--frames <n>', 'Animation frames (default: 48)', (v) => parseInt(v, 10), DEFAULTS.frames)
    .option('--steps <n>', 'Teaching steps (default: 5)', (v) => parseInt(v, 10), DEFAULTS.steps)
    .option('--duration <seconds>', 'Animation duration in seconds (default: 4)', (v) => parseFloat(v), DEFAULTS.duration)
    .option('--solver <solver>', 'Fold solver: kinematic | spring-mass | spring-mass-cyclic', DEFAULTS.solver)
    .option('--width <px>', 'Canvas width (default: 640)', (v) => parseInt(v, 10), DEFAULTS.width)
    .option('--height <px>', 'Canvas height (default: 640)', (v) => parseInt(v, 10), DEFAULTS.height)
    .option('--angle <degrees>', 'Fold angle in degrees (default: 90)', (v) => parseFloat(v), DEFAULTS.angle)
    .option('--title <text>', 'Title (default: input file basename)')
    // one-shot generation inputs — same generators as `origami generate`
    .option('--pattern <name>', 'Generate from a built-in pattern (same names as `origami generate`)')
    .option('--template <id>', 'Generate from a template in templates/')
    .option('--intent <family>', 'Generate from an intent family (base|origami|tessellation|pleat|kirigami|popup|...)')
    .option('--motif <name>', 'Intent mode: pick a specific motif within the family')
    .option('--symmetry <n>', 'Intent mode: symmetry order')
    .option('--copies <n>', 'Template mode: rotated copies (1-64)')
    .option('--rotate <deg>', 'Template mode: rotation step in degrees')
    .option('--scale <s>', 'Template mode: overall scale factor')
    .option('--seed <n>', 'Generate: random seed (default 42)')
    .option('--thickness <mm>', 'Generate: paper thickness in mm (default 1.0)')
    // pattern-specific generator params (mirror `origami generate`)
    .option('--arms <n>', 'Pattern option: star/radial arms')
    .option('--rings <n>', 'Pattern option: star concentric rings')
    .option('--radius <n>', 'Pattern option: star/radial/modular outer radius')
    .option('--grid <n>', 'Pattern option: crane/fish/tiger crease grid resolution')
    .option('--rows <n>', 'Pattern option: miura rows')
    .option('--cols <n>', 'Pattern option: miura columns')
    .option('--layers <n>', 'Pattern option: radial spike rings')
    .option('--spike-height <n>', 'Pattern option: radial spike height')
    .option('--spike-count <n>', 'Pattern option: modular spikes')
    .option('--unit-length <n>', 'Pattern option: modular unit length')
    .option('--paper-size <n>', 'Pattern option: unit paper edge length')
    .option('--pattern-width <n>', 'Pattern option: generator width (maps to the pattern size param)')
    .option('--pattern-height <n>', 'Pattern option: generator height (maps to the pattern size param)')
    .option('--video', 'Also render an mp4 (Playwright screenshots + FFmpeg)')
    .option('--json', 'Print machine-readable report as JSON')
    .option('-q, --quiet', 'Print only the output paths')
    .addHelpText('after', `
Inputs (pick one):
  <file.fold>                      deliver an existing FOLD file
  --pattern <name>                 built-in generator (star|crane|fish|miura|tiger|radial|modular|unit)
  --template <id>                  template mode (--copies/--rotate/--scale)
  --intent <family>                intent mode (--motif/--symmetry)

Examples:
  origami deliver out/crane.fold --output-dir ./delivered
  origami deliver --pattern crane --video --output-dir ./delivered
  origami deliver --intent tessellation --symmetry 6 --output-dir ./delivered
`)
    .action(async (file, options) => {
      const genFlags = ['pattern', 'intent', 'template'].filter((k) => options[k] !== undefined);
      if (file && genFlags.length > 0) {
        console.error('❌ 同时给了 <file> 和 --pattern/--intent/--template —— 二选一');
        process.exit(1);
      }
      if (!file && genFlags.length === 0) {
        console.error('❌ 缺少输入：给一个 .fold 文件，或 --pattern / --intent / --template');
        process.exit(1);
      }
      if (genFlags.length > 1) {
        console.error(`❌ --${genFlags.join(' --')} 互斥 —— 一次只给一种生成输入`);
        process.exit(1);
      }

      const outputDir = path.resolve(options.outputDir || './delivered');
      let fullPath;
      let foldData;
      let source = null;

      if (genFlags.length === 1) {
        try {
          source = generateInput(options, outputDir);
        } catch (e) {
          console.error(`❌ ${e.message}`);
          if (options.debug) console.error(e.stack);
          process.exit(1);
        }
        foldData = source.foldData;
        fullPath = source.foldPath;
      } else {
        fullPath = path.resolve(file);

        if (!fs.existsSync(fullPath)) {
          console.error(`❌ File not found: ${file}`);
          process.exit(1);
        }
        if (path.extname(fullPath).toLowerCase() !== '.fold') {
          console.error(`❌ Unsupported file format: ${path.extname(fullPath) || '(none)'}`);
          console.error('   Supported: .fold');
          process.exit(1);
        }

        try {
          foldData = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        } catch (e) {
          console.error(`❌ Failed to parse FOLD JSON: ${e.message}`);
          if (options.debug) console.error(e.stack);
          process.exit(1);
        }
        if (!Array.isArray(foldData.vertices_coords) || !Array.isArray(foldData.edges_vertices)) {
          console.error('❌ Not a FOLD file: missing vertices_coords / edges_vertices');
          process.exit(1);
        }
      }

      let report;
      try {
        report = await deliverFold(foldData, fullPath, options);
      } catch (e) {
        console.error(`❌ ${e.message}`);
        if (options.debug) console.error(e.stack);
        process.exit(1);
      }

      if (source) {
        report.source = {
          kind: source.kind,
          name: source.name,
          artifacts: { fold: source.foldPath, svg: source.svgPath },
          verification: source.verification,
          ...(source.plan ? { plan: source.plan } : {}),
        };
      }

      if (options.json) {
        console.log(JSON.stringify(report, null, 2));
      } else if (options.quiet) {
        if (report.source) {
          console.log(report.source.artifacts.fold);
          console.log(report.source.artifacts.svg);
        }
        console.log(report.artifacts.animation);
        console.log(report.artifacts.steps);
        if (report.artifacts.video) console.log(report.artifacts.video);
        console.log(report.artifacts.preview);
      } else {
        const v = report.validation;
        console.log(`📦 deliver — ${path.basename(report.input)}`);
        if (report.source) {
          console.log(`   来源: ${report.source.kind} · ${report.source.name}`);
          console.log(`   标准文件: fold=${report.source.artifacts.fold}`);
          console.log(`             svg=${report.source.artifacts.svg}`);
        }
        if (v && !v.error) {
          console.log(`   可平折必要条件: ${v.passCount}/${v.checkedVertices} 个顶点通过 (${v.passRate})`);
        }
        console.log(`   ${report.frames} frames · ${report.steps} steps · ${report.solver} · ${report.durationSeconds}s`);
        console.log(`   🎬 animation SVG: ${report.artifacts.animation}  (${report.bytes.animation} B)`);
        console.log(`   🧭 steps SVG:     ${report.artifacts.steps}  (${report.bytes.steps} B)`);
        if (report.artifacts.video) {
          console.log(`   🎞️  video MP4:     ${report.artifacts.video}  (${report.bytes.video} B, ${report.video.fps} fps)`);
        } else if (report.videoError) {
          console.error(`   ⚠️  video failed: ${report.videoError}`);
        }
        console.log(`   🖼️  preview HTML:  ${report.artifacts.preview}  (${report.bytes.preview} B)`);
      }

      if (report.videoError) process.exitCode = 1;
    });
}

module.exports = {
  registerDeliverCommand,
  deliverFold,
  generateInput,
  buildPreviewHtml,
  buildAnimationSvg,
  buildStepsSvg,
  buildStepsMarkdown,
  buildFrames,
  buildVideoHtml,
  pickStepIndices,
  boundsOfFrames,
  makeTransform,
  DEFAULTS,
};
