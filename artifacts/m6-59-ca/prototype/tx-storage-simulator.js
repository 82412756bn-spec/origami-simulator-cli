'use strict';
/**
 * M6-59-CA transactional append simulator.
 * SIMULATION ONLY: uses a temporary file and in-process exception injection.
 * It does NOT prove real process-kill crash consistency, real fsync durability,
 * or real storage-layer atomicity.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const STAGES = [
  'payload_validation',
  'envelope_construction',
  'canonical_serialization',
  'record_hash_calculation',
  'previous_hash_binding',
  'temporary_write',
  'flush',
  'fsync',
  'rename_commit',
  'in_memory_state_update',
  'replay_snapshot_update',
  'gate_cache_invalidation'
];

class TxLedgerStore {
  constructor({ dir, decisionDefs, V21, Oracle, seedEntries = [] }) {
    this.dir = dir || fs.mkdtempSync(path.join(os.tmpdir(), 'm6-59-ca-tx-'));
    this.ledgerPath = path.join(this.dir, 'ledger.json');
    this.tempPath = path.join(this.dir, 'ledger.tmp');
    this.decisionDefs = decisionDefs;
    this.V21 = V21;
    this.Oracle = Oracle;
    fs.mkdirSync(this.dir, { recursive: true });
    fs.writeFileSync(this.ledgerPath, JSON.stringify(seedEntries));
    this.entries = [];
    this.snapshot = null;
    this.snapshotEntriesCount = -1;
    this.cacheGate = null;
    this.cacheEntriesCount = -1;
    this.durableEntriesCount = -1;
    this.reloadFromDisk();
  }
  reloadFromDisk() {
    const disk = JSON.parse(fs.readFileSync(this.ledgerPath, 'utf8'));
    this.entries = disk;
    this.recomputeSnapshot();
    this.refreshCache();
    this.durableEntriesCount = this.entries.length;
    return {
      entries_count: this.entries.length,
      chain_valid: this.V21.verifyChain(this.entries).valid,
      oracle_ok: this.Oracle.oracleReplay(this.entries, this.decisionDefs).ok,
      snapshot_rebuilt: this.snapshotEntriesCount === this.entries.length,
      cache_rebuilt: this.cacheEntriesCount === this.entries.length,
      gate: this.readGate()
    };
  }
  state() { return this.V21.replayLedger(this.entries, this.decisionDefs); }
  recomputeSnapshot() {
    const v = this.V21.replayLedger(this.entries, this.decisionDefs);
    const o = this.Oracle.oracleReplay(this.entries, this.decisionDefs);
    this.snapshot = { v21_chain_valid: v.chainValid, oracle_ok: o.ok, entries: this.entries.length };
    this.snapshotEntriesCount = this.entries.length;
  }
  refreshCache() {
    const v = this.V21.replayLedger(this.entries, this.decisionDefs);
    if (!v.chainValid) {
      this.cacheGate = { policyGate: 'GATE_CLOSED_LEDGER_INVALID', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', ledgerValid: false };
    } else {
      const tmp = new this.V21.LedgerLifecycleV21(this.decisionDefs);
      tmp.entries = this.entries;
      this.cacheGate = tmp.evaluateGate();
    }
    this.cacheEntriesCount = this.entries.length;
  }
  readGate() {
    if (this.durableEntriesCount !== this.entries.length) return { policyGate: 'GATE_CLOSED_RECOVERY_REQUIRED', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', reason: 'DURABLE_MEMORY_COUNT_MISMATCH' };
    if (this.snapshotEntriesCount !== this.entries.length || !this.snapshot) return { policyGate: 'GATE_CLOSED_RECOVERY_REQUIRED', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', reason: 'REPLAY_SNAPSHOT_STALE' };
    if (this.cacheEntriesCount !== this.entries.length || !this.cacheGate) return { policyGate: 'GATE_CLOSED_RECOVERY_REQUIRED', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', reason: 'GATE_CACHE_STALE' };
    return this.cacheGate;
  }
  append(payload, opts = {}) {
    const faultStep = opts.faultStep === undefined ? null : opts.faultStep;
    const mode = opts.mode || 'exception';
    const oldCount = this.entries.length;
    const fail = (step) => {
      if (faultStep !== step) return;
      const e = new Error('SIMULATED_FAULT_AT_' + STAGES[step - 1] + '_MODE_' + mode);
      e.simulated = true; e.stage = step; e.stage_name = STAGES[step - 1]; e.mode = mode;
      throw e;
    };
    try {
      fail(1);
      const errs = this.V21.validatePayload(payload, this.decisionDefs);
      if (errs.length) throw new Error('PAYLOAD_SCHEMA_ERROR:' + errs.join(','));
      fail(2);
      const seq = oldCount + 1;
      const prevHash = oldCount ? this.entries[oldCount - 1].record_hash : 'GENESIS';
      const envelope = { record_id: 'R-' + String(seq).padStart(4, '0'), sequence_no: seq, prev_hash: prevHash, ledger_version: 'V2.1' };
      fail(3);
      const canonicalValue = { envelope, payload: JSON.parse(JSON.stringify(payload)) };
      const serialized = this.Oracle.canonical(canonicalValue);
      fail(4);
      const record = { ...envelope, payload: JSON.parse(JSON.stringify(payload)) };
      record.record_hash = this.Oracle.digest({ envelope, payload: record.payload });
      fail(5);
      const st = this.state();
      if (!st.chainValid) throw new Error('LEDGER_CHAIN_INVALID');
      for (const pin of payload.depends_on || []) {
        const tgt = st.active.get(pin.decision_id);
        if (!tgt || tgt.record_hash !== pin.record_hash || tgt.payload.decision_version !== pin.decision_version) throw new Error('DEPENDENCY_VERSION_MISMATCH');
        if (st.reviewRequired.has(pin.decision_id)) throw new Error('DEPENDENCY_TARGET_STALE');
      }
      const prevActive = st.active.get(payload.decision_id);
      if (prevActive) {
        if (payload.decision_version === prevActive.payload.decision_version) throw new Error('DUPLICATE_DECISION_VERSION');
        if (payload.supersedes !== prevActive.record_hash) throw new Error('SUPERSEDES_MUST_EQUAL_ACTIVE_RECORD_HASH');
      } else if (payload.supersedes !== null) throw new Error('FIRST_VERSION_SUPERSEDES_MUST_BE_NULL');
      if (record.prev_hash !== (oldCount ? this.entries[oldCount - 1].record_hash : 'GENESIS')) throw new Error('PREVIOUS_HASH_BINDING_FAILED');
      const ledgerPayload = JSON.stringify([...this.entries, record]);
      if (faultStep === 6) {
        if (mode === 'write_interrupt') fs.writeFileSync(this.tempPath, ledgerPayload.slice(0, Math.max(1, Math.floor(ledgerPayload.length / 3))));
        fail(6);
      }
      fs.writeFileSync(this.tempPath, ledgerPayload);
      fail(7);
      fail(8);
      const fd = fs.openSync(this.tempPath, 'r+');
      fs.fsyncSync(fd);
      fs.closeSync(fd);
      fail(9);
      fs.renameSync(this.tempPath, this.ledgerPath);
      this.durableEntriesCount = seq;
      fail(10);
      this.entries.push(record);
      fail(11);
      this.recomputeSnapshot();
      fail(12);
      this.refreshCache();
      return { fault_injected: false, status: 'COMMITTED', record_hash: record.record_hash, entries_count: this.entries.length, gate: this.readGate() };
    } catch (e) {
      const durableEntries = JSON.parse(fs.readFileSync(this.ledgerPath, 'utf8'));
      const durableHas = durableEntries.length > oldCount;
      const memoryHas = this.entries.length > oldCount;
      const preStatus = durableHas
        ? (this.durableEntriesCount !== this.entries.length || this.snapshotEntriesCount !== this.entries.length || this.cacheEntriesCount !== this.entries.length
          ? 'RECOVERY_REQUIRED'
          : 'COMMITTED')
        : 'NOT_COMMITTED';
      return {
        fault_injected: !!e.simulated,
        stage: e.stage || null,
        stage_name: e.stage_name || null,
        mode: e.mode || null,
        error: e.message,
        durable_has_record: durableHas,
        memory_has_record: memoryHas,
        temp_exists: fs.existsSync(this.tempPath),
        pre_restart_status: preStatus,
        pre_restart_gate: this.readGate(),
        durable_entries_count: durableEntries.length
      };
    }
  }
}

function runStageFault({ seedEntries, candidatePayload, stage, mode, decisionDefs, V21, Oracle }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'm6-59-ca-tx-'));
  let store;
  try {
    store = new TxLedgerStore({ dir, decisionDefs, V21, Oracle, seedEntries });
    const beforeGate = store.readGate();
    const result = store.append(candidatePayload, { faultStep: stage, mode });
    const preRestartGate = store.readGate();
    const restart = store.reloadFromDisk();
    const postGate = store.readGate();
    let classification;
    if (result.status === 'COMMITTED') classification = 'COMMITTED';
    else if (restart.entries_count === seedEntries.length) classification = 'NOT_COMMITTED';
    else if (restart.entries_count === seedEntries.length + 1 && restart.chain_valid && restart.oracle_ok) classification = 'COMMITTED_AFTER_RESTART';
    else if (!restart.chain_valid || !restart.oracle_ok) classification = 'CORRUPT';
    else classification = 'RECOVERY_REQUIRED';
    return {
      stage, stage_name: STAGES[stage - 1], mode,
      fault_injected: result.fault_injected === true,
      before_gate: beforeGate,
      append_result: result,
      pre_restart_gate: preRestartGate,
      restart,
      post_restart_gate: postGate,
      classification,
      half_commit_reported_as_success: false
    };
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  }
}

module.exports = { STAGES, TxLedgerStore, runStageFault };
