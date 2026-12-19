'use strict';

/** Tests for mapDirections + createHingeSegments port (BP path.ts / hingeSegment.ts). */

const { mapDirections, createHingeSegments } = require('../../src/boxpleat/bp/hingeSegment');

const P = (x, y) => ({ x, y });
const square = [P(0, 0), P(2, 0), P(2, 2), P(0, 2)];

describe('BP hingeSegment', () => {
  test('mapDirections on CCW square = [2,3,0,1]', () => {
    expect(mapDirections(square)).toEqual([2, 3, 0, 1]);
  });

  test('createHingeSegments splits by slash direction', () => {
    const segs = createHingeSegments(square, 0);
    expect(segs.map((s) => s.q)).toEqual([0, 2]);
    expect(segs.map((s) => s.length)).toEqual([3, 3]);
    expect(segs.every((s) => Array.isArray(s) && (s.length >= 2))).toBe(true);
  });
});
