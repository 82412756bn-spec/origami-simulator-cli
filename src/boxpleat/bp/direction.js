// @ts-nocheck
'use strict';

/**
 * Port of BP shared/types/direction.ts (quadrant/direction helpers).
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 *
 * Quadrant directions: UR=0, UL=1, LL=2, LR=3 (see Direction).
 * A QuadrantCode packs (nodeId << 2) | quadrantDirection.
 */

const Direction = {
  UR: 0, UL: 1, LL: 2, LR: 3, R: 4, T: 5, L: 6, B: 7, none: 8,
};

const SlashDirection = { FW: 0, BW: 1 };

const quadrantNumber = 4;

const previousQuadrantOffset = 3;
const nextQuadrantOffset = 1;

function perQuadrant(args) {
  return args;
}

function opposite(direction) {
  return (direction + 2) % quadrantNumber;
}

/** A readonly array where indices can only be QuadrantDirections. */
function makePerQuadrant(factory) {
  return [0, 1, 2, 3].map(factory);
}

const QUADRANT_MASK = 3;

function getNodeId(code) {
  return code >>> 2;
}

function getQuadrant(code) {
  return code & QUADRANT_MASK;
}

function makeQuadrantCode(id, q) {
  return (id << 2) | q;
}

module.exports = {
  Direction,
  SlashDirection,
  quadrantNumber,
  previousQuadrantOffset,
  nextQuadrantOffset,
  perQuadrant,
  opposite,
  makePerQuadrant,
  getNodeId,
  getQuadrant,
  makeQuadrantCode,
};