// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's mapDirections + createHingeSegments
 * (core/math/geometry/path.ts, layout/trace/hingeSegment.ts).
 */

/** BP getCornerDirection */
function getCornerDirection(prev, next) {
  const dx = next.x - prev.x;
  const dy = next.y - prev.y;
  return (dx * dy < 0 ? 0 : 1) + (dx < 0 ? 0 : 2);
}

/**
 * BP mapDirections: map the corners of an axis-aligned path (assumed
 * simplified and counterclockwise) to QuadrantDirection values.
 */
function mapDirections(path) {
  const l = path.length;
  const result = [];
  for (let i = 0, j = l - 1; i < l; j = i++) {
    result.push(getCornerDirection(path[j], path[(i + 1) % l]));
  }
  return result;
}

/**
 * Break a hinge contour into segments by the given SlashDirection (0 or 1).
 * Segments are arrays of points with a `.q` property (the direction).
 */
function createHingeSegments(hinges, dir) {
  const l = hinges.length;
  const directions = mapDirections(hinges);
  const results = [];

  const start = directions.findIndex((d) => (d % 2) !== dir);

  let currentSegment;
  for (let i = 0; i < l; i++) {
    const index = (start + i) % l;
    const p = hinges[index];
    if (currentSegment) {
      currentSegment.push(p);
      if (directions[index] !== currentSegment.q) {
        results.push(currentSegment);
        currentSegment = undefined;
      }
    }
    if (!currentSegment) {
      const nextDir = directions[(start + i + 1) % l];
      if (nextDir % 2 === dir) {
        currentSegment = [p];
        currentSegment.q = nextDir;
      }
    }
  }
  if (currentSegment) {
    currentSegment.push(hinges[start]);
    results.push(currentSegment);
  }
  return results;
}

module.exports = { getCornerDirection, mapDirections, createHingeSegments };
