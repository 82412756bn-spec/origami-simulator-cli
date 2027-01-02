'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const oracle = require(path.join(ART, 'm6-59-d', 'oracle.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const av3 = fs.readFileSync(path.join(ART, 'm6-59-av', 'av3-candidate-downstream-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const ci = 9319;
const C = c.CP[ci];
console.log('cell', ci, 'C', C, 'pos1959', C.indexOf(1959));
for (const seq of [2746, 4334]) {
  const row = av3.find((r) => r.seq === seq);
  const diff = row.P_diff[0];
  const Pc = c.P.map((p, i) => i === 1959 ? diff.candidate : p);
  const polyB = C.map((pi) => c.P[pi]);
  const polyC = C.map((pi) => Pc[pi]);
  console.log('seq', seq, 'candCoord', diff.candidate, 'dist', diff.distance);
  for (const [name, poly] of [['B', polyB], ['C', polyC]]) {
    console.log(name, 'convex', oracle.isConvex(poly));
    for (let i = 0; i < C.length; i++) {
      const a = poly[(i - 1 + C.length) % C.length];
      const b = poly[i];
      const cc = poly[(i + 1) % C.length];
      const o = oracle.orient(a, b, cc);
      console.log(' vertex', i, 'idx', C[i], 'orient', o.toPrecision(17), 'sign', o > 1e-12 ? '+' : (o < -1e-12 ? '-' : '0'));
    }
  }
}
