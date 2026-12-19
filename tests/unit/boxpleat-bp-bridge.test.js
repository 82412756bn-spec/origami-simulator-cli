'use strict';

/**
 * Bridge oracle (test/specs/pattern/bridge.spec.ts):
 *   parseTree("(0,1,10),(0,2,10),(0,3,1)",
 *             "(1,0,0,0,0),(2,16,16,0,0),(3,9,7,0,0)")
 *   expect 1 configuration with partitions 0:2x2, 1:2x4, 2:4x2.
 *   (BP live oracle: 6 patterns; our Pattern init hasOverlappingDevices
 *    check is not ported yet.)
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');
const GC = require('../../src/boxpleat/bp/generalContext');

describe('BP bridge (2-joint _searchBridged)', () => {
  function buildRepo() {
    const t = buildTree(
      [
        { n1: 0, n2: 1, length: 10 },
        { n1: 0, n2: 2, length: 10 },
        { n1: 0, n2: 3, length: 1 },
      ],
      [
        { id: 1, x: 0, y: 0, width: 0, height: 0 },
        { id: 2, x: 16, y: 16, width: 0, height: 0 },
        { id: 3, x: 9, y: 7, width: 0, height: 0 },
      ]
    );
    const js = JT.computeJunctions(t).filter((j) => j.$valid);
    const st = S.buildStretches(js);
    expect(st.length).toBe(1);
    expect(st[0].id).toBe('1,2,3');
    const repo = new C.Repository(st[0].junctions, t);
    repo.$complete();
    return repo;
  }

  test('findBridge finds the single junction index shared by two joints', () => {
    const joints = [
      { items: [{ index: 0 }, { index: 2 }] },
      { items: [{ index: 1 }, { index: 2 }] },
    ];
    expect(GC.findBridge(joints)).toBe(2);
    expect(GC.findBridge([{ items: [{ index: 0 }] }, { items: [{ index: 1 }] }])).toBeUndefined();
  });

  test('bridge case: 1 config with partitions 0:2x2, 1:2x4, 2:4x2 (BP oracle)', () => {
    const repo = buildRepo();
    expect(repo.$configurations.length).toBe(1);
    const cfg = repo.$configurations[0];
    const parts = cfg.$partitions.map((p) =>
      p.$overlaps.map((o) => `${o.parent}:${o.ox}x${o.oy}`)
    );
    expect(parts).toEqual([['0:2x2'], ['1:2x4'], ['2:4x2']]);
    // BP live oracle: 6 patterns, device counts 2/3/3, no gadget strategies
    expect(cfg.$patterns.length).toBe(6);
    expect(cfg.$partitions.map((p) => p.$devices.entries.length)).toEqual([2, 3, 3]);
    expect(cfg.$overlaps.map((o) => o.gadget)).toEqual([undefined, undefined, undefined]);
  });
});
