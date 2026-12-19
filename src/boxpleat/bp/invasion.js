'use strict';

/**
 * Port of BP contour/invasion.ts (invasions store + carveLeaf / fitsAt /
 * expandOuter / span).
 */

const { cornerRect, carveCorners } = require('./carve');
const { expandPath } = require('./contourExpand');

const invasionMap = new Map();

function updateInvasions(junctions) {
  invasionMap.clear();
  for (const junction of junctions) {
    const invasion = junction.$invasion;
    if (!invasion) continue;
    const id = invasion.flap.id;
    if (!invasionMap.has(id)) invasionMap.set(id, []);
    invasionMap.get(id).push(invasion);
  }
}

function getInvasions(id) {
  return invasionMap.get(id) || [];
}

function fitsAt(invasion, r) {
  const [t, right, b, l] = invasion.flap.$AABB.$toValues();
  const o = invasion.o;
  return 2 * o.x < right - l + 2 * r && 2 * o.y < t - b + 2 * r;
}

function carveLeaf(leaf, r, fit = r, filter) {
  const [t, right, b, l] = leaf.$AABB.$toValues();
  const rect = { x1: l - r, y1: b - r, x2: right + r, y2: t + r };
  const corners = getInvasions(leaf.id)
    .filter((i) => fitsAt(i, fit) && (!filter || fitsAt(i, r) || filter(i)))
    .map((i) => cornerRect(rect, i.q, i.o.x, i.o.y));
  return carveCorners(rect, corners);
}

function expandOuter(component, units) {
  const result = [];
  for (const outer of component.$outer) {
    if (outer.isHole) {
      if (span(outer) <= units * 2) continue;
    }
    result.push(expandPath(outer, units));
  }
  return result;
}

function span(path) {
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (const p of path) {
    if (p.x < xMin) xMin = p.x;
    if (p.x > xMax) xMax = p.x;
    if (p.y < yMin) yMin = p.y;
    if (p.y > yMax) yMax = p.y;
  }
  return Math.min(xMax - xMin, yMax - yMin);
}

module.exports = { updateInvasions, getInvasions, fitsAt, carveLeaf, expandOuter, span };
