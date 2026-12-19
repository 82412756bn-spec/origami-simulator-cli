'use strict';

/**
 * BaseJoin / StandardJoin oracle (threeFlapJoin.spec.ts "Base join"/"Standard join"),
 * verified against live BP Studio.
 *   base join:     flaps r11@(0,0), r4@(7,14), r6@(15,8)
 *                  → 1 config / 1 pattern / 1 device, BASE_JOIN, addOns 0
 *   standard join: flaps r11@(0,0), r2@(5,12), r6@(15,8)
 *                  → 1 config / 2 patterns / 1 device, STANDARD_JOIN, addOns 1
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');

function run(caseFlaps) {
  const flaps = caseFlaps.map(([x, y, r], i) => ({ id: i + 1, x, y, r }));
  const t = buildTree(
    flaps.map((f) => ({ n1: 0, n2: f.id, length: f.r })),
    flaps.map((f) => ({ id: f.id, x: f.x, y: f.y, width: 0, height: 0 }))
  );
  const js = JT.computeJunctions(t).filter((j) => j.$valid);
  const sts = S.buildStretches(js);
  const out = {};
  for (const st of sts) {
    const repo = new C.Repository(st.junctions, t);
    repo.$complete();
    out[st.id] = repo.$configurations;
  }
  return out;
}

describe('BP BaseJoin / StandardJoin (live oracle)', () => {
  test('base join: BASE_JOIN, 1 config / 1 pattern / 1 device, no addOn', () => {
    const out = run([[0, 0, 11], [7, 14, 4], [15, 8, 6]]);
    const cfg = out['1,2,3'][0];
    expect(out['1,2,3'].length).toBe(1);
    expect(cfg.$partitions.length).toBe(1);
    expect(cfg.$patterns.length).toBe(1);
    expect(cfg.$patterns[0].$devices.length).toBe(1);
    expect(cfg.$patterns[0].$devices[0].$addOns.length).toBe(0);
    expect(cfg.$overlaps.some((o) => o.join === 'BASE_JOIN')).toBe(true);
  });

  test('standard join: STANDARD_JOIN, 1 config / 2 patterns / 1 device, 1 addOn', () => {
    const out = run([[0, 0, 11], [5, 12, 2], [15, 8, 6]]);
    const cfg = out['1,2,3'][0];
    expect(out['1,2,3'].length).toBe(1);
    expect(cfg.$partitions.length).toBe(1);
    expect(cfg.$patterns.length).toBe(2);
    for (const p of cfg.$patterns) {
      expect(p.$devices.length).toBe(1);
      expect(p.$devices[0].$addOns.length).toBe(1);
    }
    expect(cfg.$overlaps.some((o) => o.join === 'STANDARD_JOIN')).toBe(true);
  });
});
