'use strict';
/**
 * M6-59-CA external historical ledger import & replay harness.
 * Fixture-only; does not modify BU ledger or production state.
 * It keeps five guarantees separate:
 *   VALID_LOCAL_CHAIN / VALID_EXTERNAL_CHAIN / TRUSTED_EXTERNAL_SOURCE /
 *   IMPORT_ACCEPTED / IMPORT_QUARANTINED / IMPORT_REJECTED
 */
function entryHashes(entries) { return entries.map((e) => e.record_hash); }
function sameArray(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function activeSummary(res) {
  if (!res || res.chainValid === false || res.ok === false) return null;
  const m = res.active;
  const out = {};
  for (const [id, r] of m) out[id] = { record_hash: r.record_hash, decision_version: r.payload.decision_version, selected_option_id: r.payload.selected_option_id };
  return out;
}
function supersededSummary(res) {
  if (!res || !res.states || typeof res.states[Symbol.iterator] !== 'function') return [];
  const states = res.states;
  const out = [];
  for (const [h, s] of states) if (s.status === 'SUPERSEDED') out.push({ record_hash: h, decision_id: s.decision_id, decision_version: s.decision_version });
  return out.sort((a, b) => (a.decision_id + a.record_hash).localeCompare(b.decision_id + b.record_hash));
}
function staleSummary(res) {
  if (!res) return [];
  const set = res.stale || res.reviewRequired || new Set();
  return [...set].sort();
}
function gateOf(res, V21, Oracle, decisionDefs, entries) {
  const v = V21.replayLedger(entries, decisionDefs);
  const o = Oracle.oracleReplay(entries, decisionDefs);
  const vGate = new V21.LedgerLifecycleV21(decisionDefs);
  vGate.entries = entries;
  return {
    v21_chain_valid: v.chainValid,
    v21_chain_error: v.chainError || null,
    v21_replay_ok: v.chainValid,
    oracle_ok: o.ok,
    oracle_reason: o.reason || null,
    oracle_gate: o.ok ? o.gate : { policyGate: 'GATE_CLOSED_LEDGER_INVALID', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED' },
    v21_gate: v.chainValid ? vGate.evaluateGate() : { policyGate: 'GATE_CLOSED_LEDGER_INVALID', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', ledgerValid: false },
    independent_gate: o.ok ? o.gate : null
  };
}

function evaluateImport({ externalEntries, externalMeta, localEntries, localMeta, decisionDefs, V21, Oracle }) {
  const meta = externalMeta || {};
  const lmeta = localMeta || {};
  const localChain = V21.verifyChain(localEntries);
  const extChain = V21.verifyChain(externalEntries);
  const localReplay = V21.replayLedger(localEntries, decisionDefs);
  const extReplay = V21.replayLedger(externalEntries, decisionDefs);
  const localOracle = Oracle.oracleReplay(localEntries, decisionDefs);
  const extOracle = Oracle.oracleReplay(externalEntries, decisionDefs);
  const localGateBundle = gateOf(localReplay, V21, Oracle, decisionDefs, localEntries);
  const extGateBundle = gateOf(extReplay, V21, Oracle, decisionDefs, externalEntries);

  const recordIds = externalEntries.map((e) => e.record_id);
  const duplicates = [...new Set(recordIds.filter((id, i) => recordIds.indexOf(id) !== i))];
  const rootContextPresent = typeof meta.root_context_hash === 'string' && meta.root_context_hash.trim() !== '';
  const sourceSchema = meta.external_schema_version || (externalEntries[0] && externalEntries[0].ledger_version);
  const supportedSchema = sourceSchema === 'V2.1' && externalEntries.every((e) => e.ledger_version === 'V2.1');
  const trigger = (meta.source_metadata && meta.source_metadata.signer_id) ? meta.source_metadata : null;
  const sourceMetadataVerified = !!(trigger && trigger.mock_verified === true && trigger.signature_present === true);
  const trustedExternalSource = meta.trusted_source_flag === true && sourceMetadataVerified;

  const checks = {
    local_chain_valid: localChain.valid,
    external_chain_valid: extChain.valid,
    external_chain_error: extChain.valid ? null : extChain,
    external_replay_v21_ok: extReplay.chainValid,
    external_replay_v21_error: extReplay.chainError || null,
    external_replay_oracle_ok: extOracle.ok,
    external_replay_oracle_reason: extOracle.reason || null,
    schema_supported: supportedSchema,
    root_context_present: rootContextPresent,
    duplicate_record_ids: duplicates,
    trusted_external_source: trustedExternalSource,
    source_metadata_verified: sourceMetadataVerified
  };

  let status = null, reason = null;
  const localHashes = entryHashes(localEntries);
  const extHashes = entryHashes(externalEntries);
  const localBySeq = new Map(localEntries.map((e) => [e.sequence_no, e]));
  const localById = new Map(localEntries.map((e) => [e.record_id, e]));
  const seqCollision = externalEntries.some((e) => {
    const l = localBySeq.get(e.sequence_no);
    return l && l.record_id !== e.record_id;
  });
  const exactDuplicate = extHashes.length === localHashes.length && sameArray(extHashes, localHashes);
  const extIsPrefixOfLocal = externalEntries.length < localEntries.length &&
    externalEntries.every((e, i) => localEntries[i] && e.record_hash === localEntries[i].record_hash);
  const localIsPrefixOfExt = localEntries.length === 0 ||
    (localEntries.length <= externalEntries.length && localEntries.every((e, i) => externalEntries[i] && e.record_hash === externalEntries[i].record_hash));
  const localStaleSet = localOracle.ok ? localOracle.stale : new Set();

  const activeDiff = [];
  if (extOracle.ok && localOracle.ok) {
    for (const [id, extRec] of extOracle.active) {
      const locRec = localOracle.active.get(id);
      if (!locRec) continue;
      if (locRec.record_hash !== extRec.record_hash) activeDiff.push({ decision_id: id, local_hash: locRec.record_hash, external_hash: extRec.record_hash, local_version: locRec.payload.decision_version, external_version: extRec.payload.decision_version, local_option: locRec.payload.selected_option_id, external_option: extRec.payload.selected_option_id });
    }
  }
  const revisitsSuperseded = activeDiff.some((d) => {
    const rec = localOracle.ok ? localOracle.states.get(d.external_hash) : null;
    return rec && rec.status === 'SUPERSEDED';
  });
  const versionConflict = activeDiff.some((d) => d.local_version !== d.external_version || d.local_option !== d.external_option);
  const sameRecordDifferentHash = externalEntries.some((e) => {
    const l = localById.get(e.record_id);
    return l && l.record_hash !== e.record_hash;
  });

  if (!extChain.valid) { status = 'IMPORT_REJECTED'; reason = 'EXTERNAL_CHAIN_INVALID:' + extChain.reason; }
  else if (!supportedSchema) { status = 'IMPORT_REJECTED'; reason = 'UNSUPPORTED_EXTERNAL_SCHEMA_VERSION'; }
  else if (duplicates.length) { status = 'IMPORT_REJECTED'; reason = 'DUPLICATE_RECORD_ID_IN_EXTERNAL_LEDGER'; }
  else if (!extReplay.chainValid || !extOracle.ok) { status = 'IMPORT_REJECTED'; reason = 'EXTERNAL_REPLAY_PAYLOAD_OR_LIFECYCLE_INVALID'; }
  else if (!rootContextPresent) { status = 'IMPORT_QUARANTINED'; reason = 'MISSING_ROOT_CONTEXT'; }
  else if (exactDuplicate) { status = 'IMPORT_QUARANTINED'; reason = 'DUPLICATE_IMPORT_ALREADY_PRESENT'; }
  else if (seqCollision) { status = 'IMPORT_REJECTED'; reason = 'SEQUENCE_COLLISION_DIFFERENT_RECORD_ID'; }
  else if (extIsPrefixOfLocal) { status = 'IMPORT_REJECTED'; reason = 'STALE_SNAPSHOT_OLDER_THAN_LOCAL_STATE'; }
  else if (!localIsPrefixOfExt && revisitsSuperseded) { status = 'IMPORT_REJECTED'; reason = 'REPLAY_WOULD_REACTIVATE_SUPERSEDED_VERSION'; }
  else if (!localIsPrefixOfExt && versionConflict) { status = 'IMPORT_REJECTED'; reason = 'CONFLICTING_VALID_HISTORY'; }
  else if (!localIsPrefixOfExt && activeDiff.length) { status = 'IMPORT_REJECTED'; reason = 'RECORD_HASH_CONFLICT_WITH_LOCAL'; }
  else if (!localIsPrefixOfExt && sameRecordDifferentHash) { status = 'IMPORT_REJECTED'; reason = 'RECORD_HASH_CONFLICT_WITH_LOCAL'; }
  else if (!localIsPrefixOfExt) { status = 'IMPORT_REJECTED'; reason = 'IMPORT_CONFLICT_WITH_LOCAL_HISTORY'; }
  else if (extOracle.stale.size > 0) { status = 'IMPORT_QUARANTINED'; reason = 'UNRESOLVED_DEPENDENCY_OR_STALE'; }
  else if (!trustedExternalSource) { status = 'IMPORT_QUARANTINED'; reason = 'UNVERIFIED_EXTERNAL_SOURCE_METADATA'; }
  else { status = 'IMPORT_ACCEPTED'; reason = 'VALID_TRUSTED_EXTERNAL_HISTORY_ACCEPTED_IN_HARNESS'; }

  const accepted = status === 'IMPORT_ACCEPTED';
  const effectiveEntries = accepted ? externalEntries : localEntries;
  const effectiveReplay = accepted ? extOracle : localOracle;
  const effectiveGate = accepted ? extGateBundle : localGateBundle;
  const effectiveV21 = accepted ? extReplay : localReplay;

  return {
    checks,
    import_status: status,
    import_reason: reason,
    chain_validator: { local: localChain, external: extChain },
    v21_replay: {
      local_chain_valid: localReplay.chainValid,
      external_chain_valid: extReplay.chainValid,
      external_chain_error: extReplay.chainError || null,
      external_active_versions: activeSummary(extReplay)
    },
    oracle_replay: {
      local_ok: localOracle.ok,
      external_ok: extOracle.ok,
      external_reason: extOracle.reason || null,
      external_cycle_detected: extOracle.ok ? extOracle.cycleDetected : null
    },
    independent_gate: {
      local: localGateBundle.v21_gate,
      external: extGateBundle.v21_gate,
      oracle_consistent: JSON.stringify(extGateBundle.oracle_gate) === JSON.stringify(extGateBundle.v21_gate)
    },
    before: {
      active: localOracle.ok ? activeSummary(localOracle) : null,
      superseded: supersededSummary(localOracle),
      stale: localOracle.ok ? staleSummary(localOracle) : [],
      gate: localGateBundle.v21_gate
    },
    external: {
      active: extOracle.ok ? activeSummary(extOracle) : null,
      superseded: supersededSummary(extOracle),
      stale: extOracle.ok ? staleSummary(extOracle) : [],
      gate: extGateBundle.v21_gate,
      oracle_gate: extGateBundle.oracle_gate
    },
    after: {
      effective_entries_count: effectiveEntries.length,
      effective_chain_valid: effectiveV21.chainValid,
      active: effectiveReplay && effectiveReplay.ok ? activeSummary(effectiveReplay) : (effectiveReplay.chainValid ? activeSummary(effectiveReplay) : null),
      superseded: supersededSummary(effectiveReplay || effectiveReplay),
      stale: effectiveReplay && effectiveReplay.ok ? staleSummary(effectiveReplay) : [],
      gate: effectiveGate.v21_gate,
      oracle_gate: effectiveGate.oracle_gate
    },
    local_ledger_modified: accepted && !sameArray(localEntries, externalEntries),
    production_or_BU_modified: false,
    guarantees_separated: {
      VALID_LOCAL_CHAIN: localChain.valid,
      VALID_EXTERNAL_CHAIN: extChain.valid,
      TRUSTED_EXTERNAL_SOURCE: trustedExternalSource,
      IMPORT_ACCEPTED: status === 'IMPORT_ACCEPTED',
      IMPORT_QUARANTINED: status === 'IMPORT_QUARANTINED',
      IMPORT_REJECTED: status === 'IMPORT_REJECTED'
    }
  };
}

module.exports = { evaluateImport, entryHashes, activeSummary, supersededSummary, staleSummary };
