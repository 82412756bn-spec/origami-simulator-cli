// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's NodeSet.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/nodeSet.ts (MIT)
 *
 * Ported: the constructor ($leaves / $nodes / $quadrantCoverage / _lcaMap),
 *         $distTriple, _dist, _lca, getLeaves.
 * Not ported: $compare — app-level diff tracking via State.$lengthChanged,
 *         used only by the interactive update pipeline, not by the contour
 *         chain (documented deviation).
 *
 * Deviations from BP (all documented):
 * - The tree is passed explicitly (BP reads State.m.$tree); nodes use our
 *   BPNode fields (.parent instead of $parent, same semantics).
 * - IntDoubleMap is inlined as a symmetric bit-packed Map. BP's getKey
 *   normalizes the pair (min << 16 | max, MAX = 65535); its key-chain
 *   structure is a performance optimization NodeSet never uses.
 * - $leaves is always sorted (BP sorts only under #if DEBUG). Result-
 *   invariant: heap pops are ordered by $dist, and coverage/$nodes/lcaMap
 *   are order-independent (getKey is symmetric).
 * - _lca keeps BP's lcaMap-with-leaf-fallback (NOT tree.js getLCA): the
 *   two agree on results, BP's NodeSet uses the lcaMap path, so this port
 *   mirrors it for fidelity.
 */

const { BinaryHeap } = require('./binaryHeap');
const { dist } = require('./tree');

const SHIFT = 16;
const MAX = (1 << SHIFT) - 1;

/** BP IntDoubleMap pair key (intDoubleMap.ts getKey: order-normalized). */
function getKey(key1, key2) {
  return key1 < key2 ? (key1 << SHIFT) | key2 : (key2 << SHIFT) | key1;
}

function checkKey(key) {
  return Number.isInteger(key) && key >= 0 && key <= MAX;
}

/** Minimal symmetric IntDoubleMap (same get/set semantics as BP's). */
class IntDoubleMap {
  constructor() {
    this._map = new Map();
  }
  set(key1, key2, value) {
    if (!checkKey(key1) || !checkKey(key2)) throw new Error('Invalid index');
    this._map.set(getKey(key1, key2), value);
    return this;
  }
  get(key1, key2) {
    return this._map.get(getKey(key1, key2));
  }
}

/** BP treeNode.ts maxDistComparator: largest $dist pops first. */
const maxDistComparator = (a, b) => b.$dist - a.$dist;
const minComparator = (a, b) => a - b;

function getOrSetEmptyArray(map, key, onInsert) {
  let arr = map.get(key);
  if (!arr) {
    arr = [];
    map.set(key, arr);
    if (onInsert) onInsert();
  }
  return arr;
}

/**
 * BP getLeaves: unique flap ids from the junctions. Consumes JSON junctions
 * (c[0].e / c[2].e) instead of ValidJunction instances ($a.id / $b.id) —
 * the same ids.
 */
function getLeaves(junctions) {
  const leafSet = new Set();
  for (const j of junctions) {
    leafSet.add(j.c[0].e);
    leafSet.add(j.c[2].e);
  }
  return Array.from(leafSet).sort(minComparator);
}

class NodeSet {
  /**
   * @param {object[]} junctions oriented JSON junctions
   * @param {Map<number, object>} quadrants code (flap<<2|q) → quadrant
   *        (BP: ReadonlyMap<QuadrantCode, Quadrant>; ours: makeQuadrant
   *        objects with $flap = tree node)
   * @param {object} tree buildTree result (nodes with $dist/.parent/$AABB)
   */
  constructor(junctions, quadrants, tree) {
    this._tree = tree;
    this.$leaves = getLeaves(junctions);

    const heap = new BinaryHeap(maxDistComparator);
    const coverage = new Map();
    const numQuadrants = quadrants.size;
    for (const id of this.$leaves) {
      const leaf = tree.nodes.get(id);
      heap.$insert(leaf);
      const covered = [];
      for (let q = 0; q < 4; q++) {
        const quadrant = quadrants.get((leaf.id << 2) | q);
        if (quadrant) covered.push(quadrant);
      }
      coverage.set(leaf, covered);
    }

    const nodes = [];
    if (junctions.length > 1) this._lcaMap = new IntDoubleMap();
    while (!heap.$isEmpty) {
      const node = heap.$pop();
      const coveredQuadrants = coverage.get(node);

      // Stop processing if we've covered everything
      // (i.e. reached the LCA of all relevant leaves)
      if (coveredQuadrants.length === numQuadrants) {
        coverage.delete(node);
        continue;
      }

      nodes.push(node.id);
      const parent = node.parent;
      if (!parent) continue;
      const parentCoverage = getOrSetEmptyArray(
        coverage,
        parent,
        () => heap.$insert(parent)
      );
      if (this._lcaMap && parentCoverage.length) {
        for (const A of parentCoverage) {
          for (const B of coveredQuadrants) {
            this._lcaMap.set(A.$flap.id, B.$flap.id, parent);
          }
        }
      }
      parentCoverage.push(...coveredQuadrants);
    }

    nodes.sort(minComparator);
    this.$quadrantCoverage = coverage;
    this.$nodes = nodes;
  }

  /**
   * BP NodeSet.$distTriple: given three flap ids, the distances from each
   * of them to their branching node.
   */
  $distTriple(i1, i2, i3) {
    const n1 = this._tree.nodes.get(i1);
    const n2 = this._tree.nodes.get(i2);
    const n3 = this._tree.nodes.get(i3);
    const d12 = this._dist(n1, n2);
    const d13 = this._dist(n1, n3);
    const d23 = this._dist(n2, n3);
    const total = (d12 + d13 + d23) / 2;
    return {
      d1: total - d23,
      d2: total - d13,
      d3: total - d12,
    };
  }

  _dist(a, b) {
    return dist(a, b, this._lca(a, b));
  }

  _lca(a, b) {
    const lcaMap = this._lcaMap;
    let lca = lcaMap.get(a.id, b.id);
    if (!lca) {
      // Otherwise, it suffices to pick a leaf covered by each
      // of the given nodes and lookup the LCA of the leaves.
      const aLeaf = this.$quadrantCoverage.get(a)[0].$flap.id;
      const bLeaf = this.$quadrantCoverage.get(b)[0].$flap.id;
      lca = lcaMap.get(aLeaf, bLeaf);
      lcaMap.set(a.id, b.id, lca);
    }
    return lca;
  }
}

module.exports = { NodeSet, IntDoubleMap, getKey, getLeaves };