/**
 * Unit tests for `src/utils/fold-merge.js`（FOLD 3-way merge）
 * 注意：BASE 的 vertices_coords 是 2D（没有 z）—— 之前 dist() 的 a[2]-b[2] 会 NaN → merge 静默 no-op。
 */
'use strict';

const { FoldMerge, renderText, renderJSON } = require('../../src/utils/fold-merge');

const BASE = {
  file_spec: 1.1,
  vertices_coords: [[0, 0], [1, 0], [1, 1], [0, 1]],
  edges_vertices: [[0, 1], [1, 2], [2, 3], [3, 0]],
  edges_assignment: ['B', 'B', 'B', 'B'],
  faces_vertices: [[0, 1, 2, 3]],
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const merge = (ours, theirs) => new FoldMerge(BASE, ours, theirs).merge();

describe('FoldMerge · 2D FOLD 3-way merge', () => {
  test('三者相同 → 0 conflict，merged == base', () => {
    const r = merge(clone(BASE), clone(BASE));
    expect(r.conflicts).toHaveLength(0);
    expect(r.merged.vertices_coords[0]).toEqual([0, 0]);
    expect(r.stats.verticesConflict).toBe(0);
  });

  test('只有 ours 动（5e-4，在 1e-3 匹配容差内）→ 取 ours', () => {
    const ours = clone(BASE); ours.vertices_coords[0] = [0.0005, 0];
    expect(merge(ours, clone(BASE)).merged.vertices_coords[0]).toEqual([0.0005, 0]);
  });

  test('只有 theirs 动 → 取 theirs', () => {
    const theirs = clone(BASE); theirs.vertices_coords[0] = [0.0005, 0];
    expect(merge(clone(BASE), theirs).merged.vertices_coords[0]).toEqual([0.0005, 0]);
  });

  test('两边同向动 → 取平均', () => {
    const a = clone(BASE); a.vertices_coords[0] = [0.0006, 0];
    const b = clone(BASE); b.vertices_coords[0] = [0.0006, 0];
    expect(merge(a, b).merged.vertices_coords[0]).toEqual([0.0006, 0]);
  });

  test('两边反向动 → conflict（stats.verticesConflict = 1）', () => {
    const a = clone(BASE); a.vertices_coords[0] = [0.0006, 0];
    const b = clone(BASE); b.vertices_coords[0] = [-0.0006, 0];
    const r = merge(a, b);
    expect(r.conflicts.length).toBeGreaterThanOrEqual(1);
    expect(r.stats.verticesConflict).toBe(1);
  });

  test('renderText / renderJSON 产出字符串', () => {
    const r = merge(clone(BASE), clone(BASE));
    expect(typeof renderText(r)).toBe('string');
    expect(() => JSON.parse(renderJSON(r))).not.toThrow();
  });
});
