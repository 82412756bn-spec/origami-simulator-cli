#!/usr/bin/env node
/**
 * official-baseline.js —— 官方 25 例全量基线（A 方案，2026-12-26）
 *
 * 输入：仓库内官方原件 `origami_svgs/`（25 个 SVG，sha256 与 origamisimulator.org 原件一致）
 * 流程（每个 SVG）：
 *   1. `origami import <svg>`（CLI 自己的 SVG→FOLD）      —— 记录能否导入
 *   2. 主项目转换器 svg_to_fold.py → FOLD               —— 基线用这份 FOLD
 *   3. validate / analyze / kawasaki / maekawa / solve-mv / layer-order / pipeline
 * 输出：JSON（默认 benchmarks/official-25-baseline.json）+ 终端汇总表
 *
 * 用法：
 *   node scripts/official-baseline.js [--out <json>] [--compare <prev.json>]
 *   ORIGAMI_CONVERTER=<path> 指定主项目转换器（默认 文档/Unbuntu_system/evolution/svg_to_fold.py）
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const REPO = path.join(__dirname, '..');
const CLI = path.join(REPO, 'src', 'index.js');
const SVGS_DIR = path.join(REPO, 'origami_svgs');
const DEFAULT_OUT = path.join(REPO, 'benchmarks', 'official-25-baseline.json');
const CONVERTER = process.env.ORIGAMI_CONVERTER
  || path.join(os.homedir(), '文档', 'Unbuntu_system', 'evolution', 'svg_to_fold.py');

const argv = process.argv.slice(2);
function argVal(flag) {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : null;
}
const OUT = argVal('--out') || DEFAULT_OUT;
const COMPARE = argVal('--compare');
const CORPUS_ARG = argVal('--corpus');
const CORPUS = CORPUS_ARG ? path.resolve(CORPUS_ARG) : SVGS_DIR;

function runCli(args, timeout = 120000) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd: REPO, encoding: 'utf8', timeout });
  let json = null;
  try { json = JSON.parse(r.stdout); } catch (_) { /* non-JSON */ }
  return {
    status: r.status,
    signal: r.signal || null,
    ms: Date.now() - t0,
    json,
    err: r.error ? String(r.error.code || r.error.message) : null,
  };
}

function convertSvgToFold(svgPath, outFold) {
  const r = spawnSync('python3', [CONVERTER, svgPath, outFold], { encoding: 'utf8', timeout: 60000 });
  return { ok: r.status === 0 && fs.existsSync(outFold), status: r.status,
    err: (r.stderr || '').trim().slice(0, 200) || null };
}

function main() {
  if (!fs.existsSync(CORPUS)) {
    console.error('corpus 不存在:', CORPUS);
    process.exit(1);
  }
  if (!fs.existsSync(CONVERTER)) {
    console.error('转换器不存在:', CONVERTER, '（用 ORIGAMI_CONVERTER 指定）');
    process.exit(1);
  }
  /** 递归找 .svg（corpus 可为嵌套目录，如 goods/origami-examples） */
  function walkSvgs(dir) {
    const out = [];
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) out.push(...walkSvgs(p));
      else if (e.name.endsWith('.svg')) out.push(p);
    }
    return out;
  }
  const svgFiles = CORPUS_ARG ? walkSvgs(CORPUS) : fs.readdirSync(CORPUS).filter((f) => f.endsWith('.svg')).sort().map((f) => path.join(CORPUS, f));
  const svgs = svgFiles.map((p) => path.relative(CORPUS, p)).sort();
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'official-baseline-'));
  const rows = [];
  const t0 = Date.now();

  for (const svgName of svgs) {
    const name = svgName.replace(/\.svg$/, '').replace(/[\\/]/g, '/');
    const svgPath = path.join(CORPUS, svgName);
    const foldPath = path.join(tmpRoot, 'folds', `${name}.fold`);
    fs.mkdirSync(path.dirname(foldPath), { recursive: true });

    const row = { name, svg: path.relative(REPO, svgPath) };

    // 1) CLI 自己的 import（另一个口径）
    const impFold = path.join(tmpRoot, 'import', `${name}.fold`);
    fs.mkdirSync(path.dirname(impFold), { recursive: true });
    const imp = runCli(['import', svgPath, '-o', impFold]);
    row.cliImportOk = imp.status === 0;
    row.cliImportErr = imp.status === 0 ? null : ((imp.json && imp.json.error) || 'nonzero-exit');

    // 2) 主项目转换器
    const conv = convertSvgToFold(svgPath, foldPath);
    row.convertOk = conv.ok;
    row.convertErr = conv.ok ? null : conv.err;

    if (!conv.ok) { rows.push(row); console.log(`[${rows.length}/${svgs.length}] ${name} CONVERT-FAIL`); continue; }

    // 3) 检查链
    const v = runCli(['validate', foldPath, '--json']);
    row.validate = v.json ? { valid: !!v.json.valid, errors: (v.json.errors || []).length } : { fail: true, status: v.status };

    const an = runCli(['analyze', foldPath, '--summary', '--json']);
    row.counts = an.json && an.json.counts ? {
      V: an.json.counts.vertices, E: an.json.counts.edges, F: an.json.counts.faces,
    } : null;

    const kw = runCli(['kawasaki', foldPath, '--json']);
    row.kawasaki = kw.json ? { checked: kw.json.totalChecked, within: kw.json.withinTolerance, out: kw.json.outOfTolerance } : { fail: true, status: kw.status };

    const mk = runCli(['maekawa', foldPath, '--json']);
    row.maekawa = mk.json ? { checked: mk.json.totalChecked, within: mk.json.withinTolerance, out: mk.json.outOfTolerance } : { fail: true, status: mk.status };

    const sv = runCli(['solve-mv', foldPath, '--json']);
    row.solveMv = sv.json ? { feasible: !!sv.json.feasible, reason: sv.json.reason || null,
      infeasible: Array.isArray(sv.json.infeasibleVertices) ? sv.json.infeasibleVertices.length : null }
      : { fail: true, status: sv.status, err: sv.err };

    const lo = runCli(['layer-order', foldPath, '--json']);
    row.layerOrder = lo.json ? { ok: !!lo.json.ok, stage: lo.json.stage || null, error: lo.json.error || null }
      : { fail: true, status: lo.status, err: lo.err };

    // layer-order --search（换 M/V 赋值重试；G-SOLVER-GLOBAL）
    const loS = runCli(['layer-order', foldPath, '--json', '--search']);
    row.layerOrderSearch = loS.json ? { ok: !!loS.json.ok, searched: !!loS.json.searched, tried: loS.json.tried || null,
      stage: loS.json.stage || null, error: loS.json.error || null }
      : { fail: true, status: loS.status, err: loS.err };

    const pOut = path.join(tmpRoot, 'pipeline', name);
    const pl = runCli(['pipeline', foldPath, '--json', '--frames', '2', '--steps', '1', '-o', pOut]);
    row.pipeline = pl.json ? {
      verdict: pl.json.verdict,
      gates: Object.fromEntries((pl.json.gates || []).map((g) => [g.name, !!g.ok])),
      gateDetails: Object.fromEntries((pl.json.gates || []).map((g) => [g.name, g.detail || ''])),
      facesNormalized: !!pl.json.facesNormalized,
    } : { fail: true, status: pl.status, err: pl.err };

    // 2nd dimension: pipeline --auto-solve（solve-mv → layer-order → 再跑门）
    const pOut2 = path.join(tmpRoot, 'pipeline-autosolve', name);
    const pl2 = runCli(['pipeline', foldPath, '--json', '--auto-solve', '--frames', '2', '--steps', '1', '-o', pOut2]);
    row.pipelineAutoSolve = pl2.json ? {
      verdict: pl2.json.verdict,
      gates: Object.fromEntries((pl2.json.gates || []).map((g) => [g.name, !!g.ok])),
      mvFeasible: pl2.json.autoSolve && pl2.json.autoSolve.mv ? !!pl2.json.autoSolve.mv.feasible : null,
      faceOrders: pl2.json.autoSolve && pl2.json.autoSolve.faceOrders ? { ok: !!pl2.json.autoSolve.faceOrders.ok, count: pl2.json.autoSolve.faceOrders.count || null } : null,
    } : { fail: true, status: pl2.status, err: pl2.err };

    rows.push(row);
    console.log(`[${rows.length}/${svgs.length}] ${name} ${row.pipeline && row.pipeline.verdict} | autosolve ${row.pipelineAutoSolve && row.pipelineAutoSolve.verdict} (${Date.now() - t0}ms)`);
  }

  // 汇总
  const n = rows.length;
  const c = (fn) => rows.filter(fn).length;
  const summary = {
    generatedAt: new Date().toISOString(),
    source: CORPUS_ARG ? `corpus: ${CORPUS} (${svgs.length} svg)` : 'origami_svgs/ (25 official SVGs, sha256 == origamisimulator.org assets)',
    converter: CONVERTER,
    files: n,
    cliImportOk: c((r) => r.cliImportOk),
    convertOk: c((r) => r.convertOk),
    validateOk: c((r) => r.validate && r.validate.valid),
    kawasaki: {
      filesWithChecks: c((r) => r.kawasaki && r.kawasaki.checked > 0),
      filesAllPass: c((r) => r.kawasaki && r.kawasaki.checked > 0 && r.kawasaki.out === 0),
      totalChecked: rows.reduce((s, r) => s + ((r.kawasaki && r.kawasaki.checked) || 0), 0),
      totalWithin: rows.reduce((s, r) => s + ((r.kawasaki && r.kawasaki.within) || 0), 0),
    },
    maekawa: {
      filesWithChecks: c((r) => r.maekawa && r.maekawa.checked > 0),
      filesAllPass: c((r) => r.maekawa && r.maekawa.checked > 0 && r.maekawa.out === 0),
      totalChecked: rows.reduce((s, r) => s + ((r.maekawa && r.maekawa.checked) || 0), 0),
      totalWithin: rows.reduce((s, r) => s + ((r.maekawa && r.maekawa.within) || 0), 0),
    },
    solveMvFeasible: c((r) => r.solveMv && r.solveMv.feasible === true),
    layerOrderOk: c((r) => r.layerOrder && r.layerOrder.ok === true),
    layerOrderSearchOk: c((r) => r.layerOrderSearch && r.layerOrderSearch.ok === true),
    pipelineVerdicts: {
      PASS: c((r) => r.pipeline && r.pipeline.verdict === 'PASS'),
      FAIL: c((r) => r.pipeline && r.pipeline.verdict === 'FAIL'),
    },
    pipelineAutoSolveVerdicts: {
      PASS: c((r) => r.pipelineAutoSolve && r.pipelineAutoSolve.verdict === 'PASS'),
      FAIL: c((r) => r.pipelineAutoSolve && r.pipelineAutoSolve.verdict === 'FAIL'),
    },
    rows,
  };

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(summary, null, 2) + '\n');

  console.log('\n=== SUMMARY ===');
  console.log(JSON.stringify({ ...summary, rows: undefined }, null, 2));
  console.log('\nwrote', OUT);

  // 对比
  if (COMPARE && fs.existsSync(COMPARE)) {
    const prev = JSON.parse(fs.readFileSync(COMPARE, 'utf8'));
    console.log('\n=== COMPARE vs', COMPARE, '===');
    for (const k of ['cliImportOk', 'convertOk', 'validateOk', 'solveMvFeasible', 'layerOrderOk', 'layerOrderSearchOk']) {
      if (prev[k] !== summary[k]) console.log(`  ${k}: ${prev[k]} → ${summary[k]} (Δ ${summary[k] - prev[k]})`);
      else console.log(`  ${k}: ${prev[k]} (unchanged)`);
    }
    for (const k of ['kawasaki', 'maekawa']) {
      for (const sub of ['filesWithChecks', 'filesAllPass', 'totalChecked', 'totalWithin']) {
        if (prev[k] && prev[k][sub] !== summary[k][sub]) console.log(`  ${k}.${sub}: ${prev[k][sub]} → ${summary[k][sub]}`);
      }
    }
    if (prev.pipelineAutoSolveVerdicts) {
      const a = prev.pipelineAutoSolveVerdicts, b = summary.pipelineAutoSolveVerdicts;
      if (a.PASS !== b.PASS) console.log(`  pipelineAutoSolve PASS: ${a.PASS} → ${b.PASS}`);
    }
    const prevRows = new Map((prev.rows || []).map((r) => [r.name, r]));
    for (const r of rows) {
      const p = prevRows.get(r.name);
      if (!p) { console.log(`  + new file ${r.name}`); continue; }
      if (JSON.stringify(p.pipeline) !== JSON.stringify(r.pipeline)) {
        console.log(`  % ${r.name} pipeline: ${p.pipeline && p.pipeline.verdict} → ${r.pipeline && r.pipeline.verdict}`);
      }
    }
  }
}

/**
 * --twice：稳定性 / 确定性 —— 同一基线连跑两次，比对（去掉 generatedAt + 临时路径）
 * 除这两类外有任何不同 → 打印差异路径并 exit 1。
 */
function canon(v) {
  if (typeof v === 'string') return v.replace(/\/tmp\/official-baseline-[A-Za-z0-9]+/g, '<TMP>');
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) {
      if (k === 'generatedAt') continue;
      o[k] = canon(v[k]);
    }
    return o;
  }
  return v;
}

function diffPaths(a, b, p, out) {
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') { out.push(p); return; }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) diffPaths(a[k], b[k], p + '.' + k, out);
}

if (argv.includes('--twice')) {
  const os = require('os');
  const f1 = path.join(os.tmpdir(), 'official-baseline-twice-a-' + process.pid + '.json');
  const f2 = path.join(os.tmpdir(), 'official-baseline-twice-b-' + process.pid + '.json');
  for (const f of [f1, f2]) {
    const r = spawnSync(process.execPath, [__filename, '--out', f], { encoding: 'utf8', timeout: 900000 });
    if (r.status !== 0) { console.error('sweep failed', r.status, (r.stderr || '').slice(0, 300)); process.exit(1); }
  }
  const A = canon(JSON.parse(fs.readFileSync(f1, 'utf8')));
  const B = canon(JSON.parse(fs.readFileSync(f2, 'utf8')));
  const diffs = [];
  diffPaths(A, B, '$', diffs);
  if (diffs.length === 0) {
    console.log('DETERMINISM OK — 两次基线除 generatedAt / 临时路径外完全一致（' + A.rows.length + ' rows）');
    process.exit(0);
  }
  console.log('DETERMINISM DIFF — ' + diffs.length + ' 处不同：');
  for (const d of diffs.slice(0, 50)) console.log('   ', d);
  process.exit(1);
} else {
  main();
}
