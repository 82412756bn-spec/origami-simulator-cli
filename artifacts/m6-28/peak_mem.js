'use strict';
const fs = require('fs');
const REPO = '/home/rayna/文档/origami-simulator-cli/';
const mode = process.argv[2] || 'miura';
const ver = process.argv[3] || 'v2181';

const vmhwm = () => { const m = fs.readFileSync('/proc/self/status','utf8').match(/VmHWM:\s+(\d+)/); return m ? Number(m[1]) * 1024 : 0; };

const pipeline = require(REPO + (ver === 'v2180' ? 'src/solver/defox/planarize-pipeline-v2180.js' : 'src/solver/defox/planarize-pipeline.js'));
const { normalizeFaces } = require(REPO + 'src/utils/normalize-faces');

(async () => {
  const t0 = Date.now();
  let out = {};
  try {
    if (mode === 'miura') {
      const fold = normalizeFaces(JSON.parse(fs.readFileSync('/tmp/hw84/Tessellations__miura-ori.fold', 'utf8'))).foldData;
      const L = pipeline.foldToLines(fold); const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
      const r = pipeline.planarizeFull(L, eps);
      out = { V: r.report.V, E: r.report.E };
    } else {
      const { planarizeLines } = require(REPO + 'src/solver/defox/planarize-bruteforce.js');
      const fold = normalizeFaces(JSON.parse(fs.readFileSync('/tmp/hw84/Tessellations__reschTriTessellation.fold', 'utf8'))).foldData;
      const L = pipeline.foldToLines(fold); const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
      const Lm = pipeline.mergeCollinear(L, eps);
      const [P, SP0] = planarizeLines(Lm, eps);
      let SP = SP0;
      SP = pipeline.repairSnap(P, SP, eps, scale).SP; SP = pipeline.dedupeEdges(SP).SP;
      SP = pipeline.sliverCollapse(P, SP, eps, scale, 2).SP; SP = pipeline.dedupeEdges(SP).SP;
      SP = pipeline.tSplit4(P, SP.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; SP = pipeline.dedupeEdges(SP).SP;
      SP = pipeline.splitInteriorHits(P, SP, eps, scale).SP; SP = pipeline.dedupeEdges(SP).SP;
      SP = pipeline.tSplit4(P, SP.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; SP = pipeline.dedupeEdges(SP).SP;
      SP = pipeline.repairTies(P, SP, eps).SP;
      out = { E: SP.length, V: P.length };
    }
  } catch (e) { out = { err: e.message.slice(0, 80) }; }
  console.log(JSON.stringify({ mode, ver, ms: Date.now() - t0, peakRssMB: Math.round(vmhwm() / 1048576), endRssMB: Math.round(process.memoryUsage().rss / 1048576), ...out }));
})();
