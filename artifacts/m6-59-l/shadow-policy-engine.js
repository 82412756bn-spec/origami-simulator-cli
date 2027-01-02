'use strict';
/**
 * M6-59-L — Shadow Policy Engine (pure, deterministic, no production access, no solver)
 * Implements K5 rule catalog v1. Policy version: rule-catalog-v1.
 */
const crypto = require('crypto');
const ENGINE_VERSION = 'shadow-policy-engine-v1';
const RULE_CATALOG_VERSION = 'rule-catalog-v1';
const PRIORITY = ['reject', 'quarantine', 'defer', 'review_required', 'admit'];
const RULE_DECISION = {
  'PE-REJ-01': 'reject', 'PE-REJ-02': 'reject',
  'PE-QUA-01': 'quarantine',
  'PE-DEF-01': 'defer',
  'PE-REV-01': 'review_required', 'PE-REV-02': 'review_required', 'PE-REV-99': 'review_required',
  'PE-ADM-01': 'admit'
};
const KNOWN_PATTERNS = [
  /^premise_invalid/, /^premise_needs_review_strict_inside/, /^premise_needs_review_ambiguous/,
  /^required_pair_quarantine:face-health-invalid/, /^required_pair_quarantine:CF\/BF pseudo-variable/,
  /^required_pair_quarantine:boundary-touch$/, /^required_pair_quarantine:degenerate-contact$/,
  /^required_pair_quarantine:ambiguous$/, /^required_pair_quarantine:zero-area-face$/,
  /^required_pair_quarantine:face-health-invalid:degenerate-sliver/,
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
  const geometry_evidence = inv.geometry_evidence && typeof inv.geometry_evidence === 'object' ? inv.geometry_evidence : {};
  const facehealth_evidence = inv.facehealth_evidence && typeof inv.facehealth_evidence === 'object' ? inv.facehealth_evidence : {};
  const premise_validation = inv.premise_validation && typeof inv.premise_validation === 'object' ? inv.premise_validation : {};
  const eps_context = inv.eps_context && typeof inv.eps_context === 'object' ? inv.eps_context : null;
  const provenance = inv.provenance === undefined ? null : inv.provenance;
  return {
    constraint_id: inv.constraint_id !== undefined ? inv.constraint_id : inv.constraintId,
    source: inv.source || null, type: inv.type !== undefined ? inv.type : null,
    F: Array.isArray(inv.F) ? inv.F.slice() : null, file: inv.file || null,
    labels, primary_semantic: inv.primary_semantic || null,
    required_pairs, geometry_evidence, facehealth_evidence, premise_validation, eps_context, provenance,
    proof_level: inv.proof_level || null,
    // preserve arbitrary extra original fields for provenance without influencing rule evaluation
    original: inv.original || null
  };
}
function deriveEvidence(inp) {
  const lab = inp.labels;
  const premise_invalid = listMatches(lab, [/^premise_invalid/, /^non_unique_quad/, /non_collinear_edges/, /relation:self/]) || inp.premise_validation.status === 'invalid' || inp.premise_validation.valid === false;
  const strict_inside = listMatches(lab, [/strict_inside/]) || inp.premise_validation.status === 'strict-inside';
  const ambiguous = listMatches(lab, [/ambiguous/, /needs_review_ambiguous/]) || inp.premise_validation.status === 'ambiguous' || inp.geometry_evidence.proof === 'sampling-estimate' || inp.geometry_evidence.ambiguous === true;
  const geometry_false = listMatches(lab, [/geometry disjoint/, /boundary-touch/, /degenerate-contact/, /zero-area-face/, /relation:disjoint/]) || inp.geometry_evidence.exact_non_positive === true || inp.geometry_evidence.relation === 'disjoint' || inp.geometry_evidence.relation === 'degenerate-contact' || inp.geometry_evidence.relation === 'boundary-touch' || inp.geometry_evidence.relation === 'zero-area-face';
  const facehealth_invalid = listMatches(lab, [/self-intersecting/, /degenerate-sliver/, /zero-area-face/, /collapsed/, /folded-area-inconsistent/]) || inp.facehealth_evidence.valid === false || (inp.facehealth_evidence.status && inp.facehealth_evidence.status !== 'valid');
  const topology_pending = listMatches(lab, [/V_topology_pending/]) || inp.required_pairs.some((p) => p && p.v_state === 'V_topology_pending');
  const eps_sensitive = !!(inp.eps_context && (inp.eps_context.eps_sensitive === true || (inp.eps_context.class_by_eps && new Set(Object.values(inp.eps_context.class_by_eps)).size > 1)));
  const required_not_core = inp.required_pairs.some((p) => p && p.v_state && p.v_state !== 'core_BF');
  const all_required_core = inp.required_pairs.length > 0 && inp.required_pairs.every((p) => p && (p.v_state === undefined || p.v_state === 'core_BF') && (p.bi_has === undefined || p.bi_has === true));
  const unknown_labels = lab.filter((x) => !listMatches([x], KNOWN_PATTERNS));
  const primary_unknown = inp.primary_semantic !== null && inp.primary_semantic !== undefined && !KNOWN_PRIMARY.has(inp.primary_semantic);
  const provenance_missing = inp.provenance === null || inp.provenance === undefined || inp.provenance === '' || (typeof inp.provenance === 'object' && Object.keys(inp.provenance).length === 0);
  return { premise_invalid, strict_inside, ambiguous, geometry_false, facehealth_invalid, topology_pending, eps_sensitive, required_not_core, all_required_core, unknown_labels, primary_unknown, provenance_missing };
}
function matchRules(inp, ev) {
  const m = [];
  if (ev.premise_invalid) m.push('PE-REJ-01');
  if (ev.geometry_false || (ev.required_not_core && !ev.topology_pending)) m.push('PE-REJ-02');
  if (ev.ambiguous || ev.eps_sensitive) m.push('PE-REV-01');
  if (ev.strict_inside) m.push('PE-REV-02');
  if (ev.facehealth_invalid) m.push('PE-QUA-01');
  if (ev.topology_pending) m.push('PE-DEF-01');
  // admit only when positive evidence is fully explicit and no blockers
  const ge = inp.geometry_evidence, fh = inp.facehealth_evidence, pv = inp.premise_validation;
  const admit = ge.relation === 'positive-area-overlap' && (ge.proof === 'exact' || inp.proof_level === 'exact') && fh.valid === true && pv.status === 'valid' && ev.all_required_core && !ev.premise_invalid && !ev.strict_inside && !ev.ambiguous && !ev.geometry_false && !ev.facehealth_invalid && !ev.topology_pending && !ev.eps_sensitive && !ev.required_not_core && ev.unknown_labels.length === 0 && !ev.primary_unknown && !ev.provenance_missing;
  if (admit) m.push('PE-ADM-01');
  return [...new Set(m)].sort();
}

function evaluate(input, opts = {}) {
  const ruleVersion = opts.rule_catalog_version || RULE_CATALOG_VERSION;
  const engineVersion = opts.engine_version || ENGINE_VERSION;
  const in_ = normalizeInput(input);
  const ev = deriveEvidence(in_);
  // fail-closed conditions
  const failClosed = ev.provenance_missing || ev.unknown_labels.length > 0 || ev.primary_unknown;
  let matched = matchRules(in_, ev);
  if (failClosed) matched = [...new Set(matched.concat(['PE-REV-99']))].sort();
  if (matched.length === 0) matched = ['PE-REV-99'];
  let selected;
  if (failClosed) selected = 'PE-REV-99';
  else {
    const withPriority = matched.map((r) => ({ rule: r, decision: RULE_DECISION[r] })).sort((a, b) => PRIORITY.indexOf(a.decision) - PRIORITY.indexOf(b.decision) || a.rule.localeCompare(b.rule));
    selected = withPriority[0].rule;
  }
  const decision = RULE_DECISION[selected];
  const fingerprintPayload = { constraint_id: in_.constraint_id, source: in_.source, type: in_.type, F: in_.F, labels: in_.labels, primary_semantic: in_.primary_semantic, required_pairs: in_.required_pairs, geometry_evidence: in_.geometry_evidence, facehealth_evidence: in_.facehealth_evidence, premise_validation: in_.premise_validation, eps_context: in_.eps_context, provenance: in_.provenance, rule_catalog_version: ruleVersion, engine_version: engineVersion };
  const input_fingerprint = sha256(canonicalize(fingerprintPayload));
  const reasonParts = [];
  if (failClosed) {
    if (ev.provenance_missing) reasonParts.push('missing_provenance_fail_closed');
    if (ev.unknown_labels.length) reasonParts.push('unknown_labels_fail_closed:' + ev.unknown_labels.join(','));
    if (ev.primary_unknown) reasonParts.push('unknown_primary_semantic_fail_closed:' + in_.primary_semantic);
  }
  if (selected === 'PE-ADM-01') reasonParts.push('all_admission_conditions_satisfied_candidate_only');
  else if (selected === 'PE-REJ-01') reasonParts.push('constraint_premise_or_structure_invalid');
  else if (selected === 'PE-REJ-02') reasonParts.push('required_pair_geometry_exact_non_positive_or_not_core');
  else if (selected === 'PE-QUA-01') reasonParts.push('facehealth_invalid_quarantine');
  else if (selected === 'PE-DEF-01') reasonParts.push('topology_pending_defer');
  else if (selected === 'PE-REV-01') reasonParts.push('ambiguous_or_eps_sensitive_review_required');
  else if (selected === 'PE-REV-02') reasonParts.push('strict_inside_review_required');
  else if (selected === 'PE-REV-99') reasonParts.push('no_matching_rule_or_unknown_evidence_fail_closed');
  if (reasonParts.length === 0) reasonParts.push('policy_decision');
  const proof_level = in_.proof_level || (selected === 'PE-REJ-02' && in_.geometry_evidence.proof === 'exact' ? 'exact' : (selected === 'PE-REV-01' ? 'ambiguous-or-review' : 'artifact-level'));
  const conflict_resolution = { priority: PRIORITY, selected_rule: selected, selected_decision: decision, matched_rules: matched, matched_count: matched.length, fail_closed: failClosed, conflict: matched.length > 1 };
  const decision_id = 'SD-' + sha256([in_.constraint_id, selected, ruleVersion, engineVersion, input_fingerprint].join('|')).slice(0, 20);
  return {
    decision_id,
    constraint_id: in_.constraint_id,
    decision,
    policy_rule_id: selected,
    policy_version: ruleVersion,
    engine_version: engineVersion,
    reason: reasonParts.join(';'),
    proof_level,
    provenance: in_.provenance,
    input_fingerprint,
    eps_context: in_.eps_context,
    matched_rules: matched,
    conflict_resolution,
    original_labels: in_.labels,
    primary_semantic: in_.primary_semantic,
    admission_class: decision === 'admit' ? 'admit_candidate' : null,
    formal_production_admission: false,
    emitted_evidence: { premise_invalid: ev.premise_invalid, strict_inside: ev.strict_inside, ambiguous: ev.ambiguous, geometry_false: ev.geometry_false, facehealth_invalid: ev.facehealth_invalid, topology_pending: ev.topology_pending, eps_sensitive: ev.eps_sensitive, required_not_core: ev.required_not_core, unknown_labels: ev.unknown_labels, provenance_missing: ev.provenance_missing }
  };
}
module.exports = { ENGINE_VERSION, RULE_CATALOG_VERSION, PRIORITY, RULE_DECISION, KNOWN_PATTERNS, KNOWN_PRIMARY, canonicalize, sha256, normalizeInput, deriveEvidence, matchRules, evaluate };
