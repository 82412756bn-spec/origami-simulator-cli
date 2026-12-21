'use strict';

/**
 * Port of BP Studio's junction creation (ValidJunction / InvalidJunction).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/junction/{junction,validJunction,invalidJunction}.ts (MIT)
 *
 * Given two leaf flap nodes a, b (with flap rectangles as AABB) and their LCA,
 * decide whether the two flaps overlap in a valid "junction":
 *   d  = structural distance between the two flaps
 *   sx = max(l1 - r2, l2 - r1)   (x overlap / span)
 *   sy = max(b1 - t2, b2 - t1)   (y overlap / span)
 *   valid iff sx > 0, sy > 0 and sx^2 + sy^2 >= d^2
 * Then s = {x:sx, y:sy}, o = {x:d-sx, y:d-sy} (overlap dimension).
 */

const { dist } = require('./tree');

class InvalidJunction {
  constructor(a, b, d) {
    this.$a = a;
    this.$b = b;
    this.$valid = false;
    this._dist = d;
  }
}

class ValidJunction {
  constructor(a, b, data) {
    this.$a = a;
    this.$b = b;
    this.$valid = true;
    this.$lca = data.lca;
    this.$s = data.s;
    this.$o = data.o;
    this.$f = data.f;
    this.$dir = data.dir;
    this.$tip = data.tip;
    // quadrant code: [nodeId, quadrantDirection]
    this.$q1 = { id: a.id, q: data.dir };
    this.$q2 = { id: b.id, q: oppDir(data.dir) };
    // Covering data (BP ValidJunction: geometric covering chain)
    this._geometricallyCoveredBy = [];
    this._isCovered = undefined;
  }

  /**
   * BP ValidJunction.$isCovered: practical covering is one step further than
   * geometric covering. If A covers B, B covers C, and C is not covered by
   * any other junctions than B, then since B will be invalidated by A, the
   * covering of B over C doesn't count, so practically C is not covered.
   */
  get $isCovered() {
    if (this._isCovered === undefined) {
      const that = this._geometricallyCoveredBy.find((j) => !j.$isCovered);
      this._isCovered = Boolean(that);
    }
    return this._isCovered;
  }

  /** BP ValidJunction.$getCovering: all ValidJunctions covering this one. */
  $getCovering() {
    return this._geometricallyCoveredBy.filter((j) => !j.$isCovered);
  }

  /** BP ValidJunction.$involves */
  $involves(id) {
    return this.$a.id === id || this.$b.id === id;
  }

  /** BP ValidJunction.$setGeometricallyCoveredBy */
  $setGeometricallyCoveredBy(that) {
    this._geometricallyCoveredBy.push(that);
  }

  /** BP ValidJunction.$resetCovering */
  $resetCovering() {
    this._geometricallyCoveredBy.length = 0;
    this._isCovered = undefined;
  }

  /** BP ValidJunction.$invasion (a small flap inside a large flap's territory) */
  get $invasion() {
    if (this._invasion === undefined) this._invasion = this._computeInvasion();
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

  _isSmall(flap, r) {
    const [t, right, bottom, l] = flap.$AABB.$toValues();
    return right - l + 2 * r < this.$o.x || t - bottom + 2 * r < this.$o.y;
  }

  _makeInvasion(flap, sign) {
    const q = sign === 1 ? this.$q1.q : this.$q2.q;
    const invader = sign === 1 ? this.$b : this.$a;
    return { flap, invader, q, o: this.$o };
  }

  toJSON() {
    return {
      a: this.$a.id,
      b: this.$b.id,
      q1: this.$q1.q,
      q2: this.$q2.q,
      s: this.$s,
      o: this.$o,
      f: this.$f,
      dir: this.$dir,
      tip: this.$tip,
    };
  }
}

/** opposite quadrant direction: 0<->2, 1<->3 */
function oppDir(q) {
  return (q + 2) % 4;
}

function createJunction(a, b, lca) {
  if (a.id > b.id) [a, b] = [b, a];
  const d = dist(a, b, lca);

  const [t1, r1, b1, l1] = a.$AABB.$toValues();
  const [t2, r2, b2, l2] = b.$AABB.$toValues();

  const x = l2 - r1;
  const y = b2 - t1;
  const sx = Math.max(l1 - r2, x);
  const sy = Math.max(b1 - t2, y);
  if (sx <= 0 || sy <= 0 || sx * sx + sy * sy < d * d) {
    return new InvalidJunction(a, b, d);
  }

  const s = { x: sx, y: sy };
  const o = { x: d - sx, y: d - sy };
  const f = { x: Math.sign(x), y: Math.sign(y) };
  const dir = (f.x === f.y ? 0 : 1) + (y > 0 ? 0 : 2);
  const tip = a.$AABB.$points[dir];

  return new ValidJunction(a, b, { lca, s, o, f, dir, tip });
}

module.exports = { ValidJunction, InvalidJunction, createJunction, oppDir };
