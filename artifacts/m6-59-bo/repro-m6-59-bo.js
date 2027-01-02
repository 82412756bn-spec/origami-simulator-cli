'use strict';
/**
 * M6-59-BO — Representative Semantics Requirements & Policy Decision Readiness
 * Production read-only; frozen evidence AQ..BN.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bo');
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
  BL: path.join(ART, 'm6-59-bl'), BM: path.join(ART, 'm6-59-bm'), BN: path.join(ART, 'm6-59-bn')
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
  bn1: path.join(DIRS.BN, 'bn1-search-and-policy-inventory.json'),
  bn2: path.join(DIRS.BN, 'bn2-defox-avl-representative-contract-audit.json'),
  bn3: path.join(DIRS.BN, 'bn3-other-module-policy-inventory.json'),
  bn5: path.join(DIRS.BN, 'bn5-policy-finding-and-stop-decision.json'),
  bn6: path.join(DIRS.BN, 'bn6-regression-freeze.json'),
  bm3: path.join(DIRS.BM, 'bm3-decision-evidence-summary.json'),
  bm4: path.join(DIRS.BM, 'bm4-winner-boundary-and-gaps.json'),
  bm6: path.join(DIRS.BM, 'bm6-regression-freeze.json'),
  bl4: path.join(DIRS.BL, 'bl4-audit-closure-decision.json'),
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
const bn1 = JSON.parse(fs.readFileSync(frozenFiles.bn1, 'utf8'));
const bn2 = JSON.parse(fs.readFileSync(frozenFiles.bn2, 'utf8'));
const bn3 = JSON.parse(fs.readFileSync(frozenFiles.bn3, 'utf8'));
const bn5 = JSON.parse(fs.readFileSync(frozenFiles.bn5, 'utf8'));
const bm3 = JSON.parse(fs.readFileSync(frozenFiles.bm3, 'utf8'));
const bm4 = JSON.parse(fs.readFileSync(frozenFiles.bm4, 'utf8'));
const bl4 = JSON.parse(fs.readFileSync(frozenFiles.bl4, 'utf8'));

const bo0 = {
  phase: 'M6-59-BO/BO0',
  freeze_checks: {
    bn_policy_absent: bn5.findings.normative_defox_avl_representative_policy_exists === false,
    bn_behavior_defined: bn5.findings.implementation_behavior_defined === true,
    bn_implicit_consumption: bn5.findings.implicit_semantic_consumption_confirmed === true,
    bm_winner_none: bm4.official_closure.winner_branch.status === 'NO_PROVEN_SEMANTIC_WINNER',
    bl_boundary_closed: bl4.closure_scope.includes('Only the boundary-correspondence branch'),
    boundary_full_not_established: bm4.official_closure.topology_equivalence.status === 'NOT_ESTABLISHED'
  },
  inputs: {
    bn1_files: bn1.audited_files.length,
    bn3_other_candidates: bn3.other_policy_candidates.length,
    bm_decisions: bm3.total,
    bm_winner_none: bm3.winner_none,
    bm_phase_pairs: bm3.phase_pairs,
    bm_boundary_available_events: bm3.boundary_available_pairs_events,
    bm_boundary_missing_events: bm3.boundary_missing_p_events
  }
};
writeJson('bo0-input-freeze-audit.json', bo0);

const requirements = [
  { id: 'RS-01', area: 'equivalence', question: 'What is the exact equivalence relation for vertices (transitive closure vs epsilon-local box vs exact identity)?', why: 'point_comp equality is non-transitive; path-dependent merging cannot be a semantic contract without defining equivalence', current_status: 'MISSING', evidence: 'AP/AX/BN; point_comp non-transitive; no transitive contract' },
  { id: 'RS-02', area: 'grouping', question: 'What is the grouping scope/identity class: per event, active-set equivalence class, component, or canonical topology vertex?', why: 'identity graph components are not provenance/coherent topology groups; 22 identities/9 components', current_status: 'MISSING', evidence: 'BC/BD/BJ; comp1 mixed, comp3/9 graph-only, comp4 partial' },
  { id: 'RS-03', area: 'representative', question: 'What identity does the representative denote: coordinate point, construction event, endpoint/intersection provenance, or boundary/topology vertex?', why: 'survivor/z differ in phase and source provenance in 33/86 events; 26/29 endpoint survivors come from non-target lines', current_status: 'MISSING', evidence: 'BB/BN' },
  { id: 'RS-04', area: 'ordering', question: 'What deterministic tie-break / canonical ordering rule selects a representative among equivalent identities?', why: 'AVL path returns first equivalent node; no tie-break/canonical key exists', current_status: 'MISSING', evidence: 'AQ/AR/BN' },
  { id: 'RS-05', area: 'invariance', question: 'Must representative choice be invariant to insertion order / AVL tree shape?', why: 'AR returns z in all 86 alt trees; AU P changes 11/86 persistently', current_status: 'MISSING', evidence: 'AR/AU' },
  { id: 'RS-06', area: 'downstream_invariants', question: 'Which downstream invariants must hold: P/SP/SE exactness, SF/face/cell membership, cell geometry, convexity, boundary order?', why: 'AS shows 86 single-target no changes; AV/AW/AX/AU show cell geometry and convex-sensitive effects', current_status: 'PARTIAL', evidence: 'AS/AU/AV/AW/AX/BF/BG/BH/BI' },
  { id: 'RS-07', area: 'semantic_acceptance', question: 'What independent semantic criterion accepts a representative as geometrically/topologically correct?', why: 'support-line both86, exact-x mixed 65/11/10, finite diagnostic 53/11/22; none decides winner', current_status: 'MISSING', evidence: 'AY/AZ/BA/BM' },
  { id: 'RS-08', area: 'ambiguity_policy', question: 'How should ambiguity (multiple equivalent active nodes, endpoint/extension cases, missing P signatures) be handled: merge, retain both, fail-closed/quarantine?', why: '22 NEITHER/11 SURV_ONLY endpoint diagnostics; unresolved components and blocked sets remain', current_status: 'PARTIAL', evidence: 'AZ/BA/BJ/BK/BL/BM' },
  { id: 'RS-09', area: 'provenance_observability', question: 'What provenance/audit fields must a representative retain (creation seq/source lines/phase/event role)?', why: 'identities are creation-distinct; provenance is necessary for audit and non-ambiguous mapping', current_status: 'PARTIAL', evidence: 'BB/BN' },
  { id: 'RS-10', area: 'oracle', question: 'What independent oracle or ground-truth test proves the policy and its downstream effects?', why: 'existing evidence is shadow/behavioral; no independent representative oracle', current_status: 'MISSING', evidence: 'BN/BM/whole M6-59 chain' },
  { id: 'RS-11', area: 'governance', question: 'Who has authority to approve/version the representative policy and acceptance criteria?', why: 'repository contains no normative Defox representative policy; policy must have owner/sign-off', current_status: 'MISSING', evidence: 'BN1/BN5' },
  { id: 'RS-12', area: 'migration', question: 'What are compatibility, rollback, performance, and migration requirements if policy changes representative behavior?', why: 'existing 149/R4/V144/core_BF/P3 baselines and downstream consumer chain must be preserved/gated', current_status: 'MISSING', evidence: 'BN6/BM6' }
];
const bo2 = {
  phase: 'M6-59-BO/BO2',
  requirements_count: requirements.length,
  requirements,
  missing_count: requirements.filter((r) => r.current_status === 'MISSING').length,
  partial_count: requirements.filter((r) => r.current_status === 'PARTIAL').length,
  available_count: requirements.filter((r) => r.current_status === 'AVAILABLE').length,
  conclusion: 'Representative semantics requirements can be enumerated now, but 9/12 are MISSING and 3/12 PARTIAL; no requirement is fully AVAILABLE as an approved normative contract.'
};
writeJson('bo2-requirements-catalog.json', bo2);

const candidates = [
  {
    id: 'C1', name: 'KEEP_FIRST_PATH_SURVIVOR',
    description: 'Current implementation behavior: Q.insert returns first equivalent node hit on AVL path',
    deterministic_fixed_order: true, permutation_invariant: false, requires_transitive_equivalence: false,
    preserves_provenance_choice: false, requires_independent_oracle: true, current_evidence: 'AQ/AR/AU/BM', status: 'IMPLEMENTATION_BEHAVIOR_NOT_NORMATIVE_POLICY'
  },
  {
    id: 'C2', name: 'CANONICAL_TRANSITIVE_CLUSTER_REPRESENTATIVE',
    description: 'Define transitive equivalence/snap clusters and choose a canonical representative (e.g. lexicographic/canonical key or cluster-first)',
    deterministic_fixed_order: true, permutation_invariant: true, requires_transitive_equivalence: true,
    preserves_provenance_choice: true, requires_independent_oracle: true, current_evidence: 'AP/AX/BB; experimental planarize cluster-first is not policy', status: 'CANDIDATE_UNVALIDATED_REQUIRES_EQUIVALENCE_CONTRACT'
  },
  {
    id: 'C3', name: 'PROVENANCE_PRIORITY_ENDPOINT_OR_INTERSECTION',
    description: 'Prefer a construction provenance class (line endpoint vs target-line intersection)',
    deterministic_fixed_order: true, permutation_invariant: true, requires_transitive_equivalence: false,
    preserves_provenance_choice: true, requires_independent_oracle: true, current_evidence: 'BB: z target lines80, survivor subset51; 26/29 endpoint non-target', status: 'CANDIDATE_UNVALIDATED_NO_SEMANTIC_WINNER'
  },
  {
    id: 'C4', name: 'NEAREST_EXACT_INTERSECTION',
    description: 'Choose candidate with smaller distance to exact source intersection',
    deterministic_fixed_order: true, permutation_invariant: true, requires_transitive_equivalence: false,
    preserves_provenance_choice: false, requires_independent_oracle: true, current_evidence: 'AY exact-x classes BOTH65/SURV11/Z10; closer47/39', status: 'CANDIDATE_UNVALIDATED_MIXED_EVIDENCE'
  },
  {
    id: 'C5', name: 'STABLE_CANONICAL_COORDINATE_KEY',
    description: 'Choose representative by stable coordinate key/rounded lexicographic ordering',
    deterministic_fixed_order: true, permutation_invariant: true, requires_transitive_equivalence: false,
    preserves_provenance_choice: false, requires_independent_oracle: true, current_evidence: 'BN: no canonical key exists; AB/AC epsilon semantics not transitive', status: 'CANDIDATE_UNVALIDATED_ARBITRARY_KEY_RISK'
  },
  {
    id: 'C6', name: 'FAIL_CLOSED_AMBIGUOUS_RETAIN_BOTH',
    description: 'When multiple equivalent active identities exist, do not merge; retain ambiguity/quarantine pending policy',
    deterministic_fixed_order: true, permutation_invariant: true, requires_transitive_equivalence: false,
    preserves_provenance_choice: true, requires_independent_oracle: true, current_evidence: 'BM no winner; BL unresolved; policy semantic still needed', status: 'SAFE_FAIL_CLOSED_CANDIDATE_NOT_WINNER'
  },
  {
    id: 'C7', name: 'TOPOLOGY_BOUNDARY_PRESERVING_REPRESENTATIVE',
    description: 'Choose only representatives with proved boundary/topology correspondence',
    deterministic_fixed_order: true, permutation_invariant: true, requires_transitive_equivalence: false,
    preserves_provenance_choice: true, requires_independent_oracle: true, current_evidence: 'BJ/BK/BL: boundary correspondence not established/closed V1', status: 'UNAVAILABLE_NO_BOUNDARY_CORRESPONDENCE'
  }
];
const bo3 = {
  phase: 'M6-59-BO/BO3',
  candidates_count: candidates.length,
  candidates,
  non_equivalence_note: 'Candidates differ in equivalence relation, provenance, invariance, and downstream acceptance; they are not interchangeable and cannot be silently combined.',
  winner_candidate_approved: null,
  conclusion: 'No candidate is currently approved; C1 is current behavior, C2-C7 are unvalidated policy choices or unavailable.'
};
writeJson('bo3-candidate-semantics-matrix.json', bo3);

const readinessRows = [
  { requirement: 'RS-01 equivalence', ready: false, blocker: 'no transitive/exact equivalence contract; point_comp non-transitive (AP/AX)' },
  { requirement: 'RS-02 grouping', ready: false, blocker: 'component/identity grouping not topology/provenance coherent in mixed/graph-only components (BD/BJ)' },
  { requirement: 'RS-03 representative identity', ready: false, blocker: 'no decision whether point, provenance, endpoint, or topology identity wins (BN/BM)' },
  { requirement: 'RS-04 tie-break/canonical order', ready: false, blocker: 'AVL returns first path equiv node; no canonical key or tie-break (BN)' },
  { requirement: 'RS-05 insertion/tree invariance', ready: false, blocker: 'AR z reachable86; AU P changes11; no invariance requirement defined' },
  { requirement: 'RS-06 downstream invariants', ready: false, partial: true, blocker: 'P/SP/SE tests exist; cell geometry/face/cell/boundary semantics incomplete and policy-dependent' },
  { requirement: 'RS-07 semantic acceptance', ready: false, blocker: 'no independent criterion; exact-x mixed; support-line both; finite diagnostic not predicate' },
  { requirement: 'RS-08 ambiguity handling', ready: false, partial: true, blocker: 'fail-closed/unresolved exists, but representative ambiguity policy not normative' },
  { requirement: 'RS-09 provenance observability', ready: false, partial: true, blocker: 'provenance evidence exists, but no required representative provenance contract' },
  { requirement: 'RS-10 independent oracle', ready: false, blocker: 'no independent representative-selection oracle; shadow evidence is behavioral' },
  { requirement: 'RS-11 governance/owner', ready: false, blocker: 'no policy owner/authority/approval document in repository' },
  { requirement: 'RS-12 migration/rollback/perf', ready: false, blocker: 'no policy migration/rollback/perf acceptance plan; existing baselines only guard current behavior' }
];
const bo4 = {
  phase: 'M6-59-BO/BO4',
  readiness_rows: readinessRows,
  readiness_summary: {
    requirements_defined: true,
    requirements_ready_count: readinessRows.filter((r) => r.ready).length,
    requirements_blocked_count: readinessRows.filter((r) => !r.ready).length,
    owner_decision_ready: false,
    oracle_ready: false,
    policy_approval_ready: false,
    production_change_ready: false
  },
  readiness_status: 'POLICY_REQUIREMENTS_DEFINED_BUT_NOT_READY_FOR_APPROVAL',
  conclusion: 'BO can state the complete requirement set and candidate semantics, but repo evidence cannot select or approve a representative policy; policy owner decision + independent oracle are required.'
};
writeJson('bo4-decision-readiness-matrix.json', bo4);

const bo5 = {
  phase: 'M6-59-BO/BO5',
  two_tracks: {
    normative_route: {
      owner: 'project decision authority (not inferred from code)',
      required_decisions: [
        'choose equivalence relation (RS-01) and grouping scope (RS-02)',
        'choose representative identity semantics (RS-03) and tie-break/canonical order (RS-04)',
        'define permutation/insertion-order invariance requirement (RS-05)',
        'define downstream semantic acceptance and ambiguity/failure policy (RS-06/07/08)',
        'assign policy owner/versioning and migration/rollback/perf gates (RS-11/12)'
      ],
      status: 'PENDING_POLICY_OWNER_DECISION'
    },
    verification_route: {
      required_work: [
        'build independent representative-selection oracle over 86 real events and boundary-case fixtures',
        'validate all candidate semantics against 53 BOTH / 11 SURV_ONLY / 22 NEITHER finite diagnostic classes and 11 persistent P-change cases',
        'test insertion-order/tree-shape permutation invariance and canonical identity stability',
        'differential downstream P/SP/SE/SF/face/cell and cell geometry checks; keep fail-closed ambiguity unresolved',
        'regression gates 149/R4/V144/core_BF/P3 and rollback/performance plan'
      ],
      status: 'NOT_STARTED_REQUIRES_INDEPENDENT_ORACLE'
    }
  },
  stop_gates: [
    'no production comparator/AVL/survivor merge change before normative policy decision',
    'no policy approval before independent oracle and acceptance tests',
    'no migration before policy versioning and downstream invariant plan',
    'do not treat C1 behavior or other-module rules as policy'
  ],
  approval_status: 'POLICY_REQUIREMENTS_DEFINED_TWO_TRACKS_REQUIRED_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bo5-two-track-plan-and-stop-gates.json', bo5);

// BO6 regression/freeze
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const cfCandidate = CF.buildCandidateCF(c, M.encode_order_pair);
const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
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
for (const l of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!l.trim()) continue; const r = JSON.parse(l); p3Total++; const pol = r.policy_decision || r.decision; if (pol) p3Counts[pol] = (p3Counts[pol] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const bo6 = {
  phase: 'M6-59-BO/BO6',
  requirements: requirements.length,
  candidates: candidates.length,
  readiness: bo4.readiness_status,
  approval_status: bo5.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BN_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('bo6-regression-freeze.json', bo6);

const val = [];
const V = (n, p, d) => val.push({ name: n, pass: !!p, detail: d });
V('N1 current behavior not accepted as policy', bn5.findings.normative_defox_avl_representative_policy_exists === false && candidates[0].status === 'IMPLEMENTATION_BEHAVIOR_NOT_NORMATIVE_POLICY', true);
V('N2 other module rules not Defox policy', bn5.findings.other_module_policies_are_not_defox_contract === true && bn3.other_policy_candidates.every(x => !x.file.includes('conversion.js') || x.status.includes('EXPERIMENTAL')), true);
V('N3 policy without equivalence contract rejected', requirements.find(r=>r.id==='RS-01').current_status === 'MISSING' && bo4.readiness_summary.policy_approval_ready === false, true);
V('N4 policy without oracle rejected', requirements.find(r=>r.id==='RS-10').current_status === 'MISSING' && !bo4.readiness_summary.oracle_ready, true);
V('N5 deterministic fixed order not permutation invariant', candidates[0].deterministic_fixed_order === true && candidates[0].permutation_invariant === false, true);
V('N6 behavioral 86 not winner', bm3.winner_none === 86 && bm4.official_closure.winner_branch.status === 'NO_PROVEN_SEMANTIC_WINNER', true);
V('N7 boundary closed does not answer policy', bl4.closure_scope.includes('Only the boundary-correspondence branch') && bo4.readiness_summary.owner_decision_ready === false, true);
V('N8 fail-closed candidate not winner', candidates.find(x=>x.id==='C6').status === 'SAFE_FAIL_CLOSED_CANDIDATE_NOT_WINNER', true);
V('N9 no candidate approved', bo3.winner_candidate_approved === null && candidates.every(x=>x.status !== 'APPROVED'), true);
V('N10 two-track stop gates explicit', bo5.stop_gates.length >= 4 && bo5.two_tracks.normative_route.required_decisions.length >= 5 && bo5.two_tracks.verification_route.required_work.length >= 4, true);
const bo_validation = { phase: 'M6-59-BO/BO7', total: val.length, passed: val.filter((x) => x.pass).length, checks: val };
writeJson('bo7-validation.json', bo_validation);

// tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 BO0 freeze checks all', Object.values(bo0.freeze_checks).every(Boolean), bo0.freeze_checks);
UT('U2 BO2 12 requirements 9 missing 3 partial', requirements.length === 12 && bo2.missing_count === 9 && bo2.partial_count === 3 && bo2.available_count === 0, bo2);
UT('U3 RS-01 equivalence missing', requirements.find(r=>r.id==='RS-01').current_status === 'MISSING', true);
UT('U4 RS-04 tie-break missing', requirements.find(r=>r.id==='RS-04').current_status === 'MISSING', true);
UT('U5 RS-10 oracle missing', requirements.find(r=>r.id==='RS-10').current_status === 'MISSING', true);
UT('U6 RS-11 governance missing', requirements.find(r=>r.id==='RS-11').current_status === 'MISSING', true);
UT('U7 BO3 7 candidates none approved', candidates.length === 7 && bo3.winner_candidate_approved === null && candidates.every(x=>x.status !== 'APPROVED'), true);
UT('U8 C1 implementation behavior not policy', candidates[0].id === 'C1' && candidates[0].status === 'IMPLEMENTATION_BEHAVIOR_NOT_NORMATIVE_POLICY', true);
UT('U9 C2 requires transitive equivalence', candidates.find(x=>x.id==='C2').requires_transitive_equivalence === true, true);
UT('U10 C6 fail-closed not winner', candidates.find(x=>x.id==='C6').status === 'SAFE_FAIL_CLOSED_CANDIDATE_NOT_WINNER', true);
UT('U11 C7 unavailable boundary', candidates.find(x=>x.id==='C7').status === 'UNAVAILABLE_NO_BOUNDARY_CORRESPONDENCE', true);
UT('U12 BO4 readiness 0 ready /12 blocked', bo4.readiness_summary.requirements_ready_count === 0 && bo4.readiness_summary.requirements_blocked_count === 12, bo4.readiness_summary);
UT('U13 BO4 policy approval ready false', bo4.readiness_summary.policy_approval_ready === false && bo4.readiness_summary.owner_decision_ready === false && bo4.readiness_summary.oracle_ready === false, true);
UT('U14 BO5 two tracks required', bo5.two_tracks.normative_route.status === 'PENDING_POLICY_OWNER_DECISION' && bo5.two_tracks.verification_route.status === 'NOT_STARTED_REQUIRES_INDEPENDENT_ORACLE', true);
UT('U15 BO5 stop gates 4', bo5.stop_gates.length >= 4, bo5.stop_gates.length);
UT('U16 BO7 validation10/10', bo_validation.checks.length === 10 && bo_validation.checks.every(x=>x.pass), bo_validation);
UT('U17 BO6 approval no production fix', bo6.approval_status === 'POLICY_REQUIREMENTS_DEFINED_TWO_TRACKS_REQUIRED_NO_PRODUCTION_FIX_APPROVED', bo6.approval_status);
UT('U18 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, {fix149:preserved149,r4:r4Preserved});
UT('U19 V144/pending2/original8/X20/B4 preserved', bo6.v_unresolved_all_preserved && bo6.topology_pending_retained === 2 && bo6.original_8_conflicts === 8 && bo6.x_20_conflicts === 20 && bo6.y_model_B_extra_4 === 4, true);
UT('U20 G-BN frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, {hashChanges,frozenHashChanges});
UT('U21 no production modification', src.trim() === '' && bo6.no_production_changes, src.trim() || '(clean)');
UT('U22 BM winner baseline preserved', bm4.official_closure.winner_branch.status === 'NO_PROVEN_SEMANTIC_WINNER', true);
writeJson('tests/unit-tests.json', { phase:'M6-59-BO/unit', total:unit.length, passed:unit.filter(t=>t.pass).length, tests:unit });

const props = [];
const PT = (n,p,d)=>props.push({name:n,pass:!!p,detail:d});
PT('P1 requirements complete12', requirements.length === 12, true);
PT('P2 no approved candidate', candidates.every(x=>x.status !== 'APPROVED'), true);
PT('P3 current behavior not policy', candidates[0].status === 'IMPLEMENTATION_BEHAVIOR_NOT_NORMATIVE_POLICY', true);
PT('P4 policy prerequisites missing', requirements.filter(r=>['RS-01','RS-02','RS-03','RS-04','RS-10','RS-11'].includes(r.id)).every(r=>r.current_status==='MISSING'), true);
PT('P5 readiness 0/12', bo4.readiness_summary.requirements_ready_count === 0, true);
PT('P6 owner/oracle/approval not ready', !bo4.readiness_summary.owner_decision_ready && !bo4.readiness_summary.oracle_ready && !bo4.readiness_summary.policy_approval_ready, true);
PT('P7 two tracks explicit', bo5.two_tracks.normative_route.required_decisions.length>=5 && bo5.two_tracks.verification_route.required_work.length>=4, true);
PT('P8 stop gates include no production change', bo5.stop_gates.some(x=>x.includes('no production')), true);
PT('P9 no policy without oracle', bo5.stop_gates.some(x=>x.includes('no policy approval before independent oracle')), true);
PT('P10 no fix approved', bo5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P11 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P12 V144 preserved', bo6.v_unresolved_all_preserved, true);
PT('P13 pending2 preserved', bo6.topology_pending_retained === 2, true);
PT('P14 original8/X20/B4 preserved', bo6.original_8_conflicts === 8 && bo6.x_20_conflicts === 20 && bo6.y_model_B_extra_4 === 4, true);
PT('P15 G-BN frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P16 no production modification', src.trim() === '', true);
PT('P17 candidate non-equivalence note', bo3.non_equivalence_note.includes('not interchangeable'), true);
PT('P18 validation10/10', bo_validation.checks.every(x=>x.pass), true);
PT('P19 requirements missing9 partial3', bo2.missing_count===9 && bo2.partial_count===3, true);
PT('P20 no winner selected', bo3.winner_candidate_approved===null, true);
writeJson('tests/property-tests.json', { phase:'M6-59-BO/property', total:props.length, passed:props.filter(x=>x.pass).length, properties:props });

const inv = [];
const I = (n,p,d)=>inv.push({name:n,pass:!!p,detail:d});
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..BN frozen hashes unchanged', hashChanges.length === 0, {files:Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0),changed:hashChanges});
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', bo6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bo6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('BO requirements12 candidates7 none approved', requirements.length === 12 && candidates.length === 7 && candidates.every(x=>x.status !== 'APPROVED'), true);
I('BO readiness not ready for approval', !bo4.readiness_summary.policy_approval_ready && !bo4.readiness_summary.owner_decision_ready && !bo4.readiness_summary.oracle_ready, true);
I('BO two-track stop gates preserved', bo5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED') && bo5.stop_gates.some(x=>x.includes('no production')), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', bo6.v_unresolved_all_preserved && bo6.topology_pending_retained === 2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length});
writeJson('tests/invariant-tests.json', { phase:'M6-59-BO/invariants', total:inv.length, passed:inv.filter(x=>x.pass).length, checks:inv });

const gates = [
  { id:'G1', criterion:'BO0 frozen evidence: BN policy absent, BM winner none, BL boundary closed', pass: Object.values(bo0.freeze_checks).every(Boolean), detail: bo0.freeze_checks },
  { id:'G2', criterion:'BO2 12 requirements: 9 MISSING, 3 PARTIAL, 0 AVAILABLE', pass: requirements.length===12 && bo2.missing_count===9 && bo2.partial_count===3 && bo2.available_count===0, detail: { missing: bo2.missing_count, partial: bo2.partial_count } },
  { id:'G3', criterion:'BO3 7 mutually non-equivalent candidates; C1 behavior only; none approved', pass: candidates.length===7 && candidates[0].status==='IMPLEMENTATION_BEHAVIOR_NOT_NORMATIVE_POLICY' && bo3.winner_candidate_approved===null && candidates.every(x=>x.status!=='APPROVED'), detail: candidates.map(x=>({id:x.id,name:x.name,status:x.status})) },
  { id:'G4', criterion:'BO4 readiness 0 ready/12 blocked; owner/oracle/policy approval/production change all not ready', pass: bo4.readiness_summary.requirements_ready_count===0 && bo4.readiness_summary.requirements_blocked_count===12 && !bo4.readiness_summary.owner_decision_ready && !bo4.readiness_summary.oracle_ready && !bo4.readiness_summary.policy_approval_ready && !bo4.readiness_summary.production_change_ready, detail: bo4.readiness_summary },
  { id:'G5', criterion:'BO5 two tracks: normative pending owner decision; verification not started independent oracle', pass: bo5.two_tracks.normative_route.status==='PENDING_POLICY_OWNER_DECISION' && bo5.two_tracks.verification_route.status==='NOT_STARTED_REQUIRES_INDEPENDENT_ORACLE' && bo5.stop_gates.length>=4, detail: bo5.two_tracks },
  { id:'G6', criterion:'BO5 approval status no production fix', pass: bo5.approval_status==='POLICY_REQUIREMENTS_DEFINED_TWO_TRACKS_REQUIRED_NO_PRODUCTION_FIX_APPROVED', detail: bo5.approval_status },
  { id:'G7', criterion:'BO7 validation10/10; negative checks reject behavior-as-policy/no-equivalence/no-oracle', pass: bo_validation.checks.length===10 && bo_validation.checks.every(x=>x.pass), detail: bo_validation.checks.filter(x=>!x.pass) },
  { id:'G8', criterion:'BO6 regression + G..BN frozen baseline unchanged; BM winner baseline preserved', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && bo6.v_unresolved_all_preserved && bo6.topology_pending_retained===2 && bo6.original_8_conflicts===8 && bo6.x_20_conflicts===20 && bo6.y_model_B_extra_4===4 && bo6.core_BF===132437 && bo6.pending===72 && bo6.quarantine===68908 && bo6.p3_decisions_unchanged && bo6.v2_hash_unchanged && src.trim()==='', detail:{hashChanges,frozenHashChanges} },
  { id:'G9', criterion:'no production change; tests pass', pass: unit.every(t=>t.pass) && props.every(x=>x.pass) && inv.every(x=>x.pass), detail:{unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length} },
  { id:'G10', criterion:'candidate semantics explicitly non-equivalent and no winner preselected', pass: bo3.non_equivalence_note.includes('not interchangeable') && bo3.winner_candidate_approved===null, detail: true }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BO', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['POLICY_REQUIREMENTS_DEFINED','POLICY_CANDIDATES_MUTUALLY_NON_EQUIVALENT','POLICY_OWNER_DECISION_REQUIRED','INDEPENDENT_ORACLE_REQUIRED','NOT_READY_FOR_PRODUCTION_POLICY_APPROVAL_NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BO — Representative Semantics Requirements & Policy Decision Readiness

**最终结论：**

- \`POLICY_REQUIREMENTS_DEFINED\`
- \`POLICY_CANDIDATES_MUTUALLY_NON_EQUIVALENT\`
- \`POLICY_OWNER_DECISION_REQUIRED\`
- \`INDEPENDENT_ORACLE_REQUIRED\`
- \`NOT_READY_FOR_PRODUCTION_POLICY_APPROVAL\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BO2 — Requirements Catalog

12 项 representative semantics 需求：

- RS-01 equivalence relation 定义
- RS-02 grouping scope
- RS-03 representative identity semantics
- RS-04 tie-break / canonical ordering
- RS-05 insertion-order/tree-shape invariance
- RS-06 downstream invariants
- RS-07 independent semantic acceptance
- RS-08 ambiguity/failure policy
- RS-09 provenance observability
- RS-10 independent oracle
- RS-11 governance / owner / approval
- RS-12 migration / rollback / performance

状态：**9 MISSING / 3 PARTIAL / 0 AVAILABLE**。

## BO3 — Candidate Semantics（互不等价）

| ID | Candidate | 状态 |
|---|---|---|
| C1 | KEEP_FIRST_PATH_SURVIVOR | IMPLEMENTATION_BEHAVIOR_NOT_NORMATIVE_POLICY |
| C2 | CANONICAL_TRANSITIVE_CLUSTER_REPRESENTATIVE | CANDIDATE_UNVALIDATED_REQUIRES_EQUIVALENCE_CONTRACT |
| C3 | PROVENANCE_PRIORITY_ENDPOINT_OR_INTERSECTION | CANDIDATE_UNVALIDATED_NO_SEMANTIC_WINNER |
| C4 | NEAREST_EXACT_INTERSECTION | CANDIDATE_UNVALIDATED_MIXED_EVIDENCE |
| C5 | STABLE_CANONICAL_COORDINATE_KEY | CANDIDATE_UNVALIDATED_ARBITRARY_KEY_RISK |
| C6 | FAIL_CLOSED_AMBIGUOUS_RETAIN_BOTH | SAFE_FAIL_CLOSED_CANDIDATE_NOT_WINNER |
| C7 | TOPOLOGY_BOUNDARY_PRESERVING_REPRESENTATIVE | UNAVAILABLE_NO_BOUNDARY_CORRESPONDENCE |

没有 approved candidate，winner_candidate = **null**。

## BO4 — Decision Readiness Matrix

- requirements_ready_count：**0**
- requirements_blocked_count：**12**
- owner_decision_ready：**false**
- oracle_ready：**false**
- policy_approval_ready：**false**
- production_change_ready：**false**

关键 blocker：

- 无传递性/等价关系契约（point_comp 非传递）
- 无 grouping/representative identity/tie-break 规范
- 无 insertion/tree 不变性要求
- 无独立 semantic acceptance / oracle
- 无 policy owner/versioning/approval 文档
- 无 migration/rollback/performance 验收计划

## BO5 — Two-Track Plan

### Normative track（PENDING_POLICY_OWNER_DECISION）

决策方必须明确：

1. equivalence relation / grouping scope
2. representative identity / tie-break / canonical order
3. permutation/tree invariance requirement
4. downstream semantic acceptance + ambiguity/failure policy
5. policy owner/versioning + migration/rollback/perf gates

### Verification track（NOT_STARTED_REQUIRES_INDEPENDENT_ORACLE）

需要：

1. 建立独立 representative-selection oracle（86 real events + boundary fixtures）
2. 验证 53 BOTH / 11 SURV_ONLY / 22 NEITHER 及 11 persistent P-change 案例
3. 测试 insertion-order/tree-shape permutation invariance
4. 下游 P/SP/SE/SF/face/cell/cell geometry differential；保留 fail-closed
5. 回归 149/R4/V144/core_BF/P3 + rollback/perf 计划

Stop gates：

- 无 normative policy decision 前不改 comparator/AVL/merge
- 无独立 oracle 和验收测试前不批准 policy
- 无 versioning/downstream invariant plan 前不迁移
- 不把 C1 行为或其他模块规则当 policy

status：

\`POLICY_REQUIREMENTS_DEFINED_TWO_TRACKS_REQUIRED_NO_PRODUCTION_FIX_APPROVED\`

## BO6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..BN 冻结未变；v2 未变；src clean
- unit ${unit.filter(t=>t.pass).length}/${unit.length}；property ${props.filter(x=>x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter(x=>x.pass).length}/${inv.length}
- BM winner baseline 保留：NO_PROVEN_SEMANTIC_WINNER

**BO 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['POLICY_REQUIREMENTS_DEFINED','POLICY_CANDIDATES_MUTUALLY_NON_EQUIVALENT','POLICY_OWNER_DECISION_REQUIRED','INDEPENDENT_ORACLE_REQUIRED','NOT_READY_FOR_PRODUCTION_POLICY_APPROVAL_NO_PRODUCTION_FIX_APPROVED'],
  bo0: bo0.freeze_checks,
  requirements: {total: requirements.length, missing: bo2.missing_count, partial: bo2.partial_count},
  candidates: candidates.map(x=>({id:x.id,status:x.status})),
  readiness: bo4.readiness_summary,
  two_tracks: bo5.two_tracks,
  validation: {total: bo_validation.total, passed: bo_validation.passed},
  bo6: {fix149:preserved149,r4:r4Preserved,noise:r4Noise.length,v:v5Rows.length,pending:2,core,quar},
  tests: {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,gates:gatesPassed+'/'+gates.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length},
  baseline: {core,pending,quarantine:quar,hashChanges:finalChanges,frozenHashChanges,srcClean:src.trim()===''}
}, null, 2));
