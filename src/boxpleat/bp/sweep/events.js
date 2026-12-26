// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's sweep-line events (EventBase / StartEvent / EndEvent).
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 * Copyright (c) 2020-PRESENT Mu-Tsun Tsai — see ./LICENSE in this directory.
 */

class EventBase {
  constructor(point, isStart, key) {
    this.$point = point;
    this.$isStart = isStart;
    this.$key = key;
  }
}

class StartEvent extends EventBase {
  constructor(point, segment, delta, key) {
    super(point, 1, key);
    this.$segment = segment;
    this.$wrapDelta = delta;
    this.$wrapCount = delta;
    this.$isInside = false;
  }
}

class EndEvent extends EventBase {
  constructor(point, key) {
    super(point, 0, key);
  }
}

module.exports = { EventBase, StartEvent, EndEvent };
