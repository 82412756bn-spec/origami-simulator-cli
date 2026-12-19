'use strict';

/**
 * Split-join oracle (test/specs/pattern/threeFlap.spec.ts
 *   "Creates split pattern with two devices"):
 *   flaps r15@(0,0), r6@(7,20), r5@(16,12)
 *   BP live oracle: stretch 1,2,3 → 1 config / 2 partitions / 1 pattern / 2 devices
 *                   stretch 2,3   → 1 config / 1 partition / 2 patterns / 1 device each
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');

function buildStretches() {
  const flaps = [
    { id: 1, x: 0, y: 0, r: 15 },
    { id: 2, x: 7, y: 20, r: 6 },
    { id: 3, x: 16, y: 12, r: 5 },
  ];
  const t = buildTree(
    flaps.map((f) => ({ n1: 0, n2: f.id, length: f.r })),
    flaps.map((f) => ({ id: f.id, x: f.x, y: f.y, width: 0, height: 0 }))
  );
  const js = JT.computeJunctions(t).filter((j) => j.$valid);
  return { t, stretches: S.buildStretches(js) };
}

describe('BP split join (live oracle)', () => {
  test('stretches: 1,2,3 (2 junctions) + 2,3 (1 junction)', () => {
    const { stretches } = buildStretches();
    expect(stretches.map((s) => s.id)).toEqual(['1,2,3', '2,3']);
    expect(stretches[0].junctions.length).toBe(2);
    expect(stretches[1].junctions.length).toBe(1);
  });

  test('stretch 1,2,3: 1 config / 2 partitions / 1 pattern / 2 devices', () => {
    const { t, stretches } = buildStretches();
    const st = stretches.find((s) => s.id === '1,2,3');
    const repo = new C.Repository(st.junctions, t);
    repo.$complete();
    expect(repo.$configurations.length).toBe(1);
    const cfg = repo.$configurations[0];
    expect(cfg.$partitions.length).toBe(2);
    expect(cfg.$patterns.length).toBe(1);
    expect(cfg.$patterns[0].$valid).toBe(true);
    expect(cfg.$patterns[0].$devices.length).toBe(2);
  });

  test('stretch 2,3: 1 config / 1 partition / 2 patterns (1 device each)', () => {
    const { t, stretches } = buildStretches();
    const st = stretches.find((s) => s.id === '2,3');
    const repo = new C.Repository(st.junctions, t);
    repo.$complete();
    expect(repo.$configurations.length).toBe(1);
    const cfg = repo.$configurations[0];
    expect(cfg.$partitions.length).toBe(1);
    expect(cfg.$patterns.length).toBe(2);
    for (const p of cfg.$patterns) {
      expect(p.$valid).toBe(true);
      expect(p.$devices.length).toBe(1);
    }
  });
});
