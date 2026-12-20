'use strict';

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
    const i = this._lowerBound(key);
    this._a.splice(i, 0, { key, value });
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
