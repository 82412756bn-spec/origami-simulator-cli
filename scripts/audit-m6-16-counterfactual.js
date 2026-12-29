#!/usr/bin/env node
/**
 * audit-m6-16-counterfactual.js —— M6-16：tSplit4 重复命中 / repairTies pass28 contract 的反事实实验（只读）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));
const { planarizeLines } = require(path.join(REPO, 'src/solver/defox/planarize-bruteforce.js'));
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces'));

const OUTDIR = path.join(REPO, 'artifacts', 'm6-16');
const fold = normalizeFaces(JSON.parse(fs.readFileSync('/tmp/hw84/Tessellations__reschTriTessellation.fold', 'utf8'))).foldData;
const L = pipeline.foldToLines(fold);
const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
const Lm = pipeline.mergeCollinear(L, eps);

function initState() {
  const [P, SP0] = planarizeLines(Lm, eps);
  let SP = SP0;
  SP = pipeline.repairSnap(P, SP, eps, scale).SP; SP = pipeline.dedupeEdges(SP).SP;
  SP = pipeline.sliverCollapse(P, SP, eps, scale, 2).SP; SP = pipeline.dedupeEdges(SP).SP;
  return { P, SP };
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
  const deg694 = SP.filter(([a, b]) => a === 694 || b === 694).length;
  const deg1005 = SP.filter(([a, b]) => a === 1005 || b === 1005).length;
  return { V: new Set(SP.flat()).size, E: SP.length, faces: o, ties: pipeline.collectAngTies(P, SP).length, zero, dup, deg694, deg1005 };
}

// ---------------- A: tSplit4 variants
function tSplit4Variant(P, SP, eps, scale, maxIter, T, mode) {
  const TT = T === undefined ? 2 * eps : T;
  let total = 0, seenKey = new Set();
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
      if (mode === 'A1') {
        const k = Math.min(a, b) + '_' + Math.max(a, b) + '|' + hitV;
        if (seenKey.has(k)) continue;   // 同一几何 (edge endpoints, hitV) 只处理一次
        seenKey.add(k);
      }
      if (mode === 'A2') {
        // 如果这条边已经是命中点所在边的分段？不可能（hitV不是端点）。改为：按 hitV+几何点去重
        const k2 = hitV + '|' + Math.round(ax * 1e6) + ',' + Math.round(ay * 1e6) + ',' + Math.round(bx * 1e6) + ',' + Math.round(by * 1e6);
        if (seenKey.has(k2)) continue;
        seenKey.add(k2);
      }
      toRemove.add(e); toAdd.push([a, hitV], [hitV, b]); splits++;
    }
    if (splits === 0) return { SP, iters: it, total, converged: true };
    total += splits;
    SP = pipeline.dedupeEdges(SP.filter((_, i) => !toRemove.has(i)).concat(toAdd)).SP;
  }
  return { SP, iters: maxIter, total, converged: false };
}

const resA = {};
for (const mode of ['A0', 'A1', 'A2']) {
  const { P, SP } = initState();
  const r = tSplit4Variant(P, SP, eps, scale, 40, 2 * eps, mode === 'A0' ? 'A0' : mode);
  resA[mode] = { ...topo(P, r.SP), iters: r.iters, total: r.total, converged: r.converged };
  console.log(mode, JSON.stringify(resA[mode]));
}
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'tsplit4-counterfactual.json'), JSON.stringify(resA, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'repeated-hit-replay.json'), JSON.stringify(resA, null, 2));

// ---------------- B: repairTies pass 28 counterfactual (start from full pipeline state after tSplit4#2)
function pipelineToRepairState() {
  const { P, SP } = initState();
  let s = SP;
  s = tSplit4Variant(P, s, eps, scale, 40, 2 * eps, 'A0').SP; s = pipeline.dedupeEdges(s).SP;
  s = pipeline.splitInteriorHits(P, s, eps, scale).SP; s = pipeline.dedupeEdges(s).SP;
  s = pipeline.tSplit4(P, s.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; s = pipeline.dedupeEdges(s).SP;
  return { P, SP: s };
}
function repairLines(P, SP, opts) {
  const { faceLenOfDart: fld, sameFaceOfDart: sfd, buildRotation } = pipeline;
  const log = [];
  for (let pass = 0; pass < 200; pass++) {
    const ties = pipeline.collectAngTies(P, SP);
    if (!ties.length) break;
    const adjS = new Map();
    for (const [a, b] of SP) { if (!adjS.has(a)) adjS.set(a, new Set()); if (!adjS.has(b)) adjS.set(b, new Set()); adjS.get(a).add(b); adjS.get(b).add(a); }
    const VV = buildRotation(P, SP);
    let changed = false; let act = null;
    for (const { v, a, b } of ties) {
      const hasAB = adjS.get(a) && adjS.get(a).has(b);
      if (!hasAB) continue;
      const lab = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
      if (lab <= 2 * eps) {
        const common = [...adjS.get(a)].filter((z) => adjS.get(b).has(z));
        if (common.length === 1 && common[0] === v) {
          const f1 = fld(P, VV, a, b), f2 = fld(P, VV, b, a);
          if (f1 === 3 || f2 === 3) {
            if (opts && opts.blockContract && opts.blockContract(v, a, b)) continue;
            P[a] = [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2];
            SP = pipeline.dedupeEdges(SP.map(([x, y]) => [x === b ? a : x, y === b ? a : y]).filter(([x, y]) => x !== y)).SP;
            act = { type: 'contract', v, a, b }; changed = true; break;
          }
        }
      }
    }
    if (!changed) {
      for (const { v, a, b } of ties) {
        const lva = Math.hypot(P[a][0] - P[v][0], P[a][1] - P[v][1]);
        const lvb = Math.hypot(P[b][0] - P[v][0], P[b][1] - P[v][1]);
        const longEnd = lva >= lvb ? a : b;
        if (!(adjS.get(v) && adjS.get(v).has(longEnd))) continue;
        if (!sfd(P, VV, v, longEnd)) continue;
        const idx = SP.findIndex(([x, y]) => (x === v && y === longEnd) || (x === longEnd && y === v));
        if (idx < 0) continue;
        SP = SP.filter((_, i) => i !== idx);
        act = { type: 'delete', v, longEnd }; changed = true; break;
      }
    }
    if (!changed) {
      for (const { v, a, b } of ties) {
        const lva = Math.hypot(P[a][0] - P[v][0], P[a][1] - P[v][1]);
        const lvb = Math.hypot(P[b][0] - P[v][0], P[b][1] - P[v][1]);
        const longEnd = lva >= lvb ? a : b, shortEnd = lva >= lvb ? b : a;
        if (!(adjS.get(v) && adjS.get(v).has(longEnd))) continue;
        const dx = P[longEnd][0] - P[v][0], dy = P[longEnd][1] - P[v][1];
        const L2 = dx * dx + dy * dy;
        if (L2 === 0) continue;
        const t = ((P[shortEnd][0] - P[v][0]) * dx + (P[shortEnd][1] - P[v][1]) * dy) / L2;
        if (!(t > 0 && t < 1)) continue;
        const px = P[v][0] + t * dx, py = P[v][1] + t * dy;
        if (Math.hypot(P[shortEnd][0] - px, P[shortEnd][1] - py) > eps) continue;
        const idx = SP.findIndex(([x, y]) => (x === v && y === longEnd) || (x === longEnd && y === v));
        if (idx < 0) continue;
        SP = pipeline.dedupeEdges(SP.filter((_, i) => i !== idx).concat([[v, shortEnd], [shortEnd, longEnd]])).SP;
        act = { type: 'split', v, longEnd, shortEnd }; changed = true; break;
      }
    }
    if (!changed) break;
    log.push({ pass, act });
  }
  return { SP, log };
}

const resB = {};
for (const mode of ['B0', 'B1']) {
  const { P, SP } = pipelineToRepairState();
  const r = repairLines(P, SP, mode === 'B1' ? { blockContract: (v, a, b) => (a === 1005 && b === 694) || (b === 1005 && a === 694) } : null);
  resB[mode] = { ...topo(P, r.SP), passes: r.log.length };
  console.log(mode, JSON.stringify(resB[mode]));
}
fs.writeFileSync(path.join(OUTDIR, 'contract-694-counterfactual.json'), JSON.stringify(resB, null, 2));

// ---------------- C: triangle audit 1005-694-6730
{
  const snap = JSON.parse(fs.readFileSync(path.join(REPO, 'artifacts/m6-9/baseline_snapshot.json'), 'utf8'));
  const P = snap.P, SP = snap.SP;
  const has = (a, b) => SP.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const tri = { edges: { '1005-694': has(1005, 694), '694-6730': has(694, 6730), '6730-1005': has(6730, 1005) },
    len_eps: { '1005-694': +(Math.hypot(P[1005][0] - P[694][0], P[1005][1] - P[694][1]) / eps).toFixed(2),
      '694-6730': +(Math.hypot(P[6730][0] - P[694][0], P[6730][1] - P[694][1]) / eps).toFixed(2),
      '6730-1005': +(Math.hypot(P[6730][0] - P[1005][0], P[6730][1] - P[1005][1]) / eps).toFixed(2) } };
  console.log('triangle', JSON.stringify(tri));
  fs.writeFileSync(path.join(OUTDIR, 'triangle-topology-audit.json'), JSON.stringify(tri, null, 2));
}
fs.writeFileSync(path.join(OUTDIR, 'summary.json'), JSON.stringify({ A: resA, B: resB }, null, 2));
console.log('done');
