// @ts-nocheck
'use strict';

const { StartEvent, EndEvent } = require('./events');
const { EventComparator, StatusComparator } = require('./generalComparators');

/**
 * GeneralEventProvider is the event provider for general line segments.
 * Port of BP `polyBool/generalUnion/generalEventProvider.ts`.
 *
 * Since the subjects are general lines, epsilon-comparison is also needed
 * here (see generalComparators).
 */
class GeneralEventProvider {
  constructor(exitFirst) {
    this._nextId = 0;
    this.$eventComparator = exitFirst
      ? EventComparator.exit
      : EventComparator.enter;
    this.$statusComparator = exitFirst
      ? StatusComparator.exit
      : StatusComparator.enter;
  }

  $reset() { this._nextId = 0; }

  $createStart(startPoint, segment, delta) {
    return new StartEvent(startPoint, segment, delta, this._nextId++);
  }

  $createEnd(endPoint, segment) {
    return new EndEvent(endPoint, this._nextId++);
  }
}

module.exports = { GeneralEventProvider };