'use strict';
/**
 * M6-59-P — Canonical Metadata Evaluator (read-only mapping; does NOT import v2 decision code,
 * does not modify original fields/decisions; outputs canonical metadata + mapping provenance).
 */
const PROOF_MAP = {
  'exact': { canonical: 'exact', granularity: 'exact', status: 'mapped', basis: 'explicit exact proof' },
  'structural': { canonical: 'structural', granularity: 'structural', status: 'mapped', basis: 'independent structural premise proof' },
  'sampling-estimate': { canonical: 'sampling_or_ambiguous', granularity: 'sampling_estimate', status: 'mapped', basis: 'sampling estimate only' },
  'sampling-or-ambiguous': { canonical: 'sampling_or_ambiguous', granularity: 'sampling_estimate', status: 'mapped', basis: 'reference sampling-or-ambiguous taxonomy' },
  'artifact-level': { canonical: 'artifact_summary', granularity: 'summary', status: 'mapped', basis: 'artifact-level summary proof (no exact claim)' },
  'artifact-level-or-exact-label': { canonical: 'unresolved_granularity', granularity: 'ambiguous', status: 'unresolved', basis: 'legacy label conflates artifact-level and exact; cannot safely map to exact' },
  'review-or-insufficient': { canonical: 'inconclusive', granularity: 'inconclusive', status: 'mapped', basis: 'review/insufficient proof level' },
  'inconclusive': { canonical: 'inconclusive', granularity: 'inconclusive', status: 'mapped', basis: 'inconclusive' },
  'unknown': { canonical: 'unknown', granularity: 'unknown', status: 'unresolved', basis: 'unknown proof level' },
  'sampling_or_ambiguous': { canonical: 'sampling_or_ambiguous', granularity: 'sampling_estimate', status: 'mapped', basis: 'canonical idempotent' },
  'artifact_summary': { canonical: 'artifact_summary', granularity: 'summary', status: 'mapped', basis: 'canonical idempotent' },
  'unresolved_granularity': { canonical: 'unresolved_granularity', granularity: 'ambiguous', status: 'unresolved', basis: 'canonical idempotent' }
};
const UNRESOLVED_MAP = {
  'self_intersect_geometry_unresolved': 'SELF_INTERSECT_GEOMETRY_UNRESOLVED',
  'premise_invalid_cooccurrence_not_independent': 'PREMISE_INVALID_COOCCURRENCE_UNRESOLVED',
  'geometry_derived_or_shared_from_facehealth': 'GEOMETRY_DERIVED_OR_SHARED_FROM_FACEHEALTH',
  'causal_unknown_geometry_health': 'CAUSAL_UNKNOWN_GEOMETRY_HEALTH',
  'eps_sensitive_context_preserved': 'EPS_SENSITIVE_CONTEXT_PRESERVED',
  'strict_inside_semantics_unresolved': 'STRICT_INSIDE_SEMANTICS_UNRESOLVED',
  'topology_pending': 'TOPOLOGY_PENDING',
  'folded_area_inconsistent_policy_pending': 'FOLDED_AREA_INCONSISTENT_POLICY_PENDING',
  'fail_closed_unknown_or_missing_evidence': 'FAIL_CLOSED_UNKNOWN_OR_MISSING_EVIDENCE',
  'ambiguous_geometry_preserved': 'AMBIGUOUS_GEOMETRY_PRESERVED',
  'SELF_INTERSECT_GEOMETRY_UNRESOLVED': 'SELF_INTERSECT_GEOMETRY_UNRESOLVED',
  'PREMISE_INVALID_COOCCURRENCE_UNRESOLVED': 'PREMISE_INVALID_COOCCURRENCE_UNRESOLVED',
  'GEOMETRY_DERIVED_OR_SHARED_FROM_FACEHEALTH': 'GEOMETRY_DERIVED_OR_SHARED_FROM_FACEHEALTH',
  'CAUSAL_UNKNOWN_GEOMETRY_HEALTH': 'CAUSAL_UNKNOWN_GEOMETRY_HEALTH',
  'EPS_SENSITIVE_CONTEXT_PRESERVED': 'EPS_SENSITIVE_CONTEXT_PRESERVED',
  'STRICT_INSIDE_SEMANTICS_UNRESOLVED': 'STRICT_INSIDE_SEMANTICS_UNRESOLVED',
  'TOPOLOGY_PENDING': 'TOPOLOGY_PENDING',
  'FOLDED_AREA_INCONSISTENT_POLICY_PENDING': 'FOLDED_AREA_INCONSISTENT_POLICY_PENDING',
  'FAIL_CLOSED_UNKNOWN_OR_MISSING_EVIDENCE': 'FAIL_CLOSED_UNKNOWN_OR_MISSING_EVIDENCE',
  'AMBIGUOUS_GEOMETRY_PRESERVED': 'AMBIGUOUS_GEOMETRY_PRESERVED'
};
const PROOF_RANK = { exact: 5, structural: 4, sampling_or_ambiguous: 3, artifact_summary: 2, inconclusive: 1, unknown: 0, missing: 0, unresolved_granularity: 0 };
function canonicalizeProof(raw) {
  if (raw === null || raw === undefined || raw === '') return { raw, canonical: 'missing', granularity: 'missing', mapping_status: 'missing', mapping_basis: 'proof level missing -> fail-closed; never upgraded' };
  if (Object.prototype.hasOwnProperty.call(PROOF_MAP, raw)) return { raw, ...PROOF_MAP[raw], mapping_status: PROOF_MAP[raw].status, mapping_basis: PROOF_MAP[raw].basis };
  return { raw, canonical: 'unknown', granularity: 'unknown', mapping_status: 'unresolved', mapping_basis: 'unrecognized proof level; preserved raw, no inference' };
}
function canonicalizeUnresolved(list) {
  const arr = Array.isArray(list) ? list : [];
  const canonical = new Set(); const unmapped = []; let status = 'mapped';
  for (const x of arr) {
    if (Object.prototype.hasOwnProperty.call(UNRESOLVED_MAP, x)) canonical.add(UNRESOLVED_MAP[x]);
    else { canonical.add('unmapped:' + x); unmapped.push(x); status = 'ambiguous'; }
  }
  return { raw: arr.slice(), canonical: [...canonical].sort(), unmapped, mapping_status: status, mapping_basis: unmapped.length ? 'unknown unresolved tag preserved as unmapped' : 'all tags in taxonomy v1' };
}
function canonicalizeRecord(input) {
  const inp = input && typeof input === 'object' ? input : {};
  const v2p = canonicalizeProof(inp.v2_proof_level);
  const rp = canonicalizeProof(inp.reference_proof_level);
  const v2u = canonicalizeUnresolved(inp.v2_unresolved_semantics);
  const ru = canonicalizeUnresolved(inp.reference_unresolved_semantics);
  const proofEqual = v2p.canonical === rp.canonical;
  const unresolvedEqual = JSON.stringify(v2u.canonical) === JSON.stringify(ru.canonical);
  return {
    constraint_id: inp.constraint_id || null,
    original_decision: inp.decision || null,
    decision_unchanged: true,
    original_provenance: inp.provenance === undefined ? null : inp.provenance,
    original_eps_context: inp.eps_context === undefined ? null : inp.eps_context,
    v2_proof: v2p, reference_proof: rp,
    v2_unresolved: v2u, reference_unresolved: ru,
    proof_canonical_equal: proofEqual,
    unresolved_canonical_equal: unresolvedEqual,
    canonical_mapping_status: (v2p.mapping_status === 'unresolved' || rp.mapping_status === 'unresolved' || v2u.mapping_status === 'ambiguous' || ru.mapping_status === 'ambiguous') ? 'unresolved_or_ambiguous' : 'mapped',
    canonical_diff_category: proofEqual && unresolvedEqual ? 'equivalent' : (!proofEqual && !unresolvedEqual ? 'proof_and_unresolved_diff' : (!proofEqual ? 'proof_diff' : 'unresolved_diff'))
  };
}
module.exports = { PROOF_MAP, UNRESOLVED_MAP, PROOF_RANK, canonicalizeProof, canonicalizeUnresolved, canonicalizeRecord };
