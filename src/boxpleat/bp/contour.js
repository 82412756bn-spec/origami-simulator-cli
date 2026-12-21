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
const { toRationalPath, rationalPathToPoints } = require('./path');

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
    const expanded = expandPath(rawPiece, State.$config, leaf);
    for (const path of expanded) {
      result.push(simplify(path));
    }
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
 * Convert contour paths to the format expected by the pipeline.
 * @param {Array<Array<{x: number, y: number}>>} contours - Array of contour paths
 * @returns {Array<{points: Array<{x: number, y: number}>, assignment: string}>}
 */
function contoursToEdges(contours) {
  const edges = [];
  for (const contour of contours) {
    const points = rationalPathToPoints(contour);
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length;
      edges.push({
        p1: points[i],
        p2: points[j],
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
