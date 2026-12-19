'use strict';

/**
 * Fan oracle (fourFlap.spec.ts "Fans" cases, verified against live BP Studio):
 *   4 flaps from one root — center (0,0,r10) + 3 outer small flaps.
 *   BP: stretch 1,2,3,4 with 3 junctions → 1 config / 1 partition(/fan) / 1 pattern.
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');
const S = require('../../src/boxpleat/bp/stretch');

function fanResult(fan) {
  const flaps = fan.map(([x, y, r], i) => ({ id: i + 1, x, y, r }));
  const t = buildTree(
    flaps.map((f) => ({ n1: 0, n2: f.id, length: f.r })),
    flaps.map((f) => ({ id: f.id, x: f.x, y: f.y, width: 0, height: 0 }))
  );
  const js = JT.computeJunctions(t).filter((j) => j.$valid);
  const sts = S.buildStretches(js);
  const st = sts.find((s) => s.id === '1,2,3,4');
  const repo = new C.Repository(st.junctions, t);
  repo.$complete();
  return { sts, st, repo };
}

describe('BP fan (3-item joint) — live oracle', () => {
  test('perfect + perfect fan: 3 junctions → 1 config / 1 pattern / 1 device', () => {
    const { sts, st, repo } = fanResult([[0, 0, 10], [5, 10, 1], [7, 9, 1], [9, 8, 1]]);
    expect(sts.map((s) => s.id)).toEqual(['1,2,3,4']);
    expect(st.junctions.length).toBe(3);
    expect(repo.$configurations.length).toBe(1);
    const cfg = repo.$configurations[0];
    expect(cfg.$partitions.length).toBe(1);
    expect(cfg.$patterns.length).toBe(1);
    expect(cfg.$patterns[0].$devices.length).toBe(1);
  });

  test('perfect + simple fan: matches BP (1 config / 1 pattern)', () => {
    const { repo } = fanResult([[0, 0, 10], [5, 10, 1], [8, 9, 1], [10, 7, 1]]);
    expect(repo.$configurations.length).toBe(1);
    expect(repo.$configurations[0].$partitions.length).toBe(1);
    expect(repo.$configurations[0].$patterns.length).toBe(1);
  });

  test('simple + simple fan: matches BP (1 config / 1 pattern)', () => {
    const { repo } = fanResult([[0, 0, 11], [6, 11, 1], [9, 8, 1], [12, 5, 2]]);
    expect(repo.$configurations.length).toBe(1);
    expect(repo.$configurations[0].$partitions.length).toBe(1);
    expect(repo.$configurations[0].$patterns.length).toBe(1);
  });
});
