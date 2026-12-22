'use strict';

/**
 * BP → FOLD converter — bridges the ported BP modules with the FOLD pipeline.
 *
 * This module converts:
 * 1. BP tree/Configuration → FOLD vertices/edges
 * 2. BP contour paths → FOLD edges with M/V assignments
 * 3. BP trace results → FOLD vertex coordinates
 *
 * Used by the `fold-v3` command for automated BP → SVG generation.
 */

// Point is in geometry.js; Junction class is in junction.js (exports ValidJunction)
// These imports are declared for potential future use but not yet consumed.
const { Point } = require('./geometry');
const { ValidJunction } = require('./junction');

/**
 * Convert BP Configuration to FOLD JSON format.
 * @param {Object} config - BP Configuration
 * @param {Object} tree - BP tree
 * @returns {Object} FOLD JSON
 */
function configToFold(config, tree) {
  const vertices = [];
  const edges = [];
  const vertexMap = new Map();

  // Map BP leaves to FOLD vertices
  for (const part of config.$parts) {
    for (const leaf of part.$leaves) {
      const point = leaf.$gadget;
      if (!point) continue;
      const id = vertices.length;
      vertexMap.set(leaf.id, id);
      vertices.push({ x: point.x, y: point.y });
    }
  }

  // Map BP edges to FOLD edges
  for (const part of config.$parts) {
    for (const leaf of part.$leaves) {
      for (const edge of leaf.$edges || []) {
        const fromId = vertexMap.get(edge.from);
        const toId = vertexMap.get(edge.to);
        if (fromId !== undefined && toId !== undefined) {
          edges.push({ from: fromId, to: toId, m: edge.m || 'B' });
        }
      }
    }
  }

  return {
    vertices_coords: vertices.map((v) => [v.x, v.y]),
    edges_vertices: edges.map((e) => [e.from, e.to]),
    _metadata: {
      source: 'bp-config',
      parts: config.$parts.length,
      leaves: config.$parts.reduce((n, p) => n + p.$leaves.length, 0),
      edges: edges.length,
    },
  };
}

/**
 * Convert BP contour paths to FOLD edges.
 * @param {Array<Array<Point>>} contours - Contour paths
 * @returns {Object} FOLD JSON
 */
function contoursToFold(contours) {
  const vertices = [];
  const edges = [];
  const pointToId = new Map();

  for (const contour of contours) {
    for (const point of contour) {
      const key = `${point.x},${point.y}`;
      if (!pointToId.has(key)) {
        const id = vertices.length;
        pointToId.set(key, id);
        vertices.push([point.x, point.y]);
      }
    }

    for (let i = 0; i < contour.length; i++) {
      const j = (i + 1) % contour.length;
      const from = pointToId.get(`${contour[i].x},${contour[i].y}`);
      const to = pointToId.get(`${contour[j].x},${contour[j].y}`);
      if (from !== undefined && to !== undefined && from !== to) {
        edges.push([from, to]);
      }
    }
  }

  return {
    vertices_coords: vertices,
    edges_vertices: edges,
    _metadata: {
      source: 'bp-contour',
      contours: contours.length,
      vertices: vertices.length,
      edges: edges.length,
    },
  };
}

/**
 * Convert BP Repository to FOLD JSON.
 * @param {Object} repo - BP Repository
 * @returns {Object} FOLD JSON
 */
function repositoryToFold(repo) {
  const vertices = [];
  const edges = [];

  // Map junctions to vertices
  for (const j of repo.junctions) {
    vertices.push([j.tip.x, j.tip.y]);
  }

  // Map edges to FOLD format
  for (const j of repo.junctions) {
    for (let i = 0; i < j.c.length; i++) {
      const next = (i + 1) % j.c.length;
      const from = repo.junctions.indexOf(j);
      const to = j.c[i].e;
      edges.push([from, to]);
    }
  }

  return {
    vertices_coords: vertices,
    edges_vertices: edges,
    _metadata: {
      source: 'bp-repo',
      junctions: repo.junctions.length,
      edges: edges.length,
    },
  };
}

module.exports = {
  configToFold,
  contoursToFold,
  repositoryToFold,
};
