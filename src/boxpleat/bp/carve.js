// @ts-nocheck
'use strict';

/** Port of BP contour/carve.ts (cornerRect / carveCorners). */
const { simplify } = require('./contourExpand');

const getFactors = (q) => ({
  x: q === 0 || q === 3 ? 1 : -1,
  y: q === 0 || q === 1 ? 1 : -1,
});

function cornerRect(rect, q, x, y) {
  const f = getFactors(q);
  const cx = f.x > 0 ? rect.x2 : rect.x1;
  const cy = f.y > 0 ? rect.y2 : rect.y1;
  const ix = cx - f.x * x;
  const iy = cy - f.y * y;
  return {
    x1: Math.max(rect.x1, Math.min(cx, ix)),
    y1: Math.max(rect.y1, Math.min(cy, iy)),
    x2: Math.min(rect.x2, Math.max(cx, ix)),
    y2: Math.min(rect.y2, Math.max(cy, iy)),
  };
}

function carveCorners(rect, corners) {
  const xs = [rect.x1, rect.x2];
  for (const c of corners) xs.push(c.x1, c.x2);
  xs.sort((a, b) => a - b);
  const columns = [];
  for (const x of xs) {
    if (columns[columns.length - 1] !== x) columns.push(x);
  }

  const n = columns.length - 1;
  const top = new Array(n).fill(rect.y2);
  const bottom = new Array(n).fill(rect.y1);
  for (const c of corners) {
    for (let i = 0; i < n; i++) {
      if (columns[i] < c.x1 || columns[i + 1] > c.x2) continue;
      if (c.y2 === rect.y2) top[i] = Math.min(top[i], c.y1);
      else bottom[i] = Math.max(bottom[i], c.y2);
    }
  }

  const result = [];
  let start = 0;
  while (start < n) {
    if (bottom[start] >= top[start]) {
      start++;
      continue;
    }
    let end = start;
    while (end + 1 < n && bottom[end + 1] < top[end + 1]) end++;

    const path = [];
    for (let i = start; i <= end; i++) {
      path.push(
        { x: columns[i], y: bottom[i] },
        { x: columns[i + 1], y: bottom[i] }
      );
    }
    for (let i = end; i >= start; i--) {
      path.push(
        { x: columns[i + 1], y: top[i] },
        { x: columns[i], y: top[i] }
      );
    }
    result.push(simplify(path));
    start = end + 1;
  }
  return result;
}

module.exports = { cornerRect, carveCorners, getFactors };
