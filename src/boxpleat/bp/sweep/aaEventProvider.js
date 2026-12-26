// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's sweep-line AA event provider.
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 * Copyright (c) 2020-PRESENT Mu-Tsun Tsai — see ./LICENSE in this directory.
 */

const { StartEvent, EndEvent } = require('./events');

const SHIFT_Y = 17;
const SHIFT_START = 16;
const SHIFT_HOR = 15;
const SHIFT_DELTA = 14;
const COORDINATE_SHIFT = 4096;

function getKey(point, isStart, segment, delta, id) {
  let hor = segment.$isHorizontal ? 1 : 0;
  if (isStart) hor ^= 1;
  return (
    ((point.y - COORDINATE_SHIFT) << SHIFT_Y) |
    (isStart << SHIFT_START) |
    (hor << SHIFT_HOR) |
    ((delta === 1 ? 0 : 1) << SHIFT_DELTA) |
    id
  );
}

const eventComparator = (a, b) => a.$point.x - b.$point.x || a.$key - b.$key;
const statusComparator = (a, b) => a.$key - b.$key;

class AAEventProvider {
  constructor() {
    this._nextId = 0;
    this.$eventComparator = eventComparator;
    this.$statusComparator = statusComparator;
  }
  $reset() { this._nextId = 0; }
  $createStart(startPoint, segment, delta) {
    const key = getKey(startPoint, 1, segment, delta, this._nextId++);
    return new StartEvent(startPoint, segment, delta, key);
  }
  $createEnd(endPoint, segment) {
    const key = getKey(endPoint, 0, segment, 1, this._nextId++);
    return new EndEvent(endPoint, key);
  }
}

module.exports = { AAEventProvider, COORDINATE_SHIFT, getKey };
