'use strict';

const { cornerRect, carveCorners } = require('../../src/boxpleat/bp/carve');
const { simplify, expandPath } = require('../../src/boxpleat/bp/contourExpand');

describe('BP contour carve / expand', () => {
  test('cornerRect at UR quadrant', () => {
    const rect = { x1: 0, y1: 0, x2: 4, y2: 4 };
    expect(cornerRect(rect, 0, 1, 1)).toEqual({ x1: 3, y1: 3, x2: 4, y2: 4 });
  });

  test('carveCorners removes a corner rect from a rectangle', () => {
    const rect = { x1: 0, y1: 0, x2: 4, y2: 4 };
    const c = cornerRect(rect, 0, 1, 1);
    const paths = carveCorners(rect, [c]);
    expect(paths.length).toBe(1);
    expect(paths[0].length).toBe(6);
  });

  test('simplify removes collinear vertices; expandPath shifts outward', () => {
    const path = [
      { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 },
    ];
    const s = simplify(path);
    expect(s.length).toBe(4);
    const e = expandPath([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }], 1);
    expect(e.length).toBe(4);
  });
});
