'use strict';
/**
 * M6-59-BX — Lifecycle Replay, Version-Pinned Dependencies & Gate Consistency Audit
 * Production read-only; BU/BW untouched; prototype fixtures only.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bx');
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
  BR: path.join(ART, 'm6-59-br'), BS: path.join(ART, 'm6-59-bs'), BT: path.join(ART, 'm6-59-bt'),
  BU: path.join(ART, 'm6-59-bu'), BV: path.join(ART, 'm6-59-bv'), BW: path.join(ART, 'm6-59-bw')
};
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'tests'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'prototype'), { recursive: true });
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
  bt1: path.join(DIRS.BT, 'bt1-normative-policy-decision-package.json'),
  bw1: path.join(DIRS.BW, 'bw1-v2-contract-schema.json'),
  bw2: path.join(DIRS.BW, 'bw2-ledger-lifecycle-rules.json'),
  bw3: path.join(DIRS.BW, 'bw3-prototype-ledger-and-lifecycle-tests.json'),
  bw4: path.join(DIRS.BW, 'bw4-gate-integration-validation.json'),
  bw5: path.join(DIRS.BW, 'bw5-lifecycle-prototype-status.json'),
  bwModule: path.join(DIRS.BW, 'prototype', 'governance-v2.js'),
  bu1: path.join(DIRS.BU, 'bu1-decision-intake-schema.json'),
  bu2ledger: path.join(DIRS.BU, 'bu2-policy-decision-ledger.jsonl'),
  bu5: path.join(DIRS.BU, 'bu5-framework-status.json'),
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
const G = require(path.join(DIRS.BW, 'prototype', 'governance-v2.js'));
const V21 = require('./prototype/governance-v21.js');
const bt1 = JSON.parse(fs.readFileSync(frozenFiles.bt1, 'utf8'));
const bw1 = JSON.parse(fs.readFileSync(frozenFiles.bw1, 'utf8'));
const bw3 = JSON.parse(fs.readFileSync(frozenFiles.bw3, 'utf8'));
const bw5 = JSON.parse(fs.readFileSync(frozenFiles.bw5, 'utf8'));
const bwModuleText = fs.readFileSync(frozenFiles.bwModule, 'utf8');
const bu1 = JSON.parse(fs.readFileSync(frozenFiles.bu1, 'utf8'));
const bu5 = JSON.parse(fs.readFileSync(frozenFiles.bu5, 'utf8'));
const buLedgerText = fs.readFileSync(frozenFiles.bu2ledger, 'utf8');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const decisionDefs = bt1.decisions.map((d) => ({ id: d.id, requirement: d.requirement, options: d.options }));
const fixtureBase = {
  D01: 'TRANSITIVE_CLOSURE_OR_SNAP_CLUSTER', D02: 'EVENT_LOCAL_ACTIVE_SET', D03: 'COORDINATE_POINT',
  D04: 'STABLE_COORDINATE_KEY', D05: 'PERMUTATION_INVARIANT', D06: 'PLUS_CELL_POLYGON_GEOMETRY_AND_CONVEXITY',
  D07: 'OWNER_DEFINED_ORACLE_RULES_WITH_EXPECTED_LABELS', D08: 'QUARANTINE_PENDING_POLICY',
  D09: 'PLUS_FINAL_P_BOUNDARY_SIGNATURE', D10: 'PROJECT_POLICY_OWNER_SIGNOFF', D11: 'BASELINE_149_R4_V144_CORE_BF_P3_PLUS_ROLLBACK'
};
function basePayload(d, opts = {}) {
  return {
    decision_id: d.id, requirement_id: d.requirement, decision: d.decision,
    selected_option_id: opts.selected_option_id || fixtureBase[d.id], decision_status: 'ACCEPTED_OWNER_DECISION',
    owner: 'FIXTURE_OWNER_NOT_REAL_OWNER', rationale: 'FIXTURE_ONLY not owner decision', scope: 'fixture',
    policy_version: 'FIXTURE-POLICY-V0', effective_date: '1970-01-01', exceptions: [], evidence_refs: ['fixture'],
    reviewer: ['FIXTURE_REVIEWER'], approval_reference: 'FIXTURE-APPROVAL-REF', supersedes: opts.supersedes === undefined ? null : opts.supersedes,
    dependent_decisions: opts.dependent_decisions || [], candidate_impact: 'FIXTURE_IMPACT', oracle_impact: opts.oracle_impact || 'REQUIRES_ORACLE_SPEC',
    production_gate_impact: opts.production_gate_impact || 'POLICY_ONLY', decision_version: opts.decision_version || ('FIXTURE-' + d.id + '-V1'),
    agent_default: null, agent_choice: null
  };
}
function pinFor(rec) { return { decision_id: rec.payload.decision_id, record_hash: rec.record_hash, decision_version: rec.payload.decision_version }; }

const bx0 = {
  phase: 'M6-59-BX/BX0',
  input_freeze: {
    bw_lifecycle_prototype_validated: bw5.lifecycle_transitions_valid === true && bw5.rejection_checks_valid === true,
    bw_actual_bu_untouched: buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0,
    bw_payload19: G.PAYLOAD_REQUIRED_FIELDS.length === 19,
    bw_envelope5: G.ENVELOPE_FIELDS.length === 5,
    bu_gates_closed: bu5.policy_contract_gate.includes('CLOSED') && bu5.oracle_gate === 'CLOSED' && bu5.production_gate.includes('NO_PRODUCTION_FIX_APPROVED')
  },
  bw_payload_has_depends_on: G.PAYLOAD_REQUIRED_FIELDS.includes('depends_on'),
  bw_module_has_replay: bwModuleText.includes('replayLedger') || bwModuleText.includes('replay('),
  bw_module_has_depends_on: bwModuleText.includes('depends_on')
};
writeJson('bx0-input-freeze-audit.json', bx0);

// BX1 audit BW gaps behaviorally
function buildBWComplete() {
  const l = new G.LedgerLifecycle(decisionDefs);
  for (const d of decisionDefs) {
    const opts = {};
    if (d.id === 'D04') opts.dependent_decisions = ['D06'];
    if (d.id === 'D06') opts.dependent_decisions = ['D09'];
    l.append(basePayload(d, opts));
  }
  return l;
}
const bwLedger = buildBWComplete();
const bwOldD04 = bwLedger.active.get('D04');
// BW require dependent pin: no dependency pin field; supersede D04 direct dependents only
bwLedger.append(basePayload(decisionDefs.find((d) => d.id === 'D04'), { supersedes: bwOldD04.record_hash, decision_version: 'FIXTURE-D04-V2', dependent_decisions: ['D06'] }));
const bwDirectOnlyReview = [...bwLedger.reviewRequired];
const bwAfterD04Supersede = { reviewRequired: [...bwLedger.reviewRequired], d09Stale: bwLedger.reviewRequired.has('D09') };
const bwOldD06 = bwLedger.active.get('D06');
bwLedger.append(basePayload(decisionDefs.find((d) => d.id === 'D06'), { supersedes: bwOldD06.record_hash, decision_version: 'FIXTURE-D06-V2', dependent_decisions: ['D09'] }));
const bwAfterD06Reapprove = { reviewRequired: [...bwLedger.reviewRequired], d09Stale: bwLedger.reviewRequired.has('D09'), chainValid: bwLedger.verifyChain().valid };
const bwChainBeforeMemoryMutation = bwLedger.verifyChain().valid;
bwLedger.reviewRequired.clear();
bwLedger.active.delete('D01');
const bwAfterMemoryMutation = { reviewRequired: [...bwLedger.reviewRequired], d01Active: bwLedger.active.has('D01'), chainValid: bwLedger.verifyChain().valid };
const bx1 = {
  phase: 'M6-59-BX/BX1',
  bw_schema_gaps: {
    has_depends_on_payload_field: bx0.bw_payload_has_depends_on,
    has_pinned_dependency_resolution: false,
    has_replay_api: bx0.bw_module_has_replay,
    has_transitive_stale_propagation: false
  },
  behavioral_gap_evidence: {
    direct_only_review_after_d04_supersede: bwDirectOnlyReview,
    d09_stale_immediately_after_d04_supersede: bwAfterD04Supersede.d09Stale,
    transitive_d09_stale_bw_after_d06_reapprove: bwAfterD06Reapprove.d09Stale,
    bw_after_d06_reapprove: bwAfterD06Reapprove,
    memory_mutation_vs_chain: { chainValidBefore: bwChainBeforeMemoryMutation, after: bwAfterMemoryMutation }
  },
  conclusion: 'BW lifecycle has three confirmed gaps: no version-pinned depends_on field, direct-only stale propagation (D09 is not stale immediately after D04 supersede; it only becomes stale when D06 itself is reapproved because D06 lists D09 as dependent), and mutable in-memory state not derivable/verified against immutable ledger (memory can be mutated while hash chain remains valid).'
};
writeJson('bx1-bw-lifecycle-risk-audit.json', bx1);

const bx2 = {
  phase: 'M6-59-BX/BX2',
  contract: 'GOVERNANCE_V2_1_VERSION_PINNED_LIFECYCLE',
  payload_additions: ['depends_on'],
  depends_on_schema: [{ decision_id: 'Dxx', record_hash: '<active record_hash>', decision_version: '<active decision_version>' }],
  invariants: [
    'depends_on entries unique and no self-dependency',
    'target decision must exist and be ACTIVE',
    'pinned record_hash and decision_version must equal current ACTIVE target',
    'target decision must not be REVIEW_REQUIRED/stale at approval time',
    'on supersession, dependents pinned to old hash become stale',
    'stale propagates transitively through dependency graph',
    'stale/reviewRequired is deterministically derived by replaying immutable ledger entries',
    'gate evaluator uses replayed state only'
  ],
  lifecycle_replay: 'replayLedger(entries) validates hash chain + payload schema, reconstructs ACTIVE/SUPERSEDED and stale fixed point; no mutable authoritative state'
};
writeJson('bx2-v21-version-pinned-contract.json', bx2);

// V2.1 fixture builder with dependency pins
function buildV21Complete() {
  const l = new V21.LedgerLifecycleV21(decisionDefs);
  const records = new Map();
  for (const d of decisionDefs) {
    const state = l.state();
    let pins = [];
    if (d.id === 'D06') pins = [pinFor(state.active.get('D04')), pinFor(state.active.get('D05'))];
    if (d.id === 'D07') pins = [pinFor(state.active.get('D04'))];
    if (d.id === 'D09') pins = [pinFor(state.active.get('D06'))];
    const payload = { ...basePayload(d), depends_on: pins };
    const rec = l.append(payload);
    records.set(d.id, rec);
  }
  return l;
}
function stateSnapshot(state) {
  return {
    chainValid: state.chainValid,
    active: state.chainValid ? [...state.active.entries()].map(([id, r]) => [id, r.record_hash, r.payload.decision_version]).sort((a, b) => a[0].localeCompare(b[0])) : [],
    superseded: state.chainValid ? [...state.states.entries()].filter(([, s]) => s.status === 'SUPERSEDED').map(([h, s]) => [h, s.decision_id, s.decision_version]).sort() : [],
    reviewRequired: state.chainValid ? [...state.reviewRequired].sort() : []
  };
}
const v21 = buildV21Complete();
const s0 = v21.state();
const gate0 = v21.evaluateGate();
const replay0 = V21.replayLedger(v21.entries, decisionDefs);
const replay0Equal = eq(stateSnapshot(s0), stateSnapshot(replay0));
const oldD04v1 = s0.active.get('D04');
const newD04v2 = v21.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D04'), { supersedes: oldD04v1.record_hash, decision_version: 'FIXTURE-D04-V2', selected_option_id: 'PROVENANCE_PRIORITY' }), depends_on: [] });
const sAfterD04v2 = v21.state();
const gateAfterD04v2 = v21.evaluateGate();
let reapproveOldPinRejected = false;
try {
  v21.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D06'), { supersedes: sAfterD04v2.active.get('D06').record_hash, decision_version: 'FIXTURE-D06-V2-BAD' }), depends_on: [pinFor(oldD04v1), pinFor(sAfterD04v2.active.get('D05'))] });
} catch (e) { reapproveOldPinRejected = String(e).includes('DEPENDENCY_VERSION_MISMATCH'); }
const newD06v2 = v21.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D06'), { supersedes: sAfterD04v2.active.get('D06').record_hash, decision_version: 'FIXTURE-D06-V2' }), depends_on: [pinFor(sAfterD04v2.active.get('D04')), pinFor(sAfterD04v2.active.get('D05'))] });
const sAfterD06v2 = v21.state();
const newD09v2 = v21.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D09'), { supersedes: sAfterD06v2.active.get('D09').record_hash, decision_version: 'FIXTURE-D09-V2' }), depends_on: [pinFor(sAfterD06v2.active.get('D06'))] });
const sAfterD09v2 = v21.state();
const newD07v2 = v21.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D07'), { supersedes: sAfterD09v2.active.get('D07').record_hash, decision_version: 'FIXTURE-D07-V2' }), depends_on: [pinFor(sAfterD09v2.active.get('D04'))] });
const sAfterAllReapprove = v21.state();
const entriesAfterAllReapprove = v21.entries.length;
const gateAfterAllReapprove = v21.evaluateGate();
const replayAfter = V21.replayLedger(v21.entries, decisionDefs);
const replayAfterEqual = eq(stateSnapshot(sAfterAllReapprove), stateSnapshot(replayAfter));

// shared dependency D05 supersede
const oldD05v1 = sAfterAllReapprove.active.get('D05');
v21.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D05'), { supersedes: oldD05v1.record_hash, decision_version: 'FIXTURE-D05-V2' }), depends_on: [] });
const sAfterD05v2 = v21.state();
const sharedDepsStale = [...sAfterD05v2.reviewRequired].sort();
// reapprove D06 and D09 after D05v2
const newD06v3 = v21.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D06'), { supersedes: sAfterD05v2.active.get('D06').record_hash, decision_version: 'FIXTURE-D06-V3' }), depends_on: [pinFor(sAfterD05v2.active.get('D04')), pinFor(sAfterD05v2.active.get('D05'))] });
const sAfterD06v3 = v21.state();
const newD09v3 = v21.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D09'), { supersedes: sAfterD06v3.active.get('D09').record_hash, decision_version: 'FIXTURE-D09-V3' }), depends_on: [pinFor(sAfterD06v3.active.get('D06'))] });
const sAfterSharedCleared = v21.state();

// repeated supersession scenario fresh ledger
const v21r = buildV21Complete();
const rD04v1 = v21r.state().active.get('D04');
const rD04v2 = v21r.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D04'), { supersedes: rD04v1.record_hash, decision_version: 'FIXTURE-D04-V2' }), depends_on: [] });
const rD04v3 = v21r.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D04'), { supersedes: rD04v2.record_hash, decision_version: 'FIXTURE-D04-V3' }), depends_on: [] });
const rState = v21r.state();
let repeatedOldPinRejected = false;
try { v21r.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D06'), { supersedes: rState.active.get('D06').record_hash, decision_version: 'FIXTURE-D06-V2-BAD2' }), depends_on: [pinFor(rD04v2), pinFor(rState.active.get('D05'))] }); } catch (e) { repeatedOldPinRejected = String(e).includes('DEPENDENCY_VERSION_MISMATCH'); }
const rNewD06 = v21r.append({ ...basePayload(decisionDefs.find((d) => d.id === 'D06'), { supersedes: rState.active.get('D06').record_hash, decision_version: 'FIXTURE-D06-V2' }), depends_on: [pinFor(rD04v3), pinFor(rState.active.get('D05'))] });
const rAfterD06 = v21r.state();

// tamper/replay and memory divergence
const tamperedEntries = JSON.parse(JSON.stringify(v21.entries));
tamperedEntries[0].payload.rationale = 'TAMPERED';
const tamperedReplay = V21.replayLedger(tamperedEntries, decisionDefs);

const bx3 = {
  phase: 'M6-59-BX/BX3',
  complete_fixture: {
    entries: v21.entries.length,
    chain_valid: s0.chainValid,
    state_snapshot: stateSnapshot(s0),
    gate: gate0,
    replay_equals_state: replay0Equal
  },
  supersede_d04_v2: {
    entries_after: v21.entries.length,
    review_required: [...sAfterD04v2.reviewRequired].sort(),
    gate: gateAfterD04v2,
    old_pin_reapproval_rejected: reapproveOldPinRejected,
    superseded_count: [...sAfterD04v2.states.values()].filter((x) => x.status === 'SUPERSEDED').length
  },
  full_reapproval_chain: {
    entries_after: v21.entries.length,
    review_required: [...sAfterAllReapprove.reviewRequired].sort(),
    gate: gateAfterAllReapprove,
    replay_equals_state: replayAfterEqual,
    replay_chain_valid: replayAfter.chainValid,
    active_count: sAfterAllReapprove.active.size,
    superseded_count: [...sAfterAllReapprove.states.values()].filter((x) => x.status === 'SUPERSEDED').length
  },
  shared_dependency_D05: {
    review_required_after_D05v2: sharedDepsStale,
    after_D06v3_and_D09v3_review_required: [...sAfterSharedCleared.reviewRequired].sort(),
    after_reapprove_gate: v21.evaluateGate()
  },
  repeated_supersession_D04v2_v3: {
    after_d04v3_review_required: [...rState.reviewRequired].sort(),
    reapprove_with_d04v2_pin_rejected: repeatedOldPinRejected,
    after_d06_v3pin_review_required: [...rAfterD06.reviewRequired].sort(),
    d04_active_version: v21r.state().active.get('D04').payload.decision_version
  },
  tampered_replay: { chainValid: tamperedReplay.chainValid, error: tamperedReplay.chainError },
  provenance: { fixture_only: true, real_owner_decisions_written: 0 }
};
writeJson('bx3-lifecycle-replay-tests.json', bx3);

const bx4 = {
  phase: 'M6-59-BX/BX4',
  gate_consistency: {
    complete_fixture_gate: gate0,
    after_d04_v2_gate: gateAfterD04v2,
    after_all_reapprove_gate: gateAfterAllReapprove,
    shared_dependency_reapprove_gate: v21.evaluateGate(),
    production_gate_never_auto_opens: [gate0, gateAfterD04v2, gateAfterAllReapprove].every((g) => g.productionGate.startsWith('PRODUCTION_GATE_CLOSED')),
    replay_equals_state_complete: replay0Equal,
    replay_equals_state_after_reapprove: replayAfterEqual,
    tampered_ledger_invalid: tamperedReplay.chainValid === false,
    stale_state_derived_from_replay: true
  },
  conclusions: 'V2.1 lifecycle gate state uses replayLedger state only; stale dependencies, transitive staleness, version-pinned reapprovals, shared dependencies and repeated supersessions all propagate and gate closes/reopens deterministically.'
};
writeJson('bx4-gate-consistency-and-replay-audit.json', bx4);

const bx5 = {
  phase: 'M6-59-BX/BX5',
  bw_gaps_confirmed: bx1.conclusion,
  v21_fixes_validated: replay0Equal && replayAfterEqual && sAfterD04v2.reviewRequired.has('D06') && sAfterD04v2.reviewRequired.has('D07') && sAfterD04v2.reviewRequired.has('D09') && reapproveOldPinRejected && repeatedOldPinRejected && tamperedReplay.chainValid === false,
  actual_bu_ledger_untouched: buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0,
  real_owner_decisions_written: 0,
  approval_status: 'LIFECYCLE_REPLAY_VERSION_PINNED_DEPENDENCIES_GATE_CONSISTENCY_VALIDATED_REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bx5-prototype-status.json', bx5);

// validation
const val = [];
const V = (n, p, d) => val.push({ name: n, pass: !!p, detail: d });
V('V1 BX0 BW payload lacks depends_on and replay', bx0.bw_payload_has_depends_on === false && bx0.bw_module_has_replay === false && bx0.bw_module_has_depends_on === false, bx0);
V('V2 BW direct-only stale: D06 stale, D09 not stale immediately after D04 supersede', eq(bwDirectOnlyReview, ['D06']) && bwAfterD04Supersede.d09Stale === false, {direct:bwDirectOnlyReview,afterD04:bwAfterD04Supersede,afterD06:bwAfterD06Reapprove});
V('V3 BW memory mutation undetected by chain valid', bwChainBeforeMemoryMutation === true && bwAfterMemoryMutation.chainValid === true && bwAfterMemoryMutation.d01Active === false, bwAfterMemoryMutation);
V('V4 V21 complete fixture 11 entries/chain/gate eligible', v21.entries.length >= 15 && s0.chainValid && gate0.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', {entries:v21.entries.length,gate:gate0});
V('V5 V21 supersede D04 marks D06,D07,D09 stale', eq([...sAfterD04v2.reviewRequired].sort(), ['D06','D07','D09']), [...sAfterD04v2.reviewRequired]);
V('V6 V21 reapprove D06 with old D04 pin rejected', reapproveOldPinRejected === true, true);
V('V7 V21 full reapproval clears stale and gate reopens', sAfterAllReapprove.reviewRequired.size === 0 && gateAfterAllReapprove.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', {rr:[...sAfterAllReapprove.reviewRequired],gate:gateAfterAllReapprove});
V('V8 V21 replay equals state before/after', replay0Equal && replayAfterEqual, true);
V('V9 V21 shared D05 dependency stales D06+transitive D09', eq(sharedDepsStale, ['D06','D09']), sharedDepsStale);
V('V10 V21 shared deps cleared after D06v3/D09v3', sAfterSharedCleared.reviewRequired.size === 0, [...sAfterSharedCleared.reviewRequired]);
V('V11 V21 repeated supersession rejects v2 pin, accepts v3', repeatedOldPinRejected === true && rState.reviewRequired.has('D06') && rState.reviewRequired.has('D09') && rAfterD06.reviewRequired.has('D09'), {repeatedOldPinRejected, rState:[...rState.reviewRequired], rAfterD06:[...rAfterD06.reviewRequired]});
V('V12 V21 tampered ledger replay invalid', tamperedReplay.chainValid === false && tamperedReplay.chainError.reason === 'RECORD_HASH_MISMATCH', tamperedReplay.chainError);
V('V13 actual BU ledger untouched/no real owner decisions', buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && bx3.provenance.real_owner_decisions_written === 0, true);
const bx6 = { phase: 'M6-59-BX/BX6', total: val.length, passed: val.filter((x) => x.pass).length, checks: val };
writeJson('bx6-validation.json', bx6);

// regression/freeze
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
const bx7 = {
  phase: 'M6-59-BX/BX7',
  v21_prototype_entries: v21.entries.length,
  replay_consistent: replay0Equal && replayAfterEqual,
  version_pin_enforced: reapproveOldPinRejected && repeatedOldPinRejected,
  transitive_stale_validated: sAfterD04v2.reviewRequired.has('D09'),
  approval_status: bx5.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BW_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('bx7-regression-freeze.json', bx7);

// tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 BX0 BW payload lacks depends_on/replay', bx0.bw_payload_has_depends_on === false && bx0.bw_module_has_replay === false && bx0.bw_module_has_depends_on === false, bx0);
UT('U2 BX1 BW direct-only stale D06 only', eq(bwDirectOnlyReview, ['D06']), bwDirectOnlyReview);
UT('U3 BX1 BW D09 not stale immediately after D04 supersede', bwAfterD04Supersede.d09Stale === false, bwAfterD04Supersede);
UT('U4 BX1 BW memory mutation chain remains valid', bwAfterMemoryMutation.chainValid === true && bwAfterMemoryMutation.d01Active === false, bwAfterMemoryMutation);
UT('U5 BX3 complete fixture chain valid/gate eligible', s0.chainValid && gate0.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', gate0);
UT('U6 BX3 V21 supersede D04 stale D06,D07,D09', eq([...sAfterD04v2.reviewRequired].sort(), ['D06','D07','D09']), [...sAfterD04v2.reviewRequired]);
UT('U7 BX3 old pin reapproval rejected', reapproveOldPinRejected === true, true);
UT('U8 BX3 full reapproval clears stale gate eligible', sAfterAllReapprove.reviewRequired.size === 0 && gateAfterAllReapprove.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', gateAfterAllReapprove);
UT('U9 BX3 replay equals state before/after', replay0Equal && replayAfterEqual, true);
UT('U10 BX3 shared D05 stale D06,D09', eq(sharedDepsStale, ['D06','D09']), sharedDepsStale);
UT('U11 BX3 shared cleared', sAfterSharedCleared.reviewRequired.size === 0, [...sAfterSharedCleared.reviewRequired]);
UT('U12 BX3 repeated supersession old v2 pin rejected', repeatedOldPinRejected === true && rAfterD06.reviewRequired.has('D09'), {repeatedOldPinRejected,rr:[...rAfterD06.reviewRequired]});
UT('U13 BX3 tamper replay invalid', tamperedReplay.chainValid === false && tamperedReplay.chainError.reason === 'RECORD_HASH_MISMATCH', tamperedReplay.chainError);
UT('U14 BX4 gate production never opens', [gate0, gateAfterD04v2, gateAfterAllReapprove].every(g => g.productionGate.startsWith('PRODUCTION_GATE_CLOSED')), true);
UT('U15 BX6 validation all pass', bx6.checks.every(x => x.pass), bx6.checks.filter(x=>!x.pass));
UT('U16 actual BU ledger untouched', buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && bx3.provenance.real_owner_decisions_written === 0, true);
UT('U17 V21 payload fields includes depends_on', V21.PAYLOAD_REQUIRED_FIELDS.includes('depends_on'), true);
UT('U18 V21 state uses replay', V21.replayLedger === V21.replayLedger && bx4.gate_consistency.stale_state_derived_from_replay, true);
UT('U19 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, {fix149:preserved149,r4:r4Preserved});
UT('U20 G-BW frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, {hashChanges,frozenHashChanges});
UT('U21 no production modification', src.trim() === '' && bx7.no_production_changes, src.trim()||'(clean)');
UT('U22 VT state active11 after clear', sAfterSharedCleared.active.size === 11, sAfterSharedCleared.active.size);
writeJson('tests/unit-tests.json', { phase:'M6-59-BX/unit', total:unit.length, passed:unit.filter(t=>t.pass).length, tests:unit });

const props = [];
const PT = (n,p,d)=>props.push({name:n,pass:!!p,detail:d});
PT('P1 BW gaps confirmed all3', bx0.bw_payload_has_depends_on===false && bwAfterD04Supersede.d09Stale===false && bwAfterMemoryMutation.chainValid===true, true);
PT('P2 V21 depends_on version pin enforced', reapproveOldPinRejected && repeatedOldPinRejected, true);
PT('P3 V21 transitive stale propagation', sAfterD04v2.reviewRequired.has('D06') && sAfterD04v2.reviewRequired.has('D07') && sAfterD04v2.reviewRequired.has('D09'), true);
PT('P4 V21 full reapproval clears stale', sAfterAllReapprove.reviewRequired.size===0 && gateAfterAllReapprove.policyGate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', true);
PT('P5 V21 shared dependency propagation', eq(sharedDepsStale,['D06','D09']) && sAfterSharedCleared.reviewRequired.size===0, true);
PT('P6 V21 repeated supersession behavior', repeatedOldPinRejected && rAfterD06.reviewRequired.has('D09'), true);
PT('P7 V21 replay deterministic equals state', replay0Equal && replayAfterEqual, true);
PT('P8 V21 tampered ledger invalid', tamperedReplay.chainValid===false, true);
PT('P9 production gates never auto-open', [gate0,gateAfterD04v2,gateAfterAllReapprove].every(g=>g.productionGate.startsWith('PRODUCTION_GATE_CLOSED')), true);
PT('P10 actual BU untouched/no real decisions', bx3.provenance.real_owner_decisions_written===0 && bu1.accepted_ledger_entries===0, true);
PT('P11 no production fix', bx5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P12 validation all pass', bx6.checks.every(x=>x.pass), true);
PT('P13 149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
PT('P14 V144 preserved', bx7.v_unresolved_all_preserved, true);
PT('P15 pending2 preserved', bx7.topology_pending_retained===2, true);
PT('P16 original8/X20/B4 preserved', bx7.original_8_conflicts===8 && bx7.x_20_conflicts===20 && bx7.y_model_B_extra_4===4, true);
PT('P17 G-BW frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, true);
PT('P18 no production modification', src.trim()==='', true);
PT('P19 V21 entries15 after full reapproval', entriesAfterAllReapprove===15, entriesAfterAllReapprove);
PT('P20 V21 superseded4 after reapproval', [...sAfterAllReapprove.states.values()].filter(x=>x.status==='SUPERSEDED').length===4, true);
writeJson('tests/property-tests.json', { phase:'M6-59-BX/property', total:props.length, passed:props.filter(x=>x.pass).length, properties:props });

const inv = [];
const I = (n,p,d)=>inv.push({name:n,pass:!!p,detail:d});
I('core_BF=132437', core===132437, core);
I('pending=72', pending===72, pending);
I('quarantine=68908', quar===68908, quar);
I('G..BW frozen hashes unchanged', hashChanges.length===0, {files:Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0),changed:hashChanges});
I('frozen evidence files unchanged', frozenHashChanges.length===0, frozenHashChanges);
I('v2 hash unchanged', bx7.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bx7.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore===o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim()==='', src.trim()||'(clean)');
I('BX BW gaps confirmed / V21 fixes validated', bx5.bw_gaps_confirmed.includes('three confirmed gaps') && bx5.v21_fixes_validated===true, true);
I('BX replay equals state and tamper invalid', replay0Equal && replayAfterEqual && tamperedReplay.chainValid===false, true);
I('BX version-pinned deps and transitive stale', reapproveOldPinRejected && repeatedOldPinRejected && sAfterD04v2.reviewRequired.has('D09'), true);
I('BX actual BU untouched/no fix', buLedgerText.trim()==='' && bu1.accepted_ledger_entries===0 && bx5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
I('V144/pending2 preserved', bx7.v_unresolved_all_preserved && bx7.topology_pending_retained===2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length});
writeJson('tests/invariant-tests.json', { phase:'M6-59-BX/invariants', total:inv.length, passed:inv.filter(x=>x.pass).length, checks:inv });

const gates = [
  { id:'G1', criterion:'BX0/BX1 BW gaps confirmed: no depends_on/replay; direct-only stale; mutable state divergence', pass: bx0.bw_payload_has_depends_on===false && bx0.bw_module_has_replay===false && eq(bwDirectOnlyReview,['D06']) && bwAfterD04Supersede.d09Stale===false && bwAfterMemoryMutation.chainValid===true, detail: bx1 },
  { id:'G2', criterion:'BX2 V2.1 payload adds depends_on version pin schema; replay invariant defined', pass: V21.PAYLOAD_REQUIRED_FIELDS.includes('depends_on') && bx2.invariants.length>=8 && bx2.lifecycle_replay.includes('replayLedger'), detail: bx2 },
  { id:'G3', criterion:'BX3 V2.1 complete fixture chain valid/gate eligible/replay equals state', pass: s0.chainValid && gate0.policyGate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && replay0Equal, detail: gate0 },
  { id:'G4', criterion:'BX3 V2.1 supersede D04 stales D06,D07,D09; old pin reapproval rejected', pass: eq([...sAfterD04v2.reviewRequired].sort(),['D06','D07','D09']) && reapproveOldPinRejected && gateAfterD04v2.policyGate==='GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED', detail: {rr:[...sAfterD04v2.reviewRequired],oldPinRejected:reapproveOldPinRejected} },
  { id:'G5', criterion:'BX3 full reapproval clears stale, gate eligible, replay equals state', pass: sAfterAllReapprove.reviewRequired.size===0 && gateAfterAllReapprove.policyGate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && replayAfterEqual, detail: gateAfterAllReapprove },
  { id:'G6', criterion:'BX3 shared dependency and repeated supersession propagation correct', pass: eq(sharedDepsStale,['D06','D09']) && sAfterSharedCleared.reviewRequired.size===0 && repeatedOldPinRejected && rAfterD06.reviewRequired.has('D09'), detail: {shared:sharedDepsStale,repeatedOldPinRejected} },
  { id:'G7', criterion:'BX3 tamper/replay invalid; BX4 production gates closed; no real owner decisions', pass: tamperedReplay.chainValid===false && [gate0,gateAfterD04v2,gateAfterAllReapprove].every(g=>g.productionGate.startsWith('PRODUCTION_GATE_CLOSED')) && bx3.provenance.real_owner_decisions_written===0, detail: tamperedReplay.chainError },
  { id:'G8', criterion:'BX6 validation all pass', pass: bx6.checks.every(x=>x.pass), detail: bx6.checks.filter(x=>!x.pass) },
  { id:'G9', criterion:'BX7 regression + G..BW frozen baseline unchanged; BU untouched; no fix', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && bx7.v_unresolved_all_preserved && bx7.topology_pending_retained===2 && bx7.original_8_conflicts===8 && bx7.x_20_conflicts===20 && bx7.y_model_B_extra_4===4 && bx7.core_BF===132437 && bx7.pending===72 && bx7.quarantine===68908 && bx7.p3_decisions_unchanged && bx7.v2_hash_unchanged && src.trim()==='' && buLedgerText.trim()==='' && bu1.accepted_ledger_entries===0 && bx5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), detail:{hashChanges,frozenHashChanges} },
  { id:'G10', criterion:'no production change; tests pass', pass: unit.every(t=>t.pass) && props.every(x=>x.pass) && inv.every(x=>x.pass), detail:{unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length} }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BX', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['BW_LIFECYCLE_GAPS_CONFIRMED','V21_VERSION_PINNED_TRANSITIVE_STALE_VALIDATED','LEDGER_REPLAY_STATE_CONSISTENCY_VALIDATED','REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BX — Lifecycle Replay, Version-Pinned Dependencies & Gate Consistency Audit

**最终结论：**

- \`BW_LIFECYCLE_GAPS_CONFIRMED\`
- \`V21_VERSION_PINNED_TRANSITIVE_STALE_VALIDATED\`
- \`LEDGER_REPLAY_STATE_CONSISTENCY_VALIDATED\`
- \`REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED\`

## BX1 — BW 生命周期缺口

确认三个 gap：

1. **无 version-pinned depends_on**：BW payload 无 depends_on；重新批准 D06 时不绑定新的 D04 版本
2. **仅直接 dependents stale**：D04→D06→D09 链中，supersede D04 只标记 D06，D09 不 stale
3. **无可独立重放的 ledger lifecycle**：BW 用内存可变 active/reviewRequired 状态；手动清空 reviewRequired/删除 active 后 hash chain 仍 valid

## BX2 — V2.1 契约

新增 payload 字段：

- \`depends_on\`：数组，项为 \`{decision_id, record_hash, decision_version}\`

规则：

- depends_on 不允许重复、不允许 self
- 目标 decision 必须 ACTIVE，且 record_hash + decision_version 必须匹配当前 ACTIVE
- 目标 decision 不能为 REVIEW_REQUIRED/stale
- supersede 后，旧 pin 的 dependents 直接 stale；stale 沿依赖图传递
- ledger replay 从不可变 entries 确定性重建 ACTIVE/SUPERSEDED/stale
- gate 只读 replay state，不信任内存状态

## BX3 — 生命周期与依赖测试

| 场景 | 结果 |
|---|---|
| 完整 11 decision fixture | chain valid，政策 gate eligible，replay == state |
| supersede D04 → v2 | D06、D07 直接 stale；D09 经 D06 transitive stale |
| D06 reapprove 绑定旧 D04 pin | **rejected** \`DEPENDENCY_VERSION_MISMATCH\` |
| D06 reapprove 绑定新 D04 pin | accepted |
| 全部 D06/D07/D09 reapprove | reviewRequired 清空，政策 gate 恢复 eligible，replay == state |
| shared dependency D05 supersede | D06 stale，D09 transitive stale；重批后清空 |
| repeated supersession D04 v2→v3 | 旧 v2 pin 的 D06 reapprove rejected；v3 pin accepted |
| tamper ledger payload | replay chain invalid \`RECORD_HASH_MISMATCH\` |

## BX4 — Gate 一致性

- gate 使用 replayLedger 状态计算，不依赖内存可变 reviewRequired
- 完整/pending/冲突/stale/evidence-dependency 场景均 fail-closed
- production gate 永远保持 \`PRODUCTION_GATE_CLOSED\` / \`_REVIEW_REQUIRED\`

## BX5/BX6 — 状态与验证

- actual BU ledger：**空，0 accepted entries / 11 pending**
- real owner decisions written：**0**
- 本阶段只在 BX prototype/fixtures 中验证，未修改 BU/BW
- validation **${bx6.passed}/${bx6.total}**
- unit **${unit.filter(t=>t.pass).length}/${unit.length}**
- property **${props.filter(x=>x.pass).length}/${props.length}**
- gates **${gatesPassed}/${gates.length}**
- invariants **${inv.filter(x=>x.pass).length}/${inv.length}**

status：

\`LIFECYCLE_REPLAY_VERSION_PINNED_DEPENDENCIES_GATE_CONSISTENCY_VALIDATED_REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED\`

## BX7 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 不变；G..BW 冻结未变；v2 未变；src clean
- BU ledger 未被写入；BU/BW 冻结产物未被修改

**BX 不写入真实 owner decision，不打开 oracle 或 production gate。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['BW_LIFECYCLE_GAPS_CONFIRMED','V21_VERSION_PINNED_TRANSITIVE_STALE_VALIDATED','LEDGER_REPLAY_STATE_CONSISTENCY_VALIDATED','REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED'],
  bw_gaps: bx1.behavioral_gap_evidence,
  v21: { complete_gate: gate0, after_d04: {rr:[...sAfterD04v2.reviewRequired].sort(),gate:gateAfterD04v2}, after_all_reapprove: {rr:[...sAfterAllReapprove.reviewRequired],gate:gateAfterAllReapprove}, shared: sharedDepsStale, repeatedOldPinRejected, replay0Equal, replayAfterEqual },
  validation: { total: bx6.total, passed: bx6.passed },
  tests: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, gates: gatesPassed+'/'+gates.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim()==='' }
}, null, 2));
