/**
 * Unit tests for src/solver/global-flatfold.js — 全局可平折搜索（G-SOLVER-GLOBAL 第一步）
 *
 * 判据：generate crane 的本地一致赋值里，存在能过 DEFOX faceOrders CSP 的（search 找得到）；
 *      solve-mv 首解失败的场合，search 能把它救回来。
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const { findFlatFoldableAssignment } = require('../../src/solver/global-flatfold');
const { computeFaceOrders } = require('../../src/solver/defox');
const { solveAssignment, applyAssignment } = require('../../src/boxpleat/assignment');
const { generatePattern } = require('../../src/commands/generate');

describe('global-flatfold · findFlatFoldableAssignment', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gf-'));
  const res = generatePattern('crane', { outputDir: dir, format: 'fold' });

  afterAll(() => { fs.rmSync(dir, { recursive: true, force: true }); });

  test('crane：本地合法赋值里能找到能过 DEFOX CSP 的（tried 小）', () => {
    const s = findFlatFoldableAssignment(res.foldData);
    expect(s.ok).toBe(true);
    expect(s.tried).toBeLessThanOrEqual(200);
    expect(s.faceOrders.length).toBeGreaterThan(0);
    expect(s.foldData.faceOrders).toEqual(s.faceOrders);
  });

  test('solve-mv 首解过不了 → search 能救回', () => {
    const solved = applyAssignment(res.foldData, solveAssignment(res.foldData, { relaxUnsatisfiable: true }));
    const fo0 = computeFaceOrders(solved);
    expect(fo0.ok).toBe(false);

    const s = findFlatFoldableAssignment(solved);
    expect(s.ok).toBe(true);
    expect(s.faceOrders.length).toBeGreaterThan(0);
  });
});
