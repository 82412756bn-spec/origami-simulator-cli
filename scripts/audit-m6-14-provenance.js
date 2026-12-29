#!/usr/bin/env node
/**
 * audit-m6-14-provenance.js —— M6-14：694 共线边束的来源追溯（只读）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));
const { planarizeLines } = require(path.join(REPO, 'src/solver/defox/planarize-bruteforce.js'));
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces'));

const OUTDIR = path.join(REPO, 'artifacts', 'm6-14');
const FOLD = '/tmp/hw84/Tessellations__reschTriTessellation.fold';

const fold = normalizeFaces(JSON.parse(fs.readFileSync(FOLD, 'utf8'))).foldData;
const L = pipeline.foldToLines(fold);
const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
const Lm = pipeline.mergeCollinear(L, eps);

const stages = [];
function snap(tag, P, SP) {
  const adj = new Map();
  for (const [a, b] of SP) { if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []); adj.get(a).push(b); adj.get(b).push(a); }
  const exists = P[694] !== undefined;
  const nbrs = exists ? (adj.get(694) || []) : null;
  stages.push({ tag, V: P.length, E: SP.length, has694: exists, nbrs694: nbrs });
  console.log(tag, JSON.stringify({ V: P.length, E: SP.length, has694: exists, deg694: nbrs ? nbrs.length : null, nbrs }));
}

const [P, SP0] = planarizeLines(Lm, eps);
let SP = SP0;
snap('after planarizeLines', P, SP);
SP = pipeline.repairSnap(P, SP, eps, scale).SP; snap('after repairSnap', P, SP);
SP = pipeline.dedupeEdges(SP).SP;
SP = pipeline.sliverCollapse(P, SP, eps, scale, 2).SP; SP = pipeline.dedupeEdges(SP).SP; snap('after sliverCollapse', P, SP);
SP = pipeline.tSplit4(P, SP.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; SP = pipeline.dedupeEdges(SP).SP; snap('after tSplit4#1', P, SP);
SP = pipeline.splitInteriorHits(P, SP, eps, scale).SP; SP = pipeline.dedupeEdges(SP).SP; snap('after splitInteriorHits', P, SP);
SP = pipeline.tSplit4(P, SP.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; SP = pipeline.dedupeEdges(SP).SP; snap('after tSplit4#2', P, SP);
SP = pipeline.repairTies(P, SP, eps).SP; snap('after repairTies', P, SP);

// ---- interval arrangement of the 694 edge bundle (in the base snapshot = after tSplit4#2)
const snapIdx = stages.findIndex((s) => s.tag === 'after tSplit4#2');
const nbrs = stages[snapIdx].nbrs694 || [];
// rebuild the base state to get P/SP at that snapshot
{
  const [P2, S0] = planarizeLines(Lm, eps);
  let S2 = S0;
  S2 = pipeline.repairSnap(P2, S2, eps, scale).SP; S2 = pipeline.dedupeEdges(S2).SP;
  S2 = pipeline.sliverCollapse(P2, S2, eps, scale, 2).SP; S2 = pipeline.dedupeEdges(S2).SP;
  S2 = pipeline.tSplit4(P2, S2.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; S2 = pipeline.dedupeEdges(S2).SP;
  S2 = pipeline.splitInteriorHits(P2, S2, eps, scale).SP; S2 = pipeline.dedupeEdges(S2).SP;
  S2 = pipeline.tSplit4(P2, S2.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; S2 = pipeline.dedupeEdges(S2).SP;
  const P3 = P2, SP3 = S2;
  // base direction: pick first neighbor with max length
  const vx = P3[nbrs[0]][0] - P3[694][0], vy = P3[nbrs[0]][1] - P3[694][1];
  const L0 = Math.hypot(vx, vy); const u = [vx / L0, vy / L0];
  const intervals = nbrs.map((w) => {
    const wx = P3[w][0] - P3[694][0], wy = P3[w][1] - P3[694][1];
    const proj = wx * u[0] + wy * u[1];
    const perp = Math.abs(wx * (-u[1]) + wy * u[0]);
    return { w, proj_eps: +(proj / eps).toFixed(2), perp_eps: +(perp / eps).toFixed(3), len_eps: +(Math.hypot(wx, wy) / eps).toFixed(1),
      interval: [0, +(Math.min(proj, 0) / eps).toFixed(2)] };
  });
  console.log('interval arrangement (relative to 694, u = dir to', nbrs[0], '):', JSON.stringify(intervals.sort((a, b) => a.proj_eps - b.proj_eps)));
  fs.mkdirSync(OUTDIR, { recursive: true });
  fs.writeFileSync(path.join(OUTDIR, 'collinear-interval-arrangement.json'), JSON.stringify({ vertex: 694, u, intervals }, null, 2));
}
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'stage-origin-comparison.json'), JSON.stringify(stages, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'summary.json'), JSON.stringify({ stages: stages.map((s) => ({ tag: s.tag, V: s.V, E: s.E, has694: s.has694, deg694: s.nbrs694 ? s.nbrs694.length : null })) }, null, 2));
console.log('written artifacts/m6-14/*');
