// @ts-nocheck
'use strict';

const { EPSILON } = require('../float');

/**
 * LineSegment for general (non-axis-aligned) segments.
 * Port of BP `core/math/sweepLine/classes/segment/lineSegment.ts`.
 *
 * `$coefficients` / `$origin` / `$direction` are invariant under
 * subdivision, so collinear sub-segments share the exact same line
 * representation even when only some of them have been subdivided.
 */
class LineSegment {
  /**
   * @param {object=} line if given, this segment lies on its line (result of
   *   subdivision) and inherits the line instead of recomputing it from the
   *   endpoints (which could carry floating errors).
   */
  constructor(start, end, polygon = 0, type = 0, line) {
    this.$start = start;
    this.$end = end;
    this.$type = type;
    this.$polygon = polygon;

    if (line) {
      this.$coefficients = line.$coefficients;
      this.$origin = line.$origin;
      this.$direction = line.$direction;
    } else {
      // Line equation `ax + by + c = 0`
      this.$coefficients = [
        end.y - start.y,
        start.x - end.x,
        start.y * end.x - start.x * end.y,
      ];
      this.$origin = start;
      this.$direction = { x: end.x - start.x, y: end.y - start.y };
    }
  }

  /**
   * If the given point (already known to be on the line) is in the interior
   * of this line segment. `endPoints` also accepts points on the endpoints.
   */
  $containsPtOnLine(point, endPoints) {
    const { x, y } = point;
    const s = this.$start;
    const e = this.$end;
    // Use the axis along which the line extends more; the other coordinate
    // could be unreliable for nearly axis-parallel segments.
    const d = this.$direction;
    const [toStart, toEnd] =
      Math.abs(d.x) >= Math.abs(d.y) ? [x - s.x, x - e.x] : [y - s.y, y - e.y];
    if (endPoints) {
      return (
        !(toStart > EPSILON && toEnd > EPSILON) &&
        !(toStart < -EPSILON && toEnd < -EPSILON)
      );
    }
    return (
      (toStart > EPSILON && toEnd < -EPSILON) ||
      (toStart < -EPSILON && toEnd > EPSILON)
    );
  }

  $subdivide(point, oriented) {
    let newSegment;
    if (oriented) {
      newSegment = new LineSegment(point, this.$end, this.$polygon, this.$type, this);
      this.$end = point;
    } else {
      newSegment = new LineSegment(this.$start, point, this.$polygon, this.$type, this);
      this.$start = point;
    }
    return newSegment;
  }
}

module.exports = { LineSegment };