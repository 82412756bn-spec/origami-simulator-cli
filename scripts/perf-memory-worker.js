'use strict';
/**
 * perf-memory-worker.js —— 单模型内存测量（独立进程，读 /proc/self/status VmHWM）
 * 用法: node scripts/perf-memory-worker.js <miura-ori|reschTriTessellation_maxIter40>
 */
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));
const { planarizeLines } = require(path.join(REPO, 'src/solver/defox/planarize-bruteforce.js'));
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces'));

const model = process.argv[2] || 'miura-ori';
const CORPUS = process.env.CORPUS_DIR || '/tmp/hw84';

function vmhwm() {
  try { const m = fs.readFileSync('/proc/self/status', 'utf8').match(/VmHWM:\s+(\d+)/); return m ? Number(m[1]) * 1024 : 0; } catch (_) { return 0; }
}

const t0 = Date.now();
let info = {};
try {
  if (model === 'miura-ori') {
    const fold = normalizeFaces(JSON.parse(fs.readFileSync(path.join(CORPUS, 'Tessellations__miura-ori.fold'), 'utf8'))).foldData;
    const L = pipeline.foldToLines(fold);
    const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
    const r = pipeline.planarizeFull(L, eps);
    info = { V: r.report.V, E: r.report.E };
  } else {
    const fold = normalizeFaces(JSON.parse(fs.readFileSync(path.join(CORPUS, 'Tessellations__reschTriTessellation.fold'), 'utf8'))).foldData;
    const L = pipeline.foldToLines(fold);
    const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
    const Lm = pipeline.mergeCollinear(L, eps);
    const [P, SP0] = planarizeLines(Lm, eps);
    let SP = SP0;
    SP = pipeline.repairSnap(P, SP, eps, scale).SP; SP = pipeline.dedupeEdges(SP).SP;
    SP = pipeline.sliverCollapse(P, SP, eps, scale, 2).SP; SP = pipeline.dedupeEdges(SP).SP;
    SP = pipeline.tSplit4(P, SP.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; SP = pipeline.dedupeEdges(SP).SP;
    SP = pipeline.splitInteriorHits(P, SP, eps, scale).SP; SP = pipeline.dedupeEdges(SP).SP;
    SP = pipeline.tSplit4(P, SP.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; SP = pipeline.dedupeEdges(SP).SP;
    SP = pipeline.repairTies(P, SP, eps).SP;
    info = { E: SP.length, V: P.length };
  }
} catch (e) { info = { err: String(e && e.message || e).slice(0, 120) }; }

console.log(JSON.stringify(Object.assign({ model, ms: Date.now() - t0, peakRssMB: Math.round(vmhwm() / 1048576) }, info)));
