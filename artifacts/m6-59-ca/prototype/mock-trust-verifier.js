'use strict';
/**
 * M6-59-CA mock trust verifier.
 * MOCK ONLY — no real keys, no real identities, no real signature service.
 * It demonstrates what T1/T2/T3-style signature binding could check; it does not
 * establish real authenticity, authorization, or non-repudiation.
 */
const crypto = require('crypto');

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
}
function sha256(s) { return crypto.createHash('sha256').update(s).digest('hex'); }
function mockSign(secret, value) {
  return crypto.createHmac('sha256', 'MOCK_KEY_MATERIAL_' + secret).update(canonical(value)).digest('hex');
}

const MOCK_KEY_REGISTRY = {
  KEY_FIXTURE_A: { signer_id: 'FIXTURE_SIGNER_A', status: 'active', valid_from_seq: 0, rotated_at_seq: null, revoked_at_seq: null },
  KEY_FIXTURE_B: { signer_id: 'FIXTURE_SIGNER_B', status: 'active', valid_from_seq: 0, rotated_at_seq: null, revoked_at_seq: null },
  KEY_FIXTURE_LIMITED: { signer_id: 'FIXTURE_SIGNER_LIMITED', status: 'active', valid_from_seq: 0, rotated_at_seq: null, revoked_at_seq: null },
  KEY_FIXTURE_OLD: { signer_id: 'FIXTURE_SIGNER_OLD', status: 'rotated', valid_from_seq: 0, rotated_at_seq: 5, revoked_at_seq: null },
  KEY_FIXTURE_REVOKED: { signer_id: 'FIXTURE_SIGNER_REVOKED', status: 'revoked', valid_from_seq: 0, rotated_at_seq: null, revoked_at_seq: 3 }
};
const MOCK_AUTH_REGISTRY = {
  FIXTURE_SIGNER_A: ['D01', 'D02', 'D03', 'D04', 'D05', 'D06', 'D07', 'D08', 'D09', 'D10', 'D11'],
  FIXTURE_SIGNER_B: ['D01', 'D02', 'D03', 'D04', 'D05', 'D06', 'D07', 'D08', 'D09', 'D10', 'D11'],
  FIXTURE_SIGNER_OLD: ['D01', 'D02', 'D03', 'D04', 'D05', 'D06', 'D07', 'D08', 'D09', 'D10', 'D11'],
  FIXTURE_SIGNER_REVOKED: ['D01', 'D02', 'D03', 'D04', 'D05', 'D06', 'D07', 'D08', 'D09', 'D10', 'D11'],
  FIXTURE_SIGNER_LIMITED: ['D01']
};

function signedBundle(record, meta) {
  return {
    ledger_id: meta.ledger_id,
    envelope: {
      record_id: record.record_id,
      sequence_no: record.sequence_no,
      prev_hash: record.prev_hash,
      ledger_version: record.ledger_version
    },
    payload: record.payload,
    signer_id: meta.signer_id,
    key_id: meta.key_id
  };
}

function signRecord(record, opts = {}) {
  const meta = {
    ledger_id: opts.ledger_id || 'LEDGER-LOCAL-FIXTURE',
    signer_id: opts.signer_id || 'FIXTURE_SIGNER_A',
    key_id: opts.key_id || 'KEY_FIXTURE_A'
  };
  const signature = mockSign(meta.key_id, signedBundle(record, meta));
  return { ...meta, signature, mock_only: true };
}

function verifyRecord(record, trustMeta, opts = {}) {
  const meta = trustMeta || {};
  const out = {
    mock_verifier_only: true,
    real_authenticity_verified: false,
    signature_present: typeof meta.signature === 'string' && meta.signature.length > 0,
    signature_valid: false,
    signer_id: meta.signer_id || null,
    key_id: meta.key_id || null,
    key_status: null,
    key_lifecycle_allowed: false,
    authorized: false,
    owner_matches_signer: null,
    verified: false,
    reason: null
  };
  if (!out.signature_present) { out.reason = 'SIGNATURE_MISSING'; return out; }
  const expectedLedger = opts.ledger_id || 'LEDGER-LOCAL-FIXTURE';
  if (meta.ledger_id !== expectedLedger) {
    // Signature may be internally valid, but this record is bound to another ledger.
    out.reason = 'CROSS_LEDGER_SUBSTITUTION';
    return out;
  }
  const bundle = signedBundle(record, meta);
  const expectedSig = mockSign(meta.key_id, bundle);
  out.signature_valid = expectedSig === meta.signature;
  if (!out.signature_valid) { out.reason = 'SIGNATURE_MISMATCH'; return out; }
  const key = MOCK_KEY_REGISTRY[meta.key_id];
  if (!key) { out.reason = 'UNKNOWN_KEY'; return out; }
  out.key_status = key.status;
  if (key.signer_id !== meta.signer_id) { out.reason = 'KEY_SIGNER_MISMATCH'; return out; }
  const seq = record.sequence_no;
  if (key.status === 'active') {
    out.key_lifecycle_allowed = seq >= key.valid_from_seq;
  } else if (key.status === 'rotated') {
    out.key_lifecycle_allowed = seq <= key.rotated_at_seq;
    out.reason = out.key_lifecycle_allowed ? 'ROTATED_KEY_HISTORICAL_RECORD_ALLOWED' : 'ROTATED_KEY_USED_AFTER_ROTATION';
  } else if (key.status === 'revoked') {
    out.key_lifecycle_allowed = false;
    out.reason = 'REVOKED_KEY_HISTORY_NOT_TRUSTED_WITHOUT_POLICY';
  }
  if (!out.key_lifecycle_allowed) { if (!out.reason) out.reason = 'KEY_LIFECYCLE_NOT_ALLOWED'; return out; }

  const allowed = MOCK_AUTH_REGISTRY[meta.signer_id] || [];
  out.authorized = allowed.includes(record.payload.decision_id);
  if (!out.authorized) { out.reason = 'UNAUTHORIZED_DECISION'; return out; }

  const owner = record.payload.owner;
  out.owner_matches_signer = owner === meta.signer_id;
  if (!out.owner_matches_signer && opts.enforceOwnerMatch !== false) {
    out.reason = 'OWNER_SIGNER_MISMATCH';
    return out;
  }
  out.verified = true;
  out.reason = out.reason || 'MOCK_SIGNATURE_AUTHZ_OWNER_OK';
  return out;
}

function verifyEntries(entries, opts = {}) {
  const results = entries.map((e) => verifyRecord(e, e.trust, opts));
  const failed = results.map((r, i) => ({ index: i, record_id: entries[i].record_id, ...r })).filter((r) => !r.verified);
  return { total: entries.length, verified: results.filter((r) => r.verified).length, all_verified: failed.length === 0, failed, results };
}

module.exports = { canonical, sha256, mockSign, signedBundle, signRecord, verifyRecord, verifyEntries, MOCK_KEY_REGISTRY, MOCK_AUTH_REGISTRY };
