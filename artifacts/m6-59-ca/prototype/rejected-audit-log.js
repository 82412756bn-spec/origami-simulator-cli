'use strict';
/**
 * M6-59-CA candidate R1 independent rejected-decision log.
 * Prototype only; not an approved governance contract; never writes BU accepted ledger.
 */
const crypto = require('crypto');
function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
}
function digest(value) { return crypto.createHash('sha256').update(canonical(value)).digest('hex'); }
const FIELD_SPECS = {
  rejection_record_id: { required: true, nullable: false, type: 'string', note: 'unique within rejected log envelope' },
  decision_id: { required: true, nullable: false, type: 'string', note: 'must match a known decision id' },
  requirement_id: { required: true, nullable: false, type: 'string', note: 'must match decision requirement id' },
  proposed_option_id: { required: true, nullable: true, type: 'string|null', note: 'nullable when proposal has no option id; not required to be allowed option' },
  proposed_decision_status: { required: true, nullable: false, type: 'enum', note: 'PROPOSED_OWNER_DECISION or REJECTED_OWNER_DECISION; ACCEPTED_OWNER_DECISION forbidden' },
  submitted_by: { required: true, nullable: false, type: 'string', note: 'evidence dependency: real identity infrastructure unavailable' },
  submitted_at: { required: true, nullable: false, type: 'fixture-iso-string', note: 'fixture timestamp only; no real clock authority' },
  rejected_at: { required: true, nullable: false, type: 'fixture-iso-string', note: 'fixture timestamp only; must not precede submitted_at' },
  rejection_reason: { required: true, nullable: false, type: 'string', note: 'non-empty' },
  rejection_scope: { required: true, nullable: false, type: 'string', note: 'e.g. proposal-level / decision-level' },
  evidence_refs: { required: true, nullable: false, type: 'array', note: 'array of frozen artifact references' },
  review_reference: { required: true, nullable: false, type: 'string', note: 'evidence dependency: real approval/review system unavailable' },
  source_record_hash: { required: false, nullable: true, type: 'string|null', note: 'accepted-ledger record hash if proposal relates to a record' },
  rejection_schema_version: { required: true, nullable: false, type: 'string', note: 'e.g. REJECTION_SCHEMA_V0_FIXTURE' }
};
const REQUIRED_FIELDS = Object.keys(FIELD_SPECS).filter((k) => FIELD_SPECS[k].required);
const FORBIDDEN_STATUSES = ['ACCEPTED_OWNER_DECISION'];
const ALLOWED_STATUSES = ['PROPOSED_OWNER_DECISION', 'REJECTED_OWNER_DECISION'];

function validateRejectedRecord(p, decisionDefs) {
  const errs = [];
  if (!p || typeof p !== 'object') return ['rejected_record_not_object'];
  for (const f of REQUIRED_FIELDS) if (!(f in p)) errs.push('missing:' + f);
  if (typeof p.rejection_record_id !== 'string' || !p.rejection_record_id.trim()) errs.push('bad_rejection_record_id');
  const def = decisionDefs.find((d) => d.id === p.decision_id);
  if (!def) errs.push('unknown_decision_id');
  if (def && p.requirement_id !== def.requirement) errs.push('requirement_id_mismatch');
  if (!(p.proposed_option_id === null || typeof p.proposed_option_id === 'string')) errs.push('bad_proposed_option_id');
  if (FORBIDDEN_STATUSES.includes(p.proposed_decision_status)) errs.push('accepted_status_disguised_as_rejected');
  if (!ALLOWED_STATUSES.includes(p.proposed_decision_status)) errs.push('bad_proposed_decision_status');
  if (typeof p.submitted_by !== 'string' || !p.submitted_by.trim()) errs.push('bad_submitted_by');
  if (typeof p.submitted_at !== 'string' || !p.submitted_at) errs.push('bad_submitted_at');
  if (typeof p.rejected_at !== 'string' || !p.rejected_at) errs.push('bad_rejected_at');
  if (typeof p.submitted_at === 'string' && typeof p.rejected_at === 'string' && p.rejected_at < p.submitted_at) errs.push('rejected_at_before_submitted_at');
  if (typeof p.rejection_reason !== 'string' || !p.rejection_reason.trim()) errs.push('bad_rejection_reason');
  if (typeof p.rejection_scope !== 'string' || !p.rejection_scope.trim()) errs.push('bad_rejection_scope');
  if (!Array.isArray(p.evidence_refs)) errs.push('bad_evidence_refs');
  if (typeof p.review_reference !== 'string' || !p.review_reference.trim()) errs.push('bad_review_reference');
  if (!(p.source_record_hash === null || typeof p.source_record_hash === 'string')) errs.push('bad_source_record_hash');
  if (typeof p.rejection_schema_version !== 'string' || !p.rejection_schema_version.trim()) errs.push('bad_rejection_schema_version');
  return errs;
}

class RejectedAuditLog {
  constructor(decisionDefs) { this.decisionDefs = decisionDefs; this.entries = []; }
  append(payload) {
    const errs = validateRejectedRecord(payload, this.decisionDefs);
    if (errs.length) throw new Error('REJECTED_RECORD_SCHEMA_ERROR: ' + errs.join(','));
    if (this.entries.some((e) => e.payload.rejection_record_id === payload.rejection_record_id)) throw new Error('DUPLICATE_REJECTION_RECORD_ID');
    const seq = this.entries.length + 1;
    const prevHash = this.entries.length ? this.entries[this.entries.length - 1].rejection_record_hash : 'REJECTED_GENESIS';
    const envelope = { rejection_sequence_no: seq, rejection_prev_hash: prevHash, rejection_log_version: 'M6-59-CA-R1-PROTOTYPE' };
    const record = { ...envelope, payload: JSON.parse(JSON.stringify(payload)) };
    record.rejection_record_hash = digest({ envelope, payload: record.payload });
    this.entries.push(record);
    return record;
  }
  verify() {
    let prev = 'REJECTED_GENESIS';
    const ids = new Set();
    for (let i = 0; i < this.entries.length; i++) {
      const r = this.entries[i];
      if (r.rejection_sequence_no !== i + 1 || r.rejection_prev_hash !== prev) return { valid: false, at: i, reason: 'REJECTED_CHAIN_PREV_OR_SEQUENCE_MISMATCH' };
      const expected = digest({ envelope: { rejection_sequence_no: r.rejection_sequence_no, rejection_prev_hash: r.rejection_prev_hash, rejection_log_version: r.rejection_log_version }, payload: r.payload });
      if (expected !== r.rejection_record_hash) return { valid: false, at: i, reason: 'REJECTED_RECORD_HASH_MISMATCH' };
      const errs = validateRejectedRecord(r.payload, this.decisionDefs);
      if (errs.length) return { valid: false, at: i, reason: 'REJECTED_PAYLOAD_INVALID', errors: errs };
      if (ids.has(r.payload.rejection_record_id)) return { valid: false, at: i, reason: 'DUPLICATE_REJECTION_RECORD_ID' };
      ids.add(r.payload.rejection_record_id);
      prev = r.rejection_record_hash;
    }
    return { valid: true, entries: this.entries.length, rejected_decision_ids: [...new Set(this.entries.map((e) => e.payload.decision_id))].sort() };
  }
  snapshot() {
    return { entries: this.entries.length, digest: digest(this.entries.map((e) => e.rejection_record_hash)), verify: this.verify() };
  }
}
function rejectedFixture(decision, overrides = {}) {
  return {
    rejection_record_id: 'REJ-FIXTURE-0001',
    decision_id: decision.id,
    requirement_id: decision.requirement,
    proposed_option_id: decision.options[0] || null,
    proposed_decision_status: 'REJECTED_OWNER_DECISION',
    submitted_by: 'FIXTURE_SUBMITTER_NOT_REAL_IDENTITY',
    submitted_at: '1970-01-01T00:00:00Z',
    rejected_at: '1970-01-01T00:01:00Z',
    rejection_reason: 'FIXTURE_REJECTION_REASON',
    rejection_scope: 'proposal-level',
    evidence_refs: ['fixture:evidence'],
    review_reference: 'FIXTURE_REVIEW_REF_NOT_REAL_APPROVAL',
    source_record_hash: null,
    rejection_schema_version: 'REJECTED_SCHEMA_V0_FIXTURE',
    ...overrides
  };
}
module.exports = { FIELD_SPECS, REQUIRED_FIELDS, ALLOWED_STATUSES, validateRejectedRecord, RejectedAuditLog, rejectedFixture, digest };
