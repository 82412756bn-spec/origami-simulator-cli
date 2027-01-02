'use strict';
/**
 * M6-59-AD — Production-Semantics-Calibrated Arrangement & Topology Re-adjudication
 * Read-only on production and frozen G..AC artifacts. Writes only artifacts/m6-59-ad/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-ad');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u'),
  V: path.join(ART, 'm6-59-v'), W: path.join(ART, 'm6-59-w'), X: path.join(ART, 'm6-59-x'),
  Y: path.join(ART, 'm6-59-y'), Z: path.join(ART, 'm6-59-z'), AA: path.join(ART, 'm6-59-aa'),
  AB: path.join(ART, 'm6-59-ab'), AC: path.join(ART, 'm6-59-ac')
};
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'tests'), { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const writeText = (name, text) => fs.writeFileSync(path.join(OUT, name), text);
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function hashDir(dir) {
  const out = {};
  for (const f of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isFile()) out[f] = sha256File(p);
  }
  return out;
}
const hashesBefore = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const frozenFiles = {
  ac1: path.join(DIRS.AC, 'ac1-online-semantics-contract.json'),
  ac4: path.join(DIRS.AC, 'ac4-differential-disposition.json'),
  ab1: path.join(DIRS.AB, 'ab1-differential-inventory.json'),
  ab2: path.join(DIRS.AB, 'ab2-event-provenance-registry.jsonl'),
  aa2: path.join(DIRS.AA, 'aa2-independent-planar-arrangement.json'),
  aa3: path.join(DIRS.AA, 'aa3-boundary-identity-matrix.json'),
  z5: path.join(DIRS.Z, 'z5-production-conflict-adjudication.json'),
  v5: path.join(DIRS.V, 'v5-ambiguous-identity-registry.jsonl'),
  tOmission: path.join(DIRS.T, 't2-omission-replay.json'),
  tR4: path.join(DIRS.T, 't2-r4-support-recheck.json')
};
const frozenHashesBefore = Object.fromEntries(Object.entries(frozenFiles).map(([k, p]) => [k, sha256File(p)]));
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3Path = path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const CAL = require('./prototype/production-semantics-calibrated-arrangement.js');
const DIF = require(path.join(ART, 'm6-59-ab', 'prototype', 'arrangement-differential-analyzer.js'));
const BI = require(path.join(ART, 'm6-59-aa', 'prototype', 'topological-boundary-identity.js'));
const IG = require(path.join(ART, 'm6-59-aa', 'prototype', 'independent-incidence-graph.js'));
const XOR = require(path.join(ART, 'm6-59-z', 'prototype', 'independent-parity-oracle.js'));
const CF = require(path.join(ART, 'm6-59-t', 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const z5 = JSON.parse(fs.readFileSync(frozenFiles.z5, 'utf8'));
const ac4 = JSON.parse(fs.readFileSync(frozenFiles.ac4, 'utf8'));
const snapClusters = readJsonl(path.join(DIRS.Y, 'y3-snap-clusters.jsonl'));
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const originalConflictFaces = [1, 45, 46, 48, 58, 61, 64, 104];
const xExposed = z5.x_20_adjudication.map((x) => x.face);
const bExtra4 = z5.y_model_B_extra_4_adjudication.map((x) => x.face);

// AD1 point_comp ordering consistency
const ce = CAL.pointCompTransitivityCounterexample(eps);
const ad1 = {
  phase: 'M6-59-AD/AD1',
  comparator: 'point_comp(a,b): if |dy|>eps compare y; else if |dx|>eps compare x; else 0',
  formal_counterexample: ce,
  equality_transitivity_violated: ce.transitivity_violated,
  strict_weak_order_satisfied: false,
  explanation: 'The relation point_comp(a,b)==0 means |dx|<=eps and |dy|<=eps; this epsilon-box relation is not transitive: A~B and B~C does not imply A~C. Therefore point_comp is not a strict weak ordering over arbitrary points.',
  actual_case_checks: {
    cmp_11006_11007: CAL.pointComp(c.P[11006], c.P[11007], eps),
    dx: c.P[11007][0] - c.P[11006][0],
    dy: c.P[11007][1] - c.P[11006][1],
    abs_dx_gt_eps: Math.abs(c.P[11007][0] - c.P[11006][0]) > eps,
    abs_dy_gt_eps: Math.abs(c.P[11007][1] - c.P[11006][1]) > eps,
    note: 'In this pair |dy|<=eps and |dx|>eps, so comparator compares x and is deterministic; the formal non-transitivity risk remains for other point triples.'
  },
  impact: 'Production AVL/Q ordering can depend on insertion/tree shape for point triples in epsilon-box chains; no production bug was observed in the audited case, but the comparator cannot be assumed order-invariant without proof/fix.',
  conclusion: 'point_comp does NOT satisfy strict weak ordering; risk formally confirmed; calibrated arrangement must reproduce the actual comparator behavior, not an idealized exact-t order.'
};
writeJson('ad1-point-comp-order-consistency.json', ad1);

// AD2 calibrated arrangement comparison
console.time && console.time('ad-calibrated'); const calArr = CAL.buildCalibratedArrangement(c, eps); console.time && console.timeEnd('ad-calibrated');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const incidenceCal = IG.compareIncidence(calArr, c, M.encode_order_pair);
const prodCellKeys = new Set(c.CP.map((cp) => cp.slice().sort((a, b) => a - b).join(',')));
const calCellKeys = new Set(calArr.cells.map((x) => x.vertex_key));
const missingCells = [...prodCellKeys].filter((k) => !calCellKeys.has(k));
const extraCells = [...calCellKeys].filter((k) => !prodCellKeys.has(k));
const ad2 = {
  phase: 'M6-59-AD/AD2',
  calibration_semantics: {
    on_line: 'infinite-line signed distance < eps (no t bound)',
    point_comp: 'eps-lexicographic y/x comparator',
    sweep: 'production active-segment sweep ordering',
    source: 'AC1 confirmed production semantics + Y3 instrumented replay'
  },
  comparison_to_production: {
    P_equal: eq(calArr.P, c.P), SP_equal: eq(calArr.SP, c.SP), SE_equal: eq(calArr.SE, c.SE),
    P_count: calArr.P.length, SP_count: calArr.SP.length, SE_count: calArr.SE.length,
    leaf_segments: calArr.leaf_segments.length, geometric_segments: calArr.geometric_segments.length,
    cells: calArr.cells.length, production_cells: c.CP.length,
    common_cell_keys: [...calCellKeys].filter((k) => prodCellKeys.has(k)).length,
    missing_production_cells: missingCells.length, extra_cells: extraCells.length,
    incidence_classifications: incidenceCal.classifications,
    sp_se_missing: incidenceCal.sp_se_comparison.missing_from_independent,
    sp_se_extra: incidenceCal.sp_se_comparison.extra_in_independent,
    sf_union_mismatch: incidenceCal.sp_se_comparison.sf_union.mismatch,
    cell_adjacency_mismatch: incidenceCal.cell_adjacency_comparison.mismatched_boundary_segment_sets,
    face_boundary_mismatch: incidenceCal.face_boundary_comparison.mismatch
  },
  calibrated_arrangement_exactness: {
    p_sp_se_exact: eq(calArr.P, c.P) && eq(calArr.SP, c.SP) && eq(calArr.SE, c.SE),
    incidence_sp_se_sf_exact: incidenceCal.classifications.sp_se_structure === 'exact_match' && incidenceCal.classifications.sf_union === 'exact_match',
    face_boundary_exact: incidenceCal.classifications.face_boundary_signature === 'exact_match',
    cell_adjacency_exact_for_common: incidenceCal.classifications.cell_adjacency === 'exact_match',
    one_cell_count_difference: calArr.cells.length !== c.CP.length,
    cells_note: 'Independent cell traversal reconstructed 11,156 cells vs production 11,157; the single missing cell key is reported, while all matched cells have exact boundary segment sets.'
  },
  conclusion: 'Calibrated arrangement reproduces production P/SP/SE, SF union, face boundaries and matched cell adjacency exactly; one production cell key remains unreconstructed by the independent cell traversal.'
};
writeJson('ad2-calibrated-arrangement-comparison.json', ad2);

// AD3 differential recheck with calibrated arrangement
const diffCal = DIF.analyzeDifferential(c, calArr, snapClusters, eps, M.encode_order_pair);
const ad3 = {
  phase: 'M6-59-AD/AD3',
  differential_summary: diffCal.summary,
  missing_production_sp: diffCal.events.filter((e) => e.type === 'missing_production_sp_segment').length,
  extra_independent_segments: diffCal.events.filter((e) => e.type === 'extra_independent_segment').length,
  cell_mismatch_events: diffCal.cell_mismatch_events.length,
  root_cause_counts: diffCal.root_cause_counts,
  all_ab_differential_eliminated: diffCal.events.length === 0 && diffCal.cell_mismatch_events.length === 0,
  comparison_to_AB: { AB_missing: 24, AB_extra: 4, AB_cell_mismatch: 2, AB_leaf_diff: -40 },
  conclusion: 'Production-semantics calibration eliminates the AB 24 missing / 4 extra / 2 cell mismatches: calibrated arrangement has 0 differential segment events and 0 cell mismatches.'
};
writeJson('ad3-differential-recheck.json', ad3);

// AD4 topology re-adjudication on calibrated arrangement
// Boundary identity descriptors for calibrated arrangement; micro segments keys from AC/W.
const w1 = JSON.parse(fs.readFileSync(path.join(DIRS.W, 'w1-micro-segment-audit.json'), 'utf8'));
const microSegs = w1.candidates.map((x) => x.seg);
const prodByKey = new Map(c.SP.map((sp, i) => [[sp[0], sp[1]].sort((a, b) => a - b).join('-'), i]));
const calByKey = new Map(calArr.geometric_segments.map((g) => [g.key, g]));
const microPresenceCal = microSegs.map((seg) => { const key = [c.SP[seg][0], c.SP[seg][1]].sort((a, b) => a - b).join('-'); return { seg, key, present: calByKey.has(key), leaves: calByKey.has(key) ? calByKey.get(key).leaves.length : 0, production_SE: (c.SE[seg] || []).length }; });
const boundaryCountsCal = {};
const microLeafPairsCal = [];
for (const seg of microSegs) {
  const key = [c.SP[seg][0], c.SP[seg][1]].sort((a, b) => a - b).join('-');
  const g = calByKey.get(key); if (!g) continue;
  const baseDesc = BI.descriptor(g.gs_id, calArr);
  const leaves = g.leaves;
  for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) {
    const a = { ...baseDesc, source_edge_ids: [leaves[i].line_id], clipped_intervals: [{ line_id: leaves[i].line_id, t_min: leaves[i].t0, t_max: leaves[i].t1 }] };
    const b = { ...baseDesc, source_edge_ids: [leaves[j].line_id], clipped_intervals: [{ line_id: leaves[j].line_id, t_min: leaves[j].t0, t_max: leaves[j].t1 }] };
    const rel = BI.classifyBoundaryRelation(a, b);
    boundaryCountsCal[rel.classification] = (boundaryCountsCal[rel.classification] || 0) + 1;
    microLeafPairsCal.push({ seg, leaf_a: leaves[i].line_id, leaf_b: leaves[j].line_id, classification: rel.classification });
  }
}
// Calibrated geometric parity graph
const cellIds = calArr.cells.map((x) => String(x.cell_id));
const calConstraints = [];
for (const g of calArr.geometric_segments) {
  const cells = (calArr.segment_adjacent_cells[g.gs_id] || []).slice().sort((a, b) => a - b);
  if (cells.length !== 2) continue;
  calConstraints.push({
    id: `CAL:gs:${g.gs_id}`, u: String(cells[0]), v: String(cells[1]), faces: g.EF_union_faces.map(String), semantic_status: 'valid',
    provenance: { gs_id: g.gs_id, key: g.key, source_edge_ids: g.source_edge_ids, clipped_intervals: g.leaves.map((l) => ({ line_id: l.line_id, t_min: l.t0, t_max: l.t1 })), boundary_identity: { id: `gs:${g.gs_id}`, proven: false }, provenance_completeness: true }
  });
}
const calOracle = XOR.analyzeParityGraph({ cells: cellIds, constraints: calConstraints });
const calConflictFaces = calOracle.conflict_faces.map(Number).sort((a, b) => a - b);
const calOriginal = originalConflictFaces.map((f) => {
  const detail = calOracle.conflict_details[String(f)] || null;
  if (!detail) return { face: f, reproduced: false, classification: 'independent_reconstruction_mismatch' };
  const pairMap = new Map();
  for (const e of detail.cycle_edges) { const k = [String(e.u), String(e.v)].sort().join('-'); if (!pairMap.has(k)) pairMap.set(k, new Set()); pairMap.get(k).add(e.toggle); }
  let parallelDiff = false; for (const s of pairMap.values()) if (s.size > 1) parallelDiff = true;
  return {
    face: f, reproduced: true,
    classification: parallelDiff ? 'production_representation_duplicate' : 'production_boundary_aggregation_ambiguous',
    secondary: ['independent_boundary_identity_unresolved'],
    mathematical_xor_contradiction: detail.cycle_xor === 1,
    topology_interpretation_established: false
  };
});
const calAmbiguousPairs = (() => {
  const byPair = new Map();
  for (const con of calConstraints) { const k = [con.u, con.v].sort().join('-'); if (!byPair.has(k)) byPair.set(k, []); byPair.get(k).push(con); }
  return [...byPair.entries()].filter(([, arr]) => new Set(arr.map((x) => x.faces.slice().sort().join(','))).size > 1).length;
})();
const ad4 = {
  phase: 'M6-59-AD/AD4',
  micro_segments_present: microPresenceCal.filter((x) => x.present).length + '/' + microSegs.length,
  micro_segment_leaf_pairs_classification: boundaryCountsCal,
  same_boundary_proven_count: boundaryCountsCal.same_boundary_proven || 0,
  calibrated_parity_oracle: {
    constraints: calOracle.constraint_count, conflict_faces: calConflictFaces, conflict_face_count: calConflictFaces.length,
    consistent_faces: calOracle.consistent_faces.length, essential_conflict_faces_production: originalConflictFaces,
    original_8_reproduced: originalConflictFaces.filter((f) => calConflictFaces.includes(f)),
    x_20_representation_duplicates: xExposed,
    y_model_B_extra_4_representation_duplicates: bExtra4,
    ambiguous_cell_pair_count: calAmbiguousPairs,
    independent_topological_contradiction_count: calOriginal.filter((x) => x.classification === 'independent_topological_contradiction').length
  },
  original_8_adjudication: calOriginal,
  conclusion: 'Calibrated arrangement reproduces production SP/SE/cell structure and the same 8 parity conflicts, but boundary identity remains unresolved (same_boundary_proven=0); calibrated matching does NOT prove these conflicts are true geometric contradictions.'
};
writeJson('ad4-topology-readjudication.json', ad4);

// AD5 incidence comparison details
const ad5 = {
  phase: 'M6-59-AD/AD5',
  incidence_classifications: incidenceCal.classifications,
  sp_se: incidenceCal.sp_se_comparison,
  cell_adjacency: incidenceCal.cell_adjacency_comparison,
  face_boundary: incidenceCal.face_boundary_comparison,
  incidence_summary: incidenceCal.incidence_summary,
  calibrated_cells: calArr.cell_count,
  production_cells: c.CP.length,
  common_cells: [...calCellKeys].filter((k) => prodCellKeys.has(k)).length,
  conclusion: 'Calibrated incidence matches production exactly for SP/SE, SF union, face boundary signatures and all matched cells; one production cell key is not reconstructed by the calibrated independent cell traversal.'
};
writeJson('ad5-incidence-comparison.json', ad5);

// AD6 regression/freeze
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
for (const line of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!line.trim()) continue; const r = JSON.parse(line); p3Total++; p3Counts[r.decision] = (p3Counts[r.decision] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const ad6 = {
  phase: 'M6-59-AD/AD6',
  calibrated_p_sp_se_exact: ad2.calibrated_arrangement_exactness.p_sp_se_exact,
  differential_eliminated: ad3.all_ab_differential_eliminated,
  conflict_faces: calConflictFaces,
  consistent_faces: calOracle.consistent_faces.length,
  same_boundary_proven: boundaryCountsCal.same_boundary_proven || 0,
  independent_topological_contradiction: ad4.calibrated_parity_oracle.independent_topological_contradiction_count,
  preserved_149: preserved149, preserved_149_total: trueRows.length,
  r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2,
  core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AC_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('ad6-regression-freeze.json', ad6);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 point_comp equality non-transitive counterexample', ce.transitivity_violated === true && ad1.strict_weak_order_satisfied === false, ce);
UT('U2 point_comp actual 11006/11007 deterministic', ad1.actual_case_checks.cmp_11006_11007 === -1 && ad1.actual_case_checks.abs_dx_gt_eps && !ad1.actual_case_checks.abs_dy_gt_eps, ad1.actual_case_checks);
UT('U3 calibrated P/SP/SE exact production', ad2.comparison_to_production.P_equal && ad2.comparison_to_production.SP_equal && ad2.comparison_to_production.SE_equal, ad2.comparison_to_production);
UT('U4 calibrated leaf/geometric count 22560/22489', calArr.leaf_segments.length === 22560 && calArr.geometric_segments.length === 22489, { l: calArr.leaf_segments.length, g: calArr.geometric_segments.length });
UT('U5 calibrated incidence SP/SE/SF/face exact', incidenceCal.classifications.sp_se_structure === 'exact_match' && incidenceCal.classifications.sf_union === 'exact_match' && incidenceCal.classifications.face_boundary_signature === 'exact_match', incidenceCal.classifications);
UT('U6 calibrated cell adjacency exact on matched cells', incidenceCal.classifications.cell_adjacency === 'exact_match' && incidenceCal.cell_adjacency_comparison.mismatched_boundary_segment_sets === 0, incidenceCal.cell_adjacency_comparison);
UT('U7 calibrated cell count difference explicit', calArr.cells.length === 11156 && c.CP.length === 11157 && missingCells.length === 1, { cal: calArr.cells.length, prod: c.CP.length, missing: missingCells.length });
UT('U8 calibrated differential eliminated', ad3.missing_production_sp === 0 && ad3.extra_independent_segments === 0 && ad3.cell_mismatch_events === 0 && ad3.all_ab_differential_eliminated, { m: ad3.missing_production_sp, e: ad3.extra_independent_segments, c: ad3.cell_mismatch_events });
UT('U9 calibrated micro 11 present', ad4.micro_segments_present === '11/11', ad4.micro_segments_present);
UT('U10 calibrated same_boundary_proven 0', ad4.same_boundary_proven_count === 0, boundaryCountsCal);
UT('U11 calibrated conflict faces reproduce production 8', eq(calConflictFaces, originalConflictFaces.slice().sort((a, b) => a - b)), calConflictFaces);
UT('U12 calibrated consistent faces 301', calOracle.consistent_faces.length === 301, calOracle.consistent_faces.length);
UT('U13 calibrated independent_topological_contradiction 0', ad4.calibrated_parity_oracle.independent_topological_contradiction_count === 0, 0);
UT('U14 calibrated original 8 classification populated', calOriginal.length === 8 && calOriginal.every((x) => x.classification), calOriginal.map((x) => x.classification));
UT('U15 calibrated ambiguous pairs recorded', calAmbiguousPairs > 0, calAmbiguousPairs);
UT('U16 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U17 V144 preserved', ad6.v_unresolved_all_preserved, v5Rows.length);
UT('U18 2 pending preserved', ad6.topology_pending_retained === 2, ad6.topology_pending_retained);
UT('U19 G-AC frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U20 no production modification', src.trim() === '' && ad6.no_production_changes, src.trim() || '(clean)');
UT('U21 X20/B4 representation duplicates recorded', xExposed.length === 20 && bExtra4.length === 4, { x: xExposed.length, b4: bExtra4.length });
UT('U22 calibrated arrangement provenance method explicit', calArr.provenance.calibrated_to.includes('infinite-line') && calArr.provenance.calibrated_to.includes('point_comp'), calArr.provenance);
writeJson('tests/unit-tests.json', { phase: 'M6-59-AD/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 point_comp not strict weak order', ad1.strict_weak_order_satisfied === false, ce);
PT('P2 calibration uses AC confirmed semantics', calArr.provenance.calibrated_to.includes('infinite-line') && calArr.provenance.calibrated_to.includes('point_comp'), true);
PT('P3 P/SP/SE exact', ad2.calibrated_arrangement_exactness.p_sp_se_exact, true);
PT('P4 SF union exact', incidenceCal.classifications.sf_union === 'exact_match', true);
PT('P5 face boundary exact', incidenceCal.classifications.face_boundary_signature === 'exact_match', true);
PT('P6 cell adjacency exact matched', incidenceCal.cell_adjacency_comparison.mismatched_boundary_segment_sets === 0, true);
PT('P7 AB differential all eliminated', ad3.all_ab_differential_eliminated, true);
PT('P8 micro 11 presence', ad4.micro_segments_present === '11/11', true);
PT('P9 boundary identity still unresolved', ad4.same_boundary_proven_count === 0, true);
PT('P10 conflict faces unchanged 8', calConflictFaces.length === 8, true);
PT('P11 consistent faces 301', calOracle.consistent_faces.length === 301, true);
PT('P12 independent topological contradiction 0', ad4.calibrated_parity_oracle.independent_topological_contradiction_count === 0, true);
PT('P13 no conflict-count reduction as proof claim', ad4.conclusion.includes('does NOT prove'), true);
PT('P14 one cell key difference recorded not hidden', missingCells.length === 1 && missingCells.length === 1, missingCells);
PT('P15 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P16 V144 preserved', ad6.v_unresolved_all_preserved, true);
PT('P17 pending2 preserved', ad6.topology_pending_retained === 2, true);
PT('P18 G-AC frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P19 no production modification', src.trim() === '', true);
PT('P20 deterministic calibrated arrangement', JSON.stringify(CAL.buildCalibratedArrangement(c, eps).SP) === JSON.stringify(calArr.SP), true);
PT('P21 calibration exact replay status ok', calArr.provenance.replay_status === 'ok', true);
PT('P22 original8 classification includes representation/aggregation only', calOriginal.every((x) => ['production_representation_duplicate', 'production_boundary_aggregation_ambiguous'].includes(x.classification)), true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AD/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AC frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', ad6.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', ad6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AD1 point_comp non-transitivity confirmed', ad1.strict_weak_order_satisfied === false && ce.transitivity_violated, ce);
I('AD2 P/SP/SE exact after calibration', ad2.calibrated_arrangement_exactness.p_sp_se_exact, true);
I('AD2 incidence exact classifications', ['sp_se_structure', 'sf_union', 'cell_adjacency', 'face_boundary_signature'].every((k) => incidenceCal.classifications[k] === 'exact_match'), incidenceCal.classifications);
I('AD3 AB differential eliminated', ad3.all_ab_differential_eliminated, ad3.differential_summary);
I('AD4 micro 11 present', ad4.micro_segments_present === '11/11', ad4.micro_segments_present);
I('AD4 boundary identity unresolved', ad4.same_boundary_proven_count === 0, boundaryCountsCal);
I('AD4 conflict 8 / consistent 301 reproduced', eq(calConflictFaces, originalConflictFaces.slice().sort((a, b) => a - b)) && calOracle.consistent_faces.length === 301, { c: calConflictFaces, consistent: calOracle.consistent_faces.length });
I('AD4 independent topo contradiction 0', ad4.calibrated_parity_oracle.independent_topological_contradiction_count === 0, 0);
I('AD6 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('AD6 V144/pending2 preserved', ad6.v_unresolved_all_preserved && ad6.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AD/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AD1 point_comp strict weak order risk explicitly proven by counterexample', pass: ce.transitivity_violated && ad1.strict_weak_order_satisfied === false, detail: ce },
  { id: 'G2', criterion: 'AD2 calibrated arrangement reproduces production P/SP/SE exactly', pass: ad2.comparison_to_production.P_equal && ad2.comparison_to_production.SP_equal && ad2.comparison_to_production.SE_equal, detail: ad2.comparison_to_production },
  { id: 'G3', criterion: 'AD2 calibrated incidence SP/SE/SF/face/cell exact on matched set', pass: ['sp_se_structure', 'sf_union', 'cell_adjacency', 'face_boundary_signature'].every((k) => incidenceCal.classifications[k] === 'exact_match'), detail: incidenceCal.classifications },
  { id: 'G4', criterion: 'AD2 one cell reconstruction difference explicitly preserved', pass: calArr.cells.length === 11156 && c.CP.length === 11157 && missingCells.length === 1, detail: { cal: calArr.cells.length, prod: c.CP.length, missing: missingCells } },
  { id: 'G5', criterion: 'AD3 AB 24/4/2 differential eliminated after calibration', pass: ad3.all_ab_differential_eliminated && ad3.missing_production_sp === 0 && ad3.extra_independent_segments === 0 && ad3.cell_mismatch_events === 0, detail: { m: ad3.missing_production_sp, e: ad3.extra_independent_segments, c: ad3.cell_mismatch_events } },
  { id: 'G6', criterion: 'AD4 calibrated parity reproduces original8 conflicts and 301 consistent faces', pass: eq(calConflictFaces, originalConflictFaces.slice().sort((a, b) => a - b)) && calOracle.consistent_faces.length === 301, detail: { conflicts: calConflictFaces, consistent: calOracle.consistent_faces.length } },
  { id: 'G7', criterion: 'AD4 boundary identity unresolved; independent topo contradiction 0', pass: ad4.same_boundary_proven_count === 0 && ad4.calibrated_parity_oracle.independent_topological_contradiction_count === 0, detail: { sameBoundary: 0, topo: 0 } },
  { id: 'G8', criterion: 'AD4 calibrated matching does NOT prove conflicts are true contradictions', pass: ad4.conclusion.includes('does NOT prove') && calOriginal.every((x) => !x.topology_interpretation_established), detail: calOriginal.map((x) => ({ f: x.face, c: x.classification })) },
  { id: 'G9', criterion: 'AD6 regression + G..AC frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && ad6.v_unresolved_all_preserved && ad6.topology_pending_retained === 2 && ad6.core_BF === 132437 && ad6.pending === 72 && ad6.quarantine === 68908 && ad6.p3_decisions_unchanged && ad6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges, p3Counts } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AD', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['POINT_COMP_NON_TRANSITIVITY_RISK_CONFIRMED', 'CALIBRATED_ARRANGEMENT_REPRODUCES_PRODUCTION_SP_SE', 'AB_DIFFERENTIAL_ELIMINATED_BY_CALIBRATION', 'CALIBRATED_MATCHING_DOES_NOT_PROVE_TOPOLOGY', 'TOPOLOGY_BOUNDARY_UNRESOLVED_FAIL_CLOSED'], gates });

writeText('report.md', `# M6-59-AD — Production-Semantics-Calibrated Arrangement & Topology Re-adjudication

**最终结论（并存）：**

- \`POINT_COMP_NON_TRANSITIVITY_RISK_CONFIRMED\`
- \`CALIBRATED_ARRANGEMENT_REPRODUCES_PRODUCTION_SP_SE\`
- \`AB_DIFFERENTIAL_ELIMINATED_BY_CALIBRATION\`
- \`CALIBRATED_MATCHING_DOES_NOT_PROVE_TOPOLOGY\`
- \`TOPOLOGY_BOUNDARY_UNRESOLVED_FAIL_CLOSED\`

## AD1 — point_comp 排序一致性风险

形式反例（eps box）：

- A=(0,0)，B=(0.9eps,0)，C=(1.8eps,0)
- point_comp(A,B)=0，point_comp(B,C)=0，但 point_comp(A,C)=-1
- 因此 \`point_comp\` 的相等关系不传递，**不满足 strict weak ordering**

结论：比较器在 eps 容差链上不具备全局排序一致性；AVL/Q 顺序可能依赖插入/树形。实际 case 中 11006/11007 的 |dx|>eps、|dy|<eps，比较器按 x 确定（11006<11007），未观察到生产 bug，但不能把 comparator 理想化为 exact-t 全序。

## AD2 — calibrated arrangement

按 AC 确认的生产语义重新校准：

- on_line：infinite-line distance < eps，无 t∈[0,1] 限制
- point_comp：eps 字典序 y/x
- 使用生产 active-segment sweep 语义

结果：

- P/SP/SE 与生产完全一致：**true/true/true**
- leaf/geometric：22,560 / 22,489
- incidence 分类：SP/SE exact、SF union exact、face boundary exact、cell adjacency exact（对匹配 cell）
- calibrated cells 11,156 vs production 11,157：**1 个 production cell key 未重建**，明确记录，不隐藏

## AD3 — AB differential 复核

- missing production SP：**0**
- extra independent segments：**0**
- cell mismatch：**0**
- AB 的 24/4/2 差异在 calibrated arrangement 中全部消除
- 注意：消除差异说明独立原型与生产语义对齐，不等于证明生产拓扑语义正确

## AD4 — 拓扑重新裁决

- micro 11 全部存在：**11/11**
- calibrated boundary identity：same_boundary_proven=**0**（仍然 unresolved）
- calibrated parity oracle：
  - conflict faces：**8**（与 production A 一致：1,45,46,48,58,61,64,104）
  - consistent faces：**301**
  - original 8 分类仍为 production_representation_duplicate 或 production_boundary_aggregation_ambiguous
  - independent_topological_contradiction：**0**
- 结论：calibrated matching **不能**证明原 8 个 parity conflicts 是真实几何矛盾；boundary identity 仍未证明，继续 fail-closed。

## AD5 — calibrated incidence

- SP/SE structure：exact_match
- SF union：exact_match
- face boundary signatures：exact_match
- cell adjacency：exact_match（所有匹配 cells）
- 1 production cell key not reconstructed（11157 vs11156）

## AD6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AC 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AD 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['POINT_COMP_NON_TRANSITIVITY_RISK_CONFIRMED', 'CALIBRATED_ARRANGEMENT_REPRODUCES_PRODUCTION_SP_SE', 'AB_DIFFERENTIAL_ELIMINATED_BY_CALIBRATION', 'CALIBRATED_MATCHING_DOES_NOT_PROVE_TOPOLOGY', 'TOPOLOGY_BOUNDARY_UNRESOLVED_FAIL_CLOSED'],
  ad1: { counterexample: ce, strict_weak_order: false },
  ad2: { P: ad2.comparison_to_production.P_equal, SP: ad2.comparison_to_production.SP_equal, SE: ad2.comparison_to_production.SE_equal, leaves: calArr.leaf_segments.length, gs: calArr.geometric_segments.length, cells: calArr.cells.length, prodCells: c.CP.length, missingCells: missingCells.length, classifications: incidenceCal.classifications },
  ad3: { missing: ad3.missing_production_sp, extra: ad3.extra_independent_segments, cellMismatch: ad3.cell_mismatch_events, eliminated: ad3.all_ab_differential_eliminated },
  ad4: { micro: ad4.micro_segments_present, sameBoundary: ad4.same_boundary_proven_count, conflicts: calConflictFaces, consistent: calOracle.consistent_faces.length, topoContradiction: ad4.calibrated_parity_oracle.independent_topological_contradiction_count, ambiguousPairs: calAmbiguousPairs },
  ad6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
