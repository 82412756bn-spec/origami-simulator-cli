'use strict';

const { Line, Point } = require('../../src/boxpleat/bp/geometry');
const { subdivide } = require('../../src/boxpleat/bp/subdivide');

describe('BP subdivide', () => {
  test('splits crossing segments at the intersection', () => {
    const items = [
      { line: new Line(new Point(0, 0), new Point(4, 0)) },
      { line: new Line(new Point(2, -2), new Point(2, 2)) },
    ];
    const res = subdivide(items);
    expect(res.length).toBe(4);
  });

  test('T-junction split (endpoint on another segment)', () => {
    const items = [
      { line: new Line(new Point(0, 0), new Point(4, 0)) },
      { line: new Line(new Point(2, 0), new Point(2, 3)) },
    ];
    const res = subdivide(items);
    expect(res.length).toBe(3);
  });

  test('collinear overlapping segments get merged', () => {
    const items = [
      { line: new Line(new Point(0, 0), new Point(4, 0)) },
      { line: new Line(new Point(2, 0), new Point(6, 0)) },
    ];
    const res = subdivide(items);
    expect(res.length).toBe(3);
  });
});
