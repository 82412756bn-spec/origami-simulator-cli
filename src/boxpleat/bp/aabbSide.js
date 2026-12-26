// @ts-nocheck
'use strict';

/**
 * Port of BP's AABBSide (one side of an AABB, heap-maintained).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/context/aabb/aabbSide.ts (MIT)
 */

const { MutableHeap } = require('./mutableHeap');

class AABBSide {
  /** Additional spacing (corresponding to the width of the river). */
  constructor(comparator) {
    this.$margin = 0;
    /** The value of self as free variable. */
    this.$value = 0;
    /** The heap for storing child nodes. */
    this._heap = new MutableHeap(comparator);
    /** The last known value, for comparing changes. */
    this._cache;
  }

  /** The key of self in the heap of the parent node. */
  get $key() {
    return this.$base + this.$margin;
  }

  /** The value of self, without margin. */
  get $base() {
    return this._heap.$isEmpty ? this.$value : this._cache;
  }

  $addChild(child) {
    this._heap.$insert(child);
    return this._compareAndUpdateCache();
  }

  $removeChild(child) {
    this._heap.$remove(child);
    return this._compareAndUpdateCache();
  }

  $updateChild(child) {
    this._heap.$notifyUpdate(child);
    return this._compareAndUpdateCache();
  }

  _compareAndUpdateCache() {
    const top = this._heap.$get();
    const currentValue = top ? top.$key : undefined;
    const result = currentValue !== this._cache;
    this._cache = currentValue;
    return result;
  }
}

module.exports = { AABBSide };