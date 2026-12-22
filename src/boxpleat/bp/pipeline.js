'use strict';

/**
 * BP Pipeline — integrated tree → configuration → contour → trace → MV assignment → fold JSON
 *
 * Flow (BP Studio architecture):
 *   1. Build tree from flap positions + tree edges
 *   2. Compute junctions (junctionTask.computeJunctions)
 *   3. Build stretches (stretch.buildStretches)
 *   4. For each stretch → Repository → $complete() → configurations
 *   5. For each config → traceContour → assign M/V
 *   6. Output: FOLD JSON with M/V assignments
 *
 * Source: BP Studio's pipeline architecture
 */

const { Repository, configGenerator, singleConfigGenerator } = require('./configuration');
const { traceContour, contoursToEdges } = require('./contour');
const { createJunction } = require('./junction');
const { buildTree } = require('./tree');
const { buildStretches } = require('./stretch');
const { State, resetState } = require('./state');
const { Point } = require('./geometry');
const JT = require('./junctionTask');

/** Default expansion units (BP Studio equivalent). */
const DEFAULT_UNITS = 1;

/**
 * Build a tree from flap positions and tree edges.
 * @param {Array<{x: number, y: number}>} positions - Flap positions
 * @param {Array<{n1: number, n2: number, length: number}>} edges - Tree edges
 * @returns {Object} BP tree
 */
function buildTreeFromPositions(positions, edges) {
  // Build leaf objects for buildTree
  const leaves = positions.map((p, i) => ({
    id: i,
    x: p.x,
    y: p.y,
    width: 0,
    height: 0,
  }));
  // First leaf is the base (root area)
  leaves.unshift({
    id: 0,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });
  return buildTree(edges, leaves);
}

/**
 * Compute junctions from a tree.
 * @param {Object} tree - BP tree
 * @returns {Array} Junctions (ValidJunction/InvalidJunction)
 */
function computeJunctions(tree) {
  return JT.computeJunctions(tree);
}

/**
 * Build stretches from junctions.
 * @param {Array} junctions - Junctions
 * @returns {Array} Stretches
 */
function buildStretchesFromJunctions(junctions) {
  return buildStretches(junctions);
}

/**
 * Generate configurations from a Repository.
 * @param {Repository} repo - BP Repository
 * @returns {Array<Object>} Array of Configuration objects
 */
function generateConfigs(repo) {
  const configs = [];
  for (const config of configGenerator(repo)) {
    if (config.$pattern) {
      configs.push(config);
    }
  }
  return configs;
}

/**
 * Trace contours for a configuration.
 * @param {Object} config - Configuration
 * @returns {Array<Array<{x: number, y: number}>>}
 */
function traceConfigContours(config) {
  // Set expansion units for contour tracing (needed by State.$config)
  State.$config = DEFAULT_UNITS;
  return traceContour(config);
}

/**
 * Assign M/V to edges based on contour tracing.
 * @param {Object} config - Configuration
 * @param {Array<Array<{x: number, y: number}>>} contours - Contour paths
 * @returns {Array<{p1: {x: number, y: number}, p2: {x: number, y: number}, assignment: string}>}
 */
function assignMV(config, contours) {
  const edges = [];
  for (const contour of contours) {
    for (let i = 0; i < contour.length; i++) {
      const j = (i + 1) % contour.length;
      edges.push({
        p1: contour[i],
        p2: contour[j],
        assignment: 'B', // Boundary default
      });
    }
  }

  // Add internal edges from configuration
  for (const edge of config.$edges || []) {
    edges.push({
      p1: edge.c[0],
      p2: edge.c[1],
      assignment: edge.$m || 'U',
    });
  }

  return edges;
}

/**
 * Full BP pipeline: tree → config → contour → trace → MV → FOLD JSON.
 * @param {Array<{x: number, y: number}>} positions - Flap positions
 * @param {Array<{n1: number, n2: number, length: number}>} edges - Tree edges
 * @param {Object} options - Pipeline options
 * @returns {Object} Pipeline result
 */
function runPipeline(positions, edges, options = {}) {
  // Step 0: Reset State
  resetState();

  // Step 1: Build tree
  const tree = buildTreeFromPositions(positions, edges);

  // Step 2: Compute junctions
  const junctions = computeJunctions(tree);
  const validJunctions = junctions.filter((j) => j.$valid);

  // Step 3: Build stretches
  const stretches = buildStretchesFromJunctions(validJunctions);

  // Step 4: Process each stretch
  const allConfigs = [];
  for (const st of stretches) {
    const repo = new Repository(st.junctions, tree);
    repo.$complete();
    for (const config of repo.$configurations) {
      allConfigs.push(config);
    }
  }

  if (allConfigs.length === 0) {
    return {
      error: 'No valid configurations found',
      positions,
      edges,
    };
  }

  // Step 5: For first config, set $parts and trace contours
  const config = allConfigs[0];

  // Set $parts from tree leaves. In BP Studio, $parts groups leaves by
  // gadget assignment. For our single-stretch case, all tree leaves
  // (nodes with no children) belong to one Part.
  // Each leaf needs: id, $node (reference to tree node), $gadget (Point),
  // $dist, $AABB, and optionally $edges for FOLD conversion.
  function getTreeLeaves(node, leaves = []) {
    if (!node.children || node.children.length === 0) {
      leaves.push(node);
    } else {
      for (const c of node.children) getTreeLeaves(c, leaves);
    }
    return leaves;
  }

  const treeLeafNodes = getTreeLeaves(tree.root).filter((n) => n.id !== 0); // exclude root/base
  config.$parts = [
    {
      $leaves: treeLeafNodes.map((node) => ({
        id: node.id,
        $node: node,
        $gadget: { x: 0, y: 0 }, // Placeholder; $gadget is set by layout phase
        $dist: node.$dist,
        $AABB: node.$AABB,
        $edges: [], // Placeholder for edge assignments
      })),
    },
  ];

  // Set $leaves on each tree node (for traceLeafContour's covers check).
  // In BP Studio, node.$leaves = all flap-leaf descendants of the node.
  // We compute this bottom-up.
  function setLeaves(node) {
    if (!node.children || node.children.length === 0) {
      node.$leaves = [node.id];
      return new Set([node.id]);
    }
    const leaves = new Set();
    for (const c of node.children) {
      for (const id of setLeaves(c)) leaves.add(id);
    }
    node.$leaves = [...leaves];
    return leaves;
  }
  setLeaves(tree.root);

  const contours = traceConfigContours(config);
  const mvEdges = assignMV(config, contours);

  // Step 6: Build FOLD JSON
  // Collect all contour points for vertices
  const vertexSet = new Map();
  const vertices_coords = [];
  const addVertex = (p) => {
    const key = p.x.toFixed(2) + ',' + p.y.toFixed(2);
    if (!vertexSet.has(key)) {
      vertexSet.set(key, vertices_coords.length);
      vertices_coords.push({ x: p.x, y: p.y });
    }
    return vertexSet.get(key);
  };

  const edges_vertices = [];
  const edges_assignment = [];
  for (const contour of contours) {
    for (let i = 0; i < contour.length; i++) {
      const j = (i + 1) % contour.length;
      const idx1 = addVertex(contour[i]);
      const idx2 = addVertex(contour[j]);
      edges_vertices.push([idx1, idx2]);
      edges_assignment.push({
        assignment: 'B', // Boundary default
      });
    }
  }

  // Add internal edges from configuration
  for (const edge of config.$edges || []) {
    const idx1 = addVertex(edge.c[0]);
    const idx2 = addVertex(edge.c[1]);
    edges_vertices.push([idx1, idx2]);
    edges_assignment.push({
      assignment: edge.$m || 'U',
    });
  }

  const foldData = {
    ...config.$pattern,
    vertices_coords,
    edges_vertices,
    edges_assignment,
    _metadata: {
      source: 'bp-pipeline',
      positions: positions.length,
      treeEdges: edges.length,
      junctions: validJunctions.length,
      stretches: stretches.length,
      configsFound: allConfigs.length,
      contoursFound: contours.length,
      edgesAssigned: mvEdges.length,
    },
  };

  return foldData;
}

module.exports = {
  buildTreeFromPositions,
  computeJunctions,
  buildStretchesFromJunctions,
  generateConfigs,
  traceConfigContours,
  assignMV,
  runPipeline,
  DEFAULT_UNITS,
};
