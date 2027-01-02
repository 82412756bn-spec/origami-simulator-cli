# M6-58-A 仓库谱系（Flat-Folder → Line-Folder → Step-Folder/DEFOX → 本项目）

> 研究日期：2026-12-30（Asia/Shanghai）
> 方法：GitHub API 元数据 + codeload tarball 源码逐文件 sha1/内容 diff + 本地 step-folder 克隆。全程只读。

## 0. 证据口径

| 仓库 | 角色 | commit | 日期 | 来源 |
|---|---|---|---|---|
| `origamimagiro/flat-folder` | 原始算法库（Flat-Folder） | `d50004815fb738d009e5b87b2307fbaefa717ef0` | 2026-06-24 | GitHub API `commits?per_page=5` main HEAD；tarball `codeload.github.com/origamimagiro/flat-folder/tar.gz/refs/heads/main` |
| `origamimagiro/line-folder` | Line-Folder（独立仓库） | `14d027e2c3fff4806a8473762702dd5ba036e339` | 2026-07-09 | GitHub API main HEAD；tarball `.../line-folder/tar.gz/refs/heads/main` |
| `kei-morisue/step-folder` | Step-Folder / DEFOX | `215584b52f4e4e99bc8d661e53f449195e186f87` | 2026-11-30 | 本地克隆 `~/文档/defox-source`（remote origin = step-folder）；API 最新 commit 与本地 HEAD 一致 |
| `origami-simulator-cli`（本项目） | 消费方 | `1b1dd328c7720790f50d4b4b08f946920e0d7dd6` | 2026-12-30 | 本地 `git log` |

GitHub 元数据（API `/repos/...`）：
- `origamimagiro/flat-folder`: fork=false, created 2022-07-19, license MIT
- `origamimagiro/line-folder`: fork=false, created 2022-11-12, license MIT
- `kei-morisue/step-folder`: **fork=true, parent=`origamimagiro/line-folder`**, created 2024-06-27, pushed 2026-11-30, license MIT
- `kei-morisue/flat-folder`: fork=true, parent=`origamimagiro/flat-folder`, created 2023-05-24, pushed 2023-07-14（存在但不作为本次上游基线）

> 限制说明：tarball 没有 git 历史，无法做逐 commit 的 `git log` 溯源；谱系结论来自 **fork 关系（API）+ 文件内容哈希 + 各仓库 README**。凡涉及"哪一行先出现"的推断均标注为推断。

## 1. 谱系结论（带证据）

### 1.1 Flat-Folder 是算法源头
`flat-folder-main/src/` 包含完整五模块：`io.js`（FOLD 解析）、`conversion.js`（数据结构/折叠态/重叠图/约束生成）、`constraints.js`（约束语义表）、`solver.js`（CSP 求解）、`compute.js`（worker 管线）。

### 1.2 Line-Folder 是独立仓库，**逐字节复制**了 Flat-Folder 的 `src/flatfolder/`
`origamimagiro/line-folder` **不是 GitHub fork**（API fork=false），但 `src/flatfolder/` 下 7 个同名文件与 flat-folder main **sha1 完全相同**（见 §2 表）。

- `line-folder/src/compute.js`（52162 B）是 Line-Folder 自己的交互模拟层：第 114–135 行按 Flat-Folder 相同顺序调用 `V_EV_2_VV_FV` / `EV_FV_2_EF_FE` / `L_2_V_EV_EL` / `EF_FV_P_SP_SE_CP_SC_2_CF_FC` / `EF_SP_SE_CP_CF_2_BF`；第 239–273 行调用 `BF_BI_EF_SE_CF_SC_2_BT` / `FC_BF_BI_BT_2_CC` / `SOLVER.initial_assignment` / `get_components` / `solve`。
- 差别仅在调用参数：Line-Folder 的 `solve` 传 `lim = Infinity`（compute.js:273），且 `BA0` 由外部传入（compute.js:236）。
- **结论**：五模块的核心算法在 Line-Folder 中**零修改**（hash 相同即证）。

### 1.3 Step-Folder（DEFOX）fork 自 Line-Folder，核心五模块几乎不变，新增层在 `src/defox/`
`step-folder/README.md` 原文："This software is a branch of [Line-Folder] ... And deeply based on the estimation algorithms of [Flat-Folder]"。

`step-folder/src/flatfolder/` 与 `flat-folder/src/` 逐文件比较：

| 文件 | 结果 |
|---|---|
| `constraints.js` / `solver.js` / `io.js` / `math.js` / `avl.js` / `svg.js` / `parallel.js` | **逐字节相同** |
| `conversion.js` | 仅多一行 `import { PAR } from "./parallel.js";`（且函数体中未见使用，grep 只命中第 5 行） |
| `note.js` | 仅 1 行差异（`start_check` 的 `lim` 计算去掉 `A.length == undefined` 分支） |
| `gui.js` | 6 行差异（UI 层） |

Step-Folder 真正的扩展在 `src/defox/` 与 `src/linefolder/`：

| 扩展函数 | 文件:行 | 作用 |
|---|---|---|
| `Y.V_FV_EV_EA_FU_UV_2_Vf_Ff` | `src/defox/y.js:36` | 新折叠态计算：反射矩阵 (A,b) 逐面传递，支持 flap 顶点 `FU/UV` 与额外边赋值 `RV/RM/UF` |
| `Y.FOLD_2_CELL_D` | `src/defox/y.js:213` | 用更小 `eps`（`L_eps_2_V_EV_EL`）重算更细 cell 划分 |
| `Y.FOLD_CELL_2_BF_BI` | `src/defox/y.js:147` | 仍用 `X.EF_SP_SE_CP_CF_2_BF` 生成 BF/BI（与 Flat-Folder 一致） |
| `Y.FOLD_CELL_2_BF_BI_GB_GA` | `src/defox/y.js:156` | presolve 后额外调 `SOL2.additional_assignment`（`src/defox/solver2.js:7`）与 `DIFF.infer_BA` |
| `SOL2.additional_assignment/align_face/align_edge` | `src/defox/solver2.js:7/22/53` | 由 `H`（铰链边）在 cell 内对齐面序，补 BA 赋值 |
| `Y.FO_Ff_BF_2_BA0` | `src/defox/y.js:16` | 把 FO 转回 BA0（反向接口，Flat-Folder 没有） |
| `LIN.serialize / LIN.linearize` | `src/linefolder/linear.js:5/40` | 拓扑排序面层，用于"线性折叠"展示 |
| `Y.BF_GB_GA_GI_Ff_2_FO` | `src/defox/y.js:352` | 沿用 `X.BF_GB_GA_GI_2_edges` + `X.edges_Ff_2_FO` |

> 结论：**Step-Folder 没有修改五模块的算法**（除折叠态变换增加 FU/UV 版本）；它扩展的是"折叠态计算 + 初始赋值对齐 + 展示"。

### 1.4 本项目 `src/solver/defox/` 是 Step-Folder `src/flatfolder/` 的 CJS 机械移植
`src/solver/defox/*.js` 共 9 个 vendored 文件（`conversion/constraints/solver/io/math/note/avl/svg/parallel`），文件头声明 "vendored from defox (step-folder) src/flatfolder/conversion.js ... ESM -> CJS mechanical conversion"。

逐文件与 step-folder 对比（除 import/export/module.exports/注释外）：
- `constraints.js` / `solver.js` / `io.js` / `math.js` / `note.js` / `svg.js` / `avl.js`：**无逻辑差异**
- `conversion.js`：**有 4 处本地补丁**（全部是防御/诊断，不改算法语义）：
  1. 项目 `conversion.js:91` `if (si === sj) { return 0; }`（上游无）
  2. 项目 `conversion.js:88` 由 `pi != undefined` 改为 `pi != null`
  3. 项目 `conversion.js:205-219` `DEFOX_DEBUG_T` 诊断输出（行为不变，仍返回 `[[],[],[]]`）
  4. 项目 `conversion.js:299-307 / 309-316` `V_FV_2_VV` 加 `seenPrev` / `seenWalk` 防死循环（malformed face 会成环）

项目新增（上游没有）：
- `src/solver/defox/planarize-pipeline.js`（865 行）：自研暴力平面化流水线（`mergeCollinear → planarizeLines → repairSnap → sliverCollapse → tSplit4 → splitInteriorHits → tSplit4 → repairTies`），文件头明写"实验，不接入主流程"。
- `src/solver/defox/planarize-bruteforce.js`（152 行）：O(n²) 求交 + 并查集吸附，替代 `X.L_2_V_EV_EL` 的实验版本。
- `src/solver/defox/index.js`（342 行）：包装 API（`computeFaceOrders` / `inferFaceOrders` / `faceOrdersToBA0`），**生产路径仍走 vendored 的 `X.L_2_V_EV_EL`**（index.js:132-136）。

### 1.5 调用链对照（Flat-Folder compute.js → 本项目 index.js）

| 阶段 | Flat-Folder `compute.js` | 本项目 `index.js` |
|---|---|---|
| 导入 FOLD | `doc_type_side_2_fold`（28-46）→ `IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE`（30-31） | `buildContext`（index.js:68 起）→ 同一 `IO` 函数 |
| 折叠态 | `X.V_FV_EV_EA_2_Vf_Ff`（40） | index.js:119 |
| cell 图 | `get_cell`（50-78）：`L_2_V_EV_EL`(55) → `V_EV_2_VV_FV`(64) → `EV_FV_2_EF_FE`(68) → `EF_FV_P_SP_SE_CP_SC_2_CF_FC`(73) | index.js:132-136 |
| 变量 BF/BI | `build_variables`（79-90）：`X.EF_SP_SE_CP_CF_2_BF`(84) + BI(85-86) | index.js:139-140 |
| 约束 | `build_constraints`（91-109）：`BF_BI_EF_SE_CF_SC_2_BT`(95) + `FC_BF_BI_BT_2_CC`(106) | index.js:146-147 |
| 初值 | `presolve`（110-139）：`EF_EA_Ff_BF_BI_2_BA0`(115) + `initial_assignment`(117) + `get_components`(132) | index.js:189-204 |
| 求解 | `solve`（140-160）：`SOLVER.solve`(143) | index.js:205 |
| 输出 | `Gi_2_CD_FO`（161-169）：`BF_GB_GA_GI_2_edges`(165) + `edges_Ff_2_FO`(167) | index.js:214-215 |

## 2. 同名文件 sha1 对照（前 8 位）

| 文件 | flat-folder `d500048` | line-folder `14d027e` | step-folder `215584b` | 本项目 `1b1dd32` |
|---|---|---|---|---|
| `avl.js` | `2edafbfc` | `2edafbfc` | `2edafbfc` | `f1d021b0` (CJS) |
| `constraints.js` | `20ae3245` | `20ae3245` | `20ae3245` | `fb08b81e` (CJS) |
| `conversion.js` | `d74f00f2` | `d74f00f2` | `ef1d48a1` (+1 import) | `212a4e72` (CJS + 4 patches) |
| `math.js` | `1a5540a7` | `1a5540a7` | `1a5540a7` | `584c2502` (CJS) |
| `note.js` | `a5a6348c` | `a5a6348c` | `08557484` (1 line) | `eb9f41ea` (CJS) |
| `solver.js` | `61cd3445` | `61cd3445` | `61cd3445` | `a96f651f` (CJS) |
| `svg.js` | `fb393dad` | `fb393dad` | `fb393dad` | `35ffa2a7` (CJS) |

## 3. 置信度

- **高**：文件逐字节相同 / fork 关系 / commit sha（API 与本地 git 核对）。
- **中**：Line-Folder 与 Flat-Folder 的先后关系（从作者、日期、README 与复制内容推断；无 git 历史直证）。
- **低/未验证**：把 `PAR` import 加进 `conversion.js` 的动机（代码里未使用，属于推测：可能为与 `parallel.js` 共享 worker 做准备）。
