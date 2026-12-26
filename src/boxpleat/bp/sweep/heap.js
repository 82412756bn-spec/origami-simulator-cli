// @ts-nocheck
'use strict';

/**
 * Simplified binary heap — port substitute for BP Studio's BinaryHeap.
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 * Copyright (c) 2020-PRESENT Mu-Tsun Tsai — see ./LICENSE in this directory.
 */

/** Simple binary min-heap (port substitute for BP BinaryHeap). */
class BinaryHeap {
  constructor(comparator) {
    this._cmp = comparator;
    this._a = [];
  }
  get $isEmpty() { return this._a.length === 0; }
  $insert(x) {
    const a = this._a;
    a.push(x);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this._cmp(a[i], a[p]) < 0) {
        [a[i], a[p]] = [a[p], a[i]];
        i = p;
      } else break;
    }
  }
  $pop() {
    const a = this._a;
    if (!a.length) return undefined;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < a.length && this._cmp(a[l], a[m]) < 0) m = l;
        if (r < a.length && this._cmp(a[r], a[m]) < 0) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

module.exports = { BinaryHeap };
