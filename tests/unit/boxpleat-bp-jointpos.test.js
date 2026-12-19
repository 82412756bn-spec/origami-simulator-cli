'use strict';

/**
 * Tests for P3 additions: distTriple, convertIndex cleanup, jointPositioner
 * helpers (QV / getJointCodes / QV vectors).
 */

const { buildTree, distTriple } = require('../../src/boxpleat/bp/tree');
const { Vector } = require('../../src/boxpleat/bp/geometry');
const C = require('../../src/boxpleat/bp/configuration');
const JP = require('../../src/boxpleat/bp/jointPositioner');

describe('BP distTriple / getMaxIntersectionDistance helpers', () => {
  test('threeFlap tree: distTriple(1,2,3) = {d1:2, d2:8, d3:2}', () => {
    const t = buildTree(
      [
        { n1: 0, n2: 1, length: 2 },
        { n1: 0, n2: 2, length: 8 },
        { n1: 0, n2: 3, length: 2 },
      ],
      []
    );
    expect(distTriple(t, 1, 2, 3)).toEqual({ d1: 2, d2: 8, d3: 2 });
  });
});

describe('BP convertIndex cleanup', () => {
  test('cleanUp maps overlap ids to negative codes and rewrites corner refs', () => {
    const parts = [
      { overlaps: [{ id: -1, c: [{ type: 4, e: 1, q: 0 }, { type: 2 }, { type: 1, e: -2, q: 0 }, { type: 2 }], ox: 1, oy: 1 }] },
      { overlaps: [{ id: -2, c: [{ type: 4, e: 2, q: 0 }, { type: 2 }, { type: 4, e: 3, q: 0 }, { type: 2 }], ox: 1, oy: 1 }] },
    ];
    C.cleanUp(parts);
    expect(parts[0].overlaps[0].id).toBeUndefined();
    expect(parts[0].overlaps[0].c[2].e).toBe(-2); // convertIndex(1) = -2
  });
});

describe('BP jointPositioner helpers', () => {
  test('getJointCodes finds the shared quadrant code of threeFlap', () => {
    const junctions = [
      { c: [{ e: 1, q: 2 }, {}, { e: 2, q: 0 }, {}] },
      { c: [{ e: 1, q: 1 }, {}, { e: 3, q: 3 }, {}] },
      { c: [{ e: 2, q: 0 }, {}, { e: 3, q: 2 }, {}] },
    ];
    const codes = JP.getJointCodes(junctions);
    expect([...codes]).toEqual([JP.makeQuadrantCode(2, 0)]);
  });

  test('QV vectors', () => {
    expect(JP.QV[0].x).toBe(1);
    expect(JP.QV[0].y).toBe(1);
    expect(JP.QV[2].x).toBe(-1);
    expect(JP.QV[2].y).toBe(-1);
  });
});
