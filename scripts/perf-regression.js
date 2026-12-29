#!/usr/bin/env node
/**
 * perf-regression.js —— M6-29 性能回归比较器（不改生产算法）
 *
 * 用法：
 *   node scripts/perf-regression.js --baseline <dir> --current <dir> --out <dir>
 * 目录里放 rule4-0.json / rule4-1.json（缺少 → UNKNOWN）
 *
 * 阈值（初始工程值）：
 *   total_ms_median 退化 > 5%      → WARNING
 *   per-file ms_median 退化 > 15%  → WARNING
 *   tSplitTotal 变化               → ALGORITHM_CHANGE
 *   memory peak 增长 > 10%         → MEMORY_WARNING
 *   success < 82                   → FAIL
 *   缺失数据                       → UNKNOWN
 */
'use strict';
const fs = require('fs');
const path = require('path');

const TH = { totalMs: 0.05, perFile: 0.15, memory: 0.10, minSuccess: 82 };

function pctDelta(base, cur) { return (cur - base) / base; }

function compareConfig(baseline, current) {
  const out = { status: 'PASS', issues: [] };
  if (!baseline || !current) { out.status = 'UNKNOWN'; out.issues.push('missing baseline or current'); return out; }
  const bp = baseline.measurementProtocol || {}; const cp = current.measurementProtocol || {};
  let timingIncomparable = false;
  if (bp.rounds !== undefined && cp.rounds !== undefined && bp.rounds !== cp.rounds) {
    timingIncomparable = true;
    out.issues.push('INCOMPARABLE: measurementProtocol mismatch (baseline rounds=' + bp.rounds + ' vs current ' + cp.rounds + ') — timing skipped');
  }
  const quick = (cp.mode === 'QUICK_CHECK') || (bp.mode === 'QUICK_CHECK') || timingIncomparable;

  if (typeof current.success !== 'number') { out.status = 'UNKNOWN'; out.issues.push('missing success'); }
  else if (current.success < TH.minSuccess) { out.status = 'FAIL'; out.issues.push(`success ${current.success} < ${TH.minSuccess}`); }

  if (typeof baseline.total_ms_median !== 'number' || typeof current.total_ms_median !== 'number') {
    out.issues.push('UNKNOWN: total_ms_median missing');
    if (out.status === 'PASS') out.status = 'UNKNOWN';
  } else {
    const d = pctDelta(baseline.total_ms_median, current.total_ms_median);
    if (d > TH.totalMs) { if (quick) out.issues.push(`reference: total_ms_median +${(d * 100).toFixed(1)}% (QUICK_CHECK, not a warning)`); else { out.issues.push(`WARNING: total_ms_median +${(d * 100).toFixed(1)}%`); if (out.status === 'PASS') out.status = 'WARNING'; } }
  }

  // per-file
  const pf = { degraded: [], unknown: [] };
  const bf = baseline.per_file || {}; const cf = current.per_file || {};
  for (const f of Object.keys(bf)) {
    if (!cf[f]) { pf.unknown.push(f); continue; }
    const d = pctDelta(bf[f].ms_median, cf[f].ms_median);
    if (d > TH.perFile) pf.degraded.push({ file: f, base: bf[f].ms_median, cur: cf[f].ms_median, pct: +(d * 100).toFixed(1) });
  }
  if (pf.degraded.length) { if (quick) out.issues.push(`reference: ${pf.degraded.length} file(s) degraded >15% (QUICK_CHECK, not a warning)`); else { out.issues.push(`WARNING: ${pf.degraded.length} file(s) degraded >15%`); if (out.status === 'PASS') out.status = 'WARNING'; } }
  if (pf.unknown.length) out.issues.push(`UNKNOWN: ${pf.unknown.length} file(s) missing in current`);
  out.perFile = pf;

  // algorithm stats
  if (typeof baseline.tSplitTotal === 'number' && typeof current.tSplitTotal === 'number') {
    if (baseline.tSplitTotal !== current.tSplitTotal) { out.issues.push(`ALGORITHM_CHANGE: tSplitTotal ${baseline.tSplitTotal} → ${current.tSplitTotal}`); if (out.status === 'PASS') out.status = 'ALGORITHM_CHANGE'; }
  } else if (out.status === 'PASS') out.status = 'UNKNOWN';

  // memory
  const bm = baseline.memory || {}; const cm = current.memory || {};
  const memIssues = [];
  for (const k of Object.keys(bm)) {
    if (typeof cm[k] !== 'number') { memIssues.push(`UNKNOWN memory ${k}`); continue; }
    const d = pctDelta(bm[k], cm[k]);
    if (d > TH.memory) memIssues.push(`MEMORY_WARNING: ${k} +${(d * 100).toFixed(1)}%`);
  }
  if (memIssues.length) { out.issues.push(...memIssues); if (out.status === 'PASS') out.status = memIssues.some((x) => x.startsWith('MEMORY_WARNING')) ? 'MEMORY_WARNING' : 'UNKNOWN'; }
  if (out.status === 'PASS' && timingIncomparable) out.status = 'INCOMPARABLE';
  return out;
}

function compareAll(baselineByCfg, currentByCfg) {
  const out = {};
  for (const cfg of ['0', '1']) out['rule4=' + cfg] = compareConfig(baselineByCfg[cfg], currentByCfg[cfg]);
  return out;
}

function main() {
  const argv = process.argv.slice(2);
  const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : null; };
  const baseDir = val('--baseline') || 'artifacts/performance/baseline';
  const curDir = val('--current') || 'artifacts/performance/latest';
  const outDir = val('--out') || curDir;

  const load = (dir, cfg) => { const p = path.join(dir, `rule4-${cfg}.json`); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p)) : null; };
  const b = { '0': load(baseDir, '0'), '1': load(baseDir, '1') };
  const c = { '0': load(curDir, '0'), '1': load(curDir, '1') };
  const res = compareAll(b, c);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(res, null, 2));
  const lines = ['# Performance regression report', ''];
  for (const k of Object.keys(res)) lines.push(`- **${k}**: ${res[k].status} — ${res[k].issues.join('; ') || 'ok'}`);
  fs.writeFileSync(path.join(outDir, 'regression-report.md'), lines.join('\n') + '\n');
  console.log(JSON.stringify(res, null, 2));
}

if (require.main === module) main();
module.exports = { compareConfig, compareAll, TH, pctDelta };
