// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's exact rational number class (MIT licensed).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/math/fraction.ts (+ utils/gcd.ts)
 *
 * Same semantics as the original (method names kept: a/s/m/d/n/i for in-place
 * add/sub/mul/div/negate/invert, and add/sub/mul/div/neg for new instances).
 */

/** floor(sqrt(max_safe_integer / 2)) */
const MAX_SAFE = 67108863;
const ERROR = 1e-10;

function gcd(a, b) {
  if (a === 0 && b === 0) return 1;
  if (a < 0) a = -a;
  if (b < 0) b = -b;
  while (a && b) {
    a %= b;
    if (a) b %= a;
  }
  return a ? a : b;
}

/** Reduce a pair of integers; signs are kept. */
function reduceInt(a, b) {
  const g = gcd(a, b);
  return [a / g, b / g, g];
}

function toFractionRecursive(v, k2, k1, err) {
  const n = Math.floor(v);
  const r = v - n;
  const k0 = n * k1 + k2;
  const f = new Fraction(n);
  if (r / k0 / ((1 - r) * k0 + k1) < err) return f;
  return toFractionRecursive(1 / r, k1, k0, err).i().a(f);
}

function toFraction(v, err = ERROR) {
  return toFractionRecursive(v, 1, 0, err);
}

class Fraction {
  constructor(n = 0, d = 1) {
    if (n instanceof Fraction) {
      this._p = n._p;
      this._q = n._q * d;
    } else if (Number.isSafeInteger(n) && Number.isSafeInteger(d)) {
      this._p = n;
      this._q = d;
    } else if (Number.isSafeInteger(Math.floor(n / d))) {
      const result = toFraction(n / d, ERROR);
      this._p = result._p;
      this._q = result._q;
    } else {
      throw new Error('Invalid parameter for Fraction');
    }
    this._normalize();
  }

  get numerator() { return this._p; }
  get denominator() { return this._q; }
  get value() { return this._p / this._q; }

  toString() {
    this._smp();
    return this._p + (this._q > 1 ? '/' + this._q : '');
  }

  c() { return new Fraction(this._p, this._q); }

  _smp() {
    [this._p, this._q] = reduceInt(this._p, this._q);
  }

  n() { this._p = -this._p; return this; }
  i() {
    const sgn = Math.sign(this._p);
    const p = sgn * this._q;
    const q = sgn * this._p;
    this._p = p;
    this._q = q;
    return this;
  }

  a(f) {
    const [q1, q2, g] = reduceInt(this._q, f._q);
    this._p = this._p * q2 + f._p * q1;
    this._q = q1 * q2 * g;
    return this._normalize();
  }
  s(f) {
    const [q1, q2, g] = reduceInt(this._q, f._q);
    this._p = this._p * q2 - f._p * q1;
    this._q = q1 * q2 * g;
    return this._normalize();
  }
  m(f) {
    this._p *= f._p;
    this._q *= f._q;
    return this._normalize();
  }
  d(f) {
    const sgn = Math.sign(f._p);
    this._p *= sgn * f._q;
    this._q *= sgn * f._p;
    return this._normalize();
  }
  f(sign) { this._p *= sign; return this; }

  get isIntegral() { this._smp(); return this._q === 1; }

  _normalize() {
    if (this._q > MAX_SAFE || Math.abs(this._p) > MAX_SAFE) this._smp();
    return this;
  }

  get neg() { return this.c().n(); }
  get inv() { return this.c().i(); }
  add(v) { return this.c().a(v); }
  sub(v) { return this.c().s(v); }
  mul(v) { return this.c().m(v); }
  fac(f) { return this.c().f(f); }
  div(v) { return this.c().d(v); }

  eq(v) { return this._p * v._q === this._q * v._p; }
  lt(v) { return this._p * v._q < this._q * v._p; }
  gt(v) { return this._p * v._q > this._q * v._p; }
  le(v) { return this._p * v._q <= this._q * v._p; }
  ge(v) { return this._p * v._q >= this._q * v._p; }
  $compare(v) { return Math.sign(this._p * v._q - this._q * v._p); }

  $reduceWith(f) {
    this._smp(); f._smp();
    const [n1, n2] = reduceInt(this._p, f._p);
    const [d1, d2] = reduceInt(this._q, f._q);
    return [new Fraction(n1, d1), new Fraction(n2, d2)];
  }

  $reduceToIntWith(f) {
    this._smp(); f._smp();
    const [n1, n2] = reduceInt(this._p * f._q, this._q * f._p);
    return [new Fraction(n1), new Fraction(n2)];
  }

  toJSON() { return this.toString(); }
}

Fraction.ZERO = new Fraction(0);
Fraction.ONE = new Fraction(1);
Fraction.TWO = new Fraction(2);

module.exports = { Fraction, gcd, reduceInt, toFraction };
