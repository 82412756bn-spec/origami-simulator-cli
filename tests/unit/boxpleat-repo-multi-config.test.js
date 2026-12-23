'use strict';

/**
 * Repository-level multi-junction semantics (rewritten 2026-12-23).
 *
 * Ground truth established TODAY via BP Studio live oracle
 * (oracle_multi_joints0.ts, run against /tmp/bps with npx tsx):
 *
 *  1) Single-junction Repository (2-flap star):
 *     1 valid junction -> 1 configuration, 2 patterns, 1 partition.
 *
 *  2) Two-junction Repository where the shared flap carries DIFFERENT
 *     quadrant codes in the two junctions (3-flap star: J1-5 and J3-5
 *     both touch flap 5 but BP's own stretch grouping keeps them as
 *     separate stretches "1,5" and "3,5" -> no shared quadrant code ->
 *     0 joints) -> $checkPreconditions() === false -> 0 configurations.
 *
 *     IMPORTANT: BP ITSELF CRASHES on this exact case — findBridge([])
 *     destructures `const [j1, j2] = joints` and reads j1.items on
 *     undefined (oracle_multi_joints0.ts, "manual Stretch([J15,J35])"
 *     section). In BP's own pipeline this is unreachable because
 *     stretch grouping unions quadrant codes, so any pipeline stretch
 *     has >= 1 joint. This port's Repository accepts JJunction JSON
 *     directly, so $checkPreconditions guards the 0-joint case
 *     (documented deviation in generalContext.js).
 *
 *  3) Multi-junction Repositories that DO yield configurations are
 *     oracle-anchored in:
 *       - boxpleat-bp-bridge.test.js   (1 config / 6 patterns,
 *         devices [2,3,3], BP live oracle bit-exact)
 *       - boxpleat-bp-detour.test.js   (3 configs / 2-2-1 partitions,
 *         stretch 1,3,4 — 2-junction bridge, BP live oracle bit-exact)
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const { Repository } = require('../../src/boxpleat/bp/configuration');
const GC = require('../../src/boxpleat/bp/generalContext');

function makeRepo(flaps, edges) {
  const tree = buildTree(edges, flaps);
  const validJunctions = JT.computeJunctions(tree).filter((j) => j.$valid);
  const junctions = validJunctions.map((j) => {
    const json = j.toJSON();
    json.tip = { x: j.$tip.x, y: j.$tip.y };
    return json;
  });
  return { repo: new Repository(junctions, tree), tree, validJunctions };
}

describe('Repository.configurations multi-junction semantics', () => {
  test('single junction (2-flap star): 1 config, 2 patterns, 1 partition', () => {
    // Flaps 1(0,0,r=3) and 5(5,-5,r=4). d=7, overlap 2x2 (even x even).
    const { repo, validJunctions } = makeRepo(
      [
        { id: 1, x: 0, y: 0, width: 0, height: 0 },
        { id: 5, x: 5, y: -5, width: 0, height: 0 },
      ],
      [
        { n1: 0, n2: 1, length: 3 },
        { n1: 0, n2: 5, length: 4 },
      ]
    );

    expect(validJunctions.length).toBe(1);
    expect(repo.junctions.length).toBe(1);

    repo.$complete();
    const configs = repo.$configurations;
    expect(configs.length).toBe(1);
    for (const c of configs) {
      expect(c.$patterns.length).toBe(2);
      expect(c.$partitions.length).toBe(1);
      expect(c._patterns.done).toBe(true);
    }
  });

  test('two junctions, no shared quadrant code (3-flap star): 0 joints -> 0 configs, no crash', () => {
    // Flaps 1(0,0,r=3), 3(11,1,r=4), 5(5,-5,r=4).
    // J1-5 and J3-5 both touch flap 5, but with DIFFERENT quadrant codes
    // (BP oracle: J15 corner at flap 5 is q1; J35 corner at flap 5 is q0).
    // BP's own pipeline therefore keeps them as separate stretches
    // ("1,5" and "3,5"). Manually assembling them into ONE Repository
    // yields a 2-junction repo with 0 joints -> preconditions false ->
    // 0 configurations. BP itself crashes here (findBridge([]) reads
    // j1.items on undefined); this port guards it (documented deviation
    // in generalContext.js $checkPreconditions).
    const { repo, validJunctions } = makeRepo(
      [
        { id: 1, x: 0, y: 0, width: 0, height: 0 },
        { id: 3, x: 11, y: 1, width: 0, height: 0 },
        { id: 5, x: 5, y: -5, width: 0, height: 0 },
      ],
      [
        { n1: 0, n2: 1, length: 3 },
        { n1: 0, n2: 3, length: 4 },
        { n1: 0, n2: 5, length: 4 },
      ]
    );

    expect(validJunctions.length).toBe(2);
    expect(repo.junctions.length).toBe(2);

    const ctx = new GC.GeneralConfigGeneratorContext(repo);
    expect(ctx._joints.length).toBe(0);
    expect(ctx.$checkPreconditions()).toBe(false);

    // Must NOT throw (BP would throw TypeError here).
    repo.$complete();
    expect(repo.$configurations.length).toBe(0);
    expect(repo.$configuration).toBe(null);
  });
});
