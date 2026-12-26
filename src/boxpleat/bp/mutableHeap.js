// @ts-nocheck
'use strict';

/**
 * Port of BP's MutableHeap (heap with element update/removal).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/shared/data/heap/mutableHeap.ts (MIT)
 */

const { BinaryHeap } = require('./binaryHeap');

class MutableHeap extends BinaryHeap {
  constructor(comparator) {
    super(comparator);
    /** Reverse lookup of each element's index position. */
    this._indices = new WeakMap();
  }

  $insert(value) {
    const index = this._data.length;
    this._data.push(value);
    this._indices.set(value, index);
    this._moveBackward(index);
  }

  $remove(value) {
    const index = this._indices.get(value);
    if (index === undefined || index >= this._data.length) return;
    const last = this._data.pop();
    if (index === this._data.length) return;
    this._indices.set(last, index);
    this._data[index] = last;
    this._moveForward(index);
  }

  $notifyUpdate(value) {
    const index = this._indices.get(value);
    if (index === undefined) return;
    if (!this._moveBackward(index)) {
      this._moveForward(index);
    }
  }

  _swap(a, b) {
    super._swap(a, b);
    this._indices.set(this._data[a], a);
    this._indices.set(this._data[b], b);
  }
}

module.exports = { MutableHeap };