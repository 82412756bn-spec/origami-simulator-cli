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
});// ---------------------------------------------------------------------------
// Pipeline-level validity: BP's own spec scenarios through the full pipeline
// (buildTree → computeJunctions → buildStretches → Repository.$complete).
//
// BP expectations (sources):
//   test/specs/pattern/threeFlap.spec.ts "Validity checks":
//     - "Checks nested overlaps":          $isValid false
//     - "Checks delta point" (×6 perms):   $isValid false
//     - "Checks delta point in a legal layout": $isValid false
//   test/specs/pattern/searching.spec.ts "Pattern-not-found notification":
//     - "Signifies when no pattern is found": $isValid true, $pattern null,
//       patternNotFound true (ours: 0 configurations — same observable
//       outcome; the notification signal is app-level, not ported)
//   src/core/design/layout/generators/configGenerator.ts:43:
//     - `if(!repo.$isValid) return; // No need to search` — an invalid repo
//       yields NO configurations (search skipped altogether).
// ---------------------------------------------------------------------------

const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');

function repoFor(edges, flaps, stretchId) {
  const t = buildTree(edges, flaps);
  const js = JT.computeJunctions(t).filter((j) => j.$valid);
  const st = S.buildStretches(js).find((s) => s.id === stretchId);
  if (!st) throw new Error(`stretch ${stretchId} not found`);
  const repo = new C.Repository(st.junctions, t);
  repo.$complete();
  return repo;
}

const star = (pairs) => pairs.map(([n2, length]) => ({ n1: 0, n2, length }));
const fl = (specs) =>
  specs.map(([id, x, y]) => ({ id, x, y, width: 0, height: 0 }));

describe('pipeline validity vs BP spec scenarios', () => {
  test('nested overlaps (BP threeFlap "Checks nested overlaps"): invalid, 0 configs', () => {
    // Overlap 1-3 strictly inside 1-2 without a common side.
    const repo = repoFor(
      star([[1, 10], [2, 10], [3, 1]]),
      fl([[1, 0, 0], [2, 16, 16], [3, 8, 8]]),
      '1,2,3'
    );
    expect(repo.$isValid).toBe(false);
    expect(repo.$configurations.length).toBe(0);
  });

  test('delta point (BP threeFlap "Checks delta point", all 6 perms): invalid, 0 configs', () => {
    // BP: flaps at (139,0) r80 / (73,124) r60 / (84,125) r56, all
    // permutations of ids; $isValid false and the search is skipped.
    const THREE_PERMUTATION = [
      [1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1],
    ];
    const SPOTS = [
      [139, 0, 80],
      [73, 124, 60],
      [84, 125, 56],
    ];
    for (const [a, b, c] of THREE_PERMUTATION) {
      const ids = [a, b, c];
      const repo = repoFor(
        ids.map((id, i) => ({ n1: 0, n2: id, length: SPOTS[i][2] })),
        ids.map((id, i) => ({ id, x: SPOTS[i][0], y: SPOTS[i][1], width: 0, height: 0 })),
        '1,2,3'
      );
      expect(repo.$isValid).toBe(false);
      expect(repo.$configurations.length).toBe(0);
    }
  });

  test('delta point in legal layout (BP threeFlap): invalid, 0 configs', () => {
    // Delta point at (8,4) lies inside flap 3's circle; BP still rejects
    // (no staged construction), and skips the search.
    const repo = repoFor(
      [{ n1: 0, n2: 2, length: 12 }, { n1: 0, n2: 1, length: 2 }, { n1: 0, n2: 3, length: 9 }],
      fl([[1, 10, 5], [2, 19, 16], [3, 0, 0]]),
      '1,2,3'
    );
    expect(repo.$isValid).toBe(false);
    expect(repo.$configurations.length).toBe(0);
  });

  test('no pattern (BP searching "Signifies when no pattern is found"): valid, 0 configs', () => {
    // $isValid TRUE but the generator finds nothing — same observable
    // outcome as BP's $pattern=null + patternNotFound notification.
    const repo = repoFor(
      [{ n1: 2, n2: 0, length: 10 }, { n1: 2, n2: 1, length: 2 }, { n1: 2, n2: 3, length: 2 }],
      fl([[0, 0, 0], [1, 11, 5], [3, 7, 10]]),
      '0,1,3'
    );
    expect(repo.$isValid).toBe(true);
    expect(repo.$configurations.length).toBe(0);
  });
});