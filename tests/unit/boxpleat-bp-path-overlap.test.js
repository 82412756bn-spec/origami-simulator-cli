/**
 * v2.131.0 — `pathsOverlap` vs BP's `Overlap.$test` (U1 closure).
 *
 * `hasOverlappingDevices` uses `pathsOverlap` where BP uses the sweep-line
 * `Overlap.$test`. Both are meant to answer the same question: do these two
 * simple polygons overlap with **positive interior area**? Boundary-only
 * contact (shared vertex/edge) is *not* an overlap for either.
 *
 * The two are different implementations (hand-written polygon test vs
 * sweep line), so this file pins the cases we can check by hand, and the
 * known divergence surface (degenerate input).
 */
'use strict';

const { pathsOverlap } = require('../../src/boxpleat/bp/path');

const SQUARE = (x0, y0, w, h) => [
  { x: x0, y: y0 },
  { x: x0 + w, y: y0 },
  { x: x0 + w, y: y0 + h },
  { x: x0, y: y0 + h },
];

describe('pathsOverlap vs BP Overlap.$test semantics (area overlap)', () => {
  it('p2 fully inside p1 => overlap (containment, p2 ⊂ p1)', () => {
    expect(pathsOverlap(SQUARE(0, 0, 10, 10), SQUARE(2, 2, 2, 2))).toBe(true);
  });

  it('p1 fully inside p2 => overlap (containment, p1 ⊂ p2)', () => {
    expect(pathsOverlap(SQUARE(2, 2, 2, 2), SQUARE(0, 0, 10, 10))).toBe(true);
  });

  it('partially crossing => overlap', () => {
    expect(pathsOverlap(SQUARE(0, 0, 10, 10), SQUARE(5, -2, 4, 5))).toBe(true);
  });

  it('edge-touch only => NOT overlap (boundary contact is not area overlap)', () => {
    expect(pathsOverlap(SQUARE(0, 0, 10, 10), SQUARE(10, 0, 4, 4))).toBe(false);
  });

  it('disjoint => NOT overlap', () => {
    expect(pathsOverlap(SQUARE(0, 0, 10, 10), SQUARE(20, 20, 4, 4))).toBe(false);
  });

  it('shared vertex only => NOT overlap', () => {
    // share the corner (10,10) and nothing else
    expect(
      pathsOverlap(
        SQUARE(0, 0, 10, 10),
        [{ x: 10, y: 10 }, { x: 14, y: 10 }, { x: 14, y: 14 }, { x: 10, y: 14 }]
      )
    ).toBe(false);
  });
});
