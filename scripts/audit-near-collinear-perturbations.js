#!/usr/bin/env node
/**
 * audit-near-collinear-perturbations.js —— M6-9 近共线交叉的微扰稳定性审计（只读实验）
 *
 * 输入：artifacts/m6-9/baseline_snapshot.json （P/SP/eps/scale + E2-1/E2-2 边组）
 * 输出：artifacts/m6-9/{baseline.json, perturbations.jsonl, summary.json, sensitive-cases.json}
 *
 * 每个样本：
 *   1) 几何层：从原始快照拷贝 P，扰动一个端点（δ × 方向）
 *   2) 切分层：对整张图重新调用 splitInteriorHits（不移动原 X，只重算全部交点）
 *   3) 拓扑层：由扰动后的 P/SP 重新 buildRotation → 面轨道
 *   4) 审计层：faces/orbits/ties/dup/zero/inter/darts/twin
 *
 * 用法：
 *   node scripts/audit-near-collinear-perturbations.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));

const OUTDIR = path.join(REPO, 'artifacts', 'm6-9');
const SNAP = path.join(OUTDIR, 'baseline_snapshot.json');
const DELTAS = [0.01, 0.05, 0.1, 0.25];

const snap = JSON.parse(fs.readFileSync(SNAP, 'utf8'));
const P0 = snap.P, SP0 = snap.SP, eps = snap.eps, scale = snap.scale;

function buildDarts(SP) {
  const darts = new Set();
  for (const [a, b] of SP) { darts.add(a + '>' + b); darts.add(b + '>' + a); }
  return darts;
}
function twinOkOf(SP) {
  const darts = buildDarts(SP);
  let bad = 0;
  for (const k of darts) { const [x, y] = k.split('>'); if (!darts.has(y + '>' + x)) bad++; }
  return bad === 0;
}
function countOrbits(P, SP) {
  const VV = pipeline.buildRotation(P, SP);
  const prev = (l, x) => { const i = l.indexOf(x); return l[(i - 1 + l.length) % l.length]; };
  const vis = new Set(); let o = 0;
  for (const [a, b] of SP) for (const [s, t] of [[a, b], [b, a]]) {
    if (vis.has(s + '>' + t)) continue; o++; let i = s, j = t;
    while (!vis.has(i + '>' + j)) { vis.add(i + '>' + j); const w = prev(VV[j], i); i = j; j = w; }
  }
  return { orbits: o, VV };
}
function dupCount(SP) { const seen = new Set(); let d = 0; for (const [a, b] of SP) { const k = a < b ? a + '_' + b : b + '_' + a; if (seen.has(k)) d++; seen.add(k); } return d; }
function zeroCount(P, SP) { let z = 0; for (const [a, b] of SP) if (Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) < eps) z++; return z; }

function runSample(group, endpoint, dirLabel, dx, dy, deltaEps) {
  const P = P0.map((p) => p.slice());
  P[endpoint] = [P[endpoint][0] + dx, P[endpoint][1] + dy];
  const hitsBefore = pipeline.interiorIntersections(P, SP0, eps, scale);
  const res = pipeline.splitInteriorHits(P, SP0, eps, scale);
  const SP2 = pipeline.dedupeEdges(res.SP).SP;
  const { orbits, VV } = countOrbits(P, SP2);
  const newV = []; for (let v = P0.length; v < P.length; v++) newV.push(v);
  const targetRotation = newV.map((v) => ({ v, rot: VV[v] }));
  const used = new Set(); for (const [a, b] of SP2) { used.add(a); used.add(b); }
  return {
    group, endpoint, direction: dirLabel, deltaEps,
    crossings: hitsBefore.map((h) => [h.i, h.j]),
    targetRotation,
    vertices: used.size,
    edges: SP2.length,
    darts: 2 * SP2.length,
    twinOk: twinOkOf(SP2),
    faces: orbits,
    orbits,
    ties: pipeline.collectAngTies(P, SP2).length,
    dup: dupCount(SP2),
    zero: zeroCount(P, SP2),
    inter: pipeline.interiorIntersections(P, SP2, eps, scale).length,
  };
}

function dirVecs(P, v, edge) {
  const vx = P[edge[1]][0] - P[edge[0]][0], vy = P[edge[1]][1] - P[edge[0]][1];
  const n = Math.hypot(vx, vy) || 1; const nx = -vy / n, ny = vx / n;
  return [[1, 0, '+x'], [-1, 0, '-x'], [0, 1, '+y'], [0, -1, '-y'], [nx, ny, '+n'], [-nx, -ny, '-n']];
}

fs.mkdirSync(OUTDIR, { recursive: true });
const groups = {
  'E2-1': { verts: [338, 1005, 6729, 7702], edgeOf: (v) => (v === 338 || v === 1005) ? [338, 1005] : [6729, 7702] },
  'E2-2': { verts: [4414, 5205, 3578, 7863, 3443], edgeOf: (v) => (v === 4414 || v === 5205) ? [4414, 5205] : (v === 3578 ? [3578, 7863] : [3443, 7863]) },
};

// baseline (no perturbation)
const baseline = {};
for (const g of Object.keys(groups)) {
  const P = P0.map((p) => p.slice());
  const res = pipeline.splitInteriorHits(P, SP0, eps, scale);
  const SP2 = pipeline.dedupeEdges(res.SP).SP;
  const { orbits, VV } = countOrbits(P, SP2);
  baseline[g] = { vertices: new Set(SP2.flat()).size, edges: SP2.length, darts: 2 * SP2.length, twinOk: twinOkOf(SP2),
    faces: orbits, orbits, ties: pipeline.collectAngTies(P, SP2).length, dup: dupCount(SP2), zero: zeroCount(P, SP2),
    inter: pipeline.interiorIntersections(P, SP2, eps, scale).length };
  // record new vertex rotations
  baseline[g].newVertices = []; for (let v = P0.length; v < P.length; v++) baseline[g].newVertices.push({ v, rot: VV[v] });
}
fs.writeFileSync(path.join(OUTDIR, 'baseline.json'), JSON.stringify(baseline, null, 2));

const lines = [];
const summary = {};
for (const [g, def] of Object.entries(groups)) {
  const stat = { total: 0, facesChange: 0, tieChange: 0, dupGt0: 0, zeroChange: 0, interChange: 0, facesDist: {}, lostCrossings: 0 };
  for (const v of def.verts) {
    const edge = def.edgeOf(v);
    for (const [dx0, dy0, lab] of dirVecs(P0, v, edge)) {
      for (const dlt of DELTAS) {
        const rec = runSample(g, v, lab, dx0 * dlt * eps, dy0 * dlt * eps, dlt);
        lines.push(JSON.stringify(rec));
        stat.total++;
        if (rec.faces !== baseline[g].faces) stat.facesChange++;
        if (rec.ties !== baseline[g].ties) stat.tieChange++;
        if (rec.dup > 0) stat.dupGt0++;
        if (rec.zero !== baseline[g].zero) stat.zeroChange++;
        if (rec.inter !== baseline[g].inter) stat.interChange++;
        stat.facesDist[rec.faces] = (stat.facesDist[rec.faces] || 0) + 1;
        stat.lostCrossings += rec.crossings.length < baseline[g] ? 0 : 0; // placeholder
      }
    }
  }
  summary[g] = stat;
}
fs.writeFileSync(path.join(OUTDIR, 'perturbations.jsonl'), lines.join('\n') + '\n');
fs.writeFileSync(path.join(OUTDIR, 'summary.json'), JSON.stringify({ baseline, summary }, null, 2));

const sens = lines.map((l) => JSON.parse(l)).filter((r) => r.faces !== baseline[r.group].faces || r.dup > 0 || r.ties !== baseline[r.group].ties);
fs.writeFileSync(path.join(OUTDIR, 'sensitive-cases.json'), JSON.stringify({ count: sens.length, cases: sens }, null, 2));

console.log('baseline:', JSON.stringify(baseline));
console.log('summary:', JSON.stringify(summary));
console.log('sensitive cases:', sens.length);
