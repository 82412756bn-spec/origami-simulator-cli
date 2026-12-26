// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's Stacking (sweep-line stacking relations among
 * non-intersecting polygons).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/math/sweepLine/stacking/stacking.ts (MIT)
 */

const { SweepLine, deltaOrientation } = require('./sweepLine');
const { generalInitializer } = require('./generalUnion');
const { GeneralEventProvider } = require('./generalEventProvider');

/** BP shared/utils/map getOrSetEmptyArray. */
function getOrSetEmptyArray(map, key) {
  let a = map.get(key);
  if (!a) {
    a = [];
    map.set(key, a);
  }
  return a;
}

/**
 * Stacking determines the stacking relations among a set of Polygons.
 * It is assumed that none of those polygons intersects, so there is no
 * need for intersection detection here.
 */
class Stacking extends SweepLine {
  constructor() {
    super(new GeneralEventProvider(true));
    this._orientation = deltaOrientation;
    this._parent = [];
  }

  /**
   * @param {...Path} paths each path is a list of IPoints (closed implicitly)
   * @returns {{outer: Path, inner: Path[]}[]} Contour list
   */
  $get(...paths) {
    this._reset();
    generalInitializer.$init(
      paths.map((p) => [p]),
      (segment, delta) => this._addSegment(segment, delta)
    );
    this._sweep();

    const stacking = new Map();
    for (let i = 0; i < paths.length; i++) {
      const parent = this._parent[i];
      if (parent === null) {
        getOrSetEmptyArray(stacking, paths[i]);
      } else {
        getOrSetEmptyArray(stacking, paths[parent]).push(paths[i]);
      }
    }
    return [...stacking].map(([outer, inner]) => ({ outer, inner }));
  }

  _reset() {
    super._reset();
    this._parent.length = 0;
  }

  _processStart(event) {
    this._status.$insert(event, event);
    const prev = this._status.$getPrev(event);
    if (prev) event.$wrapCount += prev.$wrapCount;

    const index = event.$segment.$polygon;
    if (this._parent[index] === undefined) {
      if (event.$wrapDelta === 1 || !prev) {
        this._parent[index] = null;
      } else {
        const prevIndex = prev.$segment.$polygon;
        const prevParent = this._parent[prevIndex];
        this._parent[index] =
          prevParent === null ? prevIndex : prevParent;
      }
    }
  }

  _processEnd(event) {
    this._status.$delete(event.$other);
  }
}

module.exports = { Stacking };