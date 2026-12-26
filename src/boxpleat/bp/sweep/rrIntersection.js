// @ts-nocheck
'use strict';

const { PolyBool, simpleEndProcessor, xyComparator } = require('./sweepLine');
const { Intersector } = require('./intersector');
const { StartEvent, EndEvent } = require('./events');
const { SegmentType, AALineSegment } = require('./segment');
const { ArcSegment, leg } = require('./arcSegment');
const { ArcChainer } = require('./arcChainer');
const { EPSILON, epsilonSame, fixZero } = require('../float');

/**
 * RRIntersection (rounded-rectangle intersection) subsystem.
 * Port of BP `polyBool/rrIntersection/*` (rrIntersection.ts,
 * rrEventProvider.ts, rrIntersector.ts) into a single module, mirroring
 * BP's internal cross-imports (yIntercept is shared by the intersector and
 * the event provider).
 */

//=================================================================
// RRIntersector
//=================================================================

/**
 * RRIntersector manages the intersection of AA lines and arcs.
 */
class RRIntersector extends Intersector {
  /**
   * Find possible intersections between adjacent segments and subdivide
   * existing segments, adding new events if necessary.
   */
  $possibleIntersection(ev1, ev2) {
    if (!ev1 || !ev2) return;
    const seg1 = ev1.$segment;
    const seg2 = ev2.$segment;
    if (seg1.$polygon === seg2.$polygon) return;

    if (seg1.$type === seg2.$type) {
      if (seg1.$type === SegmentType.AALine) {
        this._processAALineSegments(ev1, ev2);
      } else {
        this._processArcSegments(ev1, ev2);
      }
    } else if (seg1.$type === SegmentType.AALine) {
      this._processArcVsAALine(ev2, ev1);
    } else {
      this._processArcVsAALine(ev1, ev2);
    }
  }

  /** Process the intersection between two arcs. */
  _processArcSegments(ev1, ev2) {
    let seg1 = ev1.$segment;
    let seg2 = ev2.$segment;
    const intersections = seg1.$intersection(seg2);
    for (let p of intersections) {
      // Already sorted
      p = ref(ref(p, seg1), seg2);
      const in1 = seg1.$inArcRange(p);
      const in2 = seg2.$inArcRange(p);
      // The condition for intersection is:
      // it is in the interior of self, and at least at the endpoint of the
      // other.
      if (in1 < -EPSILON && in2 < EPSILON) {
        ev1 = this._subdivide(ev1, p);
        seg1 = ev1.$segment;
      }
      if (in1 < EPSILON && in2 < -EPSILON) {
        ev2 = this._subdivide(ev2, p);
        seg2 = ev2.$segment;
      }
    }
  }

  /** Process the intersection of an arc and an AA line segment. */
  _processArcVsAALine(eArc, eLine) {
    const arc = eArc.$segment;
    const line = eLine.$segment;
    if (line.$isHorizontal) {
      const y = line.$start.y;
      const da = (y - arc.$start.y) * (y - arc.$end.y);
      if (da > EPSILON) return;
      const r = arc.$radius;
      const dy = y - arc.$center.y;
      const dx = leg(r, dy);
      const x = arc.$center.x + (arc.$start.y > arc.$end.y ? -dx : dx);
      const p = ref(ref({ x, y }, line), arc);
      const dl = (x - eLine.$point.x) * (x - eLine.$other.$point.x);
      if (da < -EPSILON && dl < EPSILON) this._subdivide(eArc, p);
      if (da < EPSILON && dl < -EPSILON) this._subdivide(eLine, p);
    } else {
      const x = line.$start.x;
      const da = (x - arc.$start.x) * (x - arc.$end.x);
      if (da > EPSILON) return;
      const y = yIntercept(arc, x);
      const p = ref(ref({ x, y }, line), arc);
      const dl = (y - eLine.$point.y) * (y - eLine.$other.$point.y);
      if (da < -EPSILON && dl < EPSILON) this._subdivide(eArc, p);
      if (da < EPSILON && dl < -EPSILON) this._subdivide(eLine, p);
    }
  }
}

/**
 * The y-intercept of an arc at the given x-coordinate.
 * This is also used in event comparison.
 */
function yIntercept(arc, x) {
  const r = arc.$radius;
  const dx = x - arc.$center.x;
  const dy = leg(r, dx);
  return arc.$center.y + (arc.$start.x > arc.$end.x ? dy : -dy);
}

/**
 * If the intersection is essentially an endpoint of the segment, returns the
 * original endpoint to avoid sorting error.
 */
function ref(p, seg) {
  if (epsilonSame(p, seg.$start)) return seg.$start;
  if (epsilonSame(p, seg.$end)) return seg.$end;
  return p;
}

//=================================================================
// RREventProvider
//=================================================================

const eventComparator = (a, b) =>
  xyComparator(a.$point, b.$point) ||
  // End events are prioritized for the events at the same location.
  a.$isStart - b.$isStart ||
  (a.$isStart && segmentComparator(a, b)) ||
  a.$key - b.$key;

const statusComparator = (a, b) =>
  statusYComparator(a, b) ||
  // If a newly started line segment happens to intersect an existing segment
  // in its interior, the last computed result will be 0, and in theory the
  // following results will not be of the desired order, but it doesn't matter
  // because the existing segment will be split, and the new segments produced
  // by the split will be compared again and inserted in the correct order.
  segmentComparator(a, b) ||
  a.$key - b.$key;

/** Compare two StartEvents with the same start point. */
const segmentComparator = (a, b) =>
  // The one with the smaller tangent slope goes first
  // (be aware of floating error)
  fixZero(getSlope(a) - getSlope(b)) ||
  // Compare the curvature if the tangent slope equals
  getCurvature(a) - getCurvature(b) ||
  // In case of overlapping, the exiting segment goes first
  // (opposite to the case of union)
  a.$wrapDelta - b.$wrapDelta;

/** Compare the y-coordinate of the StartEvent. */
const statusYComparator = (a, b) => {
  // In the case of arcs, it is not sufficient to simply compare the
  // y-coordinate of the start event; we need to select the correct start and
  // end coordinates to make the comparison.
  if (a.$point.x < b.$point.x && a.$segment.$type === SegmentType.Arc) {
    return yIntercept(a.$segment, b.$point.x) - b.$point.y;
  } else if (b.$point.x < a.$point.x && b.$segment.$type === SegmentType.Arc) {
    return a.$point.y - yIntercept(b.$segment, a.$point.x);
  }
  return a.$point.y - b.$point.y;
};

/** Calculate the tangent slope at the event's start point. */
function getSlope(e) {
  const seg = e.$segment;
  if (seg.$type === SegmentType.AALine) {
    return seg.$isHorizontal ? 0 : Number.POSITIVE_INFINITY;
  }
  const dx = seg.$anchor.x - e.$point.x;
  const dy = seg.$anchor.y - e.$point.y;
  if (dx > EPSILON) return dy / dx;
  return dy > 0 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
}

/** Calculate the signed curvature at the event's start point. */
function getCurvature(e) {
  const seg = e.$segment;
  if (seg.$type === SegmentType.AALine) return 0;
  const sgn = e.$point === seg.$start ? 1 : -1; // curve upwards or downwards
  return sgn / seg.$radius;
}

/**
 * RREventProvider generates and compares events between AA lines and arcs.
 * The comparison logic is far more complex than that between merely AA
 * lines, so it cannot be quickly compared through encoding and must be
 * fully written out.
 */
class RREventProvider {
  constructor() {
    this._nextId = 0;
    this.$eventComparator = eventComparator;
    this.$statusComparator = statusComparator;
  }

  $reset() { this._nextId = 0; }

  $createStart(startPoint, segment, delta) {
    return new StartEvent(startPoint, segment, delta, this._nextId++);
  }

  $createEnd(endPoint, segment) {
    return new EndEvent(endPoint, this._nextId++);
  }
}

//=================================================================
// RRIntersection
//=================================================================

/**
 * RRIntersection calculates the intersection of two rounded rectangles.
 * Port of BP `polyBool/rrIntersection/rrIntersection.ts`.
 *
 * Each rounded rect contributes 4 arcs (quarter circles at the corners) and
 * 4 axis-aligned line segments (skipped when the corresponding side length
 * is zero). The intersection region is collected via `_shouldPickInside`.
 */
class RRIntersection extends PolyBool {
  constructor() {
    super(new RREventProvider(), new RRIntersector());
    this._chainer = new ArcChainer();
    this._endProcessor = simpleEndProcessor;
    this._shouldPickInside = true;
  }

  _initialize(components) {
    for (let i = 0; i < components.length; i++) {
      const { x, y, width: w, height: h, radius: r } = components[i];

      // Add arcs.
      this._addSegment(new ArcSegment({ x, y }, r, { x: x - r, y }, { x, y: y - r }, i), 1);
      this._addSegment(new ArcSegment({ x: x + w, y }, r, { x: x + w, y: y - r }, { x: x + w + r, y }, i), 1);
      this._addSegment(new ArcSegment({ x: x + w, y: y + h }, r, { x: x + w + r, y: y + h }, { x: x + w, y: y + h + r }, i), -1);
      this._addSegment(new ArcSegment({ x, y: y + h }, r, { x, y: y + h + r }, { x: x - r, y: y + h }, i), -1);

      // Add line segments.
      if (w) {
        this._addSegment(new AALineSegment({ x, y: y - r }, { x: x + w, y: y - r }, i), 1);
        this._addSegment(new AALineSegment({ x: x + w, y: y + h + r }, { x, y: y + h + r }, i), -1);
      }
      if (h) {
        this._addSegment(new AALineSegment({ x: x + w + r, y }, { x: x + w + r, y: y + h }, i), 1);
        this._addSegment(new AALineSegment({ x: x - r, y: y + h }, { x: x - r, y }, i), -1);
      }
    }
  }
}

module.exports = { RRIntersection, RRIntersector, RREventProvider, yIntercept, getCurvature };