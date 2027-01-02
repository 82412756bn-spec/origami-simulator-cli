'use strict';
/**
 * M6-59-CC readiness evaluator extension (candidate V2, read-only, deterministic).
 * It does NOT modify CB evaluator; it consumes CB evaluator read-only.
 * Adds: work package completion, owner approval status, external provider availability,
 * evidence authenticity/revocation/expiration/schema compatibility, integration test completion,
 * real crash-test completion, revalidation, and cache-stale rejection.
 */
const path = require('path');
const CBEvaluator = require(path.join(__dirname, '..', '..', 'm6-59-cb', 'prototype', 'readiness-evaluator.js'));
const REQUIRED_SCHEMA_VERSION = 'CC-CONTRACT-V2-CANDIDATE';

function evaluateReadinessExtension(input) {
  const fixtureMode = input.fixture_mode === true;
  const inventory = input.inventory || { requirements: [] };
  const graph = input.dependency_graph || { gates: [] };
  const workPackages = input.work_packages || [];
  const wpStatus = input.work_package_status || {};
  const evidenceRecords = input.evidence_records || {};
  const ownerApprovals = input.owner_approvals || {};
  const externalStatus = input.external_status || {};
  const integration = input.integration_status || {};
  const requirements = inventory.requirements || [];
  const wpByReq = new Map();
  for (const wp of workPackages) for (const rid of wp.requirement_ids || []) wpByReq.set(rid, wp.work_package_id);
  const extensionIssues = new Map();
  const transformedEvidence = {};
  const reqExt = [];

  function providerFor(req) {
    if (req.domain === 'R-C') return 'identity_provider';
    if (req.domain === 'R-D') return 'key_service';
    if (req.domain === 'R-E') return 'authorization_registry';
    if (req.domain === 'R-F') return 'source_trust_registry';
    if (req.requirement_id === 'RG-02') return 'crash_test_environment';
    return null;
  }

  for (const req of requirements) {
    const rid = req.requirement_id;
    const ev = evidenceRecords[rid];
    const issues = [];
    const wpId = wpByReq.get(rid);
    if (wpId) {
      const ws = wpStatus[wpId];
      if (!ws || ws.completed !== true) issues.push('WORK_PACKAGE_INCOMPLETE:' + wpId);
      else {
        if (ws.tests_passed !== true) issues.push('WORK_PACKAGE_TESTS_FAILED:' + wpId);
        if (!Array.isArray(ws.evidence_artifacts) || ws.evidence_artifacts.length === 0) issues.push('WORK_PACKAGE_EVIDENCE_MISSING:' + wpId);
      }
    }
    if (!ev) {
      issues.push('EVIDENCE_RECORD_MISSING');
    } else {
      if (!ev.artifact_hash) issues.push('EVIDENCE_HASH_MISSING');
      if (ev.hash_valid === false) issues.push('EVIDENCE_HASH_INVALID');
      if (ev.verification_result !== 'PASS') issues.push('EVIDENCE_VERIFICATION_NOT_PASS');
      if (ev.signature_valid !== true) issues.push('EVIDENCE_SIGNATURE_INVALID');
      if (ev.authorization_valid !== true) issues.push('EVIDENCE_AUTHORIZATION_INVALID');
      if (ev.revoked === true) issues.push('EVIDENCE_REVOKED');
      if (ev.expired === true) issues.push('EVIDENCE_EXPIRED');
      if (ev.tampered === true) issues.push('EVIDENCE_TAMPERED');
      if (ev.schema_version !== (req.required_schema_version ? REQUIRED_SCHEMA_VERSION : REQUIRED_SCHEMA_VERSION)) issues.push('EVIDENCE_SCHEMA_INCOMPATIBLE');
      if (ev.mock_only === true && req.requires_real_infrastructure === true) issues.push('MOCK_EVIDENCE_NOT_REAL');
      if (ev.reviewer_role_valid === false) issues.push('REVIEWER_ROLE_UNAUTHORIZED');
      if (ev.manual_confirmation_required !== false && !ev.approval_reference) issues.push('APPROVAL_REFERENCE_MISSING');
      if (ev.approval_verification === 'FIXTURE_ONLY' && req.requires_owner_approval === true) issues.push('OWNER_APPROVAL_FIXTURE_ONLY');
    }
    if (req.requires_owner_approval) {
      const oa = ownerApprovals[rid];
      if (!oa) issues.push('OWNER_APPROVAL_PENDING');
      else if (oa.status === 'FORGED') issues.push('OWNER_APPROVAL_FORGED');
      else if (oa.status !== 'APPROVED') issues.push('OWNER_APPROVAL_PENDING');
      else {
        if (!oa.approval_reference) issues.push('APPROVAL_REFERENCE_MISSING');
        if (oa.approval_verification !== 'REAL_EXTERNAL') issues.push('OWNER_APPROVAL_FIXTURE_ONLY');
      }
    }
    const provider = providerFor(req);
    if (provider && externalStatus[provider] !== 'AVAILABLE') issues.push('PROVIDER_MISSING:' + provider);
    extensionIssues.set(rid, issues);
    reqExt.push({ requirement_id: rid, work_package_id: wpId || null, provider_required: provider, provider_status: provider ? (externalStatus[provider] || 'MISSING') : 'NOT_REQUIRED', extension_issues: issues });

    const oa = ownerApprovals[rid];
    transformedEvidence[rid] = {
      status: issues.length ? 'NOT_VERIFIED' : 'VERIFIED',
      evidence_refs: ev && ev.artifact_hash ? ['cc:evidence:' + ev.artifact_hash] : [],
      verification_mode: ev && ev.mock_only ? 'MOCK_ONLY' : (ev && ev.verification_mode ? ev.verification_mode : (issues.length ? 'NONE' : 'REAL_EXTERNAL')),
      owner_approval_status: req.requires_owner_approval ? (oa ? (oa.status || 'MISSING') : 'MISSING') : 'NOT_REQUIRED',
      owner_approval_ref: oa && oa.approval_reference ? oa.approval_reference : null,
      owner_approval_verification: oa && oa.approval_verification ? oa.approval_verification : 'FIXTURE_ONLY',
      schema_version: ev && ev.schema_version === REQUIRED_SCHEMA_VERSION ? (req.required_schema_version || 'CB-CONTRACT-V1') : (ev ? ev.schema_version : 'MISSING'),
      tampered: !!(ev && ev.tampered)
    };
  }

  const cbResult = CBEvaluator.evaluateReadiness({
    inventory,
    responsibility_matrix: input.responsibility_matrix,
    dependency_graph: graph,
    evidence: transformedEvidence,
    cached_gate_states: input.cached_gate_states || {},
    fixture_mode: fixtureMode
  });

  const reqIssueMap = new Map(reqExt.map((r) => [r.requirement_id, r.extension_issues]));
  const gates = cbResult.gates.map((g) => {
    const gdef = (graph.gates || []).find((x) => x.id === g.gate_id || x.gate_id === g.gate_id) || {};
    const extraReasons = [];
    const extraBlockingReqs = [];
    for (const rid of gdef.required_requirement_ids || []) {
      const issues = reqIssueMap.get(rid) || [];
      for (const issue of issues) extraReasons.push('EXTENSION_BLOCKER:' + rid + ':' + issue);
      if (issues.length) {
        const reqObj = requirements.find((r) => r.requirement_id === rid) || {};
        extraBlockingReqs.push({ requirement_id: rid, extension_issues: issues, owner_role: reqObj.owner_role || 'UNKNOWN' });
      }
    }
    if (['GATE_DURABLE_PERSISTENCE_READY','GATE_RECOVERY_READY'].includes(g.gate_id) && integration.real_crash_tests !== 'PASSED') {
      extraReasons.push('REAL_CRASH_TESTS_NOT_PASSED');
    }
    if (g.gate_id === 'GATE_OWNER_DECISION_INTAKE_READY' && integration.integration_acceptance !== 'PASSED') {
      extraReasons.push('INTEGRATION_ACCEPTANCE_NOT_PASSED');
    }
    const logicalClosed = g.logical_status === 'CLOSED' || extraReasons.length > 0;
    const realClosed = g.real_status === 'CLOSED' || logicalClosed || extraReasons.length > 0;
    return {
      ...g,
      logical_status: logicalClosed ? 'CLOSED' : 'OPEN',
      real_status: realClosed ? 'CLOSED' : 'OPEN',
      blocking_reasons: [...new Set([...(g.blocking_reasons || []), ...extraReasons])],
      extension_blocking_requirements: extraBlockingReqs,
      extension_reasons: [...new Set(extraReasons)]
    };
  });
  // Propagate extension-induced closures through gate dependencies (fixed point).
  let gateChanged = true;
  while (gateChanged) {
    gateChanged = false;
    for (const g of gates) {
      if (g.logical_status === 'CLOSED') continue;
      const gdef = (graph.gates || []).find((x) => (x.id || x.gate_id) === g.gate_id) || {};
      for (const dep of gdef.depends_on_gates || []) {
        const dg = gates.find((x) => x.gate_id === dep);
        if (dg && dg.logical_status === 'CLOSED') {
          g.logical_status = 'CLOSED';
          g.real_status = 'CLOSED';
          const reason = 'DEPENDENCY_GATE_CLOSED:' + dep;
          if (!g.blocking_reasons.includes(reason)) g.blocking_reasons.push(reason);
          g.dependency_paths = [...new Set([...(g.dependency_paths || []), dep])];
          gateChanged = true;
          break;
        }
      }
    }
  }
  const overallGate = gates.find((g) => g.gate_id === 'GATE_OWNER_DECISION_INTAKE_READY') || { logical_status: 'CLOSED', real_status: 'CLOSED', blocking_reasons: ['OVERALL_GATE_MISSING'] };
  const blockingReasons = gates.flatMap((g) => (g.blocking_reasons || []).map((r) => g.gate_id + ':' + r));
  return {
    evaluator_version: 'CC-READINESS-EVALUATOR-EXTENSION-V2-CANDIDATE',
    read_only: true,
    writes_bu: false,
    writes_ledger: false,
    does_not_modify_cb_evaluator: true,
    fixture_mode: fixtureMode,
    fixture_mode_note: fixtureMode ? 'FIXTURE LOGIC ONLY — not real provider/owner/evidence acceptance' : null,
    required_schema_version: REQUIRED_SCHEMA_VERSION,
    base_cb_evaluator_version: cbResult.evaluator_version,
    graph_integrity: cbResult.graph_integrity,
    cycle_detected: cbResult.cycle_detected,
    cache_stale_detected: cbResult.cache_stale_detected,
    cache_stale_entries: cbResult.cache_stale_entries,
    work_package_status: wpStatus,
    requirements: cbResult.requirements.map((r) => ({ ...r, extension_issues: reqIssueMap.get(r.requirement_id) || [] })),
    extension_requirements: reqExt,
    gates,
    overall: {
      gate: 'GATE_OWNER_DECISION_INTAKE_READY',
      logical_status: overallGate.logical_status,
      real_status: overallGate.real_status,
      real_owner_decision_intake_ready: !fixtureMode && overallGate.real_status === 'OPEN',
      dry_run_logical_ready: overallGate.logical_status === 'OPEN',
      fixture_only_gate_would_open: fixtureMode && overallGate.logical_status === 'OPEN',
      blocking_gate_count: gates.filter((g) => g.logical_status === 'CLOSED').length,
      blocking_reasons: blockingReasons,
      integration_acceptance: integration.integration_acceptance || 'MISSING',
      real_crash_tests: integration.real_crash_tests || 'MISSING'
    }
  };
}

module.exports = { REQUIRED_SCHEMA_VERSION, evaluateReadinessExtension };
