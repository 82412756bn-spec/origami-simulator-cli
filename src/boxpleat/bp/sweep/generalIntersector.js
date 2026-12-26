// @ts-nocheck
'use strict';

const { Intersector } = require('./intersector');
const { epsilonSame, floatXyComparator, isAlmostZero } = require('../float');

/**
 * A relaxed epsilon (larger than the default EPSILON) used in two places:
 * 1. Collinearity detection: the distances from the endpoints of a segment to
 *    the line of another carry the floating errors of both.
 * 2. Subdivision guard: prevents creating near-degenerate segments whose
 *    unreliable slope calculations would make the status BST comparator
 *    inconsistent, ultimately leading to lookup failures.
 *
 * Port of BP `polyBool/generalUnion/generalIntersector.ts`.
 */
const RELAXED_EPSILON = 1e-9;

/**
 * Whether the segment of the second event lies on the line of the first one,
 * that is, both of its endpoints are within RELAXED_EPSILON from the line.
 *
 * The distances are normalized, unlike the determinants of the
 * LineSegment.$coefficients, which scale with the lengths of the segments.
 */
function isCollinear(line, ev) {
  const { $origin: o, $direction: d } = line.$segment;
  const length = Math.hypot(d.x, d.y);
  const distance = (p) =>
    Math.abs(d.x * (p.y - o.y) - d.y * (p.x - o.x)) / length;
  return (
    distance(ev.$point) < RELAXED_EPSILON &&
    distance(ev.$other.$point) < RELAXED_EPSILON
  );
}

/**
 * The crossing point of the lines of two segments, or `undefined` if the
 * lines are parallel. Made as exact as possible:
 * - axis-parallel segments give exact points;
 * - points near an endpoint snap to that endpoint.
 */
function crossPoint(ev1, ev2) {
  const s1 = ev1.$segment;
  const s2 = ev2.$segment;
  const pt = axisCross(s1, s2) ?? axisCross(s2, s1) ?? generalCross(s1, s2);
  if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return undefined;
  for (const e of [ev1, ev2]) {
    for (const p of [e.$point, e.$other.$point]) {
      if (epsilonSame(pt, p, RELAXED_EPSILON)) return p;
    }
  }
  for (const e of [ev1, ev2]) {
    const p = violatedEnd(e, pt);
    if (p) return p;
  }
  return pt;
}

/**
 * The endpoint of the segment of the event, if the given point on the segment
 * is not strictly between the endpoints in the ordering of the events.
 */
function violatedEnd(e, pt) {
  const segment = e.$segment;
  if (!segment.$containsPtOnLine(pt, true)) return undefined;
  const start = e.$point;
  const end = e.$other.$point;
  if (isAlmostZero(pt.x - start.x) && floatXyComparator(start, pt) >= 0) {
    return start;
  }
  if (isAlmostZero(pt.x - end.x) && floatXyComparator(pt, end) >= 0) {
    return end;
  }
  return undefined;
}

/** The crossing point given by the first segment if it is axis-parallel. */
function axisCross(s, other) {
  const { $origin: o, $direction: d } = other;
  if (s.$direction.y === 0) {
    const y = s.$origin.y;
    return { x: d.x === 0 ? o.x : o.x + ((y - o.y) * d.x) / d.y, y };
  }
  if (s.$direction.x === 0) {
    const x = s.$origin.x;
    return { x, y: d.y === 0 ? o.y : o.y + ((x - o.x) * d.y) / d.x };
  }
  return undefined;
}

/** The crossing point of two lines in parametric form. */
function generalCross(s1, s2) {
  const { $origin: o1, $direction: d1 } = s1;
  const { $origin: o2, $direction: d2 } = s2;
  const cross = d1.x * d2.y - d1.y * d2.x;
  const t = ((o2.x - o1.x) * d2.y - (o2.y - o1.y) * d2.x) / cross;
  return { x: o1.x + t * d1.x, y: o1.y + t * d1.y };
}

/**
 * GeneralIntersector is the Intersector for general line segments.
 *
 * Note on robustness: floating errors are handled by local epsilon
 * comparisons (RELAXED_EPSILON, crossPoint, violatedEnd), together with the
 * tolerance in the comparators. As epsilon-equality is not transitive, such
 * local decisions can contradict each other, and each measure patches one
 * such case.
 */
class GeneralIntersector extends Intersector {
  $possibleIntersection(ev1, ev2) {
    if (!ev1 || !ev2) return;
    let seg1 = ev1.$segment;
    let seg2 = ev2.$segment;

    if (isCollinear(ev1, ev2) || isCollinear(ev2, ev1)) {
      // Sort the two by their starting points. The order in the status is
      // not enough, as collinear segments are ordered by their keys there,
      // so ev1 could start later than ev2, in which case the starting point
      // of ev1 would be missed below.
      const swap = floatXyComparator(ev1.$point, ev2.$point) > 0;
      if (swap) {
        [ev1, ev2] = [ev2, ev1];
        [seg1, seg2] = [seg2, seg1];
      }
      const p2 = ev1.$other.$point;
      const p3 = ev2.$point;
      const p4 = ev2.$other.$point;
      if (seg1.$containsPtOnLine(p3, false)) {
        ev1 = this._subdivide(ev1, p3);
      }
      if (seg1.$containsPtOnLine(p4, false)) this._subdivide(ev1, p4);
      if (seg2.$containsPtOnLine(p2, false)) this._subdivide(ev2, p2);
    } else {
      // Crossing case
      const pt = crossPoint(ev1, ev2);
      if (pt) this._crossIntersection(ev1, ev2, pt);
    }
  }

  /** This method is overwritten in OverlapIntersector (clip). */
  _crossIntersection(ev1, ev2, pt) {
    const seg1 = ev1.$segment;
    const seg2 = ev2.$segment;
    if (seg1.$containsPtOnLine(pt, false) && seg2.$containsPtOnLine(pt, true)) {
      this._subdivide(ev1, pt);
    }
    if (seg2.$containsPtOnLine(pt, false) && seg1.$containsPtOnLine(pt, true)) {
      this._subdivide(ev2, pt);
    }
  }

  _subdivide(event, point) {
    if (
      epsilonSame(point, event.$point, RELAXED_EPSILON) ||
      epsilonSame(point, event.$other.$point, RELAXED_EPSILON)
    ) {
      // Skip subdivision when the split point is too close to either
      // endpoint: near-degenerate segments lead to unreliable slope values,
      // causing the status BST comparator to become inconsistent.
      return event;
    }
    if (
      floatXyComparator(event.$point, point) >= 0 ||
      floatXyComparator(point, event.$other.$point) >= 0
    ) {
      // The split point must lie strictly between the endpoints in the
      // ordering of the events (compares coordinates with tolerance).
      return event;
    }
    return super._subdivide(event, point);
  }
}

module.exports = { GeneralIntersector, RELAXED_EPSILON };