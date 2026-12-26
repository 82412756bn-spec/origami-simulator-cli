/**
 * Unit tests for DEFOX 大图（flat-crane 64V/133E）— 补「大图未进单测」
 *
 * 判据：flat-crane（含 4 条 F 线）→ cpToFold → dropFacetEdges → computeFaceOrders → FO 1069；
 *      faces_vertices: []（空数组）不再崩（v2.142.0 修）。
 */

'use strict';

const fs = require('fs');
const path = require('path');

const { cpToFold } = require('../../src/utils/crease-import');
const { computeFaceOrders, dropFacetEdges } = require('../../src/solver/defox');

describe('defox · 大图 flat-crane（64V / 133E）', () => {
  const cp = fs.readFileSync(path.join(__dirname, '../fixtures/flat-crane.cp'), 'utf8');

  test('flat-crane（含 4 条 F 线）：dropFacetEdges → computeFaceOrders → FO 1069', () => {
    const r = cpToFold(cp);
    expect(r.ok).toBe(true);
    expect(r.stats).toMatchObject({ vertices: 64, edges: 133, faces: 70 });

    const f2 = dropFacetEdges(r.foldData);
    const fo = computeFaceOrders(f2);
    expect(fo.ok).toBe(true);
    expect(fo.faceOrders.length).toBe(1069);
  });

  test('faces_vertices: []（空数组）不崩（v2.142.0 修）', () => {
    const f = JSON.parse(fs.readFileSync(path.join(__dirname, '../fixtures/flat-crane.fold'), 'utf8'));
    expect(Array.isArray(f.faces_vertices)).toBe(true);
    expect(f.faces_vertices.length).toBe(0);

    const r = computeFaceOrders(f); // 修复前：TypeError at defox/io.js (FV[0] undefined)
    expect(r.ok).toBe(false);
    expect(r.stage).toBe('presolve');
  });
});
