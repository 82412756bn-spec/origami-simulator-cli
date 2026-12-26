// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's TraceContext (tracing state: initial node + trim).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/trace/traceContext.ts (MIT)
 */

const { Line, getIntersection } = require('./geometry');
const { Point } = require('./geometry');
const { SlashDirection } = require('./direction');

/**
 * @typedef {object} TraceNode
 * @property {Point} point
 * @property {import('./geometry').Vector} vector
 * @property {import('./geometry').Vector=} last
 * @property {boolean=} ridge whether the initial node comes from a ridge
 *   reflection at a corner.
 */

class TraceContext {
  /**
   * @param {object} trace The underlying Trace instance.
   * @param {object[]} hinges The hinge path (plain IPoints), assumed to be
   *   simplified and oriented counterclockwise.
   */
  constructor(trace, hinges) {
    this.$valid = false;
    this._trace = trace;

    this._hinges = candidateRoughContourLines(hinges);
    if (!this._hinges.length) return;

    this.$valid = true;
  }

  /**
   * Find the first candidate line that intersects the pattern, and decide the
   * initial ray.
   */
  $getInitialNode(ridges, startDiagonal) {
    const first = this._firstHingeIndex(startDiagonal);
    let previous;
    for (const hinge of this._hinges.slice(Math.max(first, 0))) {
      const v = hinge.$vector;
      const ray = { point: hinge.p1, vector: v };
      const incoming = (previous && previous.$vector) || v;
      previous = hinge;

      // Case 1: side diagonals
      if (startDiagonal) {
        const p = hinge.$intersectLine(startDiagonal, false);
        if (p) {
          const hv = this._diagonalHitInitialVector(hinge, v, startDiagonal);
          const corner = p.eq(startDiagonal.p0);
          const ridge =
            corner && startsAt(hinge, startDiagonal)
              ? findRidgeFrom(
                  ridges,
                  p,
                  startDiagonal,
                  p.eq(hinge.p1) ? incoming : v
                )
              : undefined;
          if (ridge) return reflectAtCorner(ridges, p, ridge);
          if (!corner || startsAt(hinge, startDiagonal)) {
            return { point: p, vector: hv };
          }
          // In this case we modify the ray and go to the case 2.
          ray.vector = hv;
          ray.point = p.$sub(hv);
          startDiagonal = undefined;
        }
      }

      // Case 2: normal ridges
      const intersection = getNextIntersection(
        ridges,
        ray,
        // In finding the initial vector, the head of the hinge is ignored.
        hinge.p1
      );
      if (!intersection) continue;
      const result = {
        point: intersection.point,
        vector: intersection.line.$reflect(ray.vector),
        ridge: !isSideDiagonal(intersection.line),
      };

      ridges.delete(intersection.line);
      return result;
    }
    return null;
  }

  /**
   * The index of the first hinge crossing the starting diagonal, or -1 if
   * there's none.
   */
  _firstHingeIndex(startDiagonal) {
    if (!startDiagonal) return -1;
    return this._hinges.findIndex((h) =>
      h.$intersectLine(startDiagonal, false)
    );
  }

  /**
   * Remove the first or last point of the generated path if needed, so that
   * the resulting path is irredundant.
   */
  $trim(path) {
    if (path.length <= 1) return null;
    const firstLine = new Line(path[0], path[1]);
    const lastLine =
      new Line(path[path.length - 2], path[path.length - 1]);
    if (this._testEndPoints(lastLine, false)) path.pop();
    if (this._testEndPoints(firstLine, true)) path.shift();
    if (path.length <= 1) return null;
    return path;
  }

  _testEndPoints(line, start) {
    for (const hinge of this._hinges) {
      const p = start ? line.p2 : line.p1;
      // Endpoints included, as the path could turn exactly at a vertex of
      // the hinges (for example, when a gadget touches the corner of the
      // flap), in which case the whole path is redundant.
      const contains = hinge.$contains(p, true);
      if (contains && hinge.$vector.$parallel(line.$vector)) {
        return true;
      }
    }
    return false;
  }

  /**
   * If the first line hit by a candidate line is a SideDiagonal, it may or
   * may not reflect about it, depending on whether the RoughContour wraps
   * around SideDiagonal.p0.
   */
  _diagonalHitInitialVector(hinge, v, diagonal) {
    const cornerIsOnOutside = isCornerOnOutside(hinge, diagonal);
    const forward = this._trace.$direction === SlashDirection.FW;
    const resultIsVertical = forward === cornerIsOnOutside;
    const lineIsVertical = v.x === 0;
    return resultIsVertical === lineIsVertical ? v : diagonal.$reflect(v);
  }
}

/**
 * Find the ridge coming out of the given point (other than the ones along the
 * given diagonal, such as the intersection ridge of a virtual diagonal) to
 * reflect on, when arriving along the hinge in the given direction. The hinge
 * lies in the sector between the ridges, and it is reflected across the ridge
 * closest to it.
 */
function findRidgeFrom(ridges, p, diagonal, arriving) {
  const back = arriving.$neg;
  let result;
  let best = Number.NEGATIVE_INFINITY;
  for (const ridge of ridges) {
    if (ridge.$isDegenerated) continue;
    if (!ridge.p1.eq(p) && !ridge.p2.eq(p)) continue;
    if (ridge.$vector.$parallel(diagonal.$vector)) continue;
    const out = (ridge.p1.eq(p) ? ridge.p2 : ridge.p1).$sub(p);
    const cos =
      out.$dot(back) / Math.sqrt(out.$dot(out) * back.$dot(back));
    if (cos > best) {
      result = ridge;
      best = cos;
    }
  }
  return result && { line: result, arriving };
}

/**
 * The tracing does not turn at the corner of the starting diagonal if a ridge
 * comes out of it, but reflects on it, arriving along the hinge. It leaves the
 * corner between the ridges, so none of them should be hit again there.
 */
function reflectAtCorner(ridges, p, ridge) {
  for (const r of [...ridges]) {
    if (r.p1.eq(p) || r.p2.eq(p)) ridges.delete(r);
  }
  return {
    point: p,
    vector: ridge.line.$reflect(ridge.arriving),
    last: ridge.line.$vector,
    ridge: true,
  };
}

/**
 * @param {object} omit If given, this point will be considered an invalid
 *   intersection and ignored.
 */
function getNextIntersection(ridges, node, omit) {
  let result = null;
  const { point, vector, last: shift } = node;
  for (const ridge of ridges) {
    const intersection = getIntersection(
      ridge,
      point,
      vector,
      true,
      Boolean(omit),
      // Outgoing ridges should be treated as rays.
      ridge.$type !== undefined
    );

    if (!intersection || (omit && intersection.point.eq(omit))) continue;

    const angle = shift ? getAngle(vector, shift) : undefined;

    const isP1 = intersection.point.eq(ridge.p1);
    const isP2 = intersection.point.eq(ridge.p2);
    if (
      !isSideDiagonal(intersection.line) &&
      !isShiftTouchable(ridge, point, vector, angle)
    ) {
      continue;
    }

    intersection.endPoint = isP1 || isP2;
    intersection.angle = getAngle(vector, ridge.$vector);
    if (isCloser(intersection, result)) result = intersection;
  }
  return result;
}

function getAngle(v1, v2) {
  let ang = v1.$angle - v2.$angle;
  while (ang < 0) ang += Math.PI;
  while (ang > Math.PI) ang -= Math.PI;
  return ang;
}

function isCloser(r, x) {
  return (
    x === null ||
    x === undefined ||
    r.dist.lt(x.dist) ||
    (r.dist.eq(x.dist) &&
      // SideDiagonals should always go first.
      (isSideDiagonal(r.line) ||
        (!isSideDiagonal(x.line) && r.angle < x.angle)))
  );
}

function isSideDiagonal(line) {
  return 'p0' in line;
}

/**
 * A virtual side diagonal, made from an intersection ridge (see
 * StartEnd.startRidge). Carries `$virtual: true` and optional `$inner`.
 */

function isVirtual(diagonal) {
  return '$virtual' in diagonal;
}

/**
 * When the start diagonal hits the hinge exactly at its corner, whether the
 * tracing simply starts there.
 */
function startsAt(hinge, diagonal) {
  if (!isVirtual(diagonal)) return false;
  return Boolean(diagonal.$inner) || diagonal.p0.eq(hinge.p1);
}

/**
 * Whether the RoughContour doesn't wrap around the corner of the diagonal.
 */
function isCornerOnOutside(hinge, diagonal) {
  const inner = isVirtual(diagonal) ? diagonal.$inner : undefined;
  if (!inner || !hinge.$contains(diagonal.p0, true)) {
    return hinge.$pointIsOnRight(diagonal.p0, true);
  }
  const v = hinge.$vector;
  const t = inner.$sub(hinge.p1).$dot(v);
  if (t <= 0 || t >= v.$dot(v)) return true;
  return hinge.$pointIsOnRight(inner, true);
}

/**
 * Given a ridge, imagine that if we slightly shift our tracing contour
 * inwards, can we still touch the ridge?
 */
function isShiftTouchable(ridge, from, v, ang) {
  const rv = v.$rotate90();
  const v1 = ridge.p1.$sub(from);
  const v2 = ridge.p2.$sub(from);
  const r1 = v1.$dot(rv);
  const r2 = v2.$dot(rv);
  const d1 = v1.$dot(v);
  const d2 = v2.$dot(v);
  const result =
    // One endpoint of the segment lies completely on the side
    (r1 > 0 || r2 > 0) &&
    // At least one endpoint is in front, or the angle of the given ridge is
    // further in front of the previously hit ridge
    (d1 > 0 || d2 > 0 || (Boolean(ang) && getAngle(v, ridge.$vector) > ang));
  return result;
}

/**
 * Find lines in the RoughContour that might intersect with the pattern, in
 * counter-clockwise ordering.
 */
function candidateRoughContourLines(path) {
  const result = [];
  const l = path.length;
  const points = path.map((p) => new Point(p));
  for (let i = 0; i < l - 1; i++) {
    result.push(new Line(points[i], points[i + 1]));
  }
  return result;
}

module.exports = { TraceContext, getNextIntersection, isSideDiagonal };