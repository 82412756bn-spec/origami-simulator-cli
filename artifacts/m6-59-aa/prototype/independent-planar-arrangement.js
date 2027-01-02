'use strict';
/**
 * M6-59-AA — Independent planar arrangement reconstruction.
 * Inputs: original lines L, original edge EF incidence, Y3 snap-cluster provenance, eps.
 * Does NOT read production SP/SE/CF/FC as reconstruction input.
 * Reconstructs independent leaf segments, geometric segments, planar cells and incidence.
 */
function linePointProjection(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L2 = dx * dx + dy * dy;
  if (L2 <= 1e-30) return { t: 0, distance: Math.hypot(p[0] - a[0], p[1] - a[1]) };
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2;
  const q = [a[0] + t * dx, a[1] + t * dy];
  return { t, distance: Math.hypot(p[0] - q[0], p[1] - q[1]) };
}
function signedArea(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a[0] * b[1] - a[1] * b[0]; }
  return s / 2;
}
function reconstructArrangement(options) {
  const { L, EF, snapClusters, eps } = options;
  const toleranceFactor = options.toleranceFactor !== undefined ? options.toleranceFactor : 1.0000001;
  const vertices = snapClusters.filter((c) => c.final_P_index !== null && c.final_P_index !== undefined).map((c) => ({
    id: c.final_P_index, canonical_vertex: c.canonical_vertex, coord: c.snapped_coord, member_count: c.member_count
  }));
  const vById = new Map(vertices.map((v) => [v.id, v]));
  // 1. Independent leaf segments: collect independent vertices within eps of each original line interval.
  const leaves = [];
  for (let li = 0; li < L.length; li++) {
    const a = L[li][0], b = L[li][1];
    const pts = [];
    for (const v of vertices) {
      const pr = linePointProjection(v.coord, a, b);
      if (pr.t < -1e-12 || pr.t > 1 + 1e-12) continue;
      if (pr.distance <= eps * toleranceFactor) pts.push({ vid: v.id, t: pr.t, distance: pr.distance });
    }
    pts.sort((x, y) => x.t - y.t || x.vid - y.vid);
    const uniq = [];
    for (const p of pts) if (!uniq.length || uniq[uniq.length - 1].vid !== p.vid) uniq.push(p);
    for (let k = 0; k + 1 < uniq.length; k++) {
      if (uniq[k].vid === uniq[k + 1].vid) continue;
      leaves.push({
        leaf_id: `leaf:${li}:${k}`, line_id: li, u: uniq[k].vid, v: uniq[k + 1].vid,
        t0: Math.min(uniq[k].t, uniq[k + 1].t), t1: Math.max(uniq[k].t, uniq[k + 1].t),
        source_endpoint_0: L[li][0], source_endpoint_1: L[li][1],
        EF_faces: (EF[li] || []).slice(),
        geometric_support: [vById.get(uniq[k].vid).coord, vById.get(uniq[k + 1].vid).coord]
      });
    }
  }
  // 2. Geometric segments grouped by unordered vertex pair (geometric support), not boundary identity.
  const groupMap = new Map();
  for (const leaf of leaves) {
    const key = [leaf.u, leaf.v].sort((a, b) => a - b).join('-');
    if (!groupMap.has(key)) groupMap.set(key, { key, u: Math.min(leaf.u, leaf.v), v: Math.max(leaf.u, leaf.v), leaves: [], faces: new Set() });
    const g = groupMap.get(key);
    g.leaves.push(leaf);
    for (const f of leaf.EF_faces) g.faces.add(f);
  }
  const geometricSegments = [...groupMap.values()].map((g, i) => ({
    gs_id: i, key: g.key, u: g.u, v: g.v,
    coords: [vById.get(g.u).coord, vById.get(g.v).coord],
    leaves: g.leaves.map((l) => ({ leaf_id: l.leaf_id, line_id: l.line_id, t0: l.t0, t1: l.t1, EF_faces: l.EF_faces })),
    source_edge_ids: [...new Set(g.leaves.map((l) => l.line_id))].sort((a, b) => a - b),
    EF_union_faces: [...g.faces].sort((a, b) => a - b),
    length: Math.hypot(vById.get(g.v).coord[0] - vById.get(g.u).coord[0], vById.get(g.v).coord[1] - vById.get(g.u).coord[1])
  }));
  // 3. Planar embedding: vertex neighborhoods and face traversal (cells).
  const vertexAdj = new Map();
  for (const g of geometricSegments) {
    if (g.u === g.v) continue;
    const cu = vById.get(g.u).coord, cv = vById.get(g.v).coord;
    const angleUV = Math.atan2(cv[1] - cu[1], cv[0] - cu[0]);
    const angleVU = Math.atan2(cu[1] - cv[1], cu[0] - cv[0]);
    if (!vertexAdj.has(g.u)) vertexAdj.set(g.u, []);
    if (!vertexAdj.has(g.v)) vertexAdj.set(g.v, []);
    vertexAdj.get(g.u).push({ to: g.v, seg: g.gs_id, angle: angleUV });
    vertexAdj.get(g.v).push({ to: g.u, seg: g.gs_id, angle: angleVU });
  }
  for (const arr of vertexAdj.values()) arr.sort((a, b) => a.angle - b.angle || a.to - b.to);
  const halfEdgeVisited = new Set();
  const faces = [];
  for (const g of geometricSegments) {
    for (const [startU, startV] of [[g.u, g.v], [g.v, g.u]]) {
      const startKey = `${startU}>${startV}`;
      if (halfEdgeVisited.has(startKey)) continue;
      const cycleVerts = [];
      const cycleSegs = [];
      let u = startU, v = startV;
      let guard = 0;
      while (guard++ < 100000) {
        const heKey = `${u}>${v}`;
        if (halfEdgeVisited.has(heKey)) break;
        halfEdgeVisited.add(heKey);
        const seg = vertexAdj.get(u).find((x) => x.to === v);
        cycleVerts.push(u);
        if (seg) cycleSegs.push(seg.seg);
        const arr = vertexAdj.get(v);
        const idx = arr.findIndex((x) => x.to === u);
        if (idx < 0 || !arr.length) break;
        // Keep face on left: next neighbor clockwise from incoming neighbor u.
        const next = arr[(idx - 1 + arr.length) % arr.length];
        u = v; v = next.to;
        if (u === startU && v === startV) break;
      }
      if (cycleVerts.length >= 3) {
        const poly = cycleVerts.map((id) => vById.get(id).coord);
        const area = signedArea(poly);
        if (area > 1e-12) {
          faces.push({
            cell_id: faces.length,
            vertices: cycleVerts.slice(),
            segments: cycleSegs.slice(),
            polygon: poly,
            area,
            vertex_key: cycleVerts.slice().sort((a, b) => a - b).join(',')
          });
        }
      }
    }
  }
  // Segment adjacency to independent cells
  const segCells = new Map(geometricSegments.map((g) => [g.gs_id, []]));
  for (const f of faces) for (const sid of f.segments) if (segCells.has(sid)) segCells.get(sid).push(f.cell_id);
  const vertexNeighborhood = new Map();
  for (const [vid, arr] of vertexAdj.entries()) {
    vertexNeighborhood.set(vid, { neighbors: arr.map((x) => x.to).sort((a, b) => a - b), incident_segments: arr.map((x) => x.seg).sort((a, b) => a - b) });
  }
  return {
    eps, tolerance_factor: toleranceFactor,
    original_line_count: L.length,
    vertex_count: vertices.length,
    vertices,
    leaf_segments: leaves,
    geometric_segments: geometricSegments,
    cell_count: faces.length,
    cells: faces,
    segment_adjacent_cells: Object.fromEntries([...segCells.entries()].map(([k, v]) => [k, v])),
    vertex_neighborhood: Object.fromEntries([...vertexNeighborhood.entries()].map(([k, v]) => [k, v])),
    incidence: {
      vertex_to_segments: Object.fromEntries([...vertexAdj.entries()].map(([k, v]) => [k, v.map((x) => x.seg).sort((a, b) => a - b)])),
      segment_to_leaves: Object.fromEntries(geometricSegments.map((g) => [g.gs_id, g.leaves])),
      segment_to_faces: Object.fromEntries(geometricSegments.map((g) => [g.gs_id, g.EF_union_faces])),
      segment_to_cells: Object.fromEntries([...segCells.entries()].map(([k, v]) => [k, v.slice().sort((a, b) => a - b)]))
    },
    provenance: { reconstruction_input: 'original L + EF + Y3 snap clusters + eps', production_SP_SE_used: false, production_CF_FC_used: false }
  };
}
module.exports = { reconstructArrangement, linePointProjection, signedArea };
