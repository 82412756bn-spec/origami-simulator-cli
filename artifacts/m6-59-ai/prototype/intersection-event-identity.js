'use strict';
/**
 * M6-59-AI — Intersection event identity analysis.
 * Reconstructs source line-pair intersection geometry for I:left|right tokens and
 * classifies whether multiple snap clusters are repeated computations of one unique
 * source-line intersection event, or whether token identity is insufficient.
 */
function parseIntersectionToken(token) {
  if (!token || !token.startsWith('I:')) return null;
  const body = token.slice(2);
  const [l, r] = body.split('|');
  return {
    left: (l || '').split(',').filter(Boolean).map(Number).sort((a, b) => a - b),
    right: (r || '').split(',').filter(Boolean).map(Number).sort((a, b) => a - b)
  };
}
function exactLineIntersection(lineA, lineB) {
  const [a, b] = lineA, [c, d] = lineB;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const ex = d[0] - c[0], ey = d[1] - c[1];
  const den = dx * ey - dy * ex;
  const la = Math.hypot(dx, dy), lb = Math.hypot(ex, ey);
  const rel = la > 0 && lb > 0 ? Math.abs(den) / (la * lb) : 0;
  if (Math.abs(den) < 1e-18) return { ok: false, parallel_or_collinear: true, relative_det: rel, denominator: den };
  const t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / den;
  const u = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / den;
  return { ok: true, parallel_or_collinear: false, relative_det: rel, point: [a[0] + t * dx, a[1] + t * dy], t, u };
}
function analyzeCollisionToken(token, memberEvents, c) {
  const parsed = parseIntersectionToken(token);
  if (!parsed) return null;
  const clusters = new Map();
  for (const ev of memberEvents) {
    if (!clusters.has(ev.cluster)) clusters.set(ev.cluster, { cluster: ev.cluster, finalP: ev.finalP, snapped_coord: ev.snapped_coord, event_count: 0 });
    clusters.get(ev.cluster).event_count++;
  }
  const clusterList = [...clusters.values()];
  const linePairs = [];
  for (const li of parsed.left) for (const rj of parsed.right) {
    const inter = exactLineIntersection(c.L[li], c.L[rj]);
    linePairs.push({ pair: [li, rj], ...inter });
  }
  const anyParallel = linePairs.some((x) => !x.ok);
  const uniquePair = parsed.left.length === 1 && parsed.right.length === 1;
  let maxDistToExact = null;
  if (linePairs.every((x) => x.ok)) {
    maxDistToExact = 0;
    for (const cl of clusterList) for (const lp of linePairs) {
      maxDistToExact = Math.max(maxDistToExact, Math.hypot(cl.snapped_coord[0] - lp.point[0], cl.snapped_coord[1] - lp.point[1]));
    }
  }
  let maxClusterSpread = 0;
  for (let i = 0; i < clusterList.length; i++) for (let j = i + 1; j < clusterList.length; j++) {
    maxClusterSpread = Math.max(maxClusterSpread, Math.hypot(clusterList[i].snapped_coord[0] - clusterList[j].snapped_coord[0], clusterList[i].snapped_coord[1] - clusterList[j].snapped_coord[1]));
  }
  let classification, reason;
  if (anyParallel) {
    classification = 'parallel_or_collinear_identity_insufficient';
    reason = 'source line pair parallel/collinear; unique intersection branch not defined';
  } else if (uniquePair) {
    classification = 'same_event_duplicate_occurrences_source_pair_proven';
    reason = 'single non-parallel source line pair has one unique exact intersection; all clusters are repeated computed occurrences of that event (coordinates numerically scattered)';
  } else {
    classification = 'line_pair_set_identity_insufficient';
    reason = 'token aggregates multiple source lines; cannot prove which line pair/occurrence generated each cluster';
  }
  return {
    token, parsed: { left_lines: parsed.left, right_lines: parsed.right },
    cluster_count: clusterList.length, clusters: clusterList,
    line_pairs: linePairs,
    max_cluster_spread: maxClusterSpread,
    max_distance_cluster_to_exact_intersection: maxDistToExact,
    unique_source_line_pair: uniquePair,
    any_parallel_or_collinear: anyParallel,
    classification, reason
  };
}
module.exports = { parseIntersectionToken, exactLineIntersection, analyzeCollisionToken };
