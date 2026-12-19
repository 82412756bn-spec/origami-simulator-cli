'use strict';

const { Bands } = require('../../src/boxpleat/bp/bands');

describe('BP Bands (contour/bands.ts)', () => {
  const a = Bands.fromRects([{ x1: 0, y1: 0, x2: 2, y2: 2 }]);
  const b = Bands.fromRects([{ x1: 1, y1: 1, x2: 3, y2: 3 }]);

  test('fromRects / toRects round-trip', () => {
    expect(a.bands).toEqual([{ y1: 0, y2: 2, xs: [0, 2] }]);
    expect(a.toRects()).toEqual([{ x1: 0, y1: 0, x2: 2, y2: 2 }]);
  });

  test('union / intersect', () => {
    const u = a.union(b);
    expect(u.bands.length).toBe(3);
    const i = a.intersect(b);
    expect(i.bands).toEqual([{ y1: 1, y2: 2, xs: [1, 2] }]);
  });

  test('subtract and erode', () => {
    const s = a.subtract(b);
    expect(s.toRects()).toEqual([
      { x1: 0, y1: 0, x2: 2, y2: 1 },
      { x1: 0, y1: 1, x2: 1, y2: 2 },
    ]);
    const e = a.erodeX(0.5);
    expect(e.erodeX(0.5).isEmpty).toBe(true);
  });

  test('fromPaths (even-odd)', () => {
    const sq = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }];
    const bs = Bands.fromPaths([sq], false);
    expect(bs.bands).toEqual([{ y1: 0, y2: 2, xs: [0, 2] }]);
  });
});
