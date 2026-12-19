'use strict';

const F = require('../../src/boxpleat/bp/float');

describe('BP float helpers', () => {
  test('isAlmostZero / fixZero', () => {
    expect(F.isAlmostZero(1e-12)).toBe(true);
    expect(F.isAlmostZero(1e-6)).toBe(false);
    expect(F.fixZero(1e-12)).toBe(0);
    expect(F.fixZero(0.5)).toBe(0.5);
  });

  test('epsilonSame', () => {
    expect(F.epsilonSame({ x: 1, y: 2 }, { x: 1 + 1e-12, y: 2 })).toBe(true);
    expect(F.epsilonSame({ x: 1, y: 2 }, { x: 1.1, y: 2 })).toBe(false);
  });

  test('fixPath snaps near-integers to integers', () => {
    const path = [{ x: 1 + 1e-12, y: 2.5 }, { x: 3, y: 4 }];
    expect(F.fixPath(path)).toEqual([{ x: 1, y: 2.5 }, { x: 3, y: 4 }]);
  });

  test('floatXyComparator', () => {
    expect(F.floatXyComparator({ x: 1, y: 2 }, { x: 1 + 1e-12, y: 2 })).toBe(0);
    expect(F.floatXyComparator({ x: 1, y: 2 }, { x: 2, y: 2 })).toBeLessThan(0);
  });
});
