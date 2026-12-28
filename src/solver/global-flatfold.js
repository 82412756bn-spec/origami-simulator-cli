/**
 * global-flatfold — 全局可平折搜索（GOALS G-SOLVER-GLOBAL 的第一步）
 * ================================================================
 *
 * 背景：`solveAssignment`（solve-mv）只解「局部必要条件 + 全局一致性」，**先找到的那个解**
 * 不一定全局可平折（实测：`generate crane` 的 solve-mv 解过不了 DEFOX 的 presolve：
 * `assign-error taco-tortilla`）。而穷举本地合法赋值时，第 5 个解就能过。
 *
 * 本模块 = 一个**深度优先搜索**：
 *   - 变量 = 内点的本地「M/V 模式」（`enumerateVertexPatterns`）
 *   - 约束 = 共享折痕的赋值必须一致（同 `assignment.js` 的 CSP）
 *   - 判定 oracle = `computeFaceOrders`（DEFOX flat-folder 的 3-state CSP）
 *   - 找到一个「能过 DEFOX」的赋值就返回（ witnesses 全局可平折）
 *
 * 这是**指数级**搜索（小图秒过，大图需 `limitSolutions` 设上限）。真正的 Akitaya 多项式
 * 算法尚未实现；本模块先给出「全局可平折」的可执行判据（G-SOLVER-GLOBAL → partial）。
 */

'use strict';

const A = require('../boxpleat/assignment');
const { computeFaceOrders } = require('./defox');

/** 收集内点的本地 M/V 模式（同 assignment.js 的内部口径：boundary / <2 crease edge 跳过） */
function localVars(foldData) {
  const V = foldData.vertices_coords || [];
  const inc = A._internal.incidentEdges(foldData);
  const ang = V.map((_, i) => {
    const [vx, vy] = V[i];
    return (foldData.edges_vertices || []).map((e) => {
      const [a, b] = e;
      const o = a === i ? b : a;
      let t = Math.atan2(V[o][1] - vy, V[o][0] - vx);
      if (t < 0) t += 2 * Math.PI;
      return t;
    });
  });
  const vars = [];
  for (let v = 0; v < V.length; v++) {
    const info = A._internal.analyzeVertex(v, inc[v], ang[v], foldData);
    if (info.boundary || info.creaseEdges.length < 2) continue;
    const r = A._internal.enumerateVertexPatterns(info);
    if (r.patterns.length) vars.push({ v, ce: info.creaseEdges, patterns: r.patterns });
  }
  return vars;
}

/**
 * 在本地合法 M/V 赋值里，找一个能通过 DEFOX faceOrders CSP 的。
 *
 * @param {object} foldData
 * @param {object} [options]
 * @param {number} [options.limitSolutions=200]  最多试多少个一致解
 * @param {number} [options.timeLimitMs=0]  时间预算（毫秒，0=不限）；超时返回 inconclusive
 * @returns {{ok:true, faceOrders:Array, foldData:object, tried:number}
 *          | {ok:false, tried:number, reason:string, inconclusive?:boolean}}
 */
function findFlatFoldableAssignment(foldData, options = {}) {
  const limitSolutions = options.limitSolutions || 200;
  const timeLimitMs = options.timeLimitMs || 0;   // 0 = 不限时；>0 超时即停（返回 inconclusive）
  const __t0 = Date.now();
  let __timedOut = false;
  const vars = localVars(foldData);
  const E = ((/** @type {any} */ (foldData)).edges_vertices || []).length;
  const edgeVal = new Array(E).fill(null);
  const baseAssign = (/** @type {any} */ (foldData)).edges_assignment || [];

  let tried = 0;
  let found = null;

  function testSolution() {
    tried++;
    const ea = baseAssign.slice();
    for (let i = 0; i < E; i++) if (edgeVal[i]) ea[i] = edgeVal[i];
    const f2 = { ...foldData, edges_assignment: ea };
    const fo = computeFaceOrders(f2, { limit: 1 });
    if (fo.ok) {
      found = { faceOrders: fo.faceOrders, foldData: { ...f2, faceOrders: fo.faceOrders } };
      return true;
    }
    return false;
  }

  function dfs(k) {
    if (found || tried >= limitSolutions) return;
    if (timeLimitMs && (Date.now() - __t0) > timeLimitMs) { __timedOut = true; return; }
    if (k === vars.length) { testSolution(); return; }
    const { ce, patterns } = vars[k];
    for (const p of patterns) {
      let ok = true;
      for (let j = 0; j < ce.length; j++) {
        const e = ce[j];
        const val = p[j] === 1 ? 'M' : 'V';
        if (edgeVal[e] !== null && edgeVal[e] !== val) { ok = false; break; }
      }
      if (!ok) continue;
      const changed = [];
      for (let j = 0; j < ce.length; j++) {
        const e = ce[j];
        if (edgeVal[e] === null) { edgeVal[e] = p[j] === 1 ? 'M' : 'V'; changed.push(e); }
      }
      dfs(k + 1);
      for (const e of changed) edgeVal[e] = null;
      if (found || tried >= limitSolutions) return;
    }
  }

  dfs(0);

  if (found) return { ok: true, tried, ...found };
  const limitHit = tried >= limitSolutions;
  const timedOut = __timedOut;
  // limitHit / timedOut → 「不知道」（没搜完，不能当不存在）；否则才是真的不存在
  return { ok: false, tried, reason: (limitHit || timedOut) ? (timedOut && !limitHit ? 'time-limit' : 'solution-limit') : 'no-flat-foldable-assignment', inconclusive: limitHit || timedOut };
}

module.exports = { findFlatFoldableAssignment, localVars };
