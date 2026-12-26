// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's quadrant-grouped raw contour creation.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/contour/quadrantGroup.ts (MIT)
 *
 * Create the raw contours for the LeafSets sharing leaves.
 *
 * Each LeafSet must be traced on the same piece, or the tracing of its repo
 * will be broken. On the other hand, a shared leaf cannot be in more than one
 * piece as a whole, or the piece of one repo will fill in the region cut off
 * by the pattern contours of another repo when taking the union. However,
 * different repos involve different quadrants of a shared leaf (as the flaps
 * facing the same quadrant are collected into the same repo), and the pattern
 * contours of a quadrant modify the quadrant only. So we split each shared
 * leaf by its quadrants (see createQuadrantPieces), and each LeafSet takes
 * the quadrants it involves, while the quadrants not involved by any of them
 * form another piece.
 */

const { State } = require('./state');
const { AAUnion } = require('./sweep/aaUnion');
const { makeQuadrantCode, quadrantNumber } = require('./direction');
const { debugAssert } = require('./debug');
const { createQuadrantPieces, createRawPieces } = require('./rawPiece');

const aaUnion = new AAUnion();

/**
 * Create the raw contours for the LeafSets sharing leaves.
 *
 * @param {object} node The parent node.
 * @param {object[]} leafSets The LeafSets (arrays of NodeId with nodeSet /
 *   hasOverlapping) to group.
 * @param {Map} covered The covered junctions of each leaf.
 */
function createQuadrantGroups(node, leafSets, covered) {
  const overlapping = leafSets.filter((s) => s.hasOverlapping);
  const shared = getSharedLeaves(overlapping);
  const ctx = { node, covered, shared };
  const owned = getOwnedQuadrants(node, overlapping, shared);

  const result = [];
  for (const leafSet of overlapping) {
    result.push(createGroup(ctx, leafSet, owned.get(leafSet)));
  }

  // The remaining quadrants of the shared leaves
  const ownedCodes = new Set(
    [...owned.values()].flatMap((s) => [...s])
  );
  for (const id of ctx.shared) {
    const codes = quadrantCodes(id, (code) => !ownedCodes.has(code));
    if (!codes.size) continue;
    const pieces = createPieces(ctx, id, codes);
    result.push({
      outers: union(pieces),
      leaves: [id],
      pieces,
      quadrants: codes,
    });
  }
  return result;
}

function getSharedLeaves(leafSets) {
  const found = new Set();
  const result = new Set();
  for (const id of leafSets.flatMap((s) => [...s])) {
    if (found.has(id)) result.add(id);
    found.add(id);
  }
  return result;
}

/** The quadrants of the shared leaves, by the LeafSets involving them. */
function getOwnedQuadrants(node, leafSets, shared) {
  const result = new Map();
  const ownedCodes = new Set();
  for (const leafSet of leafSets) {
    const codes = new Set();
    for (const q of leafSet.nodeSet.$quadrantCoverage.get(node) ?? []) {
      if (!shared.has(q.$flap.id)) continue;
      const code = makeQuadrantCode(q.$flap.id, q.q);
      debugAssert(() => !ownedCodes.has(code), 'Quadrant in two repos');
      codes.add(code);
      ownedCodes.add(code);
    }
    result.set(leafSet, codes);
  }
  return result;
}

function createGroup(ctx, leafSet, codes) {
  const tree = State.m.$tree;
  const pieces = leafSet.flatMap((id) =>
    ctx.shared.has(id)
      ? createPieces(ctx, id, codes)
      : createRawPieces(
          ctx.node,
          tree.$nodes[id],
          ctx.covered.get(id) ?? []
        )
  );

  // The quadrants of the shared leaves not involved are excluded.
  const quadrants = new Set(
    leafSet.flatMap((id) => [
      ...quadrantCodes(id, (code) => !ctx.shared.has(id) || codes.has(code)),
    ])
  );
  return { outers: union(pieces), leaves: [...leafSet], pieces, quadrants };
}

function createPieces(ctx, id, codes) {
  const leaf = State.m.$tree.$nodes[id];
  const quadrants = [];
  for (let q = 0; q < quadrantNumber; q++) {
    if (codes.has(makeQuadrantCode(id, q))) quadrants.push(q);
  }
  const covered = ctx.covered.get(id) ?? [];
  return createQuadrantPieces(ctx.node, leaf, covered, quadrants);
}

function quadrantCodes(id, predicate) {
  const result = new Set();
  for (let q = 0; q < quadrantNumber; q++) {
    const code = makeQuadrantCode(id, q);
    if (predicate(code)) result.add(code);
  }
  return result;
}

function union(pieces) {
  return pieces.length > 1 ? aaUnion.$get(...pieces.map((p) => [p])) : pieces;
}

module.exports = { createQuadrantGroups };