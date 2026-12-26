// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's relayOntoKept (searchUtils/relay.ts) — the purely
 * combinatorial "relay an overlap onto the kept neighbours at a joint".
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

const Direction = { UR: 0, UL: 1, LL: 2, LR: 3 };
const previousQuadrantOffset = 3;
const quadrantNumber = 4;
const opposite = (d) => (d + 2) % quadrantNumber;

/**
 * Relay `o` onto `narrow` (the nearest narrower kept one) and/or `wide`
 * (the nearest wider kept one). `farFlap(o)` returns the far-end flap id of
 * an overlap (from its junction).
 */
function relayOntoKept(o, s, narrow, wide, farFlap) {
  if (!narrow && !wide) throw new Error('Nothing to relay onto');

  // The side corners towards the narrower side and the wider side
  const b = (s + previousQuadrantOffset) % quadrantNumber;
  const d = opposite(b);

  let target;
  let q;
  if (wide && (!narrow || wide.c[b].type === CornerType.intersection)) {
    target = wide;
    q = b;
  } else {
    target = narrow;
    q = d;
  }

  o.ox -= narrow ? narrow.ox : 0;
  o.oy -= wide ? wide.oy : 0;
  o.c[s] = { type: CornerType.internal, e: target.id, q };
  if (narrow) {
    o.c[b] = { type: CornerType.intersection, e: farFlap(narrow) };
  }
  if (wide) {
    o.c[d] = { type: CornerType.intersection, e: farFlap(wide) };
  }
  target.c[q] = { type: CornerType.socket, e: o.id, q: s };
  if (s === Direction.UR) {
    o.shift = { x: narrow ? narrow.ox : 0, y: wide ? wide.oy : 0 };
  }
}

module.exports = { relayOntoKept, CornerType, Direction, previousQuadrantOffset, quadrantNumber, opposite };
