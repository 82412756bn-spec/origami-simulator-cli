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

  test('stretches: 1,2 / 1,3,4 / 2,5 (BP live oracle)', () => {
    const t = DL.buildDinosaurTree();
    const js = JT.computeJunctions(t).filter((j) => j.$valid);
    const sts = S.buildStretches(js);
    expect(sts.map((s) => s.id).sort()).toEqual(['1,2', '1,3,4', '2,5']);
    const out = {};
    for (const st of sts) {
      const repo = new C.Repository(st.junctions, t);
      repo.$complete();
      out[st.id] = repo.$configurations.map((c) => ({
        parts: c.$partitions.length,
        pats: c.$patterns.length,
      }));
    }
    expect(out['1,2']).toEqual([{ parts: 1, pats: 1 }]);
    expect(out['2,5']).toEqual([{ parts: 1, pats: 2 }]);
    // 2-junction stretch (bridge): BP oracle patterns 1 / 2 / 1
    expect(out['1,3,4']).toEqual([
      { parts: 2, pats: 1 },
      { parts: 2, pats: 2 },
      { parts: 1, pats: 1 },
    ]);
  });
});
