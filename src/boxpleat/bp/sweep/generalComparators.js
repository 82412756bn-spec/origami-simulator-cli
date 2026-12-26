// @ts-nocheck
'use strict';

const { fixZero, floatXyComparator, isAlmostZero } = require('../float');

/**
 * Event comparator for the event queue (heap), for general segments.
 * Port of BP `polyBool/generalUnion/generalComparators.ts`.
 *
 * Ordering: location (left-to-right, bottom-to-top) ->
 * end before start -> segment slope -> segment type ->
 * wrap delta direction -> unique key as tiebreaker.
 */
function eventComparator(comparator) {
  return (a, b) =>
    floatXyComparator(a.$point, b.$point) ||
    // End events are prioritized for the events at the same location.
    a.$isStart - b.$isStart ||
    (a.$isStart &&
      (segmentComparator(a, b) || comparator(a, b))) ||
    a.$key - b.$key;
}

function statusComparator(comparator) {
  return (a, b) =>
    compareUpDown(a, b) ||
    segmentComparator(a, b) ||
    comparator(a, b) ||
    a.$key - b.$key;
}

/** Compare two StartEvents with the same start point. */
const segmentComparator = (a, b) =>
  // The one with the smaller tangent slope goes first
  // (be aware of floating error)
  fixZero(getEventSlope(a) - getEventSlope(b)) ||
  // Borders go before creases
  a.$segment.$type - b.$segment.$type;

const exitFirstComparator = (a, b) => a.$wrapDelta - b.$wrapDelta;

const enterFirstComparator = (a, b) => b.$wrapDelta - a.$wrapDelta;

/**
 * Compare the vertical positions of two segments at the current sweep line.
 */
function compareUpDown(a, b) {
  const ax = a.$point.x;
  const bx = b.$point.x;
  if (isAlmostZero(ax - bx)) return fixZero(a.$point.y - b.$point.y);
  if (ax < bx) return fixZero(getEventSlope(a) - getSlope(a.$point, b.$point));
  return fixZero(getSlope(a.$point, b.$point) - getEventSlope(b));
}

/**
 * The slope of the segment of the event. For a LineSegment, it is given by
 * the equation of the line, which does not change in subdivision, so that
 * the segments on the same line always have exactly the same slope.
 */
function getEventSlope(e) {
  const segment = e.$segment;
  if (segment.$coefficients) {
    const [a, b] = segment.$coefficients;
    if (isAlmostZero(b)) return Number.POSITIVE_INFINITY;
    return -a / b;
  }
  return getSlope(e.$point, e.$other.$point);
}

function getSlope(p1, p2) {
  const dx = p1.x - p2.x;
  if (isAlmostZero(dx)) return Number.POSITIVE_INFINITY;
  return (p1.y - p2.y) / dx;
}

const EventComparator = {
  exit: eventComparator(exitFirstComparator),
  enter: eventComparator(enterFirstComparator),
};

const StatusComparator = {
  exit: statusComparator(exitFirstComparator),
  enter: statusComparator(enterFirstComparator),
};

module.exports = { EventComparator, StatusComparator };