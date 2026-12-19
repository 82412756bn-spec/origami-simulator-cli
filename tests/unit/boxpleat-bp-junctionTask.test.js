'use strict';

/**
 * Tests for BP Studio junction enumeration (AABB collision + createJunction)
 * and the joint grouping / preconditions check.
 * Oracle: test/specs/pattern/threeFlap.spec.ts (3 flaps radius 2/8/2 at
 * (9,5), (0,0), (6,8)).
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');

describe('BP junction enumeration + joints', () => {
  function threeFlapTree() {
    return buildTree(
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
  }

  test('threeFlap: 3 valid junctions (1-2, 1-3, 2-3)', () => {
    const t = threeFlapTree();
    const js = JT.computeJunctions(t);
    expect(js.length).toBe(3);
    expect(js.every((j) => j.$valid)).toBe(true);
    const pairs = js.map((j) => `${j.$a.id}-${j.$b.id}`).sort();
    expect(pairs).toEqual(['1-2', '1-3', '2-3']);
  });

  test('threeFlap: one joint (node 2, quadrant 0) with 2 junctions; preconditions pass', () => {
    const t = threeFlapTree();
    const js = JT.computeJunctions(t);
    const g = JT.jointsFromJunctions(js);
    expect(g.joints.length).toBe(1);
    expect(g.joints[0]).toMatchObject({ nodeId: 2, q: 0 });
    expect(g.joints[0].items.length).toBe(2);
    expect(JT.checkPreconditions(g.joints)).toBe(true);
  });

  test('twoFlap: single junction, no joints (n = 0, general generator not applicable)', () => {
    const t = buildTree(
      [
        { n1: 0, n2: 1, length: 6 },
        { n1: 0, n2: 2, length: 6 },
      ],
      [
        { id: 1, x: 0, y: 0, width: 0, height: 0 },
        { id: 2, x: 11, y: 5, width: 0, height: 0 },
      ]
    );
    const js = JT.computeJunctions(t);
    expect(js.length).toBe(1);
    expect(js[0].$valid).toBe(true);
    const g = JT.jointsFromJunctions(js);
    expect(g.joints.length).toBe(0);
  });

  test('AABB collision gating: far apart flaps produce no junction at all', () => {
    const t = buildTree(
      [
        { n1: 0, n2: 1, length: 2 },
        { n1: 0, n2: 2, length: 2 },
      ],
      [
        { id: 1, x: 0, y: 0, width: 0, height: 0 },
        { id: 2, x: 100, y: 0, width: 0, height: 0 },
      ]
    );
    expect(JT.computeJunctions(t).length).toBe(0);
  });
});
