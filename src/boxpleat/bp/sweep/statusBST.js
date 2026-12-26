// @ts-nocheck
'use strict';

/**
 * Simplified sorted-array BST — port substitute for BP Studio's RavlTree (status queue).
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 * Copyright (c) 2020-PRESENT Mu-Tsun Tsai — see ./LICENSE in this directory.
 */

/** Simple sorted-array BST substitute for BP RavlTree (status queue). */
class StatusBST {
  constructor(comparator) {
    this._cmp = comparator;
    this._a = [];
  }
  get $isEmpty() { return this._a.length === 0; }

  _lowerBound(key) {
    const a = this._a;
    let lo = 0, hi = a.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this._cmp(a[mid].key, key) < 0) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  $insert(key, value) {
    // RavlTree semantics (BP binarySearchTree): inserting an equivalent key
    // OVERWRITES the value instead of creating a duplicate node. This matters
    // because DivideAndCollect._processStart re-queues an event when the
    // intersector inserts events in front of it, so the same event is
    // processed (and inserted) twice; a duplicate would survive $delete and
    // corrupt later $getPrev/$getNext lookups (wrong $wrapCount).
    // A linear scan is used so the equivalence check does not depend on the
    // binary-search path being consistent under a tolerance-based comparator;
    // the status queue is small in practice (a few dozen segments).
    const a = this._a;
    for (let i = 0; i < a.length; i++) {
      if (this._cmp(a[i].key, key) === 0) {
        a[i].value = value;
        return;
      }
    }
    const i = this._lowerBound(key);
    a.splice(i, 0, { key, value });
  }

  $delete(key) {
    const i = this._lowerBound(key);
    if (i < this._a.length && this._cmp(this._a[i].key, key) === 0) {
      this._a.splice(i, 1);
    }
  }

  $get(key) {
    const i = this._lowerBound(key);
    if (i < this._a.length && this._cmp(this._a[i].key, key) === 0) return this._a[i].value;
    return undefined;
  }

  $getPrev(key) {
    const i = this._lowerBound(key);
    return i > 0 ? this._a[i - 1].value : undefined;
  }

  $getNext(key) {
    const i = this._lowerBound(key);
    let j = i;
    if (j < this._a.length && this._cmp(this._a[j].key, key) === 0) j++;
    return j < this._a.length ? this._a[j].value : undefined;
  }
}

module.exports = { StatusBST };
