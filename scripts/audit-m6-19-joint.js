#!/usr/bin/env node
/**
 * audit-m6-19-joint.js —— M6-19：三次命中的联合反事实 + 候选重现追踪 + 容差敏感性（只读）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));
const { planarizeLines } = require(path.join(REPO, 'src/solver/defox/planarize-bruteforce.js'));
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces'));

const OUTDIR = path.join(REPO, 'artifacts', 'm6-19');
const fold = normalizeFaces(JSON.parse(fs.readFileSync('/tmp/hw84/Tessellations__reschTriTessellation.fold', 'utf8'))).foldData;
const L = pipeline.foldToLines(fold);
const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
const Lm = pipeline.mergeCollinear(L, eps);

function sliverState() {
  const [P, S0] = planarizeLines(Lm, eps);
  let S = S0;
  S = pipeline.repairSnap(P, S, eps, scale).SP; S = pipeline.dedupeEdges(S).SP;
  S = pipeline.sliverCollapse(P, S, eps, scale, 2).SP; S = pipeline.dedupeEdges(S).SP;
  return { P, SP: S };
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
  const deg = (v) => SP.filter(([a, b]) => a === v || b === v).length;
  return { V: new Set(SP.flat()).size, E: SP.length, faces: o, ties: pipeline.collectAngTies(P, SP).length, zero, dup,
    deg694: deg(694), deg6730: deg(6730), deg1005: deg(1005),
    has_694_6730: SP.some(([a, b]) => (a === 694 && b === 6730) || (a === 6730 && b === 694)) };
}

function tSplit4Run(P, SP, eps, scale, maxIter, T, opts = {}) {
  const TT = T === undefined ? 2 * eps : T;
  let total = 0; const accepted = []; const trace = [];
  for (let it = 0; it < maxIter; it++) {
    const cell = Math.max(scale / 256, eps);
    const vgrid = new Map();
    for (let v = 0; v < P.length; v++) { const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell); const kk = gx + ':' + gy; if (!vgrid.has(kk)) vgrid.set(kk, []); vgrid.get(kk).push(v); }
    const hasEdge = (x, y) => SP.some(([a, b]) => (a === x && b === y) || (a === y && b === x));
    trace.push({ it, has_990_6730: hasEdge(990, 6730), has_694_6730: hasEdge(694, 6730) });
    const toRemove = new Set(); const toAdd = []; let splits = 0;
    for (let e = 0; e < SP.length; e++) {
      if (toRemove.has(e)) continue;
      const [a, b] = SP[e];
      const ax = P[a][0], ay = P[a][1], bx = P[b][0], by = P[b][1];
      const dx = bx - ax, dy = by - ay; const L2e = dx * dx + dy * dy;
      if (L2e === 0) continue;
      const x0 = Math.floor((Math.min(ax, bx) - eps) / cell), x1 = Math.floor((Math.max(ax, bx) + eps) / cell);
      const y0 = Math.floor((Math.min(ay, by) - eps) / cell), y1 = Math.floor((Math.max(ay, by) + eps) / cell);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > 200) continue;
      let hitV = -1;
      for (let gx = x0; gx <= x1 && hitV < 0; gx++) for (let gy = y0; gy <= y1 && hitV < 0; gy++) {
        const arr = vgrid.get(gx + ':' + gy); if (!arr) continue;
        for (const v of arr) {
          if (v === a || v === b) continue;
          const t = ((P[v][0] - ax) * dx + (P[v][1] - ay) * dy) / L2e;
          if (t <= 1e-9 || t >= 1 - 1e-9) continue;
          const px = ax + t * dx, py = ay + t * dy;
          const d = Math.hypot(P[v][0] - px, P[v][1] - py);
          if (d <= (opts.hitTol !== undefined ? opts.hitTol : eps)) { hitV = v; break; }
        }
      }
      if (hitV < 0) continue;
      const l1 = Math.hypot(P[hitV][0] - ax, P[hitV][1] - ay), l2 = Math.hypot(bx - P[hitV][0], by - P[hitV][1]);
      if (Math.min(l1, l2) < TT) continue;
      if (opts.skip && opts.skip(a, b, hitV)) continue;
      toRemove.add(e); toAdd.push([a, hitV], [hitV, b]); splits++;
      accepted.push({ it, a, b, hitV });
    }
    if (splits === 0) return { SP, accepted, iters: it, total, trace };
    total += splits;
    SP = pipeline.dedupeEdges(SP.filter((_, i) => !toRemove.has(i)).concat(toAdd)).SP;
  }
  return { SP, accepted, iters: maxIter, total, trace };
}

const s0 = sliverState();
// ---- Task A: trace (990,6730) state across iters
{
  const r = tSplit4Run(s0.P, s0.SP, eps, scale, 40, 2 * eps, {});
  console.log('trace (first 12 iters):', JSON.stringify(r.trace.slice(0, 12)));
  fs.mkdirSync(OUTDIR, { recursive: true });
  fs.writeFileSync(path.join(OUTDIR, 'repeated-candidate-trace.json'), JSON.stringify({ trace: r.trace.slice(0, 20),
    accepted990: r.accepted.filter((x) => (x.a === 990 && x.b === 6730) || (x.a === 6730 && x.b === 990)) }, null, 2));
}

// ---- Task B: joint blocking M0..M3
const is990 = (a, b, hitV) => hitV === 694 && ((a === 990 && b === 6730) || (a === 6730 && b === 990));
const isit0 = (a, b, hitV) => hitV === 694 && ((a === 6730 && b === 6870) || (a === 6870 && b === 6730));
const variants = {
  M0: null,
  M1: (a, b, h) => isit0(a, b, h),
  M2: (a, b, h) => is990(a, b, h),
  M3: (a, b, h) => isit0(a, b, h) || is990(a, b, h),
};
const resM = {};
for (const [name, skip] of Object.entries(variants)) {
  const P = s0.P.map((p) => p.slice()); const SP = s0.SP.map((e) => e.slice());
  const r = tSplit4Run(P, SP, eps, scale, 40, 2 * eps, { skip });
  let s = r.SP;
  s = pipeline.dedupeEdges(s).SP;
  s = pipeline.splitInteriorHits(P, s, eps, scale).SP; s = pipeline.dedupeEdges(s).SP;
  s = pipeline.tSplit4(P, s.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; s = pipeline.dedupeEdges(s).SP;
  s = pipeline.repairTies(P, s, eps).SP;
  resM[name] = { tsTotal: r.total, tsIters: r.iters, ...topo(P, s) };
  console.log(name, JSON.stringify(resM[name]));
}
fs.writeFileSync(path.join(OUTDIR, 'joint-block-counterfactual.json'), JSON.stringify(resM, null, 2));

// ---- Task C: tolerance sensitivity on hit acceptance (perp <= k*eps)
{
  const out = {};
  for (const k of [0.1, 0.2, 0.3, 0.4, 0.5]) {
    const P = s0.P.map((p) => p.slice()); const SP = s0.SP.map((e) => e.slice());
    const r = tSplit4Run(P, SP, eps, scale, 40, 2 * eps, { hitTol: k * eps });
    let s = r.SP;
    s = pipeline.dedupeEdges(s).SP;
    s = pipeline.splitInteriorHits(P, s, eps, scale).SP; s = pipeline.dedupeEdges(s).SP;
    s = pipeline.tSplit4(P, s.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; s = pipeline.dedupeEdges(s).SP;
    s = pipeline.repairTies(P, s, eps).SP;
    out[k] = { tsTotal: r.total, tsIters: r.iters, ...topo(P, s) };
    console.log('tol', k, JSON.stringify(out[k]));
  }
  fs.writeFileSync(path.join(OUTDIR, 'tolerance-sensitivity.json'), JSON.stringify(out, null, 2));
}
console.log('done');
