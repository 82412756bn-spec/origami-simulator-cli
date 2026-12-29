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
const crypto = require('crypto');
const { compareAll, combineStatus, evaluatePerFileTiered } = require('./perf-regression.js');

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

function corpusFingerprint(dir) {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.fold')).sort();
  const h = crypto.createHash('sha1');
  for (const f of files) {
    const buf = fs.readFileSync(path.join(dir, f));
    h.update(f); h.update(':'); h.update(String(buf.length)); h.update(':'); h.update(crypto.createHash('sha1').update(buf).digest('hex'));
  }
  return h.digest('hex');
}

function gitCommit() {
  try { return spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).stdout.trim(); } catch (_) { return null; }
}

function fingerprintEnv(corpusDir) {
  let version = null; try { version = require(path.join(REPO, 'package.json')).version; } catch (_) {}
  return {
    corpusFingerprint: corpusFingerprint(corpusDir),
    gitCommit: gitCommit(),
    version, node: process.version, platform: process.platform, arch: process.arch,
    maxIter: 20,
  };
}

function attachProtocol(data, cfg, rounds, mode, env) {
  data.measurementProtocol = Object.assign({ rounds, aggregation: 'median', rule4: String(cfg), mode, timestamp: new Date().toISOString() }, env || {});
  return data;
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
  const modeArg = argv.includes('--mode') ? argv[argv.indexOf('--mode') + 1] : 'full';
  const mode = modeArg === 'quick' ? 'QUICK_CHECK' : 'FULL_BENCHMARK';
  const rounds = mode === 'QUICK_CHECK' ? 1 : 3;
  const noRun = argv.includes('--no-run');
  const update = argv.includes('--update-baseline');
  fs.mkdirSync(LATEST_DIR, { recursive: true });

  if (!noRun) {
    // M6-41: 关键模型峰值内存采集（独立进程）→ latest/memory.json
    const memRun = spawnSync(process.execPath, [path.join(__dirname, 'perf-memory.js')], { cwd: REPO, stdio: 'inherit', timeout: 20 * 60 * 1000 });
    if (memRun.status !== 0) console.error('perf-memory failed:', memRun.status);
    for (const cfg of ['0', '1']) {
      const allRows = [];
      for (let i = 0; i < rounds; i++) {
        const out = path.join(LATEST_DIR, 'raw-rule4-' + cfg + '-r' + i + '.jsonl');
        const r = spawnSync(process.execPath, [path.join(__dirname, 'perf-runner-84.js')], {
          cwd: REPO, stdio: 'inherit',
          env: Object.assign({}, process.env, { DFG_RULE4: cfg, OUT_JSONL: out }),
          timeout: 30 * 60 * 1000,
        });
        if (r.status !== 0) { console.error('runner failed for rule4=' + cfg, r.status); process.exit(1); }
        allRows.push(...readJsonl(out));
      }
      fs.writeFileSync(path.join(LATEST_DIR, 'raw-rule4-' + cfg + '.jsonl'), allRows.map((x) => JSON.stringify(x)).join('\n') + '\n');
      const memPath = path.join(LATEST_DIR, 'memory.json');
      const memory = fs.existsSync(memPath) ? JSON.parse(fs.readFileSync(memPath)) : {};
      const data = attachProtocol(buildConfigData(allRows, cfg, memory), cfg, rounds, mode, fingerprintEnv(process.env.CORPUS_DIR || '/tmp/hw84'));
      fs.writeFileSync(path.join(LATEST_DIR, 'rule4-' + cfg + '.json'), JSON.stringify(data, null, 2));
    }
  }

  const b = loadBaseline();
  const c = { '0': fs.existsSync(path.join(LATEST_DIR, 'rule4-0.json')) ? JSON.parse(fs.readFileSync(path.join(LATEST_DIR, 'rule4-0.json'))) : null,
              '1': fs.existsSync(path.join(LATEST_DIR, 'rule4-1.json')) ? JSON.parse(fs.readFileSync(path.join(LATEST_DIR, 'rule4-1.json'))) : null };
  const res = compareAll(b, c);
  // M6-38: tiered per-file evaluation + final status
  for (const cfg of ['0', '1']) {
    const rds = [];
    for (let i = 0; i < rounds; i++) {
      const rp = path.join(LATEST_DIR, 'raw-rule4-' + cfg + '-r' + i + '.jsonl');
      if (!fs.existsSync(rp)) continue;
      const m = {};
      for (const r of readJsonl(rp)) if (!r.err) m[r.file] = r.ms;
      rds.push(m);
    }
    if (b[cfg] && b[cfg].per_file) {
      const t = evaluatePerFileTiered(b[cfg].per_file, rds);
      fs.writeFileSync(path.join(LATEST_DIR, 'tiered-rule4-' + cfg + '.json'), JSON.stringify(t, null, 2));
      const comb = combineStatus(res['rule4=' + cfg], t, mode);
      res['rule4=' + cfg].finalStatus = comb.status;
      res['rule4=' + cfg].tierCounts = comb.counts;
      res['rule4=' + cfg].effective = comb.effective;
    }
  }
  fs.writeFileSync(path.join(LATEST_DIR, 'summary.json'), JSON.stringify(res, null, 2));
  const lines = ['# Performance regression report', '', 'mode: ' + mode + ' · rounds: ' + rounds, ''];
  for (const k of Object.keys(res)) { const r = res[k]; lines.push('- **' + k + '**: ' + r.status + (r.finalStatus && r.finalStatus !== r.status ? ' → final ' + r.finalStatus : '') + ' — ' + (r.issues.join('; ') || 'ok') + (r.tierCounts ? ' | tiers ' + JSON.stringify(r.tierCounts) : '')); }
  fs.writeFileSync(path.join(LATEST_DIR, 'regression-report.md'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));

  if (update) { const bak = updateBaseline(); console.log('baseline updated; old baseline backed up to', bak); }
  else console.log('baseline untouched (use --update-baseline to update)');
}

if (require.main === module) main();
module.exports = { buildConfigData, loadBaseline, updateBaseline, attachProtocol, corpusFingerprint, fingerprintEnv, median, BASELINE_DIR, LATEST_DIR, HISTORY_DIR };
