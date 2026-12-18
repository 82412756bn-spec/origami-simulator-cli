'use strict';

/**
 * Unit tests for box-pleat solving step 1: packing crease pattern
 * (ridges = rectangle straight skeletons, hinges = region boundaries, border).
 */

const path = require('path');
const { StickFigure } = require('../../src/boxpleat/stickfigure');
const { computeGridSize } = require('../../src/boxpleat/grid-size');
const P = require('../../src/boxpleat/packing');
const S = require('../../src/boxpleat/solving');

const DINOSAUR = require(path.join(__dirname, '../../src/boxpleat/dinosaur.json'));

describe('boxpleat rectangle straight skeleton', () => {
  test('2x12: two 45-deg diagonals per short edge + centre ridge line', () => {
    const sk = S.rectangleStraightSkeleton({ x: 0, y: 0, w: 2, h: 12 });
    expect(sk.segments.length).toBe(5);
    expect(sk.ridgeEnds).toEqual([[1, 1], [1, 11]]);
  });

  test('4x4 square: 4 diagonals meet at centre', () => {
    const sk = S.rectangleStraightSkeleton({ x: 0, y: 0, w: 4, h: 4 });
    expect(sk.segments.length).toBe(4);
    expect(sk.ridgeEnds).toEqual([[2, 2]]);
  });

  test('4x2 (wide): horizontal ridge line', () => {
    const sk = S.rectangleStraightSkeleton({ x: 0, y: 0, w: 4, h: 2 });
    expect(sk.ridgeEnds).toEqual([[1, 1], [3, 1]]);
  });
});

describe('boxpleat packing CP (ridges + hinges)', () => {
  const fig = new StickFigure(DINOSAUR);
  const G = computeGridSize(fig).gridSize;
  const found = P.findConnectedPacking(G, P.flapRects(fig), { trials: 200, seed: 1 });
  const cp = S.buildPackingCP(found.expansion.labels);

  test('regionsFromLabels recovers the 6 grown rectangles', () => {
    const regions = S.regionsFromLabels(found.expansion.labels);
    expect(regions.length).toBe(6);
    const total = regions.reduce((s, r) => s + r.w * r.h, 0);
    expect(total).toBe(144);
  });

  test('buildPackingCP: 61 vertices / 78 edges (30 ridge, 44 hinge, 4 border)', () => {
    expect(cp.vertices_coords.length).toBe(61);
    expect(cp.edges_vertices.length).toBe(78);
    const kinds = {};
    for (const k of cp.edge_kind) kinds[k] = (kinds[k] || 0) + 1;
    expect(kinds).toEqual({ ridge: 30, hinge: 44, border: 4 });
  });

  test('all assignments unassigned (U) — M/V solver not implemented yet', () => {
    expect(cp.edges_assignment.every((a) => a === 'U')).toBe(true);
  });
});
