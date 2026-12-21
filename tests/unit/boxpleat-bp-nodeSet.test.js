'use strict';

/**
 * BP Studio NodeSet port (src/boxpleat/bp/nodeSet.js).
 *
 * Oracle: /tmp/bps/oracle_nodeSet.ts runs BP's REAL NodeSet (via
 * `npx tsx --tsconfig test/tsconfig.json`) on the threeFlap scenario;
 * expected values below are copied from its output (2026-12-21) and match
 * the hand-computed structure:
 *
 *   quadrantCodes [6,8,14]; leaves [1,2,3]; nodes [1,2,3];
 *   coverage 1→[6], 2→[8], 3→[14] (node 0 deleted = LCA of all leaves);
 *   distTriple(1,2,3) = {d1:2, d2:8, d3:2} (d12=10, d13=4, d23=10,
 *   total=12; d1=12-10, d2=12-4, d3=12-10).
 *
 * Also cross-checks that NodeSet.$distTriple (BP's lcaMap mechanism)
 * agrees with tree.js distTriple (treeUtils getLCA mechanism) — the two
 * power different consumers (contour chain vs validity checks).
 */

const { buildTree, distTriple } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');
const { NodeSet } = require('../../src/boxpleat/bp/nodeSet');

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
  return { tree: t, repo };
}

describe('NodeSet vs BP oracle (threeFlap, live 2026-12-21)', () => {
  test('quadrant codes / leaves / nodes / coverage match BP', () => {
    const { repo } = threeFlapRepo();
    const ns = repo.$nodeSet;
    expect([...repo.quadrants.keys()].sort((a, b) => a - b)).toEqual([6, 8, 14]);
    expect([...ns.$leaves].sort((a, b) => a - b)).toEqual([1, 2, 3]);
    expect(ns.$nodes).toEqual([1, 2, 3]);
    const coverage = [...ns.$quadrantCoverage.entries()]
      .map(([n, qs]) => [n.id, qs.map((q) => q.code).sort((a, b) => a - b)])
      .sort((a, b) => a[0] - b[0]);
    expect(coverage).toEqual([
      [1, [6]],
      [2, [8]],
      [3, [14]],
    ]);
  });

  test('distTriple matches BP (lcaMap path) and tree.js (getLCA path)', () => {
    const { tree, repo } = threeFlapRepo();
    const ns = repo.$nodeSet;
    // BP oracle output: {d1:2, d2:8, d3:2} for all three permutations.
    expect(ns.$distTriple(1, 2, 3)).toEqual({ d1: 2, d2: 8, d3: 2 });
    expect(ns.$distTriple(2, 1, 3)).toEqual({ d1: 8, d2: 2, d3: 2 });
    expect(ns.$distTriple(3, 2, 1)).toEqual({ d1: 2, d2: 8, d3: 2 });
    // Cross-mechanism agreement: tree.js distTriple (used by validity.js)
    // must return the same values as NodeSet.$distTriple (used by the
    // contour chain).
    expect(distTriple(tree, 1, 2, 3)).toEqual(ns.$distTriple(1, 2, 3));
    expect(distTriple(tree, 2, 1, 3)).toEqual(ns.$distTriple(2, 1, 3));
  });
});

describe('NodeSet coverage accumulation (synthetic, direct construction)', () => {
  test('q0/q2 codes, lengths 5/7/5: LCA deleted, lcaMap covers all pairs', () => {
    const tree = buildTree(
      [
        { n1: 0, n2: 1, length: 5 },
        { n1: 0, n2: 2, length: 7 },
        { n1: 0, n2: 3, length: 5 },
      ],
      [
        { id: 1, x: 0, y: 0, width: 0, height: 0 },
        { id: 2, x: 0, y: 0, width: 0, height: 0 },
        { id: 3, x: 0, y: 0, width: 0, height: 0 },
      ]
    );
    // Hand-built junction JSON + quadrant map (bypasses Repository
    // validity so the accumulation logic is tested in isolation).
    const junctions = [
      { c: [{ e: 1, q: 0 }, { type: 1 }, { e: 2, q: 2 }, { type: 1 }], ox: 1, oy: 1 },
      { c: [{ e: 3, q: 0 }, { type: 1 }, { e: 2, q: 2 }, { type: 1 }], ox: 1, oy: 1 },
    ];
    const quadrants = new Map([
      [4, { code: 4, q: 0, $flap: tree.nodes.get(1) }],
      [10, { code: 10, q: 2, $flap: tree.nodes.get(2) }],
      [12, { code: 12, q: 0, $flap: tree.nodes.get(3) }],
    ]);
    const ns = new NodeSet(junctions, quadrants, tree);
    expect([...ns.$leaves].sort((a, b) => a - b)).toEqual([1, 2, 3]);
    expect(ns.$nodes).toEqual([1, 2, 3]);
    const coverage = [...ns.$quadrantCoverage.entries()]
      .map(([n, qs]) => [n.id, qs.map((q) => q.code).sort((a, b) => a - b)])
      .sort((a, b) => a[0] - b[0]);
    expect(coverage).toEqual([
      [1, [4]],
      [2, [10]],
      [3, [12]],
    ]);
    // d12=12, d13=10, d23=12 → total=17 → d1=5, d2=7, d3=5.
    expect(ns.$distTriple(1, 2, 3)).toEqual({ d1: 5, d2: 7, d3: 5 });
  });
});