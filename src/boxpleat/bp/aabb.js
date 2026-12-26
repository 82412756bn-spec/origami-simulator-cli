// @ts-nocheck
'use strict';

/**
 * Port of BP's AABB (axis-aligned bounding box over four heap-maintained
 * sides).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/context/aabb/aabb.ts (MIT)
 */

const { AABBSide } = require('./aabbSide');
const { perQuadrant } = require('./direction');

/** The order is inspired by CSS. */
const Side = {
  top: 0,
  right: 1,
  bottom: 2,
  left: 3,
};

const SIDES = [Side.top, Side.right, Side.bottom, Side.left];

const minKeyComparator = (a, b) => a.$key - b.$key;
const maxKeyComparator = (a, b) => b.$key - a.$key;

class AABB {
  constructor() {
    this._sides = [
      new AABBSide(maxKeyComparator), // top
      new AABBSide(maxKeyComparator), // right
      new AABBSide(minKeyComparator), // bottom
      new AABBSide(minKeyComparator), // left
    ];
    /** Four tips of the flap, in quadrant order. */
    this.$points;
  }

  $intersects(that, gap) {
    const a = this._sides;
    const b = that._sides;
    return (
      a[Side.left].$base - gap < b[Side.right].$base &&
      a[Side.right].$base + gap > b[Side.left].$base &&
      a[Side.top].$base + gap > b[Side.bottom].$base &&
      a[Side.bottom].$base - gap < b[Side.top].$base
    );
  }

  $update(top, right, bottom, left) {
    this._sides[Side.top].$value = top;
    this._sides[Side.right].$value = right;
    this._sides[Side.bottom].$value = bottom;
    this._sides[Side.left].$value = left;
    this.$points = toCorners([top, right, bottom, left]);
  }

  $setMargin(m) {
    this._sides[Side.top].$margin = m;
    this._sides[Side.right].$margin = m;
    this._sides[Side.bottom].$margin = -m;
    this._sides[Side.left].$margin = -m;
  }

  /** For testing purpose. */
  $toArray() {
    return this._sides.map((s) => s.$key);
  }

  /** Returns the values (without margin) of the four sides. */
  $toValues() {
    return this._sides.map((s) => s.$value);
  }

  $toRoundedRect(extraUnits) {
    const radius = this._sides[Side.top].$margin + extraUnits;
    const [t, r, b, l] = this._sides.map((s) => s.$value);
    return {
      x: l,
      y: b,
      width: r - l,
      height: t - b,
      radius,
    };
  }

  /**
   * Return the hinge path. The points are in quadrant ordering.
   */
  $toPath() {
    return toCorners(this._sides.map((s) => s.$value + s.$margin));
  }

  $addChild(child) {
    let updated = false;
    for (const side of SIDES) {
      if (this._sides[side].$addChild(child._sides[side])) {
        updated = true;
      }
    }
    return updated;
  }

  $removeChild(child) {
    let updated = false;
    for (const side of SIDES) {
      if (this._sides[side].$removeChild(child._sides[side])) {
        updated = true;
      }
    }
    return updated;
  }

  $updateChild(child) {
    let updated = false;
    for (const side of SIDES) {
      if (this._sides[side].$updateChild(child._sides[side])) {
        updated = true;
      }
    }
    return updated;
  }
}

/** Four corners in the order of quadrants. */
function toCorners([t, r, b, l]) {
  return perQuadrant([
    { x: r, y: t },
    { x: l, y: t },
    { x: l, y: b },
    { x: r, y: b },
  ]);
}

module.exports = { AABB, Side, SIDES, toCorners };