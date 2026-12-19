'use strict';

/**
 * Port of BP Studio's Tree / TreeNode / AABB (simplified, no incremental heaps).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/context/{tree,treeNode,treeUtils}.ts + aabb/aabb.ts (MIT)
 *
 * A tree node is a joint; a leaf node additionally carries a flap rectangle
 * (x, y, width, height), whose four sides become its AABB:
 *   top = y + height, right = x + width, bottom = y, left = x
 * `$length` = length of the parent edge; `$dist` = distance to root;
 * `$height` = branch height below the node (0 for a leaf, 1 + max child height).
 */

class AABB {
  constructor() {
    this.$margin = 0;
    this.$value = [0, 0, 0, 0];
    this.$points = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ];
  }

  $setMargin(m) {
    this.$margin = m;
  }

  /** @param {number[]} v [top, right, bottom, left] */
  $update(top, right, bottom, left) {
    this.$value = [top, right, bottom, left];
    this.$points = [
      { x: right, y: top },
      { x: left, y: top },
      { x: left, y: bottom },
      { x: right, y: bottom },
    ];
  }

  /** Values without margin: [top, right, bottom, left] */
  $toValues() { return this.$value.slice(); }
}

class BPNode {
  constructor(id, parent, length) {
    this.id = id;
    this.parent = parent || null;
    this.children = [];
    this.$length = length || 0;
    this.$dist = parent ? parent.$dist + this.$length : 0;
    this.$height = 0;
    this.$AABB = new AABB();
    this.$AABB.$setMargin(this.$length);
  }

  get $isLeaf() { return this.children.length === 0; }

  /** Set the flap rectangle (BP: TreeNode.$setFlap). */
  $setFlap(flap) {
    this.$AABB.$update(
      flap.y + flap.height,
      flap.x + flap.width,
      flap.y,
      flap.x
    );
  }
}

/**
 * Build a tree from `edges` [{n1,n2,length}] and optional `flaps`
 * [{id,x,y,width,height}]. Node ids are the numbers in the edges.
 * The root defaults to node 0 (BP Studio's tests use n1:0).
 * Returns { nodes: Map<id,BPNode>, root }.
 */
function buildTree(edges, flaps = [], rootId = 0) {
  const map = new Map();
  const getNode = (id) => {
    if (!map.has(id)) map.set(id, new BPNode(id));
    return map.get(id);
  };
  const adj = new Map(); // id -> [{id, length}]
  for (const e of edges) {
    getNode(e.n1);
    getNode(e.n2);
    if (!adj.has(e.n1)) adj.set(e.n1, []);
    if (!adj.has(e.n2)) adj.set(e.n2, []);
    adj.get(e.n1).push({ id: e.n2, length: e.length });
    adj.get(e.n2).push({ id: e.n1, length: e.length });
  }
  if (!map.has(rootId)) rootId = map.keys().next().value;

  const root = map.get(rootId);
  const queue = [root];
  const seen = new Set([rootId]);
  while (queue.length) {
    const cur = queue.shift();
    for (const nb of adj.get(cur.id) || []) {
      if (seen.has(nb.id)) continue;
      seen.add(nb.id);
      const child = map.get(nb.id);
      child.parent = cur;
      child.$length = nb.length;
      child.$dist = cur.$dist + nb.length;
      child.$AABB.$setMargin(nb.length);
      cur.children.push(child);
      queue.push(child);
    }
  }
  if (seen.size !== map.size) {
    throw new Error(`buildTree: ${map.size - seen.size} node(s) unreachable from root ${rootId}`);
  }

  for (const f of flaps) {
    const n = map.get(f.id);
    if (n) n.$setFlap(f);
  }

  // heights (post-order): 0 for leaf, 1 + max child height
  const computeHeight = (n) => {
    let h = 0;
    for (const c of n.children) h = Math.max(h, 1 + computeHeight(c));
    n.$height = h;
    return h;
  };
  computeHeight(root);

  return { nodes: map, root };
}

/** Structural distance between two nodes given their LCA. */
function dist(a, b, lca) {
  return a.$dist + b.$dist - 2 * lca.$dist;
}

/** LCA of two nodes (as in BP Studio treeUtils.getLCA). */
function getLCA(n1, n2) {
  while (n1 !== n2) {
    if (n1.$dist >= n2.$dist) n1 = n1.parent;
    if (n2.$dist > n1.$dist) n2 = n2.parent;
  }
  return n1;
}

/**
 * BP NodeSet.$distTriple: given three leaf ids, distances from each to their
 * branching node (derived from pairwise tree distances).
 */
function distTriple(tree, i1, i2, i3) {
  const n1 = tree.nodes.get(i1);
  const n2 = tree.nodes.get(i2);
  const n3 = tree.nodes.get(i3);
  const d12 = dist(n1, n2, getLCA(n1, n2));
  const d13 = dist(n1, n3, getLCA(n1, n3));
  const d23 = dist(n2, n3, getLCA(n2, n3));
  const total = (d12 + d13 + d23) / 2;
  return {
    d1: total - d23,
    d2: total - d13,
    d3: total - d12,
  };
}

module.exports = { AABB, BPNode, buildTree, dist, getLCA, distTriple };
