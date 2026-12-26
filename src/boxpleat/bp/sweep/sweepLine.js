// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's sweepLine (SweepLine / DivideAndCollect / PolyBool / UnionBase / Initializer).
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 * Copyright (c) 2020-PRESENT Mu-Tsun Tsai — see ./LICENSE in this directory.
 */

const { BinaryHeap } = require('./heap');
const { StatusBST } = require('./statusBST');
const { isClockwise } = require('../path');

function same(a, b) { return a.x === b.x && a.y === b.y; }
function xyComparator(a, b) { return a.x - b.x || a.y - b.y; }

const deltaOrientation = (segment, delta) => delta === 1;
const compareOrientation = (segment, delta) => xyComparator(segment.$start, segment.$end) < 0;

const simpleEndProcessor = (event, status) => {
  const start = event.$other;
  status.$delete(start);
  return start;
};

const generalEndProcessor = (event, status, intersector) => {
  const start = event.$other;
  const prev = status.$getPrev(start);
  const next = status.$getNext(start);
  status.$delete(start);
  intersector.$possibleIntersection(prev, next);
  return start;
};

class SweepLine {
  constructor(provider) {
    this._provider = provider;
    this._eventQueue = new BinaryHeap(provider.$eventComparator);
    this._status = new StatusBST(provider.$statusComparator);
    this._orientation = null;
  }

  _reset() {
    this._provider.$reset();
    while (!this._eventQueue.$isEmpty) this._eventQueue.$pop();
    if (!this._status.$isEmpty) {
      this._status = new StatusBST(this._provider.$statusComparator);
    }
  }

  _sweep() {
    while (!this._eventQueue.$isEmpty) {
      const event = this._eventQueue.$pop();
      if (!event.$isStart) this._processEnd(event);
      else this._processStart(event);
    }
  }

  _addSegment(segment, delta) {
    if (same(segment.$start, segment.$end)) return;
    const [startPoint, endPoint] = this._orientation(segment, delta)
      ? [segment.$start, segment.$end]
      : [segment.$end, segment.$start];

    const startEvent = this._provider.$createStart(startPoint, segment, delta);
    const endEvent = this._provider.$createEnd(endPoint, segment);
    endEvent.$other = startEvent;
    startEvent.$other = endEvent;

    this._eventQueue.$insert(startEvent);
    this._eventQueue.$insert(endEvent);
  }
}

class DivideAndCollect extends SweepLine {
  constructor(provider, intersector) {
    super(provider);
    intersector.$setup(provider, this._eventQueue);
    this._intersector = intersector;
    this._collectedSegments = [];
    this._endProcessor = null;
    this._shouldPickInside = false;
  }

  _reset() {
    super._reset();
    this._collectedSegments.length = 0;
  }

  _processStart(event) {
    this._status.$insert(event, event);
    const prev = this._status.$getPrev(event);
    const next = this._status.$getNext(event);
    const inserted = this._intersector.$process(prev, event, next);
    if (!inserted) {
      this._setInsideFlag(event, prev);
    } else {
      this._eventQueue.$insert(event);
    }
  }

  _processEnd(event) {
    const start = this._endProcessor(event, this._status, this._intersector);
    if (start.$isInside === this._shouldPickInside) {
      this._collectedSegments.push(start.$segment);
    }
  }
}

class PolyBool extends DivideAndCollect {
  constructor(provider, intersector) {
    super(provider, intersector);
    this._orientation = deltaOrientation;
    this._chainer = null;
  }

  $get(...components) {
    this._reset();
    this._initialize(components);
    this._sweep();
    return this._chainer.$chain(this._collectedSegments);
  }

  _setInsideFlag(event, prev) {
    if (prev && prev.$wrapCount !== 0) {
      event.$wrapCount += prev.$wrapCount;
      event.$isInside = event.$wrapCount !== 0;
    }
  }
}

class Initializer {
  constructor(LineCtor, comparator) {
    this._constructor = LineCtor;
    this._comparator = comparator;
  }
  $init(components, callback) {
    for (let i = 0; i < components.length; i++) {
      const c = components[i];
      for (const path of c) {
        for (let j = 0; j < path.length; j++) {
          const p1 = path[j];
          const p2 = path[(j + 1) % path.length];
          const segment = new this._constructor(p1, p2, i);
          const entering = this._comparator(p1, p2) < 0;
          callback(segment, entering ? 1 : -1);
        }
      }
    }
  }
}

class UnionBase extends PolyBool {
  constructor(provider, intersector) {
    super(provider, intersector);
    this._endProcessor = simpleEndProcessor;
    this._shouldPickInside = false;
    this._initializer = null;
  }
  $get(...components) {
    const result = super.$get(...components);
    for (const path of result) path.isHole = isClockwise(path);
    return result;
  }
  _initialize(components) {
    this._initializer.$init(components, (segment, delta) => this._addSegment(segment, delta));
  }
}

module.exports = {
  SweepLine, DivideAndCollect, PolyBool, UnionBase, Initializer,
  deltaOrientation, compareOrientation, simpleEndProcessor, generalEndProcessor,
  xyComparator, same,
};
