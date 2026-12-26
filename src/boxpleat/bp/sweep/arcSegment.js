// @ts-nocheck
'use strict';

const { xyComparator } = require('./sweepLine');
const { SegmentType } = require('./segment');

/** leg of a right triangle: sqrt(c^2 - b^2) (BP shared/types/geometry). */
function leg(c, b) {
  return Math.sqrt(c * c - b * b);
}

/**
 * ArcSegment represents an arc segment (i.e. part of a circle).
 * Port of BP `classes/segment/arcSegment.ts`.
 */
class ArcSegment {
  /**
   * @param {{x:number,y:number}} c center
   * @param {number} r radius
   * @param {{x:number,y:number}} s start point
   * @param {{x:number,y:number}} e end point
   * @param {number} polygon index of the containing polygon
   */
  constructor(c, r, s, e, polygon) {
    this.$type = SegmentType.Arc;
    this.$polygon = polygon;
    this.$center = c;
    this.$radius = r;
    this._start = s;
    this._end = e;
    this._out = null;
    this._delta = null;
    /** The control point of the arc (intersection of two tangents). */
    this.$anchor = null;
    this._update();
  }

  get $start() { return this._start; }
  set $start(p) { this._start = p; this._update(); }

  get $end() { return this._end; }
  set $end(p) { this._end = p; this._update(); }

  $subdivide(point, oriented) {
    let newSegment;
    if (oriented) {
      newSegment = new ArcSegment(this.$center, this.$radius, point, this.$end, this.$polygon);
      this.$end = point;
    } else {
      newSegment = new ArcSegment(this.$center, this.$radius, this.$start, point, this.$polygon);
      this.$start = point;
    }
    this._update();
    return newSegment;
  }

  /** Find the intersection(s) of two circles (assuming full circles). */
  *$intersection(that) {
    // https://math.stackexchange.com/a/1033561
    const { x: x1, y: y1 } = this.$center;
    const r1 = this.$radius;
    const { x: x2, y: y2 } = that.$center;
    const r2 = that.$radius;
    const dx = x1 - x2;
    const dy = y1 - y2;
    if (!dx && !dy) return;
    const r = r1 + r2;
    const ds = dx * dx + dy * dy;
    if (ds > r * r) return; // Too far

    const d = Math.sqrt(ds);
    const l = (r1 * r1 - r2 * r2 + ds) / d / 2;
    if (l > r1) return; // Too close

    const h = leg(r1, l);

    if (h === 0) {
      yield { x: x1 - (dx * l) / d, y: y1 - (dy * l) / d };
    } else {
      const result = [
        {
          x: x1 - (dx * l + dy * h) / d,
          y: y1 - (dy * l - dx * h) / d,
        },
        {
          x: x1 - (dx * l - dy * h) / d,
          y: y1 - (dy * l + dx * h) / d,
        },
      ];
      result.sort(xyComparator);
      yield result[0];
      yield result[1];
    }
  }

  /**
   * Using vectors to quickly check if a given point is within the range of
   * the arc, without involving atan calculations. Returns a negative value
   * if the point is in the interior, zero if it's on the endpoints, and a
   * positive value if it's outside the arc.
   */
  $inArcRange(p) {
    // Needs to be on the same side as the arc
    // (In theory the difference will be huge, so epsilon is not needed)
    const side =
      (p.x - this.$center.x) * this._out.x +
      (p.y - this.$center.y) * this._out.y;
    if (side <= 0) return 1;

    // Needs to be between the start point and the end point
    const { x, y } = this._delta;
    const dot = (p.x - this._start.x) * x + (p.y - this._start.y) * y;
    const weight = dot / (x * x + y * y);
    return weight * (weight - 1);
  }

  /** Update the vector for comparison etc. */
  _update() {
    const e = this._end;
    const s = this._start;
    const c = this.$center;
    this._delta = { x: e.x - s.x, y: e.y - s.y };
    let r = (e.y - s.y) / (s.x + e.x - 2 * c.x);
    r = 1 + r * r;
    this._out = {
      x: ((e.x + s.x) / 2 - c.x) * r,
      y: ((e.y + s.y) / 2 - c.y) * r,
    };
    this.$anchor = { x: c.x + this._out.x, y: c.y + this._out.y };
  }
}

module.exports = { ArcSegment, leg };