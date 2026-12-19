'use strict';

/**
 * P3 groundwork tests: Line / Matrix / rationalPath helpers / simplified
 * polygon overlap test (needed by BP Studio joiners and contour tracing).
 */

const { Point, Vector, Line } = require('../../src/boxpleat/bp/geometry');
const { toLines, shift, join, pathsOverlap } = require('../../src/boxpleat/bp/path');

describe('BP geometry: Line', () => {
  test('segment intersection at (1,1)', () => {
    const l1 = new Line(new Point(0, 0), new Point(2, 2));
    const l2 = new Line(new Point(0, 2), new Point(2, 0));
    const p = l1.$intersectLine(l2);
    expect(p).not.toBeNull();
    expect(p.x).toBe(1);
    expect(p.y).toBe(1);
  });

  test('parallel segments: no intersection', () => {
    const l1 = new Line(new Point(0, 0), new Point(2, 0));
    const l2 = new Line(new Point(0, 1), new Point(2, 1));
    expect(l1.$intersectLine(l2)).toBeNull();
  });

  test('$contains / $perpendicular', () => {
    const l = new Line(new Point(0, 0), new Point(4, 0));
    expect(l.$contains(new Point(2, 0))).toBe(true);
    expect(l.$contains(new Point(5, 0))).toBe(false);
    expect(l.$perpendicular(new Vector(0, 1))).toBe(true);
    expect(l.$perpendicular(new Vector(1, 0))).toBe(false);
  });
});

describe('BP Line.$subtract / $distinct', () => {
  test('subtract a sub-segment splits the line', () => {
    const l1 = new Line(new Point(0, 0), new Point(4, 0));
    const l2 = new Line(new Point(1, 0), new Point(2, 0));
    const res = Line.$subtract([l1], [l2]).map((l) => l.toString());
    expect(res).toEqual(['(0, 0),(1, 0)', '(2, 0),(4, 0)']);
  });

  test('$distinct removes duplicate lines', () => {
    const a = new Line(new Point(0, 0), new Point(1, 1));
    const b = new Line(new Point(1, 1), new Point(0, 0));
    expect(Line.$distinct([a, b]).length).toBe(1);
  });
});

describe('BP rationalPath helpers', () => {
  test('toLines closes the loop', () => {
    const path = [new Point(0, 0), new Point(1, 0), new Point(1, 1)];
    const lines = toLines(path);
    expect(lines.length).toBe(3);
    expect(lines[2].p1.eq(new Point(1, 1))).toBe(true);
    expect(lines[2].p2.eq(new Point(0, 0))).toBe(true);
  });

  test('shift moves all points', () => {
    const path = [new Point(0, 0), new Point(1, 0)];
    const s = shift(path, new Vector(2, 3));
    expect(s[0].x).toBe(2);
    expect(s[1].y).toBe(3);
  });

  test('join merges two paths sharing one edge', () => {
    const p1 = [new Point(0, 0), new Point(1, 0), new Point(1, 1)];
    const p2 = [new Point(1, 1), new Point(0, 1), new Point(0, 0)];
    // shares the edge (1,1)->(0,0)? p1's last->first yes; p2 last->first yes
    const j = join(p1, p2);
    expect(j.length).toBeLessThanOrEqual(4);
  });
});

describe('simplified polygon overlap test', () => {
  const square = (x, y, w) => [
    new Point(x, y), new Point(x + w, y), new Point(x + w, y + w), new Point(x, y + w),
  ];

  test('overlapping squares -> true', () => {
    expect(pathsOverlap(square(0, 0, 2), square(1, 1, 2))).toBe(true);
  });

  test('disjoint squares -> false', () => {
    expect(pathsOverlap(square(0, 0, 2), square(5, 5, 2))).toBe(false);
  });

  test('adjacent (touching edge) squares -> false (BP Overlap semantics: boundary-only contact is NOT overlap)', () => {
    expect(pathsOverlap(square(0, 0, 2), square(2, 0, 2))).toBe(false);
  });

  test('shared vertex only -> false; positive-area intersection -> true', () => {
    const a = [new Point(0, 0), new Point(2, 0), new Point(2, 2), new Point(0, 2)];
    const b = [new Point(2, 2), new Point(4, 2), new Point(4, 4), new Point(2, 4)];
    expect(pathsOverlap(a, b)).toBe(false);
    expect(pathsOverlap(square(0, 0, 2), square(1.5, 1.5, 2))).toBe(true);
  });

  test('contained square -> true', () => {
    expect(pathsOverlap(square(0, 0, 4), square(1, 1, 1))).toBe(true);
  });
});

describe('BP path helpers (deduplicate / isClockwise / pathRightCorners)', () => {
  const { deduplicate, isClockwise, pathRightCorners } = require('../../src/boxpleat/bp/path');
  const sq = [new Point(0, 0), new Point(2, 0), new Point(2, 2), new Point(0, 2)];

  test('isClockwise false for CCW square, true reversed', () => {
    expect(isClockwise(sq)).toBe(false);
    expect(isClockwise(sq.slice().reverse())).toBe(true);
  });

  test('pathRightCorners gives 4 corners for square', () => {
    expect([...pathRightCorners(sq)].length).toBe(4);
  });

  test('deduplicate removes consecutive duplicates', () => {
    const p = [new Point(0, 0), new Point(0, 0), new Point(1, 0)];
    expect(deduplicate(p).length).toBe(2);
  });
});
