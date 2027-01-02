'use strict';
const crypto = require('crypto');
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
function stableStringify(obj) {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return '[' + obj.map(stableStringify).join(',') + ']';
  return '{' + Object.keys(obj).sort().map((k) => JSON.stringify(k) + ':' + stableStringify(obj[k])).join(',') + '}';
}
const PAYLOAD_REQUIRED_FIELDS = [
  'decision_id', 'requirement_id', 'selected_option_id', 'decision_status', 'owner', 'rationale', 'scope',
  'policy_version', 'effective_date', 'exceptions', 'evidence_refs', 'reviewer', 'approval_reference',
  'supersedes', 'dependent_decisions', 'candidate_impact', 'oracle_impact', 'production_gate_impact', 'decision_version'
];
const ENVELOPE_FIELDS = ['record_id', 'sequence_no', 'prev_hash', 'record_hash', 'ledger_version'];
const ORACLE_IMPACTS = ['NONE', 'REQUIRES_ORACLE_SPEC', 'REQUIRES_ORACLE_VALIDATION', 'BLOCKS_ORACLE'];
const PRODUCTION_IMPACTS = ['NONE', 'POLICY_ONLY', 'REQUIRES_PRODUCTION_REVIEW'];
const CONFLICT_RULES = [
  { id: 'CF-01', level: 'HARD_CONFLICT', condition: (d) => d.D01 === 'EPSILON_LOCAL_NONTRANSITIVE_AS_IS' && ['PERMUTATION_INVARIANT', 'TREE_SHAPE_INVARIANT_AND_PERMUTATION_INVARIANT'].includes(d.D05) },
  { id: 'CF-02', level: 'HARD_CONFLICT', condition: (d) => d.D04 === 'CURRENT_FIRST_AVL_PATH' && d.D05 !== 'FIXED_PRODUCTION_ORDER_ONLY' },
  { id: 'CF-03', level: 'HARD_CONFLICT', condition: (d) => d.D03 === 'TOPOLOGY_BOUNDARY_VERTEX' && !['TOPOLOGY_ORACLE_ONLY', 'COMBINED_GEOMETRY_AND_TOPOLOGY_ORACLE'].includes(d.D07) },
  { id: 'CF-04', level: 'HARD_CONFLICT', condition: (d) => d.D04 === 'FAIL_CLOSED_RETAIN_BOTH' && !['FAIL_CLOSED_RETAIN_BOTH', 'QUARANTINE_PENDING_POLICY'].includes(d.D08) },
  { id: 'CF-05', level: 'HARD_CONFLICT', condition: (d) => ['ENDPOINT_PROVENANCE', 'INTERSECTION_PROVENANCE'].includes(d.D03) && d.D07 === 'GEOMETRY_ORACLE_ONLY' },
  { id: 'CF-06', level: 'HARD_CONFLICT', condition: (d) => d.D01 === 'TRANSITIVE_CLOSURE_OR_SNAP_CLUSTER' && d.D04 === 'CURRENT_FIRST_AVL_PATH' }
];
function validatePayload(rec, decisionDefs) {
  const errs = [];
  const def = decisionDefs.find((d) => d.id === rec.decision_id);
  if (!def) errs.push('unknown_decision_id');
  if (rec.decision_status === 'ACCEPTED_OWNER_DECISION') {
    if (!def || !def.options.includes(rec.selected_option_id)) errs.push('selected_option_not_allowed');
    for (const f of ['owner', 'rationale', 'scope', 'policy_version', 'effective_date']) if (rec[f] === null || rec[f] === undefined || rec[f] === '') errs.push('missing_' + f);
    if (!Array.isArray(rec.exceptions)) errs.push('exceptions_must_be_array');
    if (!Array.isArray(rec.evidence_refs)) errs.push('evidence_refs_must_be_array');
    const reviewerOk = (typeof rec.reviewer === 'string' && rec.reviewer.trim() !== '') || (Array.isArray(rec.reviewer) && rec.reviewer.length > 0 && rec.reviewer.every((x) => typeof x === 'string' && x.trim() !== ''));
    if (!reviewerOk) errs.push('missing_reviewer');
    if (typeof rec.approval_reference !== 'string' || rec.approval_reference.trim() === '') errs.push('missing_approval_reference');
    if (!(rec.supersedes === null || (typeof rec.supersedes === 'string' && rec.supersedes.trim() !== ''))) errs.push('invalid_supersedes');
    if (!Array.isArray(rec.dependent_decisions) || rec.dependent_decisions.some((x) => !decisionDefs.some((d) => d.id === x))) errs.push('invalid_dependent_decisions');
    if (typeof rec.candidate_impact !== 'string' || rec.candidate_impact.trim() === '') errs.push('missing_candidate_impact');
    if (!ORACLE_IMPACTS.includes(rec.oracle_impact)) errs.push('invalid_oracle_impact');
    if (!PRODUCTION_IMPACTS.includes(rec.production_gate_impact)) errs.push('invalid_production_gate_impact');
    if (typeof rec.decision_version !== 'string' || rec.decision_version.trim() === '') errs.push('missing_decision_version');
  } else if (rec.decision_status === 'PENDING_POLICY_OWNER_DECISION') {
    if (rec.selected_option_id !== null || rec.owner !== null || rec.rationale !== null || rec.scope !== null || rec.policy_version !== null || rec.effective_date !== null || rec.reviewer !== null || rec.approval_reference !== null || rec.candidate_impact !== null) errs.push('pending_record_has_decision_fields');
    if (rec.supersedes !== null || !Array.isArray(rec.dependent_decisions) || rec.dependent_decisions.length !== 0) errs.push('pending_has_lifecycle_fields');
    if (rec.agent_default !== null || rec.agent_choice !== null) errs.push('pending_record_has_agent_choice');
  } else errs.push('unknown_decision_status');
  return errs;
}
class LedgerLifecycle {
  constructor(decisionDefs) {
    this.decisionDefs = decisionDefs;
    this.entries = [];
    this.active = new Map();
    this.states = new Map();
    this.reviewRequired = new Set();
  }
  append(payload) {
    const errs = validatePayload(payload, this.decisionDefs);
    if (errs.length) throw new Error('PAYLOAD_SCHEMA_ERROR: ' + errs.join(','));
    const prevActive = this.active.get(payload.decision_id);
    if (prevActive) {
      if (payload.decision_version === prevActive.payload.decision_version) throw new Error('DUPLICATE_DECISION_VERSION');
      if (payload.supersedes !== prevActive.record_hash) throw new Error('SUPERSEDES_MUST_EQUAL_ACTIVE_RECORD_HASH');
    } else if (payload.supersedes !== null) {
      throw new Error('FIRST_VERSION_SUPERSEDES_MUST_BE_NULL');
    }
    const seq = this.entries.length + 1;
    const prevHash = this.entries.length ? this.entries[this.entries.length - 1].record_hash : 'GENESIS';
    const envelope = { record_id: 'R-' + String(seq).padStart(4, '0'), sequence_no: seq, prev_hash: prevHash, ledger_version: 'V2' };
    const record = { ...envelope, payload: JSON.parse(JSON.stringify(payload)) };
    record.record_hash = sha256(stableStringify({ envelope, payload: record.payload }));
    this.entries.push(record);
    this.states.set(record.record_hash, { status: 'ACTIVE', decision_id: payload.decision_id, decision_version: payload.decision_version });
    if (prevActive) {
      this.states.set(prevActive.record_hash, { status: 'SUPERSEDED', decision_id: payload.decision_id, decision_version: prevActive.payload.decision_version });
      const dependents = new Set([...(prevActive.payload.dependent_decisions || []), ...(payload.dependent_decisions || [])]);
      for (const dep of dependents) {
        if (dep !== payload.decision_id && this.active.has(dep)) this.reviewRequired.add(dep);
      }
    }
    this.active.set(payload.decision_id, record);
    this.reviewRequired.delete(payload.decision_id);
    return record;
  }
  verifyChain() {
    let prev = 'GENESIS';
    for (let i = 0; i < this.entries.length; i++) {
      const r = this.entries[i];
      if (r.sequence_no !== i + 1 || r.prev_hash !== prev) return { valid: false, at: i, reason: 'PREV_HASH_OR_SEQUENCE_MISMATCH' };
      const { record_hash, ...withoutHash } = r;
      const expected = sha256(stableStringify({ envelope: { record_id: r.record_id, sequence_no: r.sequence_no, prev_hash: r.prev_hash, ledger_version: r.ledger_version }, payload: r.payload }));
      if (expected !== record_hash) return { valid: false, at: i, reason: 'RECORD_HASH_MISMATCH' };
      prev = record_hash;
    }
    return { valid: true, entries: this.entries.length };
  }
  evaluateGate() {
    const missing = this.decisionDefs.map((d) => d.id).filter((id) => !this.active.has(id));
    if (missing.length) return { policyGate: 'GATE_CLOSED_INCOMPLETE_DECISIONS', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', missing, reviewRequired: [...this.reviewRequired] };
    if (this.reviewRequired.size) return { policyGate: 'GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', missing: [], reviewRequired: [...this.reviewRequired] };
    const selected = {};
    for (const [id, r] of this.active) selected[id] = r.payload.selected_option_id;
    const conflicts = CONFLICT_RULES.filter((r) => r.condition(selected)).map((r) => r.id);
    if (conflicts.length) return { policyGate: 'GATE_CLOSED_CONFLICT_DETECTED', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', missing, reviewRequired: [], conflicts };
    if (selected.D03 === 'TOPOLOGY_BOUNDARY_VERTEX' || ['TOPOLOGY_ORACLE_ONLY', 'COMBINED_GEOMETRY_AND_TOPOLOGY_ORACLE'].includes(selected.D07)) return { policyGate: 'GATE_CLOSED_EVIDENCE_DEPENDENCY', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', missing, reviewRequired: [], evidenceDependency: 'ED-01' };
    const activePayloads = [...this.active.values()].map((r) => r.payload);
    const oracleBlocked = activePayloads.some((p) => p.oracle_impact === 'BLOCKS_ORACLE');
    const oracleGate = oracleBlocked ? 'ORACLE_GATE_CLOSED_POLICY_BLOCKS' : 'ORACLE_GATE_ELIGIBLE_PENDING_ORACLE_SPEC';
    const prodReview = activePayloads.some((p) => p.production_gate_impact === 'REQUIRES_PRODUCTION_REVIEW');
    const productionGate = prodReview ? 'PRODUCTION_GATE_CLOSED_REVIEW_REQUIRED' : 'PRODUCTION_GATE_CLOSED';
    return { policyGate: 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', oracleGate, productionGate, missing: [], reviewRequired: [] };
  }
}
module.exports = { PAYLOAD_REQUIRED_FIELDS, ENVELOPE_FIELDS, ORACLE_IMPACTS, PRODUCTION_IMPACTS, CONFLICT_RULES, validatePayload, LedgerLifecycle, stableStringify, sha256 };
