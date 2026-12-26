// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's AAUnion (sweep-line / polyBool).
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 * Copyright (c) 2020-PRESENT Mu-Tsun Tsai — see ./LICENSE in this directory.
 */

const { AAEventProvider } = require('./aaEventProvider');
const { AAIntersector } = require('./intersector');
const { UnionBase, Initializer, xyComparator } = require('./sweepLine');
const { Chainer, UnionChainer } = require('./chainer');
const { AALineSegment } = require('./segment');

class AAUnion extends UnionBase {
  constructor(checkSelfIntersection = false) {
    super(new AAEventProvider(), new AAIntersector(checkSelfIntersection));
    this._chainer = new Chainer();
    this._initializer = new Initializer(AALineSegment, xyComparator);
  }
}

/** Simple list union-find (for RoughUnion) */
class ListUnionFind {
  constructor(n) {
    this._parent = Array.from({ length: n }, (_, i) => i);
    this._set = new Set();
  }
  $add(x) { this._set.add(x); if (this._parent[x] === undefined) this._parent[x] = x; }
  $union(a, b) {
    this.$add(a); this.$add(b);
    const ra = this._find(a), rb = this._find(b);
    if (ra !== rb) this._parent[rb] = ra;
  }
  _find(x) { let r = x; while (this._parent[r] !== r) r = this._parent[r]; return r; }
  $list() {
    const groups = new Map();
    for (const x of this._set) {
      const r = this._find(x);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(x);
    }
    return [...groups.values()];
  }
}

/** BP RoughUnion: union returning connected components with source lists */
class RoughUnion extends AAUnion {
  constructor() {
    super(true);
    this._chainer = new UnionChainer();
    this._unionFind = null;
    this._chainer.$onConnect = (a, b) => this._unionFind.$union(a, b);
  }
  $union(...components) {
    const result = this.$get(...components);
    return this._unionFind.$list().map((from) => {
      const paths = result.filter((p) => from.includes(p.from));
      return { paths, from };
    });
  }
  _initialize(components) {
    this._unionFind = new ListUnionFind(components.length);
    super._initialize(components);
  }
  _setInsideFlag(event, prev) {
    super._setInsideFlag(event, prev);
    const source = event.$segment.$polygon;
    if (!event.$isInside && event.$wrapDelta === 1) {
      this._unionFind.$add(source);
    } else if (prev) {
      const prevSource = prev.$segment.$polygon;
      if (source !== prevSource) this._unionFind.$union(source, prevSource);
    }
  }
}

module.exports = { AAUnion, RoughUnion, ListUnionFind };
