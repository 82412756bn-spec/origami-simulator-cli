'use strict';
/**
 * M6-59-AB — Arrangement differential analyzer.
 * Compares AA independent arrangement with production SP/SE/cells at event level.
 */
const IG = require('../../m6-59-aa/prototype/independent-incidence-graph.js');
function keyOf(sp) { return [sp[0], sp[1]].sort((a, b) => a - b).join('-'); }
function projectToLine(p, line) {
  const a = line[0], b = line[1];
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
  const t = L2 > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0;
  const d = Math.sqrt(L2) > 0 ? Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / Math.sqrt(L2) : Math.hypot(p[0] - a[0], p[1] - a[1]);
  return { t, distance: d, distance_over_eps: null, inside_segment: t >= -1e-12 && t <= 1 + 1e-12, within_eps: null };
}
function analyzeDifferential(c, arr, snapClusters, eps, encodeOrderPair) {
  const prodByKey = new Map(c.SP.map((sp, i) => [keyOf(sp), i]));
  const indByKey = new Map(arr.geometric_segments.map((g) => [g.key, g]));
  const missingKeys = [...prodByKey.keys()].filter((k) => !indByKey.has(k)).sort();
  const extraKeys = [...indByKey.keys()].filter((k) => !prodByKey.has(k)).sort();
  const clusterByP = new Map(snapClusters.filter((x) => x.final_P_index !== null && x.final_P_index !== undefined).map((x) => [x.final_P_index, x]));
  function endpointCheck(pid, lineId) {
    const p = c.P[pid];
    const r = projectToLine(p, c.L[lineId]);
    r.distance_over_eps = r.distance / eps;
    r.within_eps = r.distance <= eps * 1.0000001;
    return r;
  }
  const events = [];
  for (const k of missingKeys) {
    const spi = prodByKey.get(k), seg = c.SP[spi], lines = (c.SE[spi] || []).slice().sort((a, b) => a - b);
    const checks = lines.map((li) => ({ line: li, endpoint_0: endpointCheck(seg[0], li), endpoint_1: endpointCheck(seg[1], li) }));
    const distExcluded = checks.some((x) => !x.endpoint_0.within_eps || !x.endpoint_1.within_eps);
    const intervalExcluded = checks.some((x) => !x.endpoint_0.inside_segment || !x.endpoint_1.inside_segment);
    const nearAltLeaves = [];
    for (const li of lines) for (const l of arr.leaf_segments.filter((x) => x.line_id === li)) {
      if ([l.u, l.v].includes(seg[0]) || [l.u, l.v].includes(seg[1])) nearAltLeaves.push({ line: li, leaf_id: l.leaf_id, u: l.u, v: l.v, t0: l.t0, t1: l.t1 });
    }
    let category;
    if (distExcluded) category = 'endpoint_distance_outside_eps';
    else if (intervalExcluded) category = 'projection_outside_line_interval_within_eps';
    else if (nearAltLeaves.length) category = 'near_coincident_vertex_assignment_difference';
    else category = 'unexplained_segment_difference';
    events.push({
      event_id: `missing:${k}`, type: 'missing_production_sp_segment', key: k, production_sp_index: spi,
      production_endpoints: seg, production_lines: lines, production_endpoint_coords: seg.map((id) => c.P[id]),
      production_length: Math.hypot(c.P[seg[1]][0] - c.P[seg[0]][0], c.P[seg[1]][1] - c.P[seg[0]][1]),
      endpoint_line_checks: checks,
      near_alternative_independent_leaves: nearAltLeaves.slice(0, 10),
      production_snap_cluster_available: seg.map((id) => ({ vertex: id, cluster: clusterByP.has(id) ? { canonical_vertex: clusterByP.get(id).canonical_vertex, snapped_coord: clusterByP.get(id).snapped_coord, member_count: clusterByP.get(id).member_count } : null })),
      root_cause_category: category,
      evidence_level: 'event_level_localized_tolerance_or_vertex_assignment',
      production_correctness_decided: false,
      provenance_complete_for_exact_decision: false
    });
  }
  for (const k of extraKeys) {
    const g = indByKey.get(k);
    const lines = g.source_edge_ids.slice();
    const prodNear = [];
    for (let spi = 0; spi < c.SP.length; spi++) {
      if (!(c.SE[spi] || []).some((li) => lines.includes(li))) continue;
      const psp = c.SP[spi]; const pkey = keyOf(psp);
      const gx0 = Math.min(...g.coords.map((p) => p[0])), gx1 = Math.max(...g.coords.map((p) => p[0]));
      const px0 = Math.min(c.P[psp[0]][0], c.P[psp[1]][0]), px1 = Math.max(c.P[psp[0]][0], c.P[psp[1]][0]);
      if (Math.max(gx0, px0) <= Math.min(gx1, px1) + 1e-6) prodNear.push({ sp_index: spi, key: pkey, endpoints: psp });
    }
    const category = prodNear.length ? 'near_coincident_vertex_assignment_difference' : 'independent_extra_unexplained';
    events.push({
      event_id: `extra:${k}`, type: 'extra_independent_segment', key: k,
      independent_gs_id: g.gs_id, independent_lines: lines, independent_coords: g.coords, independent_length: g.length,
      independent_leaves: g.leaves,
      nearest_production_segments: prodNear.slice(0, 10),
      production_snap_cluster_available: [g.u, g.v].map((id) => ({ vertex: id, cluster: clusterByP.has(id) ? { canonical_vertex: clusterByP.get(id).canonical_vertex, snapped_coord: clusterByP.get(id).snapped_coord, member_count: clusterByP.get(id).member_count } : null })),
      root_cause_category: category,
      evidence_level: 'event_level_localized_tolerance_or_vertex_assignment',
      production_correctness_decided: false,
      provenance_complete_for_exact_decision: false
    });
  }
  const incidence = IG.compareIncidence(arr, c, encodeOrderPair);
  const cellMismatchEvents = incidence.cell_adjacency_comparison.mismatch_samples.map((sample, i) => {
    const indSet = new Set(sample.indSegKeys), prodSet = new Set(sample.prodSegKeys);
    const indOnly = sample.indSegKeys.filter((k) => !prodSet.has(k));
    const prodOnly = sample.prodSegKeys.filter((k) => !indSet.has(k));
    return {
      event_id: `cell_mismatch:${i}`, type: 'cell_boundary_segment_set_mismatch', cell_key: sample.cellKey,
      independent_only_segments: indOnly, production_only_segments: prodOnly,
      independent_segment_keys: sample.indSegKeys, production_segment_keys: sample.prodSegKeys,
      root_cause_category: 'near_coincident_vertex_substitution_cell_boundary_mismatch',
      linked_differential_events: [...indOnly.map((k) => `extra:${k}`), ...prodOnly.map((k) => `missing:${k}`)],
      evidence_level: 'segment_substitution_traceable',
      production_correctness_decided: false,
      provenance_complete_for_exact_decision: false
    };
  });
  return {
    summary: {
      production_sp: c.SP.length, independent_geometric_segments: arr.geometric_segments.length,
      common_sp_keys: prodByKey.size - missingKeys.length,
      missing_from_independent: missingKeys.length, extra_in_independent: extraKeys.length,
      production_se_total: c.SE.reduce((s, a) => s + a.length, 0), independent_leaf_segments: arr.leaf_segments.length,
      independent_cells: arr.cells.length, production_cells: c.CP.length,
      common_cell_vertex_keys: incidence.cell_adjacency_comparison.matched_cell_vertex_keys,
      cell_boundary_mismatches: incidence.cell_adjacency_comparison.mismatched_boundary_segment_sets
    },
    events,
    cell_mismatch_events: cellMismatchEvents,
    incidence_comparison: incidence,
    root_cause_counts: events.reduce((acc, e) => { acc[e.root_cause_category] = (acc[e.root_cause_category] || 0) + 1; return acc; }, {})
  };
}
module.exports = { analyzeDifferential, keyOf, projectToLine };
