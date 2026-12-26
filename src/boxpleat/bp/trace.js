// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's Trace (PatternContour generation by ridge reflection).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/trace/trace.ts (MIT)
 */

const { SlashDirection, getNodeId, getQuadrant } = require('./direction');
const { TraceContext, getNextIntersection, isSideDiagonal } = require('./traceContext');
const { debugAssert } = require('./debug');
const { Line, Vector, Point } = require('./geometry');

/**
 * The starting/ending points of tracing.
 *
 * @typedef {object} StartEnd
 * @property {Point} start
 * @property {Point} end
 * @property {object=} startRidge if defined, the starting point is not on an
 *   actual SideDiagonal but on this intersection ridge (whose line then acts
 *   as a virtual side diagonal, with the starting point as its corner).
 */

class Trace {
  /**
   * @param {object[]} ridges readonly Ridge[]
   * @param {number} dir SlashDirection
   * @param {object[]} sideDiagonals readonly SideDiagonal[]
   */
  constructor(ridges, dir, sideDiagonals) {
    this.$ridges = ridges;
    this.$direction = dir;
    this.$sideDiagonals = sideDiagonals.filter((d) => !d.$isDegenerated);
  }

  /**
   * @param {object[]} hinges The hinge path (plain IPoints).
   * @param {Point} start
   * @param {Point} end
   * @param {boolean} rawMode
   * @param {object=} startRidge
   * @param {Set} inside The leaves inside the contour being traced; the
   *   intersection ridges between them are ignored, and their flaps shape
   *   the hinges in raw mode.
   */
  $generate(hinges, start, end, rawMode, startRidge, inside = new Set()) {
    const ctx = new TraceContext(this, hinges);
    if (!ctx.$valid) return null;

    const directionalVector =
      new Vector(1, this.$direction === SlashDirection.FW ? 1 : -1);
    const ridges = this._createFilteredRidges(
      start,
      end,
      directionalVector,
      inside
    );

    // Initialize
    const path = [];
    let startDiagonal = findStartDiagonal(
      this.$sideDiagonals.filter((d) => d.$lineContains(start)),
      hinges,
      inside
    );
    if (!startDiagonal && startRidge) {
      startDiagonal = createVirtualDiagonal(start, directionalVector, startRidge);
    }
    const cursor = ctx.$getInitialNode(ridges, startDiagonal);
    if (!cursor) return null;
    path.push(cursor.point);

    const endDiagonal = this.$sideDiagonals.find((d) => d.$contains(end, true));
    if (endDiagonal) ridges.add(endDiagonal);

    const last = hinges[hinges.length - 1];
    const loop = Trace._mainLoop(
      ridges,
      cursor,
      path,
      end,
      directionalVector,
      last
    );

    // A contour that never reflects on any ridge (side diagonals excluded)
    // merely goes along the hinges, which happens when the hinge segment is
    // irrelevant to the pattern. There's nothing to trace in that case.
    if (!loop.reflected && !cursor.ridge) return null;

    const result = ctx.$trim(path);
    if (!result) return null;

    // A contour returning to where it starts (by hitting a ridge head-on)
    // cuts off nothing, and inserting it would collapse the path into a
    // segment. It happens only in layouts with invalid junctions.
    if (result[0].eq(result[result.length - 1])) return this._giveUp(inside);
    if (!rawMode) return result;
    if (endsOnHinges(result, hinges)) return result;
    return this._giveUp(inside);
  }

  /**
   * Keep reflecting on the ridges, and returns whether any ridge (side
   * diagonals excluded) is reflected on.
   */
  static _mainLoop(ridges, initial, path, end, directionalVector, last) {
    let cursor = initial;
    let reflected = false;
    const lastVertex = new Point(last);
    for (;;) {
      const intersection = getNextIntersection(ridges, cursor);
      if (!intersection) break;

      ridges.delete(intersection.line);
      if (!isSideDiagonal(intersection.line)) reflected = true;
      cursor = {
        last: intersection.line.$vector,
        point: intersection.point,
        vector: intersection.line.$reflect(cursor.vector),
      };

      const lastPoint = path[path.length - 1];
      if (!lastPoint.eq(cursor.point)) {
        const line = new Line(lastPoint, cursor.point);
        const test = line.$intersection(end, directionalVector);
        if (test && !test.eq(cursor.point)) break; // early stop

        // Going past the last vertex of the hinges leads outside of them,
        // so we stop there.
        if (line.$contains(lastVertex)) {
          path.push(lastVertex);
          break;
        }
        path.push(cursor.point);
      }

      // Similarly, reflecting at the last vertex leads outside.
      if (cursor.point.eq(lastVertex)) break;
    }
    return { reflected };
  }

  /**
   * Give up the generated contour, which happens only in layouts with
   * invalid junctions. (See BP Trace._giveUp.)
   */
  _giveUp(inside) {
    debugAssert(
      () => this._involvesInvalidJunctions(inside),
      'Pattern contour given up in a valid layout'
    );
    return null;
  }

  /**
   * Whether the flaps involved in the tracing (including those inside the
   * contour being traced) have invalid junctions. Overridden by RepoTrace.
   */
  // eslint-disable-next-line class-methods-use-this
  _involvesInvalidJunctions(_inside) {
    return false;
  }

  /**
   * The ridges between the starting and ending lines.
   *
   * An intersection ridge is usually treated as a ray, but if both flaps it
   * divides are inside the contour being traced, the division is internal to
   * the contour, and only the ridge itself counts.
   */
  _createFilteredRidges(start, end, directionalVector, inside) {
    let startLine = new Line(start, directionalVector);
    let endLine = new Line(end, directionalVector);

    // Oriented start/end lines
    if (startLine.$pointIsOnRight(end)) startLine = startLine.$reverse();
    if (endLine.$pointIsOnRight(start)) endLine = endLine.$reverse();

    const filteredRidges = this.$ridges.filter(
      (r) =>
        (!startLine.$pointIsOnRight(r.p1, true) ||
          !startLine.$pointIsOnRight(r.p2, true)) &&
        (!endLine.$pointIsOnRight(r.p1, true) ||
          !endLine.$pointIsOnRight(r.p2, true) ||
          // Include the intersection ridge when applicable
          (endLine.$lineContains(r.p1) && endLine.$lineContains(r.p2))
      )
    );
    return new Set(
      filteredRidges.map((r) => {
        const internal = r.$division && r.$division.every((id) => inside.has(id));
        // A fresh Line drops $division and $type, so an internal ridge is
        // treated as a plain segment (ray semantics off), matching BP.
        return internal ? new Line(r.p1, r.p2) : r;
      })
    );
  }
}

/**
 * Whether the contour ends on the hinges.
 */
function endsOnHinges(result, hinges) {
  const lastPoint = result[result.length - 1];
  for (let i = hinges.length - 1; i > 0; i--) {
    const line = Line.$fromIPoint(hinges[i], hinges[i - 1]);
    if (line.$contains(lastPoint, true)) return true;
  }
  return false;
}

/**
 * The side diagonal is digested, so we make a virtual one. Only its line and
 * its corner matter (it is not part of the ridges).
 */
function createVirtualDiagonal(start, v, ridge) {
  const virtual = new Line(start, v);
  virtual.p0 = start;
  virtual.$virtual = true;
  if (!ridge.p1.eq(ridge.p2)) {
    virtual.$inner = ridge.p1.eq(start) ? ridge.p2 : ridge.p1;
  }
  return virtual;
}

/**
 * Usually there's at most one SideDiagonal containing the starting point.
 * But when the overlaps on two opposite quadrants of a small flap both span
 * its whole side, two side diagonals meet at the same corner from opposite
 * sides. The one for the traced quadrant is the one whose junction is at
 * that quadrant of a flap inside.
 */
function findStartDiagonal(candidates, hinges, inside) {
  const q = hinges.q;
  if (candidates.length < 2 || q === undefined) return candidates[0];
  const isTraced = (d) =>
    Boolean(
      d.$quadrants &&
        d.$quadrants.some(
          (code) => getQuadrant(code) === q && inside.has(getNodeId(code))
        )
    );
  return candidates.find(isTraced) ?? candidates[0];
}

module.exports = { Trace };