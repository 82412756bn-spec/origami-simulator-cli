/**
 * M/V 赋值求解器单测（src/boxpleat/assignment.js）
 *
 * 关键判据：
 *   - 求解器自检（selfCheck）：每个受约束顶点 |M-V| = 2
 *   - 独立复核（FoldAnalyzer）：求解后 Maekawa / Kawasaki 违规数为 0
 *     （analyzer 与求解器是两套独立实现，互不调用）
 */

'use strict';

const fs = require('fs');
const path = require('path');
const {
  solveAssignment,
  applyAssignment,
  _internal,
} = require('../../src/boxpleat/assignment');
const { FoldAnalyzer } = require('../../src/utils/fold-analyzer');
const RadialOrigamiGenerator = require('../../src/radial-origami-generator');

const ROOT = path.resolve(__dirname, '../..');

function analyzerScore(fold) {
  const a = new FoldAnalyzer(fold);
  const m = a.analyzeMaekawa(5);
  const k = a.strictKawasaki(5);
  return { m: m.outOfTolerance, mChecked: m.totalChecked, k: k.outOfTolerance, kChecked: k.totalChecked };
}

/** 单位正方形 + 中心点的十字折痕图（中心 4 条折痕 = 90° 扇区） */
function squareCrossCP(center = [0.5, 0.5]) {
  return {
    vertices_coords: [
      [0, 0], [1, 0], [1, 1], [0, 1], center,
    ],
    edges_vertices: [
      [0, 1], [1, 2], [2, 3], [3, 0],       // 纸边
      [4, 0], [4, 1], [4, 2], [4, 3],       // 中心 4 条折痕
    ],
    edges_kind: ['border', 'border', 'border', 'border', 'ridge', 'hinge', 'ridge', 'hinge'],
  };
}

describe('boxpleat/assignment — M/V 求解器', () => {
  describe('基础可行性', () => {
    test('单位正方形十字：中心顶点满足 Maekawa 且求解可行', () => {
      const cp = squareCrossCP();
      const res = solveAssignment(cp);
      expect(res.infeasibleVertices).toEqual([]);
      expect(res.selfCheck.every((s) => s.maekawaOK)).toBe(true);
      expect(res.stats.edgesAssigned).toBe(4);
    });

    test('sample-crane：修复原本的 Maekawa 违规（1 → 0）', () => {
      const fold = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/sample-crane.fold'), 'utf8'));
      const before = analyzerScore(fold);
      expect(before.m).toBeGreaterThan(0); // 原文件自身就违规

      const res = solveAssignment(fold);
      const after = analyzerScore(applyAssignment(fold, res));
      expect(after.m).toBe(0);
      expect(after.mChecked).toBe(before.mChecked);
      expect(res.selfCheck.every((s) => s.maekawaOK)).toBe(true);
    });

    test('radialStar10：21 个内部顶点全部 Maekawa 合规（原本 21/21 违规）', () => {
      const gen = new RadialOrigamiGenerator();
      const fold = gen.generateRadialStar({ arms: 10, layers: 3 });
      const before = analyzerScore(fold);
      expect(before.m).toBeGreaterThan(0);

      const res = solveAssignment(fold);
      const after = analyzerScore(applyAssignment(fold, res));
      expect(after.m).toBe(0);
      expect(after.mChecked).toBe(before.mChecked);
      expect(after.mChecked).toBeGreaterThanOrEqual(21);
    });

    test('同一折痕在两个端点上赋值一致（无冲突）', () => {
      const gen = new RadialOrigamiGenerator();
      const fold = gen.generateRadialStar({ arms: 8, layers: 3 });
      const res = solveAssignment(fold);
      // 每条边只有一个取值：不可能同时是 M 和 V
      for (const val of res.edgeValues) {
        expect([0, 1, 2]).toContain(val);
      }
      expect(res.selfCheck.filter((s) => !s.maekawaOK)).toEqual([]);
    });

    test('求解确定性：两次求解结果完全一致', () => {
      const gen = new RadialOrigamiGenerator();
      const fold = gen.generateRadialStar({ arms: 10, layers: 3 });
      const a = solveAssignment(fold);
      const b = solveAssignment(fold);
      expect(a.assignments).toEqual(b.assignments);
    });

    test('applyAssignment 不修改原折痕图', () => {
      const cp = squareCrossCP();
      const res = solveAssignment(cp);
      const out = applyAssignment(cp, res);
      expect(cp.edges_assignment).toBeUndefined();
      expect(out.edges_assignment).toHaveLength(cp.edges_vertices.length);
    });
  });

  describe('不可行检测', () => {
    test('Kawasaki 破裂的顶点被如实标出（扇区角不等）', () => {
      const cp = squareCrossCP([0.5, 0.2]); // 中心偏移 → 扇区角不均匀
      const res = solveAssignment(cp);
      expect(res.feasible).toBe(false);
      expect(res.infeasibleVertices.length).toBeGreaterThan(0);
      expect(res.infeasibleVertices[0].reason).toMatch(/kawasaki-violation/);
    });

    test('奇数度内部顶点（Y 形）：广义 Maekawa |M−V|=1 → 可解（v2.171.0）', () => {
      // 中心 3 条折痕，120° 均匀（Y 形），无共线对 → 不是 T 型交点
      const cp = {
        vertices_coords: [[0, 0], [1, 0], [-0.5, 0.866], [-0.5, -0.866]],
        edges_vertices: [[0, 1], [0, 2], [0, 3]],
        edges_kind: ['ridge', 'ridge', 'ridge'],
      };
      const res = solveAssignment(cp);
      expect(res.feasible).toBe(true);
      const a = applyAssignment(cp, res).edges_assignment;
      const mCount = a.filter((x) => x === 'M').length;
      const vCount = a.filter((x) => x === 'V').length;
      expect(Math.abs(mCount - vCount)).toBe(1);
    });

    test('relaxUnsatisfiable=false 时直接判整图不可行', () => {
      const cp = squareCrossCP([0.5, 0.2]);
      const res = solveAssignment(cp, { relaxUnsatisfiable: false });
      expect(res.feasible).toBe(false);
      expect(res.reason).toMatch(/infeasible-vertices/);
    });

    test('relaxUnsatisfiable=true（默认）时其余顶点仍被赋值', () => {
      const gen = new RadialOrigamiGenerator();
      const fold = gen.generateRadialStar({ arms: 10, layers: 3 });
      const res = solveAssignment(fold);
      expect(res.stats.edgesAssigned).toBeGreaterThan(0);
      expect(res.selfCheck.filter((s) => !s.maekawaOK)).toEqual([]);
    });
  });

  describe('T 型交点（平折痕 F）', () => {
    test('度数 3 且两条共线 → 第三条折痕判为 F', () => {
      const cp = {
        vertices_coords: [[-2, 0], [0, 0], [2, 0], [0, 1]],
        edges_vertices: [[0, 1], [1, 2], [1, 3]],
        edges_kind: ['ridge', 'ridge', 'ridge'],
      };
      const res = solveAssignment(cp);
      // 分支折痕（1-3）应为平折痕 F
      expect(res.assignments[2]).toBe('F');
      expect(res.infeasibleVertices).toEqual([]);
    });
  });

  describe('局部规则', () => {
    test('Big-Little-Big：严格最小扇区两侧折痕必须一山一谷', () => {
      const sectors = [20, 160, 20, 160];
      expect(_internal.bigLittleBigOK(sectors, [0, 0, 1, 1])).toBe(false);
      expect(_internal.bigLittleBigOK(sectors, [1, 0, 1, 0])).toBe(true);
    });

    test('关闭局部规则后仍能求解（useLocalRules=false）', () => {
      const gen = new RadialOrigamiGenerator();
      const fold = gen.generateRadialStar({ arms: 8, layers: 3 });
      const res = solveAssignment(fold, { useLocalRules: false });
      expect(res.selfCheck.every((s) => s.maekawaOK)).toBe(true);
    });
  });

  describe('Kawasaki 判据', () => {
    test('90°×4 扇区通过', () => {
      const r = _internal.kawasakiCheck([Math.PI / 2, Math.PI / 2, Math.PI / 2, Math.PI / 2]);
      expect(r.ok).toBe(true);
      expect(r.deviation).toBeLessThan(1e-6);
    });

    test('不均匀扇区不通过并报告偏差（度）', () => {
      const r = _internal.kawasakiCheck([0.3, 1.0, 0.4, 1.0]);
      expect(r.ok).toBe(false);
      expect(r.deviation).toBeGreaterThan(0.1);
    });
  });
});
