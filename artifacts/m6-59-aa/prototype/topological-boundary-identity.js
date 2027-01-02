'use strict';
/**
 * M6-59-AA — Independent topological boundary identity classifier.
 * Strictly distinguishes geometry support, source identity, clipped interval, local topology,
 * incidence and boundary proof. Geometry/cell-pair/face-set equality alone is never sufficient.
 */
function sortedStr(a) { return [...new Set((a || []).map(String))].sort(); }
function setEq(a, b) { const x = sortedStr(a), y = sortedStr(b); return x.length === y.length && x.every((v, i) => v === y[i]); }
function intervalsEqual(a, b, tol) {
  tol = tol === undefined ? 1e-9 : tol;
  if (!a || !b) return false;
  return Math.abs(a.t_min - b.t_min) <= tol && Math.abs(a.t_max - b.t_max) <= tol;
}
function descriptor(gsId, arrangement, opts) {
  const g = arrangement.geometric_segments.find((x) => x.gs_id === gsId);
  if (!g) return null;
  const uN = arrangement.vertex_neighborhood[g.u] || { neighbors: [] };
  const vN = arrangement.vertex_neighborhood[g.v] || { neighbors: [] };
  const cells = (arrangement.segment_adjacent_cells[gsId] || []).slice().sort((a, b) => a - b);
  return {
    gs_id: gsId, geometry_key: g.key, endpoints: [g.u, g.v],
    geometry_coords: g.coords,
    source_edge_ids: g.source_edge_ids.slice(),
    clipped_intervals: g.leaves.map((l) => ({ line_id: l.line_id, t_min: l.t0, t_max: l.t1 })),
    endpoint_neighborhood: { u: uN.neighbors.slice(), v: vN.neighbors.slice() },
    incident_face_set: g.EF_union_faces.slice(),
    cell_adjacency: cells,
    orientation: [g.coords[0], g.coords[1]]
  };
}
function classifyBoundaryRelation(a, b) {
  if (!a || !b) return { classification: 'unresolved', reason: 'missing descriptor' };
  const sameGeometry = a.geometry_key === b.geometry_key;
  const sameCells = setEq(a.cell_adjacency || [], b.cell_adjacency || []);
  const sameNeighborhood = JSON.stringify(a.endpoint_neighborhood) === JSON.stringify(b.endpoint_neighborhood);
  const sameFaces = setEq(a.incident_face_set || [], b.incident_face_set || []);
  const sameSource = setEq(a.source_edge_ids || [], b.source_edge_ids || []);
  const sameInterval = a.clipped_intervals && b.clipped_intervals && a.clipped_intervals.length === 1 && b.clipped_intervals.length === 1 &&
    a.clipped_intervals[0].line_id === b.clipped_intervals[0].line_id && intervalsEqual(a.clipped_intervals[0], b.clipped_intervals[0]);
  let classification, reason;
  if (sameSource && sameInterval && sameGeometry) {
    classification = 'same_boundary_proven'; reason = 'identical source edge identity + clipped interval + geometry support';
  } else if (sameGeometry && !sameNeighborhood) {
    classification = 'same_geometric_support_topology_distinct'; reason = 'same geometry support but different endpoint neighborhood';
  } else if (sameGeometry && sameNeighborhood && !sameSource) {
    classification = 'same_cell_pair_boundary_identity_unknown'; reason = 'same geometry/topology neighborhood but different source edge identity; boundary equivalence unproven';
  } else if (!sameGeometry && sameCells) {
    classification = 'same_cell_pair_boundary_identity_unknown'; reason = 'same cell adjacency but different geometry/source boundary; equivalence unproven';
  } else if (!sameGeometry && sameFaces && sameNeighborhood) {
    classification = 'partial_boundary_overlap'; reason = 'overlapping incidence/neighborhood but different geometry support; partial overlap not equality';
  } else if (!sameGeometry && !sameCells && !sameFaces && !sameNeighborhood && !a.endpoints.some((x) => b.endpoints.includes(x))) {
    classification = 'distinct_boundary_proven'; reason = 'different geometry, cell, face, neighborhood and disjoint endpoints';
  } else {
    classification = 'unresolved'; reason = 'insufficient topological boundary proof';
  }
  return {
    classification, reason,
    evidence: { same_geometry: sameGeometry, same_cell_adjacency: sameCells, same_endpoint_neighborhood: sameNeighborhood, same_incident_face_set: sameFaces, same_source_identity: sameSource, same_clipped_interval: sameInterval }
  };
}
const DEFINITIONS = {
  same_boundary_proven: 'identical source edge identity + identical clipped interval + identical geometry support (strict proof)',
  same_geometric_support_topology_distinct: 'same geometry support but endpoint neighborhood differs; boundary cannot be same',
  same_cell_pair_boundary_identity_unknown: 'same cell pair or same geometry/topology neighborhood but source/boundary identity not proven -> unknown',
  distinct_boundary_proven: 'different geometry, cell adjacency, face set, neighborhood and disjoint endpoints',
  partial_boundary_overlap: 'different support extents/incidence overlap partially; not boundary equality',
  unresolved: 'insufficient evidence; fail-closed'
};
module.exports = { descriptor, classifyBoundaryRelation, DEFINITIONS };
