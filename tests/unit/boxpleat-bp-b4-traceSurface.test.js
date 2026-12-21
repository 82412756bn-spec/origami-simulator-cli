/**
 * @jest-environment node
 */

/**
 * B-layer increment 4 — trace-input surface oracle.
 *
 * Compares, on identical 6-flap geometry (radii [3,5,4,4,4,4], the
 * oracle_ridges scenario), the four surfaces that feed the tracing
 * algorithm:
 *   - Device.$traceRidges        (ridges minus side ridges)
 *   - Configuration.$freeCorners (side/intersection corners, device coords)
 *   - Configuration.$sideDiagonals (side corner + external target + $quadrants)
 *   - Configuration.$overlapMap  (k-- numbering → [partition, overlap] indices)
 *
 * Expected values were produced by BP Studio itself (oracle_b4.ts run
 * against the BP repo, all 4 stretches: 1-5 / 2-4 / 3-5 / 3-6) and are
 * embedded below as exact rational strings — bit-exact equivalence, not
 * tolerance-based.
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');

const RADI = [3, 5, 4, 4, 4, 4];
const POS = [
  { x: 0, y: 0 }, { x: -6, y: -9 }, { x: 11, y: 1 },
  { x: 1, y: -3 }, { x: 5, y: -5 }, { x: 4, y: 8 },
];

const pt = (p) => [p._x.toString(), p._y.toString()];

function buildAll() {
  const t = buildTree(
    POS.map((p, i) => ({ n1: 0, n2: i + 1, length: RADI[i] })),
    POS.map((p, i) => ({ id: i + 1, x: p.x, y: p.y, width: 0, height: 0 })),
  );
  const js = JT.computeJunctions(t).filter((j) => j.$valid);
  const out = {};
  for (const st of S.buildStretches(js)) {
    const repo = new C.Repository(st.junctions, t);
    repo.$complete();
    const sKey = repo.junctions
      .map((j) => [j.c[0].e, j.c[2].e].sort().join('-'))
      .sort()
      .join(',');
    out[sKey] = repo.$configurations.map((cfg) => ({
      overlapMap: [...cfg.$overlapMap.entries()].map(([k, v]) => [k, v]),
      freeCorners: cfg.$freeCorners.map((fc) => ({
        ridgeIndex: fc.map.ridgeIndex,
        anchorIndex: fc.map.anchorIndex,
        type: fc.map.corner.type,
        corner: pt(fc.corner),
      })),
      sideDiagonals: cfg.$sideDiagonals.map((d) => ({
        p0: pt(d.p0),
        a: pt(d.p1),
        b: pt(d.p2),
        quadrants: d.$quadrants,
      })),
      // BP oracle: cfg.$patterns.map(pat => pat.$devices.map(d => d.$traceRidges))
      traceRidges: cfg.$patterns.flatMap((pat) =>
        pat.$devices.map((d) =>
          d.$traceRidges.map((l) => ({
            a: pt(l.p1),
            b: pt(l.p2),
            t: l.$type != null ? l.$type : null,
          })),
        ),
      ),
    }));
  }
  return out;
}

// BP oracle snapshot (oracle_b4.ts, JSON round-tripped). Counts embedded so a
// silently-empty pipeline can never pass: 4 stretches, 8 devices, 50
// traceRidges, 8 freeCorners, 8 sideDiagonals, 4 overlapMap entries.
const bpSnapshot = require('./boxpleat-bp-b4-snapshot.json');

describe('B4 trace-input surface vs BP oracle', () => {
  const ours = buildAll();

  test('snapshot is non-trivial', () => {
    expect(Object.keys(bpSnapshot).sort()).toEqual(['1-5', '2-4', '3-5', '3-6']);
    let devices = 0, tr = 0, fc = 0, sd = 0, om = 0;
    for (const k of Object.keys(bpSnapshot)) {
      for (const cfg of bpSnapshot[k]) {
        om += cfg.overlapMap.length;
        fc += cfg.freeCorners.length;
        sd += cfg.sideDiagonals.length;
        for (const d of cfg.traceRidges) {
          devices++;
          tr += d.length;
        }
      }
    }
    expect({ devices, tr, fc, sd, om }).toEqual({ devices: 8, tr: 50, fc: 8, sd: 8, om: 4 });
  });

  test('all four stretches bit-exact vs BP', () => {
    expect(Object.keys(ours).sort()).toEqual(Object.keys(bpSnapshot).sort());
    for (const k of Object.keys(bpSnapshot)) {
      expect(JSON.stringify(ours[k])).toEqual(JSON.stringify(bpSnapshot[k]));
    }
  });
});
