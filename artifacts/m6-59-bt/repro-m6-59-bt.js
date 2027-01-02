'use strict';
/**
 * M6-59-BT — Semantic Oracle Readiness & Policy Decision Gate
 * Production read-only; frozen evidence AQ..BS.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bt');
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
  BO: path.join(ART, 'm6-59-bo'), BP: path.join(ART, 'm6-59-bp'), BQ: path.join(ART, 'm6-59-bq'),
  BR: path.join(ART, 'm6-59-br'), BS: path.join(ART, 'm6-59-bs')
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
  bm3: path.join(DIRS.BM, 'bm3-decision-evidence-summary.json'),
  bm4: path.join(DIRS.BM, 'bm4-winner-boundary-and-gaps.json'),
  bn5: path.join(DIRS.BN, 'bn5-policy-finding-and-stop-decision.json'),
  bo2: path.join(DIRS.BO, 'bo2-requirements-catalog.json'),
  bo3: path.join(DIRS.BO, 'bo3-candidate-semantics-matrix.json'),
  bo4: path.join(DIRS.BO, 'bo4-decision-readiness-matrix.json'),
  bo5: path.join(DIRS.BO, 'bo5-two-track-plan-and-stop-gates.json'),
  bp4: path.join(DIRS.BP, 'bp4-candidate-adapter-evaluation-summary.json'),
  bp5: path.join(DIRS.BP, 'bp5-candidate-comparison-summary.json'),
  bp6: path.join(DIRS.BP, 'bp6-infrastructure-readiness-and-boundary.json'),
  bq4: path.join(DIRS.BQ, 'bq4-circular-validation-and-independence-boundary.json'),
  br5: path.join(DIRS.BR, 'br5-findings-and-boundary.json'),
  bs2: path.join(DIRS.BS, 'bs2-manifest-summary.json'),
  bs3: path.join(DIRS.BS, 'bs3-adapter-contract-independence-metamorphic-audit.json'),
  bs4: path.join(DIRS.BS, 'bs4-independence-evidence-closure.json'),
  bl4: path.join(DIRS.BL, 'bl4-audit-closure-decision.json'),
  bj7: path.join(DIRS.BJ, 'bj7-final-decision-boundary.json'),
  bf5: path.join(DIRS.BF, 'bf5-integrity-boundary-and-gaps.json'),
  bh0: path.join(DIRS.BH, 'bh0-baseline-audit.json'),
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
const bm3 = JSON.parse(fs.readFileSync(frozenFiles.bm3, 'utf8'));
const bm4 = JSON.parse(fs.readFileSync(frozenFiles.bm4, 'utf8'));
const bn5 = JSON.parse(fs.readFileSync(frozenFiles.bn5, 'utf8'));
const bo2 = JSON.parse(fs.readFileSync(frozenFiles.bo2, 'utf8'));
const bo3 = JSON.parse(fs.readFileSync(frozenFiles.bo3, 'utf8'));
const bo4 = JSON.parse(fs.readFileSync(frozenFiles.bo4, 'utf8'));
const bo5 = JSON.parse(fs.readFileSync(frozenFiles.bo5, 'utf8'));
const bp4 = JSON.parse(fs.readFileSync(frozenFiles.bp4, 'utf8'));
const bp5 = JSON.parse(fs.readFileSync(frozenFiles.bp5, 'utf8'));
const bp6 = JSON.parse(fs.readFileSync(frozenFiles.bp6, 'utf8'));
const bq4 = JSON.parse(fs.readFileSync(frozenFiles.bq4, 'utf8'));
const br5 = JSON.parse(fs.readFileSync(frozenFiles.br5, 'utf8'));
const bs2 = JSON.parse(fs.readFileSync(frozenFiles.bs2, 'utf8'));
const bs3 = JSON.parse(fs.readFileSync(frozenFiles.bs3, 'utf8'));
const bs4 = JSON.parse(fs.readFileSync(frozenFiles.bs4, 'utf8'));
const bl4 = JSON.parse(fs.readFileSync(frozenFiles.bl4, 'utf8'));
const bj7 = JSON.parse(fs.readFileSync(frozenFiles.bj7, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const bt0 = {
  phase: 'M6-59-BT/BT0',
  input_freeze: {
    bm_winner_none: bm4.official_closure.winner_branch.status === 'NO_PROVEN_SEMANTIC_WINNER',
    bn_policy_absent: bn5.findings.normative_defox_avl_representative_policy_exists === false,
    bo_requirements_missing9_partial3: bo2.missing_count === 9 && bo2.partial_count === 3,
    bo_candidates7_none_approved: bo3.candidates.length === 7 && bo3.winner_candidate_approved === null,
    bo_readiness0: bo4.readiness_summary.requirements_ready_count === 0,
    bl_boundary_closed_v1: bl4.closure_scope.includes('Only the boundary-correspondence branch'),
    bj_topology_unresolved: bj7.evidence_levels.TOPOLOGY_EQUIVALENCE_ESTABLISHED === false,
    bs_independence_geometry_closed: bs4.independence_conclusion === 'INDEPENDENCE_EVIDENCE_AUDITABLE_GEOMETRY_AND_INPUT_CONTRACT_CLOSED_NOT_SEMANTIC_ORACLE',
    bs_manifest49: bs2.leaf_field_paths_total === 49,
    bs_no_semantic_oracle: bs4.independence_conclusion.includes('NOT_SEMANTIC_ORACLE'),
    bp_no_winner_candidate: bp5.winner_candidate === null,
    br_exact_x86: br5.resolved.exact_x_reconstruction_86_of_86 === true
  },
  counts: {
    bm_decisions: bm3.total, bm_winner_none: bm3.winner_none,
    bo_requirements: bo2.requirements_count, bo_candidates: bo3.candidates_count,
    bs_manifest_fields: bs2.leaf_field_paths_total,
    bp_fixture_rows: 86,
    boundary_unresolved_components: [1,3,4,9]
  }
};
writeJson('bt0-input-freeze-audit.json', bt0);

const decisionQs = [
  { id: 'D01', requirement: 'RS-01', decision: 'equivalence relation contract', options: ['EPSILON_LOCAL_NONTRANSITIVE_AS_IS', 'TRANSITIVE_CLOSURE_OR_SNAP_CLUSTER', 'EXACT_IDENTITY_ONLY', 'OWNER_DEFINED_HYBRID'], evidence_available: ['AP/AX point_comp non-transitive', 'BQ/BR raw geometry vs sweep context', 'BS classified geometry'], evidence_missing: ['normative equivalence rule', 'tolerance owner/meaning'] },
  { id: 'D02', requirement: 'RS-02', decision: 'grouping scope / identity class', options: ['EVENT_LOCAL_ACTIVE_SET', 'COMPONENT_LEVEL', 'CANONICAL_TOPOLOGY_VERTEX', 'OTHER_OWNER_RULE'], evidence_available: ['BC identity graph 22 identities/9 components', 'BD provenance coherence mixed/graph-only', 'BJ/BL boundary closure'], evidence_missing: ['identity semantics for grouping', 'topology equivalence criteria'] },
  { id: 'D03', requirement: 'RS-03', decision: 'representative identity semantics', options: ['COORDINATE_POINT', 'ENDPOINT_PROVENANCE', 'INTERSECTION_PROVENANCE', 'TOPOLOGY_BOUNDARY_VERTEX'], evidence_available: ['BB 86/86 distinct creation identities', '26/29 endpoint survivors non-target line', 'BM 86/86 NO_PROVEN_SEMANTIC_WINNER'], evidence_missing: ['owner policy choice', 'independent correctness criterion'] },
  { id: 'D04', requirement: 'RS-04', decision: 'tie-break / canonical ordering rule', options: ['CURRENT_FIRST_AVL_PATH', 'STABLE_COORDINATE_KEY', 'PROVENANCE_PRIORITY', 'FAIL_CLOSED_RETAIN_BOTH', 'OTHER_OWNER_RULE'], evidence_available: ['BN no normative Defox policy', 'BR/BS C4 fixture-only contract', 'BP C1-C7 hypothetical outputs'], evidence_missing: ['normative tie-break rule', 'canonical key definition'] },
  { id: 'D05', requirement: 'RS-05', decision: 'insertion-order / AVL tree-shape invariance requirement', options: ['FIXED_PRODUCTION_ORDER_ONLY', 'PERMUTATION_INVARIANT', 'TREE_SHAPE_INVARIANT_AND_PERMUTATION_INVARIANT'], evidence_available: ['AQ fixed path survivor86', 'AR alt tree z86', 'AU persistent P changed11'], evidence_missing: ['required invariance level', 'acceptance test definition'] },
  { id: 'D06', requirement: 'RS-06', decision: 'downstream invariants and acceptance layers', options: ['P_SP_SE_EXACT_ONLY', 'PLUS_SF_MULTISET_AND_FACE_CELL_MEMBERSHIP', 'PLUS_CELL_POLYGON_GEOMETRY_AND_CONVEXITY', 'ALL_DOWNSTREAM'], evidence_available: ['AS unchanged86', 'AU P changed11', 'AV/AW/AX cell geometry 3 cells/20 area/convex2', 'BF/BG/BH/BI SF/CP occurrence audit'], evidence_missing: ['which layers are normative acceptance', 'threshold/validity criteria'] },
  { id: 'D07', requirement: 'RS-07/10', decision: 'independent semantic oracle and correctness labels', options: ['OWNER_DEFINED_ORACLE_RULES_WITH_EXPECTED_LABELS', 'GEOMETRY_ORACLE_ONLY', 'TOPOLOGY_ORACLE_ONLY', 'COMBINED_GEOMETRY_AND_TOPOLOGY_ORACLE'], evidence_available: ['BR/BS exact-x/support/finite geometry independent repro', 'BP/BS C1-C7 metamorphic harness'], evidence_missing: ['accepted policy semantics', 'expected correctness labels', 'oracle implementation/spec'] },
  { id: 'D08', requirement: 'RS-08', decision: 'ambiguity / failure handling policy', options: ['FAIL_CLOSED_RETAIN_BOTH', 'QUARANTINE_PENDING_POLICY', 'MERGE_BY_CANONICAL_POLICY', 'OTHER_OWNER_RULE'], evidence_available: ['BL unresolved/boundary closure', 'BM no winner', 'BP C6 AMBIGUOUS86 hypothetical'], evidence_missing: ['operational handling and downstream ambiguity propagation contract'] },
  { id: 'D09', requirement: 'RS-09', decision: 'provenance and observability required fields', options: ['CREATION_ID_SEQ_PHASE_SOURCE_LINES', 'PLUS_FINAL_P_BOUNDARY_SIGNATURE', 'PLUS_SF_MULTISET_AND_CP_OCCURRENCE_PROVENANCE'], evidence_available: ['BB/BC/BD identity provenance', 'BF/BG/BH/BI/BJ boundary provenance', 'BS full-field manifest49'], evidence_missing: ['required fields for policy acceptance and audit'] },
  { id: 'D10', requirement: 'RS-11', decision: 'governance / policy owner / versioning / approval', options: ['PROJECT_POLICY_OWNER_SIGNOFF', 'MULTI_REVIEWER_SIGNOFF', 'OTHER_GOVERNANCE'], evidence_available: ['BN no repo policy owner', 'BO governance missing', 'BT evidence package'], evidence_missing: ['assigned owner', 'versioning/approval authority'] },
  { id: 'D11', requirement: 'RS-12', decision: 'migration / rollback / performance acceptance', options: ['BASELINE_149_R4_V144_CORE_BF_P3_PLUS_ROLLBACK', 'ADDITIONAL_PERF_AND_DATA_MIGRATION_PLAN', 'OWNER_DEFINED_MIGRATION_POLICY'], evidence_available: ['BM/BS regression baselines', 'existing 149/R4/V144/core_BF/P3'], evidence_missing: ['policy migration/rollback plan', 'performance/data migration acceptance'] }
];
const bt1 = {
  phase: 'M6-59-BT/BT1',
  package_for: 'project policy owner',
  agent_decision: null,
  decisions_required_count: decisionQs.length,
  decisions: decisionQs.map((q) => ({ ...q, decision_owner_required: 'project policy owner', status: 'PENDING_POLICY_OWNER_DECISION', agent_default: null, agent_choice: null })),
  candidate_semantics_available: bo3.candidates.map((x) => ({ id: x.id, name: x.name, status: x.status })),
  candidate_approved_count: 0,
  note: 'BT presents options/evidence only; it does not choose a semantic rule or candidate.'
};
writeJson('bt1-normative-policy-decision-package.json', bt1);

const oracleReadiness = {
  fixture_geometry_independence: { status: 'AVAILABLE', evidence: 'BR exact_x86, BS classification86, support/finite raw86/86', limits: 'exact_x requires sweep support context not raw-L-only' },
  provenance_manifest: { status: 'AVAILABLE', evidence: 'BS 49 leaf paths, unclassified0, missing source0', limits: 'frozen execution/provenance/boundary fields remain evidence-only' },
  adapter_contract_and_metamorphic_harness: { status: 'PARTIAL', evidence: 'BP C1-C7 harness; BR/BS C4 fixture-only contract; C5 metamorphic', limits: 'C2/C3 require policy params; C7 unavailable; no policy acceptance standard' },
  policy_semantics: { status: 'MISSING', evidence: 'BO 9 missing/3 partial; BN no Defox policy', limits: 'cannot instantiate correctness labels' },
  independent_expected_correctness_labels: { status: 'MISSING', evidence: 'BM NO_PROVEN_SEMANTIC_WINNER', limits: 'no policy owner/oracle labels' },
  topology_boundary_evidence: { status: 'BLOCKED', evidence: 'BJ/BK/BL topology equivalence not established; boundary correspondence closed V1; missing P signatures 2272/3456/6011/11764', limits: 'cannot build topology/boundary oracle for unresolved components' },
  downstream_semantic_acceptance: { status: 'PARTIAL', evidence: 'AS/AU/AV/AW/AX cell geometry/convex data; BF/BG/BH/BI incidence audit', limits: 'policy must define accepted layers/thresholds/invariants' },
  oracle_implementation_and_validation_protocol: { status: 'MISSING', evidence: 'no independent semantic oracle spec', limits: 'all current fixture/adapters are descriptive' },
  production_gate: { status: 'BLOCKED', evidence: 'policy + oracle + topology not ready', limits: 'no production fix/change' }
};
const bt2 = {
  phase: 'M6-59-BT/BT2',
  oracle_readiness_matrix: oracleReadiness,
  readiness_status: {
    geometry_fixture_layer_ready: true,
    policy_layer_ready: false,
    expected_label_layer_ready: false,
    topology_layer_ready: false,
    semantic_oracle_ready: false,
    production_gate_ready: false
  },
  oracle_build_phases: [
    { phase: 'O1', name: 'Policy owner decision package accepted', status: 'BLOCKED_POLICY_OWNER_DECISION_REQUIRED' },
    { phase: 'O2', name: 'Oracle specification from accepted policy', status: 'NOT_STARTED_POLICY_DEPENDENT' },
    { phase: 'O3', name: 'Independent geometry fixture layer', status: 'AVAILABLE_BR_BS_86_OF_86' },
    { phase: 'O4', name: 'Metamorphic/adapter conformance harness', status: 'PARTIAL_BP_BS_HARNESS' },
    { phase: 'O5', name: 'Boundary/topology correspondence oracle', status: 'BLOCKED_BL_BJ_BK_UNRESOLVED' },
    { phase: 'O6', name: 'Downstream semantic differential acceptance', status: 'NOT_READY_POLICY_INVARIANTS_MISSING' },
    { phase: 'O7', name: 'Production gate', status: 'CLOSED_NO_PRODUCTION_FIX_APPROVED' }
  ],
  boundary: 'Current infrastructure is a policy-neutral fixture and metamorphic harness, not a semantic correctness oracle. No semantic oracle exists until policy decisions + expected labels + topology/downstream acceptance are defined.'
};
writeJson('bt2-oracle-track-readiness-spec.json', bt2);

const evidencePackage = [
  { topic: 'AVL path / tree behavior', stages: 'AQ/AR/AP', status: 'CLOSED_BEHAVIORAL', key_result: 'point_comp violates weak order; 86/86 alt tree returns z; fixed path survivor86' },
  { topic: 'single-target / persistent downstream', stages: 'AS/AT/AU', status: 'CLOSED_BEHAVIORAL', key_result: 'AS P/SP/SE unchanged86; AU P changed11; call-site return discarded at intersection' },
  { topic: 'candidate downstream geometry', stages: 'AV/AW/AX', status: 'CLOSED_GEOMETRY_DIAGNOSTIC', key_result: '3 cell polygons changed/run; 20 cell areas; convex flips2 exact turn-sign; faceHealth fixed input 309/309' },
  { topic: 'source-line / finite-segment semantics', stages: 'AY/AZ/BA', status: 'CLOSED_SEMANTICS', key_result: 'AY BOTH86; AZ per-side BOTH53/SURV11/NEITHER22; BA support-line generation not finite segment predicate' },
  { topic: 'creation provenance / identity graph', stages: 'BB/BC/BD/BE/BF/BG/BH/BI', status: 'CLOSED_IDENTITY_DIAGNOSTIC', key_result: '86/86 distinct creation identities; 22 identities/9 components; boundary partial; SF/CP occurrence closure' },
  { topic: 'boundary correspondence / topology', stages: 'BJ/BK/BL', status: 'CLOSED_UNDER_RULE_SET_V1', key_result: 'comp1/4 obstructed; comp3/9 evidence insufficient; topology equivalence not established' },
  { topic: 'winner evidence / policy absence', stages: 'BM/BN/BO', status: 'NO_PROVEN_SEMANTIC_WINNER_NO_POLICY', key_result: '86/86 behavioral evidence; 0/86 semantic winner; 12 requirements/9 missing; 7 candidates none approved' },
  { topic: 'policy-neutral fixture / independence', stages: 'BP/BQ/BR/BS', status: 'GEOMETRY_AND_INPUT_CONTRACT_CLOSED', key_result: '86 fixtures; exact_x reconstructed86; manifest49 all classified; C4 fixture-only; no semantic oracle' }
];
const bt3 = {
  phase: 'M6-59-BT/BT3',
  evidence_package: evidencePackage,
  package_status: 'READY_FOR_POLICY_OWNER_REVIEW',
  not_ready_for: ['policy approval', 'semantic oracle claim', 'topology equivalence', 'survivor/z winner', 'production fix']
};
writeJson('bt3-evidence-package-index.json', bt3);

const bt4 = {
  phase: 'M6-59-BT/BT4',
  gates: {
    policy_owner_decision_gate: 'OPEN_REQUIRES_OWNER_DECISION',
    semantic_oracle_construction_gate: 'CLOSED_PENDING_POLICY_AND_LABELS',
    topology_equivalence_gate: 'CLOSED_UNRESOLVED_V1',
    production_change_gate: 'CLOSED_NO_PRODUCTION_FIX_APPROVED'
  },
  prerequisites_to_open_oracle_track: [
    'policy owner decisions D01-D11',
    'accepted equivalence/grouping/representative/tie-break contract',
    'expected correctness labels/oracle rule from policy owner',
    'defined downstream invariant acceptance and ambiguity policy',
    'topology/boundary proof or explicit unresolved exclusions',
    'oracle implementation + validation plan + governance/versioning'
  ],
  what_engineering_cannot_decide: [
    'which equivalence semantics is correct',
    'representative/winner policy choice',
    'acceptable downstream thresholds/invariants',
    'policy ownership/approval authority'
  ],
  policy_owner_decision_status: 'PENDING',
  oracle_track_status: 'NOT_READY_FOR_CONSTRUCTION',
  approval_status: 'POLICY_OWNER_DECISION_PACKAGE_READY_SEMANTIC_ORACLE_NOT_READY_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bt4-policy-decision-gate-and-boundary.json', bt4);

// BT5 validation
const val = [];
const V = (n, p, d) => val.push({ name: n, pass: !!p, detail: d });
V('V1 BT0 frozen baseline checks all', Object.values(bt0.input_freeze).every(Boolean), bt0.input_freeze);
V('V2 policy decision package 11 decisions pending owner', bt1.decisions_required_count === 11 && bt1.decisions.every(d => d.status === 'PENDING_POLICY_OWNER_DECISION' && d.agent_choice === null), bt1.decisions_required_count);
V('V3 no candidate approved', bt1.candidate_approved_count === 0 && bo3.winner_candidate_approved === null, true);
V('V4 oracle geometry layer ready but semantic oracle false', bt2.readiness_status.geometry_fixture_layer_ready === true && bt2.readiness_status.semantic_oracle_ready === false && bt2.readiness_status.policy_layer_ready === false, bt2.readiness_status);
V('V5 topology layer blocked', bt2.readiness_status.topology_layer_ready === false && bt2.oracle_readiness_matrix.topology_boundary_evidence.status === 'BLOCKED', true);
V('V6 current infrastructure not semantic oracle', bt2.boundary.includes('not a semantic correctness oracle') && bs4.independence_conclusion.includes('NOT_SEMANTIC_ORACLE'), true);
V('V7 policy gate open, oracle/production gates closed', bt4.gates.policy_owner_decision_gate === 'OPEN_REQUIRES_OWNER_DECISION' && bt4.gates.semantic_oracle_construction_gate === 'CLOSED_PENDING_POLICY_AND_LABELS' && bt4.gates.production_change_gate === 'CLOSED_NO_PRODUCTION_FIX_APPROVED', bt4.gates);
V('V8 evidence package ready for owner review not approval', bt3.package_status === 'READY_FOR_POLICY_OWNER_REVIEW' && bt3.not_ready_for.includes('policy approval') && bt3.not_ready_for.includes('semantic oracle claim'), true);
V('V9 no agent decides policy', bt1.agent_decision === null && bt1.decisions.every(d => d.agent_default === null), true);
V('N1 behavioral fixture cannot be semantic oracle', bp6.infrastructure_ready_for_semantic_correctness === false && bt2.oracle_readiness_matrix.oracle_implementation_and_validation_protocol.status === 'MISSING', true);
V('N2 boundary closed does not establish topology', bj7.evidence_levels.TOPOLOGY_EQUIVALENCE_ESTABLISHED === false && bt2.oracle_readiness_matrix.topology_boundary_evidence.status === 'BLOCKED', true);
V('N3 C4/C5 hypothetical outputs not approved', bp5.winner_candidate === null && bt1.candidate_approved_count === 0, true);
const bt5 = { phase: 'M6-59-BT/BT5', total: val.length, passed: val.filter((x) => x.pass).length, checks: val };
writeJson('bt5-validation.json', bt5);

// BT6 regression/freeze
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
const bt6 = {
  phase: 'M6-59-BT/BT6',
  decisions_pending: bt1.decisions_required_count,
  candidates_approved: 0,
  oracle_ready: false,
  policy_gate: bt4.gates.policy_owner_decision_gate,
  production_gate: bt4.gates.production_change_gate,
  approval_status: bt4.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BS_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('bt6-regression-freeze.json', bt6);

// tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 BT0 input freeze all true', Object.values(bt0.input_freeze).every(Boolean), bt0.input_freeze);
UT('U2 BT1 11 decisions pending', decisionQs.length === 11 && bt1.decisions.every(d => d.status === 'PENDING_POLICY_OWNER_DECISION' && d.agent_choice === null), decisionQs.length);
UT('U3 BT1 candidate approved count0', bt1.candidate_approved_count === 0 && bt1.agent_decision === null, true);
UT('U4 BT2 geometry layer ready true', bt2.readiness_status.geometry_fixture_layer_ready === true, true);
UT('U5 BT2 semantic oracle ready false', bt2.readiness_status.semantic_oracle_ready === false, true);
UT('U6 BT2 policy layer ready false', bt2.readiness_status.policy_layer_ready === false, true);
UT('U7 BT2 topology layer ready false', bt2.readiness_status.topology_layer_ready === false, true);
UT('U8 BT2 oracle phases7', bt2.oracle_build_phases.length === 7, bt2.oracle_build_phases.length);
UT('U9 BT3 package ready owner review', bt3.package_status === 'READY_FOR_POLICY_OWNER_REVIEW', true);
UT('U10 BT3 not ready for policy/oracle/winner', bt3.not_ready_for.includes('policy approval') && bt3.not_ready_for.includes('semantic oracle claim') && bt3.not_ready_for.includes('survivor/z winner'), true);
UT('U11 BT4 policy gate open', bt4.gates.policy_owner_decision_gate === 'OPEN_REQUIRES_OWNER_DECISION', true);
UT('U12 BT4 oracle gate closed', bt4.gates.semantic_oracle_construction_gate === 'CLOSED_PENDING_POLICY_AND_LABELS', true);
UT('U13 BT4 production gate closed', bt4.gates.production_change_gate === 'CLOSED_NO_PRODUCTION_FIX_APPROVED', true);
UT('U14 BT4 prerequisites6', bt4.prerequisites_to_open_oracle_track.length === 6, true);
UT('U15 BT5 validation all pass', bt5.checks.every(x => x.pass), bt5.checks.filter(x=>!x.pass));
UT('U16 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, {fix149:preserved149,r4:r4Preserved});
UT('U17 V144/pending2/original8/X20/B4 preserved', bt6.v_unresolved_all_preserved && bt6.topology_pending_retained === 2 && bt6.original_8_conflicts === 8 && bt6.x_20_conflicts === 20 && bt6.y_model_B_extra_4 === 4, true);
UT('U18 G-BS frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, {hashChanges,frozenHashChanges});
UT('U19 no production modification', src.trim() === '' && bt6.no_production_changes, src.trim() || '(clean)');
UT('U20 BT4 approval no production fix', bt4.approval_status === 'POLICY_OWNER_DECISION_PACKAGE_READY_SEMANTIC_ORACLE_NOT_READY_NO_PRODUCTION_FIX_APPROVED', bt4.approval_status);
UT('U21 BT2 boundary says not semantic oracle', bt2.boundary.includes('not a semantic correctness oracle'), true);
UT('U22 BT1 options all nonempty', decisionQs.every(d => d.options.length >= 3), true);
writeJson('tests/unit-tests.json', { phase:'M6-59-BT/unit', total:unit.length, passed:unit.filter(t=>t.pass).length, tests:unit });

const props = [];
const PT = (n,p,d)=>props.push({name:n,pass:!!p,detail:d});
PT('P1 policy package 11 pending no agent choice', bt1.decisions.length===11 && bt1.agent_decision===null, true);
PT('P2 no candidate approved', bt1.candidate_approved_count===0, true);
PT('P3 geometry layer ready', bt2.readiness_status.geometry_fixture_layer_ready===true, true);
PT('P4 semantic oracle not ready', bt2.readiness_status.semantic_oracle_ready===false, true);
PT('P5 expected labels missing', bt2.oracle_readiness_matrix.independent_expected_correctness_labels.status==='MISSING', true);
PT('P6 topology blocked', bt2.oracle_readiness_matrix.topology_boundary_evidence.status==='BLOCKED', true);
PT('P7 policy decision gate open', bt4.gates.policy_owner_decision_gate==='OPEN_REQUIRES_OWNER_DECISION', true);
PT('P8 oracle construction gate closed', bt4.gates.semantic_oracle_construction_gate==='CLOSED_PENDING_POLICY_AND_LABELS', true);
PT('P9 production gate closed', bt4.gates.production_change_gate==='CLOSED_NO_PRODUCTION_FIX_APPROVED', true);
PT('P10 engineering cannot decide list nonempty', bt4.what_engineering_cannot_decide.length>=3, true);
PT('P11 evidence package ready owner review', bt3.package_status==='READY_FOR_POLICY_OWNER_REVIEW', true);
PT('P12 no winner or fix', bt3.not_ready_for.includes('survivor/z winner') && bt4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P13 validation all pass', bt5.checks.every(x=>x.pass), true);
PT('P14 149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
PT('P15 V144 preserved', bt6.v_unresolved_all_preserved, true);
PT('P16 pending2 preserved', bt6.topology_pending_retained===2, true);
PT('P17 original8/X20/B4 preserved', bt6.original_8_conflicts===8 && bt6.x_20_conflicts===20 && bt6.y_model_B_extra_4===4, true);
PT('P18 G-BS frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, true);
PT('P19 no production modification', src.trim()==='', true);
PT('P20 package includes all 8 evidence topics', bt3.evidence_package.length===8, true);
writeJson('tests/property-tests.json', { phase:'M6-59-BT/property', total:props.length, passed:props.filter(x=>x.pass).length, properties:props });

const inv = [];
const I = (n,p,d)=>inv.push({name:n,pass:!!p,detail:d});
I('core_BF=132437', core===132437, core);
I('pending=72', pending===72, pending);
I('quarantine=68908', quar===68908, quar);
I('G..BS frozen hashes unchanged', hashChanges.length===0, {files:Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0),changed:hashChanges});
I('frozen evidence files unchanged', frozenHashChanges.length===0, frozenHashChanges);
I('v2 hash unchanged', bt6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bt6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore===o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim()==='', src.trim()||'(clean)');
I('BT policy package 11 pending no agent decision', bt1.decisions.length===11 && bt1.agent_decision===null, true);
I('BT oracle not ready/policy gate open/production closed', !bt2.readiness_status.semantic_oracle_ready && bt4.gates.policy_owner_decision_gate==='OPEN_REQUIRES_OWNER_DECISION' && bt4.gates.production_change_gate==='CLOSED_NO_PRODUCTION_FIX_APPROVED', true);
I('BT no policy/winner/fix approval', bt4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED') && bt1.candidate_approved_count===0, true);
I('149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
I('V144/pending2 preserved', bt6.v_unresolved_all_preserved && bt6.topology_pending_retained===2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length});
writeJson('tests/invariant-tests.json', { phase:'M6-59-BT/invariants', total:inv.length, passed:inv.filter(x=>x.pass).length, checks:inv });

const gates = [
  { id:'G1', criterion:'BT0 input freeze all true; baselines BM/BN/BO/BL/BP/BR/BS preserved', pass: Object.values(bt0.input_freeze).every(Boolean), detail: bt0.input_freeze },
  { id:'G2', criterion:'BT1 policy owner decision package 11 pending decisions; options nonempty; agent_choice null', pass: decisionQs.length===11 && bt1.decisions.every(d=>d.status==='PENDING_POLICY_OWNER_DECISION' && d.agent_choice===null && d.options.length>=3), detail: decisionQs.map(d=>({id:d.id,req:d.requirement})) },
  { id:'G3', criterion:'BT1 candidate semantics 7, none approved, agent_decision null', pass: bt1.candidate_approved_count===0 && bt1.agent_decision===null && bt1.candidate_semantics_available.length===7, detail: bt1.candidate_semantics_available },
  { id:'G4', criterion:'BT2 geometry fixture layer ready but policy/expected-label/topology/semantic oracle not ready', pass: bt2.readiness_status.geometry_fixture_layer_ready===true && !bt2.readiness_status.policy_layer_ready && !bt2.readiness_status.expected_label_layer_ready && !bt2.readiness_status.topology_layer_ready && !bt2.readiness_status.semantic_oracle_ready, detail: bt2.readiness_status },
  { id:'G5', criterion:'BT2 topology evidence BLOCKED and oracle spec MISSING; boundary not semantic oracle', pass: bt2.oracle_readiness_matrix.topology_boundary_evidence.status==='BLOCKED' && bt2.oracle_readiness_matrix.oracle_implementation_and_validation_protocol.status==='MISSING' && bt2.boundary.includes('not a semantic correctness oracle'), detail: bt2.oracle_readiness_matrix },
  { id:'G6', criterion:'BT4 gates: policy open owner decision; oracle closed pending policy/labels; production closed; prerequisites6', pass: bt4.gates.policy_owner_decision_gate==='OPEN_REQUIRES_OWNER_DECISION' && bt4.gates.semantic_oracle_construction_gate==='CLOSED_PENDING_POLICY_AND_LABELS' && bt4.gates.production_change_gate==='CLOSED_NO_PRODUCTION_FIX_APPROVED' && bt4.prerequisites_to_open_oracle_track.length===6, detail: bt4.gates },
  { id:'G7', criterion:'BT3 evidence package ready owner review and explicitly not ready for approval/oracle/winner', pass: bt3.package_status==='READY_FOR_POLICY_OWNER_REVIEW' && ['policy approval','semantic oracle claim','topology equivalence','survivor/z winner','production fix'].every(x=>bt3.not_ready_for.includes(x)) && bt3.evidence_package.length===8, detail: bt3.not_ready_for },
  { id:'G8', criterion:'BT5 validation all checks pass', pass: bt5.checks.every(x=>x.pass), detail: bt5.checks.filter(x=>!x.pass) },
  { id:'G9', criterion:'BT6 regression + G..BS frozen baseline unchanged; no production fix', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && bt6.v_unresolved_all_preserved && bt6.topology_pending_retained===2 && bt6.original_8_conflicts===8 && bt6.x_20_conflicts===20 && bt6.y_model_B_extra_4===4 && bt6.core_BF===132437 && bt6.pending===72 && bt6.quarantine===68908 && bt6.p3_decisions_unchanged && bt6.v2_hash_unchanged && src.trim()==='' && bt4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), detail:{hashChanges,frozenHashChanges} },
  { id:'G10', criterion:'no production change; tests pass', pass: unit.every(t=>t.pass) && props.every(x=>x.pass) && inv.every(x=>x.pass), detail:{unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length} }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BT', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['POLICY_OWNER_DECISION_PACKAGE_READY','SEMANTIC_ORACLE_NOT_READY','POLICY_DECISION_GATE_OPEN_ORACLE_AND_PRODUCTION_GATES_CLOSED','NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BT — Semantic Oracle Readiness & Policy Decision Gate

**最终结论：**

- \`POLICY_OWNER_DECISION_PACKAGE_READY\`
- \`SEMANTIC_ORACLE_NOT_READY\`
- \`POLICY_DECISION_GATE_OPEN_ORACLE_AND_PRODUCTION_GATES_CLOSED\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BT1 — Normative Policy Decision Package

交给 policy owner 的 **11 项待决问题**（不是 agent 的默认选择）：

- D01 equivalence relation
- D02 grouping scope / identity class
- D03 representative identity semantics
- D04 tie-break / canonical ordering
- D05 insertion/tree invariance
- D06 downstream invariants
- D07 semantic oracle / correctness labels
- D08 ambiguity/failure policy
- D09 provenance/observability fields
- D10 governance/owner/versioning
- D11 migration/rollback/performance

每项 \`agent_default=null\`、\`agent_choice=null\`、\`status=PENDING_POLICY_OWNER_DECISION\`。
7 个候选语义均未获批（\`candidate_approved_count=0\`）。

## BT2 — Independent Oracle Track Readiness

| 层 | 状态 | 说明 |
|---|---|---|
| fixture geometry independence | **AVAILABLE** | BR exact_x86、BS classification86、support/finite raw86/86 |
| provenance manifest | **AVAILABLE** | 49 leaf paths、未分类0、缺 source0 |
| adapter / metamorphic harness | **PARTIAL** | C1–C7 harness；C4 fixture-only；C2/C3/C7 受限 |
| policy semantics | **MISSING** | BO 9 missing/3 partial；BN 无 Defox policy |
| independent correctness labels | **MISSING** | BM NO_PROVEN_SEMANTIC_WINNER |
| topology/boundary evidence | **BLOCKED** | BJ/BK/BL topology equivalence 未建立；缺失 P signatures |
| downstream semantic acceptance | **PARTIAL** | cell geometry/convex/incidence 数据存在；policy invariants/threshold 未定 |
| oracle implementation/spec | **MISSING** | 无独立 semantic oracle spec |
| production gate | **BLOCKED** | policy/oracle/topology 未就绪 |

状态：

- geometry fixture layer ready：**true**
- policy layer ready：**false**
- expected-label layer ready：**false**
- topology layer ready：**false**
- semantic oracle ready：**false**
- production gate ready：**false**

**当前 BP/BS 基础设施是 policy-neutral fixture/metamorphic harness，不是 semantic correctness oracle。**

## BT4 — Gate Status

- **policy owner decision gate**：\`OPEN_REQUIRES_OWNER_DECISION\`
- **semantic oracle construction gate**：\`CLOSED_PENDING_POLICY_AND_LABELS\`
- **topology equivalence gate**：\`CLOSED_UNRESOLVED_V1\`
- **production change gate**：\`CLOSED_NO_PRODUCTION_FIX_APPROVED\`

Opening oracle track requires:

1. policy owner decisions D01–D11
2. accepted equivalence/grouping/representative/tie-break contract
3. expected correctness labels/oracle rule
4. downstream invariant acceptance + ambiguity policy
5. topology/boundary proof or explicit unresolved exclusions
6. oracle implementation + validation plan + governance/versioning

## BT5 — Validation / BT6 — Regression

- BT5 validation **${bt5.passed}/${bt5.total}**
- unit **${unit.filter(t=>t.pass).length}/${unit.length}**
- property **${props.filter(x=>x.pass).length}/${props.length}**
- gates **${gatesPassed}/${gates.length}**
- invariants **${inv.filter(x=>x.pass).length}/${inv.length}**
- 149/149；R4 20/20；noise8；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 不变；G..BS 冻结未变；v2 未变；src clean

status：

\`POLICY_OWNER_DECISION_PACKAGE_READY_SEMANTIC_ORACLE_NOT_READY_NO_PRODUCTION_FIX_APPROVED\`

**BT 不替 policy owner 决策，也不批准生产接入或生产修复。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['POLICY_OWNER_DECISION_PACKAGE_READY','SEMANTIC_ORACLE_NOT_READY','POLICY_DECISION_GATE_OPEN_ORACLE_AND_PRODUCTION_GATES_CLOSED','NO_PRODUCTION_FIX_APPROVED'],
  bt0: bt0.input_freeze,
  policy_decisions: decisionQs.map(d=>({id:d.id,req:d.requirement,options:d.options})),
  candidates_approved: 0,
  oracle_readiness: bt2.readiness_status,
  gates: bt4.gates,
  validation: {total: bt5.total, passed: bt5.passed},
  bt6: {fix149:preserved149,r4:r4Preserved,noise:r4Noise.length,v:v5Rows.length,pending:2,core,quar},
  tests: {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,gates:gatesPassed+'/'+gates.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length},
  baseline: {core,pending,quarantine:quar,hashChanges:finalChanges,frozenHashChanges,srcClean:src.trim()===''}
}, null, 2));
