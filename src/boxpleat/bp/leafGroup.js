// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's leaf-set grouping for raw contour mode.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/contour/leafGroup.ts (MIT)
 */

const { State } = require('./state');
const { ListUnionFind } = require('./sweep/aaUnion');

/**
 * The NodeSets to be grouped in raw mode, namely those with missing
 * critical corners, together with those sharing leaves (inside the node) with
 * them, recursively. Even if a NodeSet has no missing corners, it must still
 * be traced on the same piece, which would otherwise be broken by taking out
 * its shared leaves.
 *
 * @param {object[]} initial The NodeSets with missing critical corners.
 * @param {object[]} candidates All NodeSets involving the node.
 * @param {Set} inside The leaves (ids) of the node.
 */
function collectNodeSets(initial, candidates, inside) {
  const result = new Set(initial);
  const leaves = new Set();
  const addLeaves = (nodeSet) => {
    for (const id of nodeSet.$leaves) if (inside.has(id)) leaves.add(id);
  };
  result.forEach(addLeaves);
  let found = true;
  while (found) {
    found = false;
    for (const nodeSet of candidates) {
      if (result.has(nodeSet)) continue;
      if (!nodeSet.$leaves.some((id) => leaves.has(id))) continue;
      result.add(nodeSet);
      addLeaves(nodeSet);
      found = true;
    }
  }
  return [...result];
}

/**
 * Ideally, we want to have as few raw contours as possible to reduce the
 * cost of processing them, so we would like to group all leaves belonging to
 * the same NodeSet. However, in some cases a single leaf could belong to more
 * than one NodeSet. For such "shared leaf", the pieces of the NodeSets must
 * be split by the quadrants of the leaf (see createQuadrantGroups),
 * otherwise generated pattern contours could be blocked by the rough contours
 * from other raw contours.
 *
 * In this subroutine, we identify those leaves that are shared by more than
 * one NodeSet, and mark the corresponding LeafSet.hasOverlapping.
 */
function createLeafSets(nodeSets, remainingLeaves) {
  const leafSets = nodeSets.map((nodeSet) => {
    const leafSet = nodeSet.$leaves.filter((id) => remainingLeaves.has(id));
    leafSet.nodeSet = nodeSet;
    return leafSet;
  });
  const leafMap = new Map();
  for (const leafSet of leafSets) {
    for (const id of leafSet) {
      remainingLeaves.delete(id);
      if (leafMap.has(id)) {
        // Found overlapping. Note that we keep checking the rest of the
        // leaves, as they could also be shared with other LeafSets.
        leafMap.get(id).hasOverlapping = true;
        leafSet.hasOverlapping = true;
      } else {
        leafMap.set(id, leafSet);
      }
    }
  }
  return leafSets;
}

/**
 * In raw mode, separate the remaining leaves with invalid junctions against
 * the flaps outside the node from the rest, and returns them in groups.
 *
 * Otherwise, such a leaf could enlarge the piece of the rest beyond the
 * hinges of the patterns of other leaves in the same piece, and the pattern
 * contours extended in raw mode (see Trace._giveUp) would cut off the
 * enlarged part, which is not covered by anything else.
 *
 * The leaves of the same repos (with patterns) are grouped together, so that
 * each repo is still traced on the same piece. Like the rest, these leaves do
 * not involve missing critical corners, so neither breaking up nor the shapes
 * of the quadrants are needed.
 *
 * @param {number[]} leaves All leaves (ids) of the node.
 * @param {Set} remainingLeaves The remaining leaves, from which the grouped
 *   leaves will be removed.
 * @returns {number[][]} The grouped leaves (also removed from
 *   remainingLeaves).
 */
function extractInvalidGroups(leaves, remainingLeaves) {
  const inside = new Set(leaves);
  const invalidLeaves = new Set();
  for (const junction of State.$junctions.values()) {
    if (junction.$valid) continue;
    const a = junction.$a.id;
    const b = junction.$b.id;
    if (remainingLeaves.has(a) && !inside.has(b)) invalidLeaves.add(a);
    if (remainingLeaves.has(b) && !inside.has(a)) invalidLeaves.add(b);
  }
  if (invalidLeaves.size === 0) return [];

  const unionFind = new ListUnionFind(remainingLeaves.size);
  for (const id of remainingLeaves) unionFind.$add(id);
  for (const stretch of State.$stretches.values()) {
    const repo = stretch.$repo;
    if (!repo.$pattern) continue;
    const ids = repo.$nodeSet.$leaves.filter((l) => remainingLeaves.has(l));
    for (let i = 1; i < ids.length; i++) unionFind.$union(ids[0], ids[i]);
  }

  const groups = unionFind
    .$list()
    .filter((group) => group.some((id) => invalidLeaves.has(id)));
  for (const group of groups) {
    for (const id of group) remainingLeaves.delete(id);
  }
  return groups;
}

module.exports = { collectNodeSets, createLeafSets, extractInvalidGroups };