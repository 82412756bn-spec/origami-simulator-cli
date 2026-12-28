/**
 * pipeline — 一条命令跑完「验证管线」(2026-12-18, 船长)
 *
 *   origami pipeline <file.fold> [--output-dir DIR] [--json]
 *   origami pipeline --pattern crane --output-dir DIR
 *
 * 门（gate）序列：
 *   G1 input    — 读/生成 FOLD
 *   G2 analyze  — validateFlatFoldability()（Kawasaki+Maekawa 逐顶点）: failCount === 0
 *   G3 kawasaki — strictKawasaki(): outOfTolerance === 0
 *   G4 maekawa  — analyzeMaekawa(): outOfTolerance === 0
 *   G5 faces    — faces↔edges 一致性（D2）：无 missing 边、无退化面
 *   G5b overlap — detectFaceOverlaps(): 两两面片重叠检测（Sutherland-Hodgman）
 *   G5c faceOrders — analyzeFaceOrders(): faceOrders 自洽（格式 + 无自指/矛盾/环）；无则 N/A
 *   G6 deliver  — deliverFold(): 产出 animation.svg / steps.svg / preview.html 非空
 *
 * 全部通过 → verdict PASS (exit 0)；任一 FAIL → exit 1。
 * 注意：这些是「必要条件」门，不等于「像不像」验收（见 docs/VERIFICATION-BOUNDARIES.md）。
 */
'use strict';

const path = require('path');
const fs = require('fs');

const { FoldAnalyzer } = require('../utils/fold-analyzer');
const { detectFaceOverlaps } = require('../utils/face-overlap');
const { analyzeFaceOrders } = require('../utils/face-orders');
const { generatePattern } = require('./generate');
const { deliverFold, buildFrames } = require('./deliver');
const { solveAssignment, applyAssignment } = require('../boxpleat/assignment');
const { computeFaceOrders } = require('../solver/defox');
const { findFlatFoldableAssignment } = require('../solver/global-flatfold');
const { importCreaseFile } = require('../utils/crease-import');
const { normalizeFaces } = require('../utils/normalize-faces');
const { generateWebGLHTML } = require('./fold-webgl');


/** 读 pipeline 的输入：`.fold` 直接 JSON.parse；`.svg` / `.cp` 走 crease-import（G-INPUT） */
function loadPipelineInput(filePath) {
  const text = fs.readFileSync(filePath, 'utf8');
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.svg' || ext === '.cp') {
    const r = importCreaseFile(filePath, text, {});
    if (!r.ok) throw new Error(`import failed: ${((/** @type {any} */ (r)).errors || []).join('; ')}`);
    return { foldData: r.foldData, imported: { from: ext.slice(1), stats: r.stats } };
  }
  return { foldData: JSON.parse(text), imported: null };
}


/** derive "curved crease pattern" from geometry (not from a flag):
 *  count degree-2 vertices whose turn angle > 5° — a straight polyline has 0 such turns */
function detectCurved(foldData, minTurns = 3, turnDegThresh = 5) {
  const V = foldData.vertices_coords || [];
  const E = foldData.edges_vertices || [];
  const adj = new Map();
  for (let i = 0; i < V.length; i++) adj.set(i, []);
  for (const [a, b] of E) { if (!adj.has(a) || !adj.has(b)) continue; adj.get(a).push(b); adj.get(b).push(a); }
  let turns = 0;
  for (const [v, nb] of adj.entries()) {
    if (nb.length !== 2) continue;
    const [a, b] = nb;
    const va = [V[a][0] - V[v][0], V[a][1] - V[v][1]];
    const vb = [V[b][0] - V[v][0], V[b][1] - V[v][1]];
    const la = Math.hypot(va[0], va[1]) || 1e-12, lb = Math.hypot(vb[0], vb[1]) || 1e-12;
    const cos = Math.max(-1, Math.min(1, (va[0] * vb[0] + va[1] * vb[1]) / (la * lb)));
    const turn = 180 - Math.acos(cos) * 180 / Math.PI;
    if (turn > turnDegThresh) turns++;
  }
  return { curved: turns >= minTurns, turns };
}

function gate(name, ok, detail) {
  return { name, ok: !!ok, detail };
}

async function runPipeline(foldData, inputPath, options = {}) {
  const outputDir = path.resolve(options.outputDir || './pipeline-out');
  fs.mkdirSync(outputDir, { recursive: true });

  // faces 一致性修复（官方 SVG 转换产物常见：面含相邻重复顶点 / 面边不在 edges_vertices）
  const nf = normalizeFaces(foldData);
  let facesNormalized = null;
  if (nf.changed) { foldData = nf.foldData; facesNormalized = nf.report; }

  // 可选的「接线」：--auto-solve → 先 solve-mv（M/V 赋值）→ 再 layer-order（faceOrders），
  // 然后把结果交给后面的门（G2–G4 会看到赋值后；G5c 会看到 faceOrders）。
  let autoSolve = null;
  if (options.autoSolve) {
    const mv = solveAssignment(foldData, { relaxUnsatisfiable: true });
    if (mv.feasible) foldData = applyAssignment(foldData, mv);
    let fo = computeFaceOrders(foldData, { limit: 1 });
    let search = null;
    if (!fo.ok && options.search) {
      // --search：solve-mv 的首解不一定全局可平折 → 在本地合法 M/V 赋值里再找（G-SOLVER-GLOBAL）
      const s = findFlatFoldableAssignment(foldData, { limitSolutions: 200, timeLimitMs: 30000 });
      if (s.ok) {
        foldData = s.foldData;
        fo = { ok: true, faceOrders: s.faceOrders };
        search = { ok: true, tried: s.tried };
      } else {
        search = { ok: false, tried: s.tried, reason: /** @type {any} */ (s).reason };
      }
    }
    // fo.ok ≠ 自洽：DEFOX 的 FO 是「pair 关系」（符号由 Ff 定），可能有环（square-twist 实测）
    // → 用 analyzeFaceOrders 复核；不自洽就当没拿到 FO（不要把它塞给 G5c）
    if (fo.ok) {
      const chk = analyzeFaceOrders(fo.faceOrders, (foldData.faces_vertices || []).length);
      if (chk.invalid > 0 || chk.self > 0 || chk.conflict > 0 || chk.cycle) {
        fo = { ok: false, stage: 'validate', error: `inconsistent faceOrders (cycle=${chk.cycle} conflict=${chk.conflict} self=${chk.self} invalid=${chk.invalid})` };
      }
    }
    if (fo.ok) foldData = { ...foldData, faceOrders: fo.faceOrders };
    autoSolve = {
      mv: { feasible: mv.feasible, reason: mv.reason, assigned: mv.stats.edgesAssigned, total: mv.stats.edgesTotal },
      faceOrders: fo.ok
        ? { ok: true, count: fo.faceOrders.length }
        : { ok: false, stage: /** @type {any} */ (fo).stage, error: /** @type {any} */ (fo).error },
      ...(search ? { search } : {}),
    };
  }

  const analyzer = new FoldAnalyzer(foldData);
  const curveInfo = detectCurved(foldData);
  const curved = curveInfo.curved;

  const v = analyzer.validateFlatFoldability();
  const vOk = curved ? true : (v && v.failCount === 0); // checkedVertices 0 → detail 里写 N/A；curved 不适用

  const k = analyzer.strictKawasaki(5);
  const kOk = curved ? true : (k && k.outOfTolerance === 0);

  const m = analyzer.analyzeMaekawa(5);
  const mOk = curved ? true : (m && m.outOfTolerance === 0);

  let deliver = null;
  let deliverError = null;
  try {
    deliver = await deliverFold(foldData, inputPath, {
      outputDir,
      frames: options.frames || 12,
      steps: options.steps || 3,
      ...(options.video ? { video: true } : {}),
    });
  } catch (e) {
    deliverError = e.message;
  }

  // 可选：3D（Three.js / webgl）输出 —— G-OUTPUT-FOLD 的三段串联出口
  let three = null;
  let threeError = null;
  if (options.three) {
    try {
      const framesArr = buildFrames(foldData, { frames: options.frames || 12 });
      const html = generateWebGLHTML({ ...foldData, frames: framesArr }, {
        frames: true, autoFold: true, width: 800, height: 600, bg: '#1a1a2e', wireframe: false,
      });
      three = path.join(outputDir, `${path.basename(inputPath).replace(/\.[^.]+$/, '')}.3d.html`);
      fs.writeFileSync(three, html, 'utf8');
    } catch (e) {
      threeError = e.message;
    }
  }

  // G5 faces↔edges 一致性（D2）：每个 face 的边须在 edges_vertices 中，且无 <3 顶点的退化面
  const fVs = (foldData.vertices_coords || []).length;
  const eset = new Set((foldData.edges_vertices || []).map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`)));
  let fMissing = 0, fDegenerate = 0;
  for (const f of foldData.faces_vertices || []) {
    if (!f || f.length < 3) { fDegenerate++; continue; }
    for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length];
      if (!(a < fVs && b < fVs)) { fMissing++; continue; }
      if (!eset.has(a < b ? `${a}-${b}` : `${b}-${a}`)) fMissing++;
    }
  }
  const facesCount = (foldData.faces_vertices || []).length;
  // curved（1D 曲线）没有闭合面 → G5 faces 不适用（同 G2–G4 的 curved N/A 口径）
  const curvedNoFaces = curved && facesCount === 0;
  const facesOk = curvedNoFaces ? true : (facesCount > 0 && fMissing === 0 && fDegenerate === 0);

  // G5b face-overlap: detect two-face overlaps using Sutherland-Hodgman
  const overlapResult = detectFaceOverlaps(foldData);
  const overlapOk = overlapResult.overlaps.length === 0;

  // G5c faceOrders (FOLD v1.2 layer order): optional — if present, must be well-formed
  // AND self-consistent（无自指 / 无同对矛盾 / 无环）。没有 faceOrders 时视为 N/A（不阻塞）。
  const fo = foldData.faceOrders || [];
  const nFaces = (foldData.faces_vertices || []).length;
  const foCheck = analyzeFaceOrders(fo, nFaces);
  const faceOrdersOk = foCheck.invalid === 0 && foCheck.self === 0 &&
    foCheck.conflict === 0 && !foCheck.cycle;

  const nonEmpty = (p) => !!p && fs.existsSync(p) && fs.statSync(p).size > 0;
  const deliverOk = !!deliver && !!deliver.artifacts &&
    nonEmpty(deliver.artifacts.animation) && nonEmpty(deliver.artifacts.steps) && nonEmpty(deliver.artifacts.stepsMd) && nonEmpty(deliver.artifacts.preview);

  const gates = [
    gate('G1 input', true, `${inputPath} (${(foldData.vertices_coords || []).length}V / ${(foldData.edges_vertices || []).length}E)`),
    gate('G2 analyze', vOk, curved ? `N/A (curved: ${curveInfo.turns} deg2 turns>5° — flat-foldability not applicable; engine uses straight-line approx, 未做真实曲线折叠验证)` : (v ? `checked ${v.checkedVertices} · pass ${v.passCount} · fail ${v.failCount} (${v.passRate})` : 'no result')),
    gate('G3 kawasaki', kOk, curved ? 'N/A (curved)' : (k ? `checked ${k.totalChecked} · outOfTolerance ${k.outOfTolerance}` : 'no result')),
    gate('G4 maekawa', mOk, curved ? 'N/A (curved)' : (m ? `checked ${m.totalChecked} · outOfTolerance ${m.outOfTolerance}` : 'no result')),
    gate('G5 faces', facesOk, curvedNoFaces ? 'N/A (curved: 无闭合面 · faces 0)' : `faces ${facesCount} · missing ${fMissing} · degenerate ${fDegenerate}`),
    gate('G5b overlap', overlapOk, overlapResult.overlaps.length > 0
      ? `${overlapResult.overlaps.length} overlap(s) detected (areaRatio=${(overlapResult.areaRatio * 100).toFixed(1)}%)`
      : `0 overlaps · all faces non-intersecting${overlapResult.nested && overlapResult.nested.length ? ` · nested ${overlapResult.nested.length} (face-with-hole; 不算 overlap)` : ''}`),
    gate('G5c faceOrders', faceOrdersOk, fo.length > 0
      ? `faceOrders ${fo.length} entries · invalid ${foCheck.invalid} · self ${foCheck.self} · conflict ${foCheck.conflict} · cyclic ${foCheck.cycle}`
      : (autoSolve && !autoSolve.faceOrders.ok
        ? `N/A (no faceOrders; layer-order failed: ${autoSolve.faceOrders.stage}: ${autoSolve.faceOrders.error})`
        : 'N/A (no faceOrders)')),
    gate('G6 deliver', deliverOk, deliverOk ? `animation ${deliver.bytes.animation}B · steps ${deliver.bytes.steps}B · stepsMd ${deliver.bytes.stepsMd}B · preview ${deliver.bytes.preview}B` : (deliverError || 'missing deliver artifacts')),
  ];

  const passed = gates.every((g) => g.ok);
  return {
    command: 'pipeline',
    input: inputPath,
    outputDir,
    gates,
    verdict: passed ? 'PASS' : 'FAIL',
    artifacts: deliver ? deliver.artifacts : null,
    ...(three ? { three } : {}),
    ...(threeError ? { threeError } : {}),
    ...(autoSolve ? { autoSolve } : {}),
    ...(facesNormalized ? { facesNormalized } : {}),
    ...(deliverError ? { deliverError } : {}),
    boundary: 'necessary-conditions only — NOT the 「像不像」 acceptance (see docs/VERIFICATION-BOUNDARIES.md)',
  };
}

function registerPipelineCommand(program) {
  program
    .command('pipeline [file]')
    .description('跑完整验证管线：input → analyze → kawasaki → maekawa → deliver（PASS/FAIL，exit code）')
    .option('--pattern <name>', '用内置 pattern 生成（同 generate）而不是读文件')
    .option('-o, --output-dir <path>', '输出目录（默认 ./pipeline-out）')
    .option('--frames <n>', 'deliver frames (default 12)', (v) => parseInt(v, 10), 12)
    .option('--steps <n>', 'deliver steps (default 3)', (v) => parseInt(v, 10), 3)
    .option('--auto-solve', '先 solve-mv → layer-order（M/V 赋值 + faceOrders）再跑门')
    .option('--three', '额外写 Three.js 3D HTML（webgl）到输出目录')
    .option('--video', 'deliver 时额外出 mp4（Playwright + FFmpeg）')
    .option('--search', 'auto-solve 时若 layer-order 失败，搜索其它本地合法 M/V 赋值（全局可平折）')
    .option('--json', '输出机器可读报告')
    .action(async (file, options) => {
      let foldData, inputPath;
      try {
        if (options.pattern) {
          const outDir = path.resolve(options.outputDir || './pipeline-out');
          fs.mkdirSync(outDir, { recursive: true });
          const res = generatePattern(options.pattern, { outputDir: outDir, format: 'both' });
          foldData = res.foldData;
          inputPath = res.artifacts.fold;
        } else {
          if (!file) {
            console.error('❌ 需要 <file.fold> 或 --pattern <name>');
            process.exit(1);
          }
          inputPath = path.resolve(file);
          if (!fs.existsSync(inputPath)) {
            console.error(`❌ File not found: ${inputPath}`);
            process.exit(1);
          }
          foldData = loadPipelineInput(inputPath).foldData;
        }
      } catch (e) {
        console.error(`❌ ${e.message}`);
        process.exit(1);
      }

      let report;
      try {
        report = await runPipeline(foldData, inputPath, options);
      } catch (e) {
        console.error(`❌ pipeline error: ${e.message}`);
        process.exit(1);
      }

      if (options.json) {
        console.log(JSON.stringify(report, null, 2));
      } else {
        console.log(`🔧 pipeline — ${path.basename(report.input)} → ${report.outputDir}`);
        for (const g of report.gates) console.log(`   ${g.ok ? '✅' : '❌'} ${g.name}: ${g.detail}`);
        console.log(`   verdict: ${report.verdict}`);
      }
      if (report.verdict !== 'PASS') process.exitCode = 1;
    });
}

module.exports = { registerPipelineCommand, runPipeline, detectCurved, loadPipelineInput };
