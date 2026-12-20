'use strict';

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
