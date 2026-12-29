#!/usr/bin/env node
/**
 * audit-m6-20-conflict.js —— M6-20：it4 同轮候选冲突 + 依赖图 + 三种提交策略反事实（只读）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));
const { planarizeLines } = require(path.join(REPO, 'src/solver/defox/planarize-bruteforce.js'));
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces'));

const OUTDIR = path.join(REPO, 'artifacts', 'm6-20');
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
  const has = (x, y) => SP.some(([a, b]) => (a === x && b === y) || (a === y && b === x));
  return { V: new Set(SP.flat()).size, E: SP.length, faces: o, ties: pipeline.collectAngTies(P, SP).length, zero, dup,
    deg694: deg(694), deg6730: deg(6730), deg990: deg(990), deg1014: deg(1014),
    has_990_6730: has(990, 6730), has_694_6730: has(694, 6730) };
}

// ---- tSplit4 with per-iteration candidate capture + commit strategy
function tSplit4Strategies(P, SP, eps, scale, maxIter, T, strategy) {
  const TT = T === undefined ? 2 * eps : T;
  const logs = [];
  let total = 0;
  for (let it = 0; it < maxIter; it++) {
    const cell = Math.max(scale / 256, eps);
    const vgrid = new Map();
    for (let v = 0; v < P.length; v++) { const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell); const kk = gx + ':' + gy; if (!vgrid.has(kk)) vgrid.set(kk, []); vgrid.get(kk).push(v); }
    const cands = [];
    const toRemove = new Set();
    for (let e = 0; e < SP.length; e++) {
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
      const t = ((P[hitV][0] - ax) * dx + (P[hitV][1] - ay) * dy) / L2e;
      const perp = Math.hypot(P[hitV][0] - (ax + t * dx), P[hitV][1] - (ay + t * dy));
      cands.push({ e, a, b, hitV, t: +t.toFixed(5), perp_eps: +(perp / eps).toFixed(3), l1_eps: +(l1 / eps).toFixed(1), l2_eps: +(l2 / eps).toFixed(1) });
    }

    // log iteration candidates
    logs.push({ it, nCands: cands.length, cands: cands.filter((c) => [c.a, c.b, c.hitV].some((x) => [694, 990, 6730, 1014].includes(x))) });

    // ---- apply strategy
    if (strategy === 'S0') {
      // current: batch, skip edge if already in toRemove (but cands computed on same SP)
      // emulate original code: iterate edges in order, skip if edge already removed by earlier candidate
      const rem = new Set(); const add = [];
      let splits = 0;
      for (const c of cands) {
        if (rem.has(c.e)) continue;
        rem.add(c.e); add.push([c.a, c.hitV], [c.hitV, c.b]); splits++;
      }
      if (splits === 0) return { SP, logs, total, iters: it };
      total += splits;
      SP = pipeline.dedupeEdges(SP.filter((_, i) => !rem.has(i)).concat(add)).SP;
    } else {
      // S1: sequential commit — before applying, check edge (a,b) still exists in current SP
      let work = SP.map((x) => x.slice());
      let splits = 0;
      const fresh = new Set();
      const pk = (x, y) => (x < y ? x + '_' + y : y + '_' + x);
      for (const c of cands) {
        const k = pk(c.a, c.b);
        if (fresh.has(k)) continue; // 该边是本轮前序候选新增的 → stale
        const idx = work.findIndex(([x, y]) => (x === c.a && y === c.b) || (x === c.b && y === c.a));
        if (idx < 0) continue;
        work = work.filter((_, i) => i !== idx).concat([[c.a, c.hitV], [c.hitV, c.b]]);
        fresh.add(pk(c.a, c.hitV)); fresh.add(pk(c.hitV, c.b));
        splits++;
      }
      if (splits === 0) return { SP: work, logs, total, iters: it };
      total += splits;
      SP = pipeline.dedupeEdges(work).SP;
    }
  }
  return { SP, logs, total, iters: maxIter, notConverged: true };
}

const s0 = sliverState();
const out = {};
for (const strat of ['S0', 'S1']) {
  const P = s0.P.map((p) => p.slice()); const SP = s0.SP.map((e) => e.slice());
  const r = tSplit4Strategies(P, SP, eps, scale, 40, 2 * eps, strat);
  console.log(strat, 'iters', r.iters, 'total', r.total, 'converged', !r.notConverged);
  // dump it4 candidates for S0
  if (strat === 'S0') {
    fs.mkdirSync(OUTDIR, { recursive: true });
    fs.writeFileSync(path.join(OUTDIR, 'it4-candidate-conflict.json'), JSON.stringify(r.logs.filter((l) => l.it === 4), null, 2));
    console.log('it4 cands (relevant):', JSON.stringify(r.logs.find((l) => l.it === 4).cands));
  }
  let s = r.SP;
  s = pipeline.dedupeEdges(s).SP;
  s = pipeline.splitInteriorHits(P, s, eps, scale).SP; s = pipeline.dedupeEdges(s).SP;
  s = pipeline.tSplit4(P, s.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; s = pipeline.dedupeEdges(s).SP;
  s = pipeline.repairTies(P, s, eps).SP;
  out[strat] = { tsTotal: r.total, tsIters: r.iters, ...topo(P, s) };
  console.log(strat, 'final', JSON.stringify(out[strat]));
}
fs.writeFileSync(path.join(OUTDIR, 'commit-strategy-counterfactual.json'), JSON.stringify(out, null, 2));
console.log('done');
