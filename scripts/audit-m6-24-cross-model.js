#!/usr/bin/env node
/**
 * audit-m6-24-cross-model.js —— M6-24：跨模型 S0 vs S1 规范化收敛对照
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const pipeline = require(path.join(REPO, 'src/solver/defox/planarize-pipeline.js'));
const pipelineS1 = require(path.join(REPO, 'src/solver/defox/planarize-pipeline-s1.js'));
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces'));

const OUTDIR = path.join(REPO, 'artifacts', 'm6-24');
const FILES = ['Squaremaze__helloworld.fold', 'Squaremaze__origamisimulator.fold', 'Tessellations__miura-ori.fold',
  'Tessellations__reschBarbell.fold', 'Tessellations__waterbomb.fold', 'Tessellations__langHoneycomb.fold'];

function analyze(P, SP) {
  const used = new Set(); for (const [a, b] of SP) { used.add(a); used.add(b); }
  const VV = pipeline.buildRotation(P, SP);
  const prev = (l, x) => { const i = l.indexOf(x); return l[(i - 1 + l.length) % l.length]; };
  const vis = new Set(); let o = 0;
  for (const [a, b] of SP) for (const [s, t] of [[a, b], [b, a]]) {
    if (vis.has(s + '>' + t)) continue; o++; let i = s, j = t;
    while (!vis.has(i + '>' + j)) { vis.add(i + '>' + j); const w = prev(VV[j], i); i = j; j = w; }
  }
  const adj = new Map(); for (const [a, b] of SP) { if (!adj.has(a)) adj.set(a, new Set()); if (!adj.has(b)) adj.set(b, new Set()); adj.get(a).add(b); adj.get(b).add(a); }
  const ekey = new Set(SP.map(([a, b]) => (a < b ? a + '_' + b : b + '_' + a)));
  return { V: used.size, E: SP.length, faces: o, VV, adj, ekey };
}
const cycEq = (a, b) => { if (!a || !b) return true; const n = a.length; if (b.length !== n) return false; if (!n) return true;
  for (let s = 0; s < n; s++) { let ok = true; for (let i = 0; i < n; i++) if (a[(s + i) % n] !== b[i]) { ok = false; break; } if (ok) return true; } return false; };

const rows = [];
for (const fn of FILES) {
  const fold = normalizeFaces(JSON.parse(fs.readFileSync('/tmp/hw84/' + fn, 'utf8'))).foldData;
  const L = pipeline.foldToLines(fold);
  const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
  let r0 = null, r1 = null, e0 = null, e1 = null;
  try { r0 = pipeline.planarizeFull(L.slice(), eps); } catch (e) { e0 = e.message; }
  try { r1 = pipelineS1.planarizeFull(L.slice(), eps); } catch (e) { e1 = e.message; }
  if (e0 || e1) { console.log(fn, 'ERR', e0, e1); rows.push({ file: fn, err0: e0, err1: e1 }); continue; }
  const a0 = analyze(r0.P, r0.SP), a1 = analyze(r1.P, r1.SP);
  const common = [...a0.ekey].filter((k) => a1.ekey.has(k)).length;
  const only0 = [...a0.ekey].filter((k) => !a1.ekey.has(k)).length;
  const only1 = [...a1.ekey].filter((k) => !a0.ekey.has(k)).length;
  let adjDiff = 0, rotDiff = 0;
  for (let v = 0; v < Math.max(r0.P.length, r1.P.length); v++) {
    const s0 = a0.adj.get(v), s1 = a1.adj.get(v);
    if (!s0 && !s1) continue;
    const k0 = s0 ? [...s0].sort().join(',') : '', k1 = s1 ? [...s1].sort().join(',') : '';
    if (k0 !== k1) { adjDiff++; continue; }
    if (!cycEq(a0.VV[v], a1.VV[v])) rotDiff++;
  }
  const row = { file: fn, V0: a0.V, E0: a0.E, F0: a0.faces, V1: a1.V, E1: a1.E, F1: a1.faces,
    common, only0, only1, adjDiff, rotDiff,
    tsTotal0: r0.report.tSplitTotal, tsTotal1: r1.report.tSplitTotal };
  rows.push(row);
  console.log(JSON.stringify(row));
}
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'cross-model-normalized.json'), JSON.stringify(rows, null, 2));
console.log('done');
