/**
 * B2 (T-066) — relayedJoin path, bit-exact vs BP live oracle.
 *
 * Ground truth: BP `/tmp/bps` live run of the same fan
 * (oracle_relayedjoin.ts, fan [[0,0,9],[5,9,1],[7,8,1],[9,6,1]],
 *  labeled "J(-+P)" in fanRelay.spec.ts).
 *
 * This fan is the one that forces the `plan.relayedJoin` branch: the direct
 * join of two outer overlaps is blocked by the central overlap, so the plan
 * keeps the central one (kept), joins the other two (pair), and relays the
 * join onto the kept one via relayOntoKept. Before the _makeRelayedJoin
 * port (2026-12-23), this branch formed the join but never relayed it and
 * never cut the outer one, so no valid configuration came out.
 *
 * Expected (BP oracle, verbatim):
 *   junctions=3 configs=1
 *   config[0] partitions=2 patterns=1 devices=2
 *     device[0] ridges=7, overlaps: p2 ox=1 oy=4 (gadget/join none)
 *     device[1] ridges=12, overlaps: p1 ox=2 oy=2 | p0 ox=4 oy=1 join=PERFECT
 */
'use strict';

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const { Repository } = require('../../src/boxpleat/bp/configuration');

const { flaps, edges } = {
  flaps: [
    { id: 1, x: 0, y: 0, r: 9 },
    { id: 2, x: 5, y: 9, r: 1 },
    { id: 3, x: 7, y: 8, r: 1 },
    { id: 4, x: 9, y: 6, r: 1 },
  ],
  edges: [],
};
edges.push(...flaps.map((f) => ({ n1: 0, n2: f.id, length: f.r })));

const t = buildTree(
  edges,
  flaps.map((f) => ({ id: f.id, x: f.x, y: f.y, width: 0, height: 0 }))
);
const valid = JT.computeJunctions(t).filter((j) => j.$valid);
const junctions = valid.map((j) => {
  const json = j.toJSON();
  json.tip = { x: j.$tip.x, y: j.$tip.y };
  return json;
});
const repo = new Repository(junctions, t);
repo.$complete();

function fmtRidge(r) {
  return `(${r[0].x},${r[0].y})->(${r[1].x},${r[1].y})`;
}
function fmtDevice(d) {
  const ridges = d.$drawRidges.map(fmtRidge);
  const ov = d.$partition.$overlaps.map(
    (o) => `p${o.parent} ox=${o.ox} oy=${o.oy} j=${o.join ?? '-'}`
  );
  return { ridges, ov };
}

describe('B2 relayedJoin (bit-exact vs BP oracle_relayedjoin.ts)', () => {
  it('junctions=3 configs=1 partitions=2 devices=2', () => {
    expect(valid.length).toBe(3);
    expect(repo.$configurations.length).toBe(1);
    const cfg = repo.$configurations[0];
    expect(cfg.$partitions.length).toBe(2);
    expect(cfg.$patterns.length).toBe(1);
    expect(cfg.$patterns[0].$devices.length).toBe(2);
  });

  it('device[0] = p2 ox=1 oy=4, 7 ridges, exact geometry', () => {
    const d = repo.$configurations[0].$patterns[0].$devices[0];
    const got = fmtDevice(d);
    expect(got.ov).toEqual(['p2 ox=1 oy=4 j=-']);
    expect(got.ridges).toEqual([
      '(0,0)->(1,2)',
      '(1,2)->(7,4)',
      '(7,4)->(6,2)',
      '(6,2)->(0,0)',
      '(0,0)->(0,0)',
      '(7,4)->(9,6)',
      '(6,2)->(9,5)',
    ]);
  });

  it('device[1] = p1 ox=2 oy=2 | p0 ox=4 oy=1 join=PERFECT, 12 ridges, exact geometry', () => {
    const d = repo.$configurations[0].$patterns[0].$devices[1];
    const got = fmtDevice(d);
    expect(got.ov).toEqual(['p1 ox=2 oy=2 j=-', 'p0 ox=4 oy=1 j=PERFECT']);
    expect(got.ridges).toEqual([
      '(4,6)->(6,7)',
      '(6,7)->(5,4)',
      '(5,4)->(1,2)',
      '(3,8)->(5,9)',
      '(5,9)->(4,6)',
      '(1,2)->(3,8)',
      '(1,2)->(1,2)',
      '(6,7)->(7,8)',
      '(5,9)->(5,9)',
      '(3,8)->(4,9)',
      '(5,4)->(8,7)',
      '(4,6)->(6,8)',
    ]);
  });
});
