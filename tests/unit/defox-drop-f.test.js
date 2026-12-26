/**
 * Unit tests for `dropFacetEdges` (src/solver/defox/index.js) — `layer-order --drop-f`
 *
 * 判据：F（facet）边被删掉并重建面；没有 F 边的输入原样返回。
 */

'use strict';

const { dropFacetEdges } = require('../../src/solver/defox');

const SQUARE_DIAG_F = {
  vertices_coords: [[0, 0], [1, 0], [1, 1], [0, 1]],
  edges_vertices: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]],
  edges_assignment: ['B', 'B', 'B', 'B', 'F'],
};

describe('defox · dropFacetEdges', () => {
  test('删 F 边并重建面：5 条边 → 4 条，面 2 → 1', () => {
    const out = dropFacetEdges(SQUARE_DIAG_F);
    expect(out.edges_vertices.length).toBe(4);
    expect(out.edges_assignment.every((a) => a !== 'F')).toBe(true);
    expect(out.faces_vertices.length).toBe(1);
  });

  test('无 F 边 → 原样返回（同一对象）', () => {
    const f = { ...SQUARE_DIAG_F, edges_assignment: ['B', 'B', 'B', 'B', 'M'] };
    expect(dropFacetEdges(f)).toBe(f);
  });
});
