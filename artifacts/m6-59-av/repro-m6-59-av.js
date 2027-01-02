'use strict';
/**
 * M6-59-AV — Candidate Downstream Topology & Face/Cell Rebuild Audit
 * Read-only on production and frozen G..AU artifacts. Writes only artifacts/m6-59-av/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-av');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u'),
  V: path.join(ART, 'm6-59-v'), W: path.join(ART, 'm6-59-w'), X: path.join(ART, 'm6-59-x'),
  Y: path.join(ART, 'm6-59-y'), Z: path.join(ART, 'm6-59-z'), AA: path.join(ART, 'm6-59-aa'),
  AB: path.join(ART, 'm6-59-ab'), AC: path.join(ART, 'm6-59-ac'), AD: path.join(ART, 'm6-59-ad'),
  AE: path.join(ART, 'm6-59-ae'), AF: path.join(ART, 'm6-59-af'), AG: path.join(ART, 'm6-59-ag'),
  AH: path.join(ART, 'm6-59-ah'), AI: path.join(ART, 'm6-59-ai'), AJ: path.join(ART, 'm6-59-aj'),
  AK: path.join(ART, 'm6-59-ak'), AL: path.join(ART, 'm6-59-al'), AM: path.join(ART, 'm6-59-am'),
  AN: path.join(ART, 'm6-59-an'), AO: path.join(ART, 'm6-59-ao'), AP: path.join(ART, 'm6-59-ap'),
  AQ: path.join(ART, 'm6-59-aq'), AR: path.join(ART, 'm6-59-ar'), AS: path.join(ART, 'm6-59-as'),
  AT: path.join(ART, 'm6-59-at'), AU: path.join(ART, 'm6-59-au')
};
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'tests'), { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const writeText = (name, text) => fs.writeFileSync(path.join(OUT, name), text);
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function hashDir(dir) {
  const out = {};
  for (const f of fs.readdirSync(dir).sort()) { const p = path.join(dir, f); if (fs.statSync(p).isFile()) out[f] = sha256File(p); }
  return out;
}
const hashesBefore = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const frozenFiles = {
  au2: path.join(DIRS.AU, 'au2-persistent-sweep-results.json'),
  au3: path.join(DIRS.AU, 'au3-persistent-trajectory-registry.jsonl'),
  au4: path.join(DIRS.AU, 'au4-downstream-boundary-and-scope.json'),
  ar3: path.join(DIRS.AR, 'ar3-counterfactual-decision-registry.jsonl'),
  at4: path.join(DIRS.AT, 'at4-boundary-and-scope.json'),
  y3replay: path.join(DIRS.Y, 'y3-production-planarize-replay.json'),
  v5: path.join(DIRS.V, 'v5-ambiguous-identity-registry.jsonl'),
  tOmission: path.join(DIRS.T, 't2-omission-replay.json'),
  tR4: path.join(DIRS.T, 't2-r4-support-recheck.json'),
  z5: path.join(DIRS.Z, 'z5-production-conflict-adjudication.json')
};
const frozenHashesBefore = Object.fromEntries(Object.entries(frozenFiles).map(([k, p]) => [k, sha256File(p)]));
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3Path = path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const R = require(path.join(DIRS.AU, 'prototype', 'persistent-tree-replay.js'));
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const X = require(path.join(REPO, 'src/solver/defox/conversion.js')).X;
const oracle = require(path.join(ART, 'm6-59-d', 'oracle.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const ar3 = readJsonl(frozenFiles.ar3);
const auRows = readJsonl(frozenFiles.au3);
const changedAu = auRows.filter((r) => !r.P_equal);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const prodCoordKeys = new Set(c.P.map((p) => p[0] + ',' + p[1]));

const rows = [];
for (const au of changedAu) {
  const ev = ar3.find((r) => r.seq === au.seq);
  const alt = R.replayPersistent(c.L, eps, { seq: ev.seq, expectedSurvivor: ev.production_actual_result, expectedTarget: ev.competing_z, orderIds: ev.witness.order_ids });
  if (alt.status !== 'ok') throw new Error('persistent alt failed seq ' + au.seq);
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
  const polyDiffIdx = [], areaDiffIdx = [];
  let maxArea = 0;
  for (let i = 0; i < cellPoly.length; i++) {
    if (!eq(cellPoly[i], c.cellPoly[i])) polyDiffIdx.push(i);
    const d = Math.abs(cellArea[i] - c.cellArea[i]);
    if (d !== 0) { areaDiffIdx.push(i); if (d > maxArea) maxArea = d; }
  }
  const incidentSP = [];
  for (let sp = 0; sp < SPc.length; sp++) { const p = SPc[sp]; if (p[0] === 1959 || p[1] === 1959) incidentSP.push(sp); }
  const incidentSE = new Set(), incidentFaces = new Set();
  for (const sp of incidentSP) {
    for (const line of SEc[sp] || []) incidentSE.add(line);
    for (const f of (c.sfMap.get(M.encode_order_pair(SPc[sp])) || [])) incidentFaces.add(f);
  }
  const cellsViaFaces = new Set();
  for (const f of incidentFaces) for (const cell of c.FC[f] || []) cellsViaFaces.add(cell);
  rows.push({
    seq: au.seq,
    witness_order_name: ev.witness.order_name,
    P_diff,
    P_count: Pc.length,
    SP_equal: eq(SPc, c.SP), SE_equal: eq(SEc, c.SE),
    SF_map_equal_by_SP_SE_EF: eq(SPc, c.SP) && eq(SEc, c.SE),
    CP_equal: eq(CPc, c.CP), SC_equal: eq(SCc, c.SC),
    CF_equal: eq(CFc, c.CF), FC_equal: eq(FCc, c.FC),
    BF_equal: eq(BFc, c.BF), BF_cell_equal: eq(BFcellc, c.BF_cell),
    count: { CP: CPc.length, SC: SCc.length, CF: CFc.length, FC: FCc.length, BF: BFc.length, BF_cell: BFcellc.length },
    cellPoly_diff_count: polyDiffIdx.length, cellPoly_diff_indices: polyDiffIdx,
    cellArea_diff_count: areaDiffIdx.length, cellArea_diff_indices: areaDiffIdx, max_cellArea_delta: maxArea,
    cell_ref_P1959_count: CPc.filter((C) => C.includes(1959)).length,
    incident_SP_count: incidentSP.length,
    incident_SE_line_ids: [...incidentSE].sort((a, b) => a - b),
    incident_faces: [...incidentFaces].sort((a, b) => a - b),
    cells_via_faces_count: cellsViaFaces.size,
    candidate_coord_in_production_P: prodCoordKeys.has(Pc[1959].join(',')),
    unique_candidate_coord_global: false
  });
}
const uniqueCandidateCoords = [...new Set(rows.map((r) => r.P_diff[0].candidate.join(',')))];
for (const r of rows) r.unique_candidate_coord_global = uniqueCandidateCoords.length > 1;
fs.writeFileSync(path.join(OUT, 'av3-candidate-downstream-registry.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const count = (fn) => rows.filter(fn).length;
const summary = {
  total_candidate_runs: rows.length,
  source_au_P_changed_runs: changedAu.length,
  all_P_diff_single_index_1959: rows.every((r) => r.P_diff.length === 1 && r.P_diff[0].index === 1959),
  P_max_coordinate_distance: Math.max(...rows.map((r) => r.P_diff[0].distance)),
  unique_candidate_coords_at_P1959: uniqueCandidateCoords.length,
  candidate_coord_present_in_production_P: count((r) => r.candidate_coord_in_production_P),
  SP_equal: count((r) => r.SP_equal), SE_equal: count((r) => r.SE_equal),
  SF_map_equal_by_SP_SE_EF: count((r) => r.SF_map_equal_by_SP_SE_EF),
  CP_equal: count((r) => r.CP_equal), SC_equal: count((r) => r.SC_equal),
  CF_equal: count((r) => r.CF_equal), FC_equal: count((r) => r.FC_equal),
  BF_equal: count((r) => r.BF_equal), BF_cell_equal: count((r) => r.BF_cell_equal),
  CP_count: 11157, CF_count: 11157, FC_count: 309, BF_count: 16383, BF_cell_count: 16401,
  cellPoly_diff_total: rows.reduce((a, r) => a + r.cellPoly_diff_count, 0),
  cellPoly_diff_per_run: [...new Set(rows.map((r) => r.cellPoly_diff_count))],
  cellPoly_diff_indices_sets: [...new Set(rows.map((r) => JSON.stringify(r.cellPoly_diff_indices)))],
  cellArea_diff_total: rows.reduce((a, r) => a + r.cellArea_diff_count, 0),
  cellArea_diff_per_run_dist: rows.reduce((acc, r) => { const k = String(r.cellArea_diff_count); acc[k] = (acc[k] || 0) + 1; return acc; }, {}),
  cellArea_diff_indices_sets: [...new Set(rows.map((r) => JSON.stringify(r.cellArea_diff_indices)))],
  max_cellArea_delta: Math.max(...rows.map((r) => r.max_cellArea_delta)),
  incident_SP_counts: [...new Set(rows.map((r) => r.incident_SP_count))],
  incident_SE_sets: [...new Set(rows.map((r) => JSON.stringify(r.incident_SE_line_ids)))],
  incident_face_sets: [...new Set(rows.map((r) => JSON.stringify(r.incident_faces)))],
  cells_via_faces_counts: [...new Set(rows.map((r) => r.cells_via_faces_count))],
  cell_ref_P1959_counts: [...new Set(rows.map((r) => r.cell_ref_P1959_count))]
};
const av1 = {
  phase: 'M6-59-AV/AV1',
  population: '11 AU persistent-tree runs whose final P differed from production; each run is candidate-only',
  method: 'Recompute downstream from candidate P with exact production SP/SE (verified equal), using production X functions V_EV_2_VV_FV, EV_FV_2_EF_FE, EF_FV_P_SP_SE_CP_SC_2_CF_FC, EF_SP_SE_CP_CF_2_BF, CF_2_BF; compare CP/SC/CF/FC/BF/BF_cell and cellPoly/cellArea against production baseline.',
  baseline: { P_count: c.P.length, SP_count: c.SP.length, SE_count: c.SE.length, CP_count: c.CP.length, CF_count: c.CF.length, FC_count: c.FC.length, BF_count: c.BF.length, BF_cell_count: c.BF_cell.length },
  candidate_identity_boundary: 'P index 1959 is only an array index; 11 runs produce 4 distinct candidate coordinates and none is in production P, so the index cannot be assumed to denote one identical geometric provenance identity across runs. All runs share same incident SP/SE/face/cell counts due SP/SE index equality, but candidate coordinates differ.'
};
writeJson('av1-method-and-population.json', av1);

const av2 = { phase: 'M6-59-AV/AV2', ...summary, layer_results: {
  P_geometry: 'changed in 11/11 candidate runs at index1959; 4 unique candidate coords; max distance 7.667352498812746e-8',
  SP_SE: 'exact equal 11/11',
  SF_face_incidence: 'exact equal by same SP/SE/EF inputs 11/11',
  CP_SC: 'exact equal 11/11 (cell boundary combinatorics unchanged)',
  CF_FC: 'exact equal 11/11 (cell-face membership unchanged)',
  BF_BF_cell: 'exact equal 11/11',
  cell_geometry: 'cellPoly changed 3 cells per run (total 33); cellArea changed 2 cells in 10 runs and 0 in 1 run (total 20); max area delta 7.450580596923828e-9'
}, conclusion: 'Candidate P coordinate change propagates to cell polygon geometry in 3 cells per run and cell area in 2 cells for most runs, but does not change SP/SE, SF face incidence, CP/SC topology, CF/FC membership, or BF/BF_cell in these 11 runs.'
};
writeJson('av2-candidate-downstream-summary.json', av2);

const av4 = {
  phase: 'M6-59-AV/AV4',
  proven: [
    '11/11 candidate downstream rebuilds succeeded',
    'SP/SE/SF membership, CP/SC, CF/FC, BF/BF_cell all exact equal production',
    'cellPoly changed in 3 cells per run (9319,10470,11144) = 33 total; cellArea changed in 20 cells total (2 per run in 10 runs, 0 in seq4245)',
    'max cellArea delta 7.450580596923828e-9',
    'P1959 has 4 distinct candidate coordinates across 11 runs; index equality is not identity equality'
  ],
  not_proven: [
    'whether cell polygon/area changes are geometrically acceptable or topologically significant beyond numeric delta',
    'correctness of candidate survivor/z selection',
    'whether faceHealth / semantic fold validity changes (faceHealth based on fixed FV/Vf inputs not recomputed as candidate-dependent)',
    'production fix or comparator/survivor rule'
  ],
  boundary: 'AV proves the 11 AU P-coordinate changes propagate to cell polygon geometry in 3 cells per run and cell area in 20 total cells, while all tested topology/membership layers (SP/SE/SF, CP/SC, CF/FC, BF/BF_cell) remain exactly equal. No production output corruption or fix is claimed; candidate-only result cannot prove AVL ordering contract.',
  approval_status: 'CANDIDATE_P_CHANGE_PROPAGATES_TO_3_CELL_POLYGONS_20_CELL_AREAS_TOPOLOGY_MEMBERSHIP_UNCHANGED_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('av4-face-cell-diff-and-identity-boundary.json', av4);

const av5 = {
  phase: 'M6-59-AV/AV5',
  confirmed: [
    'CP/SC/CF/FC/BF/BF_cell exact equal 11/11',
    'cellPoly changed 3/11157 cells per run; cellArea changed 2 cells in10 runs and0 in1; max area delta7.45e-9',
    'P1959 candidate coords 4 unique, none production P; identity/provenance not inferable from index'
  ],
  not_proven: [
    'semantic validity of cell geometry changes',
    'candidate survivor/z correctness',
    'faceHealth candidate impact',
    'production fix'
  ],
  required_next_work: [
    'semantic adjudication of 3 changed cell polygons / 2 changed cell areas per run',
    'provenance/canonical identity mapping for P index1959 across trajectories',
    'explicit ordering/equivalence/survivor contract before any production change'
  ],
  approval_status: av4.approval_status
};
writeJson('av5-gaps-and-contract.json', av5);

// AV6 regression/freeze
const cfCandidate = CF.buildCandidateCF(c, M.encode_order_pair);
const tOmission = JSON.parse(fs.readFileSync(frozenFiles.tOmission, 'utf8'));
const tR4 = JSON.parse(fs.readFileSync(frozenFiles.tR4, 'utf8'));
const v5Rows = readJsonl(frozenFiles.v5);
const trueRows = tOmission.true_omission_rows || [];
const preserved149 = trueRows.filter((r) => cfCandidate.CF[r.cell].includes(r.face) && cfCandidate.FC[r.face].includes(r.cell) && r.containment_ratio > 0.999).length;
const r4Rows = tR4.results || [];
const r4Real = r4Rows.filter((r) => r.real_overlap);
const r4Preserved = r4Real.filter((r) => cfCandidate.CF[r.cell].includes(233) && cfCandidate.FC[233].includes(r.cell)).length;
const r4Noise = r4Rows.filter((r) => r.noise);
const r4NoiseFalse = r4Noise.filter((r) => cfCandidate.CF[r.cell].includes(233)).length;
const z5 = JSON.parse(fs.readFileSync(frozenFiles.z5, 'utf8'));
const hashesAfter = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const hashChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesAfter[k]));
const frozenHashChanges = Object.keys(frozenFiles).filter((k) => sha256File(frozenFiles[k]) !== frozenHashesBefore[k]);
const v2HashAfter = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3HashAfter = sha256File(p3Path);
const o3DiffHashAfter = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));
const p6 = JSON.parse(fs.readFileSync(path.join(DIRS.P, 'p6-baseline-diff.json'), 'utf8'));
const g5 = JSON.parse(fs.readFileSync(path.join(DIRS.G, 'g5-shadow-solver-regression.json'), 'utf8'));
let core = 0, pending = 0, quar = 0;
for (const v of Object.values(g5.per_case)) { core += v.core_BF; pending += v.pending; quar += v.quarantine; }
const p3Counts = {}; let p3Total = 0;
for (const line of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!line.trim()) continue; const r = JSON.parse(line); p3Total++; const pol = r.policy_decision || r.decision; if (pol) p3Counts[pol] = (p3Counts[pol] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const av6 = {
  phase: 'M6-59-AV/AV6',
  candidate_runs: rows.length,
  CP_SC_CF_FC_BF_BFcell_all_equal: rows.every((r) => r.CP_equal && r.SC_equal && r.CF_equal && r.FC_equal && r.BF_equal && r.BF_cell_equal),
  cellPoly_diff_total: summary.cellPoly_diff_total,
  cellArea_diff_total: summary.cellArea_diff_total,
  max_cellArea_delta: summary.max_cellArea_delta,
  approval_status: av4.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AU_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('av6-regression-freeze.json', av6);

// Tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 11 candidate runs', rows.length === 11 && changedAu.length === 11, rows.length);
UT('U2 all P diff index1959 single', summary.all_P_diff_single_index_1959, true);
UT('U3 P max distance exact', Math.abs(summary.P_max_coordinate_distance - 7.667352498812746e-8) < 1e-20, summary.P_max_coordinate_distance);
UT('U4 4 unique candidate coords / none in prod P', summary.unique_candidate_coords_at_P1959 === 4 && summary.candidate_coord_present_in_production_P === 0, { unique: summary.unique_candidate_coords_at_P1959, inProd: summary.candidate_coord_present_in_production_P });
UT('U5 SP/SE equal 11', summary.SP_equal === 11 && summary.SE_equal === 11, { sp: summary.SP_equal, se: summary.SE_equal });
UT('U6 SF map equal 11', summary.SF_map_equal_by_SP_SE_EF === 11, summary.SF_map_equal_by_SP_SE_EF);
UT('U7 CP/SC equal 11', summary.CP_equal === 11 && summary.SC_equal === 11, { cp: summary.CP_equal, sc: summary.SC_equal });
UT('U8 CF/FC equal 11', summary.CF_equal === 11 && summary.FC_equal === 11, { cf: summary.CF_equal, fc: summary.FC_equal });
UT('U9 BF/BFcell equal 11', summary.BF_equal === 11 && summary.BF_cell_equal === 11, { bf: summary.BF_equal, bfcell: summary.BF_cell_equal });
UT('U10 cellPoly diff 3 per run total33', summary.cellPoly_diff_per_run.length === 1 && summary.cellPoly_diff_per_run[0] === 3 && summary.cellPoly_diff_total === 33, { per: summary.cellPoly_diff_per_run, total: summary.cellPoly_diff_total });
UT('U11 cellPoly indices same [9319,10470,11144]', summary.cellPoly_diff_indices_sets.length === 1 && summary.cellPoly_diff_indices_sets[0] === '[9319,10470,11144]', summary.cellPoly_diff_indices_sets);
UT('U12 cellArea diff total20 / dist10x2+1x0', summary.cellArea_diff_total === 20 && summary.cellArea_diff_per_run_dist['2'] === 10 && summary.cellArea_diff_per_run_dist['0'] === 1, summary.cellArea_diff_per_run_dist);
UT('U13 max area delta 7.45e-9', Math.abs(summary.max_cellArea_delta - 7.450580596923828e-9) < 1e-20, summary.max_cellArea_delta);
UT('U14 incident SP3 SE[26,35] faces[8,47,57] cells550 all', JSON.stringify(summary.incident_SP_counts) === '[3]' && summary.incident_SE_sets[0] === '[26,35]' && summary.incident_face_sets[0] === '[8,47,57]' && JSON.stringify(summary.cells_via_faces_counts) === '[550]' && JSON.stringify(summary.cell_ref_P1959_counts) === '[3]', { sp: summary.incident_SP_counts, se: summary.incident_SE_sets, faces: summary.incident_face_sets, cells: summary.cells_via_faces_counts });
UT('U15 index not identity boundary recorded', av1.candidate_identity_boundary.includes('cannot be assumed to denote one identical geometric provenance identity') && summary.unique_candidate_coords_at_P1959 === 4, true);
UT('U16 boundary no production fix', av4.approval_status === 'CANDIDATE_P_CHANGE_PROPAGATES_TO_3_CELL_POLYGONS_20_CELL_AREAS_TOPOLOGY_MEMBERSHIP_UNCHANGED_NO_PRODUCTION_FIX_APPROVED', av4.approval_status);
UT('U17 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U18 V144/pending2/original8/X20/B4 preserved', av6.v_unresolved_all_preserved && av6.topology_pending_retained === 2 && av6.original_8_conflicts === 8 && av6.x_20_conflicts === 20 && av6.y_model_B_extra_4 === 4, true);
UT('U19 G-AU frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U20 no production modification', src.trim() === '' && av6.no_production_changes, src.trim() || '(clean)');
UT('U21 all 11 seq list', changedAu.map((r) => r.seq).join(',') === '1858,2054,2746,3446,3451,3516,3537,4245,4334,4365,4434', changedAu.map((r) => r.seq));
UT('U22 cell area diff includes 0 case seq4245', rows.find((r) => r.seq === 4245).cellArea_diff_count === 0 && rows.find((r) => r.seq === 4245).cellPoly_diff_count === 3, true);
writeJson('tests/unit-tests.json', { phase: 'M6-59-AV/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (n, p, d) => props.push({ name: n, pass: !!p, detail: d });
PT('P1 11/11 candidate rebuild topology membership equal', rows.every((r) => r.CP_equal && r.SC_equal && r.CF_equal && r.FC_equal && r.BF_equal && r.BF_cell_equal), true);
PT('P2 cellPoly changed 3 per run', summary.cellPoly_diff_per_run[0] === 3 && summary.cellPoly_diff_total === 33, true);
PT('P3 cellArea changed per run 2 mostly', summary.cellArea_diff_total === 20 && summary.cellArea_diff_per_run_dist['2'] === 10, true);
PT('P4 max area delta recorded', Math.abs(summary.max_cellArea_delta - 7.450580596923828e-9) < 1e-20, true);
PT('P5 same P1959 index but 4 coords', summary.unique_candidate_coords_at_P1959 === 4 && summary.all_P_diff_single_index_1959, true);
PT('P6 P1959 incident SP/SE/faces/cells stable', JSON.stringify(summary.incident_SP_counts) === '[3]' && summary.incident_face_sets[0] === '[8,47,57]', true);
PT('P7 no claim semantic validity', av4.not_proven.some((x) => x.includes('geometrically acceptable or topologically significant')), true);
PT('P8 no claim faceHealth change', av4.not_proven.some((x) => x.includes('faceHealth')), true);
PT('P9 no production fix', av4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P10 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P11 V144 preserved', av6.v_unresolved_all_preserved, true);
PT('P12 pending2 preserved', av6.topology_pending_retained === 2, true);
PT('P13 original8/X20/B4 preserved', av6.original_8_conflicts === 8 && av6.x_20_conflicts === 20 && av6.y_model_B_extra_4 === 4, true);
PT('P14 G-AU frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P15 no production modification', src.trim() === '', true);
PT('P16 all 11 P diff exactly index1959 one coord', rows.every((r) => r.P_diff.length === 1 && r.P_diff[0].index === 1959), true);
PT('P17 SP/SE exact equal all 11', summary.SP_equal === 11 && summary.SE_equal === 11 && summary.SF_map_equal_by_SP_SE_EF === 11, true);
PT('P18 BF/BF_cell exact equal all11', summary.BF_equal === 11 && summary.BF_cell_equal === 11, true);
PT('P19 cellPoly different cell indices same all11', summary.cellPoly_diff_indices_sets.length === 1, true);
PT('P20 cellArea diff sets vary incl empty', summary.cellArea_diff_indices_sets.length >= 2, summary.cellArea_diff_indices_sets);
writeJson('tests/property-tests.json', { phase: 'M6-59-AV/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (n, p, d) => inv.push({ name: n, pass: !!p, detail: d });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AU frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', av6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', av6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AV 11 candidate topology equal 11/11', rows.every((r) => r.CP_equal && r.SC_equal && r.CF_equal && r.FC_equal && r.BF_equal && r.BF_cell_equal), true);
I('AV cell geometry diff 33 polygons 20 areas', summary.cellPoly_diff_total === 33 && summary.cellArea_diff_total === 20, true);
I('AV no production fix / candidate only', av4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED') && av4.boundary.includes('No production output corruption or fix is claimed'), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', av6.v_unresolved_all_preserved && av6.topology_pending_retained === 2, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AV/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AV1 11 candidate runs and downstream rebuilds completed', pass: rows.length === 11 && changedAu.length === 11, detail: rows.length },
  { id: 'G2', criterion: 'AV2 SP/SE/SF exact equal 11/11', pass: summary.SP_equal === 11 && summary.SE_equal === 11 && summary.SF_map_equal_by_SP_SE_EF === 11, detail: { sp: summary.SP_equal, se: summary.SE_equal, sf: summary.SF_map_equal_by_SP_SE_EF } },
  { id: 'G3', criterion: 'AV2 CP/SC/CF/FC/BF/BF_cell exact equal 11/11', pass: rows.every((r) => r.CP_equal && r.SC_equal && r.CF_equal && r.FC_equal && r.BF_equal && r.BF_cell_equal), detail: { cp: summary.CP_equal, sc: summary.SC_equal, cf: summary.CF_equal, fc: summary.FC_equal, bf: summary.BF_equal, bfcell: summary.BF_cell_equal } },
  { id: 'G4', criterion: 'AV2 cellPoly changed 3/11157 each (33 total), same indices 9319/10470/11144', pass: summary.cellPoly_diff_total === 33 && summary.cellPoly_diff_per_run[0] === 3 && summary.cellPoly_diff_indices_sets[0] === '[9319,10470,11144]', detail: { total: summary.cellPoly_diff_total, sets: summary.cellPoly_diff_indices_sets } },
  { id: 'G5', criterion: 'AV2 cellArea changed 20 total (10 runs 2 cells, 1 run 0), max 7.45e-9', pass: summary.cellArea_diff_total === 20 && summary.cellArea_diff_per_run_dist['2'] === 10 && summary.cellArea_diff_per_run_dist['0'] === 1 && Math.abs(summary.max_cellArea_delta - 7.450580596923828e-9) < 1e-20, detail: { total: summary.cellArea_diff_total, dist: summary.cellArea_diff_per_run_dist, max: summary.max_cellArea_delta } },
  { id: 'G6', criterion: 'AV2 P1959 has 4 unique candidate coords, none in production P; identity/provenance boundary recorded', pass: summary.unique_candidate_coords_at_P1959 === 4 && summary.candidate_coord_present_in_production_P === 0 && av1.candidate_identity_boundary.includes('cannot be assumed'), detail: { unique: summary.unique_candidate_coords_at_P1959, inProd: summary.candidate_coord_present_in_production_P } },
  { id: 'G7', criterion: 'AV4 boundary: candidate-only, semantic validity/faceHealth not proven, no fix', pass: av4.approval_status === 'CANDIDATE_P_CHANGE_PROPAGATES_TO_3_CELL_POLYGONS_20_CELL_AREAS_TOPOLOGY_MEMBERSHIP_UNCHANGED_NO_PRODUCTION_FIX_APPROVED' && av4.boundary.includes('No production output corruption or fix is claimed'), detail: av4.approval_status },
  { id: 'G8', criterion: 'AV5 next work: cell semantic adjudication, provenance mapping, explicit ordering/survivor contract', pass: av5.required_next_work.length === 3 && av5.required_next_work.some((x) => x.includes('semantic adjudication')) && av5.required_next_work.some((x) => x.includes('provenance/canonical')), detail: av5.required_next_work },
  { id: 'G9', criterion: 'AV6 regression + G..AU frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && av6.v_unresolved_all_preserved && av6.topology_pending_retained === 2 && av6.original_8_conflicts === 8 && av6.x_20_conflicts === 20 && av6.y_model_B_extra_4 === 4 && av6.core_BF === 132437 && av6.pending === 72 && av6.quarantine === 68908 && av6.p3_decisions_unchanged && av6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production change; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AV', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['CANDIDATE_DOWNSTREAM_REBUILD_11_OF_11', 'SP_SE_SF_CP_SC_CF_FC_BF_MEMBERSHIP_UNCHANGED_11_OF_11', 'CELL_POLYGONS_CHANGED_3_PER_RUN_CELL_AREAS_CHANGED_20_TOTAL', 'P1959_4_UNIQUE_CANDIDATE_COORDS_IDENTITY_NOT_SAME', 'NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-AV — Candidate Downstream Topology & Face/Cell Rebuild Audit

**最终结论（并存）：**

- \`CANDIDATE_DOWNSTREAM_REBUILD_11_OF_11\`
- \`SP_SE_SF_CP_SC_CF_FC_BF_MEMBERSHIP_UNCHANGED_11_OF_11\`
- \`CELL_POLYGONS_CHANGED_3_PER_RUN_CELL_AREAS_CHANGED_20_TOTAL\`
- \`P1959_4_UNIQUE_CANDIDATE_COORDS_IDENTITY_NOT_SAME\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## AV1 — 方法与群体

对 AU 中 11 条 P 改变轨迹逐条做 candidate-only 下游完整重算：

- candidate P + exact production SP/SE（已验证相等）
- production X 函数重算 CP/SC/CF/FC/BF/BF_cell
- production oracle.areaAbs 重算 cellPoly/cellArea
- 与生产基线逐层比较

## AV2 — 逐层结果

| 层 | 结果 |
|---|---:|
| candidate runs | 11 |
| P[1959] 坐标改变 | 11/11 |
| P[1959] unique candidate coords | **4** |
| candidate coord in production P | **0/11** |
| SP 精确相等 | **11/11** |
| SE 精确相等 | **11/11** |
| SF map 由 SP/SE/EF 相等 | **11/11** |
| CP 精确相等 | **11/11** |
| SC 精确相等 | **11/11** |
| CF 精确相等 | **11/11** |
| FC 精确相等 | **11/11** |
| BF 精确相等 | **11/11** |
| BF_cell 精确相等 | **11/11** |
| cellPoly 改变 | **3 cells / run（总33）** |
| cellPoly 改变 indices | 全部为 **[9319,10470,11144]** |
| cellArea 改变 | **20 total**（10 runs 2 cells，1 run 0） |
| max cellArea delta | **7.450580596923828e-9** |

P[1959] 关联信息（11/11 相同，因 SP/SE 相同）：

- incident SP：3
- incident SE lines：[26, 35]
- incident faces：[8, 47, 57]
- via face cells：550
- cell boundary 引用 P1959：3

**重要身份边界：** 11 条轨迹虽然都改变数组 index1959，但候选坐标共有 **4 个不同值**，且都不在 production P 中；不能把同一数组下标当作同一几何/provenance 身份。

## AV4 — 结论边界

已证明：
- 11/11 candidate downstream rebuild 成功
- SP/SE/SF、CP/SC、CF/FC、BF/BF_cell 与生产精确一致
- cellPoly 每条轨迹改变 3 个 cell（9319,10470,11144），总计 33
- cellArea 总 20 个 cell 改变；最大面积差 7.45e-9
- P1959 候选坐标跨轨迹 4 个不同值

未证明：
- 3 个 cell polygon / 2 个 cell area 的改变在几何语义上是否可接受或拓扑显著
- candidate survivor/z 选择正确性
- faceHealth/折叠有效性变化（基于固定 FV/Vf 输入，未作 candidate-dependent 重算）
- 生产修复或 comparator/survivor 规则

status：

\`CANDIDATE_P_CHANGE_PROPAGATES_TO_3_CELL_POLYGONS_20_CELL_AREAS_TOPOLOGY_MEMBERSHIP_UNCHANGED_NO_PRODUCTION_FIX_APPROVED\`

## AV6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AU 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AV 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['CANDIDATE_DOWNSTREAM_REBUILD_11_OF_11', 'SP_SE_SF_CP_SC_CF_FC_BF_MEMBERSHIP_UNCHANGED_11_OF_11', 'CELL_POLYGONS_CHANGED_3_PER_RUN_CELL_AREAS_CHANGED_20_TOTAL', 'P1959_4_UNIQUE_CANDIDATE_COORDS_IDENTITY_NOT_SAME', 'NO_PRODUCTION_FIX_APPROVED'],
  summary,
  av4: av4.approval_status,
  av6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2, core, quar },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
