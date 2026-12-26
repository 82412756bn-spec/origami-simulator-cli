// @ts-nocheck
'use strict';

/**
 * Port of BP's ValidJunction.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/junction/validJunction.ts (MIT)
 */

const { Rectangle } = require('./rectangle');
const { opposite, makeQuadrantCode, getQuadrant } = require('./direction');
const { CornerType } = require('./configuration');

class ValidJunction {
  /**
   * @param {object} a first flap (ITreeNode duck type)
   * @param {object} b second flap
   * @param {object} data { lca, s, o, f, dir, tip }
   */
  constructor(a, b, data) {
    this.$a = a;
    this.$b = b;
    this.$valid = true;

    this.$lca = data.lca;
    this.$s = data.s;
    this.$o = data.o;
    this.$f = data.f;
    this.$tip = data.tip;

    this.$q1 = makeQuadrantCode(a.id, data.dir);
    this.$q2 = makeQuadrantCode(b.id, opposite(data.dir));

    /** All ValidJunctions that covers self geometrically. */
    this._geometricallyCoveredBy = [];
    this._isCovered;
    this._invasion;
  }

  toJSON() {
    const q1 = getQuadrant(this.$q1);
    const q2 = getQuadrant(this.$q2);
    return {
      c: [
        { type: CornerType.flap, e: this.$a.id, q: q1 },
        { type: CornerType.side },
        { type: CornerType.flap, e: this.$b.id, q: q2 },
        { type: CornerType.side },
      ],
      f: this.$f,
      ox: this.$o.x,
      oy: this.$o.y,
      sx: this.$s.x,
    };
  }

  get $orientedIds() {
    const [a, b] = [this.$a.id, this.$b.id];
    return this.$f.x > 0 ? [a, b] : [b, a];
  }

  /**
   * Whether self is "practically" covered by another ValidJunction.
   * (See BP ValidJunction.$isCovered for the semantics.)
   */
  get $isCovered() {
    if (this._isCovered === undefined) {
      const that = this._geometricallyCoveredBy.find((j) => !j.$isCovered);
      this._isCovered = Boolean(that);
    }
    return this._isCovered;
  }

  /**
   * Whether this junction is an "invasion" of a relatively small flap into
   * the territory of a large flap.
   */
  get $invasion() {
    if (this._invasion === undefined) {
      this._invasion = this._computeInvasion();
    }
    return this._invasion || undefined;
  }

  _computeInvasion() {
    const [a, b] = [this.$a, this.$b];
    const rA = a.$dist - this.$lca.$dist;
    const rB = b.$dist - this.$lca.$dist;
    if (this._isSmall(a, rA)) return this._makeInvasion(b, -1);
    if (this._isSmall(b, rB)) return this._makeInvasion(a, 1);
    return null;
  }

  /**
   * Whether the flap is smaller than the overlapping region in width or
   * height after expanding by `r`.
   */
  _isSmall(flap, r) {
    const [t, right, bottom, l] = flap.$AABB.$toValues();
    return (
      right - l + 2 * r < this.$o.x || t - bottom + 2 * r < this.$o.y
    );
  }

  /** @param {number} sign 1 if the flap is $a, -1 otherwise. */
  _makeInvasion(flap, sign) {
    const q = getQuadrant(sign === 1 ? this.$q1 : this.$q2);
    const invader = sign === 1 ? this.$b : this.$a;
    return { flap, invader, q, o: this.$o };
  }

  /** Get all ValidJunctions covering the current one. */
  $getCovering() {
    return this._geometricallyCoveredBy.filter((j) => !j.$isCovered);
  }

  $involves(id) {
    return this.$a.id === id || this.$b.id === id;
  }

  /** Signal a geometrical covering. */
  $setGeometricallyCoveredBy(that) {
    this._geometricallyCoveredBy.push(that);
  }

  /** Clear covering data. */
  $resetCovering() {
    this._geometricallyCoveredBy.length = 0;
    this._isCovered = undefined;
  }

  /**
   * Mainly used when the comparison rectangles are of the same size: the
   * junction corresponding to the closer flap should cover the other one.
   * v0.7: if the rectangles are not the same size, the result can mutually
   * be true.
   */
  $isCloserThan(that) {
    return this.$s.x < that.$s.x || this.$s.y < that.$s.y;
  }

  /**
   * Based on the given canonical distance to get the comparison rectangle.
   */
  $getBaseRectangle(distanceToA) {
    const x = this.$tip.x + distanceToA * this.$f.x;
    const y = this.$tip.y + distanceToA * this.$f.y;
    return new Rectangle(
      { x, y },
      { x: x - this.$o.x * this.$f.x, y: y - this.$o.y * this.$f.y }
    );
  }

  /** Create a JJunction matching the given transformation. */
  $toOrientedJSON(f) {
    const result = this.toJSON();
    if (result.f.x !== f.x) {
      result.f = f;
      [result.c[0], result.c[2]] = [result.c[2], result.c[0]];
    }
    return result;
  }
}

function getStructureSignature(junctions) {
  // Orientation doesn't matter here.
  return JSON.stringify(junctions.map((junction) => junction.toJSON()));
}

module.exports = { ValidJunction, getStructureSignature };