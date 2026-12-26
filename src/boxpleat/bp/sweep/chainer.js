// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's sweep-line chainer classes (Chainer / UnionChainer).
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 * Copyright (c) 2020-PRESENT Mu-Tsun Tsai — see ./LICENSE in this directory.
 */

function same(a, b) { return a.x === b.x && a.y === b.y; }

const INITIAL_CHAIN_SIZE = 10;

class Chainer {
  constructor() {
    this.$checkFunction = same;
    this._chains = 0;
    this._length = 0;
  }

  $chain(segments) {
    this._reset(segments.length + 1);
    const result = [];
    for (const segment of segments) {
      const tail = this._findChain(this._chainHeads, segment.$end);
      const head = this._findChain(this._chainTails, segment.$start);

      if (head && tail) {
        if (head === tail) {
          result.push(this._chainToPath(head, segment));
          this._removeChain(head);
        } else {
          this._connectChain(head, tail, segment);
        }
      } else if (head) {
        this._append(segment, head);
      } else if (tail) {
        this._prepend(segment, tail);
      } else {
        this._createChain(segment);
      }
    }
    return result;
  }

  _reset(size) {
    this._chainHeads = new Array(INITIAL_CHAIN_SIZE);
    this._chainTails = new Array(INITIAL_CHAIN_SIZE);
    this._points = new Array(size);
    this._next = new Array(size);
    this._chains = 0;
    this._length = 0;
  }

  _chainToPath(id, segment) {
    const path = [];
    let i = this._chainHeads[id];
    while (i) {
      path.push(this._points[i]);
      i = this._next[i];
    }
    return path;
  }

  _connectChain(head, tail, segment) {
    this._next[this._chainTails[head]] = this._chainHeads[tail];
    this._chainTails[head] = this._chainTails[tail];
    this._removeChain(tail);
  }

  _removeChain(id) {
    if (id < this._chains) {
      this._chainHeads[id] = this._chainHeads[this._chains];
      this._chainTails[id] = this._chainTails[this._chains];
    }
    this._chains--;
  }

  _createChain(segment) {
    const i = ++this._length;
    this._points[i] = segment.$start;
    this._points[i + 1] = segment.$end;
    this._chainHeads[++this._chains] = i;
    this._chainTails[this._chains] = i + 1;
    this._next[i] = i + 1;
    this._next[i + 1] = 0;
    ++this._length;
  }

  _append(segment, id) {
    const i = ++this._length;
    this._points[i] = segment.$end;
    this._next[this._chainTails[id]] = i;
    this._chainTails[id] = i;
    this._next[i] = 0;
  }

  _prepend(segment, id) {
    const i = ++this._length;
    this._points[i] = segment.$start;
    this._next[i] = this._chainHeads[id];
    this._chainHeads[id] = i;
  }

  _findChain(indices, p) {
    for (let i = 1; i <= this._chains; i++) {
      if (this.$checkFunction(this._points[indices[i]], p)) return i;
    }
    return 0;
  }
}

class UnionChainer extends Chainer {
  constructor() {
    super();
    this.$onConnect = undefined;
  }

  _reset(size) {
    super._reset(size);
    this._sources = [];
  }

  _chainToPath(id, segment) {
    const path = super._chainToPath(id, segment);
    path.from = this._sources[id];
    return path;
  }

  _connectChain(head, tail, segment) {
    this._connect(this._sources[head], segment.$polygon);
    this._connect(this._sources[head], this._sources[tail]);
    super._connectChain(head, tail, segment);
  }

  _append(segment, id) {
    this._connect(this._sources[id], segment.$polygon);
    super._append(segment, id);
  }

  _prepend(segment, id) {
    this._connect(this._sources[id], segment.$polygon);
    super._prepend(segment, id);
  }

  _createChain(segment) {
    super._createChain(segment);
    const id = this._chains;
    this._sources[id] = segment.$polygon;
  }

  _removeChain(id) {
    if (id < this._chains) this._sources[id] = this._sources[this._chains];
    super._removeChain(id);
  }

  _connect(a, b) {
    if (a !== b && this.$onConnect) this.$onConnect(a, b);
  }
}

module.exports = { Chainer, UnionChainer };
