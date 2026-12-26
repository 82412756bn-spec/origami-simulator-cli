// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's junction enumeration (junctionTask) + the joint grouping
 * / preconditions check from GeneralConfigGeneratorContext.
 * Source:
 *   src/core/design/tasks/junction.ts
 *   src/core/design/context/aabb/aabb.ts ($intersects)
 *   src/core/design/layout/generators/generalConfigGeneratorContext.ts
 *   (MIT)
 *
 * `computeJunctions(tree)` finds all leaf pairs (a, b) whose AABB "collide"
 * (AABB.$intersects with gap = dist(a, b, lca)) and calls createJunction.
 *
 * `jointsFromJunctions(junctions)` groups junctions by quadrant code
 * (nodeId + quadrant) — joints with >1 junction.
 */

const { createJunction } = require('./junction');
const { dist, getLCA } = require('./tree');
const { getQuadrant } = require('./direction');

/** BP AABB.$intersects (uses $base only) */
function aabbIntersects(aBase, bBase, gap) {
  // [top, right, bottom, left]
  return (
    aBase[3] - gap < bBase[1] &&
    aBase[1] + gap > bBase[3] &&
    aBase[0] + gap > bBase[2] &&
    aBase[2] - gap < bBase[0]
  );
}

/**
 * Fill node.$base (AABB sides without margin; for internal nodes = union of
 * children's keyed sides) and node.$key (base ± margin).
 * Margin sign: top/right +m, bottom/left -m.
 */
function computeAABB(tree) {
  const walk = (n) => {
    let base;
    if (n.children.length === 0) {
      base = n.$AABB.$toValues();
    } else {
      const keys = n.children.map(walk);
      base = [
        Math.max(...keys.map((k) => k[0])),
        Math.max(...keys.map((k) => k[1])),
        Math.min(...keys.map((k) => k[2])),
        Math.min(...keys.map((k) => k[3])),
      ];
    }
    // BP AABBSide.$margin is public per side; the top side carries +m
    // (BP AABB.$setMargin: top/right +m, bottom/left -m — same convention
    // as the old scalar-margin computation below).
    const m = n.$AABB._sides[0].$margin;
    n.$base = base;
    n.$key = [base[0] + m, base[1] + m, base[2] - m, base[3] - m];
    return n.$key;
  };
  walk(tree.root);
}

/** All leaf pairs (a,b) with a valid AABB collision -> junctions */
function computeJunctions(tree) {
  computeAABB(tree);
  const leaves = [];
  for (const n of tree.nodes.values()) if (n.$isLeaf) leaves.push(n);
  const out = [];
  for (let i = 0; i < leaves.length; i++) {
    for (let j = i + 1; j < leaves.length; j++) {
      const a = leaves[i];
      const b = leaves[j];
      const lca = getLCA(a, b);
      const gap = dist(a, b, lca);
      if (!aabbIntersects(a.$base, b.$base, gap)) continue;
      out.push(createJunction(a, b, lca));
    }
  }
  return out;
}

/**
 * Group junctions by quadrant code (nodeId + quadrant), following
 * GeneralConfigGeneratorContext's `junctionMap`.
 * Returns { joints: [{nodeId, q, items:[junctionIndex...]}], maxRank }.
 */
function jointsFromJunctions(junctions) {
  const map = new Map();
  junctions.forEach((j, i) => {
    const q1 = getQuadrant(j.$q1);
    const c1 = { e: j.$a.id, q: q1 };
    const c2 = { e: j.$b.id, q: (q1 + 2) % 4 };
    for (const c of [c1, c2]) {
      const key = `${c.e}:${c.q}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(i);
    }
  });
  const joints = [];
  for (const [key, junctionIndices] of map) {
    if (junctionIndices.length > 1) {
      const [nodeId, q] = key.split(':').map(Number);
      joints.push({ nodeId, q, items: junctionIndices });
    }
  }
  const maxRank = joints.reduce((s, j) => s + (j.items.length - 1), 0);
  return { joints, maxRank };
}

/**
 * BP GeneralConfigGeneratorContext.$checkPreconditions (partial: findBridge
 * is not ported, so 2-joint case returns false).
 */
function checkPreconditions(joints) {
  if (joints.length > 2) return false;
  const sizes = joints.map((j) => j.items.length);
  if (sizes.some((n) => n !== 2 && n !== 3)) return false;
  return joints.length === 1; // 2-joint case requires findBridge (not ported)
}

module.exports = { aabbIntersects, computeAABB, computeJunctions, jointsFromJunctions, checkPreconditions };
