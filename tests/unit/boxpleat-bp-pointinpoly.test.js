'use strict';

const { Point } = require('../../src/boxpleat/bp/geometry');
const { pointInPolygon } = require('../../src/boxpleat/bp/pointInPolygon');

describe('BP pointInPolygon (exact)', () => {
  const sq = [new Point(0, 0), new Point(4, 0), new Point(4, 4), new Point(0, 4)];

  test('inside / outside', () => {
    expect(pointInPolygon(new Point(2, 2), sq)).toBe(true);
    expect(pointInPolygon(new Point(5, 2), sq)).toBe(false);
  });

  test('boundary handling', () => {
    expect(pointInPolygon(new Point(2, 0), sq)).toBe(false);
    expect(pointInPolygon(new Point(2, 0), sq, true)).toBe(true);
  });

  test('degenerate 2-point path -> false', () => {
    expect(pointInPolygon(new Point(1, 0), [new Point(0, 0), new Point(2, 0)])).toBe(false);
  });
});
