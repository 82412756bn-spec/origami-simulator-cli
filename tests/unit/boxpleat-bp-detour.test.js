'use strict';

/**
 * Regression for `_processDetour` shift fix.
 * Scenario: 6-flap star (radii 3,5,4,4,4,4 at a 4-junction layout) →
 * stretch 1,3,4 (2 junctions, bridge) — BP live oracle: 3 configs with
 * partition counts [2, 2, 1] (relay keeps + SIMPLE join).
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');

describe('BP detour shift fix (stretch 1,3,4 — 2-junction bridge)', () => {
  const radii = [3, 5, 4, 4, 4, 4];
  const pos = [
    { x: 0, y: 0 },
    { x: -7, y: -6 },
    { x: -3, y: -1 },
    { x: 4, y: -6 },
    { x: -2, y: -14 },
    { x: -9, y: 9 },
  ];

  test('stretch 1,3,4 yields 3 configs (BP oracle) with 2/2/1 partitions', () => {
    const t = buildTree(
      pos.map((p, i) => ({ n1: 0, n2: i + 1, length: radii[i] })),
      pos.map((p, i) => ({ id: i + 1, x: p.x, y: p.y, width: 0, height: 0 }))
    );
    const js = JT.computeJunctions(t).filter((j) => j.$valid);
    const st = S.buildStretches(js).find((s) => s.id === '1,3,4');
    expect(st).toBeTruthy();
    const repo = new C.Repository(st.junctions, t);
    repo.$complete();
    const cfgs = repo.$configurations;
    expect(cfgs.length).toBe(3);
    expect(cfgs.map((c) => c.$partitions.length).sort()).toEqual([1, 2, 2]);
    for (const c of cfgs) expect(c.$patterns.length).toBeGreaterThan(0);
  });
});
