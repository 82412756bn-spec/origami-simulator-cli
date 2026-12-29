#!/usr/bin/env node
/**
 * audit-m6-15-tsplit4-repairties.js —— M6-15：tSplit4#1 给 694 的插入来源 + repairTies 中 694 的生命周期审计
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));
const { planarizeLines } = require(path.join(REPO, 'src/solver/defox/planarize-bruteforce.js'));
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces'));

const OUTDIR = path.join(REPO, 'artifacts', 'm6-15');
const fold = normalizeFaces(JSON.parse(fs.readFileSync('/tmp/hw84/Tessellations__reschTriTessellation.fold', 'utf8'))).foldData;
const L = pipeline.foldToLines(fold);
const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
const Lm = pipeline.mergeCollinear(L, eps);

const [P, SP0] = planarizeLines(Lm, eps);
let SP = SP0;
SP = pipeline.repairSnap(P, SP, eps, scale).SP; SP = pipeline.dedupeEdges(SP).SP;
SP = pipeline.sliverCollapse(P, SP, eps, scale, 2).SP; SP = pipeline.dedupeEdges(SP).SP;

// ---- Task A/B: logged tSplit4#1 (copy of tSplit4 logic with split records)
function tSplit4Logged(P, SP, eps, scale, maxIter, T) {
  const TT = T === undefined ? 2 * eps : T;
  let total = 0; const accepted = [];
  for (let it = 0; it < maxIter; it++) {
    const cell = Math.max(scale / 256, eps);
    const vgrid = new Map();
    for (let v = 0; v < P.length; v++) { const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell); const kk = gx + ':' + gy; if (!vgrid.has(kk)) vgrid.set(kk, []); vgrid.get(kk).push(v); }
    const toRemove = new Set(); const toAdd = [];
    let splits = 0;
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
      if (hitV >= 0) {
        const l1 = Math.hypot(P[hitV][0] - ax, P[hitV][1] - ay), l2 = Math.hypot(bx - P[hitV][0], by - P[hitV][1]);
        if (Math.min(l1, l2) < TT) continue;
        toRemove.add(e); toAdd.push([a, hitV], [hitV, b]); splits++;
        const t = ((P[hitV][0] - ax) * dx + (P[hitV][1] - ay) * dy) / L2e;
        accepted.push({ it, a, b, hitV, t: +t.toFixed(4), l1_eps: +(l1 / eps).toFixed(1), l2_eps: +(l2 / eps).toFixed(1) });
      }
    }
    if (splits === 0) return { SP, accepted, iters: it };
    total += splits;
    SP = pipeline.dedupeEdges(SP.filter((_, i) => !toRemove.has(i)).concat(toAdd)).SP;
  }
  return { SP, accepted, iters: maxIter, notConverged: true };
}

const r = tSplit4Logged(P, SP, eps, scale, 40, 2 * eps);
SP = r.SP;
console.log('tSplit4#1 iters', r.iters, 'accepted total', r.accepted.length);
const splitsAt694 = r.accepted.filter((x) => x.hitV === 694);
console.log('splits with hitV=694:', splitsAt694.length);
for (const s of splitsAt694) console.log('  ', JSON.stringify(s));
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'tsplit4-insertion-provenance.json'), JSON.stringify({ totalSplits: r.accepted.length, splitsAt694 }, null, 2));

// ---- Task C: repairTies lifecycle for 694 (logged copy of current repairTies)
SP = pipeline.dedupeEdges(SP).SP;
SP = pipeline.splitInteriorHits(P, SP, eps, scale).SP; SP = pipeline.dedupeEdges(SP).SP;
SP = pipeline.tSplit4(P, SP.map((e) => e.slice()), eps, scale, 40, 2 * eps).SP; SP = pipeline.dedupeEdges(SP).SP;
console.log('before repairTies: deg694 =', SP.filter(([a, b]) => a === 694 || b === 694).length, 'E', SP.length, 'V', P.length);

// logs
const life = [];
{
  const { faceLenOfDart: fld, sameFaceOfDart: sfd, buildRotation } = pipeline;
  for (let pass = 0; pass < 200; pass++) {
    const ties = pipeline.collectAngTies(P, SP);
    if (!ties.length) { life.push({ pass, note: 'no ties, stop' }); break; }
    const adjS = new Map();
    for (const [a, b] of SP) { if (!adjS.has(a)) adjS.set(a, new Set()); if (!adjS.has(b)) adjS.set(b, new Set()); adjS.get(a).add(b); adjS.get(b).add(a); }
    const VV = buildRotation(P, SP);
    const degBefore = (adjS.get(694) ? adjS.get(694).size : 0);
    let action = null; let changed = false;
    for (const { v, a, b } of ties) {
      const hasAB = adjS.get(a) && adjS.get(a).has(b);
      if (!hasAB) continue;
      const lab = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
      if (lab <= 2 * eps) {
        const common = [...adjS.get(a)].filter((z) => adjS.get(b).has(z));
        if (common.length === 1 && common[0] === v) {
          const f1 = fld(P, VV, a, b), f2 = fld(P, VV, b, a);
          if (f1 === 3 || f2 === 3) {
            P[a] = [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2];
            SP = pipeline.dedupeEdges(SP.map(([x, y]) => [x === b ? a : x, y === b ? a : y]).filter(([x, y]) => x !== y)).SP;
            action = { type: 'contract', v, a, b }; changed = true; break;
          }
        }
      }
    }
    if (changed) { life.push({ pass, degBefore, action, degAfter: SP.filter(([x, y]) => x === 694 || y === 694).length }); continue; }
    for (const { v, a, b } of ties) {
      const lva = Math.hypot(P[a][0] - P[v][0], P[a][1] - P[v][1]);
      const lvb = Math.hypot(P[b][0] - P[v][0], P[b][1] - P[v][1]);
      const longEnd = lva >= lvb ? a : b;
      if (!(adjS.get(v) && adjS.get(v).has(longEnd))) continue;
      if (!sfd(P, VV, v, longEnd)) continue;
      const idx = SP.findIndex(([x, y]) => (x === v && y === longEnd) || (x === longEnd && y === v));
      if (idx < 0) continue;
      SP = SP.filter((_, i) => i !== idx);
      action = { type: 'delete', v, longEnd }; changed = true; break;
    }
    if (changed) { life.push({ pass, degBefore, action, degAfter: SP.filter(([x, y]) => x === 694 || y === 694).length }); continue; }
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
      action = { type: 'split', v, longEnd, shortEnd }; changed = true; break;
    }
    life.push({ pass, degBefore, action, degAfter: SP.filter(([x, y]) => x === 694 || y === 694).length });
    if (!changed) break;
  }
}
fs.writeFileSync(path.join(OUTDIR, 'repairties-694-lifecycle.json'), JSON.stringify(life, null, 2));
console.log('repairTies passes', life.length, 'deg694 after:', SP.filter(([a, b]) => a === 694 || b === 694).length);
const relevant = life.filter((x) => x.action && (x.action.v === 694 || x.action.a === 694 || x.action.b === 694 || x.action.longEnd === 694 || x.action.shortEnd === 694));
console.log('actions touching 694:', relevant.length, JSON.stringify(relevant.slice(0, 20)));
console.log('lifecycle sample:', JSON.stringify(life.slice(0, 10)));
