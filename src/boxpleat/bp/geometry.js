// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's 2D geometry primitives: Couple / Point / Vector.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/math/geometry/{couple,point,vector}.ts (MIT)
 *
 * Coordinates are exact Fractions (see fraction.js). Line is not ported yet.
 */

const { Fraction } = require('./fraction');

class Couple {
  constructor(x, y) {
    this._x = x instanceof Fraction ? x : new Fraction(x);
    this._y = y instanceof Fraction ? y : new Fraction(y);
  }

  get x() { return this._x.value; }
  get y() { return this._y.value; }

  eq(c) {
    if (!c) return false;
    return this._x.eq(c._x) && this._y.eq(c._y);
  }

  toString() { return '(' + this._x.toString() + ', ' + this._y.toString() + ')'; }

  $add(v) {
    return new this.constructor(this._x.add(v._x), this._y.add(v._y));
  }

  $toIPoint() { return { x: this.x, y: this.y }; }
}

class Point extends Couple {
  constructor(a, b) {
    if (a instanceof Couple) super(a._x, a._y);
    else if (a && typeof a === 'object' && b === undefined) super(a.x, a.y);
    else super(a, b);
  }

  $dist(p) { return this.$sub(p).$length; }

  $sub(c) {
    if (c instanceof Vector) return new Point(this._x.sub(c._x), this._y.sub(c._y));
    return new Vector(this._x.sub(c._x), this._y.sub(c._y));
  }

  get $isIntegral() { return this._x.isIntegral && this._y.isIntegral; }

  $transform(fx, fy) { return new Point(this._x.fac(fx), this._y.fac(fy)); }
}
Point.ZERO = new Point(0, 0);

class Vector extends Couple {
  constructor(a, b) {
    if (a instanceof Couple) super(a._x, a._y);
    else if (a && typeof a === 'object' && b === undefined) super(a.x, a.y);
    else if (a === undefined && b === undefined) super(0, 0);
    else super(a, b);
  }

  get $length() { return Math.sqrt(this.$dot(this)); }

  get $slope() { return this._y.div(this._x); }

  $rotate90() { return new Vector(this._y.neg, this._x); }

  $normalize() { return this.$scale(new Fraction(this.$length).inv); }

  $scale(r) { return new Vector(this._x.mul(r), this._y.mul(r)); }

  $dot(v) { return this.$exactDot(v).value; }
  $exactDot(v) { return this._x.mul(v._x).a(this._y.mul(v._y)); }

  $cross(v) { return this._x.mul(v._y).s(this._y.mul(v._x)); }

  get $neg() { return new Vector(this._x.neg, this._y.neg); }

  get $angle() { return Math.atan2(this.y, this.x); }

  $reduce() { return new Vector(...this._x.$reduceWith(this._y)); }
  $reduceToInt() { return new Vector(...this._x.$reduceToIntWith(this._y)); }

  $doubleAngle() {
    const { _x, _y } = this.$reduce();
    return new Vector(_x.mul(_x).s(_y.mul(_y)), Fraction.TWO.mul(_x).m(_y));
  }

  $compareAngle(v) {
    return this._half - v._half || -Math.sign(this.$cross(v).numerator);
  }

  get _half() {
    const x = this._x.numerator;
    const y = this._y.numerator;
    return y > 0 || (y === 0 && x > 0) ? 0 : 1;
  }

  $parallel(v) { return this._x.mul(v._y).eq(this._y.mul(v._x)); }
}
Vector.ZERO = new Vector(0, 0);

/** 2x2 matrix over Fractions (BP geometry/matrix.ts) */
class Matrix {
  constructor(a, b, c, d, det) {
    this.a = a; this.b = b; this.c = c; this.d = d;
    this._det = det || this.a.mul(this.d).s(this.b.mul(this.c));
  }

  get $inverse() {
    if (this._det.eq(Fraction.ZERO)) return null;
    return new Matrix(
      this.d.div(this._det), this.b.neg.div(this._det),
      this.c.neg.div(this._det), this.a.div(this._det),
      this._det.inv
    );
  }

  $multiply(that) {
    return new that.constructor(
      this.a.mul(that._x).a(this.b.mul(that._y)),
      this.c.mul(that._x).a(this.d.mul(that._y))
    );
  }

  static $getTransformMatrix(from, to) {
    const M = new Matrix(from._x, from._y.neg, from._y, from._x);
    const r = M.$inverse.$multiply(to);
    return new Matrix(r._x, r._y.neg, r._y, r._x);
  }
}

/** BP Line: two Points (segment by default) */
class Line {
  constructor(p, c) {
    if (c instanceof Vector) c = p.$add(c);
    this.p1 = p;
    this.p2 = c;
  }

  get $isDegenerated() { return this.p1.eq(this.p2); }

  get $vector() { return this.p2.$sub(this.p1); }

  get $slope() {
    const dx = this.p1._x.sub(this.p2._x);
    if (dx.numerator === 0) return Number.POSITIVE_INFINITY;
    return this.p1._y.sub(this.p2._y).div(dx).value;
  }

  eq(l) {
    return (this.p1.eq(l.p1) && this.p2.eq(l.p2)) ||
      (this.p1.eq(l.p2) && this.p2.eq(l.p1));
  }

  $reverse() { return new Line(this.p2, this.p1); }

  /** BP Line.$fromIPoint: build a Line from two plain IPoints. */
  static $fromIPoint(p1, p2) {
    return new Line(new Point(p1), new Point(p2));
  }

  /**
   * BP Line.$pointIsOnRight: whether the point is on the right side of the
   * directed line (from p1 to p2).
   */
  $pointIsOnRight(point, allowEq = false) {
    const v = point.$sub(this.p1).$rotate90();
    const dot = v.$dot(this.$vector);
    return dot > 0 || (allowEq && dot === 0);
  }

  $contains(p, includeEndpoints = false) {
    if (includeEndpoints && (p.eq(this.p1) || p.eq(this.p2))) return true;
    const v1 = p.$sub(this.p1);
    const v2 = p.$sub(this.p2);
    return v1._x.mul(v2._y).eq(v2._x.mul(v1._y)) && v1.$dot(v2) < 0;
  }

  $lineContains(p) { return this.$vector.$parallel(p.$sub(this.p1)); }

  $intersectLine(l, asSegment = true) {
    const r = getIntersection(this, l.p1, l.$vector, asSegment, asSegment);
    return r ? r.point : null;
  }

  $intersection(p, v, headless, tailless) {
    const r = getIntersection(this, p, v, headless, tailless);
    return r ? r.point : null;
  }

  $perpendicular(v) { return this.$vector.$dot(v) === 0; }

  /** BP Line.$toILine */
  $toILine() { return [this.p1.$toIPoint(), this.p2.$toIPoint()]; }

  $xIntersection(x) {
    const v = this.p2.$sub(this.p1);
    const f = x instanceof Fraction ? x : new Fraction(x);
    return new Point(f, this.p1._y.sub(v.$slope.m(this.p1._x.sub(f))));
  }

  $yIntersection(y) {
    const v = this.p2.$sub(this.p1);
    const f = y instanceof Fraction ? y : new Fraction(y);
    return new Point(this.p1._x.sub(this.p1._y.sub(f).d(v.$slope)), f);
  }

  $gridPoints() {
    const result = [];
    const { p1, p2 } = this;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const int = (x, f) => (f > 0 ? Math.ceil(x) : Math.floor(x));
    if (Math.abs(dx) < Math.abs(dy)) {
      const f = Math.sign(dx);
      for (let x = int(p1.x, f); x * f <= p2.x * f; x += f) {
        const p = this.$xIntersection(x);
        if (p.$isIntegral) result.push(p);
      }
    } else {
      const f = Math.sign(dy);
      for (let y = int(p1.y, f); y * f <= p2.y * f; y += f) {
        const p = this.$yIntersection(y);
        if (p.$isIntegral) result.push(p);
      }
    }
    return result;
  }

  /** BP Line.$reflect(v) */
  $reflect(v) {
    const m = new Matrix(v._x.neg, v._y.c(), v._y.neg, v._x.neg);
    const mi = m.$inverse;
    const lineVector = this.p2.$sub(this.p1);
    const rotated = mi.$multiply(lineVector);
    const doubled = rotated.$doubleAngle();
    return m.$multiply(doubled).$reduce();
  }

  /** BP Line.$xOrient */
  $xOrient() {
    if (this.p1._x.gt(this.p2._x)) return [this.p2, this.p1];
    return [this.p1, this.p2];
  }

  /** Remove duplicates from an array of lines (BP Line.$distinct) */
  static $distinct(lines) {
    const signatures = new Set();
    return lines.filter((l) => {
      const signature = l.toString();
      if (signatures.has(signature)) return false;
      signatures.add(signature);
      return true;
    });
  }

  /** Remove all overlapping parts with line set l2 from line set l1 (BP Line.$subtract) */
  static $subtract(l1, l2) {
    const result = [];
    const slopeMap = new Map();
    for (const l of l2) {
      const slope = l.$slope;
      if (!slopeMap.has(slope)) slopeMap.set(slope, []);
      slopeMap.get(slope).push(l);
    }
    for (const l of l1) {
      const slope = l.$slope;
      if (!slopeMap.has(slope)) result.push(l);
      else result.push(...l._cancel(slopeMap.get(slope)));
    }
    return result;
  }

  _cancel(set) {
    let result = [this];
    for (const l2 of set) {
      const next = [];
      for (const l1 of result) next.push(...l1._cancelCore(l2));
      result = next;
    }
    return result;
  }

  *_cancelCore(l) {
    const a = this.$contains(l.p1, true);
    const b = this.$contains(l.p2, true);
    const c = l.$contains(this.p1, true);
    const d = l.$contains(this.p2, true);

    if (c && d) return;

    if (!a && !b) {
      yield this;
    } else if (a && b) {
      const l11 = new Line(this.p1, l.p1);
      const l12 = new Line(this.p1, l.p2);
      const l21 = new Line(this.p2, l.p1);
      const l22 = new Line(this.p2, l.p2);
      if (l11.$isDegenerated) yield l22;
      else if (l12.$isDegenerated) yield l21;
      else if (l21.$isDegenerated) yield l12;
      else if (l22.$isDegenerated) yield l11;
      else if (l11.$contains(l.p2)) { yield l12; yield l21; }
      else { yield l11; yield l22; }
    } else {
      const p1 = a ? l.p1 : l.p2;
      const p2 = d ? this.p1 : this.p2;
      if (!p1.eq(p2)) yield new Line(p1, p2);
    }
  }

  $transform(fx, fy) { return new Line(this.p1.$transform(fx, fy), this.p2.$transform(fx, fy)); }

  $add(v) { return new Line(this.p1.$add(v), this.p2.$add(v)); }

  toString() {
    const arr = [this.p1, this.p2].sort();
    return arr.toString();
  }
}

/** BP getIntersection (line.ts): intersect line with point+direction */
function getIntersection(line, p, v, headless = false, tailless = false, targetAsRay = false) {
  const v1 = line.p2.$sub(line.p1);
  const m = new Matrix(v1._x, v._x, v1._y, v._y);
  const inv = m.$inverse;
  if (inv === null) return null;

  const r = inv.$multiply(new Point(p.$sub(line.p1)));
  const a = r._x;
  const b = r._y.neg;
  if (a.lt(Fraction.ZERO) || (!targetAsRay && a.gt(Fraction.ONE))) return null;
  if (headless && b.lt(Fraction.ZERO)) return null;
  if (tailless && b.gt(Fraction.ONE)) return null;

  return { line, point: p.$add(v.$scale(b)), dist: b };
}

/** BP rationalPath.triangleTransform */
function triangleTransform(triangle, to) {
  const [p1, p2, p3] = triangle;
  const [v1, v2, v3] = [to, p2, p3].map((p) => p.$sub(p1));
  const m = Matrix.$getTransformMatrix(v2, v1);
  return p1.$add(m.$multiply(v3));
}

module.exports = { Couple, Point, Vector, Matrix, Line, getIntersection, triangleTransform };
