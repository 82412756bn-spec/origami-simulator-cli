// @ts-nocheck
'use strict';

/**
 * Port of BP's InvalidJunction.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/junction/invalidJunction.ts (MIT)
 */

const { RRIntersection } = require('./sweep/rrIntersection');

const intersection = new RRIntersection();

/**
 * InvalidJunction represents an invalid overlapping of flaps.
 */
class InvalidJunction {
  /**
   * @param {object} a first flap (ITreeNode duck type)
   * @param {object} b second flap
   * @param {number} d structural distance between the flaps
   */
  constructor(a, b, d) {
    this.$a = a;
    this.$b = b;
    this.$valid = false;
    /** If the same InvalidJunction has already been drawn. */
    this.$processed = false;
    this._dist = d - a.$length - b.$length;
  }

  /**
   * Calculates and returns the ArcPolygon region of the invalid overlap.
   * (Deliberately not done in the constructor, so performance can be
   * observed in invalidJunctionTask.)
   */
  $getPolygon() {
    const A = this.$a.$AABB;
    const B = this.$b.$AABB;
    const result = intersection.$get(
      A.$toRoundedRect(0),
      B.$toRoundedRect(this._dist)
    );
    if (this._dist > 0) {
      result.push(
        ...intersection.$get(
          A.$toRoundedRect(this._dist),
          B.$toRoundedRect(0)
        )
      );
    }

    this.$processed = true;
    return result;
  }
}

module.exports = { InvalidJunction };