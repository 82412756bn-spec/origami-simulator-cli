// @ts-nocheck
'use strict';

const { Chainer } = require('./chainer');
const { SegmentType } = require('./segment');

/**
 * ArcChainer chains those polygons that might contain ArcSegments.
 * Port of BP `classes/chainer/arcChainer.ts`.
 *
 * Arc metadata (control point `arc` and `radius`) is attached to the path
 * points, marking the edge leaving that point as an arc.
 */
class ArcChainer extends Chainer {
  _chainToPath(id, segment) {
    const path = super._chainToPath(id, segment);
    _trySetArcSegment(path[0], segment);
    return path;
  }

  _connectChain(head, tail, segment) {
    _trySetArcSegment(this._points[this._chainHeads[tail]], segment);
    super._connectChain(head, tail, segment);
  }

  _append(segment, id) {
    super._append(segment, id);
    _trySetArcSegment(this._points[this._chainTails[id]], segment);
  }

  _prepend(segment, id) {
    _trySetArcSegment(this._points[this._chainHeads[id]], segment);
    super._prepend(segment, id);
  }

  _createChain(segment) {
    super._createChain(segment);
    _trySetArcSegment(this._points[this._length], segment);
  }
}

function _trySetArcSegment(p, segment) {
  if (segment.$type === SegmentType.Arc) {
    p.arc = segment.$anchor;
    p.r = segment.$radius;
  }
}

module.exports = { ArcChainer };