'use strict';

const { GeneralUnion } = require('../../src/boxpleat/bp/sweep/generalUnion');
const { RRIntersection } = require('../../src/boxpleat/bp/sweep/rrIntersection');
const { StatusBST } = require('../../src/boxpleat/bp/sweep/statusBST');

const squareRot = (cx, cy, side, deg) => {
  const h = side / 2;
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return [
    [
      [-h, -h],
      [h, -h],
      [h, h],
      [-h, h],
    ].map(([dx, dy]) => ({ x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos })),
  ];
};

const sq = (x, y, w, h) => [
  [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }],
];

// Expected outputs below were verified bitwise against the BP live oracle
// (BP Studio `core/math/sweepLine/polyBool`, run via tsx on 2026-12-21 with
// identical inputs). See CHANGELOG 2.118.0.

describe('BP GeneralUnion (generalUnion port)', () => {
  test('axis-aligned + 30deg-rotated overlapping squares: 16-vertex union', () => {
    const u = new GeneralUnion();
    const res = u.$get(sq(0, 0, 2, 2), squareRot(1, 1, 2, 30));
    expect(res.length).toBe(1);
    expect(res[0].length).toBe(16);
    expect(res[0].isHole).toBe(false);
    // oracle spot checks
    expect(res[0][0].x).toBeCloseTo(2, 12);
    expect(res[0][0].y).toBeCloseTo(1.267949192431123, 12);
    expect(res[0][7].x).toBeCloseTo(-0.36602540378443865, 12);
    expect(res[0][7].y).toBeCloseTo(1.3660254037844388, 12);
  });

  test('two disjoint rotated squares give 2 four-vertex paths', () => {
    const u = new GeneralUnion();
    const res = u.$get(squareRot(0.5, 0.5, 1, 15), squareRot(3, 3, 1, 40));
    expect(res.length).toBe(2);
    expect(res.map((p) => p.length).sort()).toEqual([4, 4]);
  });

  test('contained rotated square is excluded from the union', () => {
    const u = new GeneralUnion();
    const res = u.$get(sq(0, 0, 4, 4), squareRot(2, 2, 1, 20));
    expect(res.length).toBe(1);
    expect(res[0].length).toBe(4);
    expect(res[0].isHole).toBe(false);
  });

  test('partial collinear shared edge: 7-vertex combined shape', () => {
    const u = new GeneralUnion();
    const res = u.$get(sq(0, 0, 2, 2), sq(2, 0, 1, 1));
    expect(res.length).toBe(1);
    const expectPts = [
      [2, 1], [2, 2], [0, 2], [0, 0], [2, 0], [3, 0], [3, 1],
    ];
    expect(res[0].length).toBe(7);
    res[0].forEach((p, i) => {
      expect(p.x).toBeCloseTo(expectPts[i][0], 12);
      expect(p.y).toBeCloseTo(expectPts[i][1], 12);
    });
  });

  test('identical squares (45deg === -45deg mod 90): full-overlap robustness', () => {
    const u = new GeneralUnion();
    const res = u.$get(squareRot(1, 1, 3, 45), squareRot(1, 1, 3, -45));
    expect(res.length).toBe(1);
    expect(res[0].length).toBe(4);
  });

  // Regression: the diamond's vertices touch the square's edge midpoints
  // exactly. A duplicate status insert (re-queued event processed twice)
  // used to leave a stale segment in the status BST, corrupting $wrapCount
  // and dropping the whole right half of the boundary (0 paths collected).
  test('T-junction: inscribed diamond touching edge midpoints keeps 8 vertices', () => {
    const u = new GeneralUnion();
    const res = u.$get(sq(0, 0, 2, 2), squareRot(1, 1, Math.SQRT2, 45));
    expect(res.length).toBe(1);
    expect(res[0].length).toBe(8);
    expect(res[0].isHole).toBe(false);
    // corners + edge midpoints (diamond vertices land on them with ~1e-16 error)
    const expectPts = [
      [1, 2], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [2, 2],
    ];
    res[0].forEach((p, i) => {
      expect(p.x).toBeCloseTo(expectPts[i][0], 9);
      expect(p.y).toBeCloseTo(expectPts[i][1], 9);
    });
  });
});

describe('BP RRIntersection (rounded-rect intersection port)', () => {
  test('overlapping rounded rects with different radii: 6-point path with 2 arcs', () => {
    const u = new RRIntersection();
    const res = u.$get(
      { x: 0, y: 0, width: 2, height: 2, radius: 0.5 },
      { x: 1.2, y: 0.8, width: 2, height: 2, radius: 0.3 }
    );
    expect(res.length).toBe(1);
    expect(res[0].length).toBe(6);
    expect(res[0].filter((p) => p.arc).length).toBe(2);
    expect(res[0].filter((p) => p.arc).every((p) => p.r > 0)).toBe(true);
  });

  test('diagonal overlap with larger radii: 6-point path with 2 arcs', () => {
    const u = new RRIntersection();
    const res = u.$get(
      { x: 0, y: 0, width: 2, height: 2, radius: 0.8 },
      { x: 1.5, y: 1.5, width: 2, height: 2, radius: 0.4 }
    );
    expect(res.length).toBe(1);
    expect(res[0].length).toBe(6);
    expect(res[0].filter((p) => p.arc).length).toBe(2);
  });

  test('disjoint rounded rects give no intersection', () => {
    const u = new RRIntersection();
    const res = u.$get(
      { x: 0, y: 0, width: 1, height: 1, radius: 0.2 },
      { x: 3, y: 3, width: 1, height: 1, radius: 0.2 }
    );
    expect(res.length).toBe(0);
  });

  test('near-concentric same-radius rounded rects: 10-point path with 6 arcs', () => {
    const u = new RRIntersection();
    const res = u.$get(
      { x: 0, y: 0, width: 2, height: 2, radius: 0.5 },
      { x: 0.2, y: 0.2, width: 2, height: 2, radius: 0.5 }
    );
    expect(res.length).toBe(1);
    expect(res[0].length).toBe(10);
    expect(res[0].filter((p) => p.arc).length).toBe(6);
  });
});

describe('StatusBST (RavlTree substitute)', () => {
  test('$insert overwrites an equivalent key instead of duplicating', () => {
    const t = new StatusBST((a, b) => a - b);
    t.$insert(7, 'v1');
    t.$insert(7, 'v2');
    expect(t._a.length).toBe(1);
    expect(t.$get(7)).toBe('v2');
  });

  test('$delete removes the event even after a re-insert (no stale residue)', () => {
    const t = new StatusBST((a, b) => a - b);
    t.$insert(1, 'a');
    t.$insert(2, 'b');
    t.$insert(3, 'c');
    t.$insert(2, 'b2'); // re-insert (re-queued event scenario)
    expect(t._a.length).toBe(3);
    t.$delete(2);
    expect(t._a.length).toBe(2);
    expect(t.$getPrev(3)).toBe('a');
    expect(t.$getNext(1)).toBe('c');
  });
});