#!/usr/bin/env node
/**
 * audit-m6-23-normalized-s0-s1.js —— M6-23：S0 vs S1 最终状态规范化拓扑对照（reschTriTessellation）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));
const { planarizeLines } = require(path.join(REPO, 'src/solver/defox/planarize-bruteforce.js'));
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces'));

const OUTDIR = path.join(REPO, 'artifacts', 'm6-23');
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

function tSplit4Mode(P, SP, eps, scale, maxIter, T, mode) {
  const TT = T === undefined ? 2 * eps : T;
  let total = 0; const skips = [];
  for (let it = 0; it < maxIter; it++) {
    const cell = Math.max(scale / 256, eps);
    const vgrid = new Map();
    for (let v = 0; v < P.length; v++) { const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell); const kk = gx + ':' + gy; if (!vgrid.has(kk)) vgrid.set(kk, []); vgrid.get(kk).push(v); }
    const toRemove = new Set(); const toAdd = []; let splits = 0;
    const fresh = new Set(); const pk = (x, y) => (x < y ? x + '_' + y : y + '_' + x);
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
      if (mode === 'S1' && fresh.has(pk(a, b))) { skips.push({ it, a, b, hitV }); continue; }
      if (mode === 'S1') { fresh.add(pk(a, hitV)); fresh.add(pk(hitV, b)); }
      toRemove.add(e); toAdd.push([a, hitV], [hitV, b]); splits++;
    }
    if (splits === 0) return { SP, iters: it, total, skips, converged: true };
    total += splits;
    SP = pipeline.dedupeEdges(SP.filter((_, i) => !toRemove.has(i)).concat(toAdd)).SP;
  }
  return { SP, iters: maxIter, total, skips, converged: false };
}

function orbitInfo(P, SP) {
  const VV = pipeline.buildRotation(P, SP);
  const prev = (l, x) => { const i = l.indexOf(x); return l[(i - 1 + l.length) % l.length]; };
  const dartOrbit = new Map(); const cycles = []; let o = 0;
  for (const [a, b] of SP) for (const [s, t] of [[a, b], [b, a]]) {
    if (dartOrbit.has(s + '>' + t)) continue;
    const id = o++; let i = s, j = t; const cyc = [];
    while (!dartOrbit.has(i + '>' + j)) { dartOrbit.set(i + '>' + j, id); cyc.push(i + '>' + j); const w = prev(VV[j], i); i = j; j = w; }
    cycles.push(cyc);
  }
  return { VV, dartOrbit, cycles };
}

const s0 = sliverState();
const r0 = tSplit4Mode(s0.P.map((p) => p.slice()), s0.SP.map((e) => e.slice()), eps, scale, 20, 2 * eps, 'S0');
const r1 = tSplit4Mode(s0.P.map((p) => p.slice()), s0.SP.map((e) => e.slice()), eps, scale, 20, 2 * eps, 'S1');
console.log('S0: iters', r0.iters, 'total', r0.total, 'converged', r0.converged, 'E', r0.SP.length);
console.log('S1: iters', r1.iters, 'total', r1.total, 'converged', r1.converged, 'E', r1.SP.length, 'skips', r1.skips.length);

fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 's0-final.json'), JSON.stringify({ P: s0.P, SP: r0.SP }));
fs.writeFileSync(path.join(OUTDIR, 's1-final.json'), JSON.stringify({ P: s0.P, SP: r1.SP }));
fs.writeFileSync(path.join(OUTDIR, 'fresh-edge-skip-log.json'), JSON.stringify(r1.skips, null, 2));

// ---- compare edge sets
const key = (a, b) => (a < b ? a + '_' + b : b + '_' + a);
const E0 = new Set(r0.SP.map(([a, b]) => key(a, b))), E1 = new Set(r1.SP.map(([a, b]) => key(a, b)));
const only0 = [...E0].filter((k) => !E1.has(k)), only1 = [...E1].filter((k) => !E0.has(k));
console.log('edge sets: |E0|', E0.size, '|E1|', E1.size, 'common', [...E0].filter((k) => E1.has(k)).length, 'only0', only0.length, 'only1', only1.length);

// ---- adjacency/rotation
const o0 = orbitInfo(s0.P, r0.SP), o1 = orbitInfo(s0.P, r1.SP);
let adjDiff = 0, rotDiff = 0;
const cycEq = (a, b) => { if (!a || !b) return true; const n = a.length; if (b.length !== n) return false; if (!n) return true;
  for (let s2 = 0; s2 < n; s2++) { let ok = true; for (let i = 0; i < n; i++) if (a[(s2 + i) % n] !== b[i]) { ok = false; break; } if (ok) return true; } return false; };
for (let v = 0; v < s0.P.length; v++) {
  const a = o0.VV[v], b = o1.VV[v];
  if (!a || !b) continue;
  const sa = new Set(a), sb = new Set(b);
  if (sa.size !== sb.size || [...sa].some((x) => !sb.has(x))) adjDiff++;
  else if (!cycEq(a, b)) rotDiff++;
}
console.log('adjDiff', adjDiff, 'rotDiff', rotDiff, 'faces0', o0.cycles.length, 'faces1', o1.cycles.length);
fs.writeFileSync(path.join(OUTDIR, 'normalized-rotation-diff.json'), JSON.stringify({ adjDiff, rotDiff, faces0: o0.cycles.length, faces1: o1.cycles.length }, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'vertex-correspondence.json'), JSON.stringify({ note: 'same P base; no id renumbering since both start from same sliver state and no new vertices created by tSplit4' }, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'face-dart-diff.json'), JSON.stringify({ faces0: o0.cycles.length, faces1: o1.cycles.length,
  orbitSizes0: o0.cycles.map((c) => c.length), orbitSizes1: o1.cycles.map((c) => c.length) }, null, 2));
console.log('done');
