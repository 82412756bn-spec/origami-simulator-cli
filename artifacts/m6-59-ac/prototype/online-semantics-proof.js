'use strict';
/**
 * M6-59-AC — Exact production on_line semantics and endpoint assignment proof.
 * Mirrors production conversion.js point_comp / on_line formulas without mutating src.
 */
function pointComp(a, b, eps) {
  const dx = a[0] - b[0], dy = a[1] - b[1];
  if (Math.abs(dy) > eps) return dy < 0 ? -1 : 1;
  if (Math.abs(dx) > eps) return dx < 0 ? -1 : 1;
  return 0;
}
function projectToLine(p, line, eps) {
  const a = line[0], b = line[1];
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
  const t = L2 > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0;
  const d = Math.sqrt(L2) > 0 ? Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / Math.sqrt(L2) : Math.hypot(p[0] - a[0], p[1] - a[1]);
  return { t, distance: d, inside_01: t >= 0 && t <= 1, within_eps: d < eps };
}
function productionOnLine(p, line, eps) {
  // production on_line(vi,si): abs(point_seg_dist(vi,si)) < eps, with point_seg_dist = infinite-line signed distance.
  const r = projectToLine(p, line, eps);
  return { value: Math.abs(r.distance) < eps, distance: r.distance, t: r.t, finite_interval_required: false };
}
function independentIntervalPredicate(p, line, eps) {
  const r = projectToLine(p, line, eps);
  return { value: r.t >= -1e-12 && r.t <= 1 + 1e-12 && r.distance <= eps * 1.0000001, distance: r.distance, t: r.t };
}
function chainFromSegments(segments) {
  const adj = new Map();
  for (const [a, b] of segments) {
    if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b); adj.get(b).push(a);
  }
  const endpoints = [...adj.keys()].filter((v) => adj.get(v).length === 1).sort((a, b) => a - b);
  let start = endpoints.length ? endpoints[0] : (adj.size ? [...adj.keys()].sort((a, b) => a - b)[0] : null);
  if (start === null) return [];
  const order = []; const seen = new Set();
  let prev = null, cur = start;
  while (cur !== null && cur !== undefined && !seen.has(cur)) {
    order.push(cur); seen.add(cur);
    const nexts = (adj.get(cur) || []).filter((x) => x !== prev && !seen.has(x));
    prev = cur; cur = nexts.length ? nexts[0] : null;
  }
  return order;
}
function lineVertexSequence(c, lineId, arr, eps) {
  const prod = [];
  for (let i = 0; i < c.SP.length; i++) {
    if ((c.SE[i] || []).includes(lineId)) prod.push(c.SP[i]);
  }
  let prodVertices = chainFromSegments(prod);
  if (prodVertices.length >= 2) {
    const tFirst = projectToLine(c.P[prodVertices[0]], c.L[lineId], eps).t;
    const tLast = projectToLine(c.P[prodVertices[prodVertices.length - 1]], c.L[lineId], eps).t;
    if (tFirst > tLast) prodVertices = prodVertices.slice().reverse();
  }
  const prodSorted = prodVertices.map((v) => ({ v, ...projectToLine(c.P[v], c.L[lineId], eps) }));
  const indLeaves = arr.leaf_segments.filter((l) => l.line_id === lineId);
  const indVerts = [];
  for (const l of indLeaves) for (const v of [l.u, l.v]) if (!indVerts.includes(v)) indVerts.push(v);
  const indSorted = indVerts.map((v) => ({ v, ...projectToLine(c.P[v], c.L[lineId], eps) })).sort((a, b) => a.t - b.t || a.v - b.v);
  return { prodVertices: prodSorted, independentVertices: indSorted, production_segments: prod, independent_segments: indLeaves.map((l) => [l.u, l.v]) };
}
module.exports = { pointComp, projectToLine, productionOnLine, independentIntervalPredicate, lineVertexSequence };
