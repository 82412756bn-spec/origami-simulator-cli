'use strict';
/**
 * perf-memory.js —— 为两个关键模型各起独立进程测 VmHWM，写 artifacts/performance/latest/memory.json
 *   { "miura-ori": MB, "reschTriTessellation_maxIter40": MB }
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const REPO = path.join(__dirname, '..');
const OUT = path.join(REPO, 'artifacts/performance/latest/memory.json');
const MODELS = ['miura-ori', 'reschTriTessellation_maxIter40'];

const out = {};
for (const m of MODELS) {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'perf-memory-worker.js'), m], { cwd: REPO, encoding: 'utf8', timeout: 10 * 60 * 1000 });
  try {
    const j = JSON.parse((r.stdout || '').trim().split('\n').pop());
    if (typeof j.peakRssMB === 'number' && j.peakRssMB > 0) out[m] = j.peakRssMB;
  } catch (_) { /* skip */ }
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log('memory.json:', JSON.stringify(out));
