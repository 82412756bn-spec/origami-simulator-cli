// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's split-join helpers (searchUtils/splitJoin.ts).
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 */

const CornerType = {
  socket: 0,
  internal: 1,
  side: 2,
  intersection: 3,
  flap: 4,
  coincide: 5,
};
const quadrantNumber = 4;

function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

function cover(o1, o2) {
  return o1.ox >= o2.ox && o1.oy >= o2.oy;
}

function toSplitItems(item, nodeId) {
  return item.configs.map((config) => toSplitItem(config, nodeId, item.oppositeNodeId));
}

function toSplitItem(config, nodeId, oppositeNodeId) {
  const partitions = config.$rawPartitions || config._rawPartitions;
  const overlaps = partitions.map((p) => p.overlaps[0]);
  if (partitions.length === 1) {
    return { overlap: forJoining(overlaps[0]), oppositeNodeId };
  }
  const isHorizontal = overlaps[0].ox === overlaps[1].ox;

  const p = partitions.find((partition) => {
    const overlap = partition.overlaps[0];
    return overlap.c[0].e === nodeId || overlap.c[2].e === nodeId;
  });
  const remainingPartition = partitions.find((partition) => partition !== p);
  const overlap = forJoining(p.overlaps[0]);
  return {
    overlap,
    oppositeNodeId,
    split: { remainingPartition, isHorizontal },
  };
}

/** The overlap to be joined: gadget strategy must be dropped */
function forJoining(overlap) {
  const result = { ...overlap };
  delete result.gadget;
  return result;
}

function isRelayedOntoJoin(item, against) {
  if (!item.split) return false;
  const itemIsTaller = item.overlap.oy > against.overlap.oy;
  return itemIsTaller !== item.split.isHorizontal;
}

function getExposedPart(item, against, join) {
  if (!item.split) return undefined;
  const isHorizontal = item.split.isHorizontal;
  const result = clone(item.split.remainingPartition);
  if (isRelayedOntoJoin(item, against)) {
    if (isHorizontal) {
      result.overlaps[0].ox -= against.overlap.ox;
    } else {
      result.overlaps[0].oy -= against.overlap.oy;
    }
    for (const i of [0, 1]) {
      const overlap = join.overlaps[i];
      for (let q = 0; q < quadrantNumber; q++) {
        if (overlap.c[q].type === CornerType.intersection) {
          const overlapIsSelf = overlap.parent === item.overlap.parent;
          replaceIntersectionCorner(
            result.overlaps[0],
            overlap,
            q,
            overlapIsSelf ? overlap.id : join.overlaps[1 - i].id,
            against.oppositeNodeId
          );
        }
      }
    }
  }
  return result;
}

function replaceIntersectionCorner(from, to, q, socketOverlapId, againstFlapId) {
  const overlapIsSelf = socketOverlapId === to.id;
  const target = to.c[q];
  const q_ = overlapIsSelf ? q : quadrantNumber - q;
  const source = from.c[q_];
  source.type = CornerType.intersection;
  if (overlapIsSelf) {
    source.e = target.e;
  } else {
    source.e = againstFlapId;
  }
  target.type = CornerType.socket;
  target.e = from.id;
  for (const [i, c] of from.c.entries()) {
    if (c.type === CornerType.internal && c.e === socketOverlapId) {
      target.q = i;
      c.e = to.id;
      c.q = q;
    }
  }
}

module.exports = {
  cover,
  toSplitItems,
  toSplitItem,
  forJoining,
  isRelayedOntoJoin,
  getExposedPart,
  replaceIntersectionCorner,
};
