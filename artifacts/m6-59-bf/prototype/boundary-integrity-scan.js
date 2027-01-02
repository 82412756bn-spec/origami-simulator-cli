'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const be3 = fs.readFileSync(path.join(ART, 'm6-59-be', 'be3-boundary-signature-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const pIds = be3.filter(x => x.boundary_signature_present);
const out = [];
for (const n of pIds) {
  const pi = n.final_P;
  const sps = [];
  let seTotal = 0, seDup = 0, sfTotal = 0;
  const sfSet = new Set();
  const facesSet = new Set();
  for (let sp = 0; sp < c.SP.length; sp++) {
    const pair = c.SP[sp];
    if (pair[0] !== pi && pair[1] !== pi) continue;
    sps.push(sp);
    const se = c.SE[sp] || [];
    seTotal += se.length; seDup += se.length - new Set(se).size;
    const fs_ = c.sfMap.get(M.encode_order_pair(pair)) || [];
    sfTotal += fs_.length; for (const f of fs_) { sfSet.add(sp + ':' + f); facesSet.add(f); }
  }
  // CP cells containing pi
  const cellOccurrences = [];
  for (let ci = 0; ci < c.CP.length; ci++) {
    const C = c.CP[ci];
    for (let k = 0; k < C.length; k++) if (C[k] === pi) cellOccurrences.push({ cell: ci, pos: k, neighbor_prev: C[(k - 1 + C.length) % C.length], neighbor_next: C[(k + 1) % C.length] });
  }
  const otherEnds = sps.map(sp => { const p = c.SP[sp]; return p[0] === pi ? p[1] : p[0]; });
  const angleOrder = sps.slice().sort((a, b) => {
    const oa = otherEnds[sps.indexOf(a)], ob = otherEnds[sps.indexOf(b)];
    const pa = c.P[oa], pb = c.P[ob], pp = c.P[pi];
    return Math.atan2(pa[1] - pp[1], pa[0] - pp[0]) - Math.atan2(pb[1] - pp[1], pb[0] - pp[0]);
  });
  out.push({
    id: n.node_id, component: n.component, P: pi,
    SP_count: sps.length, SP_ids: sps, other_endpoints: otherEnds,
    SE_total_entries: seTotal, SE_duplicates: seDup,
    SF_total_entries_in_SpMap: sfTotal, SF_unique_pairs: sfSet.size, SF_duplicate_entries: sfTotal - sfSet.size,
    faces_unique: facesSet.size,
    cell_occurrences_count: cellOccurrences.length,
    cell_occurrences: cellOccurrences,
    geometric_angle_order_SP: angleOrder,
    neighbor_wedge_pairs: [...new Set(cellOccurrences.map(x => [x.neighbor_prev, x.neighbor_next].sort((a,b)=>a-b).join('|')))],
    be_signature_matches_recomputed_counts: n.boundary_signature.incident_SP_count === sps.length && n.boundary_signature.incident_SE_count === new Set(sps.flatMap(sp => c.SE[sp] || [])).size && n.boundary_signature.incident_SF_pair_count === sfSet.size && n.boundary_signature.incident_face_count === facesSet.size
  });
}
console.log(JSON.stringify(out, null, 1));
fs.writeFileSync('/tmp/bf-scan.json', JSON.stringify(out, null, 1));
