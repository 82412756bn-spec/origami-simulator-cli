#!/usr/bin/env node
/**
 * audit-m6-18-edge-origin.js —— M6-18：694–6730 的生成重放 + 来源链 + 单边反事实（只读）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));
const { planarizeLines } = require(path.join(REPO, 'src/solver/defox/planarize-bruteforce.js'));
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces'));

const OUTDIR = path.join(REPO, 'artifacts', 'm6-18');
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

// ---- logged tSplit4 with skip hook
function tSplit4Hook(P, SP, eps, scale, maxIter, T, opts = {}) {
  const TT = T === undefined ? 2 * eps : T;
  let total = 0; const accepted = [];
  for (let it = 0; it < maxIter; it++) {
    const cell = Math.max(scale / 256, eps);
    const vgrid = new Map();
    for (let v = 0; v < P.length; v++) { const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell); const kk = gx + ':' + gy; if (!vgrid.has(kk)) vgrid.set(kk, []); vgrid.get(kk).push(v); }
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
          if (Math.hypot(P[v][0] - px, P[v][1] - py) <= eps) { hitV = v; break; }
        }
      }
      if (hitV < 0) continue;
      const l1 = Math.hypot(P[hitV][0] - ax, P[hitV][1] - ay), l2 = Math.hypot(bx - P[hitV][0], by - P[hitV][1]);
      if (Math.min(l1, l2) < TT) continue;
      if (opts.skip && opts.skip(a, b, hitV, it)) continue;
      const t = ((P[hitV][0] - ax) * dx + (P[hitV][1] - ay) * dy) / L2e;
      const px = ax + t * dx, py = ay + t * dy;
      const perp = Math.hypot(P[hitV][0] - px, P[hitV][1] - py);
      accepted.push({ it, a, b, hitV, t: +t.toFixed(5), perp_eps: +(perp / eps).toFixed(3), l1_eps: +(l1 / eps).toFixed(1), l2_eps: +(l2 / eps).toFixed(1), L_eps: +(Math.hypot(dx, dy) / eps).toFixed(1) });
      toRemove.add(e); toAdd.push([a, hitV], [hitV, b]); splits++;
    }
    if (splits === 0) return { SP, accepted, iters: it, total };
    total += splits;
    SP = pipeline.dedupeEdges(SP.filter((_, i) => !toRemove.has(i)).concat(toAdd)).SP;
  }
  return { SP, accepted, iters: maxIter, total };
}

// ---- Task A: replay
const s0 = sliverState();
const r0 = tSplit4Hook(s0.P, s0.SP, eps, scale, 40, 2 * eps, {});
console.log('tSplit4#1 iters', r0.iters, 'total', r0.total, 'accepted', r0.accepted.length);
const focus = r0.accepted.filter((x) => x.hitV === 694 || x.hitV === 6730 || [x.a, x.b].some((y) => y === 694 || y === 6730));
console.log('splits involving 694/6730:', focus.length);
for (const f of focus) console.log('  ', JSON.stringify(f));
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'edge-origin-replay.json'), JSON.stringify({ accepted: focus }, null, 2));

// which split made 694–6730?
const made = r0.accepted.filter((x) => x.hitV === 694 && (x.a === 6730 || x.b === 6730));
console.log('splits creating edge 694-6730:', JSON.stringify(made));

// ---- Task C: block that specific split (first occurrence only)
const r1 = tSplit4Hook(s0.P.map((p) => p.slice()), s0.SP.map((e) => e.slice()), eps, scale, 40, 2 * eps, {
  skip: (a, b, hitV) => hitV === 694 && ((a === 6730 && b === 6870) || (a === 6870 && b === 6730)),
});
console.log('C1 blocked tSplit4: iters', r1.iters, 'total', r1.total, 'has 694-6730 after:', r1.SP.some(([a, b]) => (a === 694 && b === 6730) || (a === 6730 && b === 694)));
console.log('C0 vs C1 after tSplit4#1:', JSON.stringify({ C0: topo(s0.P, r0.SP), C1: topo(s0.P, r1.SP) }));

// continue both to end
function continuePipeline(P, SP) {
  let s = SP;
  s = pipeline.dedupeEdges(s).SP;
  s = pipeline.splitInteriorHits(P, s, eps, scale).SP; s = pipeline.dedupeEdges(s).SP;
  s = pipeline.tSplit4(P, s.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; s = pipeline.dedupeEdges(s).SP;
  try { s = pipeline.repairTies(P, s, eps).SP; } catch (e) { console.log('repairTies err', e.message); }
  return s;
}
const Pc0 = s0.P.map((p) => p.slice()), Pc1 = s0.P.map((p) => p.slice());
const SPc0 = continuePipeline(Pc0, r0.SP);
const SPc1 = continuePipeline(Pc1, r1.SP);
console.log('C0 final', JSON.stringify(topo(Pc0, SPc0)));
console.log('C1 final', JSON.stringify(topo(Pc1, SPc1)));
fs.writeFileSync(path.join(OUTDIR, 'edge-block-counterfactual.json'), JSON.stringify({ C0: topo(Pc0, SPc0), C1: topo(Pc1, SPc1) }, null, 2));
console.log('done');
