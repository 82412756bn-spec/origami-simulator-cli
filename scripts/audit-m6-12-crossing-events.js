#!/usr/bin/env node
/**
 * audit-m6-12-crossing-events.js —— M6-12：新增交叉事件的几何性质审计（只读）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));

const SNAP = path.join(REPO, 'artifacts', 'm6-9', 'baseline_snapshot.json');
const PERT = path.join(REPO, 'artifacts', 'm6-9', 'perturbations.jsonl');
const OUTDIR = path.join(REPO, 'artifacts', 'm6-12');

const snap = JSON.parse(fs.readFileSync(SNAP, 'utf8'));
const P0 = snap.P, SP0 = snap.SP, eps = snap.eps, scale = snap.scale;

function hitsOf(P) { return pipeline.interiorIntersections(P, SP0, eps, scale); }
const pairKey = (e1, e2) => { const k1 = e1.join('_'), k2 = e2.join('_'); return k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1; };

function detail(P, h) {
  const [a, b] = SP0[h.i], [c, d] = SP0[h.j];
  const A = P[a], B = P[b], C = P[c], D = P[d];
  const L1 = Math.hypot(B[0] - A[0], B[1] - A[1]), L2 = Math.hypot(D[0] - C[0], D[1] - C[1]);
  const tA = Math.hypot(h.p[0] - A[0], h.p[1] - A[1]) / L1;
  const tB = Math.hypot(h.p[0] - C[0], h.p[1] - C[1]) / L2;
  const v1 = [B[0] - A[0], B[1] - A[1]], v2 = [D[0] - C[0], D[1] - C[1]];
  const sin = (v1[0] * v2[1] - v1[1] * v2[0]) / (L1 * L2);
  const shared = [a, b].filter((x) => [c, d].includes(x));
  return { e1: [a, b], e2: [c, d], p: [+h.p[0].toFixed(4), +h.p[1].toFixed(4)],
    tA: +tA.toFixed(5), tB: +tB.toFixed(5),
    minEndDistA_eps: +(Math.min(tA, 1 - tA) * L1 / eps).toFixed(2),
    minEndDistB_eps: +(Math.min(tB, 1 - tB) * L2 / eps).toFixed(2),
    sinAngle: +sin.toExponential(3), angleDeg: +(Math.asin(Math.min(1, Math.abs(sin))) * 180 / Math.PI).toFixed(4),
    shared: shared.length ? shared[0] : null };
}

// baseline hits
const hb = hitsOf(P0);
const baseKeys = new Set(hb.map((h) => pairKey(SP0[h.i], SP0[h.j])));
console.log('baseline hits', hb.length, JSON.stringify(hb.map((h) => [SP0[h.i], SP0[h.j]])));

const pert = fs.readFileSync(PERT, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const sens = pert.filter((r) => r.faces !== 4328 || r.dup > 0);
console.log('sensitive', sens.length);

const perSample = [];
for (const s of sens) {
  const P = P0.map((p) => p.slice());
  const dlt = s.deltaEps * eps, v = s.endpoint;
  let edge;
  if (s.group === 'E2-1') edge = (v === 338 || v === 1005) ? [338, 1005] : [6729, 7702];
  else edge = (v === 4414 || v === 5205) ? [4414, 5205] : (v === 3578 ? [3578, 7863] : [3443, 7863]);
  const vx = P0[edge[1]][0] - P0[edge[0]][0], vy = P0[edge[1]][1] - P0[edge[0]][1];
  const nn = Math.hypot(vx, vy); const nx = -vy / nn, ny = vx / nn;
  const dirs = { '+x': [1, 0], '-x': [-1, 0], '+y': [0, 1], '-y': [0, -1], '+n': [nx, ny], '-n': [-nx, -ny] };
  const dv = dirs[s.direction];
  P[v] = [P[v][0] + dv[0] * dlt, P[v][1] + dv[1] * dlt];
  const hs = hitsOf(P);
  const extras = hs.filter((h) => !baseKeys.has(pairKey(SP0[h.i], SP0[h.j])));
  const ed = extras.map((h) => detail(P, h));
  // cluster multiplicity
  const clusters = [];
  for (const h of hs) {
    let c = clusters.find((c) => Math.hypot(c.p[0] - h.p[0], c.p[1] - h.p[1]) <= eps);
    if (!c) { c = { p: h.p, hits: [] }; clusters.push(c); }
    c.hits.push(h);
  }
  const clusterInfo = clusters.map((c) => ({ n: c.hits.length, p: c.p.map((x) => +x.toFixed(4)),
    keys: c.hits.map((h) => pairKey(SP0[h.i], SP0[h.j])) }));
  perSample.push({ sample: [s.group, s.endpoint, s.direction, s.deltaEps], nHits: hs.length, nExtra: extras.length,
    extras: ed, clusters: clusterInfo });
}

// summaries
const withExtras = perSample.filter((x) => x.nExtra > 0);
console.log('samples with extra hits:', withExtras.length);
const allExtras = perSample.flatMap((x) => x.extras.map((e) => ({ ...e, sample: x.sample })));
console.log('total extra hits:', allExtras.length);
console.log('shared-vertex extras:', allExtras.filter((e) => e.shared !== null).length);
console.log('angleDeg distribution:', JSON.stringify([...new Set(allExtras.map((e) => e.angleDeg))].slice(0, 20)));
console.log('minEndDist small:', JSON.stringify(allExtras.map((e) => Math.min(e.minEndDistA_eps, e.minEndDistB_eps)).sort((a, b) => a - b).slice(0, 20)));

// collinear overlap check for the canonical pair [6730,694] & [694,6872]
function overlapCheck(P, e1, e2) {
  const [a, b] = e1, [c, d] = e2;
  const A = P[a], B = P[b], C = P[c], D = P[d];
  const v1 = [B[0] - A[0], B[1] - A[1]], v2 = [D[0] - C[0], D[1] - C[1]];
  const L1 = Math.hypot(...v1), L2 = Math.hypot(...v2);
  const sin = (v1[0] * v2[1] - v1[1] * v2[0]) / (L1 * L2);
  // project both onto v1 direction
  const u = [v1[0] / L1, v1[1] / L1];
  const proj = (Q) => (Q[0] - A[0]) * u[0] + (Q[1] - A[1]) * u[1];
  const i1 = [0, L1], i2 = [proj(C), proj(D)].sort((x, y) => x - y);
  const lo = Math.max(i1[0], i2[0]), hi = Math.min(i1[1], i2[1]);
  return { sinAngle: +sin.toExponential(3), angleDeg: +(Math.asin(Math.min(1, Math.abs(sin))) * 180 / Math.PI).toFixed(4),
    overlapLen_eps: +((Math.max(0, hi - lo)) / eps).toFixed(2), L1_eps: +(L1 / eps).toFixed(1), L2_eps: +(L2 / eps).toFixed(1) };
}
console.log('overlap [6730,694] vs [694,6872]:', JSON.stringify(overlapCheck(P0, [6730, 694], [694, 6872])));

fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'crossing-event-classification.json'), JSON.stringify(perSample, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'collinear-overlap-audit.json'), JSON.stringify({ canonical: overlapCheck(P0, [6730, 694], [694, 6872]),
  shorts: allExtras.filter((e) => e.shared !== null).slice(0, 50) }, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'endpoint-proximity-audit.json'), JSON.stringify(allExtras.map((e) => ({ sample: e.sample, e1: e.e1, e2: e.e2,
  tA: e.tA, tB: e.tB, minEndDistA_eps: e.minEndDistA_eps, minEndDistB_eps: e.minEndDistB_eps })), null, 2));
fs.writeFileSync(path.join(OUTDIR, 'multi-hit-cluster-audit.json'), JSON.stringify(perSample.map((x) => ({ sample: x.sample, clusters: x.clusters })), null, 2));
fs.writeFileSync(path.join(OUTDIR, 'summary.json'), JSON.stringify({ totalSensitive: sens.length, withExtras: withExtras.length,
  totalExtraHits: allExtras.length, sharedVertexExtras: allExtras.filter((e) => e.shared !== null).length }, null, 2));
console.log('written artifacts/m6-12/*');
