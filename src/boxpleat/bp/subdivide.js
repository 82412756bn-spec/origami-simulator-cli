// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's segment subdivision (core/math/geometry/subdivide.ts).
 * Splits segments at all intersections (incl. T-junctions) and merges
 * overlapping parts, so resulting edges meet only at endpoints.
 */

const MARGIN = 0.5;

function getBounds(l) {
  const { p1, p2 } = l;
  return [
    Math.min(p1.x, p2.x) - MARGIN,
    Math.min(p1.y, p2.y) - MARGIN,
    Math.max(p1.x, p2.x) + MARGIN,
    Math.max(p1.y, p2.y) + MARGIN,
  ];
}

function overlaps(a, b) {
  return a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
}

function intersect(a, b) {
  const la = a.item.line;
  const lb = b.item.line;
  const p = la.$intersectLine(lb);
  if (p) {
    a.points.push(p);
    b.points.push(p);
    return;
  }
  if (!la.$vector.$parallel(lb.$vector) || !la.$lineContains(lb.p1)) return;
  for (const q of [lb.p1, lb.p2]) if (la.$contains(q)) a.points.push(q);
  for (const q of [la.p1, la.p2]) if (lb.$contains(q)) b.points.push(q);
}

function addEdge(edges, p, q, item) {
  const kp = p.toString();
  const kq = q.toString();
  const forward = kp < kq;
  const key = forward ? kp + '|' + kq : kq + '|' + kp;
  let edge = edges.get(key);
  if (!edge) {
    const [p1, p2] = forward ? [p, q] : [q, p];
    edge = { p1, p2, sources: [] };
    edges.set(key, edge);
  }
  edge.sources.push({ item, forward });
}

function subdivide(items) {
  const lines = items
    .filter((item) => !item.line.$isDegenerated)
    .map((item) => ({ item, points: [item.line.p1, item.line.p2] }));
  const bounds = lines.map((l) => getBounds(l.item.line));
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      if (!overlaps(bounds[i], bounds[j])) continue;
      intersect(lines[i], lines[j]);
    }
  }

  const edges = new Map();
  for (const { item, points } of lines) {
    const { p1, p2 } = item.line;
    const v = p2.$sub(p1);
    const sorted = points
      .map((p) => ({ p, t: p.$sub(p1).$exactDot(v) }))
      .sort((a, b) => a.t.$compare(b.t))
      .map((e) => e.p)
      .filter((p, i, arr) => i === 0 || !p.eq(arr[i - 1]));
    for (let k = 0; k < sorted.length - 1; k++) {
      addEdge(edges, sorted[k], sorted[k + 1], item);
    }
  }
  return [...edges.values()];
}

module.exports = { subdivide };
