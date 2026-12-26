/**
 * crease-import — `.svg` / `.cp` → FOLD（GOALS G-INPUT 的第一步）
 *
 * 背景：INPUT 端一直只有 `generate`（预设）没有「导入」。这里补上最基础的两条路：
 *   - `svgToFold(svgText)`：读 `generate` 写出的那种 SVG（<g id="creases"> + 彩色 stroke）
 *     颜色 → 赋值：红 #FF0000=M · 蓝 #0066cc/#0000FF=V · 黑 #000000=B · 灰=F
 *   - `cpToFold(cpText)`：ORIPA/DEFOX 的 `.cp` 文本格式：`type x1 y1 x2 y2`，
 *     type 映射取 DEFOX `io.js` 的 CP_2_L: 0=U · 1=B · 2=M · 3=V · 4=F
 *
 * 顶点去重按坐标（容差 tol）；面由 `extractPlanarFaces` 补（平面半边走）。
 * 注意：这是**导入**，不改赋值（不做 balanceMountainValley）。
 */

'use strict';

const { parseSvgCreasePaths } = require('./svg-crease-parser');
const { parseSvgCreaseElements } = require('./svg-crease-import');
const { extractPlanarFaces, computeVerticesEdges, splitEdgesAtVertices } = require('./crease-pattern-2d');

const COLOR_TO_ASSIGNMENT = {
  '#ff0000': 'M', '#0066cc': 'V', '#0000ff': 'V', '#000000': 'B',
  '#808080': 'F', '#ffff00': 'F',
  red: 'M', blue: 'V', black: 'B', gray: 'F', grey: 'F', yellow: 'F',
};

function assignmentFromColor(c) {
  return COLOR_TO_ASSIGNMENT[String(c || '').trim().toLowerCase()] || 'U';
}

function makeVertexIndexer(tol = 1e-6) {
  const coords = [];
  const map = new Map();
  return {
    coords,
    index(p) {
      const k = `${Math.round(p[0] / tol)}:${Math.round(p[1] / tol)}`;
      if (map.has(k)) return map.get(k);
      const i = coords.length;
      coords.push([p[0], p[1]]);
      map.set(k, i);
      return i;
    },
  };
}

/** 把边表 + 顶点表补成完整 FOLD（faces / vertices_edges） */
function finalizeFold(vertices, edges, assignments, options = {}) {
  const fold = {
    file_spec: '1.2',
    file_creator: 'origami crease-import',
    vertices_coords: vertices,
    edges_vertices: edges,
    edges_assignment: assignments,
  };
  fold.edges_foldAngle = assignments.map((a) => (a === 'M' ? 180 : (a === 'V' ? -180 : 0)));
  if (options.computeFaces !== false) {
    // 先切 T 型接点（顶点落在边内部）—— 否则 extractPlanarFaces 看不到断点（若该顶点没在边端上）
    const sp = splitEdgesAtVertices(fold);
    if (sp.report.splits > 0) {
      fold.edges_vertices = sp.foldData.edges_vertices;
      fold.edges_assignment = sp.foldData.edges_assignment;
      fold.edges_foldAngle = sp.foldData.edges_foldAngle;
    }
    fold.faces_vertices = extractPlanarFaces(fold);
  }
  fold.vertices_edges = computeVerticesEdges(fold.vertices_coords, fold.edges_vertices);
  return fold;
}

/**
 * SVG → FOLD
 *  ① 先读 `generate` 写的那种 SVG（<g id="creases"> + <path>）
 *  ② 若没找到（官方 SVG：<line>/<polyline>/<polygon>/<rect>/<path> + CSS class 颜色）
 *     → 走通用解析 parseSvgCreaseElements（移植自主项目 svg_to_fold.py，顶点按 2 位小数去重）
 * @param {string} svgText
 * @param {{tolerance?:number}} [options]
 * @returns {{ok:true, foldData:object, stats:object} | {ok:false, errors:string[]}}
 */
function svgToFold(svgText, options = {}) {
  // ① generate 写的 SVG 有 <g id="creases"> 分组；官方 SVG 没有（元素是 line/polyline/…）
  const hasCreaseGroup = /id\s*=\s*["']creases["']/.test(String(svgText));
  let segments = [];
  let usedFallback = false;
  if (hasCreaseGroup) {
    const parsed = parseSvgCreasePaths(svgText);
    if (parsed.ok) {
      segments = parsed.paths.map((p) => ({ a: p.points[0], b: p.points[1], color: p.color }));
    }
  }
  if (segments.length === 0) {
    const gen = parseSvgCreaseElements(svgText);
    if (!gen.ok) return { ok: false, errors: gen.errors.length ? gen.errors : ['svg parse failed'] };
    segments = gen.segments;
    usedFallback = true;
  }
  if (!segments.length) return { ok: false, errors: ['no crease paths found in svg'] };

  const tol = options.tolerance !== undefined ? options.tolerance : (usedFallback ? 0.01 : 1e-6);
  const idx = makeVertexIndexer(tol);
  const edgeSet = new Set();
  const edges = [];
  const assignments = [];

  for (const p of segments) {
    const [a, b] = [p.a, p.b];
    const va = idx.index(a), vb = idx.index(b);
    if (va === vb) continue;
    const key = va < vb ? `${va}-${vb}` : `${vb}-${va}`;
    if (edgeSet.has(key)) continue;
    edgeSet.add(key);
    edges.push([va, vb]);
    assignments.push(assignmentFromColor(p.color));
  }

  if (!edges.length) return { ok: false, errors: ['no crease paths found in svg'] };

  const fold = finalizeFold(idx.coords, edges, assignments, options);
  return { ok: true, foldData: fold, stats: { vertices: fold.vertices_coords.length, edges: fold.edges_vertices.length, faces: (fold.faces_vertices || []).length, via: usedFallback ? 'generic' : 'generator' } };
}

/**
 * .cp 文本 → FOLD（ORIPA/DEFOX 格式：每行 `type x1 y1 x2 y2`）
 * type 映射同 DEFOX `io.js` CP_2_L：0=U 1=B 2=M 3=V 4=F
 */
function cpToFold(cpText, options = {}) {
  const map = ['U', 'B', 'M', 'V', 'F'];
  const idx = makeVertexIndexer(options.tolerance || 1e-6);
  const edgeSet = new Set();
  const edges = [];
  const assignments = [];

  for (const raw of String(cpText == null ? '' : cpText).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const t = line.split(/\s+/);
    if (t.length < 5) continue;              // 可能是首行的「线段数」→ 跳过
    const a = Number(t[0]);
    const x1 = Number(t[1]), y1 = Number(t[2]), x2 = Number(t[3]), y2 = Number(t[4]);
    if (![a, x1, y1, x2, y2].every(Number.isFinite)) continue;
    const va = idx.index([x1, y1]), vb = idx.index([x2, y2]);
    if (va === vb) continue;
    const key = va < vb ? `${va}-${vb}` : `${vb}-${va}`;
    if (edgeSet.has(key)) continue;
    edgeSet.add(key);
    edges.push([va, vb]);
    assignments.push(map[a] || 'U');
  }

  if (!edges.length) return { ok: false, errors: ['no valid cp lines'] };
  const fold = finalizeFold(idx.coords, edges, assignments, options);
  return { ok: true, foldData: fold, stats: { vertices: fold.vertices_coords.length, edges: fold.edges_vertices.length, faces: (fold.faces_vertices || []).length } };
}

/** 按扩展名派发 */
function importCreaseFile(filePath, text, options = {}) {
  const ext = String(filePath).toLowerCase().split('.').pop();
  if (ext === 'svg') return svgToFold(text, options);
  if (ext === 'cp') return cpToFold(text, options);
  return { ok: false, errors: [`unsupported extension .${ext} (svg | cp)`] };
}

module.exports = { svgToFold, cpToFold, importCreaseFile, assignmentFromColor };
