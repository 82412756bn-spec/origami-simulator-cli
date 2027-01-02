'use strict';
/**
 * M6-59-AN — Source line alias/substitution provenance helpers.
 */
function lineInfo(c, li) {
  const [a, b] = c.L[li];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return { line: li, endpoints: [a, b], ev: c.EV[li], length: Math.hypot(dx, dy), direction: [dx, dy], ef: c.EF[li] || [] };
}
function relativeDeterminant(lineA, lineB) {
  const [a, b] = lineA, [c, d] = lineB;
  const dx = b[0] - a[0], dy = b[1] - a[1], ex = d[0] - c[0], ey = d[1] - c[1];
  const den = dx * ey - dy * ex;
  const la = Math.hypot(dx, dy), lb = Math.hypot(ex, ey);
  return { denominator: den, relative_determinant: la > 0 && lb > 0 ? Math.abs(den) / (la * lb) : null, parallel_or_collinear: Math.abs(den) < 1e-18 };
}
function lineIntersection(lineA, lineB) {
  const [a, b] = lineA, [c, d] = lineB;
  const dx = b[0] - a[0], dy = b[1] - a[1], ex = d[0] - c[0], ey = d[1] - c[1];
  const den = dx * ey - dy * ex;
  if (Math.abs(den) < 1e-18) return { ok: false };
  const t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / den;
  const u = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / den;
  return { ok: true, point: [a[0] + t * dx, a[1] + t * dy], t, u, inside_segment_a: t >= 0 && t <= 1, inside_segment_b: u >= 0 && u <= 1 };
}
function sharedEvVertices(a, b) { const sb = new Set(b); return a.filter((x) => sb.has(x)); }
module.exports = { lineInfo, relativeDeterminant, lineIntersection, sharedEvVertices };
