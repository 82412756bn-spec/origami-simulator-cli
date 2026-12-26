/**
 * Unit tests for `src/utils/rebuild-faces.js` + `layer-order --rebuild-faces`
 */
'use strict';

const { rebuildFaces } = require('../../src/utils/rebuild-faces');

describe('rebuildFaces · 剪悬挂点 + 重建面', () => {
  test('正方形+对角线+一条悬挂边 → 悬挂点被剪，面重建为 2 个（覆盖全部 4 顶点）', () => {
    const f = {
      vertices_coords: [[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.5]],
      edges_vertices: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [0, 4]],
      edges_assignment: ['B', 'B', 'B', 'B', 'V', 'V'],
      faces_vertices: [],
    };
    const g = rebuildFaces(f);
    expect(g.vertices_coords.length).toBe(4);   // 悬挂顶点 4 被剪
    expect(g.faces_vertices.length).toBe(2);
    const used = new Set();
    g.faces_vertices.forEach((F) => F.forEach((v) => used.add(v)));
    expect(used.size).toBe(4);
  });

  test('没有悬挂点 → 原样保留顶点数，并补面', () => {
    const f = {
      vertices_coords: [[0, 0], [1, 0], [1, 1], [0, 1]],
      edges_vertices: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]],
      edges_assignment: ['B', 'B', 'B', 'B', 'V'],
      faces_vertices: [],
    };
    const g = rebuildFaces(f);
    expect(g.vertices_coords.length).toBe(4);
    expect(g.faces_vertices.length).toBe(2);
  });
});
