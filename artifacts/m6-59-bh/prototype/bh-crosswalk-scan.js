'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const bg3 = fs.readFileSync(path.join(ART, 'm6-59-bg', 'bg3-sf-multiplicity-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const bf3 = fs.readFileSync(path.join(ART, 'm6-59-bf', 'bf3-ordered-boundary-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const spMap = new Map();
for (let sp = 0; sp < c.SP.length; sp++) {
  const [a, b] = c.SP[sp].slice().sort((x, y) => x - y);
  const k = a + '|' + b;
  if (!spMap.has(k)) spMap.set(k, []);
  spMap.get(k).push(sp);
}
console.log('SP duplicate pairs', [...spMap.entries()].filter(([, v]) => v.length > 1).length);
// CP wedges
const wedges = [];
for (const n of bf3) {
  const pi = n.P;
  for (let ci = 0; ci < c.CP.length; ci++) {
    const C = c.CP[ci];
    for (let k = 0; k < C.length; k++) {
      if (C[k] !== pi) continue;
      const prev = C[(k - 1 + C.length) % C.length], next = C[(k + 1) % C.length];
      const edgePrev = spMap.get([pi, prev].sort((a,b)=>a-b).join('|')) || [];
      const edgeNext = spMap.get([pi, next].sort((a,b)=>a-b).join('|')) || [];
      wedges.push({ id: n.node_id, P: pi, cell: ci, cell_len: C.length, pos: k, prev, next, edge_prev_sp: edgePrev, edge_next_sp: edgeNext, incident_sp: [...new Set([...edgePrev, ...edgeNext])] });
    }
  }
}
console.log('wedges', wedges.length, 'wedges edge sp unresolved', wedges.filter(w => w.edge_prev_sp.length === 0 || w.edge_next_sp.length === 0).length);
// expand bg3 sf records with occurrence indices
function sfOccurrences(row) {
  const pair = c.SP[row.sp];
  const Fs = c.sfMap.get(M.encode_order_pair(pair)) || [];
  const occ = [];
  let idx = 0;
  for (const li of c.SE[row.sp] || []) {
    const ef = c.EF[li] || [];
    for (let ei = 0; ei < ef.length; ei++) {
      if (ef[ei] === row.face) occ.push({ sf_index: idx, line_id: li, ef_index: ei, ef_face_count: ef.filter(f => f === row.face).length });
      idx++;
    }
  }
  return { total_sf_len: Fs.length, occ };
}
let direct = 0, directNo = 0; const directBySf = {}; const wedgeMatch = new Map(); const faceWedges = new Map(); const cellFaceSf = new Map();
for (const r of bg3) {
  const ex = sfOccurrences(r);
  const matches = [];
  for (const w of wedges) {
    if (w.incident_sp.includes(r.sp)) {
      const sameP = w.P === r.P;
      const faceInCF = (c.CF[w.cell] || []).includes(r.face);
      matches.push({ wedge: w, sameP, faceInCF, relation: 'DIRECT_STRUCTURAL_INCIDENCE' });
    }
  }
  directBySf[r.identity+':'+r.sp+':'+r.face] = matches.length;
  if (matches.length) direct++; else directNo++;
  for (const m of matches) {
    const wk = m.wedge.id + ':' + m.wedge.cell + ':' + m.wedge.pos;
    wedgeMatch.set(wk, (wedgeMatch.get(wk) || 0) + 1);
    if (!faceWedges.has(r.face)) faceWedges.set(r.face, new Set());
    faceWedges.get(r.face).add(wk);
    const cfkey = m.wedge.cell + '|' + r.face;
    cellFaceSf.set(cfkey, (cellFaceSf.get(cfkey) || 0) + 1);
  }
}
const dist = {};
for (const v of Object.values(directBySf)) dist[v] = (dist[v] || 0) + 1;
const wedgeCounts = [0,1,2,3,4,5,6].map(n => wedges.filter(w => (wedgeMatch.get(w.id+':'+w.cell+':'+w.pos)||0) === n).length);
console.log(JSON.stringify({
  sfRecords: bg3.length,
  occurrencesExpanded: bg3.map(r => ({ key:r.identity+':'+r.sp+':'+r.face, occ:sfOccurrences(r).occ })).map(x=>({key:x.key,n:x.occ.length,occ:x.occ})),
  directCount: direct, noDirect: directNo,
  directMatchCountDistribution: dist,
  wedgeDirectMatchCountMinMax: [Math.min(...wedges.map(w=>wedgeMatch.get(w.id+':'+w.cell+':'+w.pos)||0)), Math.max(...wedges.map(w=>wedgeMatch.get(w.id+':'+w.cell+':'+w.pos)||0))],
  wedgesWithZeroDirect: wedges.filter(w => (wedgeMatch.get(w.id+':'+w.cell+':'+w.pos)||0) === 0).length,
  wedgesWithMultipleDirect: wedges.filter(w => (wedgeMatch.get(w.id+':'+w.cell+':'+w.pos)||0) > 1).length,
  faceWedgesCounts: [...faceWedges].map(([f,s])=>({face:f,wedge_count:s.size})),
  cellsWithSameFaceMultiSf: [...cellFaceSf].filter(([,n])=>n>1).length,
  maxSameCellFaceSf: Math.max(...cellFaceSf.values()),
  sampleMatches: Object.entries(directBySf).slice(0,5),
  wedgeSpExamples: wedges.slice(0,3)
}, null, 1));
fs.writeFileSync('/tmp/bh-scan.json', JSON.stringify({wedges,directBySf,wedgeMatch,faceWedges:[...faceWedges],cellFaceSf:[...cellFaceSf]}, null, 1));
