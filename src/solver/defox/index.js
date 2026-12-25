/**
 * DEFOX flat-folder (vendored) — faceOrders 求解 API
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
 * 求 faceOrders（DEFOX flat-folder）。
 *
 * @param {Object} foldData - FOLD 对象（需有 vertices_coords / edges_vertices / edges_assignment；
 *                           有 faces_vertices 最好；无则 DEFOX 自建面，编号为它自己的）
 * @param {Object} [options]
 * @param {boolean} [options.side=true]   DEFOX 的 side 开关（== doc 的 + / - 面）
 * @param {number}  [options.limit=Infinity] 每个分量最多返回多少个解（Infinity = 全部）
 * @param {boolean} [options.remapFaces=true] 把 FO 的 face id 映射回输入 faces_vertices 下标
 * @returns {{ok:boolean, stage?:string, error?:string, ...}}
 */
function computeFaceOrders(foldData, options = {}) {
  const side = options.side !== false;
  const limit = options.limit === undefined ? Infinity : options.limit;
  const remapFaces = options.remapFaces !== false;

  ensureBuilt();

  const origFaces = Array.isArray(foldData.faces_vertices) ? foldData.faces_vertices : null;
  const doc = JSON.stringify(foldData);

  const imported = IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE(doc, 'fold', side);
  const [V, VV, EV, EA, EF, FV, FE] = imported;
  if (V === undefined) return { ok: false, stage: 'import', error: 'import-failed' };

  // face index map: DEFOX (sorted) -> input faces_vertices index
  const map = FV.map((F) => (origFaces ? origFaces.findIndex((G) => faceKey(G) === faceKey(F)) : -1));
  const unmapped = map.filter((i) => i < 0).length;
  const useRemap = remapFaces && origFaces && unmapped === 0;

  // 折叠态 Vf / Ff
  const [Vf, Ff] = X.V_FV_EV_EA_2_Vf_Ff(V, FV, EV, EA);
  const undefVf = Vf.filter((p) => p === undefined).length;
  if (undefVf > 0) {
    return {
      ok: false, stage: 'folded-state', error: 'vf-undefined', undefVf,
      detail: 'faces_vertices do not cover all vertices (or face graph disconnected)',
    };
  }

  // cell graph
  const L = EV.map((p) => M.expand(p, Vf));
  const [P, SP, SE, eps_i] = X.L_2_V_EV_EL(L);
  if (P.length === 0) return { ok: false, stage: 'cell', error: 'precision-error' };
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
    return { ok: false, stage: 'constraints', error: e.message };
  }

  // presolve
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

  const faceOrders = useRemap
    ? FOraw.map(([f1, f2, s]) => [map[f1], map[f2], s])
    : FOraw;

  return {
    ok: true,
    faceOrders,
    faceOrdersRaw: FOraw,
    faceMap: useRemap ? { defoxToInput: map } : null,
    unmapped: origFaces ? unmapped : null,
    facesUsed: FV.length,
    numSolutions: numSolutions.toString(),
    perComponentSolutions,
    components: GB.length - 1,
  };
}

module.exports = { computeFaceOrders };
