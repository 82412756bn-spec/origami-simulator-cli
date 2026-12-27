/**
 * Unit tests for `splitCreasesAtCrossings({ nearVertexTolerance })`
 * （v2.165.0：交点落在已有顶点近邻内 → 吸附到该顶点，不新建）
 */
'use strict';

const { splitCreasesAtCrossings } = require('../../src/utils/crease-pattern-2d');

// 两条对角线交叉在 (50,50)，还有一个顶点在 (50.0001, 50)（距交点 1e-4）
const FOLD = {
  vertices_coords: [[0, 0], [100, 100], [0, 100], [100, 0], [50.0001, 50], [150, 50]],
  edges_vertices: [[0, 1], [2, 3], [4, 5]],
  edges_assignment: ['M', 'V', 'M'],
};

describe('splitCreasesAtCrossings · nearVertexTolerance', () => {
  test('默认（0）→ 交点新建顶点（verticesAdded 1）', () => {
    const r = splitCreasesAtCrossings(FOLD);
    expect(r.report.detected).toBe(1);
    expect(r.report.verticesAdded).toBe(1);
    expect(r.foldData.vertices_coords.length).toBe(7);
  });

  test('nearVertexTolerance=1e-3 → 交点吸附到已有顶点（verticesAdded 0）', () => {
    const r = splitCreasesAtCrossings(FOLD, { nearVertexTolerance: 1e-3 });
    expect(r.report.detected).toBe(1);
    expect(r.report.verticesAdded).toBe(0);
    expect(r.foldData.vertices_coords.length).toBe(6);
  });

  test('近邻阈值太小（1e-9）→ 仍然新建顶点', () => {
    const r = splitCreasesAtCrossings(FOLD, { nearVertexTolerance: 1e-9 });
    expect(r.report.verticesAdded).toBe(1);
  });
});
