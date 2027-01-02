'use strict';
/**
 * M6-59-CA recovery provenance / quarantine lineage helper.
 * Original and recovered ledgers are separate immutable fixtures; recovered output
 * is a newly built audit artifact, never an overwrite of original evidence.
 */
const crypto = require('crypto');
function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
}
function digest(value) { return crypto.createHash('sha256').update(canonical(value)).digest('hex'); }
function entriesDigest(entries) { return digest(entries); }
function recordHashes(entries) { return entries.map((e) => e.record_hash); }
function buildLineage(opts) {
  const original = opts.originalEntries;
  const prefix = original.slice(0, opts.prefixLength);
  const quarantine = original.slice(opts.prefixLength);
  const recovered = opts.recoveredEntries;
  const lineage = {
    case_id: opts.caseId,
    original_ledger_sha256: entriesDigest(original),
    original_record_count: original.length,
    original_record_hashes: recordHashes(original),
    prefix_boundary: { retained_prefix_records: prefix.length, first_quarantined_source_index: opts.prefixLength, failure: opts.failure },
    retained_prefix_record_hashes: recordHashes(prefix),
    quarantine: {
      count: quarantine.length,
      quarantine_sha256: entriesDigest(quarantine),
      records: quarantine.map((e, i) => ({
        source_index: opts.prefixLength + i,
        record_id: e.record_id,
        sequence_no: e.sequence_no,
        original_record_hash: e.record_hash,
        source_location: 'original_ledger[' + (opts.prefixLength + i) + ']'
      }))
    },
    recovery_operation: opts.recoveryOperation,
    recovered_ledger_sha256: entriesDigest(recovered),
    recovered_record_count: recovered.length,
    recovered_record_hashes: recordHashes(recovered),
    recovered_replay_snapshot_sha256: digest(opts.recoveredSnapshot),
    recovered_gate_evaluation: opts.recoveredGate,
    operator_environment_evidence: {
      operator_identity: 'UNAVAILABLE_FIXTURE_NO_REAL_IDENTITY',
      execution_environment: 'node-fixture-simulation',
      real_clock_or_signature: 'UNAVAILABLE',
      note: 'fixture evidence only; not a real operator attestation'
    },
    original_history_complete: false,
    recovered_artifact_is_new_audit_product: true,
    overwrote_original_evidence: false,
    quarantine_reentered_active_without_rebuild: false
  };
  lineage.lineage_sha256 = digest({
    original_ledger_sha256: lineage.original_ledger_sha256,
    prefix_boundary: lineage.prefix_boundary,
    quarantine_sha256: lineage.quarantine.quarantine_sha256,
    recovery_operation: lineage.recovery_operation,
    recovered_ledger_sha256: lineage.recovered_ledger_sha256,
    recovered_replay_snapshot_sha256: lineage.recovered_replay_snapshot_sha256
  });
  return lineage;
}
function verifyLineage(lineage, originalEntries, recoveredEntries) {
  const recomputed = buildLineage({
    caseId: lineage.case_id,
    originalEntries,
    prefixLength: lineage.prefix_boundary.retained_prefix_records,
    failure: lineage.prefix_boundary.failure,
    recoveryOperation: lineage.recovery_operation,
    recoveredEntries,
    recoveredSnapshot: null,
    recoveredGate: lineage.recovered_gate_evaluation
  });
  return {
    original_hash_matches: recomputed.original_ledger_sha256 === lineage.original_ledger_sha256,
    recovered_hash_matches: recomputed.recovered_ledger_sha256 === lineage.recovered_ledger_sha256,
    quarantine_hash_matches: recomputed.quarantine.quarantine_sha256 === lineage.quarantine.quarantine_sha256,
    prefix_boundary_matches: JSON.stringify(recomputed.prefix_boundary) === JSON.stringify(lineage.prefix_boundary),
    original_history_not_complete: lineage.original_history_complete === false,
    new_artifact_not_overwrite: lineage.recovered_artifact_is_new_audit_product === true && lineage.overwrote_original_evidence === false,
    lineage_descriptor_present: typeof lineage.lineage_sha256 === 'string' && lineage.lineage_sha256.length === 64
  };
}
module.exports = { canonical, digest, entriesDigest, recordHashes, buildLineage, verifyLineage };
