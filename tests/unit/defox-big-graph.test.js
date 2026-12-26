/**
 * Unit tests for DEFOX 大图（生成的 miura 5×5，36V/60E/25F）— 补「大图未进单测」
 *
 * 历史：原用 flat-crane 样例（64V/133E）测 FO 1069；2026-12-26 该样例已移出仓库
 * （见 ~/文档/origami-sample-quarantine/），改为用内置生成器生成的大图。
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const { generatePattern } = require('../../src/commands/generate');
const { computeFaceOrders, dropFacetEdges } = require('../../src/solver/defox');

describe('defox · 大图 miura 5×5（36V / 60E）', () => {
  let dir;
  beforeAll(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'defox-big-')); });
  afterAll(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} });

  test('miura 5×5：dropFacetEdges → computeFaceOrders → FO 300', () => {
    const r = generatePattern('miura', { rows: 5, cols: 5, outputDir: dir, format: 'both' });
    const foldData = r.foldData;
    expect(foldData.vertices_coords).toHaveLength(36);
    expect(foldData.edges_vertices).toHaveLength(60);

    const f2 = dropFacetEdges(foldData);
    const fo = computeFaceOrders(f2);
    expect(fo.ok).toBe(true);
    expect(fo.faceOrders.length).toBe(300);
  });

  test('faces_vertices: []（空数组）不崩（v2.142.0 修）', () => {
    const f = {
      file_spec: 1.1,
      vertices_coords: [[0, 0], [1, 0], [0, 1]],
      edges_vertices: [[0, 1], [1, 2], [2, 0]],
      edges_assignment: ['B', 'B', 'B'],
      faces_vertices: [],
    };
    let r;
    expect(() => { r = computeFaceOrders(f); }).not.toThrow();
    expect(typeof r.ok).toBe('boolean');
  });
});
