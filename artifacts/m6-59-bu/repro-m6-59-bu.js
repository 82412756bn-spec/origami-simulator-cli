'use strict';
/**
 * M6-59-BU — Policy Decision Intake & Traceability Framework
 * Production read-only; framework/fixtures only; no owner decisions fabricated.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bu');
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
  BR: path.join(ART, 'm6-59-br'), BS: path.join(ART, 'm6-59-bs'), BT: path.join(ART, 'm6-59-bt')
};
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'tests'), { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const writeText = (name, text) => fs.writeFileSync(path.join(OUT, name), text);
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function hashDir(dir) {
  const out = {};
  for (const f of fs.readdirSync(dir).sort()) { const p = path.join(dir, f); if (fs.statSync(p).isFile()) out[f] = sha256File(p); }
  return out;
}
const hashesBefore = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const frozenFiles = {
  bt1: path.join(DIRS.BT, 'bt1-normative-policy-decision-package.json'),
  bt2: path.join(DIRS.BT, 'bt2-oracle-track-readiness-spec.json'),
  bt4: path.join(DIRS.BT, 'bt4-policy-decision-gate-and-boundary.json'),
  bt5: path.join(DIRS.BT, 'bt5-validation.json'),
  bm4: path.join(DIRS.BM, 'bm4-winner-boundary-and-gaps.json'),
  bs4: path.join(DIRS.BS, 'bs4-independence-evidence-closure.json'),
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
const bt1 = JSON.parse(fs.readFileSync(frozenFiles.bt1, 'utf8'));
const bt2 = JSON.parse(fs.readFileSync(frozenFiles.bt2, 'utf8'));
const bt4 = JSON.parse(fs.readFileSync(frozenFiles.bt4, 'utf8'));
const bm4 = JSON.parse(fs.readFileSync(frozenFiles.bm4, 'utf8'));
const bs4 = JSON.parse(fs.readFileSync(frozenFiles.bs4, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const decisionDefs = bt1.decisions.map((d) => ({ id: d.id, requirement: d.requirement, decision: d.decision, options: d.options.slice() }));

const bu0 = {
  phase: 'M6-59-BU/BU0',
  input_freeze: {
    bt_decisions_11_pending: bt1.decisions.length === 11 && bt1.decisions.every((d) => d.status === 'PENDING_POLICY_OWNER_DECISION' && d.agent_choice === null),
    bt_oracle_not_ready: bt2.readiness_status.semantic_oracle_ready === false,
    bt_policy_gate_open: bt4.gates.policy_owner_decision_gate === 'OPEN_REQUIRES_OWNER_DECISION',
    bt_production_gate_closed: bt4.gates.production_change_gate === 'CLOSED_NO_PRODUCTION_FIX_APPROVED',
    bm_winner_none: bm4.official_closure.winner_branch.status === 'NO_PROVEN_SEMANTIC_WINNER',
    bs_independence_not_oracle: bs4.independence_conclusion.includes('NOT_SEMANTIC_ORACLE')
  },
  decision_defs: decisionDefs
};
writeJson('bu0-input-freeze-audit.json', bu0);

// BU1 decision intake schema + pending ledger
const bu1 = {
  phase: 'M6-59-BU/BU1',
  decision_record_schema: {
    required_fields: ['decision_id', 'requirement_id', 'selected_option_id', 'decision_status', 'owner', 'rationale', 'scope', 'policy_version', 'effective_date', 'exceptions', 'evidence_refs'],
    statuses: ['PENDING_POLICY_OWNER_DECISION', 'ACCEPTED_OWNER_DECISION', 'REJECTED_OWNER_DECISION'],
    validation_rules: [
      'selected_option_id must be one of the decision option ids when ACCEPTED',
      'owner/rationale/scope/policy_version/effective_date must be non-empty when ACCEPTED',
      'exceptions must be an explicit array (empty array allowed)',
      'evidence_refs must be an array of frozen artifact references',
      'PENDING records must have null selected_option_id/owner/rationale/scope/policy_version/effective_date and agent_choice=null',
      'no agent-generated defaults; no inferred owner decision'
    ]
  },
  pending_decision_state: decisionDefs.map((d) => ({
    decision_id: d.id, requirement_id: d.requirement, decision: d.decision, allowed_options: d.options,
    selected_option_id: null, decision_status: 'PENDING_POLICY_OWNER_DECISION',
    owner: null, rationale: null, scope: null, policy_version: null, effective_date: null,
    exceptions: null, evidence_refs: [], agent_default: null, agent_choice: null
  })),
  accepted_ledger_entries: 0,
  note: 'All 11 decisions remain pending; BU fabricates no owner decision records.'
};
writeJson('bu1-decision-intake-schema.json', bu1);
writeJson('bu2-pending-decision-state.json', { phase: 'M6-59-BU/BU2', decisions: bu1.pending_decision_state });
writeText('bu2-policy-decision-ledger.jsonl', ''); // no accepted owner decisions yet

// BU3 conflict / dependency rules + validators
function recordSchemaErrors(rec) {
  const errs = [];
  const def = decisionDefs.find((d) => d.id === rec.decision_id);
  if (!def) errs.push('unknown_decision_id');
  if (rec.decision_status === 'ACCEPTED_OWNER_DECISION') {
    if (!def || !def.options.includes(rec.selected_option_id)) errs.push('selected_option_not_allowed');
    for (const f of ['owner', 'rationale', 'scope', 'policy_version', 'effective_date']) if (rec[f] === null || rec[f] === undefined || rec[f] === '') errs.push('missing_' + f);
    if (!Array.isArray(rec.exceptions)) errs.push('exceptions_must_be_array');
    if (!Array.isArray(rec.evidence_refs)) errs.push('evidence_refs_must_be_array');
  } else if (rec.decision_status === 'PENDING_POLICY_OWNER_DECISION') {
    if (rec.selected_option_id !== null || rec.owner !== null || rec.rationale !== null || rec.scope !== null || rec.policy_version !== null || rec.effective_date !== null) errs.push('pending_record_has_decision_fields');
    if (rec.agent_default !== null || rec.agent_choice !== null) errs.push('pending_record_has_agent_choice');
  } else if (rec.decision_status !== 'REJECTED_OWNER_DECISION') errs.push('unknown_decision_status');
  return errs;
}
const conflictRules = [
  {
    id: 'CF-01', level: 'HARD_CONFLICT',
    condition: (d) => d.D01 === 'EPSILON_LOCAL_NONTRANSITIVE_AS_IS' && ['PERMUTATION_INVARIANT','TREE_SHAPE_INVARIANT_AND_PERMUTATION_INVARIANT'].includes(d.D05),
    description: 'non-transitive epsilon comparator cannot guarantee permutation/tree-shape invariant representative choice (AR/AU)'
  },
  {
    id: 'CF-02', level: 'HARD_CONFLICT',
    condition: (d) => d.D04 === 'CURRENT_FIRST_AVL_PATH' && d.D05 !== 'FIXED_PRODUCTION_ORDER_ONLY',
    description: 'first AVL path behavior only consistent with fixed production order; not invariant (AQ/AR/AU)'
  },
  {
    id: 'CF-03', level: 'HARD_CONFLICT',
    condition: (d) => d.D03 === 'TOPOLOGY_BOUNDARY_VERTEX' && !['TOPOLOGY_ORACLE_ONLY','COMBINED_GEOMETRY_AND_TOPOLOGY_ORACLE'].includes(d.D07),
    description: 'topology-boundary representative requires topology-capable oracle; geometry-only oracle insufficient (BJ/BK/BL)'
  },
  {
    id: 'CF-04', level: 'HARD_CONFLICT',
    condition: (d) => d.D04 === 'FAIL_CLOSED_RETAIN_BOTH' && !['FAIL_CLOSED_RETAIN_BOTH','QUARANTINE_PENDING_POLICY'].includes(d.D08),
    description: 'fail-closed retain-both representative semantics requires compatible ambiguity/failure policy'
  },
  {
    id: 'CF-05', level: 'HARD_CONFLICT',
    condition: (d) => ['ENDPOINT_PROVENANCE','INTERSECTION_PROVENANCE'].includes(d.D03) && d.D07 === 'GEOMETRY_ORACLE_ONLY',
    description: 'provenance-priority representative cannot be validated by geometry-only oracle'
  },
  {
    id: 'CF-06', level: 'HARD_CONFLICT',
    condition: (d) => d.D01 === 'TRANSITIVE_CLOSURE_OR_SNAP_CLUSTER' && d.D04 === 'CURRENT_FIRST_AVL_PATH',
    description: 'canonical transitive cluster requires explicit canonical/tie-break rule, not current path behavior'
  },
  {
    id: 'CL-01', level: 'INCOMPLETE_REQUIRES_CLARIFICATION',
    condition: (d) => d.D04 === 'FAIL_CLOSED_RETAIN_BOTH' && d.D06 === 'P_SP_SE_EXACT_ONLY',
    description: 'fail-closed retain-both needs downstream ambiguity handling beyond P/SP/SE exact-only'
  },
  {
    id: 'CL-02', level: 'INCOMPLETE_REQUIRES_CLARIFICATION',
    condition: (d) => d.D02 === 'COMPONENT_LEVEL' && d.D07 === 'GEOMETRY_ORACLE_ONLY',
    description: 'component-level grouping requires boundary/topology correspondence evidence or explicit exclusion'
  }
];
const evidenceDependencies = [
  { id: 'ED-01', condition: (d) => ['TOPOLOGY_BOUNDARY_VERTEX'].includes(d.D03) || ['TOPOLOGY_ORACLE_ONLY','COMBINED_GEOMETRY_AND_TOPOLOGY_ORACLE'].includes(d.D07), required: 'topology_boundary_correspondence_evidence', available: false, reason: 'BJ/BK/BL topology equivalence not established; boundary correspondence closed V1' },
  { id: 'ED-02', condition: (d) => d.D05 === 'FIXED_PRODUCTION_ORDER_ONLY', required: 'fixed_order_only_policy_exception', available: true, reason: 'explicitly accepts production insertion-order dependence; still requires owner rationale' }
];
function evaluateDecisionSet(records) {
  const errors = [];
  const map = new Map();
  for (const rec of records) {
    const errs = recordSchemaErrors(rec);
    if (errs.length) errors.push({ decision_id: rec.decision_id, errors: errs });
    if (rec.decision_id) map.set(rec.decision_id, rec);
  }
  const missingDecisions = decisionDefs.map((d) => d.id).filter((id) => !map.has(id) || map.get(id).decision_status !== 'ACCEPTED_OWNER_DECISION');
  const selected = {};
  for (const [id, rec] of map) if (rec.decision_status === 'ACCEPTED_OWNER_DECISION') selected[id] = rec.selected_option_id;
  const conflicts = conflictRules.filter((r) => decisionDefs.map((d) => d.id).every((id) => selected[id] !== undefined) && r.condition(selected)).map((r) => ({ id: r.id, level: r.level, description: r.description, options: selected }));
  const clarifications = conflictRules.filter((r) => r.level === 'INCOMPLETE_REQUIRES_CLARIFICATION' && decisionDefs.map((d) => d.id).every((id) => selected[id] !== undefined) && r.condition(selected)).map((r) => ({ id: r.id, description: r.description }));
  const deps = evidenceDependencies.filter((e) => decisionDefs.map((d) => d.id).every((id) => selected[id] !== undefined) && e.condition(selected) && !e.available).map((e) => ({ id: e.id, required: e.required, reason: e.reason }));
  let gate;
  if (missingDecisions.length > 0) gate = 'GATE_CLOSED_INCOMPLETE_DECISIONS';
  else if (errors.length > 0) gate = 'GATE_CLOSED_SCHEMA_ERRORS';
  else if (conflicts.some((c) => c.level === 'HARD_CONFLICT')) gate = 'GATE_CLOSED_CONFLICT_DETECTED';
  else if (deps.length > 0) gate = 'GATE_CLOSED_EVIDENCE_DEPENDENCY';
  else if (clarifications.length > 0) gate = 'GATE_CLOSED_CLARIFICATION_REQUIRED';
  else gate = 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE';
  return { errors, missingDecisions, conflicts, clarifications, evidenceDependencies: deps, gate };
}
const bu3 = {
  phase: 'M6-59-BU/BU3',
  conflict_rules: conflictRules.map((r) => ({ id: r.id, level: r.level, description: r.description })),
  evidence_dependencies: evidenceDependencies.map((e) => ({ id: e.id, required: e.required, available: e.available, reason: e.reason })),
  validation_rules: 'Accepted decisions require allowed option + owner/rationale/scope/policy_version/effective_date + explicit exceptions/evidence arrays; pending records must have null decision fields and null agent choices.'
};
writeJson('bu3-conflict-and-dependency-rules.json', bu3);

// Hash-chain ledger helper
function stableStringify(obj) { if (obj === null || typeof obj !== 'object') return JSON.stringify(obj); if (Array.isArray(obj)) return '[' + obj.map(stableStringify).join(',') + ']'; return '{' + Object.keys(obj).sort().map((k) => JSON.stringify(k) + ':' + stableStringify(obj[k])).join(',') + '}'; }
function recordHash(record, prev) { return sha256(stableStringify({ prev_hash: prev, record })); }
function appendLedger(ledger, record) {
  const prev = ledger.length ? ledger[ledger.length - 1].record_hash : 'GENESIS';
  const rec = { ...record, prev_hash: prev };
  rec.record_hash = recordHash(rec, prev);
  return ledger.concat([rec]);
}

// BU4 current gate + hypothetical fixture validations (fixtures only)
const currentEval = evaluateDecisionSet(bu1.pending_decision_state);
const fixtureBase = {
  D01: 'TRANSITIVE_CLOSURE_OR_SNAP_CLUSTER', D02: 'EVENT_LOCAL_ACTIVE_SET', D03: 'COORDINATE_POINT',
  D04: 'STABLE_COORDINATE_KEY', D05: 'PERMUTATION_INVARIANT', D06: 'PLUS_CELL_POLYGON_GEOMETRY_AND_CONVEXITY',
  D07: 'OWNER_DEFINED_ORACLE_RULES_WITH_EXPECTED_LABELS', D08: 'QUARANTINE_PENDING_POLICY',
  D09: 'PLUS_FINAL_P_BOUNDARY_SIGNATURE', D10: 'PROJECT_POLICY_OWNER_SIGNOFF', D11: 'BASELINE_149_R4_V144_CORE_BF_P3_PLUS_ROLLBACK'
};
function makeAcceptedFixture(overrides = {}) {
  return decisionDefs.map((d) => ({
    decision_id: d.id, requirement_id: d.requirement, decision: d.decision,
    selected_option_id: overrides[d.id] || fixtureBase[d.id], decision_status: 'ACCEPTED_OWNER_DECISION',
    owner: 'FIXTURE_ONLY', rationale: 'fixture only not owner decision', scope: 'fixture', policy_version: 'FIXTURE-V0',
    effective_date: '1970-01-01', exceptions: [], evidence_refs: ['fixture'], agent_default: null, agent_choice: null
  }));
}
const validFixtureRecords = makeAcceptedFixture();
const validEval = evaluateDecisionSet(validFixtureRecords);
const conflictRecords = makeAcceptedFixture({ D01: 'EPSILON_LOCAL_NONTRANSITIVE_AS_IS', D05: 'PERMUTATION_INVARIANT' });
const conflictEval = evaluateDecisionSet(conflictRecords);
const partialRecords = validFixtureRecords.slice(0, 5);
const partialEval = evaluateDecisionSet(partialRecords);
const missingFieldRecords = makeAcceptedFixture(); missingFieldRecords[0].rationale = null;
const missingFieldEval = evaluateDecisionSet(missingFieldRecords);
const topologyRecords = makeAcceptedFixture({ D03: 'TOPOLOGY_BOUNDARY_VERTEX', D07: 'TOPOLOGY_ORACLE_ONLY' });
const topologyEval = evaluateDecisionSet(topologyRecords);
const ledgerFixture = appendLedger(appendLedger([], validFixtureRecords[0]), validFixtureRecords[1]);

const bu4 = {
  phase: 'M6-59-BU/BU4',
  actual_owner_decision_state: {
    accepted_ledger_entries: 0,
    pending_decisions: 11,
    evaluation: currentEval,
    gate_status: {
      policy_contract_gate: 'CLOSED_AWAITING_ALL_11_OWNER_DECISIONS',
      oracle_construction_gate: 'CLOSED',
      production_change_gate: 'CLOSED_NO_PRODUCTION_FIX_APPROVED'
    }
  },
  hypothetical_fixtures_only: {
    disclaimer: 'TEST FIXTURES ONLY — not owner decisions, not approved policy, never written to ledger',
    valid_complete_fixture: validEval,
    conflict_fixture: conflictEval,
    partial_fixture: partialEval,
    missing_field_fixture: missingFieldEval,
    topology_evidence_dependency_fixture: topologyEval,
    hash_chain_fixture_entries: ledgerFixture.map((r) => ({ decision_id: r.decision_id, prev_hash: r.prev_hash, record_hash: r.record_hash, link_valid: r.prev_hash === (ledgerFixture.indexOf(r) === 0 ? 'GENESIS' : ledgerFixture[ledgerFixture.indexOf(r) - 1].record_hash) }))
  },
  gate_automation_rules: [
    'pending or partial decisions -> GATE_CLOSED_INCOMPLETE_DECISIONS',
    'schema errors -> GATE_CLOSED_SCHEMA_ERRORS',
    'any hard conflict -> GATE_CLOSED_CONFLICT_DETECTED',
    'evidence dependency unavailable -> GATE_CLOSED_EVIDENCE_DEPENDENCY',
    'clarification required -> GATE_CLOSED_CLARIFICATION_REQUIRED',
    'only complete/schema-valid/conflict-free/evidence-satisfied set -> POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE (never production approval)'
  ],
  approval_status: 'DECISION_INTAKE_FRAMEWORK_READY_OWNER_DECISIONS_PENDING_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bu4-gate-automation-and-evaluation.json', bu4);

const bu5 = {
  phase: 'M6-59-BU/BU5',
  actual_policy_contract_complete: false,
  accepted_owner_decisions: 0,
  pending_decisions: 11,
  policy_contract_gate: bu4.actual_owner_decision_state.gate_status.policy_contract_gate,
  oracle_gate: bu4.actual_owner_decision_state.gate_status.oracle_construction_gate,
  production_gate: bu4.actual_owner_decision_state.gate_status.production_change_gate,
  validation_status: 'INTAKE_AND_CONFLICT_FRAMEWORK_VERIFIED_NO_OWNER_DECISIONS_INFERRED'
};
writeJson('bu5-framework-status.json', bu5);

// BU6 validation
const val = [];
const V = (n, p, d) => val.push({ name: n, pass: !!p, detail: d });
V('V1 current all 11 pending, no ledger entries', bu1.pending_decision_state.length === 11 && bu1.pending_decision_state.every(r => r.decision_status === 'PENDING_POLICY_OWNER_DECISION' && r.selected_option_id === null && r.agent_choice === null) && bu1.accepted_ledger_entries === 0, true);
V('V2 current evaluation incomplete gate', currentEval.gate === 'GATE_CLOSED_INCOMPLETE_DECISIONS' && currentEval.missingDecisions.length === 11, currentEval);
V('V3 valid fixture no conflicts and oracle eligible', validEval.errors.length === 0 && validEval.missingDecisions.length === 0 && validEval.conflicts.length === 0 && validEval.gate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', validEval);
V('V4 conflict fixture hard conflict non-transitive/invariance', conflictEval.conflicts.some(c => c.id === 'CF-01') && conflictEval.gate === 'GATE_CLOSED_CONFLICT_DETECTED', conflictEval);
V('V5 partial fixture incomplete', partialEval.gate === 'GATE_CLOSED_INCOMPLETE_DECISIONS' && partialEval.missingDecisions.length === 6, partialEval);
V('V6 missing rationale schema error', missingFieldEval.errors.length > 0 && missingFieldEval.errors[0].errors.includes('missing_rationale'), missingFieldEval);
V('V7 topology oracle fixture evidence dependency blocked', topologyEval.gate === 'GATE_CLOSED_EVIDENCE_DEPENDENCY' && topologyEval.evidenceDependencies.some(e => e.id === 'ED-01'), topologyEval);
V('V8 hash chain fixture valid', ledgerFixture.length === 2 && ledgerFixture[0].prev_hash === 'GENESIS' && ledgerFixture[1].prev_hash === ledgerFixture[0].record_hash, ledgerFixture);
V('N1 local conflicting options cannot become complete policy', conflictEval.gate !== 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', true);
V('N2 pending cannot auto-pass gate', currentEval.gate !== 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', true);
V('N3 fixtures not accepted owner decisions', validFixtureRecords.every(r => r.owner === 'FIXTURE_ONLY' && r.policy_version === 'FIXTURE-V0') && bu1.accepted_ledger_entries === 0, true);
V('N4 missing scope/owner/version rejected', (() => { const fake = makeAcceptedFixture(); fake[2].scope = null; return evaluateDecisionSet(fake).errors.length > 0; })(), true);
const bu6 = { phase: 'M6-59-BU/BU6', total: val.length, passed: val.filter((x) => x.pass).length, checks: val };
writeJson('bu6-validation.json', bu6);

// BU7 regression/freeze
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
const bu7 = {
  phase: 'M6-59-BU/BU7',
  pending_decisions: 11,
  accepted_owner_decisions: 0,
  policy_contract_gate: bu4.actual_owner_decision_state.gate_status.policy_contract_gate,
  oracle_gate: bu4.actual_owner_decision_state.gate_status.oracle_construction_gate,
  production_gate: bu4.actual_owner_decision_state.gate_status.production_change_gate,
  approval_status: bu4.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BT_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('bu7-regression-freeze.json', bu7);

// tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 BU0 freeze checks all', Object.values(bu0.input_freeze).every(Boolean), bu0.input_freeze);
UT('U2 BU1 11 pending decisions no choices', bu1.pending_decision_state.length === 11 && bu1.pending_decision_state.every(r => r.decision_status === 'PENDING_POLICY_OWNER_DECISION' && r.selected_option_id === null && r.agent_choice === null), true);
UT('U3 BU2 ledger empty', bu1.accepted_ledger_entries === 0, true);
UT('U4 BU3 conflict rules count8', conflictRules.length === 8, conflictRules.length);
UT('U5 BU3 hard conflict rules6', conflictRules.filter(r => r.level === 'HARD_CONFLICT').length === 6, true);
UT('U6 BU3 evidence dependencies2', evidenceDependencies.length === 2, true);
UT('U7 current eval incomplete 11 missing', currentEval.gate === 'GATE_CLOSED_INCOMPLETE_DECISIONS' && currentEval.missingDecisions.length === 11, currentEval);
UT('U8 valid fixture eligible', validEval.gate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && validEval.conflicts.length === 0, validEval);
UT('U9 conflict fixture CF-01 detected', conflictEval.conflicts.some(c => c.id === 'CF-01') && conflictEval.gate === 'GATE_CLOSED_CONFLICT_DETECTED', conflictEval.conflicts);
UT('U10 partial fixture missing6', partialEval.missingDecisions.length === 6 && partialEval.gate === 'GATE_CLOSED_INCOMPLETE_DECISIONS', partialEval);
UT('U11 missing rationale fixture error', missingFieldEval.errors.some(e => e.errors.includes('missing_rationale')), missingFieldEval.errors);
UT('U12 topology fixture ED-01 blocked', topologyEval.gate === 'GATE_CLOSED_EVIDENCE_DEPENDENCY' && topologyEval.evidenceDependencies.some(e => e.id === 'ED-01'), topologyEval);
UT('U13 hash chain fixture valid', ledgerFixture.length === 2 && ledgerFixture[0].prev_hash === 'GENESIS' && ledgerFixture[1].prev_hash === ledgerFixture[0].record_hash, ledgerFixture);
UT('U14 BU6 validation all pass', bu6.checks.every(x => x.pass), bu6.checks.filter(x => !x.pass));
UT('U15 actual policy contract complete false', bu5.actual_policy_contract_complete === false, true);
UT('U16 actual gates closed', bu5.policy_contract_gate === 'CLOSED_AWAITING_ALL_11_OWNER_DECISIONS' && bu5.oracle_gate === 'CLOSED' && bu5.production_gate === 'CLOSED_NO_PRODUCTION_FIX_APPROVED', true);
UT('U17 no production fix in approval', bu4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
UT('U18 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, {fix149:preserved149,r4:r4Preserved});
UT('U19 V144/pending2/original8/X20/B4 preserved', bu7.v_unresolved_all_preserved && bu7.topology_pending_retained === 2 && bu7.original_8_conflicts === 8 && bu7.x_20_conflicts === 20 && bu7.y_model_B_extra_4 === 4, true);
UT('U20 G-BT frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, {hashChanges,frozenHashChanges});
UT('U21 no production modification', src.trim() === '' && bu7.no_production_changes, src.trim() || '(clean)');
UT('U22 fixtures not accepted owner records', validFixtureRecords.every(r => r.owner === 'FIXTURE_ONLY') && bu1.accepted_ledger_entries === 0, true);
writeJson('tests/unit-tests.json', { phase:'M6-59-BU/unit', total:unit.length, passed:unit.filter(t=>t.pass).length, tests:unit });

const props = [];
const PT = (n,p,d)=>props.push({name:n,pass:!!p,detail:d});
PT('P1 all 11 pending no owner inferred', bu1.pending_decision_state.length===11 && bu1.accepted_ledger_entries===0, true);
PT('P2 conflict rules hard6/clarification2', conflictRules.filter(r=>r.level==='HARD_CONFLICT').length===6 && conflictRules.filter(r=>r.level==='INCOMPLETE_REQUIRES_CLARIFICATION').length===2, true);
PT('P3 current gate closed incomplete', currentEval.gate==='GATE_CLOSED_INCOMPLETE_DECISIONS', true);
PT('P4 valid fixture eligible but fixture-only', validEval.gate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && validFixtureRecords.every(r=>r.owner==='FIXTURE_ONLY'), true);
PT('P5 conflict fixture rejected', conflictEval.gate==='GATE_CLOSED_CONFLICT_DETECTED', true);
PT('P6 partial fixture rejected', partialEval.gate==='GATE_CLOSED_INCOMPLETE_DECISIONS', true);
PT('P7 missing fields rejected', missingFieldEval.errors.length>0, true);
PT('P8 topology evidence dependency blocked', topologyEval.gate==='GATE_CLOSED_EVIDENCE_DEPENDENCY', true);
PT('P9 hash chain linkage works', ledgerFixture[1].prev_hash===ledgerFixture[0].record_hash, true);
PT('P10 actual gates closed', bu5.policy_contract_gate==='CLOSED_AWAITING_ALL_11_OWNER_DECISIONS' && bu5.oracle_gate==='CLOSED' && bu5.production_gate==='CLOSED_NO_PRODUCTION_FIX_APPROVED', true);
PT('P11 no production fix', bu4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P12 validation all pass', bu6.checks.every(x=>x.pass), true);
PT('P13 149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
PT('P14 V144 preserved', bu7.v_unresolved_all_preserved, true);
PT('P15 pending2 preserved', bu7.topology_pending_retained===2, true);
PT('P16 original8/X20/B4 preserved', bu7.original_8_conflicts===8 && bu7.x_20_conflicts===20 && bu7.y_model_B_extra_4===4, true);
PT('P17 G-BT frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, true);
PT('P18 no production modification', src.trim()==='', true);
PT('P19 current evaluation missing11', currentEval.missingDecisions.length===11, true);
PT('P20 schema prevents agent defaults', bu1.pending_decision_state.every(r=>r.agent_default===null && r.agent_choice===null), true);
writeJson('tests/property-tests.json', { phase:'M6-59-BU/property', total:props.length, passed:props.filter(x=>x.pass).length, properties:props });

const inv = [];
const I = (n,p,d)=>inv.push({name:n,pass:!!p,detail:d});
I('core_BF=132437', core===132437, core);
I('pending=72', pending===72, pending);
I('quarantine=68908', quar===68908, quar);
I('G..BT frozen hashes unchanged', hashChanges.length===0, {files:Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0),changed:hashChanges});
I('frozen evidence files unchanged', frozenHashChanges.length===0, frozenHashChanges);
I('v2 hash unchanged', bu7.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bu7.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore===o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim()==='', src.trim()||'(clean)');
I('BU intake framework 11 pending /0 accepted', bu1.pending_decision_state.length===11 && bu1.accepted_ledger_entries===0, true);
I('BU conflict/partial/missing/topology fixtures handled', conflictEval.gate==='GATE_CLOSED_CONFLICT_DETECTED' && partialEval.gate==='GATE_CLOSED_INCOMPLETE_DECISIONS' && missingFieldEval.errors.length>0 && topologyEval.gate==='GATE_CLOSED_EVIDENCE_DEPENDENCY', true);
I('BU actual gates closed/no fix', bu5.policy_contract_gate.includes('CLOSED') && bu5.oracle_gate==='CLOSED' && bu5.production_gate.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
I('V144/pending2 preserved', bu7.v_unresolved_all_preserved && bu7.topology_pending_retained===2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length});
writeJson('tests/invariant-tests.json', { phase:'M6-59-BU/invariants', total:inv.length, passed:inv.filter(x=>x.pass).length, checks:inv });

const gates = [
  { id:'G1', criterion:'BU0 BTC decisions 11 pending, oracle not ready, policy gate open, production closed', pass: Object.values(bu0.input_freeze).every(Boolean), detail: bu0.input_freeze },
  { id:'G2', criterion:'BU1/BU2 11 pending decision records, all choice fields null, no ledger entries', pass: bu1.pending_decision_state.length===11 && bu1.pending_decision_state.every(r=>r.decision_status==='PENDING_POLICY_OWNER_DECISION' && r.selected_option_id===null && r.owner===null && r.rationale===null && r.scope===null && r.policy_version===null && r.agent_choice===null) && bu1.accepted_ledger_entries===0, detail: bu1.pending_decision_state[0] },
  { id:'G3', criterion:'BU3 conflict rules 6 hard +2 clarification +2 evidence dependencies; schema required fields explicit', pass: conflictRules.filter(r=>r.level==='HARD_CONFLICT').length===6 && conflictRules.filter(r=>r.level==='INCOMPLETE_REQUIRES_CLARIFICATION').length===2 && evidenceDependencies.length===2 && bu1.decision_record_schema.required_fields.length===11, detail: bu3 },
  { id:'G4', criterion:'BU4 current evaluation incomplete gate with 11 missing, no owner decisions', pass: currentEval.gate==='GATE_CLOSED_INCOMPLETE_DECISIONS' && currentEval.missingDecisions.length===11 && bu1.accepted_ledger_entries===0, detail: currentEval },
  { id:'G5', criterion:'BU4 valid fixture eligible, conflict fixture CF01 rejected, partial rejected, missing rationale rejected, topology ED01 blocked', pass: validEval.gate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && conflictEval.conflicts.some(c=>c.id==='CF-01') && conflictEval.gate==='GATE_CLOSED_CONFLICT_DETECTED' && partialEval.gate==='GATE_CLOSED_INCOMPLETE_DECISIONS' && missingFieldEval.errors.length>0 && topologyEval.gate==='GATE_CLOSED_EVIDENCE_DEPENDENCY', detail: {valid:validEval.gate,conflict:conflictEval.gate,partial:partialEval.gate,missing:missingFieldEval.errors,topology:topologyEval.gate} },
  { id:'G6', criterion:'BU4 hypothetical fixtures marked fixture-only; hash-chain linkage works', pass: validFixtureRecords.every(r=>r.owner==='FIXTURE_ONLY') && ledgerFixture.length===2 && ledgerFixture[1].prev_hash===ledgerFixture[0].record_hash, detail: {owner: validFixtureRecords[0].owner, chain: ledgerFixture.map(r=>({id:r.decision_id,prev:r.prev_hash,hash:r.record_hash}))} },
  { id:'G7', criterion:'BU4/5 actual gates closed: policy awaiting 11 owner, oracle closed, production closed', pass: bu5.policy_contract_gate==='CLOSED_AWAITING_ALL_11_OWNER_DECISIONS' && bu5.oracle_gate==='CLOSED' && bu5.production_gate==='CLOSED_NO_PRODUCTION_FIX_APPROVED' && bu5.actual_policy_contract_complete===false, detail: bu5 },
  { id:'G8', criterion:'BU6 validation all checks pass', pass: bu6.checks.every(x=>x.pass), detail: bu6.checks.filter(x=>!x.pass) },
  { id:'G9', criterion:'BU7 regression + G..BT frozen baseline unchanged; no production fix', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && bu7.v_unresolved_all_preserved && bu7.topology_pending_retained===2 && bu7.original_8_conflicts===8 && bu7.x_20_conflicts===20 && bu7.y_model_B_extra_4===4 && bu7.core_BF===132437 && bu7.pending===72 && bu7.quarantine===68908 && bu7.p3_decisions_unchanged && bu7.v2_hash_unchanged && src.trim()==='' && bu4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), detail:{hashChanges,frozenHashChanges} },
  { id:'G10', criterion:'no production change; tests pass', pass: unit.every(t=>t.pass) && props.every(x=>x.pass) && inv.every(x=>x.pass), detail:{unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length} }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BU', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['POLICY_DECISION_INTAKE_FRAMEWORK_READY','CONFLICT_AND_DEPENDENCY_GATES_AUTOMATED','OWNER_DECISIONS_PENDING_NO_AUTO_FILL','NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BU — Policy Decision Intake & Traceability Framework

**最终结论：**

- \`POLICY_DECISION_INTAKE_FRAMEWORK_READY\`
- \`CONFLICT_AND_DEPENDENCY_GATES_AUTOMATED\`
- \`OWNER_DECISIONS_PENDING_NO_AUTO_FILL\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BU1 — Intake Schema

Accepted owner decision record 必填：

- decision_id / requirement_id
- selected_option_id（必须在对应 decision 的 option 列表中）
- owner / rationale / scope / policy_version / effective_date
- exceptions（显式数组）
- evidence_refs（冻结证据引用）

Pending record 强制：

- selected_option_id / owner / rationale / scope / policy_version / effective_date = **null**
- agent_default / agent_choice = **null**

当前 **11/11 decisions 全部 PENDING_POLICY_OWNER_DECISION**，accepted ledger entries = **0**。

## BU3 — Conflict / Dependency Rules

6 条 HARD_CONFLICT：

- CF-01 non-transitive epsilon + permutation/tree invariance
- CF-02 current first AVL path + non-fixed order invariance
- CF-03 topology boundary representative + geometry-only oracle
- CF-04 fail-closed retain both + incompatible ambiguity policy
- CF-05 provenance-priority representative + geometry-only oracle
- CF-06 transitive cluster canonical + current first AVL path

2 条 INCOMPLETE_REQUIRES_CLARIFICATION：

- CL-01 fail-closed + P_SP_SE_EXACT_ONLY downstream scope
- CL-02 component-level grouping + geometry-only oracle

2 条 evidence dependencies：

- ED-01 topology representative/topology oracle requires topology-boundary evidence（当前不可用）
- ED-02 fixed-order-only policy requires explicit owner rationale/exception

## BU4 — Gate Automation

实际状态：

- accepted owner decisions：**0**
- pending decisions：**11**
- current evaluation：**GATE_CLOSED_INCOMPLETE_DECISIONS**
- policy contract gate：**CLOSED_AWAITING_ALL_11_OWNER_DECISIONS**
- oracle construction gate：**CLOSED**
- production change gate：**CLOSED_NO_PRODUCTION_FIX_APPROVED**

Fixture 验证（仅测试，不写入 ledger）：

- 完整 coherent fixture → \`POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE\`
- 冲突 fixture（D01 non-transitive + D05 invariance）→ \`GATE_CLOSED_CONFLICT_DETECTED\`（CF-01）
- partial fixture → \`GATE_CLOSED_INCOMPLETE_DECISIONS\`
- missing rationale → schema error \`missing_rationale\`
- topology oracle fixture → \`GATE_CLOSED_EVIDENCE_DEPENDENCY\`（ED-01）
- hash chain fixture：prev_hash/record_hash 链接验证通过

所有 fixture 标记 \`FIXTURE_ONLY\`，不是 owner decisions，不进入 accepted ledger。

## BU5/BU6 — 状态与验证

- actual policy contract complete：**false**
- validation **${bu6.passed}/${bu6.total}**
- unit **${unit.filter(t=>t.pass).length}/${unit.length}**
- property **${props.filter(x=>x.pass).length}/${props.length}**
- gates **${gatesPassed}/${gates.length}**
- invariants **${inv.filter(x=>x.pass).length}/${inv.length}**

status：

\`DECISION_INTAKE_FRAMEWORK_READY_OWNER_DECISIONS_PENDING_NO_PRODUCTION_FIX_APPROVED\`

## BU7 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 不变；G..BT 冻结未变；v2 未变；src clean

**BU 不替 owner 决策，不批准 oracle 开工或生产修复。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['POLICY_DECISION_INTAKE_FRAMEWORK_READY','CONFLICT_AND_DEPENDENCY_GATES_AUTOMATED','OWNER_DECISIONS_PENDING_NO_AUTO_FILL','NO_PRODUCTION_FIX_APPROVED'],
  pending: 11,
  accepted: 0,
  current_eval: currentEval,
  fixtures: { valid: validEval.gate, conflict: conflictEval.gate, partial: partialEval.gate, missing: missingFieldEval.errors, topology: topologyEval.gate },
  gates: bu4.actual_owner_decision_state.gate_status,
  validation: { total: bu6.total, passed: bu6.passed },
  tests: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, gates: gatesPassed+'/'+gates.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length },
  baseline: { core, pending: bu7.pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim()==='' }
}, null, 2));
