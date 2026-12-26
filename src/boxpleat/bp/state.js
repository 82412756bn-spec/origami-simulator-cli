// @ts-nocheck
'use strict';

/**
 * Lightweight port of BP's State service registry (core/service/state.ts).
 *
 * BP's State is a global service locator holding Repository, Device,
 * stretch/junction registries, the design tree, tasks, etc. Only the parts
 * consumed by the contour layer are provided here:
 *
 *   State.$junctions         Map<NodeId, Junction>
 *   State.$stretches         Map<string, Stretch>
 *   State.m.$tree.$nodes     object map NodeId -> ITreeNode
 *
 * The call style matches BP (`State.$junctions.values()` etc.), so the
 * contour ports stay isomorphic to the BP sources and can be swapped to a
 * full State implementation later without touching them. Tests / callers
 * populate these collections directly.
 */

const State = {
  $junctions: new Map(),
  $stretches: new Map(),
  m: { $tree: { $nodes: {} } },
};

/** Clear all registries (BP State.reset equivalent, partial). */
function resetState() {
  State.$junctions.clear();
  State.$stretches.clear();
  State.m.$tree.$nodes = {};
}

module.exports = { State, resetState };