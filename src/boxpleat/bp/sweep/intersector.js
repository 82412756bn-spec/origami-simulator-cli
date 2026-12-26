// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's sweep-line intersector (Intersector / AAIntersector).
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 * Copyright (c) 2020-PRESENT Mu-Tsun Tsai — see ./LICENSE in this directory.
 */

class Intersector {
  constructor() {
    this._currentStart = null;
    this._eventInserted = false;
    this._provider = null;
    this._queue = null;
  }

  $setup(provider, queue) {
    this._provider = provider;
    this._queue = queue;
  }

  $process(prev, ev, next) {
    this._currentStart = ev;
    this._eventInserted = false;
    this.$possibleIntersection(prev, ev);
    this.$possibleIntersection(ev, next);
    return this._eventInserted;
  }

  _subdivide(event, point) {
    const provider = this._provider;
    const segment = event.$segment;
    const newSegment = segment.$subdivide(point, event.$point === segment.$start);

    const end = event.$other;
    const newStart = provider.$createStart(point, newSegment, event.$wrapDelta);
    newStart.$other = end;
    end.$other = newStart;
    this._queue.$insert(newStart);

    const newEnd = provider.$createEnd(point, segment);
    newEnd.$other = event;
    event.$other = newEnd;
    this._queue.$insert(newEnd);

    if (event !== this._currentStart && !this._eventInserted) {
      this._eventInserted =
        this._eventInserted ||
        provider.$eventComparator(this._currentStart, newStart) > 0 ||
        provider.$eventComparator(this._currentStart, newEnd) > 0;
    }
    return newStart;
  }

  _processAALineSegments(ev1, ev2) {
    const seg1 = ev1.$segment;
    const seg2 = ev2.$segment;
    if (seg1.$isHorizontal !== seg2.$isHorizontal) {
      const h = seg1.$isHorizontal ? ev1 : ev2;
      const v = seg1.$isHorizontal ? ev2 : ev1;
      const x = v.$point.x, y = h.$point.y;
      const hx1 = h.$point.x, hx2 = h.$other.$point.x;
      const vy1 = v.$point.y, vy2 = v.$other.$point.y;
      if (hx1 < x && x < hx2 && vy1 <= y && y <= vy2) {
        this._subdivide(h, { x, y });
      }
      if (vy1 < y && y < vy2 && hx1 <= x && x <= hx2) {
        this._subdivide(v, { x, y });
      }
    } else {
      this._processOverlap(ev1, ev2, seg1.$isHorizontal);
    }
  }

  _processOverlap(ev1, ev2, isHorizontal) {
    const { x: x1, y: y1 } = ev1.$point;
    const p2 = ev1.$other.$point, { x: x2, y: y2 } = p2;
    const p3 = ev2.$point, { x: x3, y: y3 } = p3;
    const p4 = ev2.$other.$point, { x: x4, y: y4 } = p4;

    if (isHorizontal && y1 === y3) {
      if (x1 < x3 && x3 < x2) ev1 = this._subdivide(ev1, p3);
      if (x1 < x4 && x4 < x2) this._subdivide(ev1, p4);
      else if (x3 < x2 && x2 < x4) this._subdivide(ev2, p2);
    } else if (!isHorizontal && x1 === x3) {
      if (y1 < y3 && y3 < y2) ev1 = this._subdivide(ev1, p3);
      if (y1 < y4 && y4 < y2) this._subdivide(ev1, p4);
      else if (y3 < y2 && y2 < y4) this._subdivide(ev2, p2);
    }
  }
}

class AAIntersector extends Intersector {
  constructor(checkSelfIntersection) {
    super();
    this._checkSelfIntersection = checkSelfIntersection;
  }
  $possibleIntersection(ev1, ev2) {
    if (!ev1 || !ev2) return;
    if (!this._checkSelfIntersection && ev1.$segment.$polygon === ev2.$segment.$polygon) return;
    this._processAALineSegments(ev1, ev2);
  }
}

module.exports = { Intersector, AAIntersector };
