// @ts-nocheck
'use strict';

/** Port of BP core/math/geometry/float.ts */

const EPSILON = 1e-10;

function isAlmostZero(x, eps = EPSILON) {
  return Math.abs(x) < eps;
}

function epsilonSame(p1, p2, eps = EPSILON) {
  return isAlmostZero(p1.x - p2.x, eps) && isAlmostZero(p1.y - p2.y, eps);
}

function fixZero(x) {
  if (isAlmostZero(x)) return 0;
  return x;
}

const floatXyComparator = (a, b) => fixZero(a.x - b.x) || fixZero(a.y - b.y);

function fixFloat(x) {
  const rx = Math.round(x);
  return isAlmostZero(rx - x) ? rx : x;
}

function fixIPoint(p) {
  let { x, y } = p;
  const intX = Number.isInteger(x);
  const intY = Number.isInteger(y);
  if (intX && intY) return p;
  if (!intX) x = fixFloat(x);
  if (!intY) y = fixFloat(y);
  return { x, y };
}

function fixPath(path) {
  return path.map(fixIPoint);
}

module.exports = { EPSILON, isAlmostZero, epsilonSame, fixZero, floatXyComparator, fixPath };
