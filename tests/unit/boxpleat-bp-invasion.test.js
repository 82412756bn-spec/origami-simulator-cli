'use strict';

const I = require('../../src/boxpleat/bp/invasion');

describe('BP invasion (contour/invasion.ts)', () => {
  const leaf = { id: 1, $AABB: { $toValues: () => [4, 4, 0, 0] } };

  test('fitsAt: o must be strictly smaller than half the expanded rect', () => {
    expect(I.fitsAt({ flap: leaf, q: 0, o: { x: 1, y: 1 } }, 0)).toBe(true);
    expect(I.fitsAt({ flap: leaf, q: 0, o: { x: 2, y: 1 } }, 0)).toBe(false);
  });

  test('updateInvasions + carveLeaf carves the corner', () => {
    const inv = { flap: leaf, invader: {}, q: 0, o: { x: 1, y: 1 } };
    I.updateInvasions([{ $invasion: inv }]);
    expect(I.getInvasions(1).length).toBe(1);
    const paths = I.carveLeaf(leaf, 0);
    expect(paths.length).toBe(1);
    expect(paths[0].length).toBe(6);
  });

  test('span = min(width, height)', () => {
    const p = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 0, y: 2 }];
    expect(I.span(p)).toBe(2);
  });
});
