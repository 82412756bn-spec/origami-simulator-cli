'use strict';

/**
 * BP Repository surface wiring (B-layer increment 2):
 * $configuration / $pattern / $direction / $oppositeMap / $junctions.
 *
 * Oracle: /tmp/bps/oracle_repoSurface.ts runs BP's REAL Repository on the
 * threeFlap scenario; expected values below are copied from its output
 * (2026-12-21) and match hand computation:
 *
 *   junctions [(1,2),(3,2)] → oppositeMap {1:[2], 2:[1,3], 3:[2]};
 *   f = {x:-1,y:-1} → $direction FW (0);
 *   1 config / 1 pattern / 1 device; $pattern === configurations[0].$patterns[0].
 *
 * Deferred (documented): $configuration.$sideDiagonals / $freeCorners need
 * the Partition.$cornerMap + Device.$resolveCornerMap layer (B increments
 * 4-5); repoTrace consumption lands there.
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');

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

describe('Repository surface vs BP oracle (threeFlap, live 2026-12-21)', () => {
  test('$direction / $junctions / $configuration / $pattern / $oppositeMap', () => {
    const repo = threeFlapRepo();
    // f = {x:-1,y:-1} → x == y → FW (SlashDirection.FW = 0).
    expect(repo.$direction).toBe(0);
    expect(repo.$junctions.length).toBe(2);
    expect(repo.$configuration).toBe(repo.$configurations[0]);
    expect(repo.$pattern).toBeTruthy();
    expect(repo.$pattern).toBe(repo.$configurations[0].$patterns[0]);
    expect(repo.$pattern.$devices.length).toBe(1);
    expect(JSON.parse(JSON.stringify(repo.$oppositeMap))).toEqual({
      1: [2],
      2: [1, 3],
      3: [2],
    });
  });

  test('$nodeSet still wired (increment 1 regression)', () => {
    const repo = threeFlapRepo();
    expect(repo.$nodeSet).toBeTruthy();
    expect(repo.$nodeSet.$nodes).toEqual([1, 2, 3]);
  });
});