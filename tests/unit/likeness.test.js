/**
 * Unit tests for likeness.js pure functions (v2.68.x 「像不像」验收)
 */
const {
  rgbaToMask, largestComponent, bboxOf, normalizeMask, dice, rot90, flipH, bestDice,
} = require('../../src/utils/likeness');

function rectMask(w, h, x0, y0, x1, y1) {
  const m = new Uint8Array(w * h);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) m[y * w + x] = 1;
  return m;
}

describe('likeness · rgbaToMask', () => {
  test('finds a dark square on white background', () => {
    const w = 10, h = 10;
    const rgba = new Uint8Array(w * h * 4).fill(255);
    for (let y = 4; y < 6; y++) for (let x = 4; x < 6; x++) {
      const i = (y * w + x) * 4;
      rgba[i] = rgba[i + 1] = rgba[i + 2] = 0;
    }
    const m = rgbaToMask(rgba, w, h, { threshold: 60 });
    expect(m.reduce((a, b) => a + b, 0)).toBe(4);
  });
});

describe('likeness · largestComponent / bbox / normalizeMask', () => {
  test('keeps only the largest component', () => {
    const w = 20, h = 10;
    const m = new Uint8Array(w * h);
    // two blobs: 2x2 and 4x4
    for (let y = 1; y < 3; y++) for (let x = 1; x < 3; x++) m[y * w + x] = 1;
    for (let y = 4; y < 8; y++) for (let x = 10; x < 14; x++) m[y * w + x] = 1;
    const big = largestComponent(m, w, h);
    expect(big.reduce((a, b) => a + b, 0)).toBe(16);
  });

  test('normalizeMask crops to bbox and preserves aspect', () => {
    const w = 20, h = 20;
    const m = rectMask(w, h, 2, 6, 12, 10); // 10 x 4
    const r = normalizeMask(m, w, h, 48);
    expect(r.empty).toBe(false);
    expect(r.grid.length).toBe(48 * 48);
    expect(Math.abs(r.aspect - 2.5)).toBeLessThan(0.01);
    expect(r.grid.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  test('empty mask yields empty grid', () => {
    const r = normalizeMask(new Uint8Array(100), 10, 10, 48);
    expect(r.empty).toBe(true);
    expect(r.grid.reduce((a, b) => a + b, 0)).toBe(0);
  });
});

describe('likeness · dice / transforms / bestDice', () => {
  test('dice of identical masks = 1', () => {
    const a = rectMask(8, 8, 1, 1, 4, 4);
    expect(dice(a, a)).toBe(1);
  });

  test('rot90 four times returns original; flipH twice returns original', () => {
    const a = rectMask(8, 8, 0, 0, 8, 2);
    let r = a;
    for (let i = 0; i < 4; i++) r = rot90(r, 8);
    expect(Array.from(r)).toEqual(Array.from(a));
    const f = flipH(flipH(a, 8), 8);
    expect(Array.from(f)).toEqual(Array.from(a));
  });

  test('bestDice finds rotated/mirrored match ~ 1', () => {
    const a = rectMask(16, 16, 2, 2, 8, 5); // wide rect
    const b = rot90(a, 16);
    const res = bestDice(a, b, 16);
    expect(res.score).toBeGreaterThan(0.99);
  });

  test('bestDice is low for different shapes', () => {
    const a = rectMask(16, 16, 2, 2, 14, 4);   // thin bar
    const b = rectMask(16, 16, 2, 2, 14, 14);  // full square
    const res = bestDice(a, b, 16);
    expect(res.score).toBeLessThan(0.5);
  });
});

describe('likeness · aspectPenalty', () => {
  const { aspectPenalty, compositeSimilarity } = require('../../src/utils/likeness');
  test('identical aspect → 1, extreme ratio → small', () => {
    expect(aspectPenalty(2, 2)).toBeCloseTo(1, 5);
    expect(aspectPenalty(1, 4)).toBeCloseTo(0.5, 5);
  });
  test('composite = dice * aspectPenalty', () => {
    expect(compositeSimilarity(0.8, 2, 2)).toBeCloseTo(0.8, 5);
    expect(compositeSimilarity(0.8, 1, 4)).toBeCloseTo(0.4, 5);
  });
});

describe('likeness · flood fill / chamfer', () => {
  const { floodBackground, silhouetteMask, boundaryOf, chamferDistance } = require('../../src/utils/likeness');
  test('floodBackground finds border-connected background', () => {
    const w = 10, h = 10;
    const rgba = new Uint8Array(w * h * 4).fill(255);
    for (let y = 4; y < 6; y++) for (let x = 4; x < 6; x++) {
      const i = (y * w + x) * 4; rgba[i] = rgba[i + 1] = rgba[i + 2] = 0;
    }
    const bg = floodBackground(rgba, w, h, 30);
    expect(bg.reduce((a, b) => a + b, 0)).toBe(96);
    const sm = silhouetteMask(rgba, w, h, { tol: 30 });
    expect(sm.reduce((a, b) => a + b, 0)).toBe(4);
  });
  test('chamferDistance 0 for identical, >0 for different', () => {
    const a = rectMask(16, 16, 2, 2, 8, 8);
    const b = rectMask(16, 16, 8, 8, 14, 14);
    expect(chamferDistance(a, a, 16)).toBe(0);
    expect(chamferDistance(a, b, 16)).toBeGreaterThan(0);
  });
});
