'use strict';
/**
 * M6-59-BY independent replay oracle.
 * Independent implementation; reimplements chain validation,
 * active/superseded reconstruction, dependency stale propagation (reverse BFS),
 * and gate evaluation independently.
 */
const crypto = require('crypto');
function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    const parts = [];
    for (const item of value) parts.push(canonical(item));
    return '[' + parts.join(',') + ']';
  }
  const keys = Object.keys(value).sort();
  const parts = [];
  for (const key of keys) parts.push(JSON.stringify(key) + ':' + canonical(value[key]));
  return '{' + parts.join(',') + '}';
}
function digest(value) { return crypto.createHash('sha256').update(canonical(value)).digest('hex'); }
const PAYLOAD_REQUIRED = [
  'decision_id','requirement_id','selected_option_id','decision_status','owner','rationale','scope',
  'policy_version','effective_date','exceptions','evidence_refs','reviewer','approval_reference',
  'supersedes','dependent_decisions','candidate_impact','oracle_impact','production_gate_impact','decision_version','depends_on'
];
const CONFLICT_RULES = [
  ['CF-01', (d) => d.D01 === 'EPSILON_LOCAL_NONTRANSITIVE_AS_IS' && ['PERMUTATION_INVARIANT','TREE_SHAPE_INVARIANT_AND_PERMUTATION_INVARIANT'].includes(d.D05)],
  ['CF-02', (d) => d.D04 === 'CURRENT_FIRST_AVL_PATH' && d.D05 !== 'FIXED_PRODUCTION_ORDER_ONLY'],
  ['CF-03', (d) => d.D03 === 'TOPOLOGY_BOUNDARY_VERTEX' && !['TOPOLOGY_ORACLE_ONLY','COMBINED_GEOMETRY_AND_TOPOLOGY_ORACLE'].includes(d.D07)],
  ['CF-04', (d) => d.D04 === 'FAIL_CLOSED_RETAIN_BOTH' && !['FAIL_CLOSED_RETAIN_BOTH','QUARANTINE_PENDING_POLICY'].includes(d.D08)],
  ['CF-05', (d) => ['ENDPOINT_PROVENANCE','INTERSECTION_PROVENANCE'].includes(d.D03) && d.D07 === 'GEOMETRY_ORACLE_ONLY'],
  ['CF-06', (d) => d.D01 === 'TRANSITIVE_CLOSURE_OR_SNAP_CLUSTER' && d.D04 === 'CURRENT_FIRST_AVL_PATH']
];
function payloadErrors(p, decisionDefs) {
  const errs = [];
  const def = decisionDefs.find((d) => d.id === p.decision_id);
  if (!def) errs.push('unknown_decision');
  if (p.decision_status !== 'ACCEPTED_OWNER_DECISION') { errs.push('not_accepted_status'); return errs; }
  for (const f of PAYLOAD_REQUIRED) if (!(f in p)) errs.push('missing:' + f);
  if (def && !def.options.includes(p.selected_option_id)) errs.push('bad_option');
  const reviewerOk = (typeof p.reviewer === 'string' && p.reviewer.trim()) || (Array.isArray(p.reviewer) && p.reviewer.length && p.reviewer.every((x) => typeof x === 'string' && x.trim()));
  if (!reviewerOk) errs.push('bad_reviewer');
  if (typeof p.approval_reference !== 'string' || !p.approval_reference.trim()) errs.push('bad_approval_reference');
  if (!Array.isArray(p.depends_on)) errs.push('bad_depends_on');
  else {
    const seen = new Set();
    for (const pin of p.depends_on) {
      if (!pin || typeof pin !== 'object' || !pin.decision_id || !pin.record_hash || !pin.decision_version) errs.push('bad_pin');
      else if (pin.decision_id === p.decision_id) errs.push('self_dependency');
      else if (seen.has(pin.decision_id)) errs.push('duplicate_dependency');
      seen.add(pin.decision_id);
    }
  }
  return errs;
}
function oracleReplay(entries, decisionDefs, options = {}) {
  let prevHash = 'GENESIS';
  const active = new Map();
  const states = new Map();
  for (let i = 0; i < entries.length; i++) {
    const r = entries[i];
    if (r.sequence_no !== i + 1 || r.prev_hash !== prevHash) return { ok: false, reason: 'chain_prev_mismatch', at: i };
    const expected = digest({
      envelope: { record_id: r.record_id, sequence_no: r.sequence_no, prev_hash: r.prev_hash, ledger_version: r.ledger_version },
      payload: r.payload
    });
    if (expected !== r.record_hash) return { ok: false, reason: 'record_hash_mismatch', at: i };
    const errs = payloadErrors(r.payload, decisionDefs);
    if (errs.length) return { ok: false, reason: 'payload_invalid', at: i, errors: errs };
    const p = r.payload;
    const old = active.get(p.decision_id);
    if (old) {
      if (p.supersedes !== old.record_hash || p.decision_version === old.payload.decision_version) return { ok: false, reason: 'supersedes_invalid', at: i };
      states.set(old.record_hash, { status: 'SUPERSEDED', decision_id: p.decision_id, decision_version: old.payload.decision_version });
    } else if (p.supersedes !== null) return { ok: false, reason: 'first_supersedes_nonnull', at: i };
    active.set(p.decision_id, r);
    states.set(r.record_hash, { status: 'ACTIVE', decision_id: p.decision_id, decision_version: p.decision_version });
    prevHash = r.record_hash;
  }
  // dependency graph and stale propagation with reverse BFS
  const edges = new Map();
  const reverse = new Map([...active.keys()].map((id) => [id, []]));
  for (const [id, rec] of active) {
    const targets = (rec.payload.depends_on || []).map((pin) => pin.decision_id);
    edges.set(id, targets);
    for (const t of targets) { if (!reverse.has(t)) reverse.set(t, []); reverse.get(t).push(id); }
  }
  const stale = new Set();
  const queue = [];
  for (const [id, rec] of active) {
    for (const pin of rec.payload.depends_on || []) {
      const target = active.get(pin.decision_id);
      if (!target || target.record_hash !== pin.record_hash || target.payload.decision_version !== pin.decision_version) {
        if (!stale.has(id)) { stale.add(id); queue.push(id); }
        break;
      }
    }
  }
  const reasons = new Map();
  for (const id of queue) reasons.set(id, 'DIRECT_VERSION_OR_MISSING_DEPENDENCY');
  while (queue.length) {
    const cur = queue.shift();
    for (const dependent of reverse.get(cur) || []) {
      if (!stale.has(dependent)) { stale.add(dependent); reasons.set(dependent, 'TRANSITIVE_STALE_VIA:' + cur); queue.push(dependent); }
    }
  }
  // active cycle detection via DFS (for audit reporting; hash-pinned ledgers are generally acyclic)
  const color = new Map();
  let cycleDetected = false;
  function dfs(node) {
    color.set(node, 1);
    for (const nxt of edges.get(node) || []) {
      if (!active.has(nxt)) continue;
      if (color.get(nxt) === 1) { cycleDetected = true; return; }
      if (!color.has(nxt)) dfs(nxt);
    }
    color.set(node, 2);
  }
  for (const id of active.keys()) if (!color.has(id)) dfs(id);
  // gate independent implementation
  const missing = decisionDefs.map((d) => d.id).filter((id) => !active.has(id));
  let gate;
  if (options.forceChainInvalid) gate = { policyGate: 'GATE_CLOSED_LEDGER_INVALID', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED' };
  else if (missing.length) gate = { policyGate: 'GATE_CLOSED_INCOMPLETE_DECISIONS', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', missing, reviewRequired: [] };
  else if (stale.size) gate = { policyGate: 'GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', missing: [], reviewRequired: [...stale].sort() };
  else if (cycleDetected) gate = { policyGate: 'GATE_CLOSED_DEPENDENCY_CYCLE', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED' };
  else {
    const sel = {};
    for (const [id, r] of active) sel[id] = r.payload.selected_option_id;
    const conflicts = CONFLICT_RULES.filter(([, fn]) => fn(sel)).map(([id]) => id);
    if (conflicts.length) gate = { policyGate: 'GATE_CLOSED_CONFLICT_DETECTED', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', conflicts };
    else if (sel.D03 === 'TOPOLOGY_BOUNDARY_VERTEX' || ['TOPOLOGY_ORACLE_ONLY','COMBINED_GEOMETRY_AND_TOPOLOGY_ORACLE'].includes(sel.D07)) gate = { policyGate: 'GATE_CLOSED_EVIDENCE_DEPENDENCY', oracleGate: 'CLOSED', productionGate: 'PRODUCTION_GATE_CLOSED', evidenceDependency: 'ED-01' };
    else {
      const payloads = [...active.values()].map((r) => r.payload);
      const oracleGate = payloads.some((p) => p.oracle_impact === 'BLOCKS_ORACLE') ? 'ORACLE_GATE_CLOSED_POLICY_BLOCKS' : 'ORACLE_GATE_ELIGIBLE_PENDING_ORACLE_SPEC';
      const productionGate = payloads.some((p) => p.production_gate_impact === 'REQUIRES_PRODUCTION_REVIEW') ? 'PRODUCTION_GATE_CLOSED_REVIEW_REQUIRED' : 'PRODUCTION_GATE_CLOSED';
      gate = { policyGate: 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', oracleGate, productionGate, missing: [], reviewRequired: [] };
    }
  }
  return {
    ok: true, active, states, stale, staleReasons: Object.fromEntries([...stale].map((x) => [x, reasons.get(x)])),
    edges, cycleDetected, gate, entries: entries.length
  };
}
function snapshot(result) {
  if (!result.ok) return { ok: false, reason: result.reason };
  return {
    ok: true,
    active: [...result.active.entries()].map(([id, r]) => [id, r.record_hash, r.payload.decision_version]).sort((a, b) => a[0].localeCompare(b[0])),
    superseded: [...result.states.entries()].filter(([, s]) => s.status === 'SUPERSEDED').map(([h, s]) => [h, s.decision_id, s.decision_version]).sort(),
    reviewRequired: [...result.stale].sort(),
    gate: result.gate,
    cycleDetected: result.cycleDetected
  };
}
module.exports = { oracleReplay, snapshot, digest, canonical };
