'use strict';

/**
 * Junction-layer port tests (junction/validJunction/invalidJunction/invasion/
 * rectangle/aabb/aabbSide/heap trio).
 *
 * Expected values below were captured from the BP live oracle (run via tsx
 * on 2026-12-21) and verified bitwise identical on both sides. F1 replicates
 * BP's own junction.spec.ts scenario 1 (tree (0-1:1),(0-2:1),(1-3:3),(2-4:2);
 * flaps 3@(0,0), 4@(5,5)) — BP asserts $s=(5,5) there; reproduced here.
 * See CHANGELOG 2.121.0.
 */

const { AABB } = require('../../src/boxpleat/bp/aabb');
const { createJunction } = require('../../src/boxpleat/bp/junction');
const { ValidJunction, getStructureSignature } = require('../../src/boxpleat/bp/validJunction');
const invasion = require('../../src/boxpleat/bp/invasion');
const { Rectangle } = require('../../src/boxpleat/bp/rectangle');
const { MutableHeap } = require('../../src/boxpleat/bp/mutableHeap');
const { State } = require('../../src/boxpleat/bp/state');
const { makeQuadrantCode } = require('../../src/boxpleat/bp/direction');

// ---------- fixture builders (mirror the oracle) ----------

function buildNode(s) {
  const aabb = new AABB();
  aabb.$update(s.aabb[0], s.aabb[1], s.aabb[2], s.aabb[3]);
  if (s.margin) aabb.$setMargin(s.margin);
  return {
    id: s.id,
    $dist: s.dist,
    $length: s.length,
    $isLeaf: s.isLeaf,
    $AABB: aabb,
  };
}

const NODE0 = { id: 0, dist: 0, length: 0, isLeaf: false, aabb: [0, 0, 0, 0], margin: 0 };

describe('createJunction — valid junction (BP junction.spec scenario 1)', () => {
  test('reproduces BP spec: $s=(5,5), valid, oriented JSON', () => {
    const n3 = buildNode({ id: 3, dist: 4, length: 3, isLeaf: true, aabb: [0, 0, 0, 0], margin: 0 });
    const n4 = buildNode({ id: 4, dist: 3, length: 2, isLeaf: true, aabb: [5, 5, 5, 5], margin: 0 });
    const n0 = buildNode(NODE0);
    const j = createJunction(n3, n4, n0);
    expect(j.$valid).toBe(true);
    expect(j.$s).toEqual({ x: 5, y: 5 }); // BP junction.spec asserts $s=(5,5)
    expect(j.$o).toEqual({ x: 2, y: 2 });
    expect(j.$f).toEqual({ x: 1, y: 1 });
    expect(j.$tip).toEqual({ x: 0, y: 0 });
    expect(j.$q1).toBe(12); // makeQuadrantCode(3, 0)
    expect(j.$q2).toBe(18); // makeQuadrantCode(4, opposite(0)=2)
    expect(j.$orientedIds).toEqual([3, 4]);
    expect(j.toJSON()).toEqual({
      c: [
        { type: 4, e: 3, q: 0 },
        { type: 2 },
        { type: 4, e: 4, q: 2 },
        { type: 2 },
      ],
      f: { x: 1, y: 1 },
      ox: 2,
      oy: 2,
      sx: 5,
    });
  });
});

describe('InvalidJunction', () => {
  test('overlapping flaps are invalid; polygon non-empty via RRIntersection', () => {
    const n1 = buildNode({ id: 1, dist: 0, length: 0, isLeaf: true, aabb: [10, 10, 0, 0], margin: 1 });
    const n2 = buildNode({ id: 2, dist: 3, length: 0, isLeaf: true, aabb: [15, 15, 5, 5], margin: 1 });
    const n0 = buildNode(NODE0);
    const j = createJunction(n1, n2, n0);
    expect(j.$valid).toBe(false);
    expect(j.$processed).toBe(false);
    const poly = j.$getPolygon();
    // Two passes (second because _dist > 0): 6-point arc polygons
    expect(poly.length).toBe(2);
    expect(poly[0].length).toBe(6);
    expect(poly[1].length).toBe(6);
    const arcs0 = poly[0].filter((p) => p.arc);
    expect(arcs0.length).toBe(2);
    expect(arcs0.map((p) => p.r).sort()).toEqual([1, 4]);
    expect(j.$processed).toBe(true);
  });
});

describe('ValidJunction covering chain', () => {
  const mk = (aId, bId, data) =>
    new ValidJunction(
      buildNode({ id: aId, dist: 0, length: 0, aabb: [0, 0, 0, 0], margin: 0 }),
      buildNode({ id: bId, dist: 0, length: 0, aabb: [0, 0, 0, 0], margin: 0 }),
      { lca: buildNode(NODE0), ...data }
    );

  test('practical covering: covered-by-covered does not cover', () => {
    const jA = mk(1, 2, { s: { x: 5, y: 5 }, o: { x: 2, y: 2 }, f: { x: 1, y: 1 }, dir: 0, tip: { x: 0, y: 0 } });
    const jB = mk(2, 3, { s: { x: 4, y: 6 }, o: { x: 1, y: 3 }, f: { x: 1, y: -1 }, dir: 2, tip: { x: 5, y: 0 } });
    const jC = mk(3, 4, { s: { x: 3, y: 3 }, o: { x: 4, y: 4 }, f: { x: -1, y: 1 }, dir: 1, tip: { x: 0, y: 5 } });
    jB.$setGeometricallyCoveredBy(jA);
    jC.$setGeometricallyCoveredBy(jB);
    // A covers B; B covers C geometrically, but B is covered by A, so
    // practically C is NOT covered.
    expect(jA.$isCovered).toBe(false);
    expect(jB.$isCovered).toBe(true);
    expect(jC.$isCovered).toBe(false);
    expect(jA.$getCovering()).toEqual([]);
    expect(jB.$getCovering().map((x) => [x.$a.id, x.$b.id])).toEqual([[1, 2]]);
    expect(jC.$getCovering()).toEqual([]);
    // v0.7 note: unequal comparison rectangles can be mutually "closer"
    expect(jA.$isCloserThan(jB)).toBe(true);
    expect(jB.$isCloserThan(jA)).toBe(true);
    const r = jA.$getBaseRectangle(3);
    expect([r.p1.x, r.p1.y, r.p2.x, r.p2.y]).toEqual([1, 1, 3, 3]);
    const oriented = jA.$toOrientedJSON({ x: -1, y: 1 });
    expect(oriented.f).toEqual({ x: -1, y: 1 });
    expect(oriented.c[0].e).toBe(2); // swapped
    expect(oriented.c[2].e).toBe(1);
    expect(jA.$involves(1)).toBe(true);
    expect(jA.$involves(9)).toBe(false);
    expect(typeof getStructureSignature([jA, jB])).toBe('string');
    jB.$resetCovering();
    expect(jB.$isCovered).toBe(false);
  });
});

describe('invasion (small flap carving)', () => {
  // a(id10) small flap x∈[6,8] y∈[0,1]; b(id20) x∈[-4,4] y∈[10.5,20],
  // $dist 9.6 → valid junction s=(2,9.5), o=(7.6,0.1) → invasion on b.
  const build = () => {
    const n0 = buildNode(NODE0);
    const n10 = buildNode({ id: 10, dist: 0, length: 3, isLeaf: true, aabb: [1, 8, 0, 6], margin: 0 });
    const n20 = buildNode({ id: 20, dist: 9.6, length: 8, isLeaf: true, aabb: [20, 4, 10.5, -4], margin: 0 });
    const n5 = buildNode({ id: 5, dist: 6, length: 0, isLeaf: false, aabb: [0, 0, 0, 0], margin: 0 });
    return { n0, n10, n20, n5, nodes: { 0: n0, 5: n5, 10: n10, 20: n20 } };
  };

  test('$invasion on the large flap with correct quadrant', () => {
    const { n0, n10, n20 } = build();
    const j = createJunction(n10, n20, n0);
    expect(j.$valid).toBe(true);
    const inv = j.$invasion;
    expect(inv).not.toBeNull();
    expect(inv.flap.id).toBe(20);
    expect(inv.invader.id).toBe(10);
    expect(inv.q).toBe(3);
    expect(inv.o.x).toBeCloseTo(7.6, 10);
    expect(inv.o.y).toBeCloseTo(0.1, 10);
  });

  test('updateInvasions/getInvasions/isCarvedQuadrant/fitsAt boundary', () => {
    const { n0, n10, n20 } = build();
    const j = createJunction(n10, n20, n0);
    invasion.updateInvasions([j]);
    const invs = invasion.getInvasions(20);
    expect(invs.length).toBe(1);
    expect(invs[0].flap.id).toBe(20);
    expect(invasion.isCarvedQuadrant(makeQuadrantCode(20, 3))).toBe(true);
    // fitsAt: 2*7.6 < 8 + 2r → r > 2.6 (strict)
    expect(invasion.fitsAt(invs[0], 0)).toBe(false);
    expect(invasion.fitsAt(invs[0], 2.6)).toBe(false);
    expect(invasion.fitsAt(invs[0], 3.6)).toBe(false);
    expect(invasion.fitsAt(invs[0], 4.6)).toBe(true);
    expect(invasion.fitsAt(invs[0], 8)).toBe(true);
  });

  test('carveLeaf cuts the invasion notch out of the corner', () => {
    const { n0, n10, n20 } = build();
    const j = createJunction(n10, n20, n0);
    invasion.updateInvasions([j]);
    const paths = invasion.carveLeaf(n20, 4);
    expect(paths.length).toBe(1);
    const pts = paths[0];
    // expanded rect (-8, 6.5)-(8, 24) with a notch at the q3 (LR) corner:
    expect(pts[0]).toEqual({ x: -8, y: 6.5 });
    expect(pts[1].x).toBeCloseTo(0.4, 10); // 8 - 7.6
    expect(pts[1].y).toBe(6.5);
    expect(pts[2].x).toBeCloseTo(0.4, 10);
    expect(pts[2].y).toBeCloseTo(6.6, 10); // 6.5 + 0.1
  });

  test('radius / getNewCarvings / rebuild / expandOuter', () => {
    const { n0, n10, n20, n5, nodes } = build();
    const j = createJunction(n10, n20, n0);
    invasion.updateInvasions([j]);
    State.m.$tree.$nodes = nodes;
    const comp5 = { $id: 5, $pending: [20] };
    expect(invasion.radius(20, comp5)).toBeCloseTo(3.6, 10);
    // !fitsAt(3.6) && fitsAt(4.6) → new carving
    expect(invasion.getNewCarvings(comp5, 1)).toEqual([20]);

    const square = [
      { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 },
    ];
    const childComp = { $id: 10, $leaves: [20], $children: [], $outer: [square.map((p) => ({ ...p }))] };
    const comp0 = { $id: 0, $leaves: [20], $children: [childComp], $outer: [square.map((p) => ({ ...p }))] };
    // node0.$length=0, node10.$length=3 → carveLeaf(n10, 3+1, 3+1)
    const rebuilt = invasion.rebuild(comp0, new Set([20]), 1, 1);
    expect(rebuilt.length).toBe(1);
    expect(rebuilt[0].map((p) => [p.x, p.y])).toEqual([
      [2, -4], [12, -4], [12, 5], [2, 5],
    ]);

    const expanded = invasion.expandOuter({ $outer: [square.map((p) => ({ ...p }))] }, 2);
    expect(expanded[0].map((p) => [p.x, p.y])).toEqual([
      [-2, -2], [12, -2], [12, 12], [-2, 12],
    ]);
    const hole = [
      { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y:2 },
    ];
    hole.isHole = true;
    // span 2 ≤ units*2 = 4 → skipped
    expect(invasion.expandOuter({ $outer: [hole] }, 2)).toEqual([]);
  });
});

describe('Rectangle / MutableHeap / AABB units', () => {
  test('Rectangle normalizes corners, contains, eq', () => {
    const r1 = new Rectangle({ x: 2, y: 2 }, { x: 0, y: 0 });
    const r2 = new Rectangle({ x: 0.5, y: 0.5 }, { x: 1.5, y: 1.5 });
    expect([r1.p1.x, r1.p1.y, r1.p2.x, r1.p2.y]).toEqual([0, 0, 2, 2]);
    expect(r1.$contains(r2)).toBe(true);
    expect(r2.$contains(r1)).toBe(false);
    expect(r1.eq(new Rectangle({ x: 0, y: 0 }, { x: 2, y: 2 }))).toBe(true);
    expect(r1.eq(r2)).toBe(false);
  });

  test('MutableHeap insert/remove/notifyUpdate/pop', () => {
    const heap = new MutableHeap((a, b) => a.k - b.k);
    const e1 = { k: 3 };
    const e2 = { k: 1 };
    const e3 = { k: 2 };
    heap.$insert(e1);
    heap.$insert(e2);
    heap.$insert(e3);
    const order1 = [...heap].map((e) => e.k);
    expect(order1).toEqual([1, 3, 2]); // heap-internal order
    heap.$remove(e1);
    expect([...heap].map((e) => e.k)).toEqual([1, 2]);
    e3.k = 9;
    heap.$notifyUpdate(e3);
    expect(heap.$pop().k).toBe(1);
    expect(heap.$pop().k).toBe(9);
    expect(heap.$size).toBe(0);
    expect(heap.$isEmpty).toBe(true);
  });

  test('AABB values/points/roundedRect/path/intersects + side cache', () => {
    const box = new AABB();
    box.$update(4, 6, 1, 2);
    box.$setMargin(0.5);
    const other = new AABB();
    other.$update(5, 7, 0, 1);
    expect(box.$toValues()).toEqual([4, 6, 1, 2]);
    expect(box.$points.map((p) => [p.x, p.y])).toEqual([
      [6, 4], [2, 4], [2, 1], [6, 1],
    ]);
    expect(box.$toRoundedRect(1)).toEqual({
      x: 2, y: 1, width: 4, height: 3, radius: 1.5,
    });
    expect(box.$toPath().map((p) => [p.x, p.y])).toEqual([
      [6.5, 4.5], [1.5, 4.5], [1.5, 0.5], [6.5, 0.5],
    ]);
    expect(box.$intersects(other, 0)).toBe(true);
    expect(box.$intersects(other, 5)).toBe(true);
    expect(box.$toArray()).toEqual([4.5, 6.5, 0.5, 1.5]);

    const parent = new AABB();
    parent.$update(0, 0, 0, 0);
    const child = new AABB();
    child.$update(5, 8, 2, 3);
    expect(parent.$addChild(child)).toBe(true);
    expect(parent.$toArray()).toEqual([5, 8, 2, 3]);
    child.$update(6, 9, 1, 2);
    parent.$updateChild(child);
    expect(parent.$toArray()).toEqual([6, 9, 1, 2]);
    parent.$removeChild(child);
    expect(parent.$toArray()).toEqual([0, 0, 0, 0]);
  });
});