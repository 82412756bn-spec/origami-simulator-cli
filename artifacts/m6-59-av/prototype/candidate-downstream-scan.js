'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const R = require(path.join(ART, 'm6-59-au', 'prototype', 'persistent-tree-replay.js'));
const X = require(path.join(REPO, 'src/solver/defox/conversion.js')).X;
const oracle = require(path.join(ART, 'm6-59-d', 'oracle.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const ar3 = fs.readFileSync(path.join(ART, 'm6-59-ar', 'ar3-counterfactual-decision-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const auRows = fs.readFileSync(path.join(ART, 'm6-59-au', 'au3-persistent-trajectory-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const changed = auRows.filter((r) => !r.P_equal);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const prodCoordKeys = new Set(c.P.map((p) => p[0] + ',' + p[1]));
const out = [];
for (const au of changed) {
  const ev = ar3.find((r) => r.seq === au.seq);
  const alt = R.replayPersistent(c.L, eps, { seq: ev.seq, expectedSurvivor: ev.production_actual_result, expectedTarget: ev.competing_z, orderIds: ev.witness.order_ids });
  if (alt.status !== 'ok') throw new Error('alt status ' + au.seq);
  const Pc = alt.P, SPc = alt.SP, SEc = alt.SE;
  const P_diff = [];
  for (let i = 0; i < c.P.length; i++) if (!eq(Pc[i], c.P[i])) P_diff.push({ index: i, production: c.P[i], candidate: Pc[i], distance: Math.hypot(Pc[i][0] - c.P[i][0], Pc[i][1] - c.P[i][1]) });
  const [, CPc] = X.V_EV_2_VV_FV(Pc, SPc);
  const [SCc] = X.EV_FV_2_EF_FE(SPc, CPc);
  const [CFc, FCc] = X.EF_FV_P_SP_SE_CP_SC_2_CF_FC(c.EF, c.FV, Pc, SPc, SEc, CPc, SCc);
  const BFc = X.EF_SP_SE_CP_CF_2_BF(c.EF, SPc, SEc, CPc, CFc);
  const BFcellc = X.CF_2_BF(CFc);
  const cellPoly = CPc.map((C) => C.map((pi) => Pc[pi]));
  const cellArea = cellPoly.map((p) => oracle.areaAbs(p));
  let polyDiff = 0, areaDiff = 0, maxArea = 0;
  const polyDiffIdx = [], areaDiffIdx = [];
  for (let i = 0; i < cellPoly.length; i++) {
    if (!eq(cellPoly[i], c.cellPoly[i])) { polyDiff++; polyDiffIdx.push(i); }
    const d = Math.abs(cellArea[i] - c.cellArea[i]);
    if (d !== 0) { areaDiff++; areaDiffIdx.push(i); if (d > maxArea) maxArea = d; }
  }
  const spIdx = [];
  for (let sp = 0; sp < SPc.length; sp++) { const p = SPc[sp]; if (p[0] === 1959 || p[1] === 1959) spIdx.push(sp); }
  const sfFaces = new Set();
  const ses = new Set();
  for (const sp of spIdx) { for (const l of SEc[sp] || []) ses.add(l); for (const f of (c.sfMap.get(require(path.join(ART, 'm6-59-d', 'pipeline.js')).M.encode_order_pair(SPc[sp])) || [])) sfFaces.add(f); }
  const cellsRef = new Set();
  for (const f of sfFaces) for (const cell of c.FC[f] || []) cellsRef.add(cell);
  out.push({
    seq: au.seq,
    P_diff,
    P_count: Pc.length, SP_equal: eq(SPc, c.SP), SE_equal: eq(SEc, c.SE),
    CP_equal: eq(CPc, c.CP), SC_equal: eq(SCc, c.SC), CF_equal: eq(CFc, c.CF), FC_equal: eq(FCc, c.FC), BF_equal: eq(BFc, c.BF), BF_cell_equal: eq(BFcellc, c.BF_cell),
    counts: { CP: CPc.length, SC: SCc.length, CF: CFc.length, FC: FCc.length, BF: BFc.length, BF_cell: BFcellc.length },
    polyDiff, areaDiff, maxArea, polyDiffIdx, areaDiffIdx,
    incident_SP_count: spIdx.length, incident_SE: [...ses].sort((a, b) => a - b), incident_faces: [...sfFaces].sort((a, b) => a - b), cells_via_faces_count: cellsRef.size,
    cell_1959_count: CPc.filter((C) => C.includes(1959)).length
  });
}
console.log(JSON.stringify({ total: out.length, summary: {
  CP_eq: out.filter(x => x.CP_equal).length, SC_eq: out.filter(x => x.SC_equal).length, CF_eq: out.filter(x => x.CF_equal).length, FC_eq: out.filter(x => x.FC_equal).length, BF_eq: out.filter(x => x.BF_equal).length, BFcell_eq: out.filter(x => x.BF_cell_equal).length,
  polyDiff_total: out.reduce((a, x) => a + x.polyDiff, 0), areaDiff_total: out.reduce((a, x) => a + x.areaDiff, 0), maxArea_all: Math.max(...out.map(x => x.maxArea)),
  unique_candidate_coords: new Set(out.map(x => x.P_diff[0].candidate.join(','))).size,
  candidate_coord_in_prod_P: out.filter(x => prodCoordKeys.has(x.P_diff[0].candidate.join(','))).length,
  all_P_diff_index_1959: out.every(x => x.P_diff.length === 1 && x.P_diff[0].index === 1959)
}, rows: out }, null, 1));
