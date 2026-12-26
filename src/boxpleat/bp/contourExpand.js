// @ts-nocheck
'use strict';

/** Port of BP contour/expand.ts (expandPath / simplify). */
const { deduplicate } = require('./path');

function expandPath(path, units) {
  const l = path.length;
  const result = [];
  for (let i = 0, j = l - 1; i < l; j = i++) {
    const p = path[i];
    const p1 = path[j];
    const p2 = path[(i + 1) % l];
    const dx = Math.sign(p2.y - p1.y) * units;
    const dy = Math.sign(p1.x - p2.x) * units;
    result.push({ x: p.x + dx, y: p.y + dy });
  }
  result.isHole = path.isHole;
  return result;
}

function simplify(path) {
  if (!path) return [];
  const deduplicated = deduplicate(path);
  const l = deduplicated.length;
  if (l === 0) return [];
  deduplicated.push(deduplicated[0]);
  const result = [];
  for (let i = 0, j = l - 1; i < l; j = i++) {
    const prev = deduplicated[j];
    const next = deduplicated[i + 1];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    if (dx !== 0 && dy !== 0) result.push(deduplicated[i]);
  }
  result.isHole = path.isHole;
  return result;
}

module.exports = { expandPath, simplify };
