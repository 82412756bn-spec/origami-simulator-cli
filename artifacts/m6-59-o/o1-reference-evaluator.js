'use strict';
/**
 * M6-59-O — Independent Reference Policy Evaluator
 * Independent implementation of N1/N2 approved policy semantics. Does NOT import or call shadow-policy-engine-v2.
 * Reads only input evidence labels/primary/structured fields + frozen N1/N2 policy semantics.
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
const KNOWN_PRIMARY = new Set(['determinate_invalid_constraint_premise_or_structure', 'geometry_fact_false', 'facehealth_or_zero_area_disallowed', 'evidence_insufficient_or_ambiguous', 'policy_undecided_strict_inside_or_review', 'variable_not_admitted_topology_pending', 'other_or_unclassified', 'valid', 'candidate_valid']);
function hasLabel(labels, re) { return labels.some((l) => re.test(l)); }
function evidenceOf(input) {
  const labels = Array.isArray(input.labels) ? input.labels.slice() : [];
  const ge = input.geometry_evidence && typeof input.geometry_evidence === 'object' ? input.geometry_evidence : {};
  const fh = input.facehealth_evidence && typeof input.facehealth_evidence === 'object' ? input.facehealth_evidence : {};
  const pv = input.premise_validation && typeof input.premise_validation === 'object' ? input.premise_validation : {};
  const eps = input.eps_context && typeof input.eps_context === 'object' ? input.eps_context : null;
  const structuralPremise = hasLabel(labels, /non_unique_quad|non_collinear_edges|relation:self/) || pv.independent_invalid === true;
  const genericPremise = hasLabel(labels, /^premise_invalid/) || pv.status === 'invalid' || pv.valid === false;
  const faceHealthInvalid = hasLabel(labels, /face-health-invalid|self-intersecting|degenerate-sliver|zero-area-face|collapsed|folded-area-inconsistent/) || fh.valid === false || (fh.status && fh.status !== 'valid');
  const zeroShared = hasLabel(labels, /zero-area-face/);
  const derivedSliver = hasLabel(labels, /face-health-invalid:degenerate-sliver \(relation=degenerate-contact\)/);
  const derivedOrShared = faceHealthInvalid && (zeroShared || derivedSliver);
  const geometryLabelFalse = hasLabel(labels, /geometry disjoint|boundary-touch|degenerate-contact|zero-area-face|relation:disjoint/) || ge.exact_non_positive === true || ['disjoint', 'degenerate-contact', 'boundary-touch', 'zero-area-face'].includes(ge.relation);
  const causalUnknown = faceHealthInvalid && geometryLabelFalse && !derivedOrShared;
  const independentPremise = structuralPremise || (genericPremise && !faceHealthInvalid);
  const topologyPending = hasLabel(labels, /V_topology_pending/) || (Array.isArray(input.required_pairs) && input.required_pairs.some((p) => p && p.v_state === 'V_topology_pending'));
  const strictInside = hasLabel(labels, /strict_inside/) || pv.status === 'strict-inside';
  const ambiguous = hasLabel(labels, /ambiguous|needs_review_ambiguous/) || pv.status === 'ambiguous' || ge.proof === 'sampling-estimate' || ge.ambiguous === true;
  const geometryIndependentFalse = geometryLabelFalse && !faceHealthInvalid;
  const epsSensitive = !!(eps && (eps.eps_sensitive === true || (eps.class_by_eps && new Set(Object.values(eps.class_by_eps)).size > 1)));
  const unknownLabels = labels.filter((l) => !KNOWN_LABEL_PATTERNS.some((re) => re.test(l)));
  const primaryUnknown = input.primary_semantic !== null && input.primary_semantic !== undefined && !KNOWN_PRIMARY.has(input.primary_semantic);
  const provenanceMissing = input.provenance === null || input.provenance === undefined || input.provenance === '' || (typeof input.provenance === 'object' && Object.keys(input.provenance).length === 0);
  const allRequiredCore = Array.isArray(input.required_pairs) && input.required_pairs.length > 0 && input.required_pairs.every((p) => p && (p.v_state === undefined || p.v_state === 'core_BF') && (p.bi_has === undefined || p.bi_has === true));
  const allExactValid = ge.relation === 'positive-area-overlap' && (ge.proof === 'exact' || input.proof_level === 'exact') && fh.valid === true && pv.status === 'valid' && allRequiredCore && !independentPremise && !faceHealthInvalid && !topologyPending && !strictInside && !ambiguous && !epsSensitive && !geometryIndependentFalse && !unknownLabels.length && !primaryUnknown && !provenanceMissing;
  return { labels, structuralPremise, genericPremise, faceHealthInvalid, zeroShared, derivedSliver, derivedOrShared, geometryLabelFalse, causalUnknown, independentPremise, topologyPending, strictInside, ambiguous, geometryIndependentFalse, epsSensitive, unknownLabels, primaryUnknown, provenanceMissing, allRequiredCore, allExactValid, eps };
}
function evaluateReference(input) {
  const ev = evidenceOf(input || {});
  const failClosed = ev.provenanceMissing || ev.unknownLabels.length > 0 || ev.primaryUnknown;
  const tags = [];
  if (ev.faceHealthInvalid && ev.ambiguous) tags.push('self_intersect_geometry_unresolved');
  if (ev.faceHealthInvalid && ev.genericPremise && !ev.structuralPremise) tags.push('premise_invalid_cooccurrence_not_independent');
  if (ev.derivedOrShared) tags.push('geometry_derived_or_shared_from_facehealth');
  if (ev.causalUnknown) tags.push('causal_unknown_geometry_health');
  if (ev.epsSensitive) tags.push('eps_sensitive_context_preserved');
  if (ev.strictInside) tags.push('strict_inside_semantics_unresolved');
  if (ev.topologyPending) tags.push('topology_pending');
  if (ev.ambiguous) tags.push('ambiguous_geometry_preserved');
  if (failClosed) tags.push('fail_closed_unknown_or_missing_evidence');
  let decision, rule, reason, evClass, missing = [];
  if (failClosed) {
    decision = 'review_required'; rule = 'REF-FC-01'; reason = 'fail_closed: unknown label / missing provenance / unknown primary';
    evClass = 'L_fail_closed_unknown_evidence';
    if (ev.provenanceMissing) missing.push('provenance');
    if (ev.unknownLabels.length) missing.push('known_label_interpretation');
  } else if (ev.independentPremise) {
    decision = 'reject'; rule = 'P2-REJ-01'; reason = ev.structuralPremise ? 'independent structural premise/structure invalid' : 'premise invalid independent without FaceHealth conflict';
    evClass = 'A_premise_independent_invalid';
  } else if (ev.topologyPending) {
    decision = 'defer'; rule = 'P2-DEF-01'; reason = 'topology support absent'; evClass = 'J_topology_pending';
  } else if (ev.faceHealthInvalid) {
    decision = 'quarantine';
    if (ev.derivedOrShared) { rule = 'P2-QUA-01'; reason = 'FaceHealth invalid with derived/shared geometry cause (N2 D/E)'; evClass = ev.zeroShared ? 'E_shared_underlying_cause' : 'D_geometry_derived_from_facehealth'; }
    else if (ev.genericPremise) { rule = 'P2-QUA-01'; reason = 'premise invalid co-occurs with FaceHealth invalid without independent premise evidence (N2 C)'; evClass = 'C_premise_invalid_and_facehealth_no_independent'; }
    else if (ev.causalUnknown) { rule = 'P2-QUA-01'; reason = 'FaceHealth invalid with causal unknown geometry relation (N2 F)'; evClass = 'F_causal_unknown'; }
    else { rule = 'P2-QUA-01'; reason = 'FaceHealth invalid (N2 B)'; evClass = 'B_premise_valid_facehealth_invalid'; }
    if (ev.ambiguous) missing.push('exact_geometry_for_self_intersect_or_ambiguous_face');
    if (ev.derivedOrShared) missing.push('causal_policy_confirmation');
    if (ev.causalUnknown) missing.push('causal_evidence_beyond_label_cooccurrence');
  } else if (ev.geometryIndependentFalse) {
    decision = 'reject'; rule = 'P2-REJ-02'; reason = 'independent exact geometry non-positive'; evClass = 'G_geometry_independent_false';
  } else if (ev.ambiguous || ev.epsSensitive) {
    decision = 'review_required'; rule = 'P2-REV-01'; reason = ev.epsSensitive ? 'eps-sensitive geometry review; context preserved' : 'ambiguous/sampling-estimate geometry'; evClass = ev.epsSensitive ? 'H_eps_sensitive' : 'H_ambiguous_health_valid';
    if (ev.ambiguous) missing.push('exact_geometry_or_higher_precision');
    if (ev.epsSensitive) missing.push('independent_eps_policy');
  } else if (ev.strictInside) {
    decision = 'review_required'; rule = 'P2-REV-02'; reason = 'strict-inside semantics undecided'; evClass = 'I_strict_inside';
    missing.push('strict_inside_semantics_approval');
  } else if (ev.allExactValid) {
    decision = 'admit_candidate'; rule = 'P2-ADM-01'; reason = 'all exact conditions satisfied; candidate only'; evClass = 'K_all_exact_valid';
  } else {
    decision = 'review_required'; rule = 'REF-FC-01'; reason = 'no matching approved rule; fail-closed'; evClass = 'L_no_rule_fail_closed';
    missing.push('complete_evidence_for_any_rule');
  }
  return {
    constraint_id: input.constraint_id || null,
    reference_decision: decision,
    reference_reason: reason,
    evidence_class: evClass,
    premise_evidence: { structural: ev.structuralPremise, generic_invalid: ev.genericPremise, independent: ev.independentPremise },
    facehealth_evidence: { invalid: ev.faceHealthInvalid, derived_or_shared: ev.derivedOrShared, causal_unknown: ev.causalUnknown },
    geometry_evidence: { geometry_label_false: ev.geometryLabelFalse, independent_false: ev.geometryIndependentFalse, ambiguous: ev.ambiguous, eps_sensitive: ev.epsSensitive },
    causal_relation: ev.causalUnknown ? 'unknown' : (ev.zeroShared ? 'shared_underlying_cause' : (ev.derivedSliver ? 'geometry_derived_from_facehealth' : null)),
    topology_state: ev.topologyPending ? 'V_topology_pending' : 'supported_or_absent',
    eps_context: ev.eps,
    proof_level: failClosed ? 'inconclusive' : (ev.geometryIndependentFalse ? 'artifact-level-or-exact-label' : (ev.ambiguous ? 'sampling-or-ambiguous' : 'artifact-level')),
    required_evidence_missing: [...new Set(missing)],
    unresolved_semantics: [...new Set(tags)],
    reference_rule_id: rule,
    provenance: input.provenance === undefined ? null : input.provenance,
    reference_trace: { evidence_class: evClass, fail_closed: failClosed, structural_premise: ev.structuralPremise, generic_premise: ev.genericPremise, facehealth_invalid: ev.faceHealthInvalid, derived_or_shared: ev.derivedOrShared, causal_unknown: ev.causalUnknown, geometry_independent_false: ev.geometryIndependentFalse, topology_pending: ev.topologyPending, strict_inside: ev.strictInside, ambiguous: ev.ambiguous, eps_sensitive: ev.epsSensitive, all_exact_valid: ev.allExactValid, decision_priority_used: failClosed ? 'fail_closed' : (ev.independentPremise ? 'independent_premise' : (ev.topologyPending ? 'topology' : (ev.faceHealthInvalid ? 'facehealth_quarantine' : (ev.geometryIndependentFalse ? 'independent_geometry' : ((ev.ambiguous || ev.epsSensitive) ? 'ambiguous_eps' : (ev.strictInside ? 'strict_inside' : (ev.allExactValid ? 'admit_candidate' : 'fail_closed_no_rule'))))))) }
  };
}
module.exports = { DECISIONS, evidenceOf, evaluateReference };
