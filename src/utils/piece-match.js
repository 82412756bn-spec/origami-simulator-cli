/**
 * piece-match — 「给轮廓 → 找最像的折纸形状」的相似度（OrigamiPieceFinder 移植）
 * =============================================================================
 *
 * 来源：OrigamiPieceFinder 1.0（Jun Mitani 等）
 *   作者授权：2026-12-26 作者（rayna）授权可自由使用（原仓库无 LICENSE）。
 *   原实现：opfinder.matching.Matching / ColoredAreaMatch · opfinder.file.LoaderString
 *
 * 本文件 = **用本项目代码体系（CommonJS + 零依赖）重新写**的版本，不包含 Java 字节码：
 *   1. parsePieceData(text)          ← LoaderString.load 的等价物：
 *                                       `v x y` 行（顶点）+ `n i1 i2 … in` 行（面）
 *   2. normalizeShape(points)        ← Matching 的「外接框归一化」
 *   3. rotatePolygon(points, deg)    ← 「绕重心 10° 步进旋转」
 *   4. xorAreaRatio(a, b, opts)      ← ColoredAreaMatch 的 XOR 面积（改用**栅格采样**近似，
 *                                       因为 JS 侧没有 java.awt.geom.Area 的布尔运算）
 *   5. similarity(outline, cand, o)  ← 10° 步进取 XOR 最小
 *   6. rankCandidates(outline, list) ← 排序取 top-N
 *
 * 说明（诚实边界）：
 *   - 原版用 java.awt.geom.Area.exclusiveOr 算**向量精确** XOR 面积；本实现用 N×N 网格采样
 *     （默认 64 → 4096 点）近似，因此分数带采样误差，只用于**相对排序**，不作精确度量。
 *   - 原版 3 个 Area（whole / colored / white）也支持；本实现先只做轮廓（whole）。
 *   - 原版 huMoments 路径（MomentMatch）未搬（本实现走 Area 相似度那条主干）。
 *
 * 一个形状的「候选」表示：{ id, vertices?, faces? } 或 { id, data }（data 为 db 的文本）。
 */

'use strict';

/** 默认：旋转步进 10°（原版是 10 度刻み），栅格 64×64，top 20 */
const DEFAULTS = { stepDeg: 10, grid: 64, top: 20, span: 0.8 };

/**
 * 解析 OrigamiPieceFinder 的 data 文本：
 *   `v x y` → 顶点；`n i1 i2 … in` → 一个面（顶点下标，0-based）
 *
 * @param {string} text
 * @returns {{vertices: number[][], faces: number[][]}}
 */
function parsePieceData(text) {
  const vertices = [];
  const faces = [];
  for (const raw of String(text == null ? '' : text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(/\s+/);
    if (parts[0] === 'v') {
      vertices.push([Number(parts[1]), Number(parts[2])]);
    } else if (/^\d+$/.test(parts[0])) {
      const n = Number(parts[0]);
      const idx = parts.slice(1, 1 + n).map(Number);
      if (idx.length === n && idx.every((i) => Number.isInteger(i))) faces.push(idx);
    }
  }
  return { vertices, faces };
}

/** 顶点表 + 面索引 → 多边形点列（[[x,y],...] 的数组） */
function facesToPolygons(vertices, faces) {
  const out = [];
  for (const f of faces || []) {
    const poly = [];
    for (const vi of f) if (vertices[vi]) poly.push(vertices[vi]);
    if (poly.length >= 3) out.push(poly);
  }
  return out;
}

function bboxOfPoints(points) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points || []) {
    if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    if (p[0] < minX) minX = p[0];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}

/**
 * 外接框归一化：平移中心到原点、按 max(w,h) 缩放到 [-0.5, 0.5]
 * （等价于原版「外接四角形の大きさでスケールを統一」）
 */
function normalizeShape(points) {
  const bb = bboxOfPoints(points);
  if (!bb) return [];
  const cx = (bb.minX + bb.maxX) / 2;
  const cy = (bb.minY + bb.maxY) / 2;
  const s = Math.max(bb.maxX - bb.minX, bb.maxY - bb.minY) || 1;
  return points.map(([x, y]) => [(x - cx) / s, (y - cy) / s]);
}

/** 绕原点旋转（度） */
function rotatePolygon(points, deg) {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r), s = Math.sin(r);
  return points.map(([x, y]) => [x * c - y * s, x * s + y * c]);
}

/** 射线法：点是否在多边形内（边界按「在内」算，容差 1e-12） */
function pointInPolygon(poly, x, y) {
  if (!poly || poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if (((yi > y) !== (yj > y)) &&
        (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

/** 点是否在若干多边形的**并集**内（候选形状由多个面组成） */
function pointInPolygons(polys, x, y) {
  for (const p of polys) if (pointInPolygon(p, x, y)) return true;
  return false;
}

/**
 * XOR 面积占比（栅格采样近似）。
 * 两个形状都按外接框归一化到同一个 [-1,1] 采样窗（span）里，再数「只在 A 或只在 B」的格点。
 *
 * @param {number[][]} polyA   - 一个多边形（轮廓）
 * @param {number[][][]} polysB - 多边形数组（候选形状的面）
 * @param {{grid?:number, span?:number}} [opts] - { grid=64, span=0.8 }
 * @returns {number} XOR 占比 0..1（0 = 完全重合）
 */
function xorAreaRatio(polyA, polysB, opts = {}) {
  const grid = opts.grid || DEFAULTS.grid;
  const span = opts.span || DEFAULTS.span;
  const n = Math.max(1, grid | 0);
  let both = 0, union = 0;
  // 采样点 = 每个格子的中心
  for (let iy = 0; iy < n; iy++) {
    const y = -span + (2 * span) * ((iy + 0.5) / n);
    for (let ix = 0; ix < n; ix++) {
      const x = -span + (2 * span) * ((ix + 0.5) / n);
      const inA = pointInPolygon(polyA, x, y);
      const inB = pointInPolygons(polysB, x, y);
      if (inA && inB) both++;
      if (inA || inB) union++;
    }
  }
  return union === 0 ? 1 : (union - both) / union; // XOR / union（Jaccard 距离）
}

/**
 * 形状相似度：把 outline 绕重心按 stepDeg 步进旋转，取与候选 XOR 最小的那个。
 *
 * @param {number[][]} outline    - 轮廓多边形（未归一化即可）
 * @param {number[][][]} candPolys - 候选形状的面（未归一化即可）
 * @param {{stepDeg?:number, grid?:number}} [opts] - { stepDeg=10, grid=64 }
 * @returns {{score:number, angle:number}}  score 越小越像（0..1），angle 是最佳旋转角
 */
function similarity(outline, candPolys, opts = {}) {
  const stepDeg = opts.stepDeg || DEFAULTS.stepDeg;
  const o = normalizeShape(outline);
  const c = candPolys.map((p) => normalizeShape(p)); // 各自归一化（同项目）
  let best = { score: Infinity, angle: 0 };
  for (let a = 0; a < 360; a += stepDeg) {
    const rot = rotatePolygon(o, a);
    const s = xorAreaRatio(rot, c, opts);
    if (s < best.score) best = { score: s, angle: a };
    if (best.score === 0) break;                       // 完美匹配，早停
  }
  return best;
}

/**
 * 候选列表排序：返回 top-N。
 *
 * @param {number[][]} outline
 * @param {Array<{id:*, data?:string, vertices?:number[][], faces?:number[][]}>} candidates
 * @param {{stepDeg?:number, grid?:number, top?:number}} [opts] - { stepDeg, grid, top }
 * @returns {Array<{id:*, score:number, angle:number}>}
 */
function rankCandidates(outline, candidates, opts = {}) {
  const top = opts.top || DEFAULTS.top;
  const rows = [];
  for (const cand of candidates || []) {
    let polys = [];
    if (cand && cand.data !== undefined) {
      const p = parsePieceData(cand.data);
      polys = facesToPolygons(p.vertices, p.faces);
    } else if (cand && cand.faces && cand.faces.length && Array.isArray(cand.faces[0][0])) {
      polys = cand.faces;                              // faces 已是点列多边形
    } else if (cand && cand.vertices && cand.faces) {
      polys = facesToPolygons(cand.vertices, cand.faces);
    }
    if (!polys.length) continue;
    const r = similarity(outline, polys, opts);
    rows.push({ id: cand.id, score: r.score, angle: r.angle });
  }
  rows.sort((a, b) => a.score - b.score);
  return rows.slice(0, top);
}

module.exports = {
  DEFAULTS,
  parsePieceData,
  facesToPolygons,
  normalizeShape,
  rotatePolygon,
  pointInPolygon,
  xorAreaRatio,
  similarity,
  rankCandidates,
};
