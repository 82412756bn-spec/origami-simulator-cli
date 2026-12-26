// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's span-bound pruning (generators/spanBound.ts).
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 */

const { Gadget, AddOn } = require('./gadget');

const CornerType = {
  socket: 0, internal: 1, side: 2, intersection: 3, flap: 4, coincide: 5,
};
const convertIndex = (c) => -c - 1;
const opposite = (d) => (d + 2) % 4;

const gadgetCache = new WeakMap();

function getGadget(device, index) {
  const data = device.gadgets[index];
  let gadget = gadgetCache.get(data);
  if (!gadget) {
    gadget = new Gadget(data);
    gadgetCache.set(data, gadget);
  }
  return gadget;
}

function getDeviceRegions(device) {
  const gadgets = device.gadgets.map((_, i) => getGadget(device, i));
  const addOns = (device.addOns || []).map((a) => new AddOn(a));
  return [
    ...gadgets.map((g) => g.$contour),
    ...addOns.map((a) => a.$shape.contour),
  ];
}

function createSlackTerm(from, to, mutual) {
  const { k: k1, q: q1 } = from;
  const { k: k2, q: q2 } = to;
  const cache = new WeakMap();
  const getSlack = (own, target) => {
    const g1 = getGadget(own, k1);
    const g2 = getGadget(target, k2);
    const slack = Math.floor(g1.$slack[q1]);
    if (mutual) {
      const tx1 = g1.widthSpan + g2.rx(q1, q2);
      const tx2 = g2.widthSpan + g1.rx(2 - q1, opposite(q2));
      return Math.max(tx2 - tx1, slack, 0);
    }
    const g1Contour = g1.$contour;
    const companions = getDeviceRegions(own).filter((c) => c !== g1Contour);
    const obstacles = getDeviceRegions(target);
    const added = g1.$getConnectionSlack(g2, q1, q2, obstacles, companions);
    return Math.floor(g1.$slack[q1] + added);
  };
  return {
    partitions: [from.p, to.p],
    value: ([own, target]) => {
      let map = cache.get(own);
      if (!map) {
        map = new WeakMap();
        cache.set(own, map);
      }
      let slack = map.get(target);
      if (slack === undefined) {
        slack = getSlack(own, target);
        map.set(target, slack);
      }
      return slack;
    },
  };
}

function getTerms(config, start) {
  const overlaps = config.$overlaps;
  const locate = (index) => config.overlapMap.get(convertIndex(index));
  const [p, k] = locate(start);
  const terms = [{
    partitions: [p],
    value: ([device]) => getGadget(device, k).widthSpan,
  }];
  for (const q of [0, 2]) {
    let index = start;
    const visited = new Set([index]);
    while (true) {
      const corner = overlaps[index].c[q];
      if (corner.type === CornerType.flap) break;
      const next = convertIndex(corner.e);
      if (visited.has(next)) break;
      visited.add(next);
      if (corner.type === CornerType.internal) {
        const [p1, k1] = locate(index);
        const [p2, k2] = locate(next);
        const q2 = corner.q;
        const back = overlaps[next].c[2 - q];
        const mutual = back.type === CornerType.internal && back.e === convertIndex(index);
        terms.push(createSlackTerm({ p: p1, k: k1, q }, { p: p2, k: k2, q: q2 }, mutual));
        terms.push({
          partitions: [p2],
          value: ([device]) => getGadget(device, k2).rx(q, q2),
        });
      }
      index = next;
    }
  }
  return terms;
}

/** BP createSpanBounds */
function createSpanBounds(config) {
  const overlaps = config.$overlaps;
  const junctions = config.repo.junctions;
  const bounds = config.$partitions.map(() => []);
  if (junctions.length === 1 && overlaps.length === 1) return bounds;
  const indices = config.$singleMode ? [overlaps[0].parent] : junctions.map((_, i) => i);
  for (const j of indices) {
    const start = overlaps.findIndex((o) => o.parent === j);
    if (start < 0) continue;
    const terms = getTerms(config, start);
    const last = Math.max(...terms.flatMap((t) => t.partitions));
    bounds[last].push({ sx: junctions[j].sx, terms });
  }
  return bounds;
}

/** BP checkSpanBounds */
function checkSpanBounds(bounds, depth, devices) {
  for (const chain of bounds[depth] || []) {
    let span = 0;
    for (const term of chain.terms) {
      span += term.value(term.partitions.map((p) => devices[p]));
    }
    if (span > chain.sx) return false;
  }
  return true;
}

module.exports = { createSpanBounds, checkSpanBounds };
