#!/usr/bin/env node
/**
 * run-perf-regression.js —— M6-30 统一入口：
 *   1) 用 84 例 runner 跑 DFG_RULE4=0/1
 *   2) 汇总 → artifacts/performance/latest/rule4-{0,1}.json
 *   3) 读 baseline（只读）→ compareAll
 *   4) 写 summary.json + regression-report.md
 *
 * 基线保护：默认不覆盖 baseline；只有 --update-baseline 才更新，更新前把旧基线备份到
 *   artifacts/performance/baseline-history/<timestamp>/
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { compareAll } = require('./perf-regression.js');

const REPO = path.join(__dirname, '..');
const PERF_DIR = path.join(REPO, 'artifacts/performance');
const BASELINE_DIR = path.join(PERF_DIR, 'baseline');
const LATEST_DIR = path.join(PERF_DIR, 'latest');
const HISTORY_DIR = path.join(PERF_DIR, 'baseline-history');

const median = (a) => { const s = a.slice().sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };

/** rows(jsonl objects, 可能多轮) → 一条 config 数据 */
function buildConfigData(rows, cfg, memory) {
  const byFile = new Map();
  for (const r of rows) { if (!byFile.has(r.file)) byFile.set(r.file, []); byFile.get(r.file).push(r); }
  const per_file = {};
  let success = 0, tSplitTotal = 0, tSplit2Total = 0, repairTiesPasses = 0, repairTiesSplits = 0;
  const roundTotals = new Map(); // round index → total ms
  for (const [f, rs] of byFile) {
    const okRows = rs.filter((r) => !r.err);
    if (okRows.length) success++;
    per_file[f] = { ms_median: median(rs.map((r) => r.ms)), tSplitTotal: okRows[0] ? okRows[0].tSplitTotal : undefined };
    if (okRows.length) {
      tSplitTotal += okRows[0].tSplitTotal || 0;
      tSplit2Total += okRows[0].tSplit2Total || 0;
      repairTiesPasses += okRows[0].repairTiesPasses || 0;
      repairTiesSplits += okRows[0].repairTiesSplits || 0;
    }
  }
  // total ms: 如果同一文件出现多次（多轮），按轮求和再取中位（这里按 rs 长度推断轮数）
  const rounds = Math.max(...[...byFile.values()].map((x) => x.length));
  const totals = [];
  for (let i = 0; i < rounds; i++) {
    let t = 0;
    for (const rs of byFile.values()) t += (rs[i] ? rs[i].ms : 0);
    totals.push(t);
  }
  return { rule4: String(cfg), success, total_ms_median: median(totals), tSplitTotal, tSplit2Total,
    repairTiesPasses, repairTiesSplits, per_file, memory: memory || {} };
}

function readJsonl(p) { return fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); }

function loadBaseline(dir = BASELINE_DIR) {
  const out = { '0': null, '1': null };
  for (const cfg of ['0', '1']) {
    const p = path.join(dir, `rule4-${cfg}.json`);
    out[cfg] = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p)) : null;
  }
  return out;
}

/** 仅当显式调用时才更新；先把旧 baseline 备份到 history/<ts>/ */
function updateBaseline(latestDir = LATEST_DIR, baselineDir = BASELINE_DIR, historyDir = HISTORY_DIR, ts) {
  const stamp = ts || new Date().toISOString().replace(/[:.]/g, '-');
  fs.mkdirSync(historyDir, { recursive: true });
  const bakDir = path.join(historyDir, stamp);
  fs.mkdirSync(bakDir, { recursive: true });
  for (const cfg of ['0', '1']) {
    const lp = path.join(latestDir, `rule4-${cfg}.json`);
    if (!fs.existsSync(lp)) continue;
    const bp = path.join(baselineDir, `rule4-${cfg}.json`);
    if (fs.existsSync(bp)) fs.copyFileSync(bp, path.join(bakDir, `rule4-${cfg}.json`));
    fs.mkdirSync(baselineDir, { recursive: true });
    fs.copyFileSync(lp, bp);
  }
  return bakDir;
}

function main() {
  const argv = process.argv.slice(2);
  const cfgList = argv.includes('--no-run') ? [] : ['0', '1'];
  const update = argv.includes('--update-baseline');
  fs.mkdirSync(LATEST_DIR, { recursive: true });

  for (const cfg of cfgList) {
    const out = path.join(LATEST_DIR, `raw-rule4-${cfg}.jsonl`);
    const r = spawnSync(process.execPath, [path.join(__dirname, 'perf-runner-84.js')], {
      cwd: REPO, stdio: 'inherit',
      env: Object.assign({}, process.env, { DFG_RULE4: cfg, OUT_JSONL: out }),
      timeout: 30 * 60 * 1000,
    });
    if (r.status !== 0) { console.error('runner failed for rule4=' + cfg, r.status); process.exit(1); }
  }

  // 汇总（每次只跑 1 轮 → total_ms_median = 这一轮总耗时）
  for (const cfg of ['0', '1']) {
    const raw = path.join(LATEST_DIR, `raw-rule4-${cfg}.jsonl`);
    if (!fs.existsSync(raw)) continue;
    const rows = readJsonl(raw);
    const data = buildConfigData(rows, cfg, {});
    fs.writeFileSync(path.join(LATEST_DIR, `rule4-${cfg}.json`), JSON.stringify(data, null, 2));
  }

  const b = loadBaseline();
  const c = { '0': fs.existsSync(path.join(LATEST_DIR, 'rule4-0.json')) ? JSON.parse(fs.readFileSync(path.join(LATEST_DIR, 'rule4-0.json'))) : null,
              '1': fs.existsSync(path.join(LATEST_DIR, 'rule4-1.json')) ? JSON.parse(fs.readFileSync(path.join(LATEST_DIR, 'rule4-1.json'))) : null };
  const res = compareAll(b, c);
  fs.writeFileSync(path.join(LATEST_DIR, 'summary.json'), JSON.stringify(res, null, 2));
  const lines = ['# Performance regression report', ''];
  for (const k of Object.keys(res)) lines.push(`- **${k}**: ${res[k].status} — ${res[k].issues.join('; ') || 'ok'}`);
  fs.writeFileSync(path.join(LATEST_DIR, 'regression-report.md'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));

  if (update) { const bak = updateBaseline(); console.log('baseline updated; old baseline backed up to', bak); }
  else console.log('baseline untouched (use --update-baseline to update)');
}

if (require.main === module) main();
module.exports = { buildConfigData, loadBaseline, updateBaseline, median, BASELINE_DIR, LATEST_DIR, HISTORY_DIR };
