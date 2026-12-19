'use strict';

/**
 * Tests for the partial BP Joiner port: isInside, getJoinCandidates,
 * Joiner constructor (candidate counts on the threeFlap join overlap pair).
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const J = require('../../src/boxpleat/bp/joiner');
const { Point } = require('../../src/boxpleat/bp/geometry');

describe('BP joiner: isInside (winding)', () => {
  const square = [new Point(0, 0), new Point(2, 0), new Point(2, 2), new Point(0, 2)];
  test('point inside / outside', () => {
    expect(J.isInside(new Point(1, 1), square)).toBe(true);
    expect(J.isInside(new Point(3, 1), square)).toBe(false);
  });
});

describe('BP joiner: candidates + Joiner constructor', () => {
  const t = buildTree(
    [{ n1: 0, n2: 1, length: 2 }, { n1: 0, n2: 2, length: 8 }, { n1: 0, n2: 3, length: 2 }],
    [
      { id: 1, x: 9, y: 5, width: 0, height: 0 },
      { id: 2, x: 0, y: 0, width: 0, height: 0 },
      { id: 3, x: 6, y: 8, width: 0, height: 0 },
    ]
  );
  const js = JT.computeJunctions(t).filter((j) => j.$valid);
  const jj = js.map(C.junctionToJSON);
  const repo = new C.Repository(jj, t);

  function makeOverlaps() {
    return [
      {
        c: [
          { type: 4, e: 1, q: 2 }, { type: 2 },
          { type: 4, e: 2, q: 0 }, { type: 5, e: -2, q: 1 },
        ],
        ox: 1, oy: 5, parent: 0, gadget: 'HALFINTEGRAL',
      },
      {
        c: [
          { type: 4, e: 2, q: 0 }, { type: 3, e: 1 },
          { type: 5, e: -1, q: 2 }, { type: 2 },
        ],
        ox: 4, oy: 2, parent: 2, join: 'SIMPLE',
      },
    ];
  }

  test('getJoinCandidates: halfIntegral gives 1 candidate; plain GOPS gives pieces', () => {
    const o = makeOverlaps()[0];
    const cs = [...J.getJoinCandidates(o, 9, 2, 3)];
    expect(cs.length).toBe(1);
    expect(cs[0].piece).toMatchObject({ ox: 1, oy: 5, u: 1, v: 2.5 });
    expect(cs[0].rest.detours.length).toBe(1);

    const plain = [...J.getJoinCandidates({ ox: 4, oy: 2, ox: 4 }, 6, 0, 0)];
    expect(plain.length).toBeGreaterThan(0);
    expect(plain[0].piece).toBeTruthy();
  });

  test('Joiner(overlaps): oriented=false, q=2, g1=1, g2=1', () => {
    const joiner = repo.$getJoiner(makeOverlaps());
    expect(joiner.$oriented).toBe(false);
    expect(joiner.q).toBe(2);
    expect(joiner.$isClockwise).toBe(false);
    expect(joiner.g1.length).toBe(1);
    expect(joiner.g2.length).toBe(1);
  });

  test('joiner.$join("SIMPLE"): currently yields no device (simple-join condition fails)', () => {
    const joiner = repo.$getJoiner(makeOverlaps());
    const devices = [...joiner.$join('SIMPLE')];
    expect(devices.length).toBe(0);
  });
});
