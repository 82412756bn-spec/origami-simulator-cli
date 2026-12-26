/**
 * Regression tests for the sample-sweep crash guards (v2.149.0)
 *   - computeFaceOrders: no faces → folded-state:no-faces（不是 TypeError）
 *   - computeFaceOrders: 面引用不存在的边 → import 错误（不是崩）
 *   - FoldAnalyzer: 边端点越界 → 过滤 + invalidEdgeIndices 记录，analyze 不崩
 */
'use strict';

const { computeFaceOrders } = require('../../src/solver/defox');
const { FoldAnalyzer } = require('../../src/utils/fold-analyzer');

describe('defox guards · malformed input 不再崩', () => {
  test('没有 faces → ok:false / folded-state / no-faces', () => {
    const r = computeFaceOrders({
      vertices_coords: [[0, 0], [1, 0]],
      edges_vertices: [[0, 1]],
      edges_assignment: ['B'],
    });
    expect(r.ok).toBe(false);
    expect(r.stage).toBe('folded-state');
    expect(r.error).toBe('no-faces');
  });

  test('face 引用不存在的边 → ok:false / import 错误（不抛）', () => {
    const r = computeFaceOrders({
      vertices_coords: [[0, 0], [1, 0], [1, 1]],
      edges_vertices: [[0, 1], [1, 2]],
      edges_assignment: ['B', 'B'],
      faces_vertices: [[0, 1, 2]],
    });
    expect(r.ok).toBe(false);
    expect(r.stage).toBe('import');
  });
});

describe('FoldAnalyzer guard · 越界边过滤', () => {
  test('edges 端点越界 → 过滤并记录 invalidEdgeIndices；analyze 不崩', () => {
    const a = new FoldAnalyzer({
      vertices_coords: [[0, 0], [1, 0], [1, 1]],
      edges_vertices: [[0, 1], [1, 2], [2, 9]],
      edges_assignment: ['B', 'B', 'M'],
    });
    expect(a.invalidEdgeIndices).toEqual([2]);
    expect(a.edges).toHaveLength(2);
    expect(() => a.analyze()).not.toThrow();
  });
});
