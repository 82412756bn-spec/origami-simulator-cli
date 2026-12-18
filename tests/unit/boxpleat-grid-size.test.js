'use strict';

/**
 * Unit tests for box-pleat design input (COrigami-style stick figure + E.1 grid size).
 * Reference: arXiv:2606.26299 §3.1 / Appendix E.1.
 */

const path = require('path');
const { StickFigure } = require('../../src/boxpleat/stickfigure');
const { computeGridSize } = require('../../src/boxpleat/grid-size');

const DINOSAUR = require(path.join(__dirname, '../../src/boxpleat/dinosaur.json'));

describe('boxpleat stick figure', () => {
  test('dinosaur stick figure is a valid 6-flap tree', () => {
    const fig = new StickFigure(DINOSAUR);
    const v = fig.validate();
    expect(v).toEqual({ ok: true, errors: [] });
    const st = fig.stats();
    expect(st.nodes).toBe(7);
    expect(st.sticks).toBe(6);
    expect(st.flaps).toBe(6);
    expect(st.rivers).toBe(0);
    expect(st.flapLengths.sort((a, b) => a - b)).toEqual([3, 4, 4, 4, 4, 5]);
  });

  test('rejects non-tree (cycle / disconnected / bad refs)', () => {
    const cyc = new StickFigure({
      nodes: ['a', 'b', 'c'],
      sticks: [
        { from: 'a', to: 'b', length: 1 },
        { from: 'b', to: 'c', length: 1 },
        { from: 'c', to: 'a', length: 1 },
      ],
    });
    expect(cyc.validate().ok).toBe(false);

    const badRef = new StickFigure({
      nodes: ['a'],
      sticks: [{ from: 'a', to: 'ghost', length: 1 }],
    });
    expect(badRef.validate().ok).toBe(false);
  });

  test('diameter is the weighted longest path', () => {
    const fig = new StickFigure({
      nodes: ['x', 'y', 'z'],
      sticks: [
        { id: 'a', from: 'x', to: 'y', length: 2 },
        { id: 'b', from: 'y', to: 'z', length: 3 },
      ],
    });
    expect(fig.diameter()).toBe(5);
  });
});

describe('boxpleat E.1 grid-size heuristic', () => {
  test('dinosaur: area 123 -> ceil(sqrt) 12, diameter 9 -> grid 12 (even)', () => {
    const fig = new StickFigure(DINOSAUR);
    const r = computeGridSize(fig);
    // top4 flaps: 5,4,4,4 -> 25+16+16+16 = 73
    // other flaps: 4 -> 2*16 = 32 ; 3 -> 2*9 = 18
    expect(r.areaSum).toBe(123);
    expect(r.diameter).toBe(9);
    expect(r.gridSize).toBe(12);
    expect(r.bumpedForSymmetry).toBe(false);
  });

  test('symmetric odd grid is bumped to even', () => {
    const fig = new StickFigure({
      name: 'tiny',
      symmetry: true,
      nodes: ['a', 'b'],
      sticks: [{ from: 'a', to: 'b', length: 2 }],
    });
    // one flap length 2 -> top4 -> a=4 -> sqrt=2 -> even? use length 3 -> 9 -> 3 odd -> bump to 4
    const f3 = new StickFigure({
      name: 'tiny3',
      symmetry: true,
      nodes: ['a', 'b'],
      sticks: [{ from: 'a', to: 'b', length: 3 }],
    });
    const r = computeGridSize(f3);
    expect(r.gridSize).toBe(4);
    expect(r.bumpedForSymmetry).toBe(true);
    expect(computeGridSize(fig).gridSize).toBe(2);
  });

  test('river with only flap neighbours uses max(k*m, k^2)', () => {
    const fig = new StickFigure({
      name: 'river-test',
      symmetry: false,
      nodes: ['a', 'b', 'c', 'd'],
      sticks: [
        { id: 'r', from: 'a', to: 'b', length: 2 }, // river: neighbours are flaps of len 1 and 5
        { id: 'f1', from: 'a', to: 'c', length: 1 },
        { id: 'f2', from: 'b', to: 'd', length: 5 },
      ],
    });
    const r = computeGridSize(fig);
    const river = r.contributions.find((c) => c.id === 'r');
    expect(river.rule).toBe('river-flap-neighbours');
    // k=2,m=5 -> max(10,4)=10; both flaps are within "four largest" (only 2 exist)
    // -> 5^2=25, 1^2=1 => 36
    expect(river.area).toBe(10);
    expect(r.areaSum).toBe(36);
  });
});
