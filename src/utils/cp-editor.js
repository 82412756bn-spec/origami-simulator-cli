/**
 * cp-editor — 最小 CP 编辑器（GOALS G-INPUT：画折线 → 自动 CP → 导出 .fold）
 * =====================================================================
 *
 * 库（纯函数，CLI 在 src/commands/cp-edit.js）：
 *   newSquareCP(size)         → 正方形边界 CP（4 顶点 / 4 B 边）
 *   addLine(cp, ...)          → 加一条折痕（端点吸附到已有顶点 / 自动建新顶点）
 *   angleBisector(cp, v, e1, e2) → 在顶点 v 做两条边的**角平分线**（射线与别的边求交，交点处切边）
 *   finalizeCP(cp)            → T-split + extractPlanarFaces + vertices_edges（得到完整 FOLD 面）
 *
 * 坐标一律平面 [x, y]；赋值 'B' | 'M' | 'V'。
 */

'use strict';

const {
  splitEdgesAtVertices,
  extractPlanarFaces,
  computeVerticesEdges,
} = require('./crease-pattern-2d');

const EPS = 1e-9;

function cloneCP(cp) {
  return {
    ...cp,
    vertices_coords: (cp.vertices_coords || []).map((p) => [p[0], p[1]]),
    edges_vertices: (cp.edges_vertices || []).map((e) => [e[0], e[1]]),
    edges_assignment: (cp.edges_assignment || []).slice(),
  };
}

/**
 * 新建「正方形边界」CP。
 * @param {number} [size=1] 边长
 * @returns {{vertices_coords:number[][], edges_vertices:number[][], edges_assignment:string[]}}
 */
function newSquareCP(size = 1) {
  const s = Number(size) || 1;
  return {
    vertices_coords: [[0, 0], [s, 0], [s, s], [0, s]],
    edges_vertices: [[0, 1], [1, 2], [2, 3], [3, 0]],
    edges_assignment: ['B', 'B', 'B', 'B'],
  };
}

/** 找已有顶点（容差 tol）；没有返回 -1 */
function findVertex(cp, x, y, tol = 1e-9) {
  const V = cp.vertices_coords || [];
  for (let i = 0; i < V.length; i++) {
    if (Math.abs(V[i][0] - x) <= tol && Math.abs(V[i][1] - y) <= tol) return i;
  }
  return -1;
}

/** 取或建顶点：已有就返回 index，没有就 push 一个新顶点 */
function vertexAt(cp, x, y, tol = 1e-9) {
  const idx = findVertex(cp, x, y, tol);
  if (idx >= 0) return { idx, added: false };
  cp.vertices_coords.push([x, y]);
  return { idx: cp.vertices_coords.length - 1, added: true };
}

/**
 * 加一条折痕。
 * @param {{vertices_coords:any[], edges_vertices:any[], edges_assignment?:any[]}} cp
 * @param {number} x1 @param {number} y1 @param {number} x2 @param {number} y2
 * @param {string} [assign='M']  'B' | 'M' | 'V'
 * @param {{tol?:number}} [options]
 * @returns {{ok:boolean, cp?:object, added?:boolean, reason?:string}}
 */
function addLine(cp, x1, y1, x2, y2, assign = 'M', options = {}) {
  const tol = options.tol === undefined ? 1e-9 : options.tol;
  const out = cloneCP(cp);
  const a = vertexAt(out, x1, y1, tol);
  const b = vertexAt(out, x2, y2, tol);
  if (a.idx === b.idx) return { ok: false, reason: 'zero-length line (endpoints coincide)' };

  // 已经存在同一条边（无向）？
  const key = a.idx < b.idx ? `${a.idx}-${b.idx}` : `${b.idx}-${a.idx}`;
  for (const [p, q] of out.edges_vertices) {
    const k = p < q ? `${p}-${q}` : `${q}-${p}`;
    if (k === key) return { ok: false, reason: 'edge already exists' };
  }

  out.edges_vertices.push([a.idx, b.idx]);
  out.edges_assignment.push(assign);
  return { ok: true, cp: out, added: true };
}

/** 射线 o + t*d 与线段 a-b 的交（t>eps, 0<=u<=1）；无交返回 null */
function raySegIntersect(o, d, a, b) {
  const ax = b[0] - a[0], ay = b[1] - a[1];
  const denom = d[0] * ay - d[1] * ax;
  if (Math.abs(denom) < 1e-12) return null;
  const ox = a[0] - o[0], oy = a[1] - o[1];
  const t = (ox * ay - oy * ax) / denom;
  const u = (ox * d[1] - oy * d[0]) / denom;
  if (t <= EPS || u < -1e-9 || u > 1 + 1e-9) return null;
  return { t, u, point: [o[0] + t * d[0], o[1] + t * d[1]] };
}

/**
 * 在顶点 v 处，用两条关联边 e1 / e2 的方向做**角平分线**，射线打到的最近一条边上加点并切边。
 *
 * @param {{vertices_coords:any[], edges_vertices:any[], edges_assignment?:any[]}} cp
 * @param {number} v  顶点下标
 * @param {number} e1 顶点 v 上的一条边
 * @param {number} e2 顶点 v 上的另一条边
 * @param {string} [assign='V']
 * @returns {{ok:boolean, cp?:object, hit?:object, reason?:string}}
 */
function angleBisector(cp, v, e1, e2, assign = 'V') {
  const V = cp.vertices_coords || [];
  const EV = cp.edges_vertices || [];
  if (!V[v]) return { ok: false, reason: `no vertex ${v}` };
  for (const e of [e1, e2]) {
    if (!EV[e]) return { ok: false, reason: `no edge ${e}` };
    if (EV[e][0] !== v && EV[e][1] !== v) return { ok: false, reason: `edge ${e} not incident to vertex ${v}` };
  }
  if (e1 === e2) return { ok: false, reason: 'e1 and e2 are the same edge' };

  const other = (e) => (EV[e][0] === v ? EV[e][1] : EV[e][0]);
  const o = V[v];
  const a = V[other(e1)], b = V[other(e2)];
  const u1 = [a[0] - o[0], a[1] - o[1]];
  const u2 = [b[0] - o[0], b[1] - o[1]];
  const l1 = Math.hypot(u1[0], u1[1]) || 1;
  const l2 = Math.hypot(u2[0], u2[1]) || 1;
  let d = [u1[0] / l1 + u2[0] / l2, u1[1] / l1 + u2[1] / l2];
  const dl = Math.hypot(d[0], d[1]);
  if (dl < 1e-9) return { ok: false, reason: 'edges are opposite (180°) — no bisector' };
  d = [d[0] / dl, d[1] / dl];

  // 最近命中：跳过与 v 相邻的边
  let best = null;
  for (let i = 0; i < EV.length; i++) {
    const [p, q] = EV[i];
    if (p === v || q === v) continue;
    if (i === e1 || i === e2) continue;
    const hit = raySegIntersect(o, d, V[p], V[q]);
    if (hit && (!best || hit.t < best.t)) best = { ...hit, edge: i };
  }
  if (!best) return { ok: false, reason: 'bisector ray hit no edge' };

  const out = cloneCP(cp);
  // 命中点：如果恰好是一个端点，直接用那个顶点；否则新建并在该边上切一刀
  let hitIdx = findVertex(out, best.point[0], best.point[1], 1e-9);
  if (hitIdx < 0) {
    out.vertices_coords.push([best.point[0], best.point[1]]);
    hitIdx = out.vertices_coords.length - 1;
    const [p, q] = out.edges_vertices[best.edge];
    const asg = out.edges_assignment[best.edge];
    out.edges_vertices.splice(best.edge, 1, [p, hitIdx], [hitIdx, q]);
    out.edges_assignment.splice(best.edge, 1, asg, asg);
  }

  // 这条角平分线边已经存在？（比如已经有这条对角线）
  const key = v < hitIdx ? `${v}-${hitIdx}` : `${hitIdx}-${v}`;
  for (const [p, q] of out.edges_vertices) {
    const k = p < q ? `${p}-${q}` : `${q}-${p}`;
    if (k === key) return { ok: false, reason: 'bisector edge already exists' };
  }

  out.edges_vertices.push([v, hitIdx]);
  out.edges_assignment.push(assign);
  return {
    ok: true,
    cp: out,
    hit: { point: best.point.map((n) => Number(n.toFixed(6))), edge: best.edge, t: best.t },
  };
}

/** 收尾：T-split → 面 → 邻接表（导出的 .fold 是完整 FOLD） */
function finalizeCP(cp) {
  const sp = splitEdgesAtVertices(cp);
  let f = sp.foldData;
  const faces = extractPlanarFaces(f);
  f = { ...f, faces_vertices: faces };
  f.vertices_edges = computeVerticesEdges(f.vertices_coords, f.edges_vertices);
  f.edges_foldAngle = (f.edges_assignment || []).map((a) => (a === 'M' ? 180 : (a === 'V' ? -180 : 0)));
  return f;
}

module.exports = { newSquareCP, addLine, angleBisector, finalizeCP, findVertex, raySegIntersect };
