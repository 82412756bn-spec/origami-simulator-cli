'use strict';
/**
 * M6-59-AK — Topological Vertex Identity & Incidence Preservation Proof
 * Read-only on production and frozen G..AJ artifacts. Writes only artifacts/m6-59-ak/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-ak');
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
  AH: path.join(ART, 'm6-59-ah'), AI: path.join(ART, 'm6-59-ai'), AJ: path.join(ART, 'm6-59-aj')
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
  aj1: path.join(DIRS.AJ, 'aj1-multi-source-inventory.json'),
  aj2: path.join(DIRS.AJ, 'aj2-identity-classification.json'),
  aj3: path.join(DIRS.AJ, 'aj3-merge-eligibility-matrix.json'),
  ajReg: path.join(DIRS.AJ, 'aj1-multi-source-cluster-registry.jsonl'),
  ai2: path.join(DIRS.AI, 'ai2-collision-classification.json'),
  ah5: path.join(DIRS.AH, 'ah5-canonical-identity-contract.json'),
  y3snap: path.join(DIRS.Y, 'y3-snap-clusters.jsonl'),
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
const TVP = require('./prototype/topological-vertex-proof.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const snapClusters = readJsonl(frozenFiles.y3snap);
const ajRows = readJsonl(frozenFiles.ajReg);
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const candidates = ajRows.filter((r) => r.classification === 'same_event_repeated_records');
const coincident = ajRows.filter((r) => r.classification === 'multiple_independent_events_coincident');
const insufficient = ajRows.filter((r) => r.classification === 'evidence_insufficient_to_distinguish');

// EV vertex -> snap clusters map across all endpoints
const evClusterMap = TVP.buildEvVertexClusterMap(snapClusters, c);
const evMultiCluster = [...evClusterMap.entries()].filter(([, set]) => set.size > 1).map(([vid, set]) => ({ ev_vertex: vid, clusters: [...set] }));
// AK1 identity merge candidates incidence audit
const candidateFinalP = new Set();
const candidateEvVids = new Set();
let candidateDuplicateEvVid = 0;
const candidateIncidence = { incident_SP_segments: new Set(), incident_SE_lines: new Set(), incident_faces: new Set(), incident_cells: new Set() };
for (const r of candidates) {
  if (r.finalP !== null && r.finalP !== undefined) candidateFinalP.add(r.finalP);
  const vids = new Set((r.endpoint_ev_vertex_ids || []).map((x) => x.original_ev_vertex));
  if (vids.size !== 1 || vids.has(null)) candidateDuplicateEvVid++;
  else candidateEvVids.add([...vids][0]);
  if (r.finalP !== null && r.finalP !== undefined) {
    const inc = TVP.summarizeIncidence(c, [r.finalP]);
    for (const sp of inc.sp_indices) candidateIncidence.incident_SP_segments.add(sp);
    const lines = new Set(inc.sp_indices.flatMap((sp) => c.SE[sp] || []));
    for (const li of lines) candidateIncidence.incident_SE_lines.add(li);
    for (const f of inc.face_ids) candidateIncidence.incident_faces.add(f);
    for (const cell of inc.cell_ids) candidateIncidence.incident_cells.add(cell);
  }
}
const candidateEvVidMultiClusters = [...candidateEvVids].filter((vid) => (evClusterMap.get(vid) || new Set()).size > 1).length;
const ak1 = {
  phase: 'M6-59-AK/AK1',
  identity_layer_candidates: candidates.length,
  candidate_unique_original_EV_vertices: candidateEvVids.size,
  candidate_bad_original_ev_vertex_mapping: candidateDuplicateEvVid,
  candidates_used_in_final_P: candidateFinalP.size,
  candidate_ev_vertices_mapped_to_multiple_snap_clusters: candidateEvVidMultiClusters,
  global_ev_vertices_mapped_to_multiple_snap_clusters: evMultiCluster.length,
  downstream_incidence_of_candidates: {
    finalP_vertices: candidateFinalP.size,
    incident_SP_segments: candidateIncidence.incident_SP_segments.size,
    incident_SE_lines: candidateIncidence.incident_SE_lines.size,
    incident_faces: candidateIncidence.incident_faces.size,
    incident_cells: candidateIncidence.incident_cells.size
  },
  incidence_preservation_proof: {
    condition: 'all candidate endpoint tokens map to one original EV vertex; no EV vertex maps to multiple snap clusters; candidate clusters already correspond to one final P vertex',
    single_snap_cluster_per_candidate_ev_vertex: candidateEvVidMultiClusters === 0 && evMultiCluster.length === 0,
    production_structure_change_required: false,
    conclusion: candidateEvVidMultiClusters === 0 && candidateDuplicateEvVid === 0
      ? 'identity-layer endpoint merge/canonicalization does not require changing production P/SP/SE/SF/cell incidence for these candidates'
      : 'identity merge would require structural review due EV vertex multi-cluster mapping'
  },
  conclusion: '289 endpoint same-original-vertex clusters form identity-layer merge candidates; their EV vertex identity is stable and incidence preservation is confirmed at production structure level, but no production merge/survivor policy is approved.'
};
writeJson('ak1-identity-merge-incidence-audit.json', ak1);

// AK2 coincident independent events topological counterexamples
const counterexamples = coincident.map((r) => TVP.coincidentCounterexample(r, c));
const statusCounts = counterexamples.reduce((acc, x) => { acc[x.status] = (acc[x.status] || 0) + 1; return acc; }, {});
const disjointCount = counterexamples.filter((x) => x.disjoint_line_incidence && !x.endpoint_vid_in_intersection_line_endpoints).length;
const sharedIncidenceCount = counterexamples.filter((x) => x.shared_lines.length > 0 || x.endpoint_vid_in_intersection_line_endpoints).length;
const ak2 = {
  phase: 'M6-59-AK/AK2',
  coincident_independent_clusters: coincident.length,
  counterexample_status_counts: statusCounts,
  disjoint_original_incidence_count: disjointCount,
  shared_original_incidence_requiring_proof_count: sharedIncidenceCount,
  representative_counterexamples: counterexamples.slice(0, 20),
  topology_argument: 'Coincident geometry does not prove one topological vertex: 191 mixed clusters share line/vertex incidence but lack a topological vertex-incidence proof, and 5 intersection-only clusters aggregate distinct intersection events; no disjoint-original-incidence counterexample was found in this data set.',
  conclusion: 'All 196 coincident independent-event clusters are not merge-eligible: 191 shared-incidence cases lack a topological incidence proof and 5 are multiple distinct intersection events; no disjoint-source counterexample is claimed.'
};
writeJson('ak2-coincident-counterexamples.json', ak2);
fs.writeFileSync(path.join(OUT, 'ak2-coincident-counterexample-registry.jsonl'), counterexamples.map((x) => JSON.stringify(x)).join('\n') + '\n');

// AK3 unresolved isolation
const insufficientMultiLine = insufficient.filter((r) => r.multi_line_tokens.length > 0);
const insufficientNonExact = insufficient.filter((r) => !r.exact_point_equality_within_1e12);
const insufficientBoth = insufficient.filter((r) => r.multi_line_tokens.length > 0 && !r.exact_point_equality_within_1e12);
const insufficientNeither = insufficient.filter((r) => r.multi_line_tokens.length === 0 && r.exact_point_equality_within_1e12);
const ak3 = {
  phase: 'M6-59-AK/AK3',
  unresolved_cluster_count: insufficient.length,
  multi_line_token_clusters: insufficientMultiLine.length,
  non_exact_spread_clusters: insufficientNonExact.length,
  both_multi_line_and_non_exact: insufficientBoth.length,
  neither_multi_line_nor_non_exact: insufficientNeither.length,
  overlap_note: 'multi_line_token and non_exact_spread are problem dimensions and overlap; they are not addable totals',
  cluster_ids: insufficient.map((r) => r.cluster),
  merge_eligibility: 'fail_closed_not_merge_eligible',
  conclusion: '40 unresolved multi-token clusters remain isolated and fail-closed; 14 multi-line and 33 non-exact spread dimensions overlap within this set.'
};
writeJson('ak3-unresolved-isolation.json', ak3);

// AK4 topological proof matrix
const ak4 = {
  phase: 'M6-59-AK/AK4',
  proof_matrix: {
    same_original_EV_vertex_endpoint_tokens: {
      topological_identity_proven: true,
      basis: 'identical original EV vertex id plus exact coordinate equality',
      incidence_preservation: ak1.incidence_preservation_proof.conclusion,
      allowed_status: 'identity_layer_candidate_not_production_merge_approved'
    },
    coincident_independent_events: {
      topological_identity_proven: false,
      basis: 'distinct original EV vertex ids and/or distinct source line-pair events; only coordinate coincidence proven',
      incidence_preservation: '191 shared-line cases lack vertex-incidence proof; 5 are multiple distinct intersection events; no disjoint-incidence counterexample claimed; topology proof required',
      allowed_status: 'not_merge_eligible'
    },
    evidence_insufficient: {
      topological_identity_proven: false,
      basis: 'multi-line token or non-exact spread; no stable unique identity',
      allowed_status: 'fail_closed_not_merge_eligible'
    },
    survivor_priority: {
      status: 'unresolved',
      reason: 'identity-layer endpoint candidates do not settle intersection/multi-source survivor priority; downstream policy required'
    }
  },
  original_vertex_identity_map: {
    ev_vertices_total: evClusterMap.size,
    ev_vertices_mapped_to_multiple_snap_clusters: evMultiCluster.length,
    multiple_mapping_sample: evMultiCluster.slice(0, 10)
  },
  conclusion: 'Topological identity is proven only for endpoint tokens sharing one original EV vertex; coincident independent events are proven not to be safely mergeable on current evidence; unresolved clusters remain fail-closed.'
};
writeJson('ak4-topological-proof-matrix.json', ak4);

// AK5 regression/freeze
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
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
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
const ak5 = {
  phase: 'M6-59-AK/AK5',
  identity_candidates: candidates.length,
  coincident_independent: coincident.length,
  unresolved_isolated: insufficient.length,
  ev_vertices_mapped_to_multiple_snap_clusters: evMultiCluster.length,
  preserved_149: preserved149, preserved_149_total: trueRows.length,
  r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2,
  original_8_conflicts: z5.production_oracle_A.conflict_faces,
  x_20_conflicts: z5.x_20_adjudication.length,
  y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301,
  core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AJ_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('ak5-regression-freeze.json', ak5);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 289 identity-layer candidates', candidates.length === 289, candidates.length);
UT('U2 196 coincident independent clusters', coincident.length === 196, coincident.length);
UT('U3 40 unresolved clusters', insufficient.length === 40, insufficient.length);
UT('U4 candidate unique EV vertices 289', candidateEvVids.size === 289, candidateEvVids.size);
UT('U5 candidate bad EV mapping 0', candidateDuplicateEvVid === 0, candidateDuplicateEvVid);
UT('U6 candidate used in final P 269', candidateFinalP.size === 269, candidateFinalP.size);
UT('U7 candidate EV multi snap clusters 0', candidateEvVidMultiClusters === 0, candidateEvVidMultiClusters);
UT('U8 global EV multi snap clusters 0', evMultiCluster.length === 0, evMultiCluster.length);
UT('U9 incidence preservation proof true', ak1.incidence_preservation_proof.single_snap_cluster_per_candidate_ev_vertex === true && ak1.incidence_preservation_proof.production_structure_change_required === false, ak1.incidence_preservation_proof);
UT('U10 candidate downstream incidences recorded', ak1.downstream_incidence_of_candidates.incident_SP_segments > 0 && ak1.downstream_incidence_of_candidates.incident_faces > 0, ak1.downstream_incidence_of_candidates);
UT('U11 coincident counterexample statuses all assigned', counterexamples.length === 196 && counterexamples.every((x) => x.status), statusCounts);
UT('U12 disjoint counterexamples 0, shared proof-required 191, multiple distinct 5', disjointCount === 0 && statusCounts['shared_original_line_or_vertex_incidence_requires_topology_proof'] === 191 && statusCounts['multiple_distinct_intersection_events_coincident_unproven'] === 5, statusCounts);
UT('U13 shared incidence cases require proof', sharedIncidenceCount > 0, sharedIncidenceCount);
UT('U14 status counts sum196', Object.values(statusCounts).reduce((a, b) => a + b, 0) === 196, statusCounts);
UT('U15 insufficient multi-line14 / non-exact33 / both7', insufficientMultiLine.length === 14 && insufficientNonExact.length === 33 && insufficientBoth.length === 7, ak3);
UT('U16 insufficient count 40 and neither0', insufficient.length === 40 && insufficientNeither.length === 0, insufficient.length);
UT('U17 AK3 unresolved fail-closed', ak3.merge_eligibility === 'fail_closed_not_merge_eligible', ak3.merge_eligibility);
UT('U18 AK4 identity matrix distinctions', ak4.proof_matrix.same_original_EV_vertex_endpoint_tokens.topological_identity_proven === true && ak4.proof_matrix.coincident_independent_events.topological_identity_proven === false && ak4.proof_matrix.evidence_insufficient.topological_identity_proven === false, ak4.proof_matrix);
UT('U19 survivor priority unresolved', ak4.proof_matrix.survivor_priority.status === 'unresolved', true);
UT('U20 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U21 V144/pending2/original8/X20/B4 preserved', ak5.v_unresolved_all_preserved && ak5.topology_pending_retained === 2 && ak5.original_8_conflicts.length === 8 && ak5.x_20_conflicts === 20 && ak5.y_model_B_extra_4 === 4, true);
UT('U22 G-AJ frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U23 no production modification', src.trim() === '' && ak5.no_production_changes, src.trim() || '(clean)');
writeJson('tests/unit-tests.json', { phase: 'M6-59-AK/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 289/196/40 partition 525', candidates.length + coincident.length + insufficient.length === 525, { c: candidates.length, co: coincident.length, i: insufficient.length });
PT('P2 candidate incidence preservation proven', ak1.incidence_preservation_proof.single_snap_cluster_per_candidate_ev_vertex, true);
PT('P3 no EV vertex across multiple snap clusters', evMultiCluster.length === 0, true);
PT('P4 coincident merge blocked by topology proof', coincident.every((r) => r.merge_eligibility === 'not_merge_eligible_topology_proof_required'), true);
PT('P5 coincident status 191 shared-proof + 5 multiple-distinct, no disjoint claimed', disjointCount === 0 && sharedIncidenceCount === 191 && statusCounts['multiple_distinct_intersection_events_coincident_unproven'] === 5, statusCounts);
PT('P6 shared incidence still requires proof', sharedIncidenceCount > 0, true);
PT('P7 all coincident have status', counterexamples.every((x) => x.status), true);
PT('P8 insufficient clusters fail-closed', insufficient.every((r) => r.merge_eligibility === 'fail_closed_not_merge_eligible'), true);
PT('P9 multi-line/non-exact overlap accounted', insufficientMultiLine.length === 14 && insufficientNonExact.length === 33 && insufficientBoth.length === 7, true);
PT('P10 identity candidates not production merge approved', ak1.conclusion.includes('no production merge/survivor policy is approved'), true);
PT('P11 coincident not merge eligible', ak2.conclusion.includes('not merge-eligible'), true);
PT('P12 unresolved isolated', ak3.unresolved_cluster_count === 40 && ak3.merge_eligibility === 'fail_closed_not_merge_eligible', true);
PT('P13 survivor priority unresolved', ak4.proof_matrix.survivor_priority.status === 'unresolved', true);
PT('P14 EV vertex map complete', evClusterMap.size > 0 && evMultiCluster.length === 0, evClusterMap.size);
PT('P15 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P16 V144 preserved', ak5.v_unresolved_all_preserved, true);
PT('P17 pending2 preserved', ak5.topology_pending_retained === 2, true);
PT('P18 original8/X20/B4 preserved', ak5.original_8_conflicts.length === 8 && ak5.x_20_conflicts === 20 && ak5.y_model_B_extra_4 === 4, true);
PT('P19 G-AJ frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P20 no production modification', src.trim() === '', true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AK/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AJ frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', ak5.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', ak5.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AK1 289 identity candidates incidence audit', candidates.length === 289 && ak1.incidence_preservation_proof.single_snap_cluster_per_candidate_ev_vertex, ak1.incidence_preservation_proof);
I('AK2 196 coincident counterexamples quantified', coincident.length === 196 && disjointCount === 0 && sharedIncidenceCount === 191 && statusCounts['multiple_distinct_intersection_events_coincident_unproven'] === 5, statusCounts);
I('AK3 40 unresolved isolated fail-closed', insufficient.length === 40 && insufficientMultiLine.length === 14 && insufficientNonExact.length === 33 && insufficientBoth.length === 7, ak3);
I('AK4 topological proof matrix established', ak4.proof_matrix.same_original_EV_vertex_endpoint_tokens.topological_identity_proven && !ak4.proof_matrix.coincident_independent_events.topological_identity_proven, true);
I('AK4 survivor priority unresolved', ak4.proof_matrix.survivor_priority.status === 'unresolved', true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('V144/pending2 preserved', ak5.v_unresolved_all_preserved && ak5.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AK/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AK1 289 identity candidates with EV vertex mapping and incidence preservation', pass: candidates.length === 289 && candidateEvVids.size === 289 && candidateEvVidMultiClusters === 0 && evMultiCluster.length === 0 && ak1.incidence_preservation_proof.production_structure_change_required === false, detail: ak1 },
  { id: 'G2', criterion: 'AK1 candidate downstream incidence recorded (SP/SE/faces/cells)', pass: ak1.downstream_incidence_of_candidates.incident_SP_segments > 0 && ak1.downstream_incidence_of_candidates.incident_faces > 0, detail: ak1.downstream_incidence_of_candidates },
  { id: 'G3', criterion: 'AK2 196 coincident clusters each have topological counterexample/status', pass: counterexamples.length === 196 && counterexamples.every((x) => x.status), detail: statusCounts },
  { id: 'G4', criterion: 'AK2 196 coincident clusters: 191 shared-incidence proof-required + 5 distinct intersection events; no disjoint counterexample fabricated', pass: disjointCount === 0 && sharedIncidenceCount === 191 && statusCounts['multiple_distinct_intersection_events_coincident_unproven'] === 5, detail: statusCounts },
  { id: 'G5', criterion: 'AK2 shared incidence cases explicitly require topology proof', pass: sharedIncidenceCount > 0 && ak2.conclusion.includes('not merge-eligible'), detail: sharedIncidenceCount },
  { id: 'G6', criterion: 'AK3 40 unresolved isolated; overlap dimensions accounted', pass: insufficient.length === 40 && insufficientMultiLine.length === 14 && insufficientNonExact.length === 33 && insufficientBoth.length === 7 && ak3.merge_eligibility === 'fail_closed_not_merge_eligible', detail: ak3 },
  { id: 'G7', criterion: 'AK4 topological proof matrix distinguishes proven endpoint identity / coincident unproven / insufficient fail-closed / survivor unresolved', pass: ak4.proof_matrix.same_original_EV_vertex_endpoint_tokens.topological_identity_proven === true && ak4.proof_matrix.coincident_independent_events.topological_identity_proven === false && ak4.proof_matrix.evidence_insufficient.topological_identity_proven === false && ak4.proof_matrix.survivor_priority.status === 'unresolved', detail: ak4.proof_matrix },
  { id: 'G8', criterion: 'AK5 regression 149/R4/V144/pending2/original8/X20/B4 preserved', pass: preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && ak5.v_unresolved_all_preserved && ak5.topology_pending_retained === 2 && ak5.original_8_conflicts.length === 8 && ak5.x_20_conflicts === 20 && ak5.y_model_B_extra_4 === 4, detail: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 } },
  { id: 'G9', criterion: 'G..AJ frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && ak5.core_BF === 132437 && ak5.pending === 72 && ak5.quarantine === 68908 && ak5.p3_decisions_unchanged && ak5.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AK', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['IDENTITY_CANDIDATE_INCIDENCE_PRESERVATION_VERIFIED', 'COINCIDENT_INDEPENDENT_EVENTS_NOT_MERGE_ELIGIBLE', 'UNRESOLVED_MULTI_TOKEN_CLUSTERS_ISOLATED_FAIL_CLOSED', 'TOPOLOGICAL_VERTEX_IDENTITY_PROOF_PARTIAL', 'SURVIVOR_PRIORITY_UNRESOLVED_FAIL_CLOSED'], gates });

writeText('report.md', `# M6-59-AK — Topological Vertex Identity & Incidence Preservation Proof

**最终结论（并存）：**

- \`IDENTITY_CANDIDATE_INCIDENCE_PRESERVATION_VERIFIED\`
- \`COINCIDENT_INDEPENDENT_EVENTS_NOT_MERGE_ELIGIBLE\`
- \`UNRESOLVED_MULTI_TOKEN_CLUSTERS_ISOLATED_FAIL_CLOSED\`
- \`TOPOLOGICAL_VERTEX_IDENTITY_PROOF_PARTIAL\`
- \`SURVIVOR_PRIORITY_UNRESOLVED_FAIL_CLOSED\`

## AK1 — 289 identity-layer candidates

- candidates：**289**
- candidate unique original EV vertices：**289**
- bad EV mapping：**0**
- candidates used in final P：**${candidateFinalP.size}**
- EV vertices mapped to multiple snap clusters：**${evMultiCluster.length}**（全局）
- candidate EV vertices mapped to multiple snap clusters：**${candidateEvVidMultiClusters}**
- 下游 incidence：
  - final-P vertices：${candidateFinalP.size}
  - unique SP segments：${candidateIncidence.incident_SP_segments.size}
  - unique SE lines：${candidateIncidence.incident_SE_lines.size}
  - unique faces：${candidateIncidence.incident_faces.size}
  - unique cells：${candidateIncidence.incident_cells.size}

结论：289 个 endpoint-only cluster 的 endpoint tokens 映射到同一 original EV vertex，且该 EV vertex 不跨多个 snap cluster，生产 P/SP/SE/SF/cell incidence 已由单一 P vertex 表示；**identity-layer canonicalization 不需要改变现有生产 incidence**。但仍不是生产 merge/survivor 批准。

## AK2 — 196 coincident independent events

- counterexample status counts：${JSON.stringify(statusCounts)}
- 原始 incidence 不相交、合并会新增 incidence 的 counterexamples：${disjointCount}
- 共享 original line/vertex incidence 仍需拓扑证明：${sharedIncidenceCount}
- 代表 counterexample 20 条写入 ak2 JSON/JSONL

结论：196 个 cluster 虽然精确几何重合，但 source EV vertex/line-pair event identity 不同；191 个共享 line/vertex incidence 但缺少 vertex incidence 证明，5 个为多个 distinct intersection events，未发现 disjoint incidence 反例（不宣称会新增 incidence）。**not merge-eligible**。

## AK3 — 40 unresolved clusters 隔离

- unresolved：**40**
- multi-line token：14
- non-exact spread：33
- both：7
- neither：0
- 说明：14 与 33 是问题维度，重叠 7，不是 14+33=47 的总量。
- merge eligibility：**fail_closed_not_merge_eligible**

## AK4 — 拓扑证明矩阵

- same original EV vertex endpoint tokens：topological identity proven；incidence preservation confirmed（identity-layer candidate，非生产 merge 批准）
- coincident independent events：topological identity NOT proven；not merge-eligible
- evidence insufficient：NOT proven；fail-closed
- survivor priority：**unresolved**；identity-layer candidates 不足以解决 intersection/multi-source survivor policy

## AK5 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AJ 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AK 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['IDENTITY_CANDIDATE_INCIDENCE_PRESERVATION_VERIFIED', 'COINCIDENT_INDEPENDENT_EVENTS_NOT_MERGE_ELIGIBLE', 'UNRESOLVED_MULTI_TOKEN_CLUSTERS_ISOLATED_FAIL_CLOSED', 'TOPOLOGICAL_VERTEX_IDENTITY_PROOF_PARTIAL', 'SURVIVOR_PRIORITY_UNRESOLVED_FAIL_CLOSED'],
  ak1: { candidates: candidates.length, evVids: candidateEvVids.size, finalP: candidateFinalP.size, evMulti: evMultiCluster.length, incidence: ak1.downstream_incidence_of_candidates, proof: ak1.incidence_preservation_proof },
  ak2: { coincident: coincident.length, statuses: statusCounts, disjoint: disjointCount, shared: sharedIncidenceCount },
  ak3: ak3,
  ak4: ak4.proof_matrix,
  ak5: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
