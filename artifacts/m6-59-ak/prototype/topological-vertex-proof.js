'use strict';
/**
 * M6-59-AK — Topological vertex identity & incidence preservation proof helpers.
 */
const MSA = require('../../m6-59-aj/prototype/multi-source-cluster-adjudicator.js');
function endpointEvVid(c, member) { return MSA.endpointVertexId(c, member); }
function buildEvVertexClusterMap(snapClusters, c) {
  const map = new Map();
  for (const cl of snapClusters) {
    for (const m of cl.members || []) {
      if (m.type !== 'endpoint') continue;
      const vid = endpointEvVid(c, m);
      if (vid === null || vid === undefined) continue;
      if (!map.has(vid)) map.set(vid, new Set());
      map.get(vid).add(cl.canonical_vertex);
    }
  }
  return map;
}
function summarizeIncidence(c, pIndices) {
  const spSet = new Set(), faceSet = new Set(), cellSet = new Set(), lineSet = new Set();
  for (const pi of pIndices) {
    for (let sp = 0; sp < c.SP.length; sp++) {
      if (c.SP[sp][0] !== pi && c.SP[sp][1] !== pi) continue;
      spSet.add(sp);
      for (const li of (c.SE[sp] || [])) lineSet.add(li);
      for (const li of (c.SE[sp] || [])) for (const f of (c.EF[li] || [])) faceSet.add(f);
      if (c.SC) for (const ci of (c.SC[sp] || [])) cellSet.add(ci);
    }
  }
  return { incident_SP_segments: spSet.size, incident_SE_lines: lineSet.size, incident_faces: faceSet.size, incident_cells: cellSet.size, sp_indices: [...spSet], face_ids: [...faceSet], cell_ids: [...cellSet] };
}
function coincidentCounterexample(row, c) {
  const endpointLines = new Set(), endpointVids = new Set();
  for (const e of row.endpoint_ev_vertex_ids || []) {
    endpointLines.add(e.line);
    if (e.original_ev_vertex !== null) endpointVids.add(e.original_ev_vertex);
  }
  const intersectionPairs = [], intersectionLines = new Set();
  for (const t of (row.tokens || []).filter((x) => x.startsWith('I:'))) {
    const p = MSA.parseToken(t);
    for (const li of p.left) for (const rj of p.right) {
      intersectionPairs.push([li, rj]);
      intersectionLines.add(li); intersectionLines.add(rj);
    }
  }
  const sharedLines = [...endpointLines].filter((l) => intersectionLines.has(l));
  let endpointVidInIntersectionLineEndpoints = false;
  for (const vid of endpointVids) {
    for (const li of intersectionLines) {
      if ((c.EV[li] || []).includes(vid)) endpointVidInIntersectionLineEndpoints = true;
    }
  }
  const disjointLineIncidence = endpointLines.size > 0 && intersectionLines.size > 0 && sharedLines.length === 0;
  let status;
  if (disjointLineIncidence && !endpointVidInIntersectionLineEndpoints) status = 'distinct_original_incidence_disjoint_merge_would_add_incidence';
  else if (endpointLines.size === 0 && intersectionPairs.length > 1) status = 'multiple_distinct_intersection_events_coincident_unproven';
  else if (sharedLines.length > 0 || endpointVidInIntersectionLineEndpoints) status = 'shared_original_line_or_vertex_incidence_requires_topology_proof';
  else status = 'coincident_independent_events_topology_unproven';
  return {
    cluster: row.cluster, finalP: row.finalP,
    endpoint_lines: [...endpointLines].sort((a, b) => a - b),
    endpoint_original_vertex_ids: [...endpointVids].map(Number).sort((a, b) => a - b),
    intersection_line_pairs: intersectionPairs,
    intersection_lines: [...intersectionLines].sort((a, b) => a - b),
    shared_lines: sharedLines,
    endpoint_vid_in_intersection_line_endpoints: endpointVidInIntersectionLineEndpoints,
    disjoint_line_incidence: disjointLineIncidence,
    status
  };
}
module.exports = { endpointEvVid, buildEvVertexClusterMap, summarizeIncidence, coincidentCounterexample };
