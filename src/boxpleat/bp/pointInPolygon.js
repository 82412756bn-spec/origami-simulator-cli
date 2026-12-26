// @ts-nocheck
'use strict';

/** Port of BP core/math/geometry/pointInPolygon.ts */

const { toLines } = require('./path');

function isOnBoundary(p, path) {
  return toLines(path).some((edge) => edge.$contains(p, true));
}

function pointInPolygon(p, path, boundary = false) {
  if (isOnBoundary(p, path)) return boundary;
  const l = path.length;
  if (l === 2) return false;

  const dx = [];
  const dy = [];
  for (const v of path) {
    dx.push(v._x.sub(p._x).value);
    dy.push(v._y.sub(p._y).value);
  }

  let n = false;
  for (let i = 0, j = l - 1; i < l; j = i++) {
    const xi = dx[i], yi = dy[i];
    const xj = dx[j], yj = dy[j];
    const mx = xi >= 0, nx = xj >= 0;
    const my = yi >= 0, ny = yj >= 0;
    if (!((my || ny) && (mx || nx)) || (mx && nx)) continue;
    if (!(my && ny && (mx || nx) && !(mx && nx))) {
      const test = (yi * xj - xi * yj) / (xj - xi);
      if (test < 0) continue;
    }
    n = !n;
  }
  return n;
}

module.exports = { pointInPolygon, isOnBoundary };
