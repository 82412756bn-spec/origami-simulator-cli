/**
 * DEFOX flat-folder (vendored) — faceOrders 求解 / 校验 API
 * ===================================================
 *
 * 来源：https://github.com/keimorisue/step-folder (`src/flatfolder/`, MIT © 2022 Jason S. Ku)
 *       = DEFOX 的求解核心，也是 Line-Folder / Flat-Folder 家族的后继。
 * 本目录 9 个文件为 ESM→CJS 机械转换（只改 import/export，逻辑未动，见同目录 README.md）。
 *
 * 它做什么
 * --------
 * 输入：一张**几何合法、M/V 已赋好**的折痕图（FOLD）。
 * 输出：**面层顺序 faceOrders** —— 形如 [[f, g, ±1], ...]：
 *       f 在 g 上面（+1）或下面（-1）；即 FOLD v1.2 的 faceOrders。
 *
 * 它不做什么
 * ----------
 * - 不求解 M/V 赋值（EA 是输入；非法会在 presolve 阶段 assign_error）
 * - 不修几何（Kawasaki 不成立 → presolve 冲突）
 * - 不重建面（输入无 faces_vertices 时它自己按边构面，编号是它的，不是你的）
 *
 * 管线（对应原 compute.js 的 actions 序列）
 * ----------------------------------------
 *   IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE(doc, 'fold', side)   // 读 FOLD
 *   → X.V_FV_EV_EA_2_Vf_Ff                                   // 按 EA 沿面图 Prim 算折叠态 Vf + 面翻转 Ff
 *   → X.L_2_V_EV_EL / V_EV_2_VV_FV / EV_FV_2_EF_FE /
 *     X.EF_FV_P_SP_SE_CP_SC_2_CF_FC                           // cell 图（折叠态下的面-格邻接）
 *   → X.EF_SP_SE_CP_CF_2_BF                                    // 变量 = 重叠面对 (BF/BI)
 *   → X.BF_BI_EF_SE_CF_SC_2_BT + X.FC_BF_BI_BT_2_CC            // 4 类约束 + 传递性
 *   → SOLVER.EF_EA_Ff_BF_BI_2_BA0 + initial_assignment         // 由 EA 定初始序、传播
 *   → SOLVER.get_components / SOLVER.solve                     // 未定分量回溯
 *   → X.BF_GB_GA_GI_2_edges + X.edges_Ff_2_FO                 // 取一个解 → FO
 *
 * 重要坑：DEFOX 的 M.sort_faces() 会**按面积降序原地重排 FV**，
 *   所以它吐出来的 face id 不是输入 faces_vertices 的下标。
 *   本模块在调用前记录 faceKey(顶点集合)，调用后映射回**输入面号**（options.remapFaces）。
 *
 * 导出的三个函数
 * --------------
 *   computeFaceOrders(foldData, options)      — 从 EA 求 FO
 *   inferFaceOrders(foldData, partialFO, o)   — 从**部分** FO 补全 FO（CSP 校验/补全）
 *   faceOrdersToBA0(faceOrders, Ff, BF)       — 内部用：FO → 变量赋值（取自 DEFOX y.js 的公式）
 */

'use strict';

const { M } = require('./math.js');
const { NOTE } = require('./note.js');
const { CON } = require('./constraints.js');
const { IO } = require('./io.js');
const { X } = require('./conversion.js');
const { SOLVER } = require('./solver.js');

NOTE.show = false;
NOTE.log = () => {};

let _built = false;
function ensureBuilt() {
  if (!_built) { CON.build(); _built = true; }
}

function faceKey(F) {
  return [...new Set(F)].sort((a, b) => a - b).join(',');
}

/**
 * 内部：装配 DEFOX 上下文（Vf/Ff → cell 图 → 变量 → 约束）
 */
function buildContext(foldData, options = {}) {
  const side = options.side !== false;
  ensureBuilt();

  // `faces_vertices: []`（空数组）会让 DEFOX IO 走「有 faces」分支 → FV[0] undefined → 崩。
  // 按「没有 faces」处理（删掉这个 key，让 IO 自己按边重建）。
  const hasFaces = Array.isArray(foldData.faces_vertices) && foldData.faces_vertices.length > 0;
  const origFaces = hasFaces ? foldData.faces_vertices : null;
  let docObj = foldData;
  if (Array.isArray(foldData.faces_vertices) && foldData.faces_vertices.length === 0) {
    docObj = { ...foldData };
    delete docObj.faces_vertices;
  }
  const doc = JSON.stringify(docObj);

  let imported;
  try {
    imported = IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE(doc, 'fold', side);
  } catch (e) {
    // 诊断：faces 的边不在 edges_vertices 里（rebuilt 语料常见）→ 给个说得清的错误
    const _evs = new Set((foldData.edges_vertices || []).map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`)));
    let _miss = 0;
    for (const F of foldData.faces_vertices || []) {
      for (let i = 0; i < F.length; i++) {
        const a = F[i], b = F[(i + 1) % F.length];
        if (!_evs.has(a < b ? `${a}-${b}` : `${b}-${a}`)) _miss++;
      }
    }
    if (_miss > 0) {
      return { error: { ok: false, stage: 'import', error: 'face-edge-missing',
        detail: `${_miss} face edge(s) not in edges_vertices` } };
    }
    return { error: { ok: false, stage: 'import', error: e && e.message ? e.message : String(e) } };
  }
  const [V, VV, EV, EA, EF, FV, FE] = imported;
  if (V === undefined) return { error: { ok: false, stage: 'import', error: 'import-failed' } };
  if (!FV || FV.length === 0) {
    return {
      error: {
        ok: false, stage: 'folded-state', error: 'no-faces',
        detail: 'no faces_vertices (and they could not be built from edges)',
      },
    };
  }

  try {
    // face index map: DEFOX (sorted) -> input faces_vertices index
    const map = FV.map((F) => (origFaces ? origFaces.findIndex((G) => faceKey(G) === faceKey(F)) : -1));
    const unmapped = map.filter((i) => i < 0).length;

    // 折叠态 Vf / Ff
    const [Vf, Ff] = X.V_FV_EV_EA_2_Vf_Ff(V, FV, EV, EA);
    const undefVf = Vf.filter((p) => p === undefined).length;
    if (undefVf > 0) {
      return {
        error: {
          ok: false, stage: 'folded-state', error: 'vf-undefined', undefVf,
          detail: 'faces_vertices do not cover all vertices (or face graph disconnected)',
        },
      };
    }

    // cell graph
    const L = EV.map((p) => M.expand(p, Vf));
    const [P, SP, SE, eps_i] = X.L_2_V_EV_EL(L);
    if (/** @type {any} */ (P).length === 0) return { error: { ok: false, stage: 'cell', error: 'precision-error' } };
    const [, CP] = X.V_EV_2_VV_FV(P, SP);
    const [SC, CS] = X.EV_FV_2_EF_FE(SP, CP);
    const [CF, FC] = X.EF_FV_P_SP_SE_CP_SC_2_CF_FC(EF, FV, P, SP, SE, CP, SC);

    // variables
    const BF = X.EF_SP_SE_CP_CF_2_BF(EF, SP, SE, CP, CF);
    const BI = new Map();
    for (const [i, F] of BF.entries()) BI.set(F, i);

    // constraints
    let BT, CC;
    try {
      BT = X.BF_BI_EF_SE_CF_SC_2_BT(BF, BI, EF, SE, CF, SC);
      CC = X.FC_BF_BI_BT_2_CC(FC, BF, BI, BT);
    } catch (e) {
      return { error: { ok: false, stage: 'constraints', error: e.message, stack: (e && e.stack ? String(e.stack).split('\n').slice(0, 6).join(' | ') : '') } };
    }

    return { V, EV, EA, EF, FV, Vf, Ff, BF, BI, BT, CC, CF, FC, map, unmapped, origFaces };
  } catch (e) {
    return { error: { ok: false, stage: 'cell', error: e && e.message ? e.message : String(e) } };
  }
}

/** 把 DEFOX 内部 face id 的 FO 映射回输入面号（useRemap 时） */
function remapFO(FOraw, map, useRemap) {
  return useRemap ? FOraw.map(([f1, f2, s]) => [map[f1], map[f2], s]) : FOraw;
}

/**
 * 求 faceOrders（DEFOX flat-folder）。
 *
 * @param {Object} foldData - FOLD 对象（需有 vertices_coords / edges_vertices / edges_assignment；
 *                           有 faces_vertices 最好；无则 DEFOX 自建面，编号为它自己的）
 * @param {Object} [options]
 * @param {boolean} [options.side=true]   DEFOX 的 side 开关（== doc 的 + / - 面）
 * @param {number}  [options.limit=Infinity] 每个分量最多返回多少个解（Infinity = 全部）
 * @param {boolean} [options.remapFaces=true] 把 FO 的 face id 映射回输入 faces_vertices 下标
 * @returns {({
 *   ok: true, faceOrders: number[][], faceOrdersRaw?: number[][], faceMap?: object|null,
 *   unmapped?: number|null, facesUsed?: number, numSolutions?: string,
 *   perComponentSolutions?: number[], components?: number
 * } | {
 *   ok: false, stage?: string, error?: string, detail?: string, undefVf?: number,
 *   constraint?: string, faces?: number[], conflict?: any, component?: any
 * })}
 */
function computeFaceOrders(foldData, options = {}) {
  const limit = options.limit === undefined ? Infinity : options.limit;
  const ctx = buildContext(foldData, options);
  if (ctx.error) return /** @type {any} */ (ctx.error);
  const { EA, EF, Ff, BF, BI, BT, CC, CF, FC, map, unmapped, origFaces } = ctx;
  const useRemap = options.remapFaces !== false && !!origFaces && unmapped === 0;

  // presolve（由 EA 定初始序）
  const BA0 = SOLVER.EF_EA_Ff_BF_BI_2_BA0(EF, EA, Ff, BF, BI);
  const trans_count = { all: 0, reduced: 0 };
  const out = SOLVER.initial_assignment(BA0, BF, BT, BI, FC, CF, CC, trans_count);
  if (out.length === 3 && out[1].length !== undefined) {
    const [type, faces, conflict] = out;
    return {
      ok: false, stage: 'presolve', error: 'assign-error',
      constraint: CON.names[type],
      faces: Array.isArray(faces) ? faces.map((f) => (useRemap ? map[f] : f)) : faces,
      conflict,
    };
  }
  const BA = out;

  // solve
  const GB = SOLVER.get_components(BI, BF, BT, BA, FC, CF, CC, trans_count);
  const GA = SOLVER.solve(BI, BF, BT, BA.map((a) => a), GB, FC, CF, CC, limit);
  if (GA.length === undefined) {
    return { ok: false, stage: 'solve', error: 'component-error', component: GA };
  }
  const perComponentSolutions = GA.map((A) => A.length);
  const numSolutions = perComponentSolutions.reduce((n, k) => n * BigInt(k), BigInt(1));

  // pick solution #0 in each component → FO
  const Gi = perComponentSolutions.map(() => 0);
  const edges = X.BF_GB_GA_GI_2_edges(BF, GB, GA, Gi);
  const FOraw = X.edges_Ff_2_FO(edges, Ff);

  return {
    ok: true,
    faceOrders: remapFO(FOraw, map, useRemap),
    faceOrdersRaw: FOraw,
    faceMap: useRemap ? { defoxToInput: map } : null,
    unmapped: origFaces ? unmapped : null,
    facesUsed: ctx.FV.length,
    numSolutions: numSolutions.toString(),
    perComponentSolutions,
    components: GB.length - 1,
  };
}

/**
 * FO → BA0（DEFOX 变量赋值）。公式取自 DEFOX `defox/y.js` 的 `Y.FO_Ff_BF_2_BA0`
 * （符号依赖 Ff 面翻转）；`s === 0`（未知）不施加约束。
 *
 * @param {Array} faceOrders - [[f, g, s]]（face id 为 DEFOX 内部编号）
 * @param {number[]} Ff
 * @param {string[]} BF - DEFOX 变量 key 数组
 * @returns {number[]} BA0
 */
function faceOrdersToBA0(faceOrders, Ff, BF) {
  const BA_map = new Map();
  for (const entry of faceOrders) {
    const [f, g, o] = entry;
    if (o === 0) continue;
    const a1 = (Ff[g] ? ((o > 0) ? 1 : 2) : ((o > 0) ? 2 : 1));
    const a2 = (f < g) ? a1 : ((a1 === 1) ? 2 : 1);
    BA_map.set(M.encode_order_pair([f, g]), a2);
  }
  return BF.map((s) => (BA_map.has(s) ? BA_map.get(s) : 0));
}

/**
 * 用 DEFOX CSP 校验并补全一份 faceOrders（输入面号）。
 *   - 接受**部分** FO（缺的由 CSP 补全，取解 #0）
 *   - 与约束矛盾 → `{ok:false, stage:'presolve', error:'assign-error', ...}`
 *
 * @param {Object} foldData
 * @param {Array} faceOrders - [[f, g, s]]（输入 faces_vertices 下标）
 * @param {Object} [options] - side / limit / remapFaces（同 computeFaceOrders）
 * @returns {({ ok: true, faceOrders: number[][], faceOrdersRaw?: number[][], numSolutions?: string, perComponentSolutions?: number[] } | { ok: false, stage?: string, error?: string, detail?: string, undefVf?: number, constraint?: string, faces?: number[], conflict?: any, component?: any })}
 */
function inferFaceOrders(foldData, faceOrders, options = {}) {
  if (!Array.isArray(faceOrders)) return { ok: false, stage: 'input', error: 'faceOrders-not-array' };
  const limit = options.limit === undefined ? Infinity : options.limit;
  const ctx = buildContext(foldData, options);
  if (ctx.error) return /** @type {any} */ (ctx.error);
  const { Ff, BF, BI, BT, CC, CF, FC, map, unmapped, origFaces } = ctx;
  const useRemap = options.remapFaces !== false && !!origFaces && unmapped === 0;

  // 输入面号 → DEFOX 面号（逆映射）
  let foD = faceOrders;
  if (useRemap) {
    const inv = new Map();
    map.forEach((orig, di) => { if (orig >= 0) inv.set(orig, di); });
    foD = [];
    for (const [f, g, s] of faceOrders) {
      if (!inv.has(f) || !inv.has(g)) return { ok: false, stage: 'input', error: 'face-id-not-found' };
      foD.push([inv.get(f), inv.get(g), s]);
    }
  }

  const BA0 = faceOrdersToBA0(foD, Ff, BF);
  const trans_count = { all: 0, reduced: 0 };
  const out = SOLVER.initial_assignment(BA0, BF, BT, BI, FC, CF, CC, trans_count);
  if (out.length === 3 && out[1].length !== undefined) {
    const [type, faces, conflict] = out;
    return {
      ok: false, stage: 'presolve', error: 'assign-error',
      constraint: CON.names[type],
      faces: Array.isArray(faces) ? faces.map((f) => (useRemap ? map[f] : f)) : faces,
      conflict,
    };
  }
  const BA = out;

  const GB = SOLVER.get_components(BI, BF, BT, BA, FC, CF, CC, trans_count);
  const GA = SOLVER.solve(BI, BF, BT, BA.map((a) => a), GB, FC, CF, CC, limit);
  if (GA.length === undefined) {
    return { ok: false, stage: 'solve', error: 'component-error', component: GA };
  }
  const perComponentSolutions = GA.map((A) => A.length);
  const numSolutions = perComponentSolutions.reduce((n, k) => n * BigInt(k), BigInt(1));

  const Gi = perComponentSolutions.map(() => 0);
  const edges = X.BF_GB_GA_GI_2_edges(BF, GB, GA, Gi);
  const FOraw = X.edges_Ff_2_FO(edges, Ff);

  return {
    ok: true,
    faceOrders: remapFO(FOraw, map, useRemap),
    faceOrdersRaw: FOraw,
    numSolutions: numSolutions.toString(),
    perComponentSolutions,
  };
}

/**
 * 去掉 `edges_assignment === 'F'`（facet）的边并重建面。
 *
 * 背景：DEFOX flat-folder 对 F 线不友好 —— 实测官方 flat-crane.svg 的 4 条 F 线 →
 * `presolve: assign-error (taco-tortilla)`；同 CP 去掉这 4 条 F 线就能过。
 * 这里给一个「--drop-f」用的辅助：删 F 边 → 用 extractPlanarFaces 重建面。
 */
function dropFacetEdges(foldData) {
  const EA = foldData.edges_assignment || [];
  const EV = foldData.edges_vertices || [];
  const keep = [];
  for (let i = 0; i < EV.length; i++) if (EA[i] !== 'F') keep.push(i);
  if (!keep.length || keep.length === EV.length) return foldData; // 没有 F 线 → 原样
  const out = {
    ...foldData,
    edges_vertices: keep.map((i) => EV[i]),
    edges_assignment: keep.map((i) => EA[i]),
  };
  if (foldData.edges_foldAngle) out.edges_foldAngle = keep.map((i) => foldData.edges_foldAngle[i]);
  delete out.faces_vertices;
  // eslint-disable-next-line global-require
  const { extractPlanarFaces } = require('../../utils/crease-pattern-2d');
  out.faces_vertices = extractPlanarFaces(out);
  return out;
}

module.exports = { computeFaceOrders, inferFaceOrders, faceOrdersToBA0, dropFacetEdges };
