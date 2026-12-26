// @ts-nocheck
'use strict';

/**
 * Port of BP's Heap base class + minComparator.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/shared/data/heap/heap.ts (MIT)
 *
 * NOTE: this is the BP-isomorphic heap base (1-based `_data`, protected
 * `_swap`/`_shouldSwap`/`_trySwap`), required by BinaryHeap/MutableHeap.
 * The simplified substitute in sweep/heap.js is a different, older port and
 * is NOT isomorphic; do not mix the two.
 */

/** Number comparator that sorts from min to max. */
const minComparator = (a, b) => a - b;

class Heap {
  constructor(comparator) {
    this._comparator = comparator;
  }

  _swap(a, b) {
    const temp = this._data[a];
    this._data[a] = this._data[b];
    this._data[b] = temp;
  }

  _shouldSwap(a, b) {
    return (
      b < this._data.length && this._comparator(this._data[a], this._data[b]) > 0
    );
  }

  _trySwap(a, b) {
    if (!this._shouldSwap(a, b)) return false;
    this._swap(a, b);
    return true;
  }
}

module.exports = { Heap, minComparator };