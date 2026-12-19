'use strict';

const { FaceMap, parity } = require('../../src/boxpleat/bp/faces');
const { Line, Point } = require('../../src/boxpleat/bp/geometry');

const seg = (a, b, c, d, extra = {}) => ({
  line: new Line(new Point(a, b), new Point(c, d)),
  hinge: false,
  ridge: false,
  ...extra,
});

describe('BP FaceMap (cp/faces.ts)', () => {
  test('parity', () => {
    expect(parity(3)).toBe(1);
    expect(parity(-4)).toBe(0);
  });

  test('square boundary: inside point -> bounded face; outside -> null', () => {
    const fm = new FaceMap([
      seg(0, 0, 4, 0),
      seg(4, 0, 4, 4),
      seg(4, 4, 0, 4),
      seg(0, 4, 0, 0),
    ]);
    expect(fm.$faceBeside(new Point(2, 2), 1)).toBeTruthy();
    expect(fm.$faceBeside(new Point(5, 2), 1)).toBeNull();
  });

  test('faces bounded by vertical hinges resolve axis = horizontal', () => {
    const fm = new FaceMap([
      seg(0, 0, 4, 0),
      seg(4, 0, 4, 4, { hinge: true, depth: 0 }),
      seg(4, 4, 0, 4),
      seg(0, 4, 0, 0, { hinge: true, depth: 0 }),
      seg(2, 0, 2, 4, { hinge: true, depth: 0 }),
    ]);
    const f = fm.$faceBeside(new Point(1, 2), 1);
    expect(f).toBeTruthy();
    expect(f.$verticalHinge).toBe(true);
    expect(f.$axis).toBe('horizontal');
    expect(f.$phase).toBeDefined();
  });

  test('a face bounded by hinges in both directions gets no axis', () => {
    const fm = new FaceMap([
      seg(0, 0, 4, 0, { hinge: true, depth: 0 }),
      seg(4, 0, 4, 4, { hinge: true, depth: 0 }),
      seg(4, 4, 0, 4, { hinge: true, depth: 0 }),
      seg(0, 4, 0, 0, { hinge: true, depth: 0 }),
    ]);
    const f = fm.$faceBeside(new Point(2, 2), 1);
    expect(f.$axis).toBeUndefined();
  });
});
