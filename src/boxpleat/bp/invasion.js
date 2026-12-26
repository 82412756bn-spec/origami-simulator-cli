// @ts-nocheck
'use strict';

/**
 * Port of BP's contour/invasion (invasion carving of rough contours).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/contour/invasion.ts (MIT)
 *
 * expandPath comes from ./contourExpand (our port of BP's contour/expand.ts,
 * single source shared with carve.js / rawPiece.js).
 */

const { makeQuadrantCode } = require('./direction');
const { carveCorners, cornerRect } = require('./carve');
const { State } = require('./state');
const { expandPath } = require('./contourExpand');

/** Maps each invaded leaf to its invasions. */
const invasionMap = new Map();

/**
 * The quadrants (as QuadrantCodes) carved in the rough contours of the leaves
 * themselves. This persists across rounds.
 */
const carvedQuadrants = new Set();

function getOrSetEmptyArray(map, key) {
  let result = map.get(key);
  if (result === undefined) {
    map.set(key, (result = []));
  }
  return result;
}

/**
 * Rebuild the invasions of each leaf from the given valid junctions, updated
 * by roughContourTask. This persists across rounds.
 */
function updateInvasions(junctions) {
  invasionMap.clear();
  carvedQuadrants.clear();
  for (const junction of junctions) {
    const inv = junction.$invasion;
    if (!inv) continue;
    getOrSetEmptyArray(invasionMap, inv.flap.id).push(inv);
    if (fitsAt(inv, inv.flap.$length)) {
      carvedQuadrants.add(makeQuadrantCode(inv.flap.id, inv.q));
    }
  }
}

/** The invasions of the given leaf. */
function getInvasions(id) {
  return invasionMap.get(id) || [];
}

/**
 * Whether the given quadrant is carved in the rough contour of the leaf
 * itself (see ValidJunction.$invasion).
 */
function isCarvedQuadrant(code) {
  return carvedQuadrants.has(code);
}

/**
 * Whether the invasion is carved out of the hinge rectangle of the invaded
 * leaf expanded by `r` (i.e. at the level where the leaf is expanded by `r`).
 */
function fitsAt(invasion, r) {
  const [t, right, b, l] = invasion.flap.$AABB.$toValues();
  const o = invasion.o;
  return 2 * o.x < right - l + 2 * r && 2 * o.y < t - b + 2 * r;
}

/**
 * The pending leaves of the component that have invasions (satisfying the
 * filter, if given) carved for the first time after expanding by the given
 * units.
 */
function getNewCarvings(component, units, filter) {
  if (!component.$pending) return [];
  return component.$pending.filter((l) => {
    const r = radius(l, component);
    return getInvasions(l).some(
      (i) =>
        !fitsAt(i, r) && fitsAt(i, r + units) && (!filter || filter(i))
    );
  });
}

/**
 * The distance from the given leaf to the upper end of the edge of the node
 * of the given component.
 */
function radius(leaf, component) {
  const nodes = State.m.$tree.$nodes;
  const node = nodes[component.$id];
  return nodes[leaf].$dist - node.$dist + node.$length;
}

/**
 * The region of the leaf expanded by `r`, with the invasions carved at the
 * level `fit` carved out of the corners.
 */
function carveLeaf(leaf, r, fit = r, filter) {
  const [t, right, b, l] = leaf.$AABB.$toValues();
  const rect = { x1: l - r, y1: b - r, x2: right + r, y2: t + r };
  const corners = getInvasions(leaf.id)
    .filter((i) => fitsAt(i, fit) && (!filter || fitsAt(i, r) || filter(i)))
    .map((i) => cornerRect(rect, i.q, i.o.x, i.o.y));
  return carveCorners(rect, corners);
}

/**
 * Rebuild the region of the component expanded by the given units, where the
 * given leaves are rebuilt from their hinge rectangles, with the invasions
 * carved at the level `fit` (relative to the component) carved out.
 */
function rebuild(component, targets, units, fit, filter) {
  if (!component.$leaves.some((l) => targets.has(l))) {
    return expandOuter(component, units);
  }
  const node = State.m.$tree.$nodes[component.$id];
  const length = node.$length;
  if (node.$isLeaf) {
    return carveLeaf(node, length + units, length + fit, filter);
  }
  return component.$children.flatMap((c) =>
    rebuild(c, targets, units + length, fit + length, filter)
  );
}

/** Expand the outer paths of the component by the given units. */
function expandOuter(component, units) {
  const result = [];
  for (const outer of component.$outer) {
    if (outer.isHole) {
      const inputSpan = span(outer);
      if (inputSpan <= units * 2) {
        continue; // degenerated or over-shrunk
      }
    }
    result.push(expandPath(outer, units));
  }
  return result;
}

/**
 * Returns the smaller of width-span and height-span of a Path.
 */
function span(path) {
  let xMin = Number.POSITIVE_INFINITY;
  let xMax = Number.NEGATIVE_INFINITY;
  let yMin = Number.POSITIVE_INFINITY;
  let yMax = Number.NEGATIVE_INFINITY;
  for (const p of path) {
    if (p.x < xMin) xMin = p.x;
    if (p.x > xMax) xMax = p.x;
    if (p.y < yMin) yMin = p.y;
    if (p.y > yMax) yMax = p.y;
  }
  return Math.min(xMax - xMin, yMax - yMin);
}

module.exports = {
  updateInvasions,
  getInvasions,
  isCarvedQuadrant,
  fitsAt,
  getNewCarvings,
  radius,
  carveLeaf,
  rebuild,
  expandOuter,
  span,
};