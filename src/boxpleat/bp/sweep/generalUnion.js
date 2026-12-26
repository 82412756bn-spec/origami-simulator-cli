// @ts-nocheck
'use strict';

const { GeneralIntersector } = require('./generalIntersector');
const { LineSegment } = require('./lineSegment');
const { GeneralEventProvider } = require('./generalEventProvider');
const { UnionBase, Initializer, generalEndProcessor } = require('./sweepLine');
const { epsilonSame, floatXyComparator } = require('../float');
const { Chainer } = require('./chainer');

/**
 * GeneralUnion computes the union for general (non-axis-aligned) polygons.
 * Port of BP `polyBool/generalUnion/generalUnion.ts`.
 *
 * As it compares general line segments, it is about 2x slower than the
 * specialized AAUnion, and is used only when needed.
 */
class GeneralUnion extends UnionBase {
  constructor() {
    super(new GeneralEventProvider(false), new GeneralIntersector());

    this._chainer = new Chainer();
    this._initializer = generalInitializer;

    /**
     * A `>>` formation: when the inner pair of converging segments ends, the
     * outer pair becomes newly adjacent and their intersection must be
     * detected. In our use cases this happens even for perfectly valid
     * input, so we use generalEndProcessor (which checks prev/next
     * intersections upon removal) instead of simpleEndProcessor.
     */
    this._endProcessor = generalEndProcessor;
    this._shouldPickInside = false;

    // General union will require epsilon comparison in the chainer
    this._chainer.$checkFunction = epsilonSame;
  }

  /**
   * Skip the segments shorter than EPSILON, as the comparisons cannot tell
   * their endpoints apart. The chainer still closes the gaps, as it compares
   * the points with the same tolerance.
   */
  _addSegment(segment, delta) {
    if (epsilonSame(segment.$start, segment.$end)) return;
    super._addSegment(segment, delta);
  }
}

const generalInitializer = new Initializer(LineSegment, floatXyComparator);

module.exports = { GeneralUnion, generalInitializer };