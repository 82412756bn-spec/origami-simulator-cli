#!/usr/bin/env node
/**
 * audit-m6-11-normalized.js —— M6-11：消除新顶点 ID 重编号影响后的结构归因（只读）
 * 输出 artifacts/m6-11/{vertex-correspondence, normalized-rotation-diff, tie-zero-causality, face-dart-diff, summary}.json
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));

const SNAP = path.join(REPO, 'artifacts', 'm6-9', 'baseline_snapshot.json');
const PERT = path.join(REPO, 'artifacts', 'm6-9', 'perturbations.jsonl');
const OUTDIR = path.join(REPO, 'artifacts', 'm6-11');

const snap = JSON.parse(fs.readFileSync(SNAP, 'utf8'));
const P0 = snap.P, SP0 = snap.SP, eps = snap.eps, scale = snap.scale;
const V0 = P0.length;

function build(P) { const r = pipeline.splitInteriorHits(P, SP0, eps, scale); return pipeline.dedupeEdges(r.SP).SP; }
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
const cycEq = (a, b) => { if (!a || !b) return true; const n = a.length; if (b.length !== n) return false; if (!n) return true;
  for (let s = 0; s < n; s++) { let ok = true; for (let i = 0; i < n; i++) if (a[(s + i) % n] !== b[i]) { ok = false; break; } if (ok) return true; } return false; };

const Pb = P0.map((p) => p.slice());
const SPb = build(Pb);
const ob = orbitsOf(Pb, SPb);
const newB = []; for (let v = V0; v < Pb.length; v++) newB.push(v);

const pert = fs.readFileSync(PERT, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
// recompute sensitive using baseline faces
const sens = pert.filter((r) => r.faces !== ob.cycles.length || r.dup > 0);
console.log('sensitive by faces/dup:', sens.length, 'baseline faces', ob.cycles.length);

const summary = { total: sens.length, ID_ONLY: 0, CLUSTER_SPLIT: 0, CLUSTER_MERGE: 0, TRUE_ADJACENCY_CHANGE: 0, TRUE_ROTATION_CHANGE: 0, tieCausal: 0, zeroCausal: 0, faceDartReassign: 0 };
const out = { vertexCorrespondence: [], rotationDiff: [], tieZero: [], faceDart: [] };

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
  const SP2 = build(P);
  const o2 = orbitsOf(P, SP2);

  const newS = []; for (let i = V0; i < P.length; i++) newS.push(i);
  // A. vertex correspondence: nearest baseline new vertex
  const map = new Map();
  const vc = [];
  for (const nv of newS) {
    let best = -1, bd = Infinity;
    for (const bv of newB) { const d = Math.hypot(P[nv][0] - Pb[bv][0], P[nv][1] - Pb[bv][1]); if (d < bd) { bd = d; best = bv; } }
    vc.push({ sampleV: nv, baseV: best, dist_eps: +(bd / eps).toFixed(3) });
    if (best >= 0 && bd <= 1e-6) map.set(nv, best); // exact match
  }
  out.vertexCorrespondence.push({ sample: [s.group, s.endpoint, s.direction, s.deltaEps], newS, newB, vc });
  const unmatched = vc.filter((x) => x.dist_eps > 0.001).length;
  if (newS.length !== newB.length) { if (newS.length > newB.length) summary.CLUSTER_SPLIT++; else summary.CLUSTER_MERGE++; }

  // B. normalized rotation diff
  const norm = (arr) => arr.map((x) => (map.has(x) ? map.get(x) : (x >= V0 ? 'U' + x : x)));
  const rotDiff = []; const adjDiff = [];
  for (let i = 0; i < V0; i++) {
    const a = ob.VV[i], b = o2.VV[i];
    if (!a || !b) continue;
    const na = a.slice(), nbRaw = b.slice();
    const nb = norm(nbRaw);
    const sa = new Set(na.map(String)), sb = new Set(nb.map(String));
    const sameSet = sa.size === sb.size && [...sa].every((x) => sb.has(x));
    if (!sameSet) adjDiff.push({ v: i, base: na, cur: nb });
    else if (!cycEq(na.map(String), nb.map(String))) rotDiff.push({ v: i, base: na, cur: nb });
  }
  out.rotationDiff.push({ sample: [s.group, s.endpoint, s.direction, s.deltaEps], adjDiffCount: adjDiff.length, rotOrderCount: rotDiff.length,
    adjDiff: adjDiff.slice(0, 5), rotOrder: rotDiff.slice(0, 5) });
  if (adjDiff.length) summary.TRUE_ADJACENCY_CHANGE++;
  if (rotDiff.length) summary.TRUE_ROTATION_CHANGE++;

  // C. tie / zero causality
  const ties2 = pipeline.collectAngTies(P, SP2).map((t) => ({ v: t.v, a: t.a, b: t.b }));
  const tiesB = pipeline.collectAngTies(Pb, SPb).map((t) => ({ v: t.v, a: t.a, b: t.b }));
  const key = (t) => { const nv = (x) => (map.has(x) ? map.get(x) : x); return [nv(t.a), nv(t.b)].sort((x, y) => x - y).join('_') + '|' + nv(t.v); };
  const setB = new Set(tiesB.map(key));
  const added = ties2.filter((t) => !setB.has(key(t))).map((t) => ({ ...t, key: key(t), hasNew: [t.v, t.a, t.b].some((x) => x >= V0) }));
  const zB = SPb.filter(([a, b]) => Math.hypot(Pb[a][0] - Pb[b][0], Pb[a][1] - Pb[b][1]) < eps).map(([a, b]) => (a < b ? a + '_' + b : b + '_' + a));
  const zS = SP2.filter(([a, b]) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) < eps).map(([a, b]) => { const na = map.has(a) ? map.get(a) : a, nb = map.has(b) ? map.get(b) : b; return (Math.min(na, nb)) + '_' + (Math.max(na, nb)); });
  const zAdd = zS.filter((k) => !zB.includes(k));
  out.tieZero.push({ sample: [s.group, s.endpoint, s.direction, s.deltaEps], addedTies: added.length, addedTiesHasNew: added.filter((t) => t.hasNew).length,
    zB: zB.length, zS: zS.length, zAdd: zAdd.length, zAddList: zAdd.slice(0, 5) });
  if (added.some((t) => t.hasNew)) summary.tieCausal++;
  if (zAdd.length) summary.zeroCausal++;

  // D. face/dart diff after normalization
  const normDart = (d) => { const [x, y] = d.split('>').map(Number); const nx2 = map.has(x) ? map.get(x) : x, ny2 = map.has(y) ? map.get(y) : y; return nx2 + '>' + ny2; };
  const basePart = new Map(); for (const cyc of ob.cycles) for (const d of cyc) basePart.set(d, cyc[0]);
  const sPart = new Map(); for (const cyc of o2.cycles) for (const d of cyc) sPart.set(normDart(d), cyc[0]);
  let reassign = 0; const samples = [];
  for (const [d, bid] of basePart) {
    if (!sPart.has(d)) continue;
    // compare by checking whether the two darts share the same orbit in both partitions
    // simple proxy: if the orbit sizes differ → reassigned
  }
  // compute partition equality: base orbit -> sample orbit sets
  const mapO = new Map();
  for (const cyc of ob.cycles) { const ids = new Set(); for (const d of cyc) if (sPart.has(d)) ids.add(sPart.get(d)); mapO.set(cyc[0], [...ids]); }
  const splits = [...mapO.values()].filter((x) => x.length > 1).length;
  const mergedMap = new Map(); for (const [k, ids] of mapO) for (const id of ids) { if (!mergedMap.has(id)) mergedMap.set(id, new Set()); mergedMap.get(id).add(k); }
  const merges = [...mergedMap.values()].filter((x) => x.size > 1).length;
  out.faceDart.push({ sample: [s.group, s.endpoint, s.direction, s.deltaEps], baseFaces: ob.cycles.length, curFaces: o2.cycles.length, splitOrbits: splits, mergedOrbits: merges });
  if (splits || merges) summary.faceDartReassign++;
}
summary.ID_ONLY = sens.length - summary.TRUE_ADJACENCY_CHANGE - summary.TRUE_ROTATION_CHANGE;
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'vertex-correspondence.json'), JSON.stringify(out.vertexCorrespondence, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'normalized-rotation-diff.json'), JSON.stringify(out.rotationDiff, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'tie-zero-causality.json'), JSON.stringify(out.tieZero, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'face-dart-diff.json'), JSON.stringify(out.faceDart, null, 2));
fs.writeFileSync(path.join(OUTDIR, 'summary.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary));
for (const x of out.vertexCorrespondence.slice(0, 3)) console.log(JSON.stringify(x));
