// @ts-nocheck
'use strict';

/**
 * Partial port of BP's pattern/quadrant weight helpers (the parts consumed
 * by repoTrace). The full Quadrant class lives in BP
 * core/design/layout/pattern/quadrant.ts and is not ported yet; when it is,
 * these helpers should move there.
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 */

const { Vector } = require('./geometry');

/**
 * The weight for sorting points from the perspective of a given quadrant.
 * In particular, it will sort the points in counter-clockwise ordering.
 * @param {object} p The IPoint to compare.
 * @param {object} f The directional factor of the Quadrant.
 */
function pointWeight(p, f) {
  return f.x * p.y - f.y * p.x;
}

/** Outward direction vectors per quadrant (UR, UL, LL, LR). */
const QV = [
  new Vector(1, 1),
  new Vector(-1, 1),
  new Vector(-1, -1),
  new Vector(1, -1),
];

/** Sorts quadrants by their weight `w` ascending. */
const minQuadrantWeightComparator = (a, b) => a.w - b.w;

module.exports = { pointWeight, QV, minQuadrantWeightComparator };