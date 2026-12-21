'use strict';

/**
 * BP Studio Quadrant class port (src/boxpleat/bp/quadrant.js),
 * B-layer increment 3.
 *
 * Oracle: /tmp/bps/oracle_quadrantSurface.ts runs BP's REAL Quadrant on the
 * threeFlap scenario; expected values below are copied from its output
 * (2026-12-21) and match hand computation (junctions j12={1q2,2q0,ox1,oy5},
 * j32={3q2,2q0,ox4,oy2}; w = pointWeight($point, f)):
 *
 *   code 6  (flap1 q2): f{-1,-1} o{1,5} w4  corner{7,3} hasJ[1,2,3]=[F,T,F]
 *   code 8  (flap2 q0): f{1,1}   o{4,5} w0  corner{8,8} hasJ=[T,F,T]
 *   code 14 (flap3 q2): f{-1,-1} o{4,2} w-2 corner{4,6} hasJ=[F,T,F]
 *   all $resolveStartEnd → null (every junction's opposite is a leaf)
 *   directionalQuadrants (by $flap.id): [[2],[],[3,1],[]] — q2 sorted by
 *   weight ascending (w-2 before w4).
 *
 * The inside/outside split path of $resolveStartEnd is dormant in threeFlap,
 * so it is covered by hand-computed synthetic cases below (BP source:
 * quadrant.ts $resolveStartEnd/_findNeighbor/_startEndPoints).
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');
const { Quadrant } = require('../../src/boxpleat/bp/quadrant');

function threeFlapRepo() {
  const t = buildTree(
    [
      { n1: 0, n2: 1, length: 2 },
      { n1: 0, n2: 2, length: 8 },
      { n1: 0, n2: 3, length: 2 },
    ],
    [
      { id: 1, x: 9, y: 5, width: 0, height: 0 },
      { id: 2, x: 0, y: 0, width: 0, height: 0 },
      { id: 3, x: 6, y: 8, width: 0, height: 0 },
    ]
  );
  const js = JT.computeJunctions(t).filter((j) => j.$valid);
  const st = S.buildStretches(js).find((s) => s.id === '1,2,3');
  const repo = new C.Repository(st.junctions, t);
  repo.$complete();
  return repo;
}

describe('Quadrant surface vs BP oracle (threeFlap, live 2026-12-21)', () => {
  test('q/f/o/w/$corner/$hasJunctionWith/$resolveStartEnd per code', () => {
    const repo = threeFlapRepo();
    const leaves = new Set(repo.$nodeSet.$leaves);
    const dump = {};
    for (const [code, q] of repo.quadrants) {
      dump[code] = {
        q: q.q,
        f: q.f,
        o: q.o,
        w: q.w,
        corner: q.$corner(q.$flap.$length),
        hasJ: [1, 2, 3].map((id) => q.$hasJunctionWith(id)),
        startEnd: q.$resolveStartEnd(leaves),
      };
    }
    expect(dump).toEqual({
      6: {
        q: 2, f: { x: -1, y: -1 }, o: { x: 1, y: 5 }, w: 4,
        corner: { x: 7, y: 3 }, hasJ: [false, true, false], startEnd: null,
      },
      8: {
        q: 0, f: { x: 1, y: 1 }, o: { x: 4, y: 5 }, w: 0,
        corner: { x: 8, y: 8 }, hasJ: [true, false, true], startEnd: null,
      },
      14: {
        q: 2, f: { x: -1, y: -1 }, o: { x: 4, y: 2 }, w: -2,
        corner: { x: 4, y: 6 }, hasJ: [false, true, false], startEnd: null,
      },
    });
  });

  test('directionalQuadrants grouped and weight-sorted (BP createQuadrants)', () => {
    const repo = threeFlapRepo();
    expect(
      repo.directionalQuadrants.map((arr) => arr.map((q) => q.$flap.id))
    ).toEqual([[2], [], [3, 1], []]);
  });
});

describe('$resolveStartEnd split path (hand-computed, BP quadrant.ts)', () => {
  // Synthetic flap 1 at the origin, $length 10, all AABB corners at (0,0).
  function syntheticQuadrant(code) {
    const tree = buildTree([{ n1: 0, n2: 1, length: 10 }], []);
    tree.nodes.get(1).$AABB = {
      $points: [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }],
    };
    const junctions = [
      { c: [{ e: 1, q: 0 }, { type: 1 }, { e: 2, q: 2 }, { type: 1 }], ox: 2, oy: 3 },
      { c: [{ e: 1, q: 0 }, { type: 1 }, { e: 3, q: 2 }, { type: 1 }], ox: 5, oy: 4 },
      { c: [{ e: 1, q: 0 }, { type: 1 }, { e: 4, q: 2 }, { type: 1 }], ox: 2.5, oy: 7 },
    ];
    return new Quadrant(code, junctions, tree);
  }

  test('q0 (UR): start/end from outside max, divisions by axis', () => {
    const q = syntheticQuadrant(1 << 2 | 0);
    // inside = flaps 3,4 (in leaves); outside = flap 2.
    const r = q.$resolveStartEnd(new Set([1, 3, 4]));
    // o = outside max = {2,3}; r=10:
    //   start = (x(10), y(10-3)) = (10, 7); end = (x(10-2), y(10)) = (8, 10)
    //   q%2==0 → not reversed → startAxis 'y', endAxis 'x'
    //   startDivision: min inside oy > 3 → flap 3's junction (oy 4) → [2,3]
    //   endDivision: min inside ox > 2 → flap 4's junction (ox 2.5) → [2,4]
    expect({ x: r.start.x, y: r.start.y }).toEqual({ x: 10, y: 7 });
    expect({ x: r.end.x, y: r.end.y }).toEqual({ x: 8, y: 10 });
    expect(r.startDivision).toEqual([2, 3]);
    expect(r.endDivision).toEqual([2, 4]);
  });

  test('q1 (UL): points reversed, axes swapped', () => {
    const q = syntheticQuadrant(1 << 2 | 1);
    // f = {-1, 1}: start = (x(10), y(7)) = (-10, 7), end = (-8, 10),
    // then reversed by q%2 != 0 → [(-8,10), (-10,7)].
    // reversed → startAxis 'x', endAxis 'y' → divisions swap: [2,4], [2,3].
    const r = q.$resolveStartEnd(new Set([1, 3, 4]));
    expect({ x: r.start.x, y: r.start.y }).toEqual({ x: -8, y: 10 });
    expect({ x: r.end.x, y: r.end.y }).toEqual({ x: -10, y: 7 });
    expect(r.startDivision).toEqual([2, 4]);
    expect(r.endDivision).toEqual([2, 3]);
  });

  test('all junctions inside → null (quadrant not traced)', () => {
    const q = syntheticQuadrant(1 << 2 | 0);
    expect(q.$resolveStartEnd(new Set([1, 2, 3, 4]))).toBeNull();
  });

  test('outside-only → start/end without divisions', () => {
    const q = syntheticQuadrant(1 << 2 | 0);
    // leaves {1}: no opposite (2/3/4) is a leaf → ALL junctions outside,
    // o = max over all three = {5, 7}; inside empty → no divisions.
    //   start = (x(10), y(10-7)) = (10, 3); end = (x(10-5), y(10)) = (5, 10).
    const r = q.$resolveStartEnd(new Set([1]));
    expect({ x: r.start.x, y: r.start.y }).toEqual({ x: 10, y: 3 });
    expect({ x: r.end.x, y: r.end.y }).toEqual({ x: 5, y: 10 });
    expect(r.startDivision).toBeUndefined();
    expect(r.endDivision).toBeUndefined();
  });
});