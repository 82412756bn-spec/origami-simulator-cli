#!/usr/bin/env node
/**
 * perf-regression.js —— M6-29~M6-32 性能回归比较器
 *
 * 状态优先级（高 → 低）：
 *   FAIL > ALGORITHM_CHANGE > MEMORY_WARNING > WARNING > INCOMPARABLE > UNKNOWN > PASS
 *
 * 阈值：
 *   total_ms_median 退化 > 5%      → WARNING（仅 FULL_BENCHMARK & 协议一致时）
 *   per-file ms_median 退化 > 15%  → WARNING（同上）
 *   tSplitTotal 变化               → ALGORITHM_CHANGE
 *   memory 增长 > 10%              → MEMORY_WARNING
 *   success < 82                   → FAIL
 *   协议/指纹不一致                → INCOMPARABLE（timing 跳过，但 success/tSplit 仍检查）
 *   缺失数据                       → UNKNOWN
 */
'use strict';
const fs = require('fs');
const path = require('path');

const TH = { totalMs: 0.05, perFile: 0.15, memory: 0.10, minSuccess: 82 };

function pctDelta(base, cur) { return (cur - base) / base; }

function compareConfig(baseline, current) {
  if (!baseline || !current) return { status: 'UNKNOWN', issues: ['missing baseline or current'], perFile: { degraded: [], unknown: [] } };
  const issues = [];
  const F = { fail: false, algo: false, memWarn: false, totalWarn: false, perFileWarn: false, incomparable: false, unknown: false };
  const bp = baseline.measurementProtocol || {}; const cp = current.measurementProtocol || {};

  // 1) protocol / fingerprint consistency
  const mism = [];
  if (bp.rounds !== undefined && cp.rounds !== undefined && bp.rounds !== cp.rounds) mism.push(`rounds ${bp.rounds} vs ${cp.rounds}`);
  if (bp.aggregation && cp.aggregation && bp.aggregation !== cp.aggregation) mism.push(`aggregation ${bp.aggregation} vs ${cp.aggregation}`);
  if (bp.corpusFingerprint && cp.corpusFingerprint && bp.corpusFingerprint !== cp.corpusFingerprint) mism.push('corpusFingerprint');
  if (bp.maxIter !== undefined && cp.maxIter !== undefined && bp.maxIter !== cp.maxIter) mism.push(`maxIter ${bp.maxIter} vs ${cp.maxIter}`);
  if (bp.node && cp.node && bp.node !== cp.node) mism.push(`node ${bp.node} vs ${cp.node}`);
  if (bp.platform && cp.platform && bp.platform !== cp.platform) mism.push(`platform ${bp.platform} vs ${cp.platform}`);
  if (bp.arch && cp.arch && bp.arch !== cp.arch) mism.push(`arch ${bp.arch} vs ${cp.arch}`);
  if (bp.rule4 !== undefined && cp.rule4 !== undefined && String(bp.rule4) !== String(cp.rule4)) mism.push(`rule4 ${bp.rule4} vs ${cp.rule4}`);
  const timingIncomparable = mism.length > 0;
  if (timingIncomparable) { F.incomparable = true; issues.push('INCOMPARABLE: ' + mism.join('; ')); }
  const quick = cp.mode === 'QUICK_CHECK' || bp.mode === 'QUICK_CHECK' || timingIncomparable;

  // 2) success
  if (typeof current.success !== 'number') { F.unknown = true; issues.push('UNKNOWN: success missing'); }
  else if (current.success < TH.minSuccess) { F.fail = true; issues.push(`success ${current.success} < ${TH.minSuccess}`); }

  // 3) total ms (only when comparable & not quick)
  if (typeof baseline.total_ms_median !== 'number' || typeof current.total_ms_median !== 'number') {
    F.unknown = true; issues.push('UNKNOWN: total_ms_median missing');
  } else {
    const d = pctDelta(baseline.total_ms_median, current.total_ms_median);
    if (d > TH.totalMs) {
      if (quick) issues.push(`reference: total_ms_median +${(d * 100).toFixed(1)}% (not a warning)`);
      else { F.totalWarn = true; issues.push(`WARNING: total_ms_median +${(d * 100).toFixed(1)}%`); }
    }
  }

  // 4) per-file
  const pf = { degraded: [], unknown: [] };
  const bf = baseline.per_file || {}; const cf = current.per_file || {};
  for (const f of Object.keys(bf)) {
    if (!cf[f]) { pf.unknown.push(f); F.unknown = true; continue; }
    const d = pctDelta(bf[f].ms_median, cf[f].ms_median);
    if (d > TH.perFile) {
      pf.degraded.push({ file: f, base: bf[f].ms_median, cur: cf[f].ms_median, pct: +(d * 100).toFixed(1) });
    }
  }
  if (pf.degraded.length) {
    if (quick) issues.push(`reference: ${pf.degraded.length} file(s) degraded >15% (not a warning)`);
    else { F.perFileWarn = true; issues.push(`WARNING: ${pf.degraded.length} file(s) degraded >15%`); }
  }
  if (pf.unknown.length) issues.push(`UNKNOWN: ${pf.unknown.length} file(s) missing in current`);

  // 5) algorithm stats
  if (typeof baseline.tSplitTotal === 'number' && typeof current.tSplitTotal === 'number') {
    if (baseline.tSplitTotal !== current.tSplitTotal) { F.algo = true; issues.push(`ALGORITHM_CHANGE: tSplitTotal ${baseline.tSplitTotal} → ${current.tSplitTotal}`); }
  } else { F.unknown = true; issues.push('UNKNOWN: tSplitTotal missing'); }

  // 6) memory
  const bm = baseline.memory || {}; const cm = current.memory || {};
  for (const k of Object.keys(bm)) {
    if (typeof cm[k] !== 'number') { F.unknown = true; issues.push(`UNKNOWN memory ${k}`); continue; }
    const d = pctDelta(bm[k], cm[k]);
    if (d > TH.memory) { F.memWarn = true; issues.push(`MEMORY_WARNING: ${k} +${(d * 100).toFixed(1)}%`); }
  }

  // final status by priority
  let status = 'PASS';
  if (F.fail) status = 'FAIL';
  else if (F.algo) status = 'ALGORITHM_CHANGE';
  else if (F.memWarn) status = 'MEMORY_WARNING';
  else if (F.totalWarn || F.perFileWarn) status = 'WARNING';
  else if (F.incomparable) status = 'INCOMPARABLE';
  else if (F.unknown) status = 'UNKNOWN';

  return { status, issues, perFile: pf, _flags: F };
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

// ---------------------------------------------------------------------------
// M6-35 分层单文件阈值（实验分支，默认不改变 TH 的旧行为）
//   <200ms     → ignore
//   200ms–1s   → record only
//   1s–5s      → threshold 25%，需连续 2 轮超阈值
//   ≥5s        → threshold 15%，单轮触发
// ---------------------------------------------------------------------------
const TIERS = [
  { maxMs: 200, tier: '<200ms', action: 'ignore' },
  { maxMs: 1000, tier: '200ms-1s', action: 'record' },
  { maxMs: 5000, tier: '1s-5s', action: 'warn2', threshold: 0.25 },
  { maxMs: Infinity, tier: '>=5s', action: 'warn1', threshold: 0.15 },
];

function fileTier(baseMs) {
  for (const t of TIERS) if (baseMs < t.maxMs) return t;
  return TIERS[TIERS.length - 1];
}

function evaluatePerFileTiered(baselinePerFile, rounds, opts) {
  const out = { alarms: [], records: [], perFile: [], extraFiles: [] };
  const seen = new Set();
  for (const f of Object.keys(baselinePerFile)) {
    const base = baselinePerFile[f].ms_median;
    seen.add(f);
    if (!(base > 0)) { out.perFile.push({ file: f, baseMs: base, tier: null, action: 'unknown', threshold: null, pcts: [], missingRounds: [], status: 'UNKNOWN', triggerRounds: [] }); continue; }
    const tier = fileTier(base);
    const pcts = rounds.map((rd) => (rd[f] != null ? rd[f] / base - 1 : null));
    const missingRounds = [];
    pcts.forEach((p, i) => { if (p === null) missingRounds.push(i); });
    const rec = { file: f, baseMs: base, tier: tier.tier, action: tier.action,
      threshold: tier.threshold === undefined ? null : tier.threshold, pcts, missingRounds, status: 'IGNORED', triggerRounds: [] };

    if (tier.action === 'record') {
      const hit = pcts.map((p, i) => (p !== null && p > 0.15 ? i : -1)).filter((i) => i >= 0);
      if (hit.length) { rec.status = 'RECORD_ONLY'; rec.triggerRounds = hit; out.records.push({ file: f, tier: tier.tier, pcts: pcts.map((x) => x === null ? null : +x.toFixed(3)) }); }
    } else if (tier.action === 'warn1') {
      const hit = pcts.map((p, i) => (p !== null && p > tier.threshold ? i : -1)).filter((i) => i >= 0);
      if (hit.length) { rec.status = 'ALARM'; rec.triggerRounds = hit; out.alarms.push({ file: f, tier: tier.tier, rule: 'single > ' + (tier.threshold * 100) + '%', triggerRounds: hit, pcts: pcts.map((x) => x === null ? null : +x.toFixed(3)) }); }
    } else if (tier.action === 'warn2') {
      const hits = [];
      for (let i = 1; i < pcts.length; i++) {
        // 连续两轮都必须有值（缺轮不算连续）
        if (pcts[i] !== null && pcts[i - 1] !== null && pcts[i] > tier.threshold && pcts[i - 1] > tier.threshold) hits.push(i);
      }
      if (hits.length) { rec.status = 'ALARM'; rec.triggerRounds = hits; out.alarms.push({ file: f, tier: tier.tier, rule: '2 consecutive > ' + (tier.threshold * 100) + '%', triggerRounds: hits, pcts: pcts.map((x) => x === null ? null : +x.toFixed(3)) }); }
    }
    out.perFile.push(rec);
  }
  // files in rounds but not in baseline (new files)
  const extras = new Set();
  for (const rd of rounds) for (const k of Object.keys(rd)) if (!seen.has(k)) extras.add(k);
  out.extraFiles = [...extras];
  return out;
}

module.exports.TIERS = TIERS;
module.exports.fileTier = fileTier;
module.exports.evaluatePerFileTiered = evaluatePerFileTiered;

// ---------------------------------------------------------------------------
// M6-38：把 tiered 结果与 compareConfig 状态合并成最终状态
//   优先级：FAIL > ALGORITHM_CHANGE > MEMORY_WARNING > WARNING > INCOMPARABLE > UNKNOWN > PASS
//   - QUICK_CHECK：不使用 tiered per-file 报警
//   - 所有文件都是 IGNORED / UNKNOWN → 有效数据不足 → UNKNOWN（不给 PASS）
// ---------------------------------------------------------------------------
function combineStatus(compareRes, tiered, mode) {
  const counts = { ALARM: 0, RECORD_ONLY: 0, IGNORED: 0, UNKNOWN: 0 };
  const pf = (tiered && tiered.perFile) || [];
  for (const x of pf) counts[x.status] = (counts[x.status] || 0) + 1;
  const effective = counts.ALARM + counts.RECORD_ONLY;

  let F, compareStatus;
  if (typeof compareRes === 'string') {
    compareStatus = compareRes;
    F = { fail: compareRes === 'FAIL', algo: compareRes === 'ALGORITHM_CHANGE', memWarn: compareRes === 'MEMORY_WARNING',
      totalWarn: compareRes === 'WARNING', perFileWarn: false, incomparable: compareRes === 'INCOMPARABLE', unknown: compareRes === 'UNKNOWN' };
  } else {
    compareStatus = compareRes.status;
    F = compareRes._flags || { fail: false, algo: false, memWarn: false, totalWarn: compareStatus === 'WARNING', perFileWarn: false, incomparable: compareStatus === 'INCOMPARABLE', unknown: compareStatus === 'UNKNOWN' };
  }

  if (F.fail) return { status: 'FAIL', counts, effective };
  if (F.algo) return { status: 'ALGORITHM_CHANGE', counts, effective };
  if (F.memWarn) return { status: 'MEMORY_WARNING', counts, effective };
  if (F.totalWarn) return { status: 'WARNING', counts, effective };            // 总耗时 5% 独立规则
  if (mode !== 'QUICK_CHECK' && counts.ALARM > 0) return { status: 'WARNING', counts, effective }; // 分层单文件
  if (F.incomparable || compareStatus === 'INCOMPARABLE') return { status: 'INCOMPARABLE', counts, effective };
  if (F.unknown || compareStatus === 'UNKNOWN') return { status: 'UNKNOWN', counts, effective };
  if (effective === 0) return { status: 'UNKNOWN', counts, effective };
  return { status: 'PASS', counts, effective };
}

module.exports.combineStatus = combineStatus;
