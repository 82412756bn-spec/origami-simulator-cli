/**
 * M/V 赋值求解器（Mountain / Valley assignment solver）
 *
 * 背景：仓库里所有折纸图案的 M/V 都是「生成器硬写」的，从来没有真正的求解器。
 * 实测（2026-12-24，见 scripts/mv-assignment-report.js）：
 *   - examples/sample-crane.fold  中心顶点 2M2V → Maekawa |M-V|=2 违规
 *   - radialStar10                21/21 内部顶点 Maekawa 违规
 *   - urchin10 / simpleCrane / snowflake6  同样违规
 *   - rings8                      Kawasaki 40/41 违规（几何本身不可平折）
 *
 * 本模块做的是**局部平折必要条件**求解：
 *   1. Kawasaki：内部顶点扇区角交替和相等（几何量，与 M/V 无关）
 *   2. Maekawa：内部顶点 |M - V| = 2（赋值约束）
 *   3. Big-Little-Big：严格最小扇区两侧的折痕必须一山一谷
 *   4. 全局一致性：同一条折痕在两个端点上的 M/V 必须一致（CSP 回溯 + MRV）
 *
 * 诚实边界（重要）：
 *   - 满足 Kawasaki + Maekawa **不等于**可平折。全局平折还需要面不重叠 / 层序
 *     （Akitaya face-overlap CSP），本模块**不做**这一层，输出的赋值只保证
 *     局部必要条件成立。
 *   - 反过来，若某顶点的 Kawasaki 不成立，本模块直接判定该顶点不可行 ——
 *     这不是求解失败，是折痕图几何本身的问题。
 *
 * 独立复核：本模块自己算角度（不复用 fold-analyzer.js），验证时用
 * FoldAnalyzer 独立复算，两边互为独立实现。
 */

'use strict';

const RAD2DEG = 180 / Math.PI;

/** 顶点/边的数值容差（弧度）。角度用扇区差计算，浮点误差量级 1e-9 ~ 1e-7。 */
const DEFAULT_TOL = 1e-6;

/** 对向（180°）判定容差（弧度）。 */
const COLLINEAR_TOL = 1e-6;

const M = 1;
const V = 2;

/**
 * 判断一条边是否为纸边（不参与折叠、不计入 Maekawa/Kawasaki）。
 * @param {number} eIdx
 * @param {Object} cp
 * @returns {boolean}
 */
function isBorderEdge(eIdx, cp) {
  const kinds = cp.edges_kind || cp.edge_kind || [];
  const kind = kinds[eIdx];
  if (kind === 'border' || kind === 'B' || kind === 'boundary') return true;
  const asg = (cp.edges_assignment || [])[eIdx];
  if (asg === 'B') return true;
  return false;
}

/**
 * 计算顶点的射线方向（从顶点指向另一端），归一化到 [0, 2π)。
 * @returns {number[]}
 */
function rayAngles(vIdx, cp) {
  const [vx, vy] = cp.vertices_coords[vIdx] || [0, 0];
  return cp.edges_vertices.map((e) => {
    const [a, b] = e;
    const other = a === vIdx ? b : a;
    const [ox, oy] = cp.vertices_coords[other] || [0, 0];
    let ang = Math.atan2(oy - vy, ox - vx);
    if (ang < 0) ang += 2 * Math.PI;
    return ang;
  });
}

/**
 * 收集每个顶点的关联边索引。
 * @returns {number[][]}
 */
function incidentEdges(cp) {
  const inc = cp.vertices_coords.map(() => []);
  cp.edges_vertices.forEach(([a, b], eIdx) => {
    if (inc[a]) inc[a].push(eIdx);
    if (inc[b]) inc[b].push(eIdx);
  });
  return inc;
}

/**
 * 求顶点的内部折痕顶点信息：扇区角、crease 边、flat(F) 边。
 *
 * @param {number} vIdx
 * @param {number[]} inc 当前顶点的所有关联边
 * @param {number[]} angles 每个边的射线角
 * @param {Object} cp
 * @returns {{ creaseEdges:number[], flatEdges:number[], sectors:number[], order:number[], boundary?:boolean }}
 */
function analyzeVertex(vIdx, inc, angles, cp) {
  // 纸边相邻的顶点是边界顶点 → 局部平折定理不适用（与 fold-analyzer 同口径）
  const hasBorder = inc.some((e) => isBorderEdge(e, cp));
  // 弧度角排序 = 逆时针循环序
  const order = inc.slice().sort((a, b) => angles[a] - angles[b]);

  if (hasBorder) {
    return { creaseEdges: [], flatEdges: [], sectors: [], order, boundary: true };
  }

  // T 型交点：三条折痕里有两条共线（对向），第三条是「平折痕」（F）。
  // 几何上：一条折痕穿过顶点，另一条终止于顶点 —— 终止的那条只能折 0°。
  let flatEdges = [];
  let creaseOrder = order;
  if (order.length === 3) {
    for (let i = 0; i < 3; i++) {
      const e1 = order[i];
      const e2 = order[(i + 1) % 3];
      const diff = Math.abs(angles[e1] - angles[e2]);
      const opp = Math.min(diff, 2 * Math.PI - diff);
      if (Math.abs(opp - Math.PI) < COLLINEAR_TOL) {
        const third = order[(i + 2) % 3];
        flatEdges = [third];
        creaseOrder = [e1, e2];
        break;
      }
    }
  }

  const creaseEdges = creaseOrder;
  const sectors = [];
  for (let i = 0; i < creaseEdges.length; i++) {
    const a1 = angles[creaseEdges[i]];
    const a2 = angles[creaseEdges[(i + 1) % creaseEdges.length]];
    let s = a2 - a1;
    if (s <= 0) s += 2 * Math.PI;
    sectors.push(s);
  }
  return { creaseEdges, flatEdges, sectors, order, boundary: false };
}

/**
 * Kawasaki 检查：扇区角交替和相等。
 * @param {number[]} sectors
 * @returns {{ ok: boolean, deviation: number }} deviation 单位：度
 */
function kawasakiCheck(sectors) {
  let even = 0;
  let odd = 0;
  sectors.forEach((s, i) => { if (i % 2 === 0) even += s; else odd += s; });
  return { ok: Math.abs(even - odd) <= DEFAULT_TOL, deviation: Math.abs(even - odd) * RAD2DEG };
}

/**
 * 枚举某个顶点所有满足 Maekawa + Big-Little-Big 的局部赋值模式。
 *
 * @param {{creaseEdges:number[], sectors:number[]}} info
 * @returns {{ patterns: number[][], reason: string }}
 *   patterns[i][j] = 1 表示 creaseEdges[j] 为 M，0 表示为 V
 */
function enumerateVertexPatterns(info) {
  const d = info.creaseEdges.length;
  if (d === 0) return { patterns: [], reason: 'no-crease' };
  // 奇数价顶点（剪纸 / 折痕终止）：广义 Maekawa |M − V| = 1，Kawasaki 不适用（偶数价才查 Kawasaki）
  if (d % 2 === 0) {
    const kawa = kawasakiCheck(info.sectors);
    if (!kawa.ok) return { patterns: [], reason: `kawasaki-violation(${kawa.deviation.toFixed(4)}deg)` };
  }

  const patterns = [];
  const targets = (d % 2 !== 0) ? [(d + 1) / 2, (d - 1) / 2] : [(d + 2) / 2, (d - 2) / 2];
  for (const mCount of targets) {
    // 枚举所有「恰好 mCount 条为 M」的组合
    const idxs = [];
    for (let i = 0; i < d; i++) idxs.push(i);
    const combos = combinations(idxs, mCount);
    for (const combo of combos) {
      const pat = new Array(d).fill(0);
      for (const i of combo) pat[i] = 1;
      if (!bigLittleBigOK(info.sectors, pat)) continue;
      patterns.push(pat);
    }
  }
  if (patterns.length === 0) return { patterns: [], reason: 'no-maekawa-pattern' };
  return { patterns, reason: 'ok' };
}

/**
 * Big-Little-Big：严格最小扇区两侧的折痕必须一山一谷。
 * sectors[i] 位于 creaseEdges[i] 与 creaseEdges[i+1] 之间。
 */
function bigLittleBigOK(sectors, pat) {
  const d = sectors.length;
  if (d < 3) return true;
  for (let i = 0; i < d; i++) {
    const prev = sectors[(i - 1 + d) % d];
    const next = sectors[(i + 1) % d];
    if (sectors[i] < prev - DEFAULT_TOL && sectors[i] < next - DEFAULT_TOL) {
      if (pat[i] === pat[(i + 1) % d]) return false;
    }
  }
  return true;
}

/**
 * 组合枚举（k 选 r）。
 * @param {number[]} arr
 * @param {number} k
 * @returns {number[][]}
 */
function combinations(arr, k) {
  const res = [];
  if (k < 0 || k > arr.length) return res;
  const idx = [];
  (function rec(start) {
    if (idx.length === k) { res.push(idx.slice()); return; }
    for (let i = start; i < arr.length; i++) {
      idx.push(arr[i]);
      rec(i + 1);
      idx.pop();
    }
  })(0);
  return res;
}

/**
 * 求解 M/V 赋值。
 *
 * @param {Object} cp 折痕图（vertices_coords / edges_vertices / 可选 edges_kind / edges_assignment）
 * @param {Object} [options]
 * @param {boolean} [options.useLocalRules=true] 是否启用 Big-Little-Big
 * @param {number} [options.nodeLimit=200000] 回溯节点上限
 * @param {boolean} [options.relaxUnsatisfiable=true] 放松不可行顶点约束（默认 true）
 * @returns {{
 *   feasible: boolean,
 *   reason: string,
 *   assignments: string[],
 *   edgeValues: number[],
 *   vertices: Array<Object>,
 *   infeasibleVertices: Array<{vertex:number, reason:string}>,
 *   selfCheck: Array<Object>,
 *   stats: Object
 * }}
 */
function solveAssignment(cp, options = {}) {
  const useLocalRules = options.useLocalRules !== false;
  const nodeLimit = options.nodeLimit || 200000;
  // 不可行顶点（Kawasaki 破裂 / Maekawa 无解）：true = 放松该顶点约束，
  // 其余顶点照常求解并如实报告；false = 直接判整图不可行。
  const relaxUnsatisfiable = options.relaxUnsatisfiable !== false;

  const E = cp.edges_vertices.length;
  const inc = incidentEdges(cp);

  // 每个顶点的射线角（同一 edge 在两个端点方向相反，需分开算）
  const perVertexAngles = cp.vertices_coords.map((_, vIdx) => {
    const [vx, vy] = cp.vertices_coords[vIdx] || [0, 0];
    return cp.edges_vertices.map((e) => {
      const [a, b] = e;
      const other = a === vIdx ? b : a;
      const [ox, oy] = cp.vertices_coords[other] || [0, 0];
      let ang = Math.atan2(oy - vy, ox - vx);
      if (ang < 0) ang += 2 * Math.PI;
      return ang;
    });
  });

  const vertexInfo = [];
  const vertexPatterns = [];
  const verticesReport = [];
  const infeasibleVertices = [];

  for (let vIdx = 0; vIdx < cp.vertices_coords.length; vIdx++) {
    const info = analyzeVertex(vIdx, inc[vIdx], perVertexAngles[vIdx], cp);
    vertexInfo.push(info);
    if (info.boundary || info.creaseEdges.length < 2) {
      vertexPatterns.push([]);
      continue;
    }
    let res = enumerateVertexPatterns(info);
    if (!useLocalRules) {
      // 关闭局部规则时重新枚举（去掉 big-little-big 过滤）
      const d = info.creaseEdges.length;
      const patterns = [];
      if (d % 2 === 0) {
        for (const mCount of [(d + 2) / 2, (d - 2) / 2]) {
          for (const combo of combinations(info.creaseEdges.map((_, i) => i), mCount)) {
            const pat = new Array(d).fill(0);
            for (const i of combo) pat[i] = 1;
            patterns.push(pat);
          }
        }
      }
      res = { patterns, reason: patterns.length ? 'ok' : res.reason };
    }
    vertexPatterns.push(res.patterns);
    const kawa = info.sectors.length ? kawasakiCheck(info.sectors) : { ok: true, deviation: 0 };
    verticesReport.push({
      vertex: vIdx,
      degree: info.creaseEdges.length,
      flatEdges: info.flatEdges,
      kawasakiOK: kawa.ok,
      kawasakiDeviation: kawa.deviation,
      patternCount: res.patterns.length,
      reason: res.reason,
    });
    if (res.patterns.length === 0) {
      infeasibleVertices.push({ vertex: vIdx, reason: res.reason });
    }
  }

  const constrainedVertices = [];
  for (let vIdx = 0; vIdx < vertexPatterns.length; vIdx++) {
    if (vertexPatterns[vIdx].length > 0) constrainedVertices.push(vIdx);
  }

  const edgeValues = new Array(E).fill(0); // 0=未定, M=1, V=2

  // CSP：变量=顶点（其局部模式），约束=共享折痕取值一致
  let nodes = 0;
  let hitLimit = false;
  const assigned = new Array(cp.vertices_coords.length).fill(null);

  function consistent(vIdx, pat) {
    const info = vertexInfo[vIdx];
    for (let j = 0; j < info.creaseEdges.length; j++) {
      const e = info.creaseEdges[j];
      const val = pat[j] === 1 ? M : V;
      if (edgeValues[e] !== 0 && edgeValues[e] !== val) return false;
    }
    return true;
  }

  function applyPattern(vIdx, pat) {
    const info = vertexInfo[vIdx];
    const undo = [];
    for (let j = 0; j < info.creaseEdges.length; j++) {
      const e = info.creaseEdges[j];
      const val = pat[j] === 1 ? M : V;
      if (edgeValues[e] === 0) { edgeValues[e] = val; undo.push(e); }
    }
    return undo;
  }

  function undoPattern(undo) {
    for (const e of undo) edgeValues[e] = 0;
  }

  function dfs(remaining) {
    if (remaining.length === 0) return true;
    if (++nodes > nodeLimit) { hitLimit = true; return false; }
    // MRV：选与当前赋值一致的模式最少的顶点
    let best = -1;
    let bestList = null;
    let bestCount = Infinity;
    for (const vIdx of remaining) {
      const list = vertexPatterns[vIdx].filter((p) => consistent(vIdx, p));
      if (list.length === 0) return false;
      if (list.length < bestCount) {
        bestCount = list.length;
        best = vIdx;
        bestList = list;
        if (bestCount === 1) break;
      }
    }
    const rest = remaining.filter((v) => v !== best);
    for (const pat of bestList) {
      const undo = applyPattern(best, pat);
      if (dfs(rest)) return true;
      undoPattern(undo);
      if (hitLimit) return false;
    }
    return false;
  }

  let solved = false;
  const blocked = !relaxUnsatisfiable && infeasibleVertices.length > 0;
  if (!blocked) {
    solved = dfs(constrainedVertices.slice());
  }

  // 输出赋值
  const assignments = new Array(E).fill('U');
  for (let e = 0; e < E; e++) {
    if (edgeValues[e] === M) assignments[e] = 'M';
    else if (edgeValues[e] === V) assignments[e] = 'V';
  }
  // 平折痕（F）优先写入
  for (const rep of verticesReport) {
    for (const e of rep.flatEdges) assignments[e] = 'F';
  }
  // 纸边
  for (let e = 0; e < E; e++) {
    if (isBorderEdge(e, cp)) assignments[e] = 'B';
  }

  const stats = {
    verticesTotal: cp.vertices_coords.length,
    constrainedVertices: constrainedVertices.length,
    infeasibleVertices: infeasibleVertices.length,
    edgesTotal: E,
    edgesAssigned: assignments.filter((a) => a === 'M' || a === 'V').length,
    nodes,
  };

  // 自检：每个受约束顶点解出来的 M/V 是否真的满足 Maekawa
  const selfCheck = [];
  for (const vIdx of constrainedVertices) {
    const info = vertexInfo[vIdx];
    let m = 0;
    let v = 0;
    for (const e of info.creaseEdges) {
      if (edgeValues[e] === M) m++;
      else if (edgeValues[e] === V) v++;
    }
    const oddDeg = info.creaseEdges.length % 2 !== 0;
    selfCheck.push({ vertex: vIdx, M: m, V: v, maekawaOK: Math.abs(m - v) === (oddDeg ? 1 : 2) });
  }
  const selfCheckFail = selfCheck.filter((s) => !s.maekawaOK).length;

  return {
    feasible: solved && infeasibleVertices.length === 0 && selfCheckFail === 0,
    reason: infeasibleVertices.length > 0
      ? `infeasible-vertices:${infeasibleVertices.length}`
      : (solved ? (selfCheckFail ? `self-check-failed:${selfCheckFail}` : 'ok')
        : (hitLimit ? 'search-limit' : 'no-consistent-assignment')),
    assignments,
    edgeValues,
    vertices: verticesReport,
    infeasibleVertices,
    selfCheck,
    stats,
  };
}

/**
 * 把求解结果写回一份新的折痕图。
 * @param {Object} cp
 * @param {Object} result solveAssignment 的返回值
 * @returns {Object} 新折痕图（不改动原对象）
 */
function applyAssignment(cp, result) {
  return {
    ...cp,
    edges_assignment: result.assignments.slice(),
  };
}

module.exports = {
  solveAssignment,
  applyAssignment,
  // 导出内部函数供测试
  _internal: {
    analyzeVertex,
    enumerateVertexPatterns,
    kawasakiCheck,
    bigLittleBigOK,
    combinations,
    incidentEdges,
    isBorderEdge,
    DEFAULT_TOL,
  },
};
