'use strict';
/**
 * M6-59-N — Shadow Policy Engine v2 (pure, deterministic; K5/M2/M3-approved rule semantics)
 * Rule catalog v2: V2-ADM-01, V2-REJ-01, V2-REJ-02, V2-QUA-01, V2-REV-01, V2-REV-02, V2-DEF-01, V2-REV-99
 * Does not read/write production; does not allow default admit; admission is only admit_candidate.
 */
const crypto = require('crypto');
const ENGINE_VERSION = 'shadow-policy-engine-v2';
const RULE_CATALOG_VERSION = 'rule-catalog-v2';
const PRECEDENCE = ['reject_independent', 'defer_topology', 'quarantine_facehealth', 'reject_geometry_independent', 'review_ambiguous_or_eps', 'review_strict_inside', 'admit_candidate'];
const RULE_IDS = ['V2-ADM-01', 'V2-REJ-01', 'V2-REJ-02', 'V2-QUA-01', 'V2-REV-01', 'V2-REV-02', 'V2-DEF-01', 'V2-REV-99'];
const RULE_DECISION = { 'V2-ADM-01': 'admit_candidate', 'V2-REJ-01': 'reject', 'V2-REJ-02': 'reject', 'V2-QUA-01': 'quarantine', 'V2-REV-01': 'review_required', 'V2-REV-02': 'review_required', 'V2-DEF-01': 'defer', 'V2-REV-99': 'review_required' };
const KNOWN_PATTERNS = [
  /^premise_invalid/, /^premise_needs_review_strict_inside/, /^premise_needs_review_ambiguous/,
  /^required_pair_quarantine:face-health-invalid/, /^required_pair_quarantine:CF\/BF pseudo-variable/,
  /^required_pair_quarantine:boundary-touch$/, /^required_pair_quarantine:degenerate-contact$/,
  /^required_pair_quarantine:ambiguous$/, /^required_pair_quarantine:zero-area-face$/,
  /^required_pair_not_variable:relation:self$/, /^required_pair_V_topology_pending:cell_support_absent$/,
  /^required_pair_not_variable:relation:(disjoint|degenerate-contact|boundary-touch|zero-area-face|ambiguous)$/
];
const KNOWN_PRIMARY = new Set(['determinate_invalid_constraint_premise_or_structure', 'geometry_fact_false', 'facehealth_or_zero_area_disallowed', 'evidence_insufficient_or_ambiguous', 'policy_undecided_strict_inside_or_review', 'variable_not_admitted_topology_pending', 'other_or_unclassified', 'valid', 'candidate_valid']);
function canonicalize(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canonicalize).join(',') + ']';
  const keys = Object.keys(v).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalize(v[k])).join(',') + '}';
}
function sha256(s) { return crypto.createHash('sha256').update(s).digest('hex'); }
function listMatches(v, patterns) { return (v || []).some((x) => patterns.some((p) => (p instanceof RegExp ? p.test(x) : p === x))); }
function normalizeInput(input) {
  const inv = input && typeof input === 'object' ? input : {};
  const labels = Array.isArray(inv.labels) ? inv.labels.slice().sort() : [];
  const required_pairs = Array.isArray(inv.required_pairs) ? inv.required_pairs.slice().sort((a, b) => canonicalize(a).localeCompare(canonicalize(b))) : [];
  return {
    constraint_id: inv.constraint_id !== undefined ? inv.constraint_id : inv.constraintId,
    source: inv.source || null, type: inv.type !== undefined ? inv.type : null, F: Array.isArray(inv.F) ? inv.F.slice() : null, file: inv.file || null,
    labels, primary_semantic: inv.primary_semantic || null, required_pairs,
    geometry_evidence: inv.geometry_evidence && typeof inv.geometry_evidence === 'object' ? inv.geometry_evidence : {},
    facehealth_evidence: inv.facehealth_evidence && typeof inv.facehealth_evidence === 'object' ? inv.facehealth_evidence : {},
    premise_validation: inv.premise_validation && typeof inv.premise_validation === 'object' ? inv.premise_validation : {},
    eps_context: inv.eps_context && typeof inv.eps_context === 'object' ? inv.eps_context : null,
    provenance: inv.provenance === undefined ? null : inv.provenance, proof_level: inv.proof_level || null
  };
}
function derive(inp) {
  const lab = inp.labels;
  const health_invalid = listMatches(lab, [/self-intersecting/, /degenerate-sliver/, /zero-area-face/, /collapsed/, /folded-area-inconsistent/]) || inp.facehealth_evidence.valid === false || (inp.facehealth_evidence.status && inp.facehealth_evidence.status !== 'valid');
  const structural_premise_invalid = listMatches(lab, [/non_unique_quad/, /non_collinear_edges/, /relation:self$/]) || inp.premise_validation.independent_invalid === true;
  const generic_premise_invalid = listMatches(lab, [/^premise_invalid/]) || inp.premise_validation.status === 'invalid' || inp.premise_validation.valid === false;
  const premise_independent_invalid = structural_premise_invalid || (generic_premise_invalid && !health_invalid);
  const topology_pending = listMatches(lab, [/V_topology_pending/]) || inp.required_pairs.some((p) => p && p.v_state === 'V_topology_pending');
  const strict_inside = listMatches(lab, [/strict_inside/]) || inp.premise_validation.status === 'strict-inside';
  const ambiguous = listMatches(lab, [/ambiguous/, /needs_review_ambiguous/]) || inp.premise_validation.status === 'ambiguous' || inp.geometry_evidence.proof === 'sampling-estimate' || inp.geometry_evidence.ambiguous === true;
  const eps_sensitive = !!(inp.eps_context && (inp.eps_context.eps_sensitive === true || (inp.eps_context.class_by_eps && new Set(Object.values(inp.eps_context.class_by_eps)).size > 1)));
  const geometry_label_false = listMatches(lab, [/geometry disjoint/, /boundary-touch/, /degenerate-contact/, /zero-area-face/, /relation:disjoint/]) || inp.geometry_evidence.exact_non_positive === true || inp.geometry_evidence.relation === 'disjoint' || inp.geometry_evidence.relation === 'degenerate-contact' || inp.geometry_evidence.relation === 'boundary-touch' || inp.geometry_evidence.relation === 'zero-area-face';
  const geometry_independent_false = geometry_label_false && !health_invalid;
  const derived_or_shared_health_geometry = health_invalid && listMatches(lab, [/zero-area-face/, /degenerate-sliver \(relation=degenerate-contact\)/]);
  const causal_unknown = health_invalid && geometry_label_false && !derived_or_shared_health_geometry;
  const unknown_labels = lab.filter((x) => !listMatches([x], KNOWN_PATTERNS));
  const primary_unknown = inp.primary_semantic !== null && inp.primary_semantic !== undefined && !KNOWN_PRIMARY.has(inp.primary_semantic);
  const provenance_missing = inp.provenance === null || inp.provenance === undefined || inp.provenance === '' || (typeof inp.provenance === 'object' && Object.keys(inp.provenance).length === 0);
  const all_required_core = inp.required_pairs.length > 0 && inp.required_pairs.every((p) => p && (p.v_state === undefined || p.v_state === 'core_BF') && (p.bi_has === undefined || p.bi_has === true));
  const required_not_core = inp.required_pairs.some((p) => p && p.v_state && p.v_state !== 'core_BF');
  const unfolded_health_pending = listMatches(lab, [/folded-area-inconsistent/]);
  return { health_invalid, structural_premise_invalid, generic_premise_invalid, premise_independent_invalid, topology_pending, strict_inside, ambiguous, eps_sensitive, geometry_label_false, geometry_independent_false, derived_or_shared_health_geometry, causal_unknown, unknown_labels, primary_unknown, provenance_missing, all_required_core, required_not_core, unfolded_health_pending };
}
function matchRules(inp, ev) {
  const m = [];
  if (ev.premise_independent_invalid) m.push('V2-REJ-01');
  if (ev.topology_pending) m.push('V2-DEF-01');
  if (ev.health_invalid) m.push('V2-QUA-01');
  if (ev.geometry_independent_false && !ev.topology_pending) m.push('V2-REJ-02');
  if ((ev.ambiguous || ev.eps_sensitive) && !ev.health_invalid) m.push('V2-REV-01');
  if (ev.strict_inside && !ev.health_invalid) m.push('V2-REV-02');
  const ge = inp.geometry_evidence, fh = inp.facehealth_evidence, pv = inp.premise_validation;
  const admit = ge.relation === 'positive-area-overlap' && (ge.proof === 'exact' || inp.proof_level === 'exact') && fh.valid === true && pv.status === 'valid' && ev.all_required_core && !ev.premise_independent_invalid && !ev.health_invalid && !ev.topology_pending && !ev.strict_inside && !ev.ambiguous && !ev.eps_sensitive && !ev.geometry_independent_false && !ev.unknown_labels.length && !ev.primary_unknown && !ev.provenance_missing;
  if (admit) m.push('V2-ADM-01');
  return [...new Set(m)].sort();
}
function selectedRule(matched, ev) {
  // N2/N1 precedence: independent premise reject > topology defer > FaceHealth quarantine > independent geometry reject > ambiguous/eps review > strict review > admit_candidate
  if (matched.includes('V2-REJ-01')) return 'V2-REJ-01';
  if (matched.includes('V2-DEF-01')) return 'V2-DEF-01';
  if (matched.includes('V2-QUA-01')) return 'V2-QUA-01';
  if (matched.includes('V2-REJ-02')) return 'V2-REJ-02';
  if (matched.includes('V2-REV-01')) return 'V2-REV-01';
  if (matched.includes('V2-REV-02')) return 'V2-REV-02';
  if (matched.includes('V2-ADM-01')) return 'V2-ADM-01';
  return 'V2-REV-99';
}
function evaluate(input, opts = {}) {
  const ruleVersion = opts.rule_catalog_version || RULE_CATALOG_VERSION;
  const engineVersion = opts.engine_version || ENGINE_VERSION;
  const inp = normalizeInput(input); const ev = derive(inp);
  const failClosed = ev.provenance_missing || ev.unknown_labels.length > 0 || ev.primary_unknown;
  let matched = matchRules(inp, ev);
  if (failClosed) matched = [...new Set(matched.concat(['V2-REV-99']))].sort();
  if (matched.length === 0) matched = ['V2-REV-99'];
  let selected = failClosed ? 'V2-REV-99' : selectedRule(matched);
  const decision = RULE_DECISION[selected];
  const unresolved_tags = [];
  if (ev.health_invalid && ev.ambiguous) unresolved_tags.push('self_intersect_geometry_unresolved');
  if (ev.health_invalid && ev.generic_premise_invalid && !ev.structural_premise_invalid) unresolved_tags.push('premise_invalid_cooccurrence_not_independent');
  if (ev.derived_or_shared_health_geometry) unresolved_tags.push('geometry_derived_or_shared_from_facehealth');
  if (ev.causal_unknown) unresolved_tags.push('causal_unknown_geometry_health');
  if (ev.eps_sensitive) unresolved_tags.push('eps_sensitive_context_preserved');
  if (ev.strict_inside) unresolved_tags.push('strict_inside_semantics_unresolved');
  if (ev.topology_pending) unresolved_tags.push('topology_pending');
  if (ev.unfolded_health_pending) unresolved_tags.push('folded_area_inconsistent_policy_pending');
  if (failClosed) unresolved_tags.push('fail_closed_unknown_or_missing_evidence');
  const matchedRules = matched.slice();
  const rejectedRules = RULE_IDS.filter((r) => !matchedRules.includes(r));
  const fingerprintPayload = { constraint_id: inp.constraint_id, source: inp.source, type: inp.type, F: inp.F, labels: inp.labels, primary_semantic: inp.primary_semantic, required_pairs: inp.required_pairs, geometry_evidence: inp.geometry_evidence, facehealth_evidence: inp.facehealth_evidence, premise_validation: inp.premise_validation, eps_context: inp.eps_context, provenance: inp.provenance, rule_catalog_version: ruleVersion, engine_version: engineVersion };
  const input_fingerprint = sha256(canonicalize(fingerprintPayload));
  const decision_id = 'SD2-' + sha256([inp.constraint_id, selected, ruleVersion, engineVersion, input_fingerprint].join('|')).slice(0, 20);
  const reasonMap = {
    'V2-ADM-01': 'all_exact_conditions_satisfied_admit_candidate_only',
    'V2-REJ-01': ev.structural_premise_invalid ? 'structural_premise_or_structure_invalid_independent' : 'premise_invalid_independent_no_health_conflict',
    'V2-REJ-02': 'exact_geometry_non_positive_independent_of_facehealth',
    'V2-QUA-01': ev.generic_premise_invalid && ev.health_invalid && !ev.structural_premise_invalid ? 'facehealth_invalid_quarantine_with_unresolved_premise_cooccurrence' : 'facehealth_invalid_quarantine',
    'V2-REV-01': 'ambiguous_or_eps_sensitive_review_required',
    'V2-REV-02': 'strict_inside_review_required',
    'V2-DEF-01': 'topology_pending_defer',
    'V2-REV-99': failClosed ? 'fail_closed_unknown_evidence' : 'no_matching_rule_fail_closed'
  };
  return {
    decision_id, constraint_id: inp.constraint_id, decision, policy_rule_id: selected, policy_version: ruleVersion, engine_version: engineVersion,
    reason: reasonMap[selected] || 'policy_decision', proof_level: inp.proof_level || (selected === 'V2-REJ-02' && inp.geometry_evidence.proof === 'exact' ? 'exact' : (decision === 'review_required' ? 'review-or-insufficient' : 'artifact-level')),
    provenance: inp.provenance, input_fingerprint, eps_context: inp.eps_context,
    matched_rules: matchedRules, rejected_rules: rejectedRules,
    conflict_resolution: { precedence: PRECEDENCE, selected_rule: selected, selected_decision: decision, matched_count: matchedRules.length, conflict: matchedRules.length > 1, fail_closed: failClosed, precedence_basis: 'N1/N2 evidence-approved precedence: independent premise reject > topology defer > FaceHealth quarantine > independent geometry reject > ambiguous/eps review > strict-inside review > admit_candidate' },
    unresolved_semantics: [...new Set(unresolved_tags)],
    original_labels: inp.labels, primary_semantic: inp.primary_semantic,
    admission_class: decision === 'admit_candidate' ? 'admit_candidate' : null,
    formal_production_admission: false,
    emitted_evidence: ev
  };
}
module.exports = { ENGINE_VERSION, RULE_CATALOG_VERSION, PRECEDENCE, RULE_IDS, RULE_DECISION, KNOWN_PATTERNS, KNOWN_PRIMARY, canonicalize, sha256, normalizeInput, derive, matchRules, selectedRule, evaluate };
