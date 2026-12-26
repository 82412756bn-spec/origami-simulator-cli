// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's RepoTrace (Trace constructed from a Repository).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/trace/repoTrace.ts (MIT)
 *
 * The Repository/Quadrant/Pattern classes are not ported yet; this module
 * consumes them duck-typed (the surfaces used: repo.$pattern.$devices[].
 * $traceRidges, repo.$direction, repo.$configuration.$sideDiagonals,
 * repo.$nodeSet.$leaves, repo.$junctions, quadrant.$resolveStartEnd(leaves),
 * quadrant.f, quadrant.q, quadrant.w, quadrant.$hasJunctionWith(id)).
 *
 * BP's `#if DEBUG` createTestCase is not ported (debug-only source emitter).
 */

const { Line } = require('./geometry');
const { CornerType } = require('./configuration');
const { Trace } = require('./trace');
const { State } = require('./state');
const { QV, minQuadrantWeightComparator, pointWeight } = require('./quadrantUtil');

class RepoTrace extends Trace {
  constructor(repo) {
    const ridges = repo.$pattern.$devices.flatMap((d) => d.$traceRidges);
    super(
      hasMultipleJoints(repo) ? ridges.map(toSegment) : ridges,
      repo.$direction,
      repo.$configuration.$sideDiagonals
    );
    this.$repo = repo;
    this.$leaves = new Set(repo.$nodeSet.$leaves);
  }

  /**
   * Determine the starting/ending point of tracing for the contour of a node
   * (given by its leaves).
   *
   * @param {object[]} filtered The Quadrants covered by the node in a
   *   specific direction.
   * @param {object[]} all All Quadrants of the Repository in that direction.
   * @param {Set} leaves The leaves of the node.
   * @returns {object|null} StartEnd or null if nothing to trace.
   */
  $resolveStartEnd(filtered, all, leaves) {
    let result;
    filtered = filtered.filter((quadrant) => {
      const resolved = this._resolveQuadrant(quadrant, leaves);
      // The junctions of this quadrant are all digested by the node
      if (!resolved) return false;
      const f = quadrant.f;
      if (!result) {
        result = resolved;
      } else {
        const startWeight = pointWeight(resolved.start, f);
        if (startWeight < pointWeight(result.start, f)) {
          result.start = resolved.start;
          result.startRidge = resolved.startRidge;
        }
        if (pointWeight(resolved.end, f) > pointWeight(result.end, f)) {
          result.end = resolved.end;
        }
      }
      return true;
    });
    if (!result) return null;

    if (filtered.length !== all.length) {
      filtered.sort(minQuadrantWeightComparator);
      const first = all.indexOf(filtered[0]);
      const last = all.indexOf(filtered[filtered.length - 1]);
      // If the quadrant has a junction with the flap of the adjacent
      // quadrant (as in the nested overlaps at the ends of a bridge), the
      // gadget of that junction lies within the range of the quadrant, so
      // the range is not cut short.
      const isAdjacent = (i, j) =>
        !all[i].$hasJunctionWith(all[j].$flap.id);
      if (first > 0 && isAdjacent(first, first - 1)) {
        const a = all[first - 1].$flap.id;
        const b = all[first].$flap.id;
        const ridge = this._getIntersectionRidge(a, b);
        // It is possible that the intersection ridge is missing in legacy
        // patterns.
        if (ridge) {
          result.start = hingeSideEnd(ridge, all[first]);
          result.startRidge = ridge;
        }
      }
      if (last < all.length - 1 && isAdjacent(last, last + 1)) {
        const a = all[last].$flap.id;
        const b = all[last + 1].$flap.id;
        const ridge = this._getIntersectionRidge(a, b);
        if (ridge) result.end = hingeSideEnd(ridge, all[last]);
      }
    }
    return result;
  }

  /**
   * Resolve the starting/ending points for a single Quadrant (see
   * BP Quadrant.$resolveStartEnd).
   */
  _resolveQuadrant(quadrant, leaves) {
    const resolved = quadrant.$resolveStartEnd(leaves);
    if (!resolved) return null;
    const result = {
      start: resolved.start,
      end: resolved.end,
    };
    if (resolved.startDivision) {
      const ridge = this._getIntersectionRidge(...resolved.startDivision);
      if (ridge) {
        result.start = hingeSideEnd(ridge, quadrant);
        result.startRidge = ridge;
      }
    }
    if (resolved.endDivision) {
      const ridge = this._getIntersectionRidge(...resolved.endDivision);
      if (ridge) result.end = hingeSideEnd(ridge, quadrant);
    }
    return result;
  }

  _involvesInvalidJunctions(inside) {
    const involves = (id) => this.$leaves.has(id) || inside.has(id);
    for (const junction of State.$junctions.values()) {
      if (junction.$valid) continue;
      const { $a: a, $b: b } = junction;
      if (involves(a.id) || involves(b.id)) return true;
    }
    return false;
  }

  _getIntersectionRidge(a, b) {
    if (a > b) [a, b] = [b, a];
    return this.$ridges.find(
      (r) => r.$division && r.$division[0] === a && r.$division[1] === b
    );
  }
}

/**
 * Whether the Repository has multiple joints (i.e. quadrants with multiple
 * junctions), as in a bridge.
 */
function hasMultipleJoints(repo) {
  const counts = new Map();
  for (const { c } of repo.$junctions) {
    for (const end of [c[0], c[2]]) {
      const key = `${end.e},${end.q}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return [...counts.values()].filter((n) => n > 1).length > 1;
}

/**
 * An intersection ridge is usually treated as a ray, as the division of the
 * gadgets continues into the rivers outside. But with multiple joints facing
 * each other, the structure on the other side is also controlled by the
 * Repository, and the division ends at the target of the ridge. So it is
 * made a segment, keeping Ridge.$division.
 */
function toSegment(ridge) {
  if (ridge.$type !== CornerType.intersection) return ridge;
  const result = new Line(ridge.p1, ridge.p2);
  result.$division = ridge.$division;
  return result;
}

/**
 * Both endpoints of an intersection ridge lie on the same diagonal line, so
 * either of them results in the same filtering of the ridges. But for
 * deciding the initial direction of tracing, the endpoint on the side of the
 * hinge matters, which is the one farther along the outward direction of the
 * given Quadrant.
 */
function hingeSideEnd(ridge, quadrant) {
  const v = QV[quadrant.q];
  const d1 = ridge.p1.x * v.x + ridge.p1.y * v.y;
  const d2 = ridge.p2.x * v.x + ridge.p2.y * v.y;
  return d1 > d2 ? ridge.p1 : ridge.p2;
}

module.exports = { RepoTrace, hasMultipleJoints, toSegment, hingeSideEnd };