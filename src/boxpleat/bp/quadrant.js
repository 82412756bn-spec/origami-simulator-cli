// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's Quadrant.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/pattern/quadrant.ts (MIT)
 *
 * Consumes JSON junctions ({c, ox, oy} — the ValidJunction.toJSON shape)
 * and a tree (buildTree result). The quadrant's junctions are the ones
 * whose c[0]/c[2] corner code equals this quadrant's code (BP: grouped by
 * $q1/$q2 in createQuadrants).
 *
 * Ported: constructor ($flap/q/f/o/w/_junctions), $point, $hasJunctionWith,
 *         $resolveStartEnd (+_findNeighbor/_startEndPoints), $corner,
 *         $getOverlapCorner, x(d)/y(d), _getOppositeId, getFactors.
 * Not ported here: $checkValidity (lives in validity.js as quadrantIsValid,
 * ported from the same BP file); the per-direction sort comparator and
 * pointWeight/QV helpers live in quadrantUtil.js (re-exported below).
 */

const { Point } = require('./geometry');
const { Direction, SlashDirection } = require('./direction');
const { pointWeight, QV, minQuadrantWeightComparator } = require('./quadrantUtil');

class Quadrant {
  /**
   * @param {number} code quadrant code (flapId << 2 | q)
   * @param {object[]} junctions JSON junctions belonging to this quadrant
   * @param {object} tree buildTree result
   */
  constructor(code, junctions, tree) {
    this.code = code;
    this.$flap = tree.nodes.get(code >>> 2);
    this.q = code & 3;
    this.f = getFactors(this.q);
    this._junctions = junctions;

    const ox = [];
    const oy = [];
    for (const j of junctions) {
      ox.push(j.ox);
      oy.push(j.oy);
    }
    this.o = { x: Math.max(...ox), y: Math.max(...oy) };

    // Weight is relatively invariant as the entire repo moves,
    // so can be calculated as constant.
    this.w = pointWeight(this.$point, this.f);
  }

  /** Flap tip (not the corner) of this Quadrant. */
  get $point() {
    return this.$flap.$AABB.$points[this.q];
  }

  /**
   * Resolve the starting/ending points of tracing for the contour of a node
   * (given by its leaves).
   *
   * The junctions with flaps inside the node (i.e. wrapped by the river of
   * the node) do not show up on the contour of the node, as they are
   * digested by the inner flaps. So only the junctions with flaps outside
   * the node determine the starting/ending points, and where the gadget of
   * such a junction is adjacent to the gadget of an inner junction on the
   * starting side, the starting point should be moved to the intersection
   * ridge between the two gadgets instead (the actual location is resolved
   * by RepoTrace using the returned pair of flap ids).
   *
   * Returns null if all junctions of this quadrant are with inner flaps, in
   * which case this quadrant does not participate in the tracing of the
   * node at all.
   */
  $resolveStartEnd(leaves) {
    const inside = [];
    const outside = [];
    for (const junction of this._junctions) {
      const isInside = leaves.has(this._getOppositeId(junction));
      (isInside ? inside : outside).push(junction);
    }
    if (!outside.length) return null;

    const o = {
      x: Math.max(...outside.map((j) => j.ox)),
      y: Math.max(...outside.map((j) => j.oy)),
    };
    const [start, end] = this._startEndPoints(o);
    if (!inside.length) return { start, end };

    // The starting side corresponds to one of the axes (see
    // _startEndPoints)
    const reversed = this.q % 2 !== SlashDirection.FW;
    const startAxis = reversed ? 'x' : 'y';
    const endAxis = reversed ? 'y' : 'x';
    return {
      start,
      end,
      startDivision: this._findNeighbor(inside, outside, o, startAxis),
      endDivision: this._findNeighbor(inside, outside, o, endAxis),
    };
  }

  /**
   * Find the inner junction adjacent to the outer junctions on the given
   * side (if any), and return the ids of the two flaps whose gadgets are
   * divided by the intersection ridge in between.
   * (BP reads j.$o[axis]; JSON junctions carry ox/oy.)
   */
  _findNeighbor(inside, outside, o, axis) {
    const ov = (j) => (axis === 'x' ? j.ox : j.oy);
    let neighbor;
    for (const j of inside) {
      const v = ov(j);
      if (v > o[axis] && (!neighbor || v < ov(neighbor))) {
        neighbor = j;
      }
    }
    if (!neighbor) return undefined;
    const last = outside.find((j) => ov(j) === o[axis]);
    return [this._getOppositeId(last), this._getOppositeId(neighbor)];
  }

  /** Whether this quadrant has a junction with the given flap. */
  $hasJunctionWith(id) {
    return this._junctions.some((j) => this._getOppositeId(j) === id);
  }

  _startEndPoints(o) {
    const r = this.$flap.$length;
    const { x, y } = o;
    const result = [
      new Point(this.x(r), this.y(r - y)),
      new Point(this.x(r - x), this.y(r)),
    ];
    if (this.q % 2 !== SlashDirection.FW) result.reverse();
    return result;
  }

  /**
   * In case there are rivers, calculate the corner of the overlap region.
   * @param {object} ov The JOverlap to calculate.
   * @param {object} junction The parent JJunction from which ov derives.
   * @param {number} q Which corner (before transformation) to get.
   * @param {number} d Additional distance.
   */
  $getOverlapCorner(ov, junction, q, d) {
    const r = this.$flap.$length + d;
    let sx = (ov.shift && ov.shift.x) || 0;
    let sy = (ov.shift && ov.shift.y) || 0;

    // If the current quadrant is on the opposite end of the junction,
    // the location will have to be reversed as well.
    if (this.$flap.id !== junction.c[0].e) {
      sx = junction.ox - (ov.ox + sx);
      sy = junction.oy - (ov.oy + sy);
    }

    return new Point(
      this.x(r - (q === Direction.LR ? 0 : ov.ox) - sx),
      this.y(r - (q === Direction.UL ? 0 : ov.oy) - sy)
    );
  }

  /** Hinge corner of this Quadrant by a given radius. */
  $corner(r) {
    return { x: this.x(r), y: this.y(r) };
  }

  /** Get the y-coordinate that is d units away from the tip. */
  y(d) {
    return this.$point.y + this.f.y * d;
  }

  /** Get the x-coordinate that is d units away from the tip. */
  x(d) {
    return this.$point.x + this.f.x * d;
  }

  _getOppositeId(j) {
    return j.c[0].e === this.$flap.id ? j.c[2].e : j.c[0].e;
  }
}

/** BP getFactors: directional factor per quadrant. */
function getFactors(q) {
  return {
    x: q === Direction.UR || q === Direction.LR ? 1 : -1,
    y: q === Direction.UR || q === Direction.UL ? 1 : -1,
  };
}

module.exports = {
  Quadrant,
  getFactors,
  // Re-exported helpers (source file: quadrantUtil.js, same BP origin).
  pointWeight,
  QV,
  minQuadrantWeightComparator,
};