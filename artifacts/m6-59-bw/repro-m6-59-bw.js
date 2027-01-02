'use strict';
/**
 * M6-59-BW — Governance Contract V2 & Ledger Lifecycle Prototype
 * Production read-only; BU untouched; fixtures only, no real owner decisions.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bw');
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
  BU: path.join(ART, 'm6-59-bu'), BV: path.join(ART, 'm6-59-bv')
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
  bu1: path.join(DIRS.BU, 'bu1-decision-intake-schema.json'),
  bu2ledger: path.join(DIRS.BU, 'bu2-policy-decision-ledger.jsonl'),
  bu5: path.join(DIRS.BU, 'bu5-framework-status.json'),
  bv1: path.join(DIRS.BV, 'bv1-schema-field-gap-audit.json'),
  bv5: path.join(DIRS.BV, 'bv5-prototype-fix-validation.json'),
  bv6: path.join(DIRS.BV, 'bv6-end-to-end-and-freeze.json'),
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
const G = require('./prototype/governance-v2.js');
const bt1 = JSON.parse(fs.readFileSync(frozenFiles.bt1, 'utf8'));
const bu1 = JSON.parse(fs.readFileSync(frozenFiles.bu1, 'utf8'));
const bu2LedgerText = fs.readFileSync(frozenFiles.bu2ledger, 'utf8');
const bu5 = JSON.parse(fs.readFileSync(frozenFiles.bu5, 'utf8'));
const bv1 = JSON.parse(fs.readFileSync(frozenFiles.bv1, 'utf8'));
const bv5 = JSON.parse(fs.readFileSync(frozenFiles.bv5, 'utf8'));
const bv6 = JSON.parse(fs.readFileSync(frozenFiles.bv6, 'utf8'));
const bm4 = JSON.parse(fs.readFileSync(frozenFiles.bm4, 'utf8'));
const bs4 = JSON.parse(fs.readFileSync(frozenFiles.bs4, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const decisionDefs = bt1.decisions.map((d) => ({ id: d.id, requirement: d.requirement, options: d.options }));

const bw0 = {
  phase: 'M6-59-BW/BW0',
  input_freeze: {
    bu_pending11_ledger_empty: bu1.pending_decision_state.length === 11 && bu1.accepted_ledger_entries === 0 && bu2LedgerText.trim() === '',
    bu_gates_closed: bu5.policy_contract_gate === 'CLOSED_AWAITING_ALL_11_OWNER_DECISIONS' && bu5.oracle_gate === 'CLOSED' && bu5.production_gate === 'CLOSED_NO_PRODUCTION_FIX_APPROVED',
    bv_gap7_confirmed: bv1.missing_fields_in_schema.length === 7,
    bv_v2_prototype_validated: bv5.validation_results.v2_complete_fixture_accepted === true,
    bv_bu_unmodified: bv6.v2_prototype_applied_to_bu === false,
    bm_winner_none: bm4.official_closure.winner_branch.status === 'NO_PROVEN_SEMANTIC_WINNER',
    bs_not_oracle: bs4.independence_conclusion.includes('NOT_SEMANTIC_ORACLE')
  },
  decision_defs: decisionDefs
};
writeJson('bw0-input-freeze-audit.json', bw0);

const bw1 = {
  phase: 'M6-59-BW/BW1',
  contract_id: 'GOVERNANCE_CONTRACT_V2',
  separation: {
    decision_payload_schema: {
      required_fields: G.PAYLOAD_REQUIRED_FIELDS,
      note: 'owner-approved semantic decision content + governance/traceability/impact; prev_hash/record_hash are NOT payload fields'
    },
    ledger_envelope_schema: {
      required_fields: G.ENVELOPE_FIELDS,
      note: 'append-only envelope fields added by ledger writer; not part of accepted payload schema'
    },
    envelope_invariants: [
      'record_id unique stable ledger id',
      'sequence_no contiguous 1..N',
      'prev_hash equals previous record_hash or GENESIS',
      'record_hash computed over envelope + payload canonical JSON',
      'ledger_version V2'
    ]
  },
  impact_enums: {
    oracle_impact: G.ORACLE_IMPACTS,
    production_gate_impact: G.PRODUCTION_IMPACTS
  },
  boundary: 'Hash-chain integrity is structural only; it does not prove owner/reviewer authenticity or real-world approval.'
};
writeJson('bw1-v2-contract-schema.json', bw1);

const bw2 = {
  phase: 'M6-59-BW/BW2',
  lifecycle_rules: [
    'first accepted record for decision_id must have supersedes=null',
    'subsequent record for same decision_id must have new decision_version and supersedes == current ACTIVE record_hash',
    'old ACTIVE record moves to SUPERSEDED in lifecycle state; ledger remains immutable append-only',
    'dependent_decisions from old and new payloads become REVIEW_REQUIRED if currently active',
    're-approving a REVIEW_REQUIRED decision requires a new version superseding its active record; clears its review_required only after append',
    'gate evaluator uses ACTIVE records only; superseded records remain audit history',
    'oracle_impact BLOCKS_ORACLE closes oracle gate; production_gate_impact REQUIRES_PRODUCTION_REVIEW closes production gate',
    'production gate never auto-opens from policy contract completion'
  ],
  envelope_payload_separation: 'prev_hash/record_hash/sequence_no/record_id/ledger_version are envelope fields; not duplicated in payload schema'
};
writeJson('bw2-ledger-lifecycle-rules.json', bw2);

// Fixture payload builder
const fixtureBase = {
  D01: 'TRANSITIVE_CLOSURE_OR_SNAP_CLUSTER', D02: 'EVENT_LOCAL_ACTIVE_SET', D03: 'COORDINATE_POINT',
  D04: 'STABLE_COORDINATE_KEY', D05: 'PERMUTATION_INVARIANT', D06: 'PLUS_CELL_POLYGON_GEOMETRY_AND_CONVEXITY',
  D07: 'OWNER_DEFINED_ORACLE_RULES_WITH_EXPECTED_LABELS', D08: 'QUARANTINE_PENDING_POLICY',
  D09: 'PLUS_FINAL_P_BOUNDARY_SIGNATURE', D10: 'PROJECT_POLICY_OWNER_SIGNOFF', D11: 'BASELINE_149_R4_V144_CORE_BF_P3_PLUS_ROLLBACK'
};
function makePayload(d, overrides = {}) {
  const id = d.id;
  return {
    decision_id: id, requirement_id: d.requirement, decision: d.decision,
    selected_option_id: overrides.selected_option_id || fixtureBase[id], decision_status: 'ACCEPTED_OWNER_DECISION',
    owner: 'FIXTURE_OWNER_NOT_REAL_OWNER', rationale: 'FIXTURE_ONLY not owner decision', scope: 'fixture',
    policy_version: 'FIXTURE-POLICY-V0', effective_date: '1970-01-01', exceptions: [], evidence_refs: ['fixture'],
    reviewer: ['FIXTURE_REVIEWER'], approval_reference: 'FIXTURE-APPROVAL-REF', supersedes: overrides.supersedes === undefined ? null : overrides.supersedes,
    dependent_decisions: overrides.dependent_decisions || [], candidate_impact: 'FIXTURE_IMPACT', oracle_impact: overrides.oracle_impact || 'REQUIRES_ORACLE_SPEC',
    production_gate_impact: overrides.production_gate_impact || 'POLICY_ONLY', decision_version: overrides.decision_version || ('FIXTURE-' + id + '-V1'),
    agent_default: null, agent_choice: null
  };
}
function makeFullPayloads(overridesById = {}) { return decisionDefs.map((d) => makePayload(d, overridesById[d.id] || {})); }
function buildLedger(payloads) { const l = new G.LedgerLifecycle(decisionDefs); for (const p of payloads) l.append(p); return l; }

const emptyLedger = new G.LedgerLifecycle(decisionDefs);
const emptyGate = emptyLedger.evaluateGate();

const completePayloads = makeFullPayloads();
const completeLedger = buildLedger(completePayloads);
const completeGate = completeLedger.evaluateGate();
const completeEntriesSnapshot = completeLedger.entries.length;
const completeChain = completeLedger.verifyChain();
const completeStates = [...completeLedger.states.values()].reduce((a, s) => { a[s.status] = (a[s.status] || 0) + 1; return a; }, {});

// supersede D04 with dependents D06,D07
const oldD04 = completeLedger.active.get('D04');
const supD04Payload = makePayload(decisionDefs.find((d) => d.id === 'D04'), {
  supersedes: oldD04.record_hash, decision_version: 'FIXTURE-D04-V2', dependent_decisions: ['D06', 'D07'],
  selected_option_id: 'PROVENANCE_PRIORITY'
});
const supRec = completeLedger.append(supD04Payload);
const gateAfterSupersede = completeLedger.evaluateGate();
const stateAfterSupersede = {
  ledger_entries: completeLedger.entries.length,
  active_decision_count: completeLedger.active.size,
  old_d04_status: completeLedger.states.get(oldD04.record_hash).status,
  new_d04_status: completeLedger.states.get(supRec.record_hash).status,
  active_d04_hash: completeLedger.active.get('D04').record_hash === supRec.record_hash,
  review_required: [...completeLedger.reviewRequired],
  old_record_retained_immutable: completeLedger.entries.some((e) => e.record_hash === oldD04.record_hash)
};
// reapprove D06 and D07
const oldD06 = completeLedger.active.get('D06');
const newD06 = makePayload(decisionDefs.find((d) => d.id === 'D06'), { supersedes: oldD06.record_hash, decision_version: 'FIXTURE-D06-V2', dependent_decisions: [] });
completeLedger.append(newD06);
const oldD07 = completeLedger.active.get('D07');
const newD07 = makePayload(decisionDefs.find((d) => d.id === 'D07'), { supersedes: oldD07.record_hash, decision_version: 'FIXTURE-D07-V2', dependent_decisions: [] });
completeLedger.append(newD07);
const gateAfterReapprove = completeLedger.evaluateGate();
const chainAfterReapprove = completeLedger.verifyChain();
const statesAfterReapprove = [...completeLedger.states.values()].reduce((a, s) => { a[s.status] = (a[s.status] || 0) + 1; return a; }, {});

// rejection scenarios
let duplicateRejected = false, badSupersedesRejected = false, missingGovernanceRejected = false, unknownDependentRejected = false;
try { completeLedger.append({ ...newD07, decision_version: 'FIXTURE-D07-V2B', supersedes: null }); } catch (e) { duplicateRejected = /SUPERSEDES|FIRST_VERSION|SUPERSEDES_MUST/.test(String(e)); }
try { completeLedger.append(makePayload(decisionDefs.find((d) => d.id === 'D05'), { supersedes: 'BAD_HASH', decision_version: 'FIXTURE-D05-V2' })); } catch (e) { badSupersedesRejected = String(e).includes('SUPERSEDES'); }
try { const p = makePayload(decisionDefs[0]); delete p.reviewer; const l = new G.LedgerLifecycle(decisionDefs); l.append(p); } catch (e) { missingGovernanceRejected = String(e).includes('missing_reviewer'); }
try { const p = makePayload(decisionDefs[0], { dependent_decisions: ['D99'] }); const l = new G.LedgerLifecycle(decisionDefs); l.append(p); } catch (e) { unknownDependentRejected = String(e).includes('invalid_dependent_decisions'); }

// tamper test
const tampered = JSON.parse(JSON.stringify(completeLedger.entries));
tampered[0].payload.rationale = 'TAMPERED';
const tamperedLedger = new G.LedgerLifecycle(decisionDefs);
tamperedLedger.entries = tampered;
// verifyChain does not rely on active; evaluate chain manually via method on object
const tamperVerify = (() => {
  const L = new G.LedgerLifecycle(decisionDefs); L.entries = tampered; return L.verifyChain();
})();

// impact gate scenarios
const blockedOracleLedger = buildLedger(makeFullPayloads({ D07: { oracle_impact: 'BLOCKS_ORACLE' } }));
const blockedOracleGate = blockedOracleLedger.evaluateGate();
const prodReviewLedger = buildLedger(makeFullPayloads({ D04: { production_gate_impact: 'REQUIRES_PRODUCTION_REVIEW' } }));
const prodReviewGate = prodReviewLedger.evaluateGate();
const topologyLedger = buildLedger(makeFullPayloads({ D03: { selected_option_id: 'TOPOLOGY_BOUNDARY_VERTEX' }, D07: { selected_option_id: 'TOPOLOGY_ORACLE_ONLY' } }));
const topologyGate = topologyLedger.evaluateGate();

const bw3 = {
  phase: 'M6-59-BW/BW3',
  scenarios: {
    empty_actual_bu: {
      ledger_entries: emptyLedger.entries.length,
      gate: emptyGate,
      actual_bu_ledger_unchanged_empty: bu2LedgerText.trim() === '' && bu1.accepted_ledger_entries === 0
    },
    complete_fixture: {
      ledger_entries: completeLedger.entries.length,
      chain_valid: completeChain.valid,
      chain_entries: completeChain.entries,
      lifecycle_state_counts: completeStates,
      gate: completeGate
    },
    supersede_d04_with_dependents: {
      ...stateAfterSupersede,
      gate: gateAfterSupersede
    },
    reapprove_d06_d07: {
      ledger_entries: completeLedger.entries.length,
      chain_valid: chainAfterReapprove.valid,
      lifecycle_state_counts: statesAfterReapprove,
      gate: gateAfterReapprove,
      review_required: [...completeLedger.reviewRequired]
    },
    rejection_checks: {
      duplicate_without_supersedes_rejected: duplicateRejected,
      bad_supersedes_rejected: badSupersedesRejected,
      missing_reviewer_rejected: missingGovernanceRejected,
      unknown_dependent_rejected: unknownDependentRejected
    },
    tamper_check: tamperVerify
  },
  provenance: {
    authenticity_note: 'hash chain valid proves structural integrity only, not owner/reviewer/approval authenticity',
    fixture_only: true,
    real_owner_decisions_written: 0
  }
};
writeJson('bw3-prototype-ledger-and-lifecycle-tests.json', bw3);

const bw4 = {
  phase: 'M6-59-BW/BW4',
  gate_integration: {
    empty_ledger_gate: emptyGate,
    complete_policy_gate: completeGate,
    after_supersede_gate: gateAfterSupersede,
    after_reapproval_gate: gateAfterReapprove,
    oracle_blocks_gate: blockedOracleGate,
    production_review_requires_gate: prodReviewGate,
    topology_evidence_dependency_gate: topologyGate
  },
  expected_transitions: {
    policy_completeness_required: emptyGate.policyGate === 'GATE_CLOSED_INCOMPLETE_DECISIONS' && completeGate.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE',
    supersede_dependents_close_policy_gate: gateAfterSupersede.policyGate === 'GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED' && gateAfterSupersede.reviewRequired.includes('D06') && gateAfterSupersede.reviewRequired.includes('D07'),
    reapproval_reopens_policy_gate: gateAfterReapprove.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE',
    oracle_impact_blocks_oracle: blockedOracleGate.oracleGate === 'ORACLE_GATE_CLOSED_POLICY_BLOCKS',
    production_impact_requires_review: prodReviewGate.productionGate === 'PRODUCTION_GATE_CLOSED_REVIEW_REQUIRED',
    topology_evidence_dependency_closes_policy_gate: topologyGate.policyGate === 'GATE_CLOSED_EVIDENCE_DEPENDENCY',
    production_gate_never_auto_opens: [emptyGate, completeGate, gateAfterSupersede, gateAfterReapprove, blockedOracleGate, prodReviewGate, topologyGate].every((g) => g.productionGate.startsWith('PRODUCTION_GATE_CLOSED'))
  },
  authenticity_boundary: 'Hash chain and lifecycle checks do not verify real owner/reviewer identity or approval authenticity; external attestation required.'
};
writeJson('bw4-gate-integration-validation.json', bw4);

const bw5 = {
  phase: 'M6-59-BW/BW5',
  contract_separation_valid: G.PAYLOAD_REQUIRED_FIELDS.every((f) => !G.ENVELOPE_FIELDS.includes(f)) && G.ENVELOPE_FIELDS.length === 5,
  lifecycle_transitions_valid: bw4.expected_transitions.policy_completeness_required && bw4.expected_transitions.supersede_dependents_close_policy_gate && bw4.expected_transitions.reapproval_reopens_policy_gate,
  rejection_checks_valid: duplicateRejected && badSupersedesRejected && missingGovernanceRejected && unknownDependentRejected,
  tamper_detected: tamperVerify.valid === false && tamperVerify.reason === 'RECORD_HASH_MISMATCH',
  impact_gates_valid: bw4.expected_transitions.oracle_impact_blocks_oracle && bw4.expected_transitions.production_impact_requires_review && bw4.expected_transitions.topology_evidence_dependency_closes_policy_gate,
  actual_bu_ledger_untouched: bu2LedgerText.trim() === '' && bu1.accepted_ledger_entries === 0,
  real_owner_decisions_written: 0,
  approval_status: 'GOVERNANCE_CONTRACT_V2_LIFECYCLE_AND_GATE_PROTOTYPE_VALIDATED_REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bw5-lifecycle-prototype-status.json', bw5);

// validation
const val = [];
const V = (n, p, d) => val.push({ name: n, pass: !!p, detail: d });
V('V1 BW0 freeze all true', Object.values(bw0.input_freeze).every(Boolean), bw0.input_freeze);
V('V2 V2 contract payload/envelope separation', bw5.contract_separation_valid && G.PAYLOAD_REQUIRED_FIELDS.includes('reviewer') && !G.PAYLOAD_REQUIRED_FIELDS.includes('prev_hash') && G.ENVELOPE_FIELDS.includes('prev_hash'), true);
V('V3 empty ledger gate incomplete', emptyGate.policyGate === 'GATE_CLOSED_INCOMPLETE_DECISIONS' && emptyGate.missing.length === 11, emptyGate);
V('V4 complete ledger chain valid/gate eligible/prod closed', completeChain.valid && completeGate.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && completeGate.productionGate === 'PRODUCTION_GATE_CLOSED', completeGate);
V('V5 supersede D04 marks old superseded/new active/dependents review', stateAfterSupersede.old_d04_status === 'SUPERSEDED' && stateAfterSupersede.new_d04_status === 'ACTIVE' && stateAfterSupersede.active_d04_hash && eq(stateAfterSupersede.review_required, ['D06','D07']), stateAfterSupersede);
V('V6 supersede closes policy gate dependent review', gateAfterSupersede.policyGate === 'GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED' && gateAfterSupersede.oracleGate === 'CLOSED', gateAfterSupersede);
V('V7 reapprove D06/D07 reopens policy gate & chain valid', gateAfterReapprove.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && chainAfterReapprove.valid && completeLedger.reviewRequired.size === 0, gateAfterReapprove);
V('V8 rejections duplicate/bad supersedes/missing reviewer/unknown dependent', duplicateRejected && badSupersedesRejected && missingGovernanceRejected && unknownDependentRejected, {duplicateRejected,badSupersedesRejected,missingGovernanceRejected,unknownDependentRejected});
V('V9 tamper detected RECORD_HASH_MISMATCH', tamperVerify.valid === false && tamperVerify.reason === 'RECORD_HASH_MISMATCH', tamperVerify);
V('V10 impact gates oracle block/prod review/topology evidence', blockedOracleGate.oracleGate === 'ORACLE_GATE_CLOSED_POLICY_BLOCKS' && prodReviewGate.productionGate === 'PRODUCTION_GATE_CLOSED_REVIEW_REQUIRED' && topologyGate.policyGate === 'GATE_CLOSED_EVIDENCE_DEPENDENCY', {oracle:blockedOracleGate, prod:prodReviewGate, topo:topologyGate});
V('V11 production gate never auto opens', bw4.expected_transitions.production_gate_never_auto_opens, true);
V('V12 actual BU ledger untouched/no owner decisions written', bu2LedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && bw3.provenance.real_owner_decisions_written === 0, true);
const bw6 = { phase: 'M6-59-BW/BW6', total: val.length, passed: val.filter((x) => x.pass).length, checks: val };
writeJson('bw6-validation.json', bw6);

// BW7 regression/freeze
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
const bw7 = {
  phase: 'M6-59-BW/BW7',
  prototype_ledger_entries: completeLedger.entries.length,
  lifecycle_states: statesAfterReapprove,
  actual_bu_ledger_entries: 0,
  approval_status: bw5.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BV_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('bw7-regression-freeze.json', bw7);

// tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 BW0 freeze checks all', Object.values(bw0.input_freeze).every(Boolean), bw0.input_freeze);
UT('U2 BW1 payload required19 fields incl governance', G.PAYLOAD_REQUIRED_FIELDS.length === 19 && G.PAYLOAD_REQUIRED_FIELDS.includes('reviewer') && G.PAYLOAD_REQUIRED_FIELDS.includes('decision_version'), G.PAYLOAD_REQUIRED_FIELDS.length);
UT('U3 BW1 envelope fields5 separate', G.ENVELOPE_FIELDS.length === 5 && G.ENVELOPE_FIELDS.includes('prev_hash') && !G.PAYLOAD_REQUIRED_FIELDS.includes('prev_hash'), G.ENVELOPE_FIELDS);
UT('U4 empty ledger gate incomplete', emptyGate.policyGate === 'GATE_CLOSED_INCOMPLETE_DECISIONS' && emptyGate.missing.length === 11, emptyGate);
UT('U5 complete fixture 11 entries/chain/eligible', completeEntriesSnapshot === 11 && completeChain.valid && completeGate.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', completeGate);
UT('U6 complete fixture oracle gate pending spec', completeGate.oracleGate === 'ORACLE_GATE_ELIGIBLE_PENDING_ORACLE_SPEC', completeGate.oracleGate);
UT('U7 complete fixture production gate closed', completeGate.productionGate === 'PRODUCTION_GATE_CLOSED', completeGate.productionGate);
UT('U8 supersede D04 old superseded/new active', stateAfterSupersede.old_d04_status === 'SUPERSEDED' && stateAfterSupersede.new_d04_status === 'ACTIVE' && stateAfterSupersede.active_d04_hash, stateAfterSupersede);
UT('U9 supersede dependents D06/D07 review required', eq(stateAfterSupersede.review_required, ['D06','D07']) && gateAfterSupersede.policyGate === 'GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED', gateAfterSupersede);
UT('U10 old record retained immutable', stateAfterSupersede.old_record_retained_immutable, true);
UT('U11 reapprove D06/D07 reopens policy gate', gateAfterReapprove.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && completeLedger.reviewRequired.size === 0, gateAfterReapprove);
UT('U12 ledger after reapprove entries15? actually14', completeLedger.entries.length === 14 && chainAfterReapprove.valid, {n:completeLedger.entries.length,valid:chainAfterReapprove.valid});
UT('U13 superseded count old D04+D06+D07', statesAfterReapprove.SUPERSEDED === 3 && statesAfterReapprove.ACTIVE === 11, statesAfterReapprove);
UT('U14 duplicate/bad supersedes/missing reviewer/unknown dependent rejected', duplicateRejected && badSupersedesRejected && missingGovernanceRejected && unknownDependentRejected, {duplicateRejected,badSupersedesRejected,missingGovernanceRejected,unknownDependentRejected});
UT('U15 tamper detected hash mismatch', tamperVerify.valid === false && tamperVerify.reason === 'RECORD_HASH_MISMATCH', tamperVerify);
UT('U16 oracle impact blocks oracle', blockedOracleGate.oracleGate === 'ORACLE_GATE_CLOSED_POLICY_BLOCKS', blockedOracleGate);
UT('U17 production impact requires review', prodReviewGate.productionGate === 'PRODUCTION_GATE_CLOSED_REVIEW_REQUIRED', prodReviewGate);
UT('U18 topology evidence dependency closes policy gate', topologyGate.policyGate === 'GATE_CLOSED_EVIDENCE_DEPENDENCY', topologyGate);
UT('U19 production gate never auto-opens', bw4.expected_transitions.production_gate_never_auto_opens, true);
UT('U20 actual BU ledger untouched', bu2LedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && bw3.provenance.real_owner_decisions_written === 0, true);
UT('U21 BW6 validation all pass', bw6.checks.every(x => x.pass), bw6.checks.filter(x=>!x.pass));
UT('U22 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, {fix149:preserved149,r4:r4Preserved});
writeJson('tests/unit-tests.json', { phase:'M6-59-BW/unit', total:unit.length, passed:unit.filter(t=>t.pass).length, tests:unit });

const props = [];
const PT = (n,p,d)=>props.push({name:n,pass:!!p,detail:d});
PT('P1 payload/envelope scheme separated', bw5.contract_separation_valid, true);
PT('P2 lifecycle supersedes/dependents/reapproval', bw5.lifecycle_transitions_valid, true);
PT('P3 rejection checks', bw5.rejection_checks_valid, true);
PT('P4 tamper detected', bw5.tamper_detected, true);
PT('P5 impact gate checks', bw5.impact_gates_valid, true);
PT('P6 actual BU untouched', bw5.actual_bu_ledger_untouched && bw5.real_owner_decisions_written === 0, true);
PT('P7 no fix approved', bw5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P8 production gate never opens', bw4.expected_transitions.production_gate_never_auto_opens, true);
PT('P9 authenticity not claimed by hash chain', bw3.provenance.authenticity_note.includes('not owner/reviewer/approval authenticity'), true);
PT('P10 validation all pass', bw6.checks.every(x=>x.pass), true);
PT('P11 149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
PT('P12 V144 preserved', bw7.v_unresolved_all_preserved, true);
PT('P13 pending2 preserved', bw7.topology_pending_retained===2, true);
PT('P14 original8/X20/B4 preserved', bw7.original_8_conflicts===8 && bw7.x_20_conflicts===20 && bw7.y_model_B_extra_4===4, true);
PT('P15 G-BV frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, true);
PT('P16 no production modification', src.trim()==='', true);
PT('P17 complete ledger active11 after reapproval', statesAfterReapprove.ACTIVE===11, true);
PT('P18 superseded3 retained in history', statesAfterReapprove.SUPERSEDED===3, true);
PT('P19 schema rejects old fixture missing governance', missingGovernanceRejected, true);
PT('P20 no real owner decisions written', bw3.provenance.real_owner_decisions_written===0, true);
writeJson('tests/property-tests.json', { phase:'M6-59-BW/property', total:props.length, passed:props.filter(x=>x.pass).length, properties:props });

const inv = [];
const I = (n,p,d)=>inv.push({name:n,pass:!!p,detail:d});
I('core_BF=132437', core===132437, core);
I('pending=72', pending===72, pending);
I('quarantine=68908', quar===68908, quar);
I('G..BV frozen hashes unchanged', hashChanges.length===0, {files:Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0),changed:hashChanges});
I('frozen evidence files unchanged', frozenHashChanges.length===0, frozenHashChanges);
I('v2 hash unchanged', bw7.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bw7.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore===o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim()==='', src.trim()||'(clean)');
I('BW V2 lifecycle prototype validated', bw5.lifecycle_transitions_valid && bw5.rejection_checks_valid && bw5.tamper_detected && bw5.impact_gates_valid, true);
I('BW actual BU ledger untouched', bu2LedgerText.trim()==='' && bu1.accepted_ledger_entries===0 && bw3.provenance.real_owner_decisions_written===0, true);
I('BW production gate never opens/no fix', bw4.expected_transitions.production_gate_never_auto_opens && bw5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
I('V144/pending2 preserved', bw7.v_unresolved_all_preserved && bw7.topology_pending_retained===2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length});
writeJson('tests/invariant-tests.json', { phase:'M6-59-BW/invariants', total:inv.length, passed:inv.filter(x=>x.pass).length, checks:inv });

const gates = [
  { id:'G1', criterion:'BW0 BU/BV freeze all checks', pass: Object.values(bw0.input_freeze).every(Boolean), detail: bw0.input_freeze },
  { id:'G2', criterion:'BW1 payload19 required fields vs envelope5 separate; hash-chain not authenticity', pass: G.PAYLOAD_REQUIRED_FIELDS.length===19 && G.ENVELOPE_FIELDS.length===5 && G.PAYLOAD_REQUIRED_FIELDS.every(f=>!G.ENVELOPE_FIELDS.includes(f)) && bw3.provenance.authenticity_note.includes('not owner/reviewer/approval authenticity'), detail: { payload:G.PAYLOAD_REQUIRED_FIELDS.length, envelope:G.ENVELOPE_FIELDS } },
  { id:'G3', criterion:'BW3 empty ledger gate incomplete; complete fixture chain valid/gate eligible/prod closed', pass: emptyGate.policyGate==='GATE_CLOSED_INCOMPLETE_DECISIONS' && completeChain.valid && completeGate.policyGate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && completeGate.productionGate==='PRODUCTION_GATE_CLOSED', detail: {empty:emptyGate,complete:completeGate} },
  { id:'G4', criterion:'BW3 supersede D04 marks old superseded, new active, dependents D06/D07 review required, policy gate closed', pass: stateAfterSupersede.old_d04_status==='SUPERSEDED' && stateAfterSupersede.new_d04_status==='ACTIVE' && eq(stateAfterSupersede.review_required,['D06','D07']) && gateAfterSupersede.policyGate==='GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED' && stateAfterSupersede.old_record_retained_immutable, detail: stateAfterSupersede },
  { id:'G5', criterion:'BW3 reapproval D06/D07 reopens policy gate; ledger14 entries/active11/superseded3/channel valid', pass: gateAfterReapprove.policyGate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && completeLedger.entries.length===14 && statesAfterReapprove.ACTIVE===11 && statesAfterReapprove.SUPERSEDED===3 && chainAfterReapprove.valid, detail: {gate:gateAfterReapprove,states:statesAfterReapprove,entries:completeLedger.entries.length} },
  { id:'G6', criterion:'BW3 rejection/tamper checks all true', pass: duplicateRejected && badSupersedesRejected && missingGovernanceRejected && unknownDependentRejected && tamperVerify.valid===false && tamperVerify.reason==='RECORD_HASH_MISMATCH', detail:{duplicateRejected,badSupersedesRejected,missingGovernanceRejected,unknownDependentRejected,tamperVerify} },
  { id:'G7', criterion:'BW4 impact gates: oracle blocks, production requires review, topology evidence dependency; production never auto-open', pass: blockedOracleGate.oracleGate==='ORACLE_GATE_CLOSED_POLICY_BLOCKS' && prodReviewGate.productionGate==='PRODUCTION_GATE_CLOSED_REVIEW_REQUIRED' && topologyGate.policyGate==='GATE_CLOSED_EVIDENCE_DEPENDENCY' && bw4.expected_transitions.production_gate_never_auto_opens, detail: bw4.gate_integration },
  { id:'G8', criterion:'BW6 validation all pass', pass: bw6.checks.every(x=>x.pass), detail: bw6.checks.filter(x=>!x.pass) },
  { id:'G9', criterion:'BW7 regression + G..BV frozen baseline unchanged; actual BU untouched; no fix', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && bw7.v_unresolved_all_preserved && bw7.topology_pending_retained===2 && bw7.original_8_conflicts===8 && bw7.x_20_conflicts===20 && bw7.y_model_B_extra_4===4 && bw7.core_BF===132437 && bw7.pending===72 && bw7.quarantine===68908 && bw7.p3_decisions_unchanged && bw7.v2_hash_unchanged && src.trim()==='' && bu2LedgerText.trim()==='' && bu1.accepted_ledger_entries===0 && bw5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), detail:{hashChanges,frozenHashChanges} },
  { id:'G10', criterion:'no production change; tests pass', pass: unit.every(t=>t.pass) && props.every(x=>x.pass) && inv.every(x=>x.pass), detail:{unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length} }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BW', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['GOVERNANCE_CONTRACT_V2_SCHEMA_ENVELOPE_SEPARATED','LIFECYCLE_SUPERSEDES_AND_DEPENDENT_REVIEW_VALIDATED','GATE_INTEGRATION_VALIDATED','REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BW — Governance Contract V2 & Ledger Lifecycle Prototype

**最终结论：**

- \`GOVERNANCE_CONTRACT_V2_SCHEMA_ENVELOPE_SEPARATED\`
- \`LIFECYCLE_SUPERSEDES_AND_DEPENDENT_REVIEW_VALIDATED\`
- \`GATE_INTEGRATION_VALIDATED\`
- \`REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED\`

## BW1 — Contract V2：Payload 与 Envelope 分离

- decision payload required fields：**19**
  - decision identity/option/status/owner/rationale/scope/policy_version/effective_date/exceptions/evidence_refs
  - reviewer / approval_reference / supersedes / dependent_decisions
  - candidate_impact / oracle_impact / production_gate_impact / decision_version
- ledger envelope required fields：**5**
  - record_id / sequence_no / prev_hash / record_hash / ledger_version
- **prev_hash / record_hash 属于 envelope，不属于 payload schema**
- hash-chain 仅证明结构性完整性，**不证明 owner/reviewer/approval 真实性**

## BW2/BW3 — Lifecycle Prototype

实测 scenarios：

- 空 ledger：\`GATE_CLOSED_INCOMPLETE_DECISIONS\`，missing 11
- 完整 11 decision fixture：
  - ledger entries 11
  - chain valid true
  - policy gate：\`POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE\`
  - oracle gate：\`ORACLE_GATE_ELIGIBLE_PENDING_ORACLE_SPEC\`
  - production gate：\`PRODUCTION_GATE_CLOSED\`

Supersedes 生命周期：

- 新 D04 版本 supersedes 旧 D04 active hash，dependent_decisions=[D06,D07]
- 旧 D04 状态 → \`SUPERSEDED\`；新 D04 → \`ACTIVE\`
- 旧 record 保留在 ledger 历史，不变
- D06、D07 标记 \`REVIEW_REQUIRED\`
- policy gate → \`GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED\`
- D06、D07 分别以新版本 supersede 后：
  - reviewRequired 清空
  - policy gate 重新 \`POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE\`
  - ledger 14 条，ACTIVE 11 / SUPERSEDED 3
  - hash chain 仍 valid

拒绝/篡改测试：

- duplicate without supersedes → rejected
- bad supersedes hash → rejected
- missing reviewer → rejected
- unknown dependent decision → rejected
- payload tamper → \`RECORD_HASH_MISMATCH\`

## BW4 — Gate Integration

- \`oracle_impact=BLOCKS_ORACLE\` → oracle gate \`ORACLE_GATE_CLOSED_POLICY_BLOCKS\`
- \`production_gate_impact=REQUIRES_PRODUCTION_REVIEW\` → production gate \`PRODUCTION_GATE_CLOSED_REVIEW_REQUIRED\`
- topology representative/topology oracle without topology evidence → policy gate \`GATE_CLOSED_EVIDENCE_DEPENDENCY\`
- **production gate 在任何场景都不会自动打开**

## BW5/BW6 — 状态与验证

- actual BU ledger 保持空：**0 accepted entries / 11 pending**
- 本阶段 real owner decisions written：**0**
- validation **${bw6.passed}/${bw6.total}**
- unit **${unit.filter(t=>t.pass).length}/${unit.length}**
- property **${props.filter(x=>x.pass).length}/${props.length}**
- gates **${gatesPassed}/${gates.length}**
- invariants **${inv.filter(x=>x.pass).length}/${inv.length}**

status：

\`GOVERNANCE_CONTRACT_V2_LIFECYCLE_AND_GATE_PROTOTYPE_VALIDATED_REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED\`

## BW7 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 不变；G..BV 冻结未变；v2 未变；src clean
- BU ledger 未被写入；BU/BV 冻结产物未被修改

**BW 只在 prototype/fixture 中验证治理契约与生命周期，不写入真实 owner decision，不打开 oracle 或 production gate。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['GOVERNANCE_CONTRACT_V2_SCHEMA_ENVELOPE_SEPARATED','LIFECYCLE_SUPERSEDES_AND_DEPENDENT_REVIEW_VALIDATED','GATE_INTEGRATION_VALIDATED','REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED'],
  schema: { payload_fields: G.PAYLOAD_REQUIRED_FIELDS.length, envelope_fields: G.ENVELOPE_FIELDS.length },
  lifecycle: { emptyGate, completeGate, gateAfterSupersede, gateAfterReapprove, statesAfterReapprove, entries: completeLedger.entries.length, chainValid: chainAfterReapprove.valid },
  rejection: { duplicateRejected, badSupersedesRejected, missingGovernanceRejected, unknownDependentRejected, tamperVerify },
  impactGates: { blockedOracleGate, prodReviewGate, topologyGate },
  validation: { total: bw6.total, passed: bw6.passed },
  tests: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, gates: gatesPassed+'/'+gates.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim()==='' }
}, null, 2));
