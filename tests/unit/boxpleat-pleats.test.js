'use strict';

/**
 * Unit tests for box-pleat pleat construction (COrigami F.1.1 steps 1-3).
 */

const path = require('path');
const { StickFigure } = require('../../src/boxpleat/stickfigure');
const { computeGridSize } = require('../../src/boxpleat/grid-size');
const P = require('../../src/boxpleat/packing');
const S = require('../../src/boxpleat/solving');
const PL = require('../../src/boxpleat/pleats');

const DINOSAUR = require(path.join(__dirname, '../../src/boxpleat/dinosaur.json'));

describe('boxpleat pleat construction (F.1.1 steps 1-3)', () => {
  const fig = new StickFigure(DINOSAUR);
  const G = computeGridSize(fig).gridSize;
  const found = P.findConnectedPacking(G, P.flapRects(fig), { trials: 200, seed: 1 });
  const cp = S.buildPackingCP(found.expansion.labels);

  test('splitGridLines splits the unit grid at CP intersections', () => {
    const { vLines, hLines } = PL.splitGridLines(cp, G);
    // 13 vertical & 13 horizontal integer lines
    expect(vLines.size).toBe(13);
    expect(hLines.size).toBe(13);
    // border line x=0 has only its two corners
    expect(vLines.get(0)).toEqual([0, 12]);
    // interior vertical lines carry many split points
    expect(vLines.get(2).length).toBeGreaterThan(2);
  });

  test('buildPleats: 180 candidates -> 4 kept (x-vertex), 176 dropped', () => {
    const r = PL.buildPleats(cp, G);
    expect(r.stats.candidates).toBe(180);
    expect(r.stats.byXVertex).toBe(4);
    expect(r.stats.byHinge).toBe(0);
    expect(r.stats.dropped).toBe(176);
    expect(r.pleats.length).toBe(4);
    // all kept are unit segments through the X-vertex (6,2)
    for (const p of r.pleats) {
      expect(p.why).toBe('xvertex');
      expect(p.b - p.a).toBe(1);
    }
  });
});
