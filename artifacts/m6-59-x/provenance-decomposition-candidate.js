'use strict';
/**
 * M6-59-X — SE provenance reconstruction & provenance-preserving segment decomposition prototype.
 * Read-only; does not change SP/SE/SF_map or production code.
 */
function projectPointOnLine(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L2 = dx * dx + dy * dy;
  if (L2 <= 1e-30) return { t: 0, distance: Math.hypot(p[0] - a[0], p[1] - a[1]) };
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2;
  const q = [a[0] + t * dx, a[1] + t * dy];
  return { t, distance: Math.hypot(p[0] - q[0], p[1] - q[1]), q };
}
function reconstructSeProvenance(c, segs, encodeOrderPair) {
  const rows = [];
  for (const seg of segs) {
    const sp = c.SP[seg];
    const p0 = c.P[sp[0]], p1 = c.P[sp[1]];
    const spLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const sf = c.sfMap.get(encodeOrderPair(sp)) || [];
    const segEdges = [];
    for (const ei of (c.SE[seg] || [])) {
      const ev = c.EV[ei] || [];
      const a = ev.length >= 2 ? c.Vf[ev[0]] : null;
      const b = ev.length >= 2 ? c.Vf[ev[1]] : null;
      const lineLen = a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : null;
      const direction = a && b && lineLen > 0 ? [(b[0] - a[0]) / lineLen, (b[1] - a[1]) / lineLen] : null;
      const proj0 = a && b ? projectPointOnLine(p0, a, b) : null;
      const proj1 = a && b ? projectPointOnLine(p1, a, b) : null;
      segEdges.push({
        edge_id: ei,
        EV_endpoints: ev,
        endpoint_coords: ev.map((vid) => c.Vf[vid]),
        line_length: lineLen,
        direction: direction,
        EF_faces: c.EF[ei] || [],
        projection_of_SP_endpoint_0: proj0,
        projection_of_SP_endpoint_1: proj1,
        max_perpendicular_distance_to_SP_endpoints: proj0 && proj1 ? Math.max(proj0.distance, proj1.distance) : null
      });
    }
    const unionFaces = [...new Set(segEdges.flatMap((e) => e.EF_faces))].sort((a, b) => a - b);
    const sfUnique = [...new Set(sf)].sort((a, b) => a - b);
    rows.push({
      seg, SP: sp, SP_points: [p0, p1], SP_length: spLen,
      SE_edges: segEdges, SE_count: segEdges.length,
      SF_map: sf, SF_unique: sfUnique,
      union_EF_faces: unionFaces,
      union_EF_matches_SF_unique: JSON.stringify(unionFaces) === JSON.stringify(sfUnique),
      duplicate_face_incidence: sf.length !== new Set(sf).size
    });
  }
  return rows;
}
function simulateProvenanceLeaves(c, provenanceRow, encodeOrderPair) {
  // Annotation-level decomposition: one leaf per SE source line, sharing snapped SP endpoints/cells.
  const seg = provenanceRow.seg;
  const cells = (c.SC[seg] || []).slice();
  const leaves = provenanceRow.SE_edges.map((e) => ({
    leaf_id: `seg:${seg}:edge:${e.edge_id}`,
    source_edge_id: e.edge_id,
    EV_endpoints: e.EV_endpoints,
    endpoint_coords: e.endpoint_coords,
    EF_faces: e.EF_faces,
    snapped_SP_endpoints: provenanceRow.SP,
    cells: cells.slice(),
    gear: { SP_length: provenanceRow.SP_length }
  }));
  const unionFaces = [...new Set(leaves.flatMap((l) => l.EF_faces))].sort((a, b) => a - b);
  return {
    seg, cells,
    original_edge_count: 1,
    leaf_count: leaves.length,
    leaves,
    cell_adjacency_unchanged: true,
    edge_multiplicity_changed: leaves.length !== 1,
    face_boundary_multiplicity_changed: leaves.length !== 1,
    union_EF_faces: unionFaces,
    union_matches_SF_unique: JSON.stringify(unionFaces) === JSON.stringify(provenanceRow.SF_unique),
    per_leaf_face_incidence_preserved: true
  };
}
function parityConflictsAfterLeafSplit(c, provenanceRows, encodeOrderPair) {
  // Full parity consistency check on the decomposed multigraph:
  // every original SP segment is one constraint edge; every SE provenance leaf is its own parallel constraint edge.
  const C = c.CP.length;
  const adj = Array.from({ length: C }, () => []);
  const allFaces = new Set();
  const microMap = new Map(provenanceRows.map((r) => [r.seg, r]));
  for (let seg = 0; seg < c.SP.length; seg++) {
    const cells = c.SC[seg] || [];
    if (cells.length !== 2) continue;
    const u = cells[0], v = cells[1];
    if (microMap.has(seg)) {
      const pr = microMap.get(seg);
      for (const e of pr.SE_edges) {
        const fs = new Set(e.EF_faces || []);
        for (const f of fs) allFaces.add(f);
        adj[u].push({ to: v, faces: fs, seg, leaf: e.edge_id });
        adj[v].push({ to: u, faces: fs, seg, leaf: e.edge_id });
      }
    } else {
      const fs = new Set(c.sfMap.get(encodeOrderPair(c.SP[seg])) || []);
      for (const f of fs) allFaces.add(f);
      adj[u].push({ to: v, faces: fs, seg });
      adj[v].push({ to: u, faces: fs, seg });
    }
  }
  const conflicting = [];
  const conflictDetail = {};
  for (const f of allFaces) {
    const val = new Int8Array(C).fill(-1);
    let conflicts = 0;
    let firstSample = null;
    for (let s = 0; s < C; s++) {
      if (val[s] !== -1) continue;
      val[s] = 0;
      const q = [s];
      for (let qi = 0; qi < q.length; qi++) {
        const u = q[qi];
        for (const e of adj[u]) {
          const t = e.faces.has(f) ? 1 : 0;
          const want = val[u] ^ t;
          if (val[e.to] === -1) { val[e.to] = want; q.push(e.to); }
          else if (val[e.to] !== want) {
            conflicts++;
            if (!firstSample) firstSample = { u, v: e.to, seg: e.seg, leaf: e.leaf || null, toggle: t };
          }
        }
      }
    }
    if (conflicts > 0) {
      conflicting.push(f);
      conflictDetail[f] = { conflicts, sample: firstSample };
    }
  }
  conflicting.sort((a, b) => a - b);
  return {
    conflicting_faces: conflicting,
    conflict_face_count: conflicting.length,
    conflicts_by_face: conflictDetail
  };
}
function reversibilityAssessment(provenanceRows) {
  const allHaveEdgeIdentity = provenanceRows.every((r) => r.SE_edges.every((e) => e.edge_id !== undefined && e.EV_endpoints.length === 2 && e.endpoint_coords));
  const allUnionMatches = provenanceRows.every((r) => r.union_EF_matches_SF_unique);
  return {
    original_edge_identity_preserved: allHaveEdgeIdentity,
    original_edge_endpoint_coords_preserved: allHaveEdgeIdentity,
    original_edge_EF_incidence_preserved: provenanceRows.every((r) => r.SE_edges.every((e) => Array.isArray(e.EF_faces))),
    union_SF_map_recoverable_from_SE_EF: allUnionMatches,
    snap_cluster_mapping_stored: false,
    per_line_clipped_interval_stored: false,
    raw_intersection_candidates_stored: false,
    exact_unsnapped_decomposition_unique: false,
    provenance_status: allHaveEdgeIdentity && allUnionMatches
      ? 'partially_preserved_edge_identity_and_incidence_snapping_and_clipping_irreversible'
      : 'provenance_insufficient',
    note: 'SE gives source edge ids; EV/Vf gives original line endpoints/coords; EF gives face incidence; but SP P vertices are snapped representatives and raw endpoint-cluster/intersection/interval provenance is not stored, so exact unsnapped decomposition is not uniquely reconstructible from current artifacts.'
  };
}
module.exports = { projectPointOnLine, reconstructSeProvenance, simulateProvenanceLeaves, parityConflictsAfterLeafSplit, reversibilityAssessment };
