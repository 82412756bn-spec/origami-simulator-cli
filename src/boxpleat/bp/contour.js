'use strict';

/**
 * Contour tracing integration for the BP pipeline.
 * Bridges rawPiece creation, contourExpand, and combine modules
 * to produce the final pattern contours that feed into MV assignment.
 *
 * This is the integration layer that connects:
 * - rawPiece.js: creates raw pieces for leaf contours
 * - contourExpand.js: expands paths via contour tracing
 * - combine.js: combines pieces into final pattern
 *
 * Source: BP Studio's contour tracing pipeline
 *         src/core/design/layout/contour/*.ts
 */

const { createRawPieces, getQuadrantShape, extendToBase, getLeafRect, qOf } = require('./rawPiece');
const { expandPath, simplify } = require('./contourExpand');
const { tryInsert, insert } = require('./combine');
const { State } = require('./state');


/**
 * Trace the full pattern contour for a configuration.
 * @param {object} config - BP Configuration object
 * @returns {Array<Array<{x: number, y: number}>>} Array of contour paths (rational points)
 */
function traceContour(config) {
  const parts = [];
  for (const part of config.$parts) {
    for (const leaf of part.$leaves) {
      const contours = traceLeafContour(config, leaf);
      parts.push(...contours);
    }
  }
  return parts;
}

/**
 * Trace the contour for a single leaf.
 * @param {object} config - BP Configuration
 * @param {object} leaf - Leaf node object
 * @returns {Array<Array<{x: number, y: number}>>}
 */
function traceLeafContour(config, leaf) {
  const node = leaf.$node;
  const covered = node.$leaves.filter((l) => l !== leaf && covers(node, l, leaf));
  const rawPieces = createRawPieces(node, leaf, covered);
  const result = [];

  for (const rawPiece of rawPieces) {
    const expanded = expandPath(rawPiece, leaf.$dist);
    result.push(simplify(expanded));
  }

  return result;
}

/**
 * Check if junction l covers leaf in node.
 * @param {object} node - Junction node
 * @param {object} l - Other leaf
 * @param {object} leaf - Target leaf
 * @returns {boolean}
 */
function covers(node, l, leaf) {
  if (!l.$gadget || !leaf.$gadget) return false;
  if (l.$dist < leaf.$dist) return false;
  // Simplified coverage check
  return l.id !== leaf.id;
}

/**
 * Convert contour paths to edge list.
 * Contours are already arrays of {x, y} points (from simplify).
 * @param {Array<Array<{x: number, y: number}>>} contours
 * @returns {Array<{p1: {x: number, y: number}, p2: {x: number, y: number}, assignment: string}>}
 */
function contoursToEdges(contours) {
  const edges = [];
  for (const contour of contours) {
    if (!contour || contour.length < 2) continue;
    for (let i = 0; i < contour.length; i++) {
      const j = (i + 1) % contour.length;
      edges.push({
        p1: contour[i],
        p2: contour[j],
        assignment: 'B', // Boundary edges default to B
      });
    }
  }
  return edges;
}

module.exports = {
  traceContour,
  traceLeafContour,
  contoursToEdges,
  covers,
};
