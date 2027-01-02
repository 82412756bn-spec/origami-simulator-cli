'use strict';
/**
 * M6-59-CB mock identity/signature/authorization interface verifier.
 * MOCK_ONLY: no real provider, keys, identities, or authorization service.
 */
function evaluateIdentity(input) {
  const o = { result: 'IDENTITY_UNVERIFIED', mock_only: true, reason: null };
  if (!input || input.provider_available === false) { o.reason = 'IDENTITY_PROVIDER_UNAVAILABLE'; return o; }
  if (!input.principal || !input.identity_issuer || !input.authentication_context || !input.identity_verification_ref) { o.reason = 'MISSING_IDENTITY_FIELDS'; return o; }
  if (input.forged === true) { o.reason = 'IDENTITY_FORGED'; return o; }
  if (input.identity_status !== 'ACTIVE' || input.revoked === true) { o.reason = 'IDENTITY_NOT_ACTIVE'; return o; }
  o.result = 'IDENTITY_VERIFIED';
  o.principal = input.principal;
  o.identity_version = input.identity_version || null;
  o.reason = 'MOCK_IDENTITY_VERIFIED_ONLY';
  return o;
}
function evaluateSignature(input) {
  const o = { result: 'SIGNATURE_INVALID', mock_only: true, reason: null };
  if (!input || input.key_service_available === false) { o.result = 'SIGNATURE_UNAVAILABLE'; o.reason = 'KEY_SERVICE_UNAVAILABLE'; return o; }
  if (input.key_status === 'REVOKED' || input.revoked === true) { o.result = 'KEY_REVOKED'; o.reason = 'KEY_REVOKED'; return o; }
  if (!input.key_id || !input.signer_identity || !input.algorithm_id || !input.signature) { o.result = 'SIGNATURE_UNAVAILABLE'; o.reason = 'SIGNATURE_UNAVAILABLE_FIELDS'; return o; }
  if (input.payload_mismatch === true) { o.reason = 'PAYLOAD_HASH_MISMATCH'; return o; }
  if (input.unknown_key === true) { o.reason = 'UNKNOWN_KEY'; return o; }
  const expected = 'MOCK_SIG:' + [input.canonical_payload_hash || input.payload_hash, input.envelope_hash, input.signer_identity, input.key_id, input.algorithm_id].join('|');
  if (input.signature !== expected) { o.reason = 'SIGNATURE_MISMATCH'; return o; }
  if (input.historical === true && input.key_status === 'ROTATED_HISTORICAL' && input.sequence_valid !== false) {
    o.result = 'SIGNATURE_VALID'; o.reason = 'HISTORICAL_ROTATED_KEY_VALID_MOCK'; o.key_lifecycle = 'ROTATED_HISTORICAL_ALLOWED'; return o;
  }
  if (input.key_status && input.key_status !== 'ACTIVE') { o.reason = 'KEY_LIFECYCLE_NOT_ALLOWED'; return o; }
  o.result = 'SIGNATURE_VALID';
  o.reason = 'MOCK_SIGNATURE_VALID_ONLY';
  return o;
}
function evaluateAuthorization(input) {
  const o = { result: 'AUTHORIZATION_DENIED', mock_only: true, reason: null };
  if (!input || input.registry_available === false) { o.result = 'AUTHORIZATION_UNVERIFIED'; o.reason = 'AUTHORIZATION_REGISTRY_UNAVAILABLE'; return o; }
  const required = ['principal', 'operation', 'resource', 'policy_version', 'authorization_evidence', 'evaluation_timestamp'];
  for (const f of required) if (!input[f]) { o.result = 'AUTHORIZATION_UNVERIFIED'; o.reason = 'MISSING_AUTHORIZATION_BINDING:' + f; return o; }
  if (input.policy_version_mismatch === true) { o.result = 'AUTHORIZATION_UNVERIFIED'; o.reason = 'AUTHORIZATION_POLICY_VERSION_MISMATCH'; return o; }
  if (input.granted !== true) { o.reason = 'OPERATION_NOT_GRANTED'; return o; }
  if (input.owner_reviewer_mismatch === true) { o.reason = 'OWNER_REVIEWER_IDENTITY_MISMATCH'; return o; }
  o.result = 'AUTHORIZATION_GRANTED';
  o.reason = 'MOCK_AUTHORIZATION_GRANTED_ONLY';
  return o;
}
function mockSignatureValue(input) {
  return 'MOCK_SIG:' + [input.canonical_payload_hash, input.envelope_hash, input.signer_identity, input.key_id, input.algorithm_id].join('|');
}
module.exports = { evaluateIdentity, evaluateSignature, evaluateAuthorization, mockSignatureValue };
