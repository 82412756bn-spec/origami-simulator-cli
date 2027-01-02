'use strict';
/**
 * M6-59-CB independent read-only readiness evaluator.
 * Pure function: no filesystem writes, no BU/ledger writes, no provider calls.
 * Rules:
 *  - NOT_VERIFIED / NOT_TESTED / PARTIALLY_VERIFIED never auto-promote.
 *  - MOCK_ONLY / fixture evidence cannot satisfy real-infrastructure requirements.
 *  - Missing owner approval cannot be replaced by engineering tests.
 *  - identity verified != authorization granted; signature valid != source trusted;
 *    chain valid != import accepted; recovery complete != original history complete.
 *  - Any blocking dependency/gate incomplete keeps GATE_OWNER_DECISION_INTAKE_READY CLOSED.
 */
const ALLOWED_REQUIREMENT_STATUSES = [
  'VERIFIED', 'PARTIALLY_VERIFIED', 'NOT_VERIFIED',
  'OWNER_DECISION_REQUIRED', 'EXTERNAL_INFRASTRUCTURE_REQUIRED',
  'ENGINEERING_IMPLEMENTATION_REQUIRED', 'NOT_TESTED', 'NOT_APPLICABLE'
];
const GATE_OPENABLE_STATUSES = ['VERIFIED', 'NOT_APPLICABLE'];

function detectCycle(nodes, edgeFn) {
  const color = new Map();
  const stack = [];
  let cycle = null;
  function dfs(n) {
    if (cycle) return;
    color.set(n, 1);
    stack.push(n);
    for (const nxt of edgeFn(n) || []) {
      if (!nodes.has(nxt)) continue;
      if (color.get(nxt) === 1) {
        const idx = stack.indexOf(nxt);
        cycle = stack.slice(idx).concat([nxt]);
        return;
      }
      if (!color.get(nxt)) dfs(nxt);
      if (cycle) return;
    }
    stack.pop();
    color.set(n, 2);
  }
  for (const n of nodes) {
    if (!color.has(n)) dfs(n);
    if (cycle) break;
  }
  return cycle;
}

function evaluateReadiness(input) {
  const fixtureMode = input.fixture_mode === true;
  const inventory = input.inventory || { requirements: [] };
  const graph = input.dependency_graph || { gates: [], edges: [] };
  const evidenceMap = input.evidence || {};
  const requirements = inventory.requirements || [];
  const reqById = new Map(requirements.map((r) => [r.id || r.requirement_id, r]));
  const gates = graph.gates || [];
  const gateById = new Map(gates.map((g) => [g.id || g.gate_id, g]));

  const graphIntegrity = {
    dangling_requirement_dependencies: [],
    dangling_gate_requirement_refs: [],
    dangling_gate_dependencies: [],
    requirement_cycle: null,
    gate_cycle: null
  };
  for (const r of requirements) {
    const id = r.id || r.requirement_id;
    for (const d of r.dependency_ids || []) if (!reqById.has(d)) graphIntegrity.dangling_requirement_dependencies.push({ requirement_id: id, missing: d });
  }
  for (const g of gates) {
    const gid = g.id || g.gate_id;
    for (const rid of g.required_requirement_ids || []) if (!reqById.has(rid)) graphIntegrity.dangling_gate_requirement_refs.push({ gate_id: gid, missing: rid });
    for (const dep of g.depends_on_gates || []) if (!gateById.has(dep)) graphIntegrity.dangling_gate_dependencies.push({ gate_id: gid, missing: dep });
  }
  const reqNodeSet = new Set(reqById.keys());
  const gateNodeSet = new Set(gateById.keys());
  graphIntegrity.requirement_cycle = detectCycle(reqNodeSet, (n) => (reqById.get(n) || {}).dependency_ids || []);
  graphIntegrity.gate_cycle = detectCycle(gateNodeSet, (n) => (gateById.get(n) || {}).depends_on_gates || []);
  const cycleNodes = new Set([...(graphIntegrity.requirement_cycle || []), ...(graphIntegrity.gate_cycle || [])]);

  const evaluated = new Map();
  for (const r of requirements) {
    const id = r.id || r.requirement_id;
    const ev = evidenceMap[id] || {};
    const baseStatus = ev.status !== undefined ? ev.status : r.current_status;
    const out = {
      requirement_id: id,
      domain: r.domain,
      owner_role: r.owner_role,
      declared_status: r.current_status,
      evidence_status: ev.status || null,
      effective_status: baseStatus,
      verified_for_logical_gate: false,
      real_evidence_verified: false,
      mock_only_blocked: false,
      owner_approval_fixture_only: false,
      reasons: [],
      missing_evidence: [],
      dependency_unsatisfied: [],
      blocking_scope: r.blocking_scope || [],
      requires_owner_approval: r.requires_owner_approval === true,
      requires_real_infrastructure: r.requires_real_infrastructure === true
    };
    if (!ALLOWED_REQUIREMENT_STATUSES.includes(baseStatus)) {
      out.effective_status = 'NOT_VERIFIED';
      out.reasons.push('INVALID_OR_TAMPERED_STATUS');
      evaluated.set(id, out);
      continue;
    }
    if (baseStatus === 'NOT_APPLICABLE') {
      out.effective_status = 'NOT_APPLICABLE';
      out.verified_for_logical_gate = true;
      evaluated.set(id, out);
      continue;
    }
    if (baseStatus !== 'VERIFIED') {
      out.effective_status = baseStatus;
      out.reasons.push('STATUS:' + baseStatus);
      out.missing_evidence = Array.isArray(r.required_evidence) ? [...r.required_evidence] : [];
      evaluated.set(id, out);
      continue;
    }
    // VERIFIED claim must survive evidence, tamper, schema, mock, owner, dependency checks.
    let effective = 'VERIFIED';
    let logical = true;
    let real = true;
    if (!Array.isArray(ev.evidence_refs) || ev.evidence_refs.length === 0) {
      effective = 'NOT_VERIFIED'; logical = false; real = false;
      out.reasons.push('EVIDENCE_REFERENCE_MISSING');
      out.missing_evidence = Array.isArray(r.required_evidence) ? [...r.required_evidence] : [];
    }
    if (ev.tampered === true) {
      effective = 'NOT_VERIFIED'; logical = false; real = false;
      out.reasons.push('EVIDENCE_TAMPERED');
    }
    if (ev.schema_version !== undefined && r.required_schema_version && ev.schema_version !== r.required_schema_version) {
      effective = 'NOT_VERIFIED'; logical = false; real = false;
      out.reasons.push('SCHEMA_VERSION_MISMATCH');
    }
    if (r.requires_real_infrastructure === true && ev.verification_mode !== 'REAL_EXTERNAL') {
      effective = 'NOT_VERIFIED'; logical = false; real = false;
      out.mock_only_blocked = true;
      out.reasons.push('MOCK_ONLY_NOT_REAL_INFRASTRUCTURE');
    }
    if (r.requires_owner_approval === true) {
      if (ev.owner_approval_status === 'FORGED') {
        effective = 'NOT_VERIFIED'; logical = false; real = false;
        out.reasons.push('OWNER_APPROVAL_FORGED');
      } else if (ev.owner_approval_status !== 'APPROVED' || !ev.owner_approval_ref) {
        effective = 'OWNER_DECISION_REQUIRED'; logical = false; real = false;
        out.reasons.push('OWNER_APPROVAL_MISSING');
        out.missing_evidence.push('valid owner approval reference');
      } else if (ev.owner_approval_verification !== 'REAL_EXTERNAL') {
        out.owner_approval_fixture_only = true;
        real = false;
        out.reasons.push('OWNER_APPROVAL_FIXTURE_ONLY_NOT_REAL');
      }
    }
    if (effective === 'VERIFIED' && ev.verification_mode !== 'REAL_EXTERNAL') {
      real = false;
      if (!out.reasons.includes('EVIDENCE_NOT_REAL_EXTERNAL')) out.reasons.push('EVIDENCE_NOT_REAL_EXTERNAL');
    }
    out.effective_status = effective;
    out.verified_for_logical_gate = logical;
    out.real_evidence_verified = logical && real;
    evaluated.set(id, out);
  }

  // Propagate unsatisfied requirement dependencies until fixed point.
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of requirements) {
      const id = r.id || r.requirement_id;
      const cur = evaluated.get(id);
      if (!cur || cur.effective_status === 'NOT_APPLICABLE') continue;
      const unmet = (r.dependency_ids || []).filter((d) => {
        const dep = evaluated.get(d);
        return !dep || !GATE_OPENABLE_STATUSES.includes(dep.effective_status);
      });
      if (unmet.length) {
        cur.dependency_unsatisfied = unmet;
        for (const d of unmet) {
          const reason = 'DEPENDENCY_NOT_VERIFIED:' + d;
          if (!cur.reasons.includes(reason)) cur.reasons.push(reason);
        }
        if (cur.effective_status === 'VERIFIED') {
          cur.effective_status = 'NOT_VERIFIED';
          cur.verified_for_logical_gate = false;
          cur.real_evidence_verified = false;
          changed = true;
        }
      }
    }
  }
  for (const node of cycleNodes) {
    if (evaluated.has(node)) {
      const cur = evaluated.get(node);
      cur.effective_status = 'NOT_VERIFIED';
      cur.verified_for_logical_gate = false;
      cur.real_evidence_verified = false;
      if (!cur.reasons.includes('DEPENDENCY_CYCLE')) cur.reasons.push('DEPENDENCY_CYCLE');
    }
  }

  // Evaluate gates recursively with gate dependencies.
  const gateMemo = new Map();
  const visiting = new Set();
  function evalGate(gid) {
    if (gateMemo.has(gid)) return gateMemo.get(gid);
    if (visiting.has(gid)) {
      const res = { gate_id: gid, logical_status: 'CLOSED', real_status: 'CLOSED', blocking_reasons: ['GATE_DEPENDENCY_CYCLE'], blocking_requirements: [], dependency_paths: [] };
      gateMemo.set(gid, res);
      return res;
    }
    visiting.add(gid);
    const g = gateById.get(gid);
    if (!g) {
      visiting.delete(gid);
      const res = { gate_id: gid, logical_status: 'CLOSED', real_status: 'CLOSED', blocking_reasons: ['UNKNOWN_GATE'], blocking_requirements: [], dependency_paths: [] };
      gateMemo.set(gid, res);
      return res;
    }
    const blockingRequirements = [];
    for (const rid of g.required_requirement_ids || []) {
      const ev = evaluated.get(rid);
      if (!ev) { blockingRequirements.push({ requirement_id: rid, effective_status: 'MISSING', owner_role: 'UNKNOWN', reasons: ['REQUIREMENT_NOT_IN_INVENTORY'], missing_evidence: [] }); continue; }
      if (!GATE_OPENABLE_STATUSES.includes(ev.effective_status)) {
        blockingRequirements.push({ requirement_id: rid, effective_status: ev.effective_status, owner_role: ev.owner_role, reasons: [...ev.reasons], missing_evidence: [...ev.missing_evidence] });
      }
    }
    const dependencyBlocks = [];
    const dependencyPaths = [];
    for (const dep of g.depends_on_gates || []) {
      const dg = evalGate(dep);
      if (dg.logical_status !== 'OPEN') {
        dependencyBlocks.push('DEPENDENCY_GATE_CLOSED:' + dep);
        dependencyPaths.push(dep);
        for (const br of dg.blocking_reasons || []) if (!dependencyBlocks.includes('DEPENDENCY_GATE_CLOSED:' + dep + ':' + br)) dependencyPaths.push(dep + ':' + br);
      }
    }
    if (cycleNodes.has(gid)) dependencyBlocks.push('GATE_DEPENDENCY_CYCLE');
    const goal = (r) => (r.domain === 'R-H' ? 'GATE_AUDIT_OPERATIONS_READY' : `DOMAIN_${r.domain}`);
    const logicalClosed = blockingRequirements.length > 0 || dependencyBlocks.length > 0;
    const blockingReasons = [];
    if (blockingRequirements.length) {
      blockingReasons.push('REQUIREMENTS_NOT_SATISFIED:' + blockingRequirements.map((x) => x.requirement_id + '=' + x.effective_status).join(','));
      for (const br of blockingRequirements) {
        for (const reason of br.reasons || []) blockingReasons.push(br.requirement_id + ':' + reason);
      }
    }
    for (const d of dependencyBlocks) blockingReasons.push(d);
    const realBlockers = [];
    if (logicalClosed) realBlockers.push('LOGICAL_GATE_CLOSED');
    else {
      for (const rid of g.required_requirement_ids || []) {
        const ev = evaluated.get(rid);
        if (ev && ev.effective_status === 'VERIFIED' && !ev.real_evidence_verified) {
          realBlockers.push('REAL_EVIDENCE_NOT_VERIFIED:' + rid);
        }
      }
      for (const dep of g.depends_on_gates || []) {
        const dg = evalGate(dep);
        if (dg.real_status !== 'OPEN') realBlockers.push('DEPENDENCY_GATE_REAL_CLOSED:' + dep);
      }
    }
    const res = {
      gate_id: gid,
      gate_name: g.gate_name || gid,
      logical_status: logicalClosed ? 'CLOSED' : 'OPEN',
      real_status: (logicalClosed || realBlockers.length) ? 'CLOSED' : 'OPEN',
      blocking_reasons: blockingReasons,
      blocking_requirements: blockingRequirements,
      missing_evidence: blockingRequirements.flatMap((b) => b.missing_evidence),
      dependency_paths: [...new Set(dependencyPaths)],
      real_blockers: [...new Set(realBlockers)]
    };
    visiting.delete(gid);
    gateMemo.set(gid, res);
    return res;
  }
  const gateResults = gates.map((g) => evalGate(g.id || g.gate_id));

  const cacheStale = [];
  const cached = input.cached_gate_states || {};
  for (const gr of gateResults) {
    if (cached[gr.gate_id] !== undefined) {
      const expected = gr.logical_status;
      const cachedVal = cached[gr.gate_id] && typeof cached[gr.gate_id] === 'object' ? cached[gr.gate_id].logical_status : cached[gr.gate_id];
      if (cachedVal !== expected) cacheStale.push({ gate_id: gr.gate_id, cached: cachedVal, recomputed: expected });
    }
  }
  const overallGate = gateResults.find((g) => g.gate_id === 'GATE_OWNER_DECISION_INTAKE_READY') || { gate_id: 'GATE_OWNER_DECISION_INTAKE_READY', logical_status: 'CLOSED', real_status: 'CLOSED', blocking_reasons: ['OVERALL_GATE_NOT_DEFINED'], blocking_requirements: [] };
  const nonAutoDecidable = [
    'D01-D11 policy semantics', 'rejected-decision contract/schema/lifecycle/authority',
    'identity-to-owner binding policy', 'authorization role/separation policy',
    'external source trust policy', 'recovery operator authorization',
    'emergency closure/manual override authorization', 'same-person multi-role policy'
  ];
  const missingEvidence = [...new Set(gateResults.flatMap((g) => g.missing_evidence || []))];
  const blockingReasons = gateResults.flatMap((g) => (g.blocking_reasons || []).map((r) => g.gate_id + ':' + r));
  return {
    evaluator_version: 'CB-READINESS-EVALUATOR-V1',
    read_only: true,
    writes_bu: false,
    writes_ledger: false,
    fixture_mode: fixtureMode,
    fixture_mode_note: fixtureMode ? 'FIXTURE LOGIC ONLY: not real provider, identity, signature, authorization, or owner approval evidence' : null,
    graph_integrity: graphIntegrity,
    cycle_detected: cycleNodes.size > 0,
    cache_stale_detected: cacheStale.length > 0,
    cache_stale_entries: cacheStale,
    cache_policy: 'cached gate state is never trusted; recomputed from current evidence',
    requirements: [...evaluated.values()],
    gates: gateResults,
    overall: {
      gate: 'GATE_OWNER_DECISION_INTAKE_READY',
      logical_status: overallGate.logical_status,
      real_status: overallGate.real_status,
      real_owner_decision_intake_ready: !fixtureMode && overallGate.real_status === 'OPEN',
      dry_run_logical_ready: overallGate.logical_status === 'OPEN',
      fixture_only_gate_would_open: fixtureMode && overallGate.logical_status === 'OPEN',
      blocking_gate_count: gateResults.filter((g) => g.logical_status === 'CLOSED').length,
      blocking_reasons: blockingReasons,
      missing_evidence: missingEvidence,
      non_auto_decidable: nonAutoDecidable
    }
  };
}

module.exports = { ALLOWED_REQUIREMENT_STATUSES, GATE_OPENABLE_STATUSES, detectCycle, evaluateReadiness };
