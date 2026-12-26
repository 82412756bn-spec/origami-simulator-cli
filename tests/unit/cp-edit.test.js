/**
 * Unit tests for src/utils/cp-editor.js — 最小 CP 编辑器（GOALS G-INPUT）
 *
 * 判据：正方形 → 加线（吸附/新顶点）→ 角平分线 → finalize 出面；
 *      零长/重复边、已有对角线被拒。
 */

'use strict';

const {
  newSquareCP, addLine, angleBisector, finalizeCP,
} = require('../../src/utils/cp-editor');

describe('cp-editor · 基础', () => {
  test('newSquareCP：4 顶点 / 4 边 / 4 条 B', () => {
    const cp = newSquareCP(1);
    expect(cp.vertices_coords.length).toBe(4);
    expect(cp.edges_vertices.length).toBe(4);
    expect(cp.edges_assignment).toEqual(['B', 'B', 'B', 'B']);
  });

  test('addLine：正方形 + 对角线 → finalize → 2 个面', () => {
    const cp = newSquareCP(1);
    const r = addLine(cp, 0, 0, 1, 1, 'V');
    expect(r.ok).toBe(true);
    expect(r.cp.edges_vertices.length).toBe(5);
    const f = finalizeCP(r.cp);
    expect(f.faces_vertices.length).toBe(2);
  });

  test('addLine：端点吸附已有顶点（不新建顶点）；零长/重复边被拒', () => {
    const cp = newSquareCP(2);
    const r = addLine(cp, 0, 0, 2, 2, 'M');
    expect(r.ok).toBe(true);
    expect(r.cp.vertices_coords.length).toBe(4);   // (0,0) / (2,2) 都是已有顶点
    expect(r.cp.edges_vertices.length).toBe(5);

    expect(addLine(cp, 0, 0, 0, 0, 'M').ok).toBe(false);      // 零长
    expect(addLine(cp, 0, 0, 2, 0, 'M').ok).toBe(false);      // 已有边 (0-1) 是边界
  });
});

describe('cp-editor · angleBisector', () => {
  test('正方形角 0 的 两条边 → 命中对角 (1,1) → 5E / 2F', () => {
    const cp = newSquareCP(1);
    const b = angleBisector(cp, 0, 0, 3, 'V');
    expect(b.ok).toBe(true);
    expect(b.hit.point).toEqual([1, 1]);
    expect(b.cp.edges_vertices.length).toBe(5);
    const f = finalizeCP(b.cp);
    expect(f.faces_vertices.length).toBe(2);
  });

  test('该角平分线（对角线）已存在 → ok:false', () => {
    const cp = newSquareCP(1);
    const withDiag = addLine(cp, 0, 0, 1, 1, 'V').cp;
    const b = angleBisector(withDiag, 0, 0, 3, 'V');
    expect(b.ok).toBe(false);
    expect(b.reason).toMatch(/already exists/);
  });

  test('参数不合法（边不关联该顶点）→ ok:false', () => {
    const cp = newSquareCP(1);
    const b = angleBisector(cp, 0, 1, 2, 'V');   // 边 1/2 不接顶点 0
    expect(b.ok).toBe(false);
    expect(b.reason).toMatch(/not incident/);
  });
});
