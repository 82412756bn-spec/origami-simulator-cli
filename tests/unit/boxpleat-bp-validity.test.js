'use strict';

/**
 * BP Studio validity-checks port (src/boxpleat/bp/validity.js).
 *
 * Oracle: /tmp/bps/oracle_validity.ts runs BP Studio's REAL
 * Quadrant.$checkValidity + ValidJunction (via `npx tsx --tsconfig
 * test/tsconfig.json`) on the same hand-built scenarios; the expected
 * booleans below are copied from its output (2026-12-21):
 *
 *   nested-common:    true    (nested overlaps with a common side are
 *                              relayable — BP v0.8.0 staircase case)
 *   nested-no-common: false   (nested without common side → concave corner)
 *   delta-false:      false   (delta point inside the circle, r=0.5)
 *   delta-valid:      true    (delta point outside the circle, r=1)
 *
 * The distance source is shared by construction: the oracle injects a
 * constant d3 = r, and our side reads the same r from buildTree/distTriple
 * (edge lengths). What is under test is the check LOGIC.
 *
 * Crossing-junction detection is a verbatim port of BP's private
 * Repository._hasCrossingJunctions; it is smoke-tested here against
 * hand-computed expectations (BP's copy is unreachable without the full
 * prototype machinery).
 */

const { buildTree, distTriple } = require('../../src/boxpleat/bp/tree');
const V = require('../../src/boxpleat/bp/validity');

/** JSON junction between flap 0 (q 0) and flap 1 (q 2) with overlap. */
function junction(ox, oy) {
  return {
    c: [
      { type: 0, e: 0, q: 0 },
      { type: 1 },
      { type: 0, e: 1, q: 2 },
      { type: 1 },
    ],
    f: { x: 1, y: 1 },
    ox,
    oy,
    sx: 1,
  };
}

function treeWith(L) {
  return buildTree([
    { n1: 0, n2: 1, length: L },
    { n1: 1, n2: 2, length: L },
    { n1: 2, n2: 3, length: L },
  ]);
}

describe('BP validity oracle (Quadrant.$checkValidity, live 2026-12-21)', () => {
  test('nested overlaps with common side are relayable (true)', () => {
    const tree = treeWith(1);
    expect(distTriple(tree, 1, 1, 0).d3).toBe(1);
    expect(
      V.quadrantIsValid(0, [junction(0.3, 0.3), junction(0.3, 0.1)], tree)
    ).toBe(true);
  });

  test('nested overlaps without common side are invalid (false)', () => {
    const tree = treeWith(1);
    expect(
      V.quadrantIsValid(0, [junction(0.4, 0.4), junction(0.2, 0.15)], tree)
    ).toBe(false);
  });

  test('delta point inside the circle is invalid (false)', () => {
    // r = 0.5: |delta| = √2·0.3 ≈ 0.424 < 0.5.
    const tree = treeWith(0.5);
    expect(distTriple(tree, 1, 1, 0).d3).toBe(0.5);
    expect(
      V.quadrantIsValid(0, [junction(0.4, 0.2), junction(0.2, 0.4)], tree)
    ).toBe(false);
  });

  test('delta point outside the circle is valid (true)', () => {
    // r = 1: |delta| = √2·0.8 ≈ 1.131 > 1.
    const tree = treeWith(1);
    expect(
      V.quadrantIsValid(0, [junction(0.4, 0.2), junction(0.2, 0.4)], tree)
    ).toBe(true);
  });
});

describe('checkValidity pipeline', () => {
  test('single junction is always valid (BP short-circuit)', () => {
    const tree = treeWith(1);
    expect(V.checkValidity([junction(0.3, 0.3)], tree)).toBe(true);
  });

  test('crossing tips between distinct flaps are invalid', () => {
    // J1: flap 0 (0,0) → flap 2 (1,1); J2: flap 1 (1,0) → flap 3 (0,1).
    // The tip segments cross; each quadrant group holds one junction, so
    // the crossing test is what rejects them. Hand-computed expectation;
    // the test itself is a verbatim port of BP's _hasCrossingJunctions.
    const tree = treeWith(1);
    const nodes = tree.nodes;
    const pt = (x, y) => ({
      $AABB: { $points: [{ x, y }, { x, y }, { x, y }, { x, y }] },
    });
    Object.assign(nodes.get(0), pt(0, 0));
    Object.assign(nodes.get(1), pt(1, 0));
    Object.assign(nodes.get(2), pt(1, 1));
    Object.assign(nodes.get(3), pt(0, 1));
    const j1 = {
      c: [
        { type: 0, e: 0, q: 0 },
        { type: 1 },
        { type: 0, e: 2, q: 2 },
        { type: 1 },
      ],
      ox: 0.3,
      oy: 0.3,
    };
    const j2 = {
      c: [
        { type: 0, e: 1, q: 0 },
        { type: 1 },
        { type: 0, e: 3, q: 2 },
        { type: 1 },
      ],
      ox: 0.3,
      oy: 0.3,
    };
    expect(V.hasCrossingJunctions([j1, j2], tree)).toBe(true);
    expect(V.checkValidity([j1, j2], tree)).toBe(false);
  });

  test('non-crossing tips stay valid', () => {
    const tree = treeWith(1);
    const nodes = tree.nodes;
    const pt = (x, y) => ({
      $AABB: { $points: [{ x, y }, { x, y }, { x, y }, { x, y }] },
    });
    Object.assign(nodes.get(0), pt(0, 0));
    Object.assign(nodes.get(1), pt(1, 0));
    Object.assign(nodes.get(2), pt(1, 1));
    Object.assign(nodes.get(3), pt(0, 1));
    const j1 = {
      c: [
        { type: 0, e: 0, q: 0 },
        { type: 1 },
        { type: 0, e: 1, q: 2 },
        { type: 1 },
      ],
      ox: 0.3,
      oy: 0.3,
    };
    const j2 = {
      c: [
        { type: 0, e: 2, q: 0 },
        { type: 1 },
        { type: 0, e: 3, q: 2 },
        { type: 1 },
      ],
      ox: 0.3,
      oy: 0.3,
    };
    expect(V.hasCrossingJunctions([j1, j2], tree)).toBe(false);
    expect(V.checkValidity([j1, j2], tree)).toBe(true);
  });
});