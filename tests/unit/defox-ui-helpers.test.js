/**
 * Unit tests for the vendored DEFOX UI-layer helpers
 *   src/solver/defox/nath.js    (N)
 *   src/solver/defox/solver2.js (SOL2)
 *
 * 判据：能 require、关键函数在、基础数学行为正确（nath 是 solver2 的依赖）。
 */

'use strict';

const { N } = require('../../src/solver/defox/nath');
const { SOL2 } = require('../../src/solver/defox/solver2');

describe('src/solver/defox/nath.js (N)', () => {
  test('cross / near_zero', () => {
    expect(N.cross([1, 0], [0, 1])).toBe(1);
    expect(N.near_zero(0)).toBe(true);
    expect(N.near_zero(1)).toBe(false);
  });

  test('det / inv / apply', () => {
    expect(N.det([[2, 0], [0, 4]])).toBe(8);
    const inv = N.inv([[2, 0], [0, 4]]);
    expect(inv[0][0]).toBeCloseTo(0.5);
    expect(inv[1][1]).toBeCloseTo(0.25);
    expect(N.apply([[1, 0], [0, 1]], [3, 4])).toEqual([3, 4]);
  });
});

describe('src/solver/defox/solver2.js (SOL2)', () => {
  test('导出 align_face / align_edge / additional_assignment / get_assign', () => {
    expect(typeof SOL2.align_face).toBe('function');
    expect(typeof SOL2.align_edge).toBe('function');
    expect(typeof SOL2.additional_assignment).toBe('function');
    expect(typeof SOL2.get_assign).toBe('function');
  });
});
