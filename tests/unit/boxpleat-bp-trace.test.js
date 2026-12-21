'use strict';

/**
 * Trace-layer port tests (trace / traceContext / repoTrace / quadrantUtil).
 *
 * The main scenario is copied from BP's own regression test
 * test/specs/trace.spec.ts ("Includes the intersection ridge at the end").
 * Its expected output "(2901/87,51),(2073/87,34),(23,34)" reduces to
 * "(967/29,51),(691/29,34),(23,34)" in lowest terms — the strings asserted
 * below were additionally verified bitwise against the BP live oracle
 * (run via tsx on 2026-12-21). See CHANGELOG 2.120.0.
 */

const { Trace } = require('../../src/boxpleat/bp/trace');
const { RepoTrace } = require('../../src/boxpleat/bp/repoTrace');
const { TraceContext } = require('../../src/boxpleat/bp/traceContext');
const { Line, Point } = require('../../src/boxpleat/bp/geometry');
const { Fraction } = require('../../src/boxpleat/bp/fraction');
const { SlashDirection } = require('../../src/boxpleat/bp/direction');
const { pointWeight, QV, minQuadrantWeightComparator } = require('../../src/boxpleat/bp/quadrantUtil');

// ---------- parsers (mirror the oracle runners) ----------

function parseCoord(t) {
  t = t.trim();
  const i = t.indexOf('/');
  return i < 0
    ? new Fraction(Number(t))
    : new Fraction(Number(t.slice(0, i)), Number(t.slice(i + 1)));
}

function parsePointStr(s) {
  const m = /^\(\s*([^,()]+)\s*,\s*([^,()]+)\s*\)$/.exec(s);
  if (!m) throw new Error(`bad point: ${s}`);
  return new Point(parseCoord(m[1]), parseCoord(m[2]));
}

function parsePlainPath(s) {
  const pts = [];
  const re = /\(\s*([^,()]+)\s*,\s*([^,()]+)\s*\)/g;
  let m;
  while ((m = re.exec(s))) pts.push({ x: Number(m[1]), y: Number(m[2]) });
  return pts;
}

// ---------- BP spec scenario data ----------

const SPEC_RIDGES = [
  { p1: '(8, 61)', p2: '(25, 32)' },
  { p1: '(25, 32)', p2: '(48, 26)' },
  { p1: '(48, 26)', p2: '(31, 55)' },
  { p1: '(31, 55)', p2: '(8, 61)' },
  { p1: '(8, 61)', p2: '(8, 61)' },
  { p1: '(48, 26)', p2: '(48, 26)' },
  { p1: '(25, 32)', p2: '(18, 39)', type: 3, division: [3, 12] },
  { p1: '(11, 32)', p2: '(21, 27)' },
  { p1: '(21, 27)', p2: '(13, 51)' },
  { p1: '(13, 51)', p2: '(1/2, 127/2)' },
  { p1: '(1/2, 127/2)', p2: '(11, 32)' },
  { p1: '(13, 51)', p2: '(8, 61)' },
  { p1: '(8, 61)', p2: '(1/2, 127/2)' },
  { p1: '(1/2, 127/2)', p2: '(0, 64)' },
  { p1: '(21, 27)', p2: '(22, 26)' },
];

const SPEC_SDS = [
  { p1: '(23, 63)', p2: '(37, 49)', p0: '(31, 55)' },
  { p1: '(2, 41)', p2: '(10, 33)', p0: '(11, 32)' },
];

const mkRidge = (r) => {
  const line = new Line(parsePointStr(r.p1), parsePointStr(r.p2));
  if (r.type !== undefined) line.$type = r.type;
  if (r.division) line.$division = r.division;
  return line;
};

const mkSD = (d) => {
  const line = new Line(parsePointStr(d.p1), parsePointStr(d.p2));
  line.p0 = parsePointStr(d.p0);
  return line;
};

const pathString = (result) =>
  result.map((p) => `(${p._x.toString()},${p._y.toString()})`).join(',');

describe('BP Trace port (BP regression scenario)', () => {
  test('$generate reproduces the BP spec result', () => {
    const trace = new Trace(
      SPEC_RIDGES.map(mkRidge),
      SlashDirection.BW,
      SPEC_SDS.map(mkSD)
    );
    const result = trace.$generate(
      parsePlainPath('(73,51),(23,51),(23,1)'),
      new Point(37, 49),
      new Point(25, 32),
      false
    );
    // BP spec expects (2901/87,51),(2073/87,34),(23,34) — same rationals,
    // reduced to lowest terms here.
    expect(pathString(result)).toBe('(967/29,51),(691/29,34),(23,34)');
  });

  test('rawMode variant: same result via endsOnHinges', () => {
    const trace = new Trace(
      SPEC_RIDGES.map(mkRidge),
      SlashDirection.BW,
      SPEC_SDS.map(mkSD)
    );
    const result = trace.$generate(
      parsePlainPath('(73,51),(23,51),(23,1)'),
      new Point(37, 49),
      new Point(25, 32),
      true
    );
    expect(pathString(result)).toBe('(967/29,51),(691/29,34),(23,34)');
  });

  test('virtual diagonal via startRidge (no side diagonals)', () => {
    const trace = new Trace(SPEC_RIDGES.map(mkRidge), SlashDirection.BW, []);
    const result = trace.$generate(
      parsePlainPath('(73,51),(23,51),(23,1)'),
      new Point(37, 49),
      new Point(25, 32),
      false,
      mkRidge({ p1: '(37, 49)', p2: '(48, 26)' })
    );
    expect(pathString(result)).toBe('(35,51),(35,819/17),(47/3,59)');
  });
});

describe('BP RepoTrace port', () => {
  test('$resolveStartEnd: aggregation + startDivision + adjacency extension', () => {
    const ridgeA = mkRidge({ p1: '(0, 0)', p2: '(2, 2)', type: 3, division: [9, 19] });
    const ridgeB = mkRidge({ p1: '(2, 2)', p2: '(4, 0)', type: 3, division: [19, 29] });
    const repo = {
      $pattern: { $devices: [{ $traceRidges: [ridgeA, ridgeB] }] },
      $direction: SlashDirection.FW,
      $configuration: { $sideDiagonals: [] },
      $nodeSet: { $leaves: [9, 19] },
      $junctions: [],
    };
    const defs = [
      { q: 0, f: { x: 1, y: 1 }, w: 2, flapId: 9, hasJunction: true,
        resolved: { start: [1, 0], end: [0, 1] } },
      { q: 1, f: { x: -1, y: 1 }, w: 1, flapId: 11, hasJunction: false,
        resolved: null },
      { q: 2, f: { x: -1, y: -1 }, w: 5, flapId: 19, hasJunction: false,
        resolved: { start: [-1, -1], end: [0, -2], startDivision: [9, 19] } },
      { q: 3, f: { x: 1, y: -1 }, w: 9, flapId: 29, hasJunction: false,
        resolved: null },
    ];
    const mkQuadrant = (d) => ({
      q: d.q,
      f: d.f,
      w: d.w,
      $flap: { id: d.flapId },
      $hasJunctionWith: () => d.hasJunction,
      $resolveStartEnd: () =>
        d.resolved
          ? {
              start: new Point(d.resolved.start[0], d.resolved.start[1]),
              end: new Point(d.resolved.end[0], d.resolved.end[1]),
              startDivision: d.resolved.startDivision,
            }
          : null,
    });
    const all = defs.map(mkQuadrant);
    const rt = new RepoTrace(repo);
    const resolved = rt.$resolveStartEnd([...all], all, new Set([9, 19]));
    expect(resolved).not.toBeNull();
    // aggregation: qB's start (hinge-side end of ridgeA = (0,0)) wins over
    // qA's (1,0) because the comparison uses the CURRENT quadrant's factor
    expect([resolved.start._x.toString(), resolved.start._y.toString()]).toEqual(['0', '0']);
    // adjacency extension: last resolved quadrant (qB, index 2) is adjacent
    // to qY -> end extended to hinge-side end of ridgeB = (4,0)
    expect([resolved.end._x.toString(), resolved.end._y.toString()]).toEqual(['4', '0']);
    expect(resolved.startRidge.$division).toEqual([9, 19]);
  });
});

describe('TraceContext.$trim', () => {
  const ctx = new TraceContext({ $direction: SlashDirection.FW }, [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
  ]);
  const run = (path) => {
    const out = ctx.$trim(path.map(([x, y]) => new Point(x, y)));
    return out ? out.map((p) => [p._x.toString(), p._y.toString()]) : null;
  };

  test('degenerate and redundant cases', () => {
    expect(run([[1, 1]])).toBeNull();
    expect(run([[0, 0], [4, 0]])).toBeNull();
    expect(run([[1, 0], [2, 0], [2, 2]])).toEqual([['2', '0'], ['2', '2']]);
    expect(run([[2, 0], [2, 2], [1, 2]])).toEqual([
      ['2', '0'], ['2', '2'], ['1', '2'],
    ]);
  });
});

describe('quadrantUtil helpers (BP pattern/quadrant partial port)', () => {
  test('pointWeight / QV / comparator', () => {
    expect(pointWeight({ x: 1, y: 0 }, { x: 1, y: 1 })).toBe(-1);
    expect(pointWeight({ x: -1, y: -1 }, { x: -1, y: -1 })).toBe(0);
    expect(QV.length).toBe(4);
    expect(QV[0].x).toBe(1);
    expect(QV[2].x).toBe(-1);
    expect(minQuadrantWeightComparator({ w: 2 }, { w: 5 })).toBeLessThan(0);
  });
});