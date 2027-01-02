'use strict';
/**
 * M6-59-AL — Provenance-based survivor selection / representative stability helpers.
 */
function distance(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
function clusterDistances(clusters, exactPoint) {
  return clusters.map((cl) => ({ cluster: cl.cluster, finalP: cl.finalP, snapped_coord: cl.snapped_coord, event_count: cl.event_count, distance_to_exact: distance(cl.snapped_coord, exactPoint) }))
    .sort((a, b) => a.distance_to_exact - b.distance_to_exact || a.cluster - b.cluster);
}
function minDistanceSelection(clusters, exactPoint, productionOnly) {
  const pool = productionOnly ? clusters.filter((c) => c.finalP !== null && c.finalP !== undefined) : clusters.slice();
  if (!pool.length) return { selected: null, tie_count: 0, pool_size: 0 };
  const sorted = clusterDistances(pool, exactPoint);
  const best = sorted[0];
  const ties = sorted.filter((x) => Math.abs(x.distance_to_exact - best.distance_to_exact) <= 1e-15);
  return { selected: best, tie_count: ties.length, tie_ambiguous: ties.length > 1, pool_size: pool.length, sorted };
}
function endpointSurvivorStats(rows) {
  let snappedEqualsRaw = 0, exactCoordSpreadZero = 0, distinctEvVids = new Set(), finalPCount = 0;
  const snapDiffSamples = [];
  for (const r of rows) {
    if (r.finalP !== null && r.finalP !== undefined) finalPCount++;
    const coords = (r.endpoint_ev_vertex_ids || []).map((x) => x.raw_coord);
    let spread = 0;
    for (let i = 0; i < coords.length; i++) for (let j = i + 1; j < coords.length; j++) spread = Math.max(spread, distance(coords[i], coords[j]));
    if (spread <= 1e-12) exactCoordSpreadZero++;
    const raw = coords[0];
    const d = raw ? distance(r.snapped_coord, raw) : null;
    if (d === 0) snappedEqualsRaw++; else if (snapDiffSamples.length < 10) snapDiffSamples.push({ cluster: r.cluster, finalP: r.finalP, raw, snapped_coord: r.snapped_coord, distance: d });
    for (const x of r.endpoint_ev_vertex_ids || []) if (x.original_ev_vertex !== null && x.original_ev_vertex !== undefined) distinctEvVids.add(x.original_ev_vertex);
  }
  return { candidates: rows.length, finalP_candidates: finalPCount, exact_coord_spread_zero: exactCoordSpreadZero, snapped_equals_raw: snappedEqualsRaw, distinct_original_EV_vertices: distinctEvVids.size, snap_diff_samples: snapDiffSamples };
}
module.exports = { distance, clusterDistances, minDistanceSelection, endpointSurvivorStats };
