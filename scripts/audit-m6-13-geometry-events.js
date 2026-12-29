#!/usr/bin/env node
/**
 * audit-m6-13-geometry-events.js —— M6-13：几何退化事件分类 + 策略模拟（只读）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));

const SNAP = path.join(REPO, 'artifacts', 'm6-9', 'baseline_snapshot.json');
const PERT = path.join(REPO, 'artifacts', 'm6-9', 'perturbations.jsonl');
const OUTDIR = path.join(REPO, 'artifacts', 'm6-13');
const THRESH = [0.01, 0.05, 0.1, 0.25, 0.5, 1.0];

const snap = JSON.parse(fs.readFileSync(SNAP, 'utf8'));
const P0 = snap.P, SP0 = snap.SP, eps = snap.eps, scale = snap.scale;
const V0 = P0.length;

const pairKey = (e1, e2) => { const k1 = e1.join('_'), k2 = e2.join('_'); return k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1; };
const hitsOf = (P) => pipeline.interiorIntersections(P, SP0, eps, scale);

function hitGeom(P, h) {
  const [a, b] = SP0[h.i], [c, d] = SP0[h.j];
  const A = P[a], B = P[b], C = P[c], D = P[d];
  const L1 = Math.hypot(B[0] - A[0], B[1] - A[1]), L2 = Math.hypot(D[0] - C[0], D[1] - C[1]);
  const tA = Math.hypot(h.p[0] - A[0], h.p[1] - A[1]) / L1;
  const tB = Math.hypot(h.p[0] - C[0], h.p[1] - C[1]) / L2;
  const v1 = [B[0] - A[0], B[1] - A[1]], v2 = [D[0] - C[0], D[1] - C[1]];
  const sin = (v1[0] * v2[1] - v1[1] * v2[0]) / (L1 * L2);
  return { e1: [a, b], e2: [c, d], p: h.p, tA, tB,
    dEndA: Math.min(tA, 1 - tA) * L1 / eps, dEndB: Math.min(tB, 1 - tB) * L2 / eps,
    sin, absSin: Math.abs(sin),
    minEndDist: Math.min(Math.min(tA, 1 - tA) * L1, Math.min(tB, 1 - tB) * L2) / eps };
}
function classify(g, thr) {
  // degenerate checks first
  if (g.absSin < 1e-9) return 'COLLINEAR_OVERLAP';
  if (g.minEndDist <= thr) return 'NEAR_ENDPOINT_CROSSING';
  return 'PROPER_CROSSING';
}

function buildWithHits(P, SP, hits) {
  const clusters = [];
  const clusterOf = (pt) => { for (const c of clusters) if (Math.hypot(c.p[0] - pt[0], c.p[1] - pt[1]) <= eps) return c; const c = { p: pt[0] !== undefined ? [pt[0], pt[1]] : [pt[0], pt[1]] }; clusters.push(c); return c; };
  const perEdge = new Map();
  for (const h of hits) {
    const c = clusterOf(h.p);
    if (c.id === undefined) { c.id = P.length; P.push([c.p[0], c.p[1]]); }
    for (const k of [h.i, h.j]) {
      const [a, b] = SP[k]; const A = P[a], B = P[b];
      const dx = B[0] - A[0], dy = B[1] - A[1]; const L2 = dx * dx + dy * dy;
      if (L2 === 0) continue;
      const t = ((c.p[0] - A[0]) * dx + (c.p[1] - A[1]) * dy) / L2;
      if (!(t > 1e-9 && t < 1 - 1e-9)) continue;
      if (!perEdge.has(k)) perEdge.set(k, new Map());
      perEdge.get(k).set(c.id, t);
    }
  }
  const out = [];
  for (let k = 0; k < SP.length; k++) {
    const [a, b] = SP[k];
    if (!perEdge.has(k)) { out.push([a, b]); continue; }
    const arr = [...perEdge.get(k)].map(([vid, t]) => ({ vid, t })).sort((x, y) => x.t - y.t);
    const chain = [a, ...arr.map((x) => x.vid), b];
    for (let i = 0; i + 1 < chain.length; i++) out.push([chain[i], chain[i + 1]]);
  }
  return pipeline.dedupeEdges(out).SP;
}
function topo(P, SP) {
  const VV = pipeline.buildRotation(P, SP);
  const prev = (l, x) => { const i = l.indexOf(x); return l[(i - 1 + l.length) % l.length]; };
  const vis = new Set(); let o = 0;
  for (const [a, b] of SP) for (const [s, t] of [[a, b], [b, a]]) {
    if (vis.has(s + '>' + t)) continue; o++; let i = s, j = t;
    while (!vis.has(i + '>' + j)) { vis.add(i + '>' + j); const w = prev(VV[j], i); i = j; j = w; }
  }
  let zero = 0; for (const [a, b] of SP) if (Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) < eps) zero++;
  const seen = new Set(); let dup = 0; for (const [a, b] of SP) { const k = a < b ? a + '_' + b : b + '_' + a; if (seen.has(k)) dup++; seen.add(k); }
  return { V: new Set(SP.flat()).size, E: SP.length, faces: o, ties: pipeline.collectAngTies(P, SP).length, zero, dup };
}

const pert = fs.readFileSync(PERT, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const sens = pert.filter((r) => r.faces !== 4328 || r.dup > 0);

// ---------- A. classification of extra hits
const baseHits = hitsOf(P0);
const baseKeys = new Set(baseHits.map((h) => pairKey(SP0[h.i], SP0[h.j])));
const geoClass = [];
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
  for (const h of hs) {
    const k = pairKey(SP0[h.i], SP0[h.j]);
    if (baseKeys.has(k)) continue;
    const g = hitGeom(P, h);
    const classes = {}; for (const th of THRESH) classes[th] = classify(g, th);
    geoClass.push({ sample: [s.group, s.endpoint, s.direction, s.deltaEps], ...g, classes,
      isCollinearOverlap: g.absSin < 1e-9 });
  }
}
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'geometric-event-classification.json'), JSON.stringify(geoClass, null, 2));
const classByThr = {};
for (const th of THRESH) classByThr[th] = geoClass.reduce((m, g) => { const c = g.classes[th]; m[c] = (m[c] || 0) + 1; return m; }, {});
console.log('geo class by threshold:', JSON.stringify(classByThr));

// ---------- B. collinear edge chains near 694
{
  const adj = new Map(); for (const [a, b] of SP0) { if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []); adj.get(a).push(b); adj.get(b).push(a); }
  const nbrs = adj.get(694) || [];
  const edges = nbrs.map((w) => [694, w]);
  // for each pair of edges sharing 694, compute collinearity & overlap
  const chains = [];
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const [a1, b1] = edges[i], [a2, b2] = edges[j];
    const v1 = [P0[b1][0] - P0[a1][0], P0[b1][1] - P0[a1][1]];
    const v2 = [P0[b2][0] - P0[a2][0], P0[b2][1] - P0[a2][1]];
    const L1 = Math.hypot(...v1), L2 = Math.hypot(...v2);
    const sin = Math.abs((v1[0] * v2[1] - v1[1] * v2[0]) / (L1 * L2));
    if (sin > 1e-9) continue;
    const u = [v1[0] / L1, v1[1] / L1];
    const proj = (Q) => (Q[0] - P0[a1][0]) * u[0] + (Q[1] - P0[a1][1]) * u[1];
    const i1 = [0, L1], i2 = [proj(P0[a2]), proj(P0[b2])].sort((x, y) => x - y);
    const ov = Math.max(0, Math.min(i1[1], i2[1]) - Math.max(i1[0], i2[0]));
    chains.push({ e1: edges[i], e2: edges[j], sinAngle: +sin.toExponential(2), L1_eps: +(L1 / eps).toFixed(1), L2_eps: +(L2 / eps).toFixed(1), overlap_eps: +(ov / eps).toFixed(2) });
  }
  fs.writeFileSync(path.join(OUTDIR, 'collinear-edge-chains.json'), JSON.stringify({ vertex: 694, degree: nbrs.length, edges, collinearPairs: chains }, null, 2));
  console.log('694 edges', JSON.stringify(edges), 'collinearPairs', JSON.stringify(chains));
}

// ---------- C. multi-hit event groups + strategy simulation
const strat = [];
for (const s of sens) {
  const Pbase = P0.map((p) => p.slice());
  const dlt = s.deltaEps * eps, v = s.endpoint;
  let edge;
  if (s.group === 'E2-1') edge = (v === 338 || v === 1005) ? [338, 1005] : [6729, 7702];
  else edge = (v === 4414 || v === 5205) ? [4414, 5205] : (v === 3578 ? [3578, 7863] : [3443, 7863]);
  const vx = P0[edge[1]][0] - P0[edge[0]][0], vy = P0[edge[1]][1] - P0[edge[0]][1];
  const nn = Math.hypot(vx, vy); const nx = -vy / nn, ny = vx / nn;
  const dirs = { '+x': [1, 0], '-x': [-1, 0], '+y': [0, 1], '-y': [0, -1], '+n': [nx, ny], '-n': [-nx, -ny] };
  const dv = dirs[s.direction];
  Pbase[v] = [Pbase[v][0] + dv[0] * dlt, Pbase[v][1] + dv[1] * dlt];
  const hs = hitsOf(Pbase);

  // S0: baseline (all hits split)
  const P0c = Pbase.map((p) => p.slice());
  const S0 = topo(P0c, buildWithHits(P0c, SP0, hs));

  // S1 EVENT_DEDUP: drop collinear-overlap hits (they are overlap events)
  const hs1 = hs.filter((h) => { const g = hitGeom(Pbase, h); return g.absSin >= 1e-9; });
  const P1c = Pbase.map((p) => p.slice());
  const S1 = topo(P1c, buildWithHits(P1c, SP0, hs1));

  // S2 ENDPOINT_AWARE: drop near-endpoint hits (minEndDist <= 0.25 eps) -> treat as endpoint contact
  const hs2 = hs.filter((h) => { const g = hitGeom(Pbase, h); return g.minEndDist > 0.25; });
  const P2c = Pbase.map((p) => p.slice());
  const S2 = topo(P2c, buildWithHits(P2c, SP0, hs2));

  strat.push({ sample: [s.group, s.endpoint, s.direction, s.deltaEps], S0, S1, S2 });
}
fs.writeFileSync(path.join(OUTDIR, 'multi-hit-event-groups.json'), JSON.stringify(strat.map((x) => ({ sample: x.sample })), null, 2));
fs.writeFileSync(path.join(OUTDIR, 'strategy-simulation.json'), JSON.stringify(strat, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'topology-regression.json'), JSON.stringify({ note: 'S0/S1/S2 topology per sample see strategy-simulation.json' }, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'summary.json'), JSON.stringify({ sensitive: sens.length, extraHits: geoClass.length, classByThr }, null, 2));
console.log('strategy sample 0:', JSON.stringify(strat[0]));
console.log('S0 vs S1 vs S2 faces distribution:',
  JSON.stringify(strat.reduce((m, x) => { m[`S0:${x.S0.faces}`] = (m[`S0:${x.S0.faces}`] || 0) + 1; m[`S1:${x.S1.faces}`] = (m[`S1:${x.S1.faces}`] || 0) + 1; m[`S2:${x.S2.faces}`] = (m[`S2:${x.S2.faces}`] || 0) + 1; return m; }, {})));
