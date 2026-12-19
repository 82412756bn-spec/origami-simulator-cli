'use strict';

/**
 * Dinosaur BP-style layout (T-066) — verified against BP Studio live oracle:
 *   stretches = ['1,2', '2,4', '4,5'] (1 junction each),
 *   each → 1 config / 1 partition / 2 patterns (1 device).
 */

const path = require('path');
const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');
const DL = require('../../src/boxpleat/bp/dinosaurLayout');

const DINOSAUR = require(path.join(__dirname, '../../src/boxpleat/dinosaur.json'));

describe('BP dinosaur layout (T-066)', () => {
  test('layout radii match dinosaur stick lengths (head 3, tail 5, legs 4x4)', () => {
    const lengths = {};
    for (const s of DINOSAUR.sticks) lengths[s.id] = s.length;
    for (const f of DL.layout.flaps) {
      expect(f.radius).toBe(lengths[f.name]);
    }
  });

  test('toBPInput builds edges + point flaps', () => {
    const { edges, flaps } = DL.toBPInput();
    expect(edges.length).toBe(6);
    expect(flaps.length).toBe(6);
    for (const e of edges) expect(e.n1).toBe(0);
    for (const f of flaps) expect(f.width).toBe(0);
  });

  test('stretches: 1,5 / 2,4 / 3,5 / 3,6 (BP live oracle); all 6 flaps covered, each 1 config / 2 patterns', () => {
    const t = DL.buildDinosaurTree();
    const js = JT.computeJunctions(t).filter((j) => j.$valid);
    const sts = S.buildStretches(js);
    expect(sts.map((s) => s.id).sort()).toEqual(['1,5', '2,4', '3,5', '3,6']);
    const axis = {};
    const ridges = {};
    for (const st of sts) {
      const repo = new C.Repository(st.junctions, t);
      repo.$complete();
      expect(repo.$configurations.length).toBe(1);
      const cfg = repo.$configurations[0];
      expect(cfg.$partitions.length).toBe(1);
      expect(cfg.$patterns.length).toBe(2);
      axis[st.id] = cfg.$patterns[0].$devices[0].$axisParallels.length;
      ridges[st.id] = cfg.$patterns[0].$devices[0].$drawRidges.length;
    }
    // BP live oracle: axisParallels per stretch = 2,4:3 / 3,6:0 / 1,5:2 / 3,5:2
    expect(axis).toEqual({ '1,5': 2, '2,4': 3, '3,5': 2, '3,6': 0 });
    // BP live oracle: drawRidges per stretch = 2,4:8 / 3,6:9 / 1,5:8 / 3,5:8
    expect(ridges).toEqual({ '1,5': 8, '2,4': 8, '3,5': 8, '3,6': 9 });
  });
});
