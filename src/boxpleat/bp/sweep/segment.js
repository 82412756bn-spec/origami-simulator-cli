// @ts-nocheck
'use strict';

/** Port of BP `classes/segment/segment.ts` SegmentType enum. */
const SegmentType = { AALine: 1, Arc: 2 };

class AALineSegment {
  constructor(start, end, polygon) {
    this.$type = 1;
    this.$start = start;
    this.$end = end;
    this.$polygon = polygon;
    this.$isHorizontal = start.y === end.y;
  }
  $subdivide(point, oriented) {
    let newSegment;
    if (oriented) {
      newSegment = new AALineSegment(point, this.$end, this.$polygon);
      this.$end = point;
    } else {
      newSegment = new AALineSegment(this.$start, point, this.$polygon);
      this.$start = point;
    }
    return newSegment;
  }
}

module.exports = { AALineSegment, SegmentType };
