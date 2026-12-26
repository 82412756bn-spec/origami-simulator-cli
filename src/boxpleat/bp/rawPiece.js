// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's raw piece creation for contour tracing.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/contour/rawPiece.ts (MIT)
 *
 * The raw piece of a leaf is its hinge rectangle expanded to the node, with
 * the overlapping regions of some of its junctions carved out of the corners.
 *
 * Port note: this codebase's junction.js stores `$q1`/`$q2` as `{id, q}`
 * objects, while BP packs them into int quadrant codes (`id << 2 | q`).
 * `qOf` below accepts either form; everywhere else the port is isomorphic
 * to the BP source.
 */

const { State } = require('./state');
const { getQuadrant, makePerQuadrant } = require('./direction');
const { carveCorners, cornerRect } = require('./carve');
const { getFactors } = require('./carve');
const { fitsAt } = require('./invasion');
const { simplify } = require('./contourExpand');
const { tryInsert } = require('./combine');
const { Line } = require('./geometry');
const { toRationalPath } = require('./path');
const { AAUnion } = require('./sweep/aaUnion');

const aaUnion = new AAUnion();

/**
 * Create the raw pieces of a single leaf under the node.
 * @param {object[]} covered The covered junctions of the leaf
 *   (by the junctions of other flaps).
 */
function createRawPieces(node, leaf, covered) {
  const carving = createCarving(node, leaf, new Set(covered));
  const paths = carveCorners(carving.rect, carving.always);
  for (const path of paths) path.carvings = [carving];
  return paths;
}

/**
 * Create the raw pieces of a part of a single leaf under the node, consisting
 * of the given quadrants only (see createRawContour).
 *
 * The part of a quadrant is the hinge rectangle of the leaf expanded to the
 * node, restricted to the quadrant together with the rectangle of the leaf
 * itself, so that the parts of the four quadrants overlap exactly on the
 * rectangle of the leaf. Only the corners of the quadrant are carved, as the
 * pattern contours of the quadrant modify the part only.
 */
function createQuadrantPieces(node, leaf, covered, quadrants) {
  const carving = createCarving(node, leaf, new Set(covered));
  const { rect } = carving;
  const [t, r, b, l] = leaf.$AABB.$toValues();
  const result = [];
  for (const q of quadrants) {
    const f = getFactors(q);
    const part = {
      x1: f.x > 0 ? l : rect.x1,
      x2: f.x > 0 ? rect.x2 : r,
      y1: f.y > 0 ? b : rect.y1,
      y2: f.y > 0 ? rect.y2 : t,
    };
    const clip = (corners) =>
      corners
        .map((c) => clipRect(c, part))
        .filter((c) => c.x1 < c.x2 && c.y1 < c.y2);
    const always = clip(carving.alwaysByQuadrant[q]);
    const partCarving = {
      rect: part,
      always,
      alwaysByQuadrant: makePerQuadrant((p) => (p === q ? always : [])),
      digested: makePerQuadrant(
        (p) => (p === q ? clip(carving.digested[q]) : [])
      ),
    };
    const paths = carveCorners(part, always);
    for (const path of paths) path.carvings = [partCarving];
    result.push(...paths);
  }
  return result;
}

function clipRect(a, b) {
  return {
    x1: Math.max(a.x1, b.x1),
    y1: Math.max(a.y1, b.y1),
    x2: Math.min(a.x2, b.x2),
    y2: Math.min(a.y2, b.y2),
  };
}

/**
 * The shape of the raw piece for tracing the given quadrant, that is, with
 * the overlapping regions of the digested junctions in that quadrant carved
 * out as well. Returns `null` if there are no such junctions (so that the
 * base shape applies).
 *
 * A piece formed by multiple leaves (or parts of them, see
 * createQuadrantPieces) has multiple carvings, and the shape is the union of
 * the carved rectangles.
 */
function getQuadrantShape(piece, q) {
  const carvings = piece.carvings;
  if (!carvings || carvings.every((c) => !c.digested[q].length)) return null;
  const shapes = carvings.map(
    (c) => carveCorners(c.rect, c.always.concat(c.digested[q]))
  );
  const paths = shapes.length > 1 ? aaUnion.$get(...shapes) : shapes[0];
  return paths.map(simplify);
}

/**
 * Convert a PatternContour traced on the shape of the given quadrant (see
 * getQuadrantShape) into one that can be inserted into the base shape of
 * the piece.
 *
 * We insert the contour into the quadrant shape, and then extend both ends
 * of the contour along the result until they reach the base shape (that is,
 * including the carved parts that remain). Returns `null` if that fails.
 */
function extendToBase(base, shape, contour) {
  const patched = toRationalPath(shape);
  /* istanbul ignore next: foolproof */
  if (!tryInsert(patched, contour)) return null;
  const n = patched.length;
  const start = patched.findIndex((p) => p.eq(contour[0]));
  /* istanbul ignore next: foolproof */
  if (start < 0) return null;

  const basePath = toRationalPath(base);
  const baseLines = basePath.map(
    (p, i) => new Line(p, basePath[i + 1] || basePath[0])
  );
  const onBase = (p) => baseLines.some((l) => l.$contains(p, true));

  const result = contour.concat();
  for (let i = start, k = 0; !onBase(result[0]) && k < n; k++) {
    i = (i - 1 + n) % n;
    result.unshift(patched[i]);
  }
  const end = (start + contour.length - 1) % n;
  for (let i = end, k = 0; !onBase(result[result.length - 1]) && k < n; k++) {
    i = (i + 1) % n;
    result.push(patched[i]);
  }
  return result;
}

/** The hinge rectangle of a leaf expanded to the given node. */
function getLeafRect(node, leaf) {
  const l = leaf.$dist - node.$dist + node.$length;
  const [t, r, b, lf] = leaf.$AABB.$toValues();
  return { x1: lf - l, y1: b - l, x2: r + l, y2: t + l };
}

/** Accepts BP int quadrant codes or this codebase's {id, q} objects. */
function qOf(jq) {
  return typeof jq === 'number' ? getQuadrant(jq) : jq.q;
}

function createCarving(node, leaf, covered) {
  const l = leaf.$dist - node.$dist + node.$length;
  const rect = getLeafRect(node, leaf);
  const inside = new Set(node.$leaves.map((n) => n.id));
  const always = [];
  const alwaysByQuadrant = makePerQuadrant(() => []);
  const digested = makePerQuadrant(() => []);
  const outer = makePerQuadrant(() => []);
  const invadedFromInside = makePerQuadrant(() => []);
  for (const junction of State.$junctions.values()) {
    if (!junction.$valid || !junction.$involves(leaf.id)) continue;
    const j = junction;
    const kind = classify(j, leaf, l, covered, inside);
    if (kind === CarvingKind.none) continue;

    const q = qOf(j.$a === leaf ? j.$q1 : j.$q2);
    const corner = cornerRect(rect, q, j.$o.x, j.$o.y);
    if (kind === CarvingKind.outer) {
      outer[q].push(corner);
    } else if (kind === CarvingKind.digested) {
      digested[q].push(corner);
    } else {
      if (kind === CarvingKind.invadedFromInside) {
        invadedFromInside[q].push(corner);
      }
      always.push(corner);
      alwaysByQuadrant[q].push(corner);
    }
  }

  // If a corner is invaded by a flap inside the node, the overlapping
  // regions with the flaps outside at the same corner are carved as well,
  // so that the corner forms a complete staircase. Otherwise the step left
  // by the invasion alone misleads the tracing of their patterns. But an
  // overlapping region containing the invasion is not carved, as the
  // invasion is then a part of the region, and the step it leaves (after
  // the invader fills its part) already matches the pattern of the region.
  for (const [q, invasions] of invadedFromInside.entries()) {
    if (!invasions.length) continue;
    for (const corner of outer[q]) {
      if (invasions.some((r) => contains(corner, r))) continue;
      always.push(corner);
      alwaysByQuadrant[q].push(corner);
    }
  }
  return { rect, always, alwaysByQuadrant, digested };
}

const CarvingKind = {
  /** Not carved. */
  none: 0,
  /** A junction with a flap outside, carved only at invaded corners. */
  outer: 1,
  /** See Carving.digested. */
  digested: 2,
  /** See Carving.always. */
  always: 3,
  /** Same as `always`, invaded by a flap inside the node. */
  invadedFromInside: 4,
};

/** How the overlapping region of a junction of the leaf is carved. */
function classify(j, leaf, l, covered, inside) {
  const isCovered = covered.has(j);
  const isDigested = inside.has((j.$a === leaf ? j.$b : j.$a).id);
  const invasion = j.$invasion;
  const isInvaded = invasion && invasion.flap === leaf && fitsAt(invasion, l);
  if (isInvaded) {
    return isDigested
      ? CarvingKind.invadedFromInside
      : CarvingKind.always;
  }
  if (!isCovered) {
    return isDigested ? CarvingKind.digested : CarvingKind.outer;
  }

  // A covered junction has no gadget of its own, and if it is digested,
  // its region lies between two leaves inside the node, which is not
  // given to the outside by the covering pattern. So it is not carved at
  // all.
  if (isDigested) return CarvingKind.none;

  // The region is given up only to the patterns of the covering
  // junctions, which redistribute the regions of the rivers along
  // the paths between their flaps. So if none of them has a flap
  // inside the node, the river of the node is not involved, and the
  // region stays.
  const involved = j.$getCovering().some(
    (c) => inside.has(c.$a.id) || inside.has(c.$b.id)
  );
  return involved ? CarvingKind.always : CarvingKind.none;
}

function contains(a, b) {
  return a.x1 <= b.x1 && a.y1 <= b.y1 && b.x2 <= a.x2 && b.y2 <= a.y2;
}

module.exports = {
  createRawPieces,
  createQuadrantPieces,
  getQuadrantShape,
  extendToBase,
  getLeafRect,
  CarvingKind,
};