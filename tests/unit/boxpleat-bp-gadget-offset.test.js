/**
 * v2.129.0 regression — gadget offset 下发 + slack 碰撞区域含 addOn。
 *
 * 这两条修复让 JS 的 fan 配置与 BP 一致（fan parity 30.4% → 100%，
 * 即 672/2208 → 2208/2208）。本测试把「输入 flap 顺序不影响结果」
 * 和「relayedJoin 的 fan 产出 BP 的 3 个 config」锁死，防止静默回归。
 *
 * 背景：BP 的 Gadget 构造器有
 *   this.pieces.forEach(p => this.offset && p.$offset(this.offset));
 * JS 端口漏了它 —— piece 轮廓整体缺一段平移。后果是 connection-slack
 * 碰撞判定把「仅顶点接触」误判成重叠，slack 0 → 11，spanBound 在
 * depth=1 提前剪枝，relayedJoin 的 2-device 组合永远到不了 Pattern 阶段。
 *
 * 参照：BP live oracle `/tmp/bps`（同 fan、同 id 置换，configs=3）。
 */
'use strict';

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const { Repository } = require('../../src/boxpleat/bp/configuration');

// F02 = [[0,0,17],[11,16,1],[16,11,1],[17,6,1]]（与 BP parity_fans.ts 同 fan）
const FANS = [[0, 0, 17], [11, 16, 1], [16, 11, 1], [17, 6, 1]];

/** 按给定的 id 置换构建同一 fan，并返回 config 摘要。 */
function runFan(ids) {
  const [center, ...outer] = FANS;
  const flapsIn = [
    { id: ids[0], x: center[0], y: center[1], width: 0, height: 0 },
    ...outer.map(([x, y], i) => ({
      id: ids[i + 1],
      x,
      y,
      width: 0,
      height: 0,
    })),
  ];
  const edges = [
    { n1: 0, n2: ids[0], length: center[2] },
    ...outer.map(([, , r], i) => ({ n1: 0, n2: ids[i + 1], length: r })),
  ];
  const tree = buildTree(edges, flapsIn);
  const valid = JT.computeJunctions(tree).filter((j) => j.$valid);
  const junctions = valid.map((j) => {
    const json = j.toJSON();
    json.tip = { x: j.$tip.x, y: j.$tip.y };
    return json;
  });
  const repo = new Repository(junctions, tree);
  repo.$complete();
  return {
    junctions: valid.length,
    configs: repo.$configurations.length,
    // config 摘要：每个 partition 的 (ox, oy, gadget, join)
    sig: repo.$configurations.map((c) =>
      JSON.stringify(
        c.$partitions.map((p) =>
          p.$overlaps.map(
            (o) => [o.ox, o.oy, o.gadget ?? null, o.join ?? null]
          )
        )
      )
    ),
  };
}

const PERMS = [
  [1, 2, 3, 4],
  [2, 1, 3, 4],
  [3, 1, 2, 4],
  [4, 3, 2, 1],
  [2, 4, 1, 3],
];

describe('v2.129.0 gadget offset + slack regions (regression)', () => {
  it('relayedJoin fan 产出 BP 的 3 个 config（id 1 不在首位时曾经只有 1 个）', () => {
    const r = runFan([2, 1, 3, 4]);
    expect(r.junctions).toBe(3);
    expect(r.configs).toBe(3);
  });

  it('结果与输入 flap 顺序无关（置换不变性）', () => {
    const results = PERMS.map(runFan);
    const first = results[0];
    for (const r of results) {
      expect(r.junctions).toBe(first.junctions);
      expect(r.configs).toBe(first.configs);
      expect(r.sig).toEqual(first.sig);
    }
  });

  it('partition 摘要与 BP 一致（含 HALFINTEGRAL gadget 与 relayedJoin 的 PERFECT join）', () => {
    const r = runFan([2, 1, 3, 4]);
    expect(r.sig).toContain(
      JSON.stringify([
        [[1, 12, null, null]],
        [[1, 5, 'HALFINTEGRAL', null]],
        [[6, 2, null, null]],
      ])
    );
    expect(r.sig).toContain(
      JSON.stringify([
        [[1, 12, null, null]],
        [[1, 7, 'HALFINTEGRAL', null], [6, 2, null, 'PERFECT']],
      ])
    );
  });
});
