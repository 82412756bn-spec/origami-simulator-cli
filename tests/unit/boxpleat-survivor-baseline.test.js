/**
 * 回归锁定：第十二轮大副复核指出的两个真 bug。
 *
 * bug#1  neutralize() 宽化 —— 把 infeasible 顶点的**所有**关联边置 'U'，
 *        比求解器宽 ⇒ 真修复被少算（41+10 vs 正确的 43+8）。
 * bug#2  JSON 深拷贝把 -0 变成 0 —— 破坏 rings8 顶点 0 的几何 ⇒ Kawasaki 判据漂。
 *
 * 口径 B（现役）：survivor = before 图镜像求解器**实际**判为 'U'/'F'/'B' 的边，
 * 其余边保留 before 原始 M/V ⇒ survivor 检查集与 after 检查集逐顶点一致。
 */
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..', '..');
const { solveAssignment, applyAssignment } = require(path.join(ROOT, 'src/boxpleat/assignment.js'));
const {
  deepCopyPreservingSignedZero,
  neutralizeToSolverCheckSet,
} = require(path.join(ROOT, 'src/boxpleat/survivor-baseline.js'));
const { FoldAnalyzer } = require(path.join(ROOT, 'src/utils/fold-analyzer.js'));
const RadialOrigamiGenerator = require(path.join(ROOT, 'src/radial-origami-generator.js'));

function score(fold) {
  const a = new FoldAnalyzer(fold);
  const m = a.analyzeMaekawa(9999);
  const k = a.strictKawasaki(9999);
  return {
    maekawaBad: m.outOfTolerance,
    maekawaChecked: m.totalChecked,
    kawasakiBad: k.outOfTolerance,
    kawasakiChecked: k.totalChecked,
  };
}

describe('bug#2 深拷贝必须保留 -0 符号', () => {
  test('deepCopyPreservingSignedZero 保留 -0', () => {
    const src = { v: [[-0, 1], [0, -0]] };
    const cp = deepCopyPreservingSignedZero(src);
    expect(Object.is(cp.v[0][0], -0)).toBe(true);
    expect(Object.is(cp.v[1][1], -0)).toBe(true);
    // 反例钉死：JSON round-trip 会毁掉 -0（这就是 bug#2 的根因）
    const viaJson = JSON.parse(JSON.stringify(src));
    expect(Object.is(viaJson.v[0][0], -0)).toBe(false);
  });

  test('rings8 修掉 ring0 退化后（v2.175.0）：无重复坐标 / 无零长边 / 无孤立点（也不再产出 -0）', () => {
    const g = new RadialOrigamiGenerator();
    const fold = g.generateRings8({ arms: 8, rings: 5 });
    const V = fold.vertices_coords; const E = fold.edges_vertices;
    const keys = new Set(V.map((v) => v[0].toFixed(6) + ',' + v[1].toFixed(6)));
    expect(keys.size).toBe(V.length);
    const zeroLen = E.filter(([a, b]) => Math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1]) < 1e-12).length;
    expect(zeroLen).toBe(0);
    const used = new Set(); for (const [a, b] of E) { used.add(a); used.add(b); }
    expect(used.size).toBe(V.length);
  });

  test('applyAssignment 不使用 JSON 深拷贝（不会毁 -0）', () => {
    const src = require('fs').readFileSync(path.join(ROOT, 'src/boxpleat/assignment.js'), 'utf8');
    expect(src).not.toMatch(/JSON\.parse\(JSON\.stringify/);
  });
});

describe('bug#1 survivor 基线必须镜像求解器的边标记', () => {
  test('只置求解器实际判 U/F/B 的边，其余保留原始 M/V', () => {
    // 合成一个 3 顶点 2 边的图：边 0 求解器判 'U'，边 1 求解器判 'M'
    const fold = {
      vertices_coords: [[0, 0], [1, 0], [2, 0]],
      edges_vertices: [[0, 1], [1, 2]],
      edges_assignment: ['M', 'V'],
      edges_kind: ['crease', 'crease'],
    };
    const out = neutralizeToSolverCheckSet(fold, ['U', 'M']);
    expect(out.edges_assignment).toEqual(['U', 'V']); // 边1 求解器给 M，但 before 是 V → 基线保留 before 的 V
    expect(fold.edges_assignment).toEqual(['M', 'V']); // 原对象不被修改
  });

  test('求解器未标记的边一律不被置 U（旧口径 A 会把 infeasible 顶点的所有边置 U）', () => {
    const fold = {
      vertices_coords: [[0, 0], [1, 0], [2, 0], [3, 0]],
      edges_vertices: [[0, 1], [1, 2], [2, 3]],
      edges_assignment: ['M', 'V', 'M'],
      edges_kind: ['crease', 'crease', 'crease'],
    };
    // 求解器只在边 0 留 U（两端都不可行），边 1、边 2 被赋 M/V
    const out = neutralizeToSolverCheckSet(fold, ['U', 'M', 'M']);
    expect(out.edges_assignment).toEqual(['U', 'V', 'M']);
    expect(out.edges_assignment.filter((a) => a === 'U').length).toBe(1);
  });
});

describe('口径 B 端到端：survivor 检查集 == after 检查集，拆分数字锁定', () => {
  const gen = new RadialOrigamiGenerator();
  const samples = [
    ['sample-crane', () => JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/sample-crane.fold'), 'utf8'))],
    ['radialStar10', () => gen.generateRadialStar({ arms: 10, layers: 3 })],
    ['radialStar8', () => gen.generateRadialStar({ arms: 8, layers: 3 })],
    ['urchin10', () => gen.generateUrchin({ arms: 10 })],
    ['snowflake6', () => gen.generateSnowflake({ arms: 6 })],
    ['simpleCrane', () => gen.generateSimpleCrane()],
    ['rings8', () => gen.generateRings8({ arms: 8, rings: 5 })],
  ];

  test.each(samples)('%s：分母对账一致（survivor == after）', (_name, make) => {
    const fold = make();
    const res = solveAssignment(fold);
    const after = score(applyAssignment(fold, res));
    const survivor = score(neutralizeToSolverCheckSet(fold, res.assignments));
    expect(survivor.maekawaChecked).toBe(after.maekawaChecked);
    expect(survivor.kawasakiChecked).toBe(after.kawasakiChecked);
  });

  test('整批拆分：Maekawa 43 = 43 真修复 + 0 消失；Kawasaki 32 = 0 + 32（v2.175.0 rings8 退化修复后）', () => {
    let beforeM = 0, fixedM = 0, goneM = 0, beforeK = 0, fixedK = 0, goneK = 0;
    for (const [, make] of samples) {
      const fold = make();
      const before = score(fold);
      const res = solveAssignment(fold);
      const after = score(applyAssignment(fold, res));
      const survivor = score(neutralizeToSolverCheckSet(fold, res.assignments));
      beforeM += before.maekawaBad; beforeK += before.kawasakiBad;
      fixedM += Math.max(0, survivor.maekawaBad - after.maekawaBad);
      goneM += before.maekawaBad - survivor.maekawaBad;
      fixedK += Math.max(0, survivor.kawasakiBad - after.kawasakiBad);
      goneK += before.kawasakiBad - survivor.kawasakiBad;
    }
    expect(beforeM).toBe(43);
    expect(fixedM).toBe(43);
    expect(goneM).toBe(0);
    expect(beforeK).toBe(32);
    expect(fixedK).toBe(0);
    expect(goneK).toBe(32);
  });
});
