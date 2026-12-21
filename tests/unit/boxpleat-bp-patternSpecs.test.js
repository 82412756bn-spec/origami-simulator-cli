'use strict';

/**
 * Characterization tests: our pattern pipeline (buildTree → computeJunctions
 * → buildStretches → Repository.$complete) measured against BP's own
 * test/specs/pattern/*.spec.ts, repository-level subset (2026-12-21).
 *
 * Result: ALL measured repository-level counts MATCH BP:
 *   twoFlap universal GPS      BP (1,2,1)+2 pieces+slack 0.25 → ours identical
 *   twoFlap double relay       BP (4,1,2) → ours identical
 *   threeFlap ordering (×6)    BP (1,1) → ours identical
 *   positioning                BP (1,1,2) → ours identical
 *   bridge nested relay        BP 1 config / 6 patterns → ours identical
 *   bridge fan-to-joint        BP 1 config / 8 patterns → ours identical
 *
 * Documented gaps (not asserted here; BP asserts deeper or differently):
 *   - Repository.$isValid / $pattern / validity checks (delta point, nested
 *     overlaps): BP's "pattern-not-found" cases signal via $isValid/$pattern
 *     + app-level patternNotFound; ours yields 0 configurations through the
 *     generator finding nothing (same observable outcome, different signal).
 *   - Partition descriptions, device anchors, $getDraggingRange, contour
 *     paths, gadget ridge lines: need the graphics/partition-description
 *     layer (not ported).
 *   - fourFlap/fanRelay deep cases (expectFan helpers, ridge containment).
 *
 * Also pins the buildTree root-derivation fix (BP Tree._setEdge semantics:
 * root = the node that never appears as n2; the old default of 0 silently
 * inverted trees whose root is not node 0).
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');

/** BP generateFromFlaps: star tree from node 0, edge length = radius. */
function genFromFlaps(flapsSpec) {
  const t = buildTree(
    flapsSpec.map(([id, , , r]) => ({ n1: 0, n2: id, length: r })),
    flapsSpec.map(([id, x, y]) => ({ id, x, y, width: 0, height: 0 }))
  );
  return repoFromTree(t);
}

function repoFromTree(t) {
  const js = JT.computeJunctions(t).filter((j) => j.$valid);
  const sts = S.buildStretches(js);
  const id = [...new Set(js.flatMap((j) => [j.$a.id, j.$b.id]))]
    .sort((a, b) => a - b)
    .join(',');
  const st = sts.find((s) => s.id === id);
  if (!st) return null;
  const repo = new C.Repository(st.junctions, t);
  repo.$complete();
  return repo;
}

function runEdgesEdges(edges, flaps, stretchId) {
  const t = buildTree(edges, flaps);
  const js = JT.computeJunctions(t).filter((j) => j.$valid);
  const st = S.buildStretches(js).find((s) => s.id === stretchId);
  if (!st) return { tree: t, repo: null };
  const repo = new C.Repository(st.junctions, t);
  repo.$complete();
  return { tree: t, repo };
}

const TWO_PERMUTATION = [[1, 2], [2, 1]];
const THREE_PERMUTATION = [
  [1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1],
];

describe('twoFlap (BP pattern/twoFlap.spec.ts)', () => {
  test('universal GPS: 1 config / 2 patterns / 1 device / 2 pieces / slack 0.25', () => {
    for (const [a, b] of TWO_PERMUTATION) {
      const repo = genFromFlaps([
        [a, 0, 0, 6],
        [b, 11, 5, 6],
      ]);
      // BP: expectRepo("1,2", 1, 2, 1); gadget.pieces = 2; $slack.value incl 0.25
      expect(repo.$configurations.length).toBe(1);
      const cfg = repo.$configurations[0];
      expect(cfg.$length).toBe(2);
      expect(cfg.$patterns.length).toBe(2);
      for (const pattern of cfg.$patterns) {
        expect(pattern.$devices.length).toBe(1);
        const device = pattern.$devices[0];
        expect(device.$gadgets.length).toBe(1);
        expect(device.$gadgets[0].pieces.length).toBe(2);
        const slack = device.$gadgets[0].$slack;
        expect(slack.flat()).toContain(0.25);
      }
    }
  });

  test('double relay: 4 configs / 1 pattern / 2 devices', () => {
    for (const [a, b] of TWO_PERMUTATION) {
      for (const [x, y] of [[10, 7], [7, 10]]) {
        const repo = genFromFlaps([
          [a, 0, 0, 8],
          [b, x, y, 4],
        ]);
        // BP: expectRepo("1,2", 4, 1, 2)
        expect(repo.$configurations.length).toBe(4);
        for (const cfg of repo.$configurations) {
          expect(cfg.$patterns.length).toBe(1);
          expect(cfg.$patterns[0].$devices.length).toBe(2);
        }
      }
    }
  });
});

describe('threeFlap (BP pattern/threeFlap.spec.ts)', () => {
  test('does not depend on flap id ordering: 1 config / 1 pattern (×6)', () => {
    for (const [a, b, c] of THREE_PERMUTATION) {
      const repo = genFromFlaps([
        [a, 9, 5, 2],
        [b, 0, 0, 8],
        [c, 6, 8, 2],
      ]);
      // BP: expectRepo("1,2,3", 1, 1)
      expect(repo.$configurations.length).toBe(1);
      expect(repo.$configurations[0].$patterns.length).toBe(1);
    }
  });
});

describe('positioning (BP pattern/positioning.spec.ts)', () => {
  test('relayed gadget positioned: 1 config / 1 pattern / 2 devices', () => {
    const { repo } = runEdgesEdges(
      [
        { n1: 0, n2: 1, length: 1 },
        { n1: 0, n2: 2, length: 18 },
        { n1: 0, n2: 3, length: 1 },
      ],
      [
        { id: 1, x: 7, y: 18, width: 0, height: 0 },
        { id: 2, x: 0, y: 0, width: 0, height: 0 },
        { id: 3, x: 9, y: 17, width: 0, height: 0 },
      ],
      '1,2,3'
    );
    // BP: expectRepo("1,2,3", 1, 1, 2)
    expect(repo.$configurations.length).toBe(1);
    expect(repo.$configurations[0].$patterns.length).toBe(1);
    expect(repo.$configurations[0].$patterns[0].$devices.length).toBe(2);
  });
});

describe('bridge (BP pattern/bridge.spec.ts, count level)', () => {
  test('nested relays with a common side at both ends: 1 config / 6 patterns', () => {
    const { repo } = runEdgesEdges(
      [
        { n1: 0, n2: 1, length: 10 },
        { n1: 0, n2: 2, length: 10 },
        { n1: 0, n2: 3, length: 1 },
      ],
      [
        { id: 1, x: 0, y: 0, width: 0, height: 0 },
        { id: 2, x: 16, y: 16, width: 0, height: 0 },
        { id: 3, x: 9, y: 7, width: 0, height: 0 },
      ],
      '1,2,3'
    );
    // BP: expectRepo("1,2,3", 1); config.$patterns.length = 6
    // (BP additionally asserts partition descriptions/anchors/contours —
    // graphics layer, not ported)
    expect(repo.$configurations.length).toBe(1);
    expect(repo.$configurations[0].$patterns.length).toBe(6);
  });

  test('bridges a fan to another joint: 1 config / 8 patterns', () => {
    const { repo } = runEdgesEdges(
      [
        { n1: 0, n2: 1, length: 3 },
        { n1: 0, n2: 2, length: 6 },
        { n1: 0, n2: 7, length: 6 },
        { n1: 0, n2: 5, length: 2 },
        { n1: 1, n2: 3, length: 15 },
        { n1: 1, n2: 4, length: 9 },
        { n1: 2, n2: 6, length: 3 },
        { n1: 2, n2: 8, length: 6 },
      ],
      [
        { id: 3, x: 24, y: 24, width: 0, height: 0 },
        { id: 4, x: 0, y: 24, width: 0, height: 0 },
        { id: 6, x: 9, y: 0, width: 0, height: 0 },
        { id: 8, x: 0, y: 0, width: 0, height: 0 },
        { id: 7, x: 24, y: 0, width: 0, height: 0 },
        { id: 5, x: 8, y: 12, width: 0, height: 0 },
      ],
      '3,5,6,8'
    );
    // BP: expectRepo("3,5,6,8", 1); config.$patterns.length = 8
    expect(repo.$configurations.length).toBe(1);
    expect(repo.$configurations[0].$patterns.length).toBe(8);
  });
});

describe('pattern-not-found (BP pattern/searching.spec.ts, repo-level observable)', () => {
  test('non-rooted tree: stretch exists, 0 configurations', () => {
    const { tree, repo } = runEdgesEdges(
      [
        { n1: 2, n2: 0, length: 10 },
        { n1: 2, n2: 1, length: 2 },
        { n1: 2, n2: 3, length: 2 },
      ],
      [
        { id: 0, x: 0, y: 0, width: 0, height: 0 },
        { id: 1, x: 11, y: 5, width: 0, height: 0 },
        { id: 3, x: 7, y: 10, width: 0, height: 0 },
      ],
      '0,1,3'
    );
    // BP: $isValid true + $pattern null + patternNotFound (app-level).
    // Ours: the stretch exists; the generator yields 0 configurations —
    // same observable outcome ("no pattern"), different signal.
    expect(tree.root.id).toBe(2); // root auto-derived, never n2
    expect(repo).not.toBeNull();
    expect(repo.$configurations.length).toBe(0);
  });

  test('delta-point layout (BP $isValid false): 0 configurations', () => {
    const { repo } = runEdgesEdges(
      [
        { n1: 0, n2: 2, length: 12 },
        { n1: 0, n2: 1, length: 2 },
        { n1: 0, n2: 3, length: 9 },
      ],
      [
        { id: 1, x: 10, y: 5, width: 0, height: 0 },
        { id: 2, x: 19, y: 16, width: 0, height: 0 },
        { id: 3, x: 0, y: 0, width: 0, height: 0 },
      ],
      '1,2,3'
    );
    // BP: repo.$isValid false (delta point check) + $pattern null.
    // Ours: 3 valid junctions, stretch exists, 0 configurations.
    expect(repo).not.toBeNull();
    expect(repo.$configurations.length).toBe(0);
  });
});

describe('buildTree root derivation (BP Tree._setEdge semantics)', () => {
  test('root = node that never appears as n2 (was: hardcoded default 0)', () => {
    const t = buildTree(
      [
        { n1: 2, n2: 0, length: 10 },
        { n1: 2, n2: 1, length: 2 },
      ],
      [
        { id: 0, x: 0, y: 0, width: 0, height: 0 },
        { id: 1, x: 5, y: 0, width: 0, height: 0 },
      ]
    );
    expect(t.root.id).toBe(2);
    // distances measured from the true root
    expect(t.nodes.get(0).$dist).toBe(10);
    expect(t.nodes.get(1).$dist).toBe(2);
    expect(t.nodes.get(0).$isLeaf).toBe(true);
  });

  test('star from 0 unchanged (backward compatibility)', () => {
    const t = buildTree(
      [
        { n1: 0, n2: 1, length: 3 },
        { n1: 0, n2: 2, length: 4 },
      ],
      [
        { id: 1, x: 0, y: 0, width: 0, height: 0 },
        { id: 2, x: 9, y: 0, width: 0, height: 0 },
      ]
    );
    expect(t.root.id).toBe(0);
  });
});