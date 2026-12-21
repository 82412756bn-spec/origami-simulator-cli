'use strict';

/**
 * Port of BP Studio's rationalPath / path helpers + a simplified polygon
 * overlap test (BP uses a sweep-line Overlap class; here we use O(n^2)
 * segment intersection / point-in-polygon instead).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/math/geometry/{rationalPath,path}.ts + sweepLine/clip/overlap.ts (MIT)
 */

const { Line, Point } = require('./geometry');

/**
 * BP toRationalPath(path): PathEx (IPoint points) -> RationalPathEx
 * (Point instances, carrying isHole/leaves).
 */
function toRationalPath(path) {
  const result = path.map((p) => new Point(p));
  result.isHole = path.isHole;
  result.leaves = path.leaves;
  return result;
}

/** BP toPath(path): RationalPathEx -> PathEx (plain IPoint objects). */
function toPath(path) {
  const result = path.map((p) => p.$toIPoint());
  result.isHole = path.isHole;
  return result;
}

/** BP pointToString: "(x,y)" or "(x,y,arcX,arcY,r)" for arc points. */
function pointToString(p) {
  if (p.arc) return `(${p.x},${p.y},${p.arc.x},${p.arc.y},${p.r})`;
  return `(${p.x},${p.y})`;
}

/** BP pathToString: comma-joined pointToString of the path. */
function pathToString(path) {
  return path.map((p) => pointToString(p)).join(',');
}

/** BP toLines(path): lines from each point to the next (closing the loop) */
function toLines(path) {
  return path.map((p, i) => new Line(p, path[i + 1] || path[0]));
}

/** BP shift(path, v) */
function shift(path, v) {
  return path.map((p) => p.$add(v));
}

/** BP rotate(array, n): in-place rotation by n */
function rotate(arr, n) {
  const k = n % arr.length;
  const tail = arr.splice(0, k);
  arr.push(...tail);
  return arr;
}

/** BP join(p1, p2): merge two paths sharing exactly one edge (same orientation) */
function join(p1, p2) {
  p1 = p1.concat();
  p2 = p2.concat();
  for (let i = 0; i < p1.length; i++) {
    for (let j = 0; j < p2.length; j++) {
      if (p1[i].eq(p2[j])) {
        rotate(p2, j);
        p1.splice(i, 2, ...p2);
        return p1;
      }
    }
  }
  return p1;
}

// ---------- simplified polygon overlap (float, O(n^2)) ----------

function orient(ax, ay, bx, by, cx, cy) {
  const v = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(v) < 1e-9) return 0;
  return v > 0 ? 1 : -1;
}

function onSegment(ax, ay, bx, by, cx, cy) {
  return cx >= Math.min(ax, bx) - 1e-9 && cx <= Math.max(ax, bx) + 1e-9 &&
    cy >= Math.min(ay, by) - 1e-9 && cy <= Math.max(ay, by) + 1e-9;
}

function segIntersect(a1, a2, b1, b2) {
  const o1 = orient(a1.x, a1.y, a2.x, a2.y, b1.x, b1.y);
  const o2 = orient(a1.x, a1.y, a2.x, a2.y, b2.x, b2.y);
  const o3 = orient(b1.x, b1.y, b2.x, b2.y, a1.x, a1.y);
  const o4 = orient(b1.x, b1.y, b2.x, b2.y, a2.x, a2.y);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(a1.x, a1.y, a2.x, a2.y, b1.x, b1.y)) return true;
  if (o2 === 0 && onSegment(a1.x, a1.y, a2.x, a2.y, b2.x, b2.y)) return true;
  if (o3 === 0 && onSegment(b1.x, b1.y, b2.x, b2.y, a1.x, a1.y)) return true;
  if (o4 === 0 && onSegment(b1.x, b1.y, b2.x, b2.y, a2.x, a2.y)) return true;
  return false;
}

function pointInPolygon(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const pi = poly[i], pj = poly[j];
    const cond = (pi.y > p.y) !== (pj.y > p.y);
    if (cond) {
      const xint = (pj.x - pi.x) * (p.y - pi.y) / (pj.y - pi.y) + pi.x;
      if (p.x < xint) inside = !inside;
    }
  }
  return inside;
}

/** Whether two simple polygons overlap (share any point of interior/boundary) */
/** proper crossing: segments intersect at an interior point of both */
function properCross(a1, a2, b1, b2) {
  const o1 = orient(a1.x, a1.y, a2.x, a2.y, b1.x, b1.y);
  const o2 = orient(a1.x, a1.y, a2.x, a2.y, b2.x, b2.y);
  const o3 = orient(b1.x, b1.y, b2.x, b2.y, a1.x, a1.y);
  const o4 = orient(b1.x, b1.y, b2.x, b2.y, a2.x, a2.y);
  return o1 * o2 < 0 && o3 * o4 < 0;
}

function onBoundary(p, poly) {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const o = orient(a.x, a.y, b.x, b.y, p.x, p.y);
    if (o === 0 && onSegment(a.x, a.y, b.x, b.y, p.x, p.y)) return true;
  }
  return false;
}

function strictlyInside(p, poly) {
  return pointInPolygon(p, poly) && !onBoundary(p, poly);
}

function centroid(poly) {
  let x = 0, y = 0;
  for (const p of poly) { x += p.x; y += p.y; }
  return { x: x / poly.length, y: y / poly.length };
}

/**
 * Whether two simple polygons overlap with positive interior area.
 * Boundary-only contact (shared vertex/edge) is NOT counted as overlap
 * (matches BP Studio's sweep-line Overlap.$test semantics).
 */
function collinearOverlap(a1, a2, b1, b2) {
  const o1 = orient(a1.x, a1.y, a2.x, a2.y, b1.x, b1.y);
  const o2 = orient(a1.x, a1.y, a2.x, a2.y, b2.x, b2.y);
  if (o1 !== 0 || o2 !== 0) return false;
  const dx = a2.x - a1.x;
  const dy = a2.y - a1.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-12) return false;
  const t = (p) => ((p.x - a1.x) * dx + (p.y - a1.y) * dy) / len2;
  const s1 = t(b1), s2 = t(b2);
  const lo = Math.max(0, Math.min(s1, s2));
  const hi = Math.min(1, Math.max(s1, s2));
  return hi - lo > 1e-9;
}

function pathsOverlap(p1, p2, opts = {}) {
  for (let i = 0; i < p1.length; i++) {
    const a1 = p1[i], a2 = p1[(i + 1) % p1.length];
    for (let j = 0; j < p2.length; j++) {
      const b1 = p2[j], b2 = p2[(j + 1) % p2.length];
      if (properCross(a1, a2, b1, b2)) return true;
      if (opts.edgeContact && collinearOverlap(a1, a2, b1, b2)) return true;
    }
  }
  for (const v of p1) if (strictlyInside(v, p2)) return true;
  for (const v of p2) if (strictlyInside(v, p1)) return true;
  if (strictlyInside(centroid(p1), p2)) return true;
  if (strictlyInside(centroid(p2), p1)) return true;
  for (let i = 0; i < p1.length; i++) {
    const a = p1[i], b = p1[(i + 1) % p1.length];
    if (strictlyInside({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, p2)) return true;
  }
  for (let i = 0; i < p2.length; i++) {
    const a = p2[i], b = p2[(i + 1) % p2.length];
    if (strictlyInside({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, p1)) return true;
  }
  return false;
}


/** BP deduplicate(path): remove consecutive duplicate points */
function deduplicate(path) {
  const l = path.length;
  const result = [];
  for (let i = 0, j = l - 1; i < l; j = i++) {
    const prev = path[j], p = path[i];
    if (prev.x !== p.x || prev.y !== p.y) result.push(path[i]);
  }
  return result;
}

/** BP isClockwise(pathEx): orientation by turning direction at lowest-leftmost vertex */
function isClockwise(path) {
  const l = path.length;
  let index = 0;
  for (let i = 1; i < l; i++) {
    const p = path[i], q = path[index];
    if (p.x < q.x || (p.x === q.x && p.y < q.y)) index = i;
  }
  const p = path[index];
  const p1 = path[(index + l - 1) % l], p2 = path[(index + 1) % l];
  const cross = (p.x - p1.x) * (p2.y - p.y) - (p.y - p1.y) * (p2.x - p.x);
  if (cross !== 0) return cross < 0;
  let area = 0;
  for (let i = 0, j = l - 1; i < l; j = i++) {
    area += (path[j].x - path[i].x) * (path[j].y + path[i].y);
  }
  return area < 0;
}

/** BP pathRightCorners: right-angle corners at integral coordinates */
function* pathRightCorners(path) {
  const l = path.length;
  for (let i = 0, j = l - 1; i < l; j = i++) {
    const p1 = path[i];
    if (!Number.isInteger(p1.x) || !Number.isInteger(p1.y)) continue;
    const p0 = path[j];
    const p2 = path[i + 1] || path[0];
    const dot = (p1.x - p0.x) * (p2.x - p1.x) + (p1.y - p0.y) * (p2.y - p1.y);
    if (dot === 0) yield [p1, p0, p2];
  }
}

module.exports = { toRationalPath, toPath, toLines, shift, rotate, join, pathsOverlap, pointInPolygon, deduplicate, isClockwise, pathRightCorners, pointToString, pathToString };

