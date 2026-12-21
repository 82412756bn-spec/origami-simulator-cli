'use strict';

/**
 * Contour-layer port tests (rawPiece / leafGroup / regularization /
 * combine / stacking / direction / state).
 *
 * Expected values below were verified bitwise against the BP live oracle
 * (BP Studio run via tsx on 2026-12-21 with identical fixtures).
 * See CHANGELOG 2.119.0.
 */

const { State, resetState } = require('../../src/boxpleat/bp/state');
const { createRawPieces, getQuadrantShape } = require('../../src/boxpleat/bp/rawPiece');
const { collectNodeSets, createLeafSets, extractInvalidGroups } = require('../../src/boxpleat/bp/leafGroup');
const { regularize } = require('../../src/boxpleat/bp/regularization');
const { combineContour, tryInsert } = require('../../src/boxpleat/bp/combine');
const { Stacking } = require('../../src/boxpleat/bp/sweep/stacking');
const dir = require('../../src/boxpleat/bp/direction');
const { Point } = require('../../src/boxpleat/bp/geometry');

// ---------- fixture builders (same geometry as the oracle run) ----------

const rect = (x1, y1, x2, y2) => [
  { x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 },
];
const aabb = (t, r, b, l) => ({ $toValues: () => [t, r, b, l] });
// BP-faithful numeric quadrant codes ((id << 2) | q); rawPiece.qOf accepts both.
const mkQ = (id, q) => (id << 2) | q;

function mkJunction(a, b, opts) {
  return {
    $a: a, $b: b, $valid: opts.valid, $o: opts.o,
    $q1: mkQ(a.id, opts.q1), $q2: mkQ(b.id, opts.q2),
    $invasion: opts.invasion || null,
    $getCovering: () => opts.covering || [],
    $involves(id) { return this.$a.id === id || this.$b.id === id; },
  };
}

function mkLeaf(id, dist, box) {
  return { id, $isLeaf: true, $dist: dist, $length: 0, $AABB: aabb(...box), $leaves: [] };
}

function mkNode(id, dist, length, leaves) {
  return {
    id, $isLeaf: false, $dist: dist, $length: length,
    $AABB: aabb(-99, 99, -99, 99), $leaves: leaves, $children: [], $parent: null,
    $graphics: {
      $roughContours: [], $traceContours: [], $patternContours: [],
      $orphans: [], $contours: [],
    },
  };
}

function setState(junctions, stretches, nodes) {
  resetState();
  for (const j of junctions) State.$junctions.set(`${j.$a.id}-${j.$b.id}`, j);
  for (const [i, st] of (stretches || []).entries()) {
    State.$stretches.set(`st${i}`, st);
  }
  State.m.$tree.$nodes = nodes;
}

const serPath = (path) => ({
  pts: path.map((p) => [p.x, p.y]),
  isHole: path.isHole === undefined ? null : Boolean(path.isHole),
});

const serPieces = (pieces) => pieces.map((p) => ({
  pts: p.map((pt) => [pt.x, pt.y]),
  carvings: (p.carvings || []).map((c) => ({
    rect: c.rect, always: c.always,
    alwaysByQ: [...c.alwaysByQuadrant], digestedByQ: [...c.digested],
  })),
}));

function buildA() {
  const root = mkNode(0, 0, 2, []);
  const leaf9 = mkLeaf(9, 2, [3, 1, 1, -1]);
  const leaf19 = mkLeaf(19, 2, [3, 5, 1, 3]);
  const leaf5 = mkLeaf(5, 2, [2.5, 0.5, 1.5, -0.5]);
  root.$leaves = [leaf9, leaf19, leaf5];
  const j9_19 = mkJunction(leaf9, leaf19, { valid: true, o: { x: 0.5, y: 0.5 }, q1: 0, q2: 2 });
  const j5_9 = mkJunction(leaf5, leaf9, {
    valid: true, o: { x: 0.4, y: 0.4 }, q1: 0, q2: 2,
    invasion: { flap: leaf9, invader: leaf5, q: 2, o: { x: 0.4, y: 0.4 } },
  });
  const j5_19 = mkJunction(leaf5, leaf19, { valid: false, o: { x: 0.1, y: 0.1 }, q1: 0, q2: 2 });
  return {
    root, leaf9, leaf19, leaf5, j9_19, j5_9, j5_19,
    junctions: [j9_19, j5_9, j5_19],
    nodes: { 0: root, 9: leaf9, 19: leaf19, 5: leaf5 },
  };
}

// ======================================================================

describe('BP rawPiece port (oracle-verified)', () => {
  test('createRawPieces: invasion corner carved, digested corner deferred', () => {
    const A = buildA();
    setState(A.junctions, [], A.nodes);
    const pieces = serPieces(createRawPieces(A.root, A.leaf9, []));
    expect(pieces).toEqual([
      {
        pts: [[-5, -2.6], [-4.6, -2.6], [-4.6, -3], [5, -3], [5, 7], [-5, 7]],
        carvings: [{
          rect: { x1: -5, y1: -3, x2: 5, y2: 7 },
          always: [{ x1: -5, y1: -3, x2: -4.6, y2: -2.6 }],
          alwaysByQ: [[], [], [{ x1: -5, y1: -3, x2: -4.6, y2: -2.6 }], []],
          digestedByQ: [[{ x1: 4.5, y1: 6.5, x2: 5, y2: 7 }], [], [], []],
        }],
      },
    ]);
  });

  test('createRawPieces: covered digested junction is not carved at all', () => {
    const A = buildA();
    setState(A.junctions, [], A.nodes);
    const pieces = serPieces(createRawPieces(A.root, A.leaf9, [A.j9_19]));
    expect(pieces[0].carvings[0].digestedByQ).toEqual([[], [], [], []]);
    expect(pieces[0].carvings[0].always).toEqual([
      { x1: -5, y1: -3, x2: -4.6, y2: -2.6 },
    ]);
  });

  test('createRawPieces: other-flap-inside junction defers to digested', () => {
    const A = buildA();
    setState(A.junctions, [], A.nodes);
    const pieces19 = serPieces(createRawPieces(A.root, A.leaf19, []));
    expect(pieces19[0].pts).toEqual([[-1, -3], [9, -3], [9, 7], [-1, 7]]);
    expect(pieces19[0].carvings[0].digestedByQ[2]).toEqual([
      { x1: -1, y1: -3, x2: -0.5, y2: -2.5 },
    ]);
    const pieces5 = serPieces(createRawPieces(A.root, A.leaf5, []));
    expect(pieces5[0].pts).toEqual([[-4.5, -2.5], [4.5, -2.5], [4.5, 6.5], [-4.5, 6.5]]);
    expect(pieces5[0].carvings[0].digestedByQ[0]).toEqual([
      { x1: 4.1, y1: 6.1, x2: 4.5, y2: 6.5 },
    ]);
  });

  test('getQuadrantShape: carves digested corners of the traced quadrant only', () => {
    const A = buildA();
    setState(A.junctions, [], A.nodes);
    const pieces = createRawPieces(A.root, A.leaf9, []);
    const shape0 = getQuadrantShape(pieces[0], 0);
    expect(shape0.map(serPath)).toEqual([
      {
        pts: [[-5, -2.6], [-4.6, -2.6], [-4.6, -3], [5, -3], [5, 6.5], [4.5, 6.5], [4.5, 7], [-5, 7]],
        isHole: null,
      },
    ]);
    expect(getQuadrantShape(pieces[0], 2)).toBeNull();
  });
});

describe('BP leafGroup port (oracle-verified)', () => {
  test('collectNodeSets / createLeafSets / extractInvalidGroups', () => {
    const A = buildA();
    const leaf29 = mkLeaf(29, 2, [3, 31, 1, 29]);
    const j19_29 = mkJunction(A.leaf19, leaf29, { valid: false, o: { x: 0.2, y: 0.2 }, q1: 0, q2: 2 });
    const nsA = { $leaves: [9, 19], $quadrantCoverage: new Map() };
    const nsB = { $leaves: [19, 5], $quadrantCoverage: new Map() };
    const nsC = { $leaves: [7], $quadrantCoverage: new Map() };
    const st1 = { $repo: { $pattern: {}, $nodeSet: { $leaves: [19, 5] } } };
    const st2 = { $repo: { $pattern: null, $nodeSet: { $leaves: [9] } } };
    setState([...A.junctions, j19_29], [st1, st2], { ...A.nodes, 29: leaf29 });

    const inside = new Set([9, 19, 5]);
    const collected = collectNodeSets([nsA], [nsA, nsB, nsC], inside);
    expect(collected).toEqual([nsA, nsB]);

    const remaining = new Set(inside);
    const leafSets = createLeafSets([nsA, nsB], remaining);
    expect(leafSets.map((ls) => ({
      ids: [...ls], overlapping: Boolean(ls.hasOverlapping),
    }))).toEqual([
      { ids: [9, 19], overlapping: true },
      { ids: [19, 5], overlapping: true },
    ]);
    expect([...remaining].sort((a, b) => a - b)).toEqual([]);

    const rem2 = new Set([9, 19, 5]);
    const groups = extractInvalidGroups([9, 19, 5], rem2);
    // group/member order is implementation-defined; the partition is not
    const norm = groups.map((g) => [...g].sort((a, b) => a - b))
      .sort((a, b) => a[0] - b[0]);
    expect(norm).toEqual([[5, 19]]);
    expect([...rem2].sort((a, b) => a - b)).toEqual([9]);
  });
});

describe('BP regularization port (oracle-verified)', () => {
  test('narrow gap between children becomes one orphan band + glued inner', () => {
    const root = mkNode(0, 0, 1, []);
    const leaf9 = mkLeaf(9, 1, [2, 2, 0, 0]);
    const leaf19 = mkLeaf(19, 1, [2, 5, 0, 3]);
    root.$leaves = [leaf9, leaf19];
    const bigOuter = rect(-1, -1, 6, 3);
    const sq1 = rect(0, 0, 2, 2);
    const sq2 = rect(3, 0, 5, 2);
    const P = (pts) => pts.map((q) => (Array.isArray(q) ? new Point(q[0], q[1]) : new Point(q.x, q.y)));
    const contour = {
      $outer: [P(bigOuter)],
      $inner: [P(sq1), P(sq2)],
      $leaves: [9, 19],
      $raw: false,
    };
    const rough = {
      $leaves: [9, 19],
      $outer: [bigOuter],
      $children: [
        { $id: 1, $leaves: [9], $outer: [sq1] },
        { $id: 2, $leaves: [19], $outer: [sq2] },
      ],
    };
    root.$graphics.$roughContours = [rough];
    const nodes = {
      0: root,
      1: { id: 1, $dist: 1, $length: 1, $isLeaf: false },
      2: { id: 2, $dist: 1, $length: 1, $isLeaf: false },
      9: leaf9, 19: leaf19,
    };
    const j9_19 = mkJunction(leaf9, leaf19, { valid: true, o: { x: 0.5, y: 0.5 }, q1: 0, q2: 2 });
    setState([j9_19], [], nodes);

    regularize(root, [contour]);

    expect(root.$graphics.$orphans).toEqual([
      [{ x: 2, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 2 }, { x: 2, y: 2 }],
    ]);
    expect(contour.$inner.map(serPath)).toEqual([
      {
        pts: [[0, 0], [2, 0], [3, 0], [5, 0], [5, 2], [3, 2], [2, 2], [0, 2]],
        isHole: false,
      },
    ]);
  });
});

describe('BP combineContour port (oracle-verified)', () => {
  test('pattern contour insertion + regularization + graphical contours', () => {
    const root = mkNode(0, 0, 1, []);
    const leaf9 = mkLeaf(9, 1, [2, 2, 0, 0]);
    const leaf19 = mkLeaf(19, 1, [2, 5, 0, 3]);
    root.$leaves = [leaf9, leaf19];
    const P = (pts) => pts.map((q) => (Array.isArray(q) ? new Point(q[0], q[1]) : new Point(q.x, q.y)));
    const c1 = {
      id: 1, $isLeaf: false, $dist: 1, $length: 1, $parent: root,
      $graphics: {
        $patternContours: [],
        $traceContours: [{ $outer: [P(rect(0, 0, 2, 2))], $inner: [], $leaves: [9], $raw: false }],
      },
    };
    const c2 = {
      id: 2, $isLeaf: false, $dist: 1, $length: 1, $parent: root,
      $graphics: {
        $patternContours: [],
        $traceContours: [{ $outer: [P(rect(3, 0, 5, 2))], $inner: [], $leaves: [19], $raw: false }],
      },
    };
    root.$children = [c1, c2];
    const pc1 = P([[1, 0], [1, 2]]);
    pc1.$repo = 'r1';
    pc1.$ids = [0];
    pc1.$leaves = [9];
    c1.$graphics.$patternContours = [pc1];
    const bigOuter = rect(-1, -1, 6, 3);
    root.$graphics.$traceContours = [
      {
        $outer: [P(bigOuter)],
        $inner: [P(rect(0, 0, 2, 2)), P(rect(3, 0, 5, 2))],
        $leaves: [9, 19],
        $raw: false,
      },
    ];
    root.$graphics.$roughContours = [
      {
        $leaves: [9, 19],
        $outer: [bigOuter],
        $children: [
          { $id: 1, $leaves: [9], $outer: [rect(0, 0, 2, 2)] },
          { $id: 2, $leaves: [19], $outer: [rect(3, 0, 5, 2)] },
        ],
      },
    ];
    const nodes = {
      0: root,
      1: { id: 1, $dist: 1, $length: 1, $isLeaf: false },
      2: { id: 2, $dist: 1, $length: 1, $isLeaf: false },
      9: leaf9, 19: leaf19,
    };
    const j9_19 = mkJunction(leaf9, leaf19, { valid: true, o: { x: 0.5, y: 0.5 }, q1: 0, q2: 2 });
    setState([j9_19], [], nodes);

    combineContour(root);

    expect(
      root.$graphics.$contours.map((c) => ({
        outer: serPath(c.outer),
        inner: (c.inner || []).map(serPath),
      }))
    ).toEqual([
      {
        outer: { pts: [[-1, -1], [6, -1], [6, 3], [-1, 3]], isHole: null },
        inner: [
          { pts: [[0, 2], [1, 2], [1, 0], [0, 0]], isHole: null },
          { pts: [[2, 2], [5, 2], [5, 0], [2, 0]], isHole: null },
        ],
      },
    ]);
    expect(root.$graphics.$orphans).toEqual([
      [{ x: 2, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 2 }, { x: 2, y: 2 }],
    ]);
  });
});

describe('BP Stacking port (oracle-verified)', () => {
  const rectPts = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
  const toPts = (a) => a.map(([x, y]) => ({ x, y }));
  const rev = (a) => [...a].reverse();

  test('flat set: every path is its own outer', () => {
    const st = new Stacking();
    const contours = st.$get(
      toPts(rectPts(0, 0, 4, 4)),
      toPts(rectPts(1, 1, 2, 2)),
      toPts(rectPts(2.5, 2.5, 3.5, 3.5)),
      toPts(rectPts(6, 6, 7, 7))
    );
    expect(contours.map((c) => ({
      outer: c.outer.map((p) => [p.x, p.y]),
      inner: c.inner.length,
    }))).toEqual([
      { outer: [[0, 0], [4, 0], [4, 4], [0, 4]], inner: 0 },
      { outer: [[1, 1], [2, 1], [2, 2], [1, 2]], inner: 0 },
      { outer: [[2.5, 2.5], [3.5, 2.5], [3.5, 3.5], [2.5, 3.5]], inner: 0 },
      { outer: [[6, 6], [7, 6], [7, 7], [6, 7]], inner: 0 },
    ]);
  });

  test('nested set: CW holes stack under their outer', () => {
    const st = new Stacking();
    const contours = st.$get(
      toPts(rectPts(0, 0, 4, 4)),
      toPts(rev(rectPts(1, 1, 2, 2))),
      toPts(rev(rectPts(2.5, 2.5, 3.5, 3.5))),
      toPts(rectPts(6, 6, 7, 7))
    );
    expect(contours.map((c) => ({
      outer: c.outer.map((p) => [p.x, p.y]),
      inner: c.inner.map((p) => p.map((q) => [q.x, q.y])),
    }))).toEqual([
      {
        outer: [[0, 0], [4, 0], [4, 4], [0, 4]],
        inner: [
          [[1, 2], [2, 2], [2, 1], [1, 1]],
          [[2.5, 3.5], [3.5, 3.5], [3.5, 2.5], [2.5, 2.5]],
        ],
      },
      { outer: [[6, 6], [7, 6], [7, 7], [6, 7]], inner: [] },
    ]);
  });
});

describe('BP tryInsert port (oracle-verified)', () => {
  const P = (x, y) => new Point(x, y);
  const square = () => [P(0, 0), P(4, 0), P(4, 4), P(0, 4)];

  test('chord cutting a corner picks the smaller-area replacement', () => {
    const path = square();
    const insert = [P(2, 0), P(0, 2)];
    expect(tryInsert(path, insert)).toBe(true);
    // backward replacement won (area 14 vs forward 6, original 16)
    expect(path.map((p) => [p.x, p.y])).toEqual([
      [4, 0], [4, 4], [0, 4], [0, 2], [2, 0],
    ]);
  });

  test('insert along the path is a no-op success', () => {
    const path = square();
    const insert = [P(1, 0), P(3, 0)];
    expect(tryInsert(path, insert)).toBe(true);
    expect(path.map((p) => [p.x, p.y])).toEqual([
      [0, 0], [4, 0], [4, 4], [0, 4],
    ]);
  });

  test('ends off the path fail', () => {
    const path = square();
    const insert = [P(1, 1), P(2, 2)];
    expect(tryInsert(path, insert)).toBe(false);
  });
});

describe('direction helpers (BP shared/types/direction port)', () => {
  test('quadrant code packing/unpacking round-trips', () => {
    expect(dir.makeQuadrantCode(9, 2)).toBe((9 << 2) | 2);
    expect(dir.getNodeId((9 << 2) | 2)).toBe(9);
    expect(dir.getQuadrant((9 << 2) | 2)).toBe(2);
    expect(dir.quadrantNumber).toBe(4);
    expect(dir.opposite(0)).toBe(2);
    expect(dir.opposite(3)).toBe(1);
    expect(dir.makePerQuadrant((q) => q * 2)).toEqual([0, 2, 4, 6]);
    expect(dir.SlashDirection).toEqual({ FW: 0, BW: 1 });
  });
});

describe('lightweight State registry', () => {
  test('resetState clears all three registries', () => {
    setState(
      [{ $a: { id: 1 }, $b: { id: 2 } }],
      [{ x: 1 }],
      { 1: {} }
    );
    expect(State.$junctions.size).toBe(1);
    expect(State.$stretches.size).toBe(1);
    expect(State.m.$tree.$nodes).toEqual({ 1: {} });
    resetState();
    expect(State.$junctions.size).toBe(0);
    expect(State.$stretches.size).toBe(0);
    expect(State.m.$tree.$nodes).toEqual({});
  });
});