'use strict';
/**
 * M6-59-Q — Independent Reference Precedence Evaluator
 * Independent implementation. Does NOT import shadow-policy-engine-v2, the O evaluator,
 * or the P canonical evaluator. Computes geometry fact, FaceHealth status and policy action
 * as three separate layers from raw labels/structured evidence.
 */

const DECISIONS = ['admit_candidate', 'reject', 'quarantine', 'review_required', 'defer'];
const KNOWN_LABEL_PATTERNS = [
  /^premise_invalid/, /^premise_needs_review_strict_inside/, /^premise_needs_review_ambiguous/,
  /^required_pair_quarantine:face-health-invalid/, /^required_pair_quarantine:CF\/BF pseudo-variable/,
  /^required_pair_quarantine:boundary-touch$/, /^required_pair_quarantine:degenerate-contact$/,
  /^required_pair_quarantine:ambiguous$/, /^required_pair_quarantine:zero-area-face$/,
  /^required_pair_not_variable:relation:self$/, /^required_pair_V_topology_pending:cell_support_absent$/,
  /^required_pair_not_variable:relation:(disjoint|degenerate-contact|boundary-touch|zero-area-face|ambiguous)$/
];
const KNOWN_PRIMARY = new Set([
  'determinate_invalid_constraint_premise_or_structure', 'geometry_fact_false',
  'facehealth_or_zero_area_disallowed', 'evidence_insufficient_or_ambiguous',
  'policy_undecided_strict_inside_or_review', 'variable_not_admitted_topology_pending',
  'other_or_unclassified', 'valid', 'candidate_valid'
]);
const NON_POSITIVE = new Set(['disjoint', 'boundary-touch', 'boundary_touch', 'degenerate-contact', 'degenerate_contact', 'zero-area-face', 'zero_area_face']);

function hasLabel(labels, re) { return labels.some((l) => re.test(l)); }

function parseLayers(input) {
  const labels = Array.isArray(input.labels) ? input.labels.slice() : [];
  const ge = input.geometry_evidence && typeof input.geometry_evidence === 'object' ? input.geometry_evidence : {};
  const fh = input.facehealth_evidence && typeof input.facehealth_evidence === 'object' ? input.facehealth_evidence : {};
  const pv = input.premise_validation && typeof input.premise_validation === 'object' ? input.premise_validation : {};
  const eps = input.eps_context && typeof input.eps_context === 'object' ? input.eps_context : null;

  // ---------- premise / structural layer folded into geometry fact evidence ----------
  const structuralPremise = hasLabel(labels, /non_unique_quad|non_collinear_edges|relation:self/) || pv.independent_invalid === true;
  const genericPremise = hasLabel(labels, /^premise_invalid/) || pv.status === 'invalid' || pv.valid === false;

  // ---------- Layer 2: FaceHealth ----------
  let fhStatus = fh.status || fh.valid === true ? (fh.status || 'valid') : (fh.status || 'unknown');
  if (fh.valid === false && !fh.status) fhStatus = 'invalid';
  const fhLabels = [];
  if (hasLabel(labels, /self-intersect/)) { fhLabels.push('self_intersect'); fhStatus = 'self_intersect'; }
  if (hasLabel(labels, /zero-area-face/)) { fhLabels.push('zero_area'); fhStatus = 'zero_area'; }
  if (hasLabel(labels, /degenerate-sliver/)) { fhLabels.push('degenerate_sliver'); fhStatus = 'degenerate_sliver'; }
  if (hasLabel(labels, /collapsed/)) { fhLabels.push('collapsed'); fhStatus = 'collapsed'; }
  if (hasLabel(labels, /folded-area-inconsistent/)) { fhLabels.push('folded_area_inconsistent'); fhStatus = 'folded_area_inconsistent'; }
  const fhInvalid = fh.valid === false || fhLabels.length > 0 || /face-health-invalid|zero-area-face/.test(labels.join(' '));
  const fhUnknown = !fhInvalid && fh.valid !== true && fhStatus === 'unknown';
  const faceHealth = {
    status: fhInvalid ? fhStatus : (fh.valid === true ? 'valid' : fhStatus),
    invalid: fhInvalid,
    unknown: fhUnknown,
    basis: fhLabels.length ? fhLabels : (fh.status ? [fh.status] : []),
    evidence_labels: labels.filter((l) => /face-health-invalid|self-intersect|degenerate-sliver|zero-area-face|collapsed|folded-area/.test(l)),
    missing_evidence: fhUnknown ? ['facehealth_status'] : []
  };

  // ---------- Layer 1: Geometry Fact ----------
  let relation = ge.relation || null;
  if (!relation) {
    if (hasLabel(labels, /geometry disjoint|relation:disjoint/)) relation = 'disjoint';
    else if (hasLabel(labels, /zero-area-face/)) relation = 'zero-area-face';
    else if (hasLabel(labels, /degenerate-contact/)) relation = 'degenerate-contact';
    else if (hasLabel(labels, /boundary-touch/)) relation = 'boundary-touch';
    else if (ge.positive_area_overlap === true || ge.relation === 'positive-area-overlap') relation = 'positive-area-overlap';
  }
  let proofLevel = ge.proof || ge.proof_level || null;
  if (!proofLevel) {
    if (/geometry disjoint|relation:disjoint/.test(labels.join(' ')) || /boundary-touch/.test(labels.join(' ')) || /degenerate-contact/.test(labels.join(' '))) proofLevel = 'exact';
    else proofLevel = 'unknown';
  }
  const nonPositive = ge.exact_non_positive === true || (relation ? NON_POSITIVE.has(relation) : false);
  const zeroArea = hasLabel(labels, /zero-area-face/);
  const derivedSliver = hasLabel(labels, /face-health-invalid:degenerate-sliver/);
  const geoLabelFalse = hasLabel(labels, /geometry disjoint|boundary-touch|degenerate-contact|zero-area-face|relation:disjoint/) || nonPositive;

  let causalRelation = ge.causal_relation || null;
  let independent = ge.independent_from_facehealth;
  if (independent === undefined || independent === null) {
    if (!fhInvalid) independent = null;
    else if (zeroArea) independent = false;
    else if (derivedSliver) independent = false;
    else independent = null; // co-occurrence alone cannot establish independence
  }
  if (!causalRelation) {
    if (!fhInvalid) {
      causalRelation = nonPositive ? 'no_facehealth_conflict' : 'none';
    } else if (zeroArea) {
      causalRelation = 'shared_cause';
    } else if (derivedSliver) {
      causalRelation = 'derived_from_facehealth';
    } else if (independent === true && proofLevel === 'exact') {
      causalRelation = 'independent';
    } else if (geoLabelFalse) {
      causalRelation = 'unknown';
    } else {
      causalRelation = 'none';
    }
  }
  if (independent === null && causalRelation === 'independent') independent = true;
  const geometryFact = {
    relation: relation || 'unknown',
    non_positive: nonPositive,
    proof_level: proofLevel,
    proof_source: ge.source || (labels.length ? 'label-derived' : 'missing'),
    independent_from_facehealth: independent,
    causal_relation: causalRelation,
    structural_premise: structuralPremise ? 'independent_invalid' : (genericPremise ? 'generic_invalid' : 'not_invalid_or_unknown'),
    generic_premise_invalid: genericPremise,
    eps_context: eps,
    evidence_labels: labels.filter((l) => /geometry disjoint|boundary-touch|degenerate-contact|zero-area-face|premise_invalid/.test(l)),
    missing_evidence: []
  };
  if (fhInvalid && geoLabelFalse && causalRelation === 'unknown') geometryFact.missing_evidence.push('independent_causal_evidence_between_geometry_and_facehealth');
  if (fhInvalid && causalRelation === 'shared_cause') geometryFact.missing_evidence.push('independent_geometry_proof_separate_from_shared_cause');
  if (fhInvalid && causalRelation === 'derived_from_facehealth') geometryFact.missing_evidence.push('geometry_proof_not_derived_from_facehealth');
  if (fhInvalid && fhStatus === 'self_intersect') geometryFact.missing_evidence.push('exact_geometry_for_self_intersect_face');

  return { labels, ge, fh, pv, eps, structuralPremise, genericPremise, faceHealth, geometryFact, fhInvalid, fhUnknown };
}

function evaluatePrecedence(input) {
  input = input || {};
  const p = parseLayers(input);
  const labels = p.labels;
  const unknownLabels = labels.filter((l) => !KNOWN_LABEL_PATTERNS.some((re) => re.test(l)));
  const primary = input.primary_semantic;
  const primaryUnknown = primary !== null && primary !== undefined && !KNOWN_PRIMARY.has(primary);
  const provenanceMissing = input.provenance === null || input.provenance === undefined || input.provenance === '' ||
    (typeof input.provenance === 'object' && Object.keys(input.provenance).length === 0);
  const topologyPending = hasLabel(labels, /V_topology_pending/) ||
    (Array.isArray(input.required_pairs) && input.required_pairs.some((x) => x && x.v_state === 'V_topology_pending'));
  const ambiguous = hasLabel(labels, /ambiguous|needs_review_ambiguous/) || p.pv.status === 'ambiguous' ||
    p.ge.proof === 'sampling-estimate' || p.ge.ambiguous === true;
  const strictInside = hasLabel(labels, /strict_inside/) || p.pv.status === 'strict-inside';
  const epsSensitive = !!(p.eps && (p.eps.eps_sensitive === true || (p.eps.class_by_eps && new Set(Object.values(p.eps.class_by_eps)).size > 1)));
  const failClosed = provenanceMissing || unknownLabels.length > 0 || primaryUnknown;

  const trace = [];
  const add = (step, detail) => trace.push({ step, detail });

  let action, rule, reason, precedenceStatus, dualStatus = null, secondaryAction = null;
  const conditions = [];
  const unresolved = [];
  const conflictEvidence = [];

  if (failClosed) {
    action = 'review_required'; rule = 'REF-Q-FC-01';
    reason = 'fail_closed: missing provenance / unknown label / unknown primary';
    precedenceStatus = 'approved_fail_closed';
    if (provenanceMissing) unresolved.push('provenance_missing');
    if (unknownLabels.length) unresolved.push('unknown_label_preserved');
    if (primaryUnknown) unresolved.push('unknown_primary_preserved');
    add('fail_closed', { provenanceMissing, unknownLabels, primaryUnknown });
  } else if (p.structuralPremise) {
    action = 'reject'; rule = 'REF-Q-REJ-01';
    reason = 'independent structural premise invalid';
    precedenceStatus = 'approved';
    add('structural_premise', 'independent invalid premise precedes FaceHealth and topology status');
  } else if (topologyPending) {
    if (p.fhInvalid) {
      action = 'defer'; rule = 'REF-Q-DEF-01';
      reason = 'topology pending with coexisting FaceHealth invalid; precedence unresolved, dual status preserved';
      precedenceStatus = 'unresolved';
      secondaryAction = 'quarantine';
      dualStatus = { topology_state: 'V_topology_pending', facehealth_status: p.faceHealth.status, secondary_action: 'quarantine' };
      conflictEvidence.push('topology_pending', 'facehealth_invalid');
      unresolved.push('precedence_topology_pending_vs_facehealth_invalid');
      add('topology_facehealth', 'keep both states; no fixed primary/secondary precedence approved');
    } else if (p.geometryFact.non_positive && p.geometryFact.proof_level === 'exact' && p.geometryFact.independent_from_facehealth === true) {
      action = 'defer'; rule = 'REF-Q-DEF-01';
      reason = 'topology pending with independent exact geometry non-positive; precedence unresolved';
      precedenceStatus = 'unresolved';
      secondaryAction = 'reject_candidate';
      dualStatus = { topology_state: 'V_topology_pending', geometry_fact: p.geometryFact.relation, secondary_action: 'reject_candidate' };
      conflictEvidence.push('topology_pending', 'independent_exact_geometry_non_positive');
      unresolved.push('precedence_topology_pending_vs_independent_geometry');
      add('topology_geometry', 'keep topology defer and independent geometry reject candidate');
    } else {
      action = 'defer'; rule = 'REF-Q-DEF-01';
      reason = 'topology pending: cell support absent';
      precedenceStatus = 'approved_with_conditions';
      conditions.push('topology pending must not be upgraded to variable admission');
      if (p.fhUnknown || p.faceHealth.unknown) unresolved.push('facehealth_status_unknown');
      add('topology_pending', { facehealth: p.faceHealth.status, geometry: p.geometryFact.relation });
    }
  } else if (p.fhInvalid) {
    const g = p.geometryFact;
    if (g.non_positive && g.proof_level === 'exact' && g.causal_relation === 'independent') {
      action = 'quarantine'; rule = 'REF-Q-QUA-01';
      reason = 'independent exact geometry non-positive coexists with FaceHealth invalid; precedence unresolved; quarantine is fail-safe';
      precedenceStatus = 'unresolved';
      secondaryAction = 'reject_candidate';
      dualStatus = { geometry_fact: 'exact_non_positive_independent', facehealth_status: p.faceHealth.status, secondary_action: 'reject_candidate' };
      conflictEvidence.push('independent_exact_geometry_non_positive', 'facehealth_invalid');
      unresolved.push('precedence_independent_geometry_reject_vs_facehealth_quarantine');
      add('independent_geometry_vs_facehealth', 'conflict preserved; no approved priority');
    } else if (g.causal_relation === 'shared_cause') {
      action = 'quarantine'; rule = 'REF-Q-QUA-02';
      reason = 'geometry non-positive shares underlying cause with FaceHealth invalid';
      precedenceStatus = 'approved_with_conditions';
      conditions.push('do not report shared-cause geometry as independent exact geometry evidence');
      conditions.push('no geometry-only reject claim from shared cause');
      unresolved.push('independent_geometry_proof_absent_shared_cause');
      add('shared_cause', 'quarantine under N2 D/E-with-shared-cause');
    } else if (g.causal_relation === 'derived_from_facehealth') {
      action = 'quarantine'; rule = 'REF-Q-QUA-03';
      reason = 'geometry relation derived from FaceHealth invalid (degenerate sliver)';
      precedenceStatus = 'approved_with_conditions';
      conditions.push('geometry fact must be labelled derived_from_facehealth');
      conditions.push('no independent geometry reject claim');
      unresolved.push('independent_geometry_proof_absent_derived');
      add('derived_geometry', 'quarantine under N2 D');
    } else if (g.causal_relation === 'unknown') {
      action = 'quarantine'; rule = 'REF-Q-QUA-04';
      reason = 'FaceHealth invalid with geometry relation and unestablished causal independence';
      precedenceStatus = 'approved_with_conditions';
      conditions.push('retain causal_unknown_geometry_health tag');
      conditions.push('do not promote geometry fact to independent exact evidence');
      unresolved.push('causal_independence_unknown');
      add('causal_unknown', 'quarantine under N2 F');
    } else {
      action = 'quarantine'; rule = 'REF-Q-QUA-05';
      reason = 'FaceHealth invalid without independent geometry conflict';
      precedenceStatus = 'approved';
      add('facehealth_only', p.faceHealth.status);
    }
  } else if (p.geometryFact.non_positive && p.geometryFact.proof_level === 'exact') {
    action = 'reject'; rule = 'REF-Q-REJ-02';
    reason = 'independent exact geometry non-positive';
    precedenceStatus = 'approved';
    add('geometry_only', p.geometryFact.relation);
  } else if (ambiguous || epsSensitive) {
    action = 'review_required'; rule = 'REF-Q-REV-01';
    reason = epsSensitive ? 'eps-sensitive geometry review' : 'ambiguous geometry review';
    precedenceStatus = 'approved';
    if (ambiguous) unresolved.push('ambiguous_geometry_preserved');
    if (epsSensitive) unresolved.push('eps_sensitive_context_preserved');
    add('ambiguous_or_eps', { ambiguous, epsSensitive });
  } else if (strictInside) {
    action = 'review_required'; rule = 'REF-Q-REV-02';
    reason = 'strict-inside semantics unresolved';
    precedenceStatus = 'unresolved';
    unresolved.push('strict_inside_semantics_unresolved');
    add('strict_inside', 'review required');
  } else if (p.ge.relation === 'positive-area-overlap' && p.ge.proof === 'exact' && p.fh.valid === true &&
             p.pv.status === 'valid' && p.geometryFact.non_positive === false) {
    action = 'admit_candidate'; rule = 'REF-Q-ADM-01';
    reason = 'all exact conditions satisfied; candidate only';
    precedenceStatus = 'approved_with_conditions';
    conditions.push('candidate only; never auto-admit');
    add('all_exact_valid', 'admit_candidate only');
  } else {
    action = 'review_required'; rule = 'REF-Q-FC-01';
    reason = 'no matching approved precedence rule; fail-closed';
    precedenceStatus = 'unresolved';
    unresolved.push('complete_evidence_for_any_rule');
    add('fail_closed_no_rule', { geometry: p.geometryFact.relation, facehealth: p.faceHealth.status });
  }

  const policyAction = {
    action,
    rule_family: rule,
    reason,
    precedence_status: precedenceStatus,
    primary_action: action,
    secondary_action: secondaryAction,
    dual_status: dualStatus,
    conflict_evidence: [...new Set(conflictEvidence)],
    conditions,
    unresolved_semantics: [...new Set(unresolved)],
    fail_closed: failClosed
  };

  return {
    constraint_id: input.constraint_id || null,
    layers: { geometry_fact: p.geometryFact, facehealth_status: p.faceHealth, policy_action: policyAction },
    decision: action,
    decision_trace: trace,
    evidence_trace: {
      labels,
      primary_semantic: primary === undefined ? null : primary,
      provenance_present: !provenanceMissing,
      eps_context: p.eps,
      topology_pending: topologyPending,
      ambiguous,
      eps_sensitive: epsSensitive,
      strict_inside: strictInside,
      unknown_labels: unknownLabels
    },
    reference_rule_id: rule,
    precedence_status: precedenceStatus
  };
}

module.exports = { DECISIONS, parseLayers, evaluatePrecedence };
