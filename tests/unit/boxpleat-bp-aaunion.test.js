'use strict';

const { AAUnion, RoughUnion } = require('../../src/boxpleat/bp/sweep/aaUnion');

const poly = (x, y, w) => [[{ x, y }, { x: x + w, y }, { x: x + w, y: y + w }, { x, y: y + w }]];

describe('BP AAUnion (sweepLine port)', () => {
  test('union of two overlapping squares gives an 8-vertex L-shape', () => {
    const u = new AAUnion();
    const res = u.$get(poly(0, 0, 2), poly(1, 1, 2));
    expect(res.length).toBe(1);
    expect(res[0].length).toBe(8);
    expect(res[0].isHole).toBe(false);
  });

  test('union of two disjoint squares gives 2 paths', () => {
    const u = new AAUnion();
    const res = u.$get(poly(0, 0, 2), poly(3, 0, 2));
    expect(res.length).toBe(2);
  });

  test('RoughUnion groups components by source polygon', () => {
    const u = new RoughUnion();
    const res = u.$union(poly(0, 0, 2), poly(3, 0, 2));
    expect(res.length).toBe(2);
    expect(res.map((r) => r.from).sort()).toEqual([[0], [1]]);
  });

  test('RoughUnion of overlapping squares merges sources', () => {
    const u = new RoughUnion();
    const res = u.$union(poly(0, 0, 2), poly(1, 1, 2));
    expect(res.length).toBe(1);
    expect(res[0].from.sort()).toEqual([0, 1]);
  });
});
