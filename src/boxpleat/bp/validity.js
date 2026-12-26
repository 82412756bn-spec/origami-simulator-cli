// @ts-nocheck
'use strict';

/**
 * Port of BP's Repository validity checks.
 * Sources: https://github.com/bp-studio/box-pleating-studio (MIT)
 *   src/core/design/layout/repository.ts (_checkValidity /
 *     _hasCrossingJunctions / side / createQuadrants grouping)
 *   src/core/design/layout/pattern/quadrant.ts (Quadrant.$checkValidity /
 *     oneIsContainedInAnother / haveCommonSide /
 *     getDeltaPointOffsetFromCorner / _getOppositeId)
 *
 * Consumes ORIENTED-OR-NATURAL junction JSON ({c, f, ox, oy, sx} — the
 * ValidJunction.toJSON shape) plus a tree (./buildTree result). All checks
 * are orientation-invariant: the crossing test uses products of sides
 * (endpoint-swap invariant), ox/oy are untouched by $toOrientedJSON, and
 * quadrant grouping derives codes from both corners.
 *
 * The per-direction quadrant SORT (minQuadrantWeightComparator in BP
 * createQuadrants) only affects RepoTrace ordering, not the validity
 * result, and is not reproduced here.
 *
 * distTriple comes from ./tree (port of BP NodeSet.$distTriple).
 */

const { Vector } = require('./geometry');
const { distTriple } = require('./tree');

/**
 * Whether one overlap rectangle is fully contained in the other.
 * (v0.7.0: containment = unsupported; v0.8.0: unless they have a common
 * side — see haveCommonSide.)
 */
function oneIsContainedInAnother(o1, o2) {
  return (
    (o1.x <= o2.x && o1.y <= o2.y) || (o2.x <= o1.x && o2.y <= o1.y)
  );
}

/**
 * Whether two nested overlaps have the same width or the same height. The
 * difference is then a rectangle, which can be relayed onto the smaller one,
 * so they form a degenerate staircase (supported).
 */
function haveCommonSide(o1, o2) {
  return o1.x == o2.x || o1.y == o2.y;
}

/** BP getDeltaPointOffsetFromCorner: min-component of the two overlaps. */
function getDeltaPointOffsetFromCorner(j1, j2) {
  return {
    x: Math.min(j1.ox, j2.ox),
    y: Math.min(j1.oy, j2.oy),
  };
}

/** BP Quadrant._getOppositeId: c[0].e = $a.id, c[2].e = $b.id. */
function oppositeId(j, flapId) {
  return j.c[0].e === flapId ? j.c[2].e : j.c[0].e;
}

/** BP side(a, b, p): side of p relative to the line a→b. */
function side(a, b, p) {
  return Math.sign(
    (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
  );
}

/**
 * BP Quadrant.$checkValidity for one quadrant group (code = flapId<<2 | q).
 * Junctions are JSON ({ox, oy, c}).
 */
function quadrantIsValid(code, junctions, tree) {
  const flapId = code >> 2;
  for (let i = 0; i < junctions.length; i++) {
    const j1 = junctions[i];
    for (let j = i + 1; j < junctions.length; j++) {
      const j2 = junctions[j];
      const o1 = { x: j1.ox, y: j1.oy };
      const o2 = { x: j2.ox, y: j2.oy };
      if (oneIsContainedInAnother(o1, o2)) {
        // With a common side, the difference is still a rectangle, so the
        // larger one can be relayed onto the smaller one, and there's no
        // concave corner for the delta point.
        if (haveCommonSide(o1, o2)) continue;
        return false;
      }

      // v0.6.17: if the delta point of any two junctions falls inside the
      // circle, then this quadrant is clearly invalid.
      const offset = getDeltaPointOffsetFromCorner(j1, j2);
      const n1 = oppositeId(j1, flapId);
      const n2 = oppositeId(j2, flapId);
      const r = distTriple(tree, n1, n2, flapId).d3;
      const deltaPt = new Vector(r - offset.x, r - offset.y);
      const deltaPtDist = deltaPt.$length;
      if (deltaPtDist < r) return false;
    }
  }
  return true;
}

/**
 * BP Repository._hasCrossingJunctions: whether the tips of two junctions
 * among four distinct flaps are connected by crossing segments.
 */
function hasCrossingJunctions(junctions, tree) {
  const segments = junctions.map((j) =>
    [j.c[0], j.c[2]].map((c) => {
      const node = tree.nodes.get(c.e);
      return { e: c.e, ...node.$AABB.$points[c.q] };
    })
  );
  for (let i = 0; i < segments.length; i++) {
    const [a1, b1] = segments[i];
    for (const [a2, b2] of segments.slice(i + 1)) {
      const shared = [a2.e, b2.e].some(
        (e) => e == a1.e || e == b1.e
      );
      if (shared) continue;
      if (
        side(a1, b1, a2) * side(a1, b1, b2) < 0 &&
        side(a2, b2, a1) * side(a2, b2, b1) < 0
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * BP Repository._checkValidity: single junction is always valid; otherwise
 * every quadrant group must pass, and no two junctions may cross.
 */
function checkValidity(junctions, tree) {
  if (junctions.length == 1) return true;
  // BP createQuadrants grouping: each junction belongs to the quadrants of
  // both its flaps ($q1 from c[0], $q2 from c[2]).
  const groups = new Map();
  for (const j of junctions) {
    for (const c of [j.c[0], j.c[2]]) {
      const code = (c.e << 2) | c.q;
      if (!groups.has(code)) groups.set(code, []);
      groups.get(code).push(j);
    }
  }
  for (const [code, group] of groups) {
    if (!quadrantIsValid(code, group, tree)) return false;
  }
  return !hasCrossingJunctions(junctions, tree);
}

module.exports = {
  checkValidity,
  quadrantIsValid,
  hasCrossingJunctions,
  oneIsContainedInAnother,
  haveCommonSide,
  getDeltaPointOffsetFromCorner,
  oppositeId,
  side,
};