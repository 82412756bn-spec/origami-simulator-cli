#!/usr/bin/env node
/**
 * audit-m6-17-pair-triangle.js —— M6-17：{694,1005,6730} 顶点对生命周期 / 三角来源 / C0-C1-C2 反事实（只读）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));
const { planarizeLines } = require(path.join(REPO, 'src/solver/defox/planarize-bruteforce.js'));
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces'));

const OUTDIR = path.join(REPO, 'artifacts', 'm6-17');
const fold = normalizeFaces(JSON.parse(fs.readFileSync('/tmp/hw84/Tessellations__reschTriTessellation.fold', 'utf8'))).foldData;
const L = pipeline.foldToLines(fold);
const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
const Lm = pipeline.mergeCollinear(L, eps);

const TRIPLE = [694, 1005, 6730];

function toRepairState() {
  const [P, S0] = planarizeLines(Lm, eps);
  let S = S0;
  S = pipeline.repairSnap(P, S, eps, scale).SP; S = pipeline.dedupeEdges(S).SP;
  S = pipeline.sliverCollapse(P, S, eps, scale, 2).SP; S = pipeline.dedupeEdges(S).SP;
  S = pipeline.tSplit4(P, S.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; S = pipeline.dedupeEdges(S).SP;
  S = pipeline.splitInteriorHits(P, S, eps, scale).SP; S = pipeline.dedupeEdges(S).SP;
  S = pipeline.tSplit4(P, S.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; S = pipeline.dedupeEdges(S).SP;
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
  const has = (a, b) => SP.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  return { V: new Set(SP.flat()).size, E: SP.length, faces: o, ties: pipeline.collectAngTies(P, SP).length, zero, dup,
    deg694: deg(694), deg1005: deg(1005), deg6730: deg(6730),
    tri: { '1005-694': has(1005, 694), '694-6730': has(694, 6730), '6730-1005': has(6730, 1005) } };
}

// ---------- repair loop with logging + optional mode injection from pass 28
function repairRun(P, SP, opts = {}) {
  const { faceLenOfDart: fld, sameFaceOfDart: sfd, buildRotation } = pipeline;
  const events = [];
  const startVariantAt = opts.startVariantAt === undefined ? 1e9 : opts.startVariantAt;
  const mode = opts.mode || 'C0';
  let passIdx = 0;
  for (let pass = 0; pass < 200; pass++) {
    const ties = pipeline.collectAngTies(P, SP);
    if (!ties.length) break;
    const adjS = new Map();
    for (const [a, b] of SP) { if (!adjS.has(a)) adjS.set(a, new Set()); if (!adjS.has(b)) adjS.set(b, new Set()); adjS.get(a).add(b); adjS.get(b).add(a); }
    const VV = buildRotation(P, SP);
    // log ties involving the triple
    for (const t of ties) if (TRIPLE.includes(t.v) || TRIPLE.includes(t.a) || TRIPLE.includes(t.b)) events.push({ pass, tie: [t.v, t.a, t.b] });
    let act = null; let changed = false;
    for (const { v, a, b } of ties) {
      const hasAB = adjS.get(a) && adjS.get(a).has(b);
      if (!hasAB) continue;
      const isPair = (x, y) => (x === 1005 && y === 694) || (x === 694 && y === 1005);
      const lab = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
      if (lab <= 2 * eps) {
        const common = [...adjS.get(a)].filter((z) => adjS.get(b).has(z));
        if (common.length === 1 && common[0] === v) {
          const f1 = fld(P, VV, a, b), f2 = fld(P, VV, b, a);
          if (f1 === 3 || f2 === 3) {
            if (pass >= startVariantAt && isPair(a, b)) {
              if (mode === 'C2') { events.push({ pass, action: 'frozen-skip', a, b, v }); continue; }
              if (mode === 'C1') {
                // reverse: merge a into b instead of b into a
                P[b] = [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2];
                SP = pipeline.dedupeEdges(SP.map(([x, y]) => [x === a ? b : x, y === a ? b : y]).filter(([x, y]) => x !== y)).SP;
                act = { type: 'contract-rev', v, a, b }; changed = true; break;
              }
            }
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
    if (act) events.push({ pass, action: act });
    passIdx = pass;
  }
  return { SP, P, events };
}

// ---------- A: full lifecycle of the pair
{
  const { P, SP } = toRepairState();
  const r = repairRun(P, SP, {});
  const rel = r.events.filter((e) => e.action && (TRIPLE.includes(e.action.v) || TRIPLE.includes(e.action.a) || TRIPLE.includes(e.action.b) || TRIPLE.includes(e.action.longEnd) || TRIPLE.includes(e.action.shortEnd)));
  console.log('A: actions touching triple:', JSON.stringify(rel));
  const tiesToward = r.events.filter((e) => e.tie && (e.tie.includes(694) || e.tie.includes(1005) || e.tie.includes(6730)));
  console.log('A: tie records mentioning triple:', tiesToward.length, JSON.stringify(tiesToward.slice(0, 12)));
  fs.mkdirSync(OUTDIR, { recursive: true });
  fs.writeFileSync(path.join(OUTDIR, 'vertex-pair-lifecycle.json'), JSON.stringify({ actionsTouchingTriple: rel, tieRecords: tiesToward }, null, 2));
}

// ---------- B: triangle provenance by stage
{
  const [P, S0] = planarizeLines(Lm, eps);
  let S = S0;
  const stages = [];
  const snap = (tag) => { const has = (a, b) => S.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    stages.push({ tag, '1005-694': has(1005, 694), '694-6730': has(694, 6730), '6730-1005': has(6730, 1005), nbrs694: [...new Set(S.filter(([a, b]) => a === 694 || b === 694).map(([a, b]) => (a === 694 ? b : a)))] }); };
  snap('planarizeLines');
  S = pipeline.repairSnap(P, S, eps, scale).SP; S = pipeline.dedupeEdges(S).SP; snap('repairSnap');
  S = pipeline.sliverCollapse(P, S, eps, scale, 2).SP; S = pipeline.dedupeEdges(S).SP; snap('sliverCollapse');
  S = pipeline.tSplit4(P, S.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; S = pipeline.dedupeEdges(S).SP; snap('tSplit4#1');
  S = pipeline.splitInteriorHits(P, S, eps, scale).SP; S = pipeline.dedupeEdges(S).SP; snap('splitInteriorHits');
  S = pipeline.tSplit4(P, S.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; S = pipeline.dedupeEdges(S).SP; snap('tSplit4#2');
  S = pipeline.repairTies(P, S, eps).SP; snap('repairTies');
  for (const s of stages) console.log('B', JSON.stringify(s));
  fs.writeFileSync(path.join(OUTDIR, 'triangle-edge-provenance.json'), JSON.stringify(stages, null, 2));
}

// ---------- C/D: C0/C1/C2 from pass-28 start
{
  const base = toRepairState();
  const out = {};
  for (const mode of ['C0', 'C1', 'C2']) {
    const P = base.P.map((p) => p.slice()); let SP = base.SP.map((e) => e.slice());
    // advance to pass 27 (0..27) with standard behavior (mode inactive)
    const pre = repairRun(P, SP, { startVariantAt: 1e9 });
    // repairRun mutates P/SP in place; but we need to resume from its end...
    // Instead re-run with startVariantAt=28 directly (mode applies from pass 28 onward)
    const P2 = base.P.map((p) => p.slice()); const SP2 = base.SP.map((e) => e.slice());
    const r = repairRun(P2, SP2, { startVariantAt: 28, mode });
    out[mode] = { ...topo(P2, r.SP), passes: r.events.filter((e) => e.pass !== undefined).length };
    console.log(mode, JSON.stringify(out[mode]));
  }
  fs.writeFileSync(path.join(OUTDIR, 'contract-direction-replay.json'), JSON.stringify(out, null, 2));
  fs.writeFileSync(path.join(OUTDIR, 'frozen-pair-counterfactual.json'), JSON.stringify(out.C2, null, 2));
  fs.writeFileSync(path.join(OUTDIR, 'summary.json'), JSON.stringify(out, null, 2));
}
console.log('done');
