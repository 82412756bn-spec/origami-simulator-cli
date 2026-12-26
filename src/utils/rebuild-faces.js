/**
 * rebuild-faces — 给「faces 不完整」的折痕图：剪悬挂点 → T-split → extractPlanarFaces 重建面
 *
 * 动机（2026-12-26 全量 sweep）：`layer-order` 的 vf-undefined 92/204 例——
 *   ① faces_vertices 只覆盖部分顶点（往往是 deg-1 悬挂端点）
 *   ② 面图不连通
 * 本模块做 ① 的恢复：剪掉 deg<=1 的悬挂顶点与其边 → split T 接点 → extractPlanarFaces。
 * 注意：重建后的面可能仍不连通 / 新错误（sweep 样本 20 里 2 个直接 ok）。
 */

'use strict';

const { splitEdgesAtVertices, extractPlanarFaces } = require('./crease-pattern-2d');

function _pruneDangling(f) {
  const EV = f.edges_vertices || [];
  const nV = (f.vertices_coords || []).length;
  const deg = new Array(nV).fill(0);
  EV.forEach(([a, b]) => { deg[a]++; deg[b]++; });
  const keep = EV.filter(([a, b]) => deg[a] > 1 && deg[b] > 1);
  if (keep.length === EV.length) return f;                 // 没有悬挂点
  const used = new Set();
  keep.forEach(([a, b]) => { used.add(a); used.add(b); });
  const order = [...used].sort((a, b) => a - b);
  const ni = new Map(order.map((v, i) => [v, i]));
  const keepIdx = (i) => { const [a, b] = EV[i]; return deg[a] > 1 && deg[b] > 1; };
  return {
    ...f,
    vertices_coords: order.map((i) => f.vertices_coords[i]),
    edges_vertices: keep.map(([a, b]) => [ni.get(a), ni.get(b)]),
    edges_assignment: (f.edges_assignment || []).filter((_, i) => keepIdx(i)),
    edges_foldAngle: f.edges_foldAngle ? f.edges_foldAngle.filter((_, i) => keepIdx(i)) : undefined,
    faces_vertices: (f.faces_vertices || [])
      .map((F) => F.map((v) => ni.get(v)))
      .filter((F) => F.every((v) => v !== undefined)),
  };
}

/** 剪悬挂点 → T-split → extractPlanarFaces */
function rebuildFaces(foldData) {
  let f = _pruneDangling(foldData);
  const sp = splitEdgesAtVertices(f);
  if (sp.report.splits > 0) {
    f = { ...f, edges_vertices: sp.foldData.edges_vertices, edges_assignment: sp.foldData.edges_assignment,
      edges_foldAngle: sp.foldData.edges_foldAngle };
  }
  f = { ...f, faces_vertices: extractPlanarFaces(f) };
  return f;
}

module.exports = { rebuildFaces };
