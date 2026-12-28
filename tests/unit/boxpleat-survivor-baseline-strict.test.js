/**
 * 回归锁定：第十三轮大副复核 R1（量具弱于主张 —— 分母对账只比分母，不比顶点集合）。
 *
 * 旧口径 B 的前提「survivor 检查集 == after 检查集」**没有实现保证**：
 *   before 自带 U/F/B 的边、而求解器又给它赋 M/V（**冲突边**）时，
 *   before 侧该顶点不在检查集，after 侧在 ⇒ 两个检查集不再逐顶点一致。
 *   目前之所以成立，是因为本批样本的冲突边恰好 0 条 —— 巧合，不是保证。
 *
 * buildSurvivorBaseline（口径 B+）：
 *   - 把冲突边对齐成求解器的 M/V ⇒ 检查集相等**由实现保证**；
 *   - 同时返回冲突边清单，让报告能显式打印、并在冲突数 > 0 时标「口径不闭合」。
 */
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..', '..');
const { solveAssignment, applyAssignment } = require(path.join(ROOT, 'src/boxpleat/assignment.js'));
const {
  deepCopyPreservingSignedZero,
  neutralizeToSolverCheckSet,
  buildSurvivorBaseline,
} = require(path.join(ROOT, 'src/boxpleat/survivor-baseline.js'));
const { FoldAnalyzer } = require(path.join(ROOT, 'src/utils/fold-analyzer.js'));
const RadialOrigamiGenerator = require(path.join(ROOT, 'src/radial-origami-generator.js'));

function checkSetOf(fold) {
  const a = new FoldAnalyzer(fold);
  return new Set(a.getInternalCreaseVertices().map((v) => v.vertex));
}

function setsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

describe('buildSurvivorBaseline：冲突边必须被检出并对齐', () => {
  test('before 的 U 边被求解器赋 M ⇒ 记为冲突边并改成 M', () => {
    const fold = {
      vertices_coords: [[0, 0], [1, 0], [2, 0]],
      edges_vertices: [[0, 1], [1, 2]],
      edges_assignment: ['U', 'M'],
      edges_kind: ['crease', 'crease'],
    };
    const out = buildSurvivorBaseline(fold, ['M', 'M']);
    expect(out.conflicts).toEqual([{ edge: 0, beforeValue: 'U', solverValue: 'M' }]);
    expect(out.fold.edges_assignment).toEqual(['M', 'M']);
    expect(fold.edges_assignment).toEqual(['U', 'M']); // 原对象不被改
  });

  test('before 的 F / B 边同样记为冲突边', () => {
    const fold = {
      vertices_coords: [[0, 0], [1, 0]],
      edges_vertices: [[0, 1]],
      edges_assignment: ['F'],
      edges_kind: ['crease'],
    };
    const out = buildSurvivorBaseline(fold, ['V']);
    expect(out.conflicts).toHaveLength(1);
    expect(out.conflicts[0].beforeValue).toBe('F');
    expect(out.fold.edges_assignment).toEqual(['V']);
  });

  test('before 已有 M/V 的边不算冲突（口径 B 原样保留）', () => {
    const fold = {
      vertices_coords: [[0, 0], [1, 0]],
      edges_vertices: [[0, 1]],
      edges_assignment: ['V'],
      edges_kind: ['crease'],
    };
    const out = buildSurvivorBaseline(fold, ['M']);
    expect(out.conflicts).toHaveLength(0);
    expect(out.fold.edges_assignment).toEqual(['V']); // 保留 before 的 V
  });
});

describe('检查集逐顶点相等：口径 B+ 是实现保证，不是巧合', () => {
  const gen = new RadialOrigamiGenerator();

  test('注入一条冲突边后：旧口径 B 的检查集不再等于 after；口径 B+ 仍然相等', () => {
    const fold = gen.generateRadialStar({ arms: 10, layers: 3 });
    const res = solveAssignment(fold);
    const after = applyAssignment(fold, res);
    const afterSet = checkSetOf(after);

    // 找一条「求解器赋 M 且两端都在 after 检查集内」的边，把它改成 'U' 制造冲突
    let edgeIdx = -1;
    for (let i = 0; i < res.assignments.length; i += 1) {
      if (res.assignments[i] !== 'M') continue;
      const [a, b] = fold.edges_vertices[i];
      if (afterSet.has(a) && afterSet.has(b)) { edgeIdx = i; break; }
    }
    expect(edgeIdx).toBeGreaterThanOrEqual(0);

    const mutated = deepCopyPreservingSignedZero(fold);
    mutated.edges_assignment[edgeIdx] = 'U';

    // 旧口径 B：冲突边保留 before 的 'U' ⇒ 该顶点退出检查集 ⇒ 与 after **不再**逐顶点相等
    const legacy = neutralizeToSolverCheckSet(mutated, res.assignments);
    expect(setsEqual(checkSetOf(legacy), afterSet)).toBe(false);

    // 新口径 B+：冲突边对齐求解器 ⇒ 检查集逐顶点相等（实现保证）
    const strict = buildSurvivorBaseline(mutated, res.assignments);
    expect(strict.conflicts).toHaveLength(1);
    expect(strict.conflicts[0].edge).toBe(edgeIdx);
    expect(setsEqual(checkSetOf(strict.fold), afterSet)).toBe(true);
  });

  test('本批 7 个真实样本：口径 B+ 下冲突边 = 0，检查集逐顶点一致', () => {
    const samples = [
      ['sample-crane', () => JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/sample-crane.fold'), 'utf8'))],
      ['radialStar10', () => gen.generateRadialStar({ arms: 10, layers: 3 })],
      ['radialStar8', () => gen.generateRadialStar({ arms: 8, layers: 3 })],
      ['urchin10', () => gen.generateUrchin({ arms: 10 })],
      ['snowflake6', () => gen.generateSnowflake({ arms: 6 })],
      ['simpleCrane', () => gen.generateSimpleCrane()],
      ['rings8', () => gen.generateRings8({ arms: 8, rings: 5 })],
    ];
    for (const [name, make] of samples) {
      const fold = make();
      const res = solveAssignment(fold);
      const after = applyAssignment(fold, res);
      const strict = buildSurvivorBaseline(fold, res.assignments);
      expect([name, strict.conflicts.length]).toEqual([name, 0]);
      expect([name, setsEqual(checkSetOf(strict.fold), checkSetOf(after))]).toEqual([name, true]);
    }
  });
});

describe('atan2 机制锁死（第十三轮 R2 + 本轮 V8 实测复核）', () => {
  test('dy ≠ 0 时，dx 的 ±0 **不产生差异**（第十三轮 R2 的公式缺了这个条件）', () => {
    expect(Math.atan2(1, -0)).toBe(Math.atan2(1, 0));
    expect(Math.atan2(-1, -0)).toBe(Math.atan2(-1, 0));
    expect(Math.atan2(1, -0)).toBe(Math.PI / 2);
  });

  test('dx ≠ 0 时，dy 的 ±0 **不产生几何差异**（旧注释的说法是错的）', () => {
    expect(Math.atan2(-0, 5) === 0).toBe(true);
    expect(Math.atan2(0, 5) === 0).toBe(true);
    // 归一化（angle < 0 → += 2π）之后同角
    expect(Math.atan2(-0, -5) + 2 * Math.PI).toBe(Math.atan2(0, -5));
  });

  test('dx 与 dy 同时为 ±0 时：dx 的零符号让射线翻转 180°（真机制）', () => {
    expect(Math.atan2(0, -0)).toBe(Math.PI);
    expect(Math.atan2(0, 0)).toBe(0);
    expect(Math.atan2(-0, -0)).toBe(-Math.PI);
    expect(Math.atan2(-0, 0)).toBe(-0);
  });
});

describe('端到端：rings8（v2.175.0 修掉 ring0 退化后）—— Kawasaki 33/32，JSON 往返不再改判据', () => {
  test('Kawasaki checked 33 · outOfTolerance 32；JSON 往返后仍是 32（已无 -0 来源）', () => {
    const gen = new RadialOrigamiGenerator();
    const fold = gen.generateRings8({ arms: 8, rings: 5 });
    const a = new FoldAnalyzer(fold).strictKawasaki(9999);
    const b = new FoldAnalyzer(JSON.parse(JSON.stringify(fold))).strictKawasaki(9999);
    expect(a.totalChecked).toBe(33);
    expect(a.outOfTolerance).toBe(32);
    expect(b.outOfTolerance).toBe(32);
  });

  test('deepCopyPreservingSignedZero 真的保住了 -0', () => {
    const fold = { vertices_coords: [[-0, 0]], edges_vertices: [], edges_assignment: [] };
    const copy = deepCopyPreservingSignedZero(fold);
    expect(Object.is(copy.vertices_coords[0][0], -0)).toBe(true);
    expect(Object.is(JSON.parse(JSON.stringify(fold)).vertices_coords[0][0], -0)).toBe(false);
  });
});
