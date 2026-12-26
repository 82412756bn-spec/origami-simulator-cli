// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's jointPositioner (multi-device pattern positioning).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/pattern/positioners/jointPositioner.ts (MIT)
 */

const { Point, Vector } = require('./geometry');

const CornerType = {
  socket: 0, internal: 1, side: 2, intersection: 3, flap: 4, coincide: 5,
};
const Direction = { UR: 0, UL: 1, LL: 2, LR: 3 };
const opposite = (d) => (d + 2) % 4;
const convertIndex = (code) => -code - 1;
const makeQuadrantCode = (id, q) => (id << 2) | q;

/** QV: quadrant vector for each direction (quadrant.ts) */
const QV = [
  new Vector(1, 1),
  new Vector(-1, 1),
  new Vector(-1, -1),
  new Vector(1, -1),
];

/** The quadrants shared by more than one junction (the joints). */
function getJointCodes(junctions) {
  const counts = new Map();
  for (const j of junctions) {
    for (const c of [j.c[0], j.c[2]]) {
      const code = makeQuadrantCode(c.e, c.q);
      counts.set(code, (counts.get(code) || 0) + 1);
    }
  }
  return new Set([...counts].filter(([, n]) => n > 1).map(([code]) => code));
}

function jointPositioner(context) {
  const jointCodes = getJointCodes(context.junctions);
  const getRootCorners = (device) =>
    [Direction.UR, Direction.LL].filter((s) =>
      device.$partition.$overlaps.some((o) => {
        const c = context.junctions[o.parent].c[s];
        return o.c[s].type === CornerType.flap &&
          jointCodes.has(makeQuadrantCode(c.e, c.q));
      })
    );

  const relays = [];
  for (const device of context.devices) {
    const corners = getRootCorners(device);
    if (corners.length > 1) return false;
    if (corners.length === 1) {
      pushTowardsJoint(context, device, corners[0]);
      continue;
    }
    if (!checkDeltaRay(context, device)) return false;
    const relay = measure(context, device);
    if (!relay) return false;
    relays.push(relay);
  }
  pushOutwards(relays);
  return true;
}

function pushTowardsJoint(context, device, s) {
  if (s === Direction.UR) return;
  const j = context.$getJunctions(device)[0];
  const gadget = device.$gadgets[0];
  device.$offset = j.sx - context.$getSpan(gadget, Direction.UR) - gadget.widthSpan;
}

function getConnection(device) {
  const overlap = device.$partition.$overlaps[0];
  const q = overlap.c[0].type === CornerType.internal ? Direction.UR : Direction.LL;
  return { overlap, q };
}

function measure(context, device) {
  const { overlap, q } = getConnection(device);
  const corner = overlap.c[q];
  const index = convertIndex(corner.e);
  const targetGadget = context.gadgets[index];
  const targetSlack = targetGadget.$slack[corner.q];
  const target = context.devices.find((d) => d.$gadgets.includes(targetGadget));

  const junctions = context.$getJunctions(device);
  const rooms = device.$gadgets.map((gadget, i) =>
    junctions[i].sx - context.$getSpan(gadget, q) -
    context.$getSpan(gadget, opposite(q), true) -
    gadget.widthSpan
  );
  const room = Math.min(...rooms);

  const gadget = device.$gadgets[0];
  const slack = Math.floor(gadget.$slack[q]);
  if (room + targetSlack < slack) return null;
  const bridge = overlap.c[opposite(q)].type === CornerType.internal;
  return { device, target, q, rooms, room, targetSlack, slack, bridge };
}

function pushOutwards(relays) {
  const getParent = (relay) => relays.find((r) => r.device === relay.target);
  const depth = (relay) => {
    const parent = getParent(relay);
    return parent ? depth(parent) + 1 : 0;
  };
  const sorted = relays.concat().sort((a, b) => depth(b) - depth(a));
  for (const relay of sorted) {
    const parent = getParent(relay);
    if (parent) parent.room = Math.min(parent.room, relay.room);
  }

  for (const relay of relays) {
    const { device, q, rooms, room, targetSlack } = relay;
    if (q === Direction.UR) {
      const parent = getParent(relay);
      const parentRoom = parent ? parent.room : 0;
      const outer = room - parentRoom + targetSlack;
      device.$offset = relay.bridge ? Math.floor((relay.slack + outer) / 2) : outer;
    } else {
      device.$offset = rooms[0] - room;
    }
  }
}

function checkDeltaRay(context, device) {
  const { overlap, q } = getConnection(device);
  const index = convertIndex(overlap.c[q].e);
  const target = context.gadgets[index];
  const device2 = context.devices.find((d) => d.$gadgets.includes(target));
  if (device2.$gadgets.length > 1) return true;

  const j1 = context.junctions[context.overlaps[index].parent];
  const j2 = context.junctions[overlap.parent];
  const deltaPt = context.$getRelativeDelta(j1, j2, target);
  return !target.$intersects(deltaPt, QV[q]);
}

module.exports = {
  jointPositioner,
  getJointCodes,
  QV,
  CornerType,
  Direction,
  makeQuadrantCode,
  convertIndex,
};
