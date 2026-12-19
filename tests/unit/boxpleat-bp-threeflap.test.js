'use strict';

/**
 * threeFlap oracle (test/specs/pattern/threeFlap.spec.ts) via live BP Studio
 * comparison:
 *   flaps radius 2/8/2 at (9,5),(0,0),(6,8)
 *   stretch "1,2,3" (2 junctions, oriented) → 1 config / 1 partition / 1 pattern
 *   (valid) / 1 device / 2 gadgets.
 *
 * Expected overlaps & gadget JSON copied from BP Studio's own output.
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');

function threeFlapRepo() {
  const t = buildTree(
    [{ n1: 0, n2: 1, length: 2 }, { n1: 0, n2: 2, length: 8 }, { n1: 0, n2: 3, length: 2 }],
    [
      { id: 1, x: 9, y: 5, width: 0, height: 0 },
      { id: 2, x: 0, y: 0, width: 0, height: 0 },
      { id: 3, x: 6, y: 8, width: 0, height: 0 },
    ]
  );
  const jjAll = JT.computeJunctions(t).filter((j) => j.$valid).map(C.junctionToJSON);
  const j12 = jjAll.find((j) => j.c[0].e === 1 && j.c[2].e === 2);
  const j23 = jjAll.find((j) => (j.c[0].e === 2 && j.c[2].e === 3) || (j.c[0].e === 3 && j.c[2].e === 2));

  const toOriented = (j, f) => {
    const r = JSON.parse(JSON.stringify(j));
    if (r.f.x !== f.x) {
      r.f = f;
      [r.c[0], r.c[2]] = [r.c[2], r.c[0]];
    }
    return r;
  };
  const jj = [j12, toOriented(j23, j12.f)];
  const repo = new C.Repository(jj, t);
  repo.$complete();
  return repo;
}

describe('BP threeFlap oracle (stretch 1,2,3)', () => {
  test('1 config / 1 pattern (valid) / 1 device / 2 gadgets', () => {
    const repo = threeFlapRepo();
    expect(repo.$configurations.length).toBe(1);
    const cfg = repo.$configurations[0];
    expect(cfg.$patterns.length).toBe(1);
    const pat = cfg.$patterns[0];
    expect(pat.$valid).toBe(true);
    expect(pat.$devices.length).toBe(1);
    expect(pat.$devices[0].$gadgets.length).toBe(2);
  });

  test('overlaps match BP Studio output (SIMPLE join, oy cut to 4)', () => {
    const cfg = threeFlapRepo().$configurations[0];
    expect(cfg.$overlaps.map((o) => [o.ox, o.oy, o.parent, o.join])).toEqual([
      [1, 4, 0, 'SIMPLE'],
      [4, 2, 1, undefined],
    ]);
    expect(cfg.$overlaps[0].c[2]).toEqual({ type: 5, e: -2, q: 2 });
    expect(cfg.$overlaps[0].c[3]).toEqual({ type: 3, e: 3 });
    expect(cfg.$overlaps[1].c[1]).toEqual({ type: 5, e: -1, q: 3 });
  });

  test('device gadgets JSON matches BP Studio output', () => {
    const pat = threeFlapRepo().$configurations[0].$patterns[0];
    const devices = pat.$devices[0].$gadgets.map((g) => JSON.parse(JSON.stringify(g.toJSON())));
    expect(devices).toEqual([
      {
        pieces: [{ ox: 1, oy: 4, u: 1, v: 2, detours: [[{ x: 7, y: 4 }, { x: 4.5, y: 1.5 }]] }],
        anchors: [null, null, { location: { x: 9, y: 5 } }, { location: { x: 4.5, y: 1.5 }, slack: 0.5 }],
      },
      {
        pieces: [{ ox: 4, oy: 2, u: 2, v: 2, detours: [[{ x: 1.5, y: 4.5 }, { x: 4, y: 7 }]] }],
        offset: { x: 3, y: -3 },
        anchors: [null, { location: { x: 1.5, y: 4.5 }, slack: 0.5 }],
      },
    ]);
  });
});

describe('BP threeFlap: stretch grouping + both stretches (live oracle)', () => {
  function threeFlapTree() {
    return buildTree(
      [{ n1: 0, n2: 1, length: 2 }, { n1: 0, n2: 2, length: 8 }, { n1: 0, n2: 3, length: 2 }],
      [
        { id: 1, x: 9, y: 5, width: 0, height: 0 },
        { id: 2, x: 0, y: 0, width: 0, height: 0 },
        { id: 3, x: 6, y: 8, width: 0, height: 0 },
      ]
    );
  }

  test('buildStretches: 1,2,3 (2 junctions, oriented) + 1,3 (1 junction)', () => {
    const t = threeFlapTree();
    const js = JT.computeJunctions(t).filter((j) => j.$valid);
    const st = S.buildStretches(js);
    expect(st.map((s) => s.id)).toEqual(['1,2,3', '1,3']);
    expect(st[0].junctions.length).toBe(2);
    // oriented: junction (2,3) swapped by $toOrientedJSON
    expect(st[0].junctions[1].c[0].e).toBe(3);
    expect(st[0].junctions[1].c[2].e).toBe(2);
    expect(st[1].junctions.length).toBe(1);
  });

  test('stretch 1,3: 1 config / 2 patterns / 1 device / 1 gadget', () => {
    const t = threeFlapTree();
    const js = JT.computeJunctions(t).filter((j) => j.$valid);
    const st = S.buildStretches(js).find((s) => s.id === '1,3');
    const repo = new C.Repository(st.junctions, t);
    repo.$complete();
    expect(repo.$configurations.length).toBe(1);
    const cfg = repo.$configurations[0];
    expect(cfg.$patterns.length).toBe(2);
    for (const p of cfg.$patterns) {
      expect(p.$valid).toBe(true);
      expect(p.$devices.length).toBe(1);
      expect(p.$devices[0].$gadgets.length).toBe(1);
    }
  });
});
