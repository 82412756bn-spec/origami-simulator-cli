// @ts-nocheck
'use strict';

/**
 * Port of BP's Rectangle (immutable axis-aligned rectangle).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/math/geometry/rectangle.ts (MIT)
 */

function same(p1, p2) {
  return p1.x === p2.x && p1.y === p2.y;
}

class Rectangle {
  /**
   * @param {{x: number, y: number}} p1 lower left corner (order normalized)
   * @param {{x: number, y: number}} p2 upper right corner
   */
  constructor(p1, p2) {
    if (p1.x > p2.x) [p1, p2] = [p2, p1];
    if (p1.y > p2.y) {
      [p1, p2] = [{ x: p1.x, y: p2.y }, { x: p2.x, y: p1.y }];
    }
    this.p1 = p1;
    this.p2 = p2;
  }

  $contains(that) {
    return (
      this.p1.x <= that.p1.x &&
      this.p1.y <= that.p1.y &&
      this.p2.x >= that.p2.x &&
      this.p2.y >= that.p2.y
    );
  }

  eq(that) {
    return same(this.p1, that.p1) && same(this.p2, that.p2);
  }
}

module.exports = { Rectangle, same };