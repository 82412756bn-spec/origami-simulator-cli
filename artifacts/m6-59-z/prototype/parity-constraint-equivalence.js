'use strict';
/**
 * M6-59-Z — Constraint equivalence relations A-I.
 * Each relation reports equivalent/verified where it can be computed from evidence;
 * topological boundary equivalence requires explicit proof and is never inferred from geometry alone.
 */
function sortedSet(a) { return [...new Set(a || [])].map(String).sort(); }
function setEqual(a, b) { const x = sortedSet(a), y = sortedSet(b); return x.length === y.length && x.every((v, i) => v === y[i]); }
function pairKey(c) { const u = String(c.cell_pair ? c.cell_pair[0] : c.u); const v = String(c.cell_pair ? c.cell_pair[1] : c.v); return [u, v].sort().join('|'); }
function sourceIdentity(a, b) { return setEqual(a.source_ev_edge_ids || a.se_edge_ids || [], b.source_ev_edge_ids || b.se_edge_ids || []); }
function geometricSupport(a, b) { return JSON.stringify(a.geometric_support || null) === JSON.stringify(b.geometric_support || null); }
function clippedInterval(a, b, tol) {
  if (!a.clipped_interval || !b.clipped_interval) return null;
  tol = tol === undefined ? 1e-9 : tol;
  return Math.abs(a.clipped_interval.t_min - b.clipped_interval.t_min) <= tol &&
         Math.abs(a.clipped_interval.t_max - b.clipped_interval.t_max) <= tol;
}
function efIncidence(a, b) { return setEqual(a.source_ef_face_incidence || a.ef_faces || [], b.source_ef_face_incidence || b.ef_faces || []); }
function sfUnion(a, b) { return setEqual(a.sf_map_union || a.faces || a.face_toggle_set || [], b.sf_map_union || b.faces || b.face_toggle_set || []); }
function cellAdjacency(a, b) { return pairKey(a) === pairKey(b); }
function faceToggle(a, b) { return setEqual(a.face_toggle_set || a.faces || [], b.face_toggle_set || b.faces || []); }
function topologicalBoundary(a, b) {
  const ba = a.boundary_identity || null, bb = b.boundary_identity || null;
  if (!ba || !bb || ba.proven !== true || bb.proven !== true) {
    return { status: 'unknown', equivalent: null, reason: 'boundary identity proof missing' };
  }
  const same = ba.id === bb.id;
  return { status: same ? 'verified' : 'rejected', equivalent: same, reason: same ? 'same proven topological boundary id' : 'different proven topological boundary id' };
}
function parityConstraintEquivalent(a, b) {
  const results = {
    source_identity: sourceIdentity(a, b),
    geometric_support: geometricSupport(a, b),
    clipped_interval: clippedInterval(a, b),
    ef_incidence: efIncidence(a, b),
    sf_union: sfUnion(a, b),
    cell_adjacency: cellAdjacency(a, b),
    face_toggle: faceToggle(a, b),
    topological_boundary: topologicalBoundary(a, b)
  };
  const boundaryVerified = results.topological_boundary.status === 'verified';
  const sameSource = results.source_identity === true;
  const verified = results.cell_adjacency && results.face_toggle && (boundaryVerified || sameSource);
  let status;
  if (!results.cell_adjacency || !results.face_toggle) status = 'rejected';
  else if (verified) status = 'verified';
  else status = 'unknown';
  return { status, verified, necessary: results, reason: status === 'verified' ? 'cell adjacency + face toggle + proven boundary or identical source identity' : (status === 'rejected' ? 'cell adjacency or toggle differs' : 'boundary equivalence not proven') };
}
const PROOF_MATRIX = {
  A_source_identity: {
    necessary_conditions: ['same source edge id set', 'same original endpoints'],
    sufficient_conditions: ['identical source edge identity set and same clipped interval'],
    counterexamples: ['same geometry produced by two distinct edge ids', 'one edge split into different intervals'],
    unknown_cases: ['source ids missing'],
    proof_status: 'verified_with_limitations',
    note: 'source identity equality does not by itself prove topological boundary equivalence unless the same constraint instance is referenced'
  },
  B_geometric_support: {
    necessary_conditions: ['same endpoints coordinates / same support segment up to tolerance'],
    sufficient_conditions: ['none for topology; geometry-only evidence'],
    counterexamples: ['coincident edges from different topology', 'near-coincident segments with different cell adjacency'],
    unknown_cases: ['floating tolerance changes support match'],
    proof_status: 'not_sufficient_for_topology'
  },
  C_clipped_interval: {
    necessary_conditions: ['same source line', 'same [t_min,t_max] within tolerance'],
    sufficient_conditions: ['same source edge + same clipped interval'],
    counterexamples: ['same line with different clipped interval', 'same interval on different line'],
    unknown_cases: ['missing interval provenance'],
    proof_status: 'partial_reconstructable_from_SP_endpoints'
  },
  D_EF_incidence: {
    necessary_conditions: ['identical EF face set per source edge'],
    sufficient_conditions: ['identical EF incidence attached to identical source edge interval'],
    counterexamples: ['different source edges with same face pair but different boundaries'],
    unknown_cases: ['EF missing or non-simple face ambiguity'],
    proof_status: 'verified_for_incidence_not_boundary'
  },
  E_SF_map_union: {
    necessary_conditions: ['union of EF faces equals SF_map unique set'],
    sufficient_conditions: ['same union plus same source partition'],
    counterexamples: ['same union from different partitions of source edges', 'duplicate SF_map entries do not add toggle'],
    unknown_cases: ['SF_map duplicates without source provenance'],
    proof_status: 'union_verified_partition_not_implied'
  },
  F_cell_adjacency: {
    necessary_conditions: ['same unordered cell pair'],
    sufficient_conditions: ['same cell pair and same boundary identity proof'],
    counterexamples: ['same cell pair sharing multiple distinct SP segments', 'near-coincident cells with different adjacency'],
    unknown_cases: ['cell identity mapping unavailable'],
    proof_status: 'necessary_not_sufficient_for_boundary'
  },
  G_face_toggle: {
    necessary_conditions: ['same boolean face toggle set'],
    sufficient_conditions: ['same face toggle plus proven constraint equivalence'],
    counterexamples: ['same toggle set from different source boundaries', 'different face incidence collapsed to same union'],
    unknown_cases: ['ambiguous face incidence'],
    proof_status: 'necessary_not_sufficient_for_constraint_identity'
  },
  H_topological_boundary: {
    necessary_conditions: ['same proven topological boundary identity'],
    sufficient_conditions: ['explicit boundary identity equality with proof flag true'],
    counterexamples: ['same geometry with different boundary identity', 'same cell adjacency with multiple boundaries'],
    unknown_cases: ['boundary identity proof absent (the current production case)'],
    proof_status: 'unresolved_pending_upstream_proof'
  },
  I_parity_constraint_equivalence: {
    necessary_conditions: ['same cell adjacency', 'same face toggle set', 'proven boundary equivalence or identical source constraint'],
    sufficient_conditions: ['all necessary conditions verified'],
    counterexamples: ['parallel edges with different toggle sets', 'same toggle set but unproven different boundaries', 'source multiplicity not equal to parity multiplicity'],
    unknown_cases: ['boundary identity unproven', 'incomplete provenance'],
    proof_status: 'strict_dedup_requires_explicit_proof_otherwise_unknown'
  }
};
module.exports = { sourceIdentity, geometricSupport, clippedInterval, efIncidence, sfUnion, cellAdjacency, faceToggle, topologicalBoundary, parityConstraintEquivalent, PROOF_MATRIX };
