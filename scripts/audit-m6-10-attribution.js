#!/usr/bin/env node
/**
 * audit-m6-10-attribution.js —— 对 M6-9 的 25 个敏感样本做局部差异归因
 * 输出 artifacts/m6-10/attribution.json + summary.json
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));

const OUTDIR = path.join(REPO, 'artifacts', 'm6-10');
const SNAP = path.join(REPO, 'artifacts', 'm6-9', 'baseline_snapshot.json');
const PERT = path.join(REPO, 'artifacts', 'm6-9', 'perturbations.jsonl');

const snap = JSON.parse(fs.readFileSync(SNAP, 'utf8'));
const P0 = snap.P, SP0 = snap.SP, eps = snap.eps, scale = snap.scale;

function orbitsOf(P, SP) {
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
function tiesOf(P, SP) {
  return pipeline.collectAngTies(P, SP).map((t) => {
    const key = [t.a, t.b].sort((x, y) => x - y).join('_') + '|' + t.v;
    const ax = P[t.a][0] - P[t.v][0], ay = P[t.a][1] - P[t.v][1];
    const bx = P[t.b][0] - P[t.v][0], by = P[t.b][1] - P[t.v][1];
    const ang = Math.atan2(ay, ax) - Math.atan2(by, bx);
    const angDeg = Math.abs((ang * 180 / Math.PI));
    return { key, v: t.v, a: t.a, b: t.b, angleDeg: +(Math.min(angDeg, 360 - angDeg)).toFixed(6) };
  });
}
function zeroEdges(P, SP) {
  const out = [];
  for (const [a, b] of SP) { const l = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]); if (l < eps) out.push({ a, b, len_eps: +(l / eps).toFixed(4), key: a < b ? a + '_' + b : b + '_' + a }); }
  return out;
}
function cycEq(a, b) {
  if (!a || !b) return true;
  if (a.length !== b.length) return false;
  if (!a.length) return true;
  const n = a.length;
  for (let s = 0; s < n; s++) { let ok = true; for (let i = 0; i < n; i++) if (a[(s + i) % n] !== b[i]) { ok = false; break; } if (ok) return true; }
  return false;
}

function build(P) { const r = pipeline.splitInteriorHits(P, SP0, eps, scale); return pipeline.dedupeEdges(r.SP).SP; }

// baseline
const Pb = P0.map((p) => p.slice());
const SPb = build(Pb);
const ob = orbitsOf(Pb, SPb);
const tb = tiesOf(Pb, SPb);
const zb = zeroEdges(Pb, SPb);
const tieKeyB = new Set(tb.map((t) => t.key));
const zeroKeyB = new Set(zb.map((z) => z.key));

const pert = fs.readFileSync(PERT, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const sensitive = pert.filter((r) => r.faces !== ob.cycles.length || r.dup > 0 || r.ties !== tb.length);
console.log('sensitive', sensitive.length);

const results = [];
for (const s of sensitive) {
  const P = P0.map((p) => p.slice());
  const dlt = s.deltaEps * eps;
  const v = s.endpoint;
  // direction is recomputed from label: we don't store vector in jsonl; use same dirVecs order
  // IMPORTANT: recompute direction vector exactly as audit script did
  const g = s.group;
  let edge;
  if (g === 'E2-1') edge = (v === 338 || v === 1005) ? [338, 1005] : [6729, 7702];
  else edge = (v === 4414 || v === 5205) ? [4414, 5205] : (v === 3578 ? [3578, 7863] : [3443, 7863]);
  const vx = P0[edge[1]][0] - P0[edge[0]][0], vy = P0[edge[1]][1] - P0[edge[0]][1];
  const n = Math.hypot(vx, vy); const nx = -vy / n, ny = vx / n;
  const dirs = { '+x': [1, 0], '-x': [-1, 0], '+y': [0, 1], '-y': [0, -1], '+n': [nx, ny], '-n': [-nx, -ny] };
  const dv = dirs[s.direction];
  P[v] = [P[v][0] + dv[0] * dlt, P[v][1] + dv[1] * dlt];
  const SP2 = build(P);
  const o2 = orbitsOf(P, SP2);
  const t2 = tiesOf(P, SP2);
  const z2 = zeroEdges(P, SP2);

  // A: rotation diffs
  const rotDiff = [];
  for (let i = 0; i < Math.max(ob.VV.length, o2.VV.length); i++) {
    const a = ob.VV[i], b = o2.VV[i];
    if (!a || !b) continue;
    if (!cycEq(a, b)) rotDiff.push({ v: i, deg: a.length, base: a, cur: b });
  }
  // B: tie diffs
  const t2keys = new Set(t2.map((t) => t.key));
  const addedTies = t2.filter((t) => !tieKeyB.has(t.key));
  const lostTies = tb.filter((t) => !t2keys.has(t.key));
  // C: zero diffs
  const z2keys = new Set(z2.map((z) => z.key));
  const addedZero = z2.filter((z) => !zeroKeyB.has(z.key));
  const lostZero = zb.filter((z) => !z2keys.has(z.key));
  // D: face diff: map base orbit -> set of cur orbits (over shared darts)
  const mapO = new Map();
  for (const cyc of ob.cycles) {
    const ids = new Set();
    for (const d of cyc) if (o2.dartOrbit.has(d)) ids.add(o2.dartOrbit.get(d));
    const k = cyc.length + ':' + cyc[0];
    mapO.set(k, { baseLen: cyc.length, sample: cyc[0], curOrbits: [...ids] });
  }
  const splitOrbits = [...mapO].filter(([, x]) => x.curOrbits.length > 1).map(([k, x]) => k);
  const mergedM = new Map();
  for (const [k, x] of mapO) for (const id of x.curOrbits) { if (!mergedM.has(id)) mergedM.set(id, new Set()); mergedM.get(id).add(k); }
  const mergedOrbits = [...mergedM].filter(([, s2]) => s2.size > 1).length;

  const mech = [];
  if (rotDiff.length) mech.push('ROTATION_ORDER_CHANGE');
  if (addedTies.length || lostTies.length) mech.push('ANGULAR_TIE_CHANGE');
  if (addedZero.length || lostZero.length) mech.push('ZERO_EDGE_CREATION');
  if (splitOrbits.length || mergedOrbits) mech.push('INTERSECTION_CLUSTER_CHANGE');
  const cls = mech.length > 1 ? 'MULTIPLE_MECHANISMS' : (mech[0] || 'UNEXPLAINED_FACE_CHANGE');

  results.push({
    group: s.group, endpoint: s.endpoint, direction: s.direction, deltaEps: s.deltaEps,
    facesBase: ob.cycles.length, facesCur: o2.cycles.length,
    rotDiffCount: rotDiff.length, rotDiff: rotDiff.slice(0, 5),
    addedTies, lostTies, addedZero, lostZero,
    splitOrbits: splitOrbits.slice(0, 5), mergedOrbits,
    classification: cls,
  });
}
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'attribution.json'), JSON.stringify(results, null, 2));
const byClass = {};
for (const r of results) byClass[r.classification] = (byClass[r.classification] || 0) + 1;
fs.writeFileSync(path.join(OUTDIR, 'summary.json'), JSON.stringify({ total: results.length, byClass }, null, 2));
console.log('classes:', JSON.stringify(byClass));
for (const r of results.slice(0, 10)) console.log(JSON.stringify({ g: r.group, e: r.endpoint, d: r.direction, dl: r.deltaEps, f: [r.facesBase, r.facesCur], rot: r.rotDiffCount, aT: r.addedTies.length, lT: r.lostTies.length, aZ: r.addedZero.length, lZ: r.lostZero.length, sp: r.splitOrbits.length, mg: r.mergedOrbits, cls: r.classification }));
