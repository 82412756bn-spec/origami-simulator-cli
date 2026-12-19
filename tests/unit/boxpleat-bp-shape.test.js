'use strict';

/**
 * Tests for Piece.$shape / Piece.$anchors (detour processing) and
 * Gadget.$contour (join of piece contours).
 */

const { universalGPS } = require('../../src/boxpleat/bp/gadget');

describe('BP Piece.$shape / Gadget.$contour (detour applied)', () => {
  test('universalGPS gadget: detour reduces piece 1 to a 3-point contour', () => {
    const it = universalGPS({ ox: 1, oy: 7 }, 11);
    const g = it.next().value;
    const p1 = g.pieces[0];
    const shape = p1.$shape;
    expect(shape.contour.length).toBe(3);
    const pts = shape.contour.map((p) => `(${p.x},${p.y})`);
    expect(pts).toEqual(['(0,0)', '(10.75,4.75)', '(9,2)']);

    // anchor 1 is gone because the contour no longer passes through it
    const anchors = p1.$anchors;
    expect(anchors[0]).not.toBeNull();
    expect(anchors[1]).toBeNull();
    expect(anchors[2]).not.toBeNull();
    expect(anchors[3]).not.toBeNull();
  });

  test('gadget contour joins both pieces', () => {
    const it = universalGPS({ ox: 1, oy: 7 }, 11);
    const g = it.next().value;
    const contour = g.$contour.map((p) => `(${p.x},${p.y})`);
    expect(contour).toEqual(['(0,0)', '(2,3)', '(10.75,4.75)', '(9,2)']);
  });

  test('reverseGPS does not mutate the original gadget pieces', () => {
    const it = universalGPS({ ox: 1, oy: 7 }, 11);
    const g = it.next().value;
    const before = g.pieces[0].shift;
    const gr = it.next().value;
    expect(g.pieces[0].shift).toEqual(before);
    expect(gr.pieces[0].shift).toEqual({ x: 0.25, y: 0.25 });
  });
});
