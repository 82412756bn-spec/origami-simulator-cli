// @ts-nocheck
'use strict';

/**
 * Port of BP's BinaryHeap.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/shared/data/heap/binaryHeap.ts (MIT)
 */

const { Heap } = require('./heap');

class BinaryHeap extends Heap {
  constructor(comparator) {
    super(comparator);
    /** All elements. The index starts at 1. */
    this._data = [null];
  }

  $insert(value) {
    this._data.push(value);
    this._moveBackward(this._data.length - 1);
  }

  get $isEmpty() { return this._data.length === 1; }

  get $size() { return this._data.length - 1; }

  $pop() {
    if (this.$isEmpty) return undefined;
    const result = this._data[1];
    if (this._data.length > 2) {
      this._swap(1, this._data.length - 1);
      this._data.pop();
      this._moveForward(1);
    } else {
      this._data.pop();
    }
    return result;
  }

  $get() { return this._data[1]; }

  $getSecond() {
    if (this._data.length <= 2) return undefined;
    // eslint-disable-next-line no-magic-numbers
    let index = 2;
    if (this._shouldSwap(index, 3)) index = 3;
    return this._data[index];
  }

  [Symbol.iterator]() {
    const result = this._data.values();
    result.next(); // Skip the first slot
    return result;
  }

  _moveForward(index) {
    let result = false;
    for (;;) {
      let child = index << 1;
      if (this._shouldSwap(child, child + 1)) child++;
      if (!this._trySwap(index, child)) break;
      index = child;
      result = true;
    }
    return result;
  }

  _moveBackward(index) {
    let result = false;
    for (;;) {
      const parent = index >>> 1;
      if (!parent || !this._trySwap(parent, index)) break;
      index = parent;
      result = true;
    }
    return result;
  }
}

module.exports = { BinaryHeap };