'use strict';

/**
 * Tests for the ported BP Studio joint plans (searchUtils/plan.ts + rank.ts),
 * checked on the threeFlap oracle joint sizes.
 */

const PL = require('../../src/boxpleat/bp/plan');

describe('BP plan/rank', () => {
  test('rank helpers', () => {
    expect(PL.resolveJoinRank(0)).toBe(PL.JoinStrategy.perfect);
    expect(PL.resolveJoinRank(2)).toBe(PL.JoinStrategy.simple);
    expect(PL.resolveJoinRank(4)).toBe(PL.JoinStrategy.baseJoin);
    expect(PL.resolveJoinRank(6)).toBe(PL.JoinStrategy.standardJoin);
    expect(PL.resolveJoinRank(1)).toBeUndefined();
    expect(PL.HALF_INTEGRAL_CONNECTION_RANK).toBe(8);
    expect(PL.UNIVERSAL_CONNECTION_RANK).toBe(9);
  });

  test('getRelays: 2 overlaps with kept [0] relays index 1 onto 0', () => {
    expect(PL.getRelays(2, { kept: [0] })).toEqual([
      { index: 1, narrow: 0, wide: undefined },
    ]);
  });

  test('threeFlap joint sizes [(1,5),(4,2)]: 14 plans, min rank 8 (half-integral)', () => {
    const plans = PL.createPlans([{ ox: 1, oy: 5 }, { ox: 4, oy: 2 }]);
    expect(plans.length).toBe(14);
    const ranks = plans.map((p) => p.rank);
    expect(Math.min(...ranks)).toBe(8);
    const best = plans.find(
      (p) => p.rank === 8 && p.kept.join() === '0,1' && p.joins[0] === PL.JoinStrategy.perfect
    );
    expect(best).toBeTruthy();
    expect(best.gadgets).toEqual([PL.GadgetStrategy.halfIntegral, undefined]);
  });

  test('sortByWidth sorts by ox then by -oy', () => {
    const sizes = [{ ox: 4, oy: 2 }, { ox: 1, oy: 5 }, { ox: 1, oy: 3 }];
    const sorted = PL.sortByWidth([0, 1, 2], sizes);
    expect(sorted).toEqual([1, 2, 0]);
  });
});
