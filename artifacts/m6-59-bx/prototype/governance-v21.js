'use strict';
const crypto = require('crypto');
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
function stableStringify(obj) {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return '[' + obj.map(stableStringify).join(',') + ']';
  return '{' + Object.keys(obj).sort().map((k) => JSON.stringify(k) + ':' + stableStringify(obj[k])).join(',') + '}';
}
const BASE = require('../../m6-59-bw/prototype/governance-v2.js');
const PAYLOAD_REQUIRED_FIELDS = BASE.PAYLOAD_REQUIRED_FIELDS.concat(['depends_on']);
const ENVELOPE_FIELDS = BASE.ENVELOPE_FIELDS;
const ORACLE_IMPACTS = BASE.ORACLE_IMPACTS;
const PRODUCTION_IMPACTS = BASE.PRODUCTION_IMPACTS;
const CONFLICT_RULES = BASE.CONFLICT_RULES;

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
    if (!Array.isArray(rec.depends_on)) errs.push('depends_on_must_be_array');
    else {
      const seen = new Set();
      for (const pin of rec.depends_on) {
        if (!pin || typeof pin !== 'object' || !pin.decision_id || !pin.record_hash || !pin.decision_version) { errs.push('invalid_depends_on_entry'); continue; }
        if (!decisionDefs.some((d) => d.id === pin.decision_id) || pin.decision_id === rec.decision_id) errs.push('invalid_depends_on_decision');
        if (seen.has(pin.decision_id)) errs.push('duplicate_depends_on_decision');
        seen.add(pin.decision_id);
      }
    }
    if (typeof rec.candidate_impact !== 'string' || rec.candidate_impact.trim() === '') errs.push('missing_candidate_impact');
    if (!ORACLE_IMPACTS.includes(rec.oracle_impact)) errs.push('invalid_oracle_impact');
    if (!PRODUCTION_IMPACTS.includes(rec.production_gate_impact)) errs.push('invalid_production_gate_impact');
    if (typeof rec.decision_version !== 'string' || rec.decision_version.trim() === '') errs.push('missing_decision_version');
  } else if (rec.decision_status === 'PENDING_POLICY_OWNER_DECISION') {
    if (rec.selected_option_id !== null || rec.owner !== null || rec.rationale !== null || rec.scope !== null || rec.policy_version !== null || rec.effective_date !== null || rec.reviewer !== null || rec.approval_reference !== null || rec.candidate_impact !== null) errs.push('pending_record_has_decision_fields');
    if (rec.supersedes !== null || !Array.isArray(rec.dependent_decisions) || rec.dependent_decisions.length !== 0 || !Array.isArray(rec.depends_on) || rec.depends_on.length !== 0) errs.push('pending_has_lifecycle_fields');
    if (rec.agent_default !== null || rec.agent_choice !== null) errs.push('pending_record_has_agent_choice');
  } else errs.push('unknown_decision_status');
  return errs;
}
function verifyChain(entries) {
  let prev = 'GENESIS';
  for (let i = 0; i < entries.length; i++) {
    const r = entries[i];
    if (r.sequence_no !== i + 1 || r.prev_hash !== prev) return { valid: false, at: i, reason: 'PREV_HASH_OR_SEQUENCE_MISMATCH' };
    const expected = sha256(stableStringify({ envelope: { record_id: r.record_id, sequence_no: r.sequence_no, prev_hash: r.prev_hash, ledger_version: r.ledger_version }, payload: r.payload }));
    if (expected !== r.record_hash) return { valid: false, at: i, reason: 'RECORD_HASH_MISMATCH' };
    prev = r.record_hash;
  }
  return { valid: true, entries: entries.length };
}
function replayLedger(entries, decisionDefs) {
  const chain = verifyChain(entries);
  if (!chain.valid) return { chainValid: false, chainError: chain, active: new Map(), states: new Map(), reviewRequired: new Set() };
  const active = new Map();
  const states = new Map();
  for (const r of entries) {
    const p = r.payload;
    const errs = validatePayload(p, decisionDefs);
    if (errs.length) return { chainValid: false, chainError: { reason: 'PAYLOAD_SCHEMA_ERROR', errors: errs, record_hash: r.record_hash }, active: new Map(), states: new Map(), reviewRequired: new Set() };
    const prev = active.get(p.decision_id);
    if (prev) states.set(prev.record_hash, { status: 'SUPERSEDED', decision_id: p.decision_id, decision_version: prev.payload.decision_version });
    else if (p.supersedes !== null) return { chainValid: false, chainError: { reason: 'FIRST_VERSION_SUPERSEDES_MUST_BE_NULL', record_hash: r.record_hash }, active: new Map(), states: new Map(), reviewRequired: new Set() };
    if (prev && (p.supersedes !== prev.record_hash || p.decision_version === prev.payload.decision_version)) return { chainValid: false, chainError: { reason: 'SUPERSEDES_OR_VERSION_MISMATCH', record_hash: r.record_hash }, active: new Map(), states: new Map(), reviewRequired: new Set() };
    active.set(p.decision_id, r);
    states.set(r.record_hash, { status: 'ACTIVE', decision_id: p.decision_id, decision_version: p.decision_version });
  }
  // deterministic stale fixed point from immutable active records
  const reviewRequired = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const [id, rec] of active) {
      if (reviewRequired.has(id)) continue;
      let stale = false;
      for (const pin of rec.payload.depends_on || []) {
        const tgt = active.get(pin.decision_id);
        if (!tgt || tgt.record_hash !== pin.record_hash || tgt.payload.decision_version !== pin.decision_version || reviewRequired.has(pin.decision_id)) { stale = true; break; }
      }
      if (stale) { reviewRequired.add(id); changed = true; }
    }
  }
  return { chainValid: true, active, states, reviewRequired };
}
class LedgerLifecycleV21 {
  constructor(decisionDefs) { this.decisionDefs = decisionDefs; this.entries = []; }
  state() { return replayLedger(this.entries, this.decisionDefs); }
  append(payload) {
    const errs = validatePayload(payload, this.decisionDefs);
    if (errs.length) throw new Error('PAYLOAD_SCHEMA_ERROR: ' + errs.join(','));
    const state = this.state();
    if (!state.chainValid) throw new Error('LEDGER_CHAIN_INVALID: ' + state.chainError.reason);
    for (const pin of payload.depends_on || []) {
      const tgt = state.active.get(pin.decision_id);
      if (!tgt || tgt.record_hash !== pin.record_hash || tgt.payload.decision_version !== pin.decision_version) throw new Error('DEPENDENCY_VERSION_MISMATCH: ' + pin.decision_id);
      if (state.reviewRequired.has(pin.decision_id)) throw new Error('DEPENDENCY_TARGET_STALE: ' + pin.decision_id);
    }
    const prevActive = state.active.get(payload.decision_id);
    if (prevActive) {
      if (payload.decision_version === prevActive.payload.decision_version) throw new Error('DUPLICATE_DECISION_VERSION');
      if (payload.supersedes !== prevActive.record_hash) throw new Error('SUPERSEDES_MUST_EQUAL_ACTIVE_RECORD_HASH');
    } else if (payload.supersedes !== null) throw new Error('FIRST_VERSION_SUPERSEDES_MUST_BE_NULL');
    const seq = this.entries.length + 1;
    const prevHash = this.entries.length ? this.entries[this.entries.length - 1].record_hash : 'GENESIS';
    const envelope = { record_id: 'R-' + String(seq).padStart(4, '0'), sequence_no: seq, prev_hash: prevHash, ledger_version: 'V2.1' };
    const record = { ...envelope, payload: JSON.parse(JSON.stringify(payload)) };
    record.record_hash = sha256(stableStringify({ envelope, payload: record.payload }));
    this.entries.push(record);
    return record;
  }
  evaluateGate() {
    const state = this.state();
    if (!state.chainValid) return { policyGate: 'GATE_CLOSED_LEDGER_INVALID', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', ledgerValid: false };
    const missing = this.decisionDefs.map((d) => d.id).filter((id) => !state.active.has(id));
    if (missing.length) return { policyGate: 'GATE_CLOSED_INCOMPLETE_DECISIONS', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', missing, reviewRequired: [...state.reviewRequired] };
    if (state.reviewRequired.size) return { policyGate: 'GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', missing: [], reviewRequired: [...state.reviewRequired] };
    const selected = {};
    for (const [id, r] of state.active) selected[id] = r.payload.selected_option_id;
    const conflicts = CONFLICT_RULES.filter((r) => r.condition(selected)).map((r) => r.id);
    if (conflicts.length) return { policyGate: 'GATE_CLOSED_CONFLICT_DETECTED', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', conflicts };
    if (selected.D03 === 'TOPOLOGY_BOUNDARY_VERTEX' || ['TOPOLOGY_ORACLE_ONLY', 'COMBINED_GEOMETRY_AND_TOPOLOGY_ORACLE'].includes(selected.D07)) return { policyGate: 'GATE_CLOSED_EVIDENCE_DEPENDENCY', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', evidenceDependency: 'ED-01' };
    const payloads = [...state.active.values()].map((r) => r.payload);
    const oracleGate = payloads.some((p) => p.oracle_impact === 'BLOCKS_ORACLE') ? 'ORACLE_GATE_CLOSED_POLICY_BLOCKS' : 'ORACLE_GATE_ELIGIBLE_PENDING_ORACLE_SPEC';
    const productionGate = payloads.some((p) => p.production_gate_impact === 'REQUIRES_PRODUCTION_REVIEW') ? 'PRODUCTION_GATE_CLOSED_REVIEW_REQUIRED' : 'PRODUCTION_GATE_CLOSED';
    return { policyGate: 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', oracleGate, productionGate, missing: [], reviewRequired: [] };
  }
}
module.exports = { PAYLOAD_REQUIRED_FIELDS, ENVELOPE_FIELDS, validatePayload, verifyChain, replayLedger, LedgerLifecycleV21 };
