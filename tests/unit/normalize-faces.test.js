/**
 * Unit tests for `src/utils/normalize-faces.js`（FOLD 读入时的 faces 一致性修复）
 *
 * 背景：官方 SVG 经主项目转换器转出的 FOLD 里 faces 常有相邻重复顶点 / 面边不在
 * edges_vertices（benchmarks/official-25-baseline.json 的 25/25 都踩到）。
 */
'use strict';

const { normalizeFaces, faceEdgeStats } = require('../../src/utils/normalize-faces');

const GOOD = {
  vertices_coords: [[0, 0], [1, 0], [1, 1], [0, 1]],
  edges_vertices: [[0, 1], [1, 2], [2, 3], [3, 0]],
  edges_assignment: ['B', 'B', 'B', 'B'],
  faces_vertices: [[0, 1, 2, 3]],
};

describe('faceEdgeStats', () => {
  test('一致的 fold → missing 0 · degenerate 0', () => {
    expect(faceEdgeStats(GOOD)).toEqual({ missing: 0, degenerate: 0 });
  });

  test('面边不在 edges_vertices → 计入 missing', () => {
    const bad = { ...GOOD, edges_vertices: [[0, 1], [1, 2], [2, 3]] };
    expect(faceEdgeStats(bad).missing).toBe(1); // 3-0 缺失
  });

  test('<3 顶点的面 → 计入 degenerate', () => {
    const bad = { ...GOOD, faces_vertices: [[0, 1]] };
    expect(faceEdgeStats(bad).degenerate).toBe(1);
  });
});

describe('normalizeFaces', () => {
  test('面一致的 fold → changed:false，原样返回', () => {
    const r = normalizeFaces(GOOD);
    expect(r.changed).toBe(false);
    expect(r.foldData).toBe(GOOD);
  });

  test('面含相邻重复顶点（[0,0,1,2,3]）→ 修复成 [0,1,2,3]', () => {
    const bad = { ...GOOD, faces_vertices: [[0, 0, 1, 2, 3]] };
    const r = normalizeFaces(bad);
    expect(r.changed).toBe(true);
    expect(faceEdgeStats(r.foldData)).toEqual({ missing: 0, degenerate: 0 });
    expect(r.foldData.faces_vertices).toEqual([[0, 1, 2, 3]]);
  });

  test('面边缺失 → 修复后 missing 0（兜底：逐面清洗 / 重建面）', () => {
    const bad = {
      ...GOOD,
      edges_vertices: [[0, 1], [1, 2], [2, 3]],
      edges_assignment: ['B', 'B', 'B'],
    };
    const r = normalizeFaces(bad);
    expect(r.changed).toBe(true);
    expect(faceEdgeStats(r.foldData)).toEqual({ missing: 0, degenerate: 0 });
  });

  test('退化面（<3 顶点）也触发修复', () => {
    const bad = { ...GOOD, faces_vertices: [[0, 1], [0, 1, 2, 3]] };
    const r = normalizeFaces(bad);
    expect(r.changed).toBe(true);
    expect(faceEdgeStats(r.foldData).degenerate).toBe(0);
  });
});
