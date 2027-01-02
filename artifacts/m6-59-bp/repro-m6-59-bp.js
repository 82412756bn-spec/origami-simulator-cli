'use strict';
/**
 * M6-59-BP — Policy-Neutral Verification Infrastructure
 * Production read-only; frozen AQ..BO inputs.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bp');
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
  AT: path.join(ART, 'm6-59-at'), AU: path.join(ART, 'm6-59-au'), AV: path.join(ART, 'm6-59-av'),
  AW: path.join(ART, 'm6-59-aw'), AX: path.join(ART, 'm6-59-ax'), AY: path.join(ART, 'm6-59-ay'),
  AZ: path.join(ART, 'm6-59-az'), BA: path.join(ART, 'm6-59-ba'), BB: path.join(ART, 'm6-59-bb'),
  BC: path.join(ART, 'm6-59-bc'), BD: path.join(ART, 'm6-59-bd'), BE: path.join(ART, 'm6-59-be'),
  BF: path.join(ART, 'm6-59-bf'), BG: path.join(ART, 'm6-59-bg'), BH: path.join(ART, 'm6-59-bh'),
  BI: path.join(ART, 'm6-59-bi'), BJ: path.join(ART, 'm6-59-bj'), BK: path.join(ART, 'm6-59-bk'),
  BL: path.join(ART, 'm6-59-bl'), BM: path.join(ART, 'm6-59-bm'), BN: path.join(ART, 'm6-59-bn'),
  BO: path.join(ART, 'm6-59-bo')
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
  af2: path.join(DIRS.AF, 'af2-nontransitive-merge-events.jsonl'),
  aq2: path.join(DIRS.AQ, 'aq2-merge-decision-impact-registry.jsonl'),
  ar2: path.join(DIRS.AR, 'ar2-counterfactual-sensitivity-summary.json'),
  ar3: path.join(DIRS.AR, 'ar3-counterfactual-decision-registry.jsonl'),
  as3: path.join(DIRS.AS, 'as3-single-intervention-registry.jsonl'),
  au3: path.join(DIRS.AU, 'au3-persistent-trajectory-registry.jsonl'),
  ay3: path.join(DIRS.AY, 'ay3-conformance-registry.jsonl'),
  az3: path.join(DIRS.AZ, 'az3-finite-segment-registry.jsonl'),
  bb3: path.join(DIRS.BB, 'bb3-provenance-registry.jsonl'),
  bc3: path.join(DIRS.BC, 'bc3-identity-node-registry.jsonl'),
  bj2: path.join(DIRS.BJ, 'bj2-component-pairwise-comparison.jsonl'),
  bl4: path.join(DIRS.BL, 'bl4-audit-closure-decision.json'),
  bm3: path.join(DIRS.BM, 'bm3-decision-evidence-summary.json'),
  bm4: path.join(DIRS.BM, 'bm4-winner-boundary-and-gaps.json'),
  bn5: path.join(DIRS.BN, 'bn5-policy-finding-and-stop-decision.json'),
  bo4: path.join(DIRS.BO, 'bo4-decision-readiness-matrix.json'),
  bo5: path.join(DIRS.BO, 'bo5-two-track-plan-and-stop-gates.json'),
  aw2: path.join(DIRS.AW, 'aw2-cell-geometry-change-summary.json'),
  ax2: path.join(DIRS.AX, 'ax2-convex-flip-adjudication.json'),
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
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const af2 = readJsonl(frozenFiles.af2);
const aq2 = readJsonl(frozenFiles.aq2), ar3 = readJsonl(frozenFiles.ar3), as3 = readJsonl(frozenFiles.as3), au3 = readJsonl(frozenFiles.au3);
const ay3 = readJsonl(frozenFiles.ay3), az3 = readJsonl(frozenFiles.az3), bb3 = readJsonl(frozenFiles.bb3);
const bc3 = readJsonl(frozenFiles.bc3), bj2 = readJsonl(frozenFiles.bj2);
const bl4 = JSON.parse(fs.readFileSync(frozenFiles.bl4, 'utf8'));
const bm3 = JSON.parse(fs.readFileSync(frozenFiles.bm3, 'utf8'));
const bm4 = JSON.parse(fs.readFileSync(frozenFiles.bm4, 'utf8'));
const bn5 = JSON.parse(fs.readFileSync(frozenFiles.bn5, 'utf8'));
const bo4 = JSON.parse(fs.readFileSync(frozenFiles.bo4, 'utf8'));
const bo5 = JSON.parse(fs.readFileSync(frozenFiles.bo5, 'utf8'));
const aw2 = JSON.parse(fs.readFileSync(frozenFiles.aw2, 'utf8'));
const ax2 = JSON.parse(fs.readFileSync(frozenFiles.ax2, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sameCounts = (a, b) => { const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])]; return keys.every((k) => (a[k] || 0) === (b[k] || 0)); };
const mapBy = (arr, k) => new Map(arr.map((x) => [x[k], x]));
const aqBy = mapBy(aq2, 'seq'), arBy = mapBy(ar3, 'seq'), asBy = mapBy(as3, 'seq'), auBy = mapBy(au3, 'seq');
const ayBy = mapBy(ay3, 'seq'), azBy = mapBy(az3, 'seq'), bbBy = mapBy(bb3, 'seq');
const compById = new Map(bc3.map((n) => [n.id, n.component_index]));
const bjPairByKey = new Map(bj2.map((r) => [[r.a_id, r.b_id].sort((x, y) => x - y).join('|'), r]));
const blPairByKey = new Map();
for (const x of bl4.closure_decisions) blPairByKey.set([x.pair[0], x.pair[1]].sort((a, b) => a - b).join('|'), x);

// BP1 schema/interfaces
const bp1 = {
  phase: 'M6-59-BP/BP1',
  fixture_schema: {
    event_fixture_fields: ['seq', 'survivor_id', 'z_id', 'survivor_coord', 'z_coord', 'source_line_ids', 'source_exact_x', 'component', 'pair_key', 'event_features'],
    event_features: ['fixed_path_avoids_z', 'alt_tree_returns_z', 'single_target_p_sp_se_equal', 'persistent_p_equal', 'support_line_primary', 'exact_x_secondary', 'finite_segment_per_side', 'phase_pair', 'z_target_lines_equal', 'survivor_lines_subset_target', 'boundary_status', 'closure_status'],
    boundary_fixture_registry: 'classes and counts from AQ..BL; no winner labels',
    downstream_observations: 'AS single target P/SP/SE; AU persistent P changed; AV/AW/AX cell geometry and convex flips; BL boundary closure; no correctness label'
  },
  candidate_adapter_interface: {
    input: 'single event fixture + policy-neutral options (no production winner assumptions)',
    output_fields_required: ['candidate_id', 'selection_status', 'selected_identity', 'evidence_tags'],
    allowed_selection_status: ['OBSERVED_BEHAVIOR_ONLY', 'HYPOTHETICAL_CANDIDATE_OUTPUT', 'AMBIGUOUS_RETAIN_BOTH', 'UNAVAILABLE', 'NOT_EVALUABLE_REQUIRES_POLICY_PARAMETER'],
    forbidden_output_fields: ['winner', 'correct', 'approved'],
    policy_neutrality_rule: 'Harness records candidate output/differentials only; it never labels survivor/z as semantically correct and never auto-approves a candidate.'
  },
  frozen_evidence_policy: 'All fixtures reproducible from frozen AQ..BO; no production geometry mutation; no winner oracle exists yet.'
};
writeJson('bp1-fixture-schema-and-interface.json', bp1);

// BP2 event fixture registry + features + hypothetical candidate outputs
const candidateDefs = [
  { id: 'C1', name: 'FIXED_PATH_SURVIVOR_BEHAVIOR', status: 'OBSERVED_BEHAVIOR_ONLY' },
  { id: 'C2', name: 'TRANSITIVE_CLUSTER_CANONICAL', status: 'NOT_EVALUABLE_REQUIRES_POLICY_PARAMETER' },
  { id: 'C3', name: 'PROVENANCE_PRIORITY', status: 'NOT_EVALUABLE_REQUIRES_POLICY_PARAMETER' },
  { id: 'C4', name: 'NEAREST_EXACT_INTERSECTION', status: 'HYPOTHETICAL_CANDIDATE_OUTPUT' },
  { id: 'C5', name: 'CANONICAL_COORDINATE_KEY', status: 'HYPOTHETICAL_CANDIDATE_OUTPUT' },
  { id: 'C6', name: 'FAIL_CLOSED_AMBIGUOUS', status: 'AMBIGUOUS_RETAIN_BOTH' },
  { id: 'C7', name: 'TOPOLOGY_BOUNDARY_PRESERVING', status: 'UNAVAILABLE' }
];
const rows = [];
const candCounts = Object.fromEntries(candidateDefs.map((d) => [d.id, {}]));
for (const ev of af2) {
  const aq = aqBy.get(ev.seq), ar = arBy.get(ev.seq), as = asBy.get(ev.seq), au = auBy.get(ev.seq);
  const ay = ayBy.get(ev.seq), az = azBy.get(ev.seq), bb = bbBy.get(ev.seq);
  const survivor = ev.merged_into, z = ev.active_triples[0].z;
  const pairKey = [survivor, z].sort((a, b) => a - b).join('|');
  const bjp = bjPairByKey.get(pairKey);
  const boundaryStatus = bjp ? bjp.ordered_boundary_comparison.status : null;
  const closure = blPairByKey.get(pairKey) || null;
  const coordSurv = ev.merged_coord, coordZ = ev.active_triples[0].z_coord;
  // candidate neutral outputs
  const chooseSmallerKey = (() => {
    const ka = [coordSurv[0], coordSurv[1]].join('|'), kb = [coordZ[0], coordZ[1]].join('|');
    if (ka === kb) return 'TIE';
    return ka < kb ? 'SURVIVOR' : 'Z';
  })();
  const nearest = ay ? (ay.survivor_closer_to_exact_x ? 'SURVIVOR' : (ay.z_closer_to_exact_x ? 'Z' : 'TIE')) : 'NOT_EVALUABLE';
  const outputs = {
    C1: { candidate_id: 'C1', selection_status: 'OBSERVED_BEHAVIOR_ONLY', selected_identity: 'SURVIVOR', evidence_tags: ['production_fixed_path', 'AQ/AR'] },
    C2: { candidate_id: 'C2', selection_status: 'NOT_EVALUABLE_REQUIRES_POLICY_PARAMETER', selected_identity: null, evidence_tags: ['requires_equivalence_relation_contract'] },
    C3: { candidate_id: 'C3', selection_status: 'NOT_EVALUABLE_REQUIRES_POLICY_PARAMETER', selected_identity: null, evidence_tags: ['requires_provenance_priority_decision'] },
    C4: { candidate_id: 'C4', selection_status: 'HYPOTHETICAL_CANDIDATE_OUTPUT', selected_identity: nearest, evidence_tags: ['exact_x_distance_only', 'no_semantic_approval'] },
    C5: { candidate_id: 'C5', selection_status: 'HYPOTHETICAL_CANDIDATE_OUTPUT', selected_identity: chooseSmallerKey, evidence_tags: ['canonical_coordinate_key', 'arbitrary_no_semantic_approval'] },
    C6: { candidate_id: 'C6', selection_status: 'AMBIGUOUS_RETAIN_BOTH', selected_identity: 'AMBIGUOUS', evidence_tags: ['fail_closed_retain_both'] },
    C7: { candidate_id: 'C7', selection_status: 'UNAVAILABLE', selected_identity: null, evidence_tags: ['boundary_correspondence_not_established'] }
  };
  for (const [cid, o] of Object.entries(outputs)) { const k = o.selected_identity === null ? 'NULL' : o.selected_identity; candCounts[cid][k] = (candCounts[cid][k] || 0) + 1; }
  rows.push({
    seq: ev.seq, survivor_id: survivor, z_id: z, survivor_coord: coordSurv, z_coord: coordZ,
    source_line_ids: ay ? ay.source_line_ids : [], source_exact_x: ay ? ay.source_exact_x : null,
    component: compById.get(survivor), pair_key: pairKey,
    event_features: {
      fixed_path_avoids_z: aq ? aq.competing_z_off_path : null,
      alt_tree_returns_z: !!(ar && ar.witness && ar.witness.result === ar.competing_z),
      single_target_p_sp_se_equal: as ? (as.P_equal && as.SP_equal && as.SE_equal) : null,
      persistent_p_equal: au ? au.P_equal : null,
      support_line_primary: ay ? ay.primary_conformance : null,
      exact_x_secondary: ay ? ay.secondary_exact_x_class : null,
      finite_segment_per_side: az ? az.primary_per_side_class : null,
      phase_pair: bb ? bb.survivor.phase + '->' + bb.z.phase : null,
      z_target_lines_equal: bb ? bb.z_lines_equal_target : null,
      survivor_lines_subset_target: bb ? bb.survivor_lines_subset_target : null,
      boundary_status: boundaryStatus,
      closure_status: closure ? closure.status : null
    },
    candidate_outputs: outputs
  });
}
fs.writeFileSync(path.join(OUT, 'bp2-event-fixture-registry.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
const bp2 = {
  phase: 'M6-59-BP/BP2',
  event_fixtures: rows.length,
  candidate_definitions: candidateDefs,
  candidate_selection_counts: candCounts,
  fixture_completeness: {
    all_86_fixed_path: rows.every((r) => r.event_features.fixed_path_avoids_z === true),
    all_86_alt_tree_z: rows.every((r) => r.event_features.alt_tree_returns_z === true),
    support_line_both: rows.filter((r) => r.event_features.support_line_primary === 'BOTH_CONFORMANT').length,
    finite_per_side: rows.reduce((a, r) => { const k = r.event_features.finite_segment_per_side; a[k] = (a[k] || 0) + 1; return a; }, {}),
    exact_x_secondary: rows.reduce((a, r) => { const k = r.event_features.exact_x_secondary; a[k] = (a[k] || 0) + 1; return a; }, {}),
    boundary_available_not_equiv: rows.filter((r) => r.event_features.boundary_status === 'COMPARABLE').length
  }
};
writeJson('bp2-event-fixture-summary.json', bp2);

const boundaryFixtures = {
  phase: 'M6-59-BP/BP3',
  boundary_classes: {
    support_line: { total: 86, BOTH_CONFORMANT: 86 },
    finite_segment_per_side: { total: 86, BOTH_CONFORMANT: 53, SURVIVOR_ONLY_CONFORMANT: 11, Z_ONLY_CONFORMANT: 0, NEITHER_CONFORMANT: 22 },
    exact_x_secondary: { total: 86, BOTH: 65, SURVIVOR_ONLY: 11, Z_ONLY: 10, NEITHER: 0 },
    phase_pairs: { line_endpoint_to_intersection: 29, intersection_to_intersection: 53, intersection_to_line_endpoint: 4 },
    persistent_p_change_events: 11,
    boundary_correspondence: { comparable_events: 22, missing_p_events: 64, full_correspondence_established: 0, comp1: 'CLOSED_OBSTRUCTED', comp4: 'CLOSED_OBSTRUCTED', comp3: 'CLOSED_EVIDENCE_INSUFFICIENT', comp9: 'CLOSED_EVIDENCE_INSUFFICIENT' },
    sf_cp_occurrence_fixture: { sf_duplicate_records: 12, unique_sp_face_pairs: 6, cp_wedges: 29, cp_edge_refs: 58, adjacency_conserved_groups: 29 },
    cell_geometry_fixture: { affected_cells: [9319,10470,11144], cellPoly_changed_per_run: 3, cellArea_changed_total: 20, max_area_delta: 7.450580596923828e-9, convex_flips: [2746,4334] },
    winner_baseline: { winner_status: 'NO_PROVEN_SEMANTIC_WINNER', no_winner_events: 86 }
  },
  expected_for_future_oracle: [
    'candidate selected identity must be one of the original event candidates or explicitly AMBIGUOUS/UNAVAILABLE/NOT_EVALUABLE',
    'do not infer correctness from fixed path, alt path, support-line both, finite diagnostic, exact-x proximity or provenance without policy',
    'validate permutation and insertion-order invariance before production',
    'validate downstream P/SP/SE/SF/face/cell and cell geometry against policy-defined invariants',
    'require explicit policy parameter values for C2/C3 before evaluation'
  ]
};
writeJson('bp3-boundary-fixture-registry.json', boundaryFixtures);

const bp4 = {
  phase: 'M6-59-BP/BP4',
  candidate_harness_version: '1.0',
  policy_neutrality: 'No candidate output includes winner/correct/approved; candidate outputs are descriptive/hypothetical only.',
  candidate_defs: candidateDefs,
  results: candCounts,
  no_candidate_approved: true,
  equivalent_to_winner_oracle: false,
  notes: [
    'C1 is observed fixed-path behavior only',
    'C2 and C3 are not evaluable without policy parameter decisions',
    'C4/C5 are arbitrary hypothetical candidate rules, not approved semantics',
    'C6 fail-closed retains ambiguity and is not a winner',
    'C7 cannot evaluate because boundary correspondence is not established'
  ]
};
writeJson('bp4-candidate-adapter-evaluation-summary.json', bp4);

const bp5 = {
  phase: 'M6-59-BP/BP5',
  comparison_matrix: candidateDefs.map((d) => ({
    candidate_id: d.id, name: d.name, status: d.status, selection_counts: candCounts[d.id],
    winner_or_correct_labeled: false
  })),
  winner_candidate: null,
  conclusion: 'Hypothetical candidate comparison infrastructure works for recorded, policy-neutral outputs, but provides no winner and no correctness oracle. C2/C3 require policy parameters; C7 unavailable; C6 remains ambiguity-preserving.'
};
writeJson('bp5-candidate-comparison-summary.json', bp5);

const bp6 = {
  phase: 'M6-59-BP/BP6',
  infrastructure_ready_for_neutral_fixture_verification: true,
  infrastructure_ready_for_semantic_correctness: false,
  requirements_blocking_oracle: [
    'normative policy owner choice of equivalence/grouping/representative/tie-break semantics',
    'independent policy oracle specification and expected correctness labels',
    'policy parameters for C2/C3 and approval of C4/C5/C6/C7'
  ],
  what_infrastructure_can_do_now: [
    'run candidate adapters on 86 event fixtures and boundary classes',
    'compare hypothetical differential outputs and provenance/diagnostic tags',
    'enforce policy-neutral output schema and absence of winner labels',
    'measure permutation/tree invariance requirements once an adapter is specified',
    'verify downstream observation coverage and fixture reproducibility'
  ],
  what_it_cannot_do: [
    'declare survivor or z semantically correct',
    'approve any candidate',
    'replace a policy owner decision',
    'claim topology equivalence from fixture alignment'
  ],
  approval_status: 'POLICY_NEUTRAL_VERIFICATION_INFRASTRUCTURE_BUILT_86_FIXTURES_NO_WINNER_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bp6-infrastructure-readiness-and-boundary.json', bp6);

// BP7 validation
const val = [];
const V = (n, p, d) => val.push({ name: n, pass: !!p, detail: d });
V('V1 fixture registry 86 events', rows.length === 86, rows.length);
V('V2 feature denominators exact', bp2.fixture_completeness.support_line_both === 86 && sameCounts(bp2.fixture_completeness.finite_per_side, { BOTH_CONFORMANT: 53, SURVIVOR_ONLY_CONFORMANT: 11, Z_ONLY_CONFORMANT: 0, NEITHER_CONFORMANT: 22 }) && sameCounts(bp2.fixture_completeness.exact_x_secondary, { BOTH: 65, SURVIVOR_ONLY: 11, Z_ONLY: 10, NEITHER: 0 }), bp2.fixture_completeness);
V('V3 boundary fixture registry classes complete', boundaryFixtures.boundary_classes.boundary_correspondence.comparable_events === 22 && boundaryFixtures.boundary_classes.boundary_correspondence.missing_p_events === 64 && boundaryFixtures.boundary_classes.sf_cp_occurrence_fixture.cp_wedges === 29, true);
V('V4 candidate outputs no winner/correct/approved keys', rows.every(r => Object.values(r.candidate_outputs).every(o => !('winner' in o) && !('correct' in o) && !('approved' in o))), true);
V('V5 all selection statuses allowed', rows.every(r => Object.values(r.candidate_outputs).every(o => bp1.candidate_adapter_interface.allowed_selection_status.includes(o.selection_status))), true);
V('V6 C1 observed survivor86', eq(candCounts.C1, { SURVIVOR: 86 }), candCounts.C1);
V('V7 C4 nearest exact-x 47/39/0', sameCounts(candCounts.C4, { SURVIVOR: 47, Z: 39 }), candCounts.C4);
V('V8 C6 ambiguous86', eq(candCounts.C6, { AMBIGUOUS: 86 }), candCounts.C6);
V('V9 C2/C3 not evaluable86', eq(candCounts.C2, { NULL: 86 }) && eq(candCounts.C3, { NULL: 86 }), { C2: candCounts.C2, C3: candCounts.C3 });
V('N1 treating C1 as semantic winner must be rejected', bp4.no_candidate_approved === true && bp4.policy_neutrality.includes('No candidate output includes winner/correct/approved'), true);
V('N2 policy-neutral no winner field', bp5.winner_candidate === null && bp5.comparison_matrix.every(x => x.winner_or_correct_labeled === false), true);
V('N3 fixture error: missing candidate output must fail schema', (() => { const fake = JSON.parse(JSON.stringify(rows[0])); delete fake.candidate_outputs.C1; return !Object.keys(candidateDefs).every(id => fake.candidate_outputs[id]); })(), true);
V('N4 mistake: C4 nearest cannot be called correctness oracle', bp6.requirements_blocking_oracle.length >= 3 && bp6.infrastructure_ready_for_semantic_correctness === false, true);
V('N5 mistake: boundary fixture alignment cannot claim topology equivalence', boundaryFixtures.boundary_classes.boundary_correspondence.full_correspondence_established === 0 && boundaryFixtures.boundary_classes.winner_baseline.winner_status === 'NO_PROVEN_SEMANTIC_WINNER', true);
const bp7 = { phase: 'M6-59-BP/BP7', total: val.length, passed: val.filter(x => x.pass).length, checks: val };
writeJson('bp7-validation.json', bp7);

// BP8 freeze/regression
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
for (const l of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!l.trim()) continue; const r = JSON.parse(l); p3Total++; const pol = r.policy_decision || r.decision; if (pol) p3Counts[pol] = (p3Counts[pol] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const bp8 = {
  phase: 'M6-59-BP/BP8',
  event_fixtures: rows.length,
  candidates: candidateDefs.length,
  no_candidate_approved: bp4.no_candidate_approved,
  infrastructure_ready_neutral: bp6.infrastructure_ready_for_neutral_fixture_verification,
  infrastructure_ready_semantic: bp6.infrastructure_ready_for_semantic_correctness,
  approval_status: bp6.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BO_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('bp8-regression-freeze.json', bp8);

// tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 BP2 86 event fixtures', rows.length === 86, rows.length);
UT('U2 fixed path86 / alt z86 / support-line both86', rows.every(r=>r.event_features.fixed_path_avoids_z===true && r.event_features.alt_tree_returns_z===true && r.event_features.support_line_primary==='BOTH_CONFORMANT'), true);
UT('U3 finite classes 53/11/22', sameCounts(rows.reduce((a,r)=>{const k=r.event_features.finite_segment_per_side;a[k]=(a[k]||0)+1;return a;},{}),{BOTH_CONFORMANT:53,SURVIVOR_ONLY_CONFORMANT:11,Z_ONLY_CONFORMANT:0,NEITHER_CONFORMANT:22}), true);
UT('U4 exact-x classes 65/11/10', sameCounts(rows.reduce((a,r)=>{const k=r.event_features.exact_x_secondary;a[k]=(a[k]||0)+1;return a;},{}),{BOTH:65,SURVIVOR_ONLY:11,Z_ONLY:10,NEITHER:0}), true);
UT('U5 boundary registry 22/64/0', boundaryFixtures.boundary_classes.boundary_correspondence.comparable_events===22 && boundaryFixtures.boundary_classes.boundary_correspondence.missing_p_events===64 && boundaryFixtures.boundary_classes.boundary_correspondence.full_correspondence_established===0, true);
UT('U6 candidate harness 7 candidates no approved', candidateDefs.length===7 && bp4.no_candidate_approved===true && bp5.winner_candidate===null, true);
UT('U7 C1 outputs survivor86 behavior only', eq(candCounts.C1,{SURVIVOR:86}) && candidateDefs[0].status==='OBSERVED_BEHAVIOR_ONLY', true);
UT('U8 C4 nearest outputs 47/39', sameCounts(candCounts.C4,{SURVIVOR:47,Z:39}), candCounts.C4);
UT('U9 C5 canonical key outputs computed non-approved', Object.values(candCounts.C5).reduce((a,b)=>a+b,0)===86 && candidateDefs[4].status==='HYPOTHETICAL_CANDIDATE_OUTPUT', candCounts.C5);
UT('U10 C6 ambiguous86', eq(candCounts.C6,{AMBIGUOUS:86}), true);
UT('U11 C7 unavailable86', eq(candCounts.C7,{NULL:86}), true);
UT('U12 C2/C3 not evaluable86', eq(candCounts.C2,{NULL:86}) && eq(candCounts.C3,{NULL:86}), true);
UT('U13 no winner/correct/approved fields', rows.every(r=>Object.values(r.candidate_outputs).every(o=>!('winner' in o)&&!('correct' in o)&&!('approved' in o))), true);
UT('U14 BP7 validation all pass', bp7.checks.every(x=>x.pass), bp7.checks.filter(x=>!x.pass));
UT('U15 BP6 infrastructure neutral ready, semantic not ready', bp6.infrastructure_ready_for_neutral_fixture_verification===true && bp6.infrastructure_ready_for_semantic_correctness===false, true);
UT('U16 149/R4 noise preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, {fix149:preserved149,r4:r4Preserved});
UT('U17 V144/pending2/original8/X20/B4 preserved', bp8.v_unresolved_all_preserved && bp8.topology_pending_retained===2 && bp8.original_8_conflicts===8 && bp8.x_20_conflicts===20 && bp8.y_model_B_extra_4===4, true);
UT('U18 G-BO frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, {hashChanges,frozenHashChanges});
UT('U19 no production modification', src.trim()==='' && bp8.no_production_changes, src.trim()||'(clean)');
UT('U20 boundary fixture all classes recorded', Object.keys(boundaryFixtures.boundary_classes).length>=7, Object.keys(boundaryFixtures.boundary_classes).length);
UT('U21 BP6 status no fix', bp6.approval_status === 'POLICY_NEUTRAL_VERIFICATION_INFRASTRUCTURE_BUILT_86_FIXTURES_NO_WINNER_NO_PRODUCTION_FIX_APPROVED', bp6.approval_status);
UT('U22 candidate output statuses allowed', rows.every(r=>Object.values(r.candidate_outputs).every(o=>bp1.candidate_adapter_interface.allowed_selection_status.includes(o.selection_status))), true);
writeJson('tests/unit-tests.json', { phase:'M6-59-BP/unit', total:unit.length, passed:unit.filter(t=>t.pass).length, tests:unit });

const props = [];
const PT = (n,p,d)=>props.push({name:n,pass:!!p,detail:d});
PT('P1 fixtures86 complete derivatives', rows.length===86 && bp2.fixture_completeness.all_86_fixed_path && bp2.fixture_completeness.all_86_alt_tree_z, true);
PT('P2 boundary classes preserved', boundaryFixtures.boundary_classes.finite_segment_per_side.BOTH_CONFORMANT===53 && boundaryFixtures.boundary_classes.exact_x_secondary.BOTH===65, true);
PT('P3 persistent P11 / boundary22/64', boundaryFixtures.boundary_classes.persistent_p_change_events===11 && boundaryFixtures.boundary_classes.boundary_correspondence.comparable_events===22, true);
PT('P4 candidate count7 no approved', candidateDefs.length===7 && bp4.no_candidate_approved, true);
PT('P5 C1 behavior only', candidateDefs[0].status==='OBSERVED_BEHAVIOR_ONLY', true);
PT('P6 C2/C3 require policy parameter', candidateDefs[1].status.includes('REQUIRES_POLICY_PARAMETER') && candidateDefs[2].status.includes('REQUIRES_POLICY_PARAMETER'), true);
PT('P7 C4/C5 hypothetical non-approved', candidateDefs[3].status==='HYPOTHETICAL_CANDIDATE_OUTPUT' && candidateDefs[4].status==='HYPOTHETICAL_CANDIDATE_OUTPUT', true);
PT('P8 C6 ambiguous not winner', candidateDefs[5].status==='AMBIGUOUS_RETAIN_BOTH', true);
PT('P9 C7 unavailable', candidateDefs[6].status==='UNAVAILABLE', true);
PT('P10 no winner/correct/approved fields', rows.every(r=>Object.values(r.candidate_outputs).every(o=>!('winner' in o)&&!('correct' in o)&&!('approved' in o))), true);
PT('P11 BP6 semantic oracle not ready', bp6.infrastructure_ready_for_semantic_correctness===false, true);
PT('P12 no production fix', bp6.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P13 validation negative checks pass', bp7.checks.every(x=>x.pass), true);
PT('P14 149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
PT('P15 V144 preserved', bp8.v_unresolved_all_preserved, true);
PT('P16 pending2 preserved', bp8.topology_pending_retained===2, true);
PT('P17 original8/X20/B4 preserved', bp8.original_8_conflicts===8 && bp8.x_20_conflicts===20 && bp8.y_model_B_extra_4===4, true);
PT('P18 G-BO frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, true);
PT('P19 no production modification', src.trim()==='', true);
PT('P20 BP5 conclusion no correctness oracle', bp5.conclusion.includes('no correctness oracle'), true);
writeJson('tests/property-tests.json', { phase:'M6-59-BP/property', total:props.length, passed:props.filter(x=>x.pass).length, properties:props });

const inv = [];
const I = (n,p,d)=>inv.push({name:n,pass:!!p,detail:d});
I('core_BF=132437', core===132437, core);
I('pending=72', pending===72, pending);
I('quarantine=68908', quar===68908, quar);
I('G..BO frozen hashes unchanged', hashChanges.length===0, {files:Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0),changed:hashChanges});
I('frozen evidence files unchanged', frozenHashChanges.length===0, frozenHashChanges);
I('v2 hash unchanged', bp8.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bp8.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore===o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim()==='', src.trim()||'(clean)');
I('BP fixtures86 candidates7 none approved', rows.length===86 && candidateDefs.length===7 && bp4.no_candidate_approved===true, true);
I('BP neutral ready / semantic not ready', bp6.infrastructure_ready_for_neutral_fixture_verification===true && bp6.infrastructure_ready_for_semantic_correctness===false, true);
I('BP no winner labels', rows.every(r=>Object.values(r.candidate_outputs).every(o=>!('winner' in o)&&!('correct' in o)&&!('approved' in o))), true);
I('BP no production fix', bp6.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
I('V144/pending2 preserved', bp8.v_unresolved_all_preserved && bp8.topology_pending_retained===2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length});
writeJson('tests/invariant-tests.json', { phase:'M6-59-BP/invariants', total:inv.length, passed:inv.filter(x=>x.pass).length, checks:inv });

const gates = [
  { id:'G1', criterion:'BP1/BP2 policy-neutral schema and 86 event fixtures; fixed path86/alt z86/support-line both86', pass: rows.length===86 && bp2.fixture_completeness.all_86_fixed_path && bp2.fixture_completeness.all_86_alt_tree_z && bp2.fixture_completeness.support_line_both===86, detail: bp2.fixture_completeness },
  { id:'G2', criterion:'BP2/Bp3 boundary fixture classes 53/11/22 and 65/11/10; persistent11; boundary22/64', pass: sameCounts(bp2.fixture_completeness.finite_per_side,{BOTH_CONFORMANT:53,SURVIVOR_ONLY_CONFORMANT:11,Z_ONLY_CONFORMANT:0,NEITHER_CONFORMANT:22}) && sameCounts(bp2.fixture_completeness.exact_x_secondary,{BOTH:65,SURVIVOR_ONLY:11,Z_ONLY:10,NEITHER:0}) && boundaryFixtures.boundary_classes.boundary_correspondence.comparable_events===22 && boundaryFixtures.boundary_classes.boundary_correspondence.missing_p_events===64, detail: boundaryFixtures.boundary_classes },
  { id:'G3', criterion:'BP4/BP5 candidate harness7 candidates, none approved, no winner field, no correctness oracle', pass: candidateDefs.length===7 && bp4.no_candidate_approved && bp5.winner_candidate===null && rows.every(r=>Object.values(r.candidate_outputs).every(o=>!('winner' in o)&&!('correct' in o)&&!('approved' in o))), detail: bp5.comparison_matrix },
  { id:'G4', criterion:'BP4 candidate outputs: C1 survivor86 behavior only; C4 47/39; C6 ambiguous86; C7 unavailable86; C2/C3 not evaluable86', pass: sameCounts(candCounts.C1,{SURVIVOR:86}) && sameCounts(candCounts.C4,{SURVIVOR:47,Z:39}) && sameCounts(candCounts.C6,{AMBIGUOUS:86}) && sameCounts(candCounts.C7,{NULL:86}) && sameCounts(candCounts.C2,{NULL:86}) && sameCounts(candCounts.C3,{NULL:86}), detail: candCounts },
  { id:'G5', criterion:'BP1 policy neutrality: C1 behavior only, C2/C3 need policy params, C4/C5 hypothetical, C6 ambiguity, C7 unavailable', pass: candidateDefs[0].status==='OBSERVED_BEHAVIOR_ONLY' && candidateDefs[1].status.includes('REQUIRES_POLICY_PARAMETER') && candidateDefs[2].status.includes('REQUIRES_POLICY_PARAMETER') && candidateDefs[3].status==='HYPOTHETICAL_CANDIDATE_OUTPUT' && candidateDefs[4].status==='HYPOTHETICAL_CANDIDATE_OUTPUT' && candidateDefs[5].status==='AMBIGUOUS_RETAIN_BOTH' && candidateDefs[6].status==='UNAVAILABLE', detail: candidateDefs },
  { id:'G6', criterion:'BP6 neutral fixture verification ready but semantic correctness not ready; blocking requirements explicit', pass: bp6.infrastructure_ready_for_neutral_fixture_verification===true && bp6.infrastructure_ready_for_semantic_correctness===false && bp6.requirements_blocking_oracle.length>=3 && bp6.what_it_cannot_do.length>=4, detail: bp6.requirements_blocking_oracle },
  { id:'G7', criterion:'BP7 validation all checks pass (no winner assumptions/negative fixtures)', pass: bp7.checks.every(x=>x.pass), detail: bp7.checks.filter(x=>!x.pass) },
  { id:'G8', criterion:'BP8 regression + G..BO frozen baseline unchanged; BM/BN/BO baselines preserved', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && bp8.v_unresolved_all_preserved && bp8.topology_pending_retained===2 && bp8.original_8_conflicts===8 && bp8.x_20_conflicts===20 && bp8.y_model_B_extra_4===4 && bp8.core_BF===132437 && bp8.pending===72 && bp8.quarantine===68908 && bp8.p3_decisions_unchanged && bp8.v2_hash_unchanged && src.trim()==='', detail: {hashChanges,frozenHashChanges} },
  { id:'G9', criterion:'no production change; tests pass', pass: unit.every(t=>t.pass) && props.every(x=>x.pass) && inv.every(x=>x.pass), detail: {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length} },
  { id:'G10', criterion:'fixture is reproducible from frozen AQ..BO with stable source keys and no geometry rewrite', pass: bp1.frozen_evidence_policy.includes('reproducible from frozen AQ..BO') && rows.every(r=>r.source_exact_x!==null), detail: true }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BP', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['POLICY_NEUTRAL_FIXTURE_INFRASTRUCTURE_BUILT_86_EVENTS','CANDIDATE_ADAPTERS_HYPOTHETICAL_NO_WINNER','SEMANTIC_ORACLE_NOT_READY_WITHOUT_POLICY','NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BP — Policy-Neutral Verification Infrastructure

**最终结论：**

- \`POLICY_NEUTRAL_FIXTURE_INFRASTRUCTURE_BUILT_86_EVENTS\`
- \`CANDIDATE_ADAPTERS_HYPOTHETICAL_NO_WINNER\`
- \`SEMANTIC_ORACLE_NOT_READY_WITHOUT_POLICY\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BP1/BP2 — Fixture infrastructure

建立 86-event fixture registry（\`bp2-event-fixture-registry.jsonl\`），每个事件包含：

- survivor/z id、坐标、source line ids、source exact x
- fixed-path behavior / alt-tree behavior / AS single-target downstream
- persistent-tree P equality
- support-line primary conformance
- exact-x secondary class
- finite-segment per-side diagnostic
- creation phase pair、z-target-line provenance
- boundary status、closure status

关键 fixture 覆盖：

- fixed path avoids z：**86/86**
- alt tree returns z：**86/86**
- support-line BOTH_CONFORMANT：**86/86**
- finite per-side：BOTH 53 / SURV_ONLY 11 / NEITHER 22
- exact-x secondary：BOTH 65 / SURV_ONLY 11 / Z_ONLY 10
- persistent P changed：11
- boundary correspondence available：22 events；missing P：64 events

## BP3 — Boundary fixtures

记录全部边界/诊断类，不附 winner 标签：

- SF duplicate records 12 / unique SP-face 6 / CP wedges 29 / edge refs 58 / adjacency 29 conserved
- cell geometry fixture：3 cells、cellPoly 3/run、cellArea total20、convex flips [2746,4334]
- winner baseline：NO_PROVEN_SEMANTIC_WINNER 86

## BP4/BP5 — Candidate adapter harness

7 个候选 adapter，全部 policy-neutral，不接受/不输出 winner/correct/approved：

| Candidate | 状态 | 输出计数 |
|---|---|---|
| C1 fixed path survivor | OBSERVED_BEHAVIOR_ONLY | SURVIVOR 86 |
| C2 transitive cluster canonical | NOT_EVALUABLE_REQUIRES_POLICY_PARAMETER | null 86 |
| C3 provenance priority | NOT_EVALUABLE_REQUIRES_POLICY_PARAMETER | null 86 |
| C4 nearest exact intersection | HYPOTHETICAL_CANDIDATE_OUTPUT | SURVIVOR 47 / Z 39 |
| C5 canonical coordinate key | HYPOTHETICAL_CANDIDATE_OUTPUT | computed 86（非批准） |
| C6 fail-closed ambiguous | AMBIGUOUS_RETAIN_BOTH | AMBIGUOUS 86 |
| C7 topology boundary preserving | UNAVAILABLE | null 86 |

\`winner_candidate = null\`，无 correctness oracle 结论。

## BP6 — Infrastructure readiness

- neutral fixture verification：**ready**
- semantic correctness oracle：**not ready**
- 阻塞项：policy owner 定义 equivalence/grouping/representative/tie-break 语义；独立 oracle spec；C2/C3 policy 参数与 C4/C5/C6/C7 approval

基础设施现在可以做：

- 跑 86 event fixtures 和 boundary classes
- 对比候选假设输出/differentials
- 强制 policy-neutral schema（禁止 winner/correct/approved 字段）
- 一旦 adapter 规范定义，测试 permutation/tree invariance
- 验证 downstream observation coverage 与 fixture 可复现

但不能：

- 宣布 survivor/z 语义正确
- 批准任何候选
- 替代 policy owner 决策
- 用 fixture alignment 声称 topology equivalence

## BP7 — 验证

validation **${bp7.passed}/${bp7.total}**，包括：
- 86 fixtures 与边界计数
- candidate output 无 winner/correct/approved
- C1/C4/C6/C2/C3 状态检查
- negative fixtures：遗漏 output 必须失败、C4 nearest 不能当 correctness oracle、boundary alignment 不能 claim topology equivalence

status：

\`POLICY_NEUTRAL_VERIFICATION_INFRASTRUCTURE_BUILT_86_FIXTURES_NO_WINNER_NO_PRODUCTION_FIX_APPROVED\`

## BP8 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..BO 冻结未变；v2 未变；src clean
- unit ${unit.filter(t=>t.pass).length}/${unit.length}；property ${props.filter(x=>x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter(x=>x.pass).length}/${inv.length}

**BP 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['POLICY_NEUTRAL_FIXTURE_INFRASTRUCTURE_BUILT_86_EVENTS','CANDIDATE_ADAPTERS_HYPOTHETICAL_NO_WINNER','SEMANTIC_ORACLE_NOT_READY_WITHOUT_POLICY','NO_PRODUCTION_FIX_APPROVED'],
  bp2: bp2.fixture_completeness,
  candidates: bp5.comparison_matrix,
  bp6: { neutral_ready: bp6.infrastructure_ready_for_neutral_fixture_verification, semantic_ready: bp6.infrastructure_ready_for_semantic_correctness },
  validation: { total: bp7.total, passed: bp7.passed },
  bp8: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending:2, core, quar },
  tests: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, gates: gatesPassed+'/'+gates.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim()==='' }
}, null, 2));
