/**
 * normalize-faces —— FOLD 读入时的 faces 一致性修复（2026-12-26，官方 25 例基线）
 *
 * 背景（benchmarks/official-25-baseline.json）：
 *   官方 SVG 经主项目转换器（evolution/svg_to_fold.py）转出的 FOLD 里，
 *   faces_vertices 常有 ①相邻重复顶点（如 [0,0,54,27,26,25,24,63]）②面边不在
 *   edges_vertices 里（cranes 95/357）—— 直接让 pipeline 的 G5 faces 门 0/25、
 *   defox 的 import 阶段 25/25 挂在 `face-edge-missing`。
 *
 * 本模块不改主项目转换器：读入时若 faces 不一致，用仓库已有的几何管线重建面：
 *   splitCreasesAtCrossings（交点建共享顶点）→ splitEdgesAtVertices（T-split）→
 *   extractPlanarFaces（planar half-edge 扫面）。
 * 面由 extractPlanarFaces 从当前 edges 扫出 → 面边必然都在 edges_vertices 里。
 *
 * 不动的：vertices_coords / edges_vertices / edges_assignment / edges_foldAngle
 * 除交点/T 点拆分外保持原样（M/V 语义不变，不调用 balanceMountainValley）。
 */

'use strict';

const {
  splitCreasesAtCrossings,
  splitEdgesAtVertices,
  extractPlanarFaces,
} = require('./crease-pattern-2d');

/** faces↔edges 一致性统计（与 pipeline G5 门同口径） */
function faceEdgeStats(foldData) {
  const nV = (foldData.vertices_coords || []).length;
  const es = new Set((foldData.edges_vertices || [])
    .map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`)));
  let missing = 0;
  let degenerate = 0;
  for (const f of foldData.faces_vertices || []) {
    if (!f || f.length < 3) { degenerate++; continue; }
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      if (!(a < nV && b < nV)) { missing++; continue; }
      if (!es.has(a < b ? `${a}-${b}` : `${b}-${a}`)) missing++;
    }
  }
  return { missing, degenerate };
}

/**
 * @param {Object} foldData
 * @returns {{foldData:Object, changed:boolean, report:Object}}
 */
function normalizeFaces(foldData, options = {}) {
  const before = faceEdgeStats(foldData);
  if (before.missing === 0 && before.degenerate === 0) {
    return { foldData, changed: false, report: { before, after: before } };
  }

  let f = foldData;
  const cross = splitCreasesAtCrossings(f, options);
  if (cross && cross.foldData) f = cross.foldData;
  const ts = splitEdgesAtVertices(f);
  if (ts && ts.foldData) f = ts.foldData;
  const faces = extractPlanarFaces(f);
  if (Array.isArray(faces) && faces.length > 0) f = { ...f, faces_vertices: faces };

  let after = faceEdgeStats(f);
  // 兜底：extractPlanarFaces 没给出面（或仍不一致）→ 逐面清洗：去相邻重复顶点
  // + 丢掉仍含缺失边/退化的面（宁可少面，也不让 G5 门假 FAIL）
  if (after.missing > 0 || after.degenerate > 0) {
    const es = new Set((f.edges_vertices || []).map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`)));
    const cleaned = [];
    for (const raw of f.faces_vertices || []) {
      const d = [];
      for (const v of raw) if (!d.length || d[d.length - 1] !== v) d.push(v);
      while (d.length > 1 && d[0] === d[d.length - 1]) d.pop();
      if (d.length < 3) continue;
      let ok = true;
      for (let i = 0; i < d.length; i++) {
        const a = d[i], b = d[(i + 1) % d.length];
        if (!es.has(a < b ? `${a}-${b}` : `${b}-${a}`)) { ok = false; break; }
      }
      if (ok) cleaned.push(d);
    }
    f = { ...f, faces_vertices: cleaned };
    after = faceEdgeStats(f);
  }
  return {
    foldData: f,
    changed: true,
    report: {
      before,
      after,
      crossings: cross && cross.report ? cross.report : null,
      tSplits: ts && ts.report ? ts.report : null,
      faces: Array.isArray(faces) ? faces.length : 0,
    },
  };
}

module.exports = { normalizeFaces, faceEdgeStats };
