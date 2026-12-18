'use strict';

/**
 * Unit tests for box-pleat packing (COrigami §3.2): flap rectangles,
 * backtracking placement, rectangle growth ("flap expansion") to full tiling.
 */

const path = require('path');
const { StickFigure } = require('../../src/boxpleat/stickfigure');
const { computeGridSize } = require('../../src/boxpleat/grid-size');
const P = require('../../src/boxpleat/packing');

const DINOSAUR = require(path.join(__dirname, '../../src/boxpleat/dinosaur.json'));

describe('boxpleat packing', () => {
  const fig = new StickFigure(DINOSAUR);
  const G = computeGridSize(fig).gridSize;

  test('flapRects: one 2 x L rectangle per leaf stick', () => {
    const rects = P.flapRects(fig);
    expect(rects.length).toBe(6);
    const byId = Object.fromEntries(rects.map((r) => [r.id, r]));
    expect(byId.tail).toMatchObject({ w: 2, h: 5 });
    expect(byId.head).toMatchObject({ w: 2, h: 3 });
    expect(byId.leg_fl).toMatchObject({ w: 2, h: 4 });
  });

  test('packRectangles: 6 non-overlapping placements fit in 12x12', () => {
    const pl = P.packRectangles(G, P.flapRects(fig));
    expect(pl).not.toBeNull();
    expect(pl.length).toBe(6);
    const occ = new Set();
    for (const p of pl) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.x + p.w).toBeLessThanOrEqual(G);
      expect(p.y + p.h).toBeLessThanOrEqual(G);
      for (let y = p.y; y < p.y + p.h; y++) {
        for (let x = p.x; x < p.x + p.w; x++) {
          const k = `${x},${y}`;
          expect(occ.has(k)).toBe(false);
          occ.add(k);
        }
      }
    }
    expect(occ.size).toBe(48); // 2*(5+3+4*4)
  });

  test('expandPacking: rectangle growth tiles the whole 12x12 with 6 rectangles', () => {
    const pl = P.packRectangles(G, P.flapRects(fig));
    const ex = P.expandPacking(G, pl);
    expect(ex).not.toBeNull();
    expect(ex.fill).toBeCloseTo(48 / 144, 6);

    // full coverage
    let covered = 0;
    for (const row of ex.labels) for (const c of row) if (c) covered++;
    expect(covered).toBe(G * G);

    // every grown region is still a rectangle
    const boxes = new Map();
    for (let y = 0; y < G; y++) {
      for (let x = 0; x < G; x++) {
        const id = ex.labels[y][x];
        if (!boxes.has(id)) boxes.set(id, { minX: x, maxX: x, minY: y, maxY: y, n: 0 });
        const b = boxes.get(id);
        b.minX = Math.min(b.minX, x);
        b.maxX = Math.max(b.maxX, x);
        b.minY = Math.min(b.minY, y);
        b.maxY = Math.max(b.maxY, y);
        b.n++;
      }
    }
    expect(boxes.size).toBe(6);
    for (const b of boxes.values()) {
      expect(b.n).toBe((b.maxX - b.minX + 1) * (b.maxY - b.minY + 1));
    }
    const total = [...boxes.values()].reduce((s, b) => s + b.n, 0);
    expect(total).toBe(144);
  });

  test('hingeComponents: default strip packing has 5 disconnected hinge lines', () => {
    const pl = P.packRectangles(G, P.flapRects(fig));
    const ex = P.expandPacking(G, pl);
    const h = P.hingeComponents(ex.labels);
    expect(h.count).toBe(5);
    expect(h.segments).toBeGreaterThan(0);
  });

  test('findConnectedPacking: finds a single-hinge-component packing (deterministic seed)', () => {
    const f = P.findConnectedPacking(G, P.flapRects(fig), { trials: 200, seed: 1 });
    expect(f).not.toBeNull();
    expect(f.hinge.count).toBe(1);
    expect(f.trialsUsed).toBeLessThanOrEqual(200);
    // full tiling preserved
    let covered = 0;
    for (const row of f.expansion.labels) for (const c of row) if (c) covered++;
    expect(covered).toBe(G * G);
  });

  test('packingToString renders 12 rows of 12 chars', () => {
    const pl = P.packRectangles(G, P.flapRects(fig));
    const ex = P.expandPacking(G, pl);
    const s = P.packingToString(ex.labels);
    const rows = s.split('\n');
    expect(rows.length).toBe(12);
    for (const r of rows) expect(r.length).toBe(12);
  });
});
