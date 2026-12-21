'use strict';

/**
 * Tests for the BP Studio port P0/P1:
 *   P0: exact Fraction + Point/Vector geometry primitives
 *   P1: tree + AABB + junction (ValidJunction / InvalidJunction)
 *
 * Oracle values taken from BP Studio's own test suite:
 *   test/specs/pattern/twoFlap.spec.ts
 */

const { Fraction, toFraction, gcd } = require('../../src/boxpleat/bp/fraction');
const { Point, Vector } = require('../../src/boxpleat/bp/geometry');
const { buildTree, dist, getLCA } = require('../../src/boxpleat/bp/tree');
const { createJunction, ValidJunction, InvalidJunction } = require('../../src/boxpleat/bp/junction');

describe('BP P0: Fraction', () => {
  test('exact arithmetic', () => {
    const a = new Fraction(1, 3);
    const b = new Fraction(1, 6);
    expect(a.add(b).toString()).toBe('1/2');
    expect(a.sub(b).toString()).toBe('1/6');
    expect(a.mul(b).toString()).toBe('1/18');
    expect(a.div(b).toString()).toBe('2');
    expect(new Fraction(2, 4).toString()).toBe('1/2'); // normalized on demand
    expect(new Fraction(2, 4).isIntegral).toBe(false);
    expect(new Fraction(6, 3).isIntegral).toBe(true);
  });

  test('toFraction: 0.25 -> 1/4', () => {
    expect(toFraction(0.25).toString()).toBe('1/4');
    expect(gcd(12, 18)).toBe(6);
  });

  test('comparisons', () => {
    expect(new Fraction(1, 3).lt(new Fraction(1, 2))).toBe(true);
    expect(new Fraction(1, 3).eq(new Fraction(2, 6))).toBe(true);
  });
});

describe('BP P0: Point / Vector', () => {
  test('Point + Vector and Vector ops', () => {
    const p = new Point(1, 2);
    const v = new Vector(3, 4);
    expect(p.$add(v)).toMatchObject({ _x: expect.anything() });
    expect(p.$add(v).x).toBe(4);
    expect(p.$add(v).y).toBe(6);
    expect(v.$length).toBe(5);
    expect(v.$rotate90().x).toBe(-4);
    expect(v.$rotate90().y).toBe(3);
    expect(new Vector(1, 1).$parallel(new Vector(2, 2))).toBe(true);
    expect(new Vector(1, 0).$parallel(new Vector(0, 1))).toBe(false);
  });
});

describe('BP P1: tree + AABB + junction', () => {
  // twoFlap.spec.ts oracle:
  //   flaps radius 6 at (0,0) and (11,5)
  function twoFlapTree() {
    return buildTree(
      [
        { n1: 0, n2: 1, length: 6 },
        { n1: 0, n2: 2, length: 6 },
      ],
      [
        { id: 1, x: 0, y: 0, width: 0, height: 0 },
        { id: 2, x: 11, y: 5, width: 0, height: 0 },
      ]
    );
  }

  test('tree: dist / height / leaf AABB', () => {
    const { nodes, root } = twoFlapTree();
    expect(root.id).toBe(0);
    const a = nodes.get(1);
    const b = nodes.get(2);
    expect(a.$dist).toBe(6);
    expect(b.$dist).toBe(6);
    expect(a.$isLeaf).toBe(true);
    expect(root.$height).toBe(1);
    expect(a.$AABB.$toValues()).toEqual([0, 0, 0, 0]);
    expect(b.$AABB.$toValues()).toEqual([5, 11, 5, 11]);
    expect(dist(a, b, getLCA(a, b))).toBe(12);
  });

  test('twoFlap: valid junction s=(11,5), o=(1,7), f=(1,1), dir=0, tip=(0,0)', () => {
    const { nodes } = twoFlapTree();
    const a = nodes.get(1);
    const b = nodes.get(2);
    const j = createJunction(a, b, getLCA(a, b));
    expect(j).toBeInstanceOf(ValidJunction);
    expect(j.$valid).toBe(true);
    expect(j.$s).toEqual({ x: 11, y: 5 });
    expect(j.$o).toEqual({ x: 1, y: 7 });
    expect(j.$f).toEqual({ x: 1, y: 1 });
    expect(j.$tip).toEqual({ x: 0, y: 0 });
    expect(j.$a.id).toBe(1);
    expect(j.$b.id).toBe(2);
    // BP-faithful numeric quadrant codes: (id << 2) | q
    expect(j.$q1).toBe((1 << 2) | 0);
    expect(j.$q2).toBe((2 << 2) | 2);
  });

  test('coincident flaps are NOT a valid junction (sx=0)', () => {
    const { nodes } = buildTree(
      [
        { n1: 0, n2: 1, length: 6 },
        { n1: 0, n2: 2, length: 6 },
      ],
      [
        { id: 1, x: 0, y: 0, width: 0, height: 0 },
        { id: 2, x: 0, y: 0, width: 0, height: 0 },
      ]
    );
    const j = createJunction(nodes.get(1), nodes.get(2), getLCA(nodes.get(1), nodes.get(2)));
    expect(j).toBeInstanceOf(InvalidJunction);
    expect(j.$valid).toBe(false);
  });
});
