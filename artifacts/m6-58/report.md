# M6-58-A Flat-Folder → Line-Folder → Step-Folder (DEFOX) 源码继承与模块级对照

> 日期：2026-12-30 · 只读研究（未改任何生产代码/算法/数据；未改 baseline）
> 基准 commit：flat-folder `d500048` / line-folder `14d027e` / step-folder `215584b` / 本项目 `1b1dd32`
> 配套文件：
> - `repository-lineage.md`（谱系 + hash 对照 + 调用链）
> - `module-comparison.md`（五模块逐项对照）
> - `face-overlap-analysis.md`（重叠定义 + miyamotoTower 实测）
> - `constraint-variable-audit.md`（变量索引域 / 约束审计 / A–D）
> - `ef-contract-comparison.md`（EF 三态契约）
> - `diagnostics.json`（本轮复现数值）
> - 既有文件 `constraint-pair-semantics.json` / `ef-contract-audit.json` 保留未动

---

## 1. 一句话结论

**Flat-Folder 的 5 个核心算法（解析/折叠态/cell 重叠图/4 类约束/CSP 求解）在 Line-Folder 中逐字节未改，在 Step-Folder 中只增了折叠态 flap 变换与 BA 对齐扩展；本项目是 Step-Folder `src/flatfolder` 的机械移植（4 处防御补丁）。**

**本项目 BF/BI 的变量域不是"原始边邻接"，而是上游的折叠后 cell 共现（`EF_SP_SE_CP_CF_2_BF`）。miyamotoTower 的 `(71,112)` 缺失根因（修正版）：该对**不是正面积重叠**（独立几何裁剪：`area(71∩112)=0.00102`，占面 112 的 5.36e-6，是共线边界的 sliver），所以 BFS BF 不含它是**正确**的；真正错误的是 `CF[694]` 把这个 sliver 里的 71 算成与 112 共 cell（cell 对偶 14/1553 违例、CF 路径依赖 213/782），使 `ExF_fill_BT` 把共线接触误判成穿越，生成需要 `(71,112)` 的伪约束，进而在 `add_constraint` 崩 `reading '2'`。**

---

## 2. 谱系（详见 `repository-lineage.md`）

| 仓库 | commit | 关系 | 证据 |
|---|---|---|---|
| origamimagiro/flat-folder | `d500048` (2026-06-24) | 算法源头 | MIT；五模块完整 |
| origamimagiro/line-folder | `14d027e` (2026-07-09) | 独立仓库（非 fork），`src/flatfolder/*` 与 flat-folder **hash 逐字节相同** | 7 个同名文件 sha1 相同；compute.js 135/239-273 同序调用 |
| kei-morisue/step-folder | `215584b` (2026-11-30) | **GitHub fork of line-folder**（API parent 直证） | flatfolder 仅 conversion.js 多 1 行 import、note.js 1 行、gui.js 6 行；新增 `src/defox/*`、`src/linefolder/linear.js` |
| 本项目 | `1b1dd32` (2026-12-30) | vendored step-folder flatfolder（9 文件 CJS 机械转换） | 除转换外 constraints/solver/io/math/note/svg/avl 无逻辑差异；conversion.js 4 处本地补丁（conv:88/91, 205-219, 299-316） |

Step-Folder 的扩展（不改五模块核心）：
`Y.V_FV_EV_EA_FU_UV_2_Vf_Ff`（y.js:36，反射矩阵 + FU/UV flap）、`Y.FOLD_2_CELL_D`（y.js:213，小 eps）、`SOL2.additional_assignment`（solver2.js:7）、`Y.FO_Ff_BF_2_BA0`（y.js:16）、`LIN.linearize`（linear.js:40）。

项目自研、**不在上游**：`planarize-pipeline.js` / `planarize-bruteforce.js`（文件头声明"实验，不接入主流程"，仅 perf/audit 脚本调用）；生产 `index.js:132-136` 仍走 vendored `X.L_2_V_EV_EL`。

---

## 3. 九个审计问题（逐项回答）

1. **当前 DEFOX 实际继承了 Flat-Folder 的哪些算法？**
   全部五模块：`L_2_V_EV_EL` 平面化、`V_EV_2_VV_FV`/`V_FV_2_VV`/`EV_FV_2_EF_FE` 数据结构、`V_FV_EV_EA_2_Vf_Ff` 折叠态、`EF_FV_P_SP_SE_CP_SC_2_CF_FC` 重叠图、`EF_SP_SE_CP_CF_2_BF` 变量、`ExE/ExF_fill_BT`+`FC_BF_BI_BT_2_CC`+`FC_CF_CC_Bf_2_Bt3`、`CON` 四类约束 + `CON.build`、`SOLVER`（infer/propagate/initial_assignment/get_components/guess_vars/solve）。来源是 **Step-Folder（= line-folder fork）** 的 `src/flatfolder`。

2. **哪些算法在 Step-Folder 中被修改或扩展？**
   核心五模块几乎零改动（见 §2 hash 表）；扩展集中在：折叠态 `V_FV_EV_EA_FU_UV_2_Vf_Ff`（矩阵反射 + flap `FU/UV` + `RV/RM/UF` 边型，y.js:36-126）、cell 细分 `FOLD_2_CELL_D`（y.js:213，`L_eps_2_V_EV_EL`）、初始 BA 对齐 `SOL2.additional_assignment`（solver2.js:7-85，依赖 `H` 铰链）、`FO→BA0`（y.js:16）、线性层排序（linear.js:5/40）。

3. **当前 BF/BI 是否错误地把原始边邻接当层序变量索引域？**
   **否。** `index.js:139` 调 `X.EF_SP_SE_CP_CF_2_BF`（`conversion.js:557-612`），输入是 `CF`（折叠态 cell 共现）。原始边邻接只在 `ExE_fill_BT` 的 `SE→ExE` 出现（`conversion.js:627-652`），那是**约束来源**。真实缺陷是 BFS 生成器依赖的 cell 对偶不变量被破坏（见 §4）。

4. **上游是否独立维护面邻接、面重叠、层序变量三种关系？**
   是，且三者分开：
   - 面邻接：`EF`（边→面，`EV_FV_2_EF_FE`）与 `FE`（面→边）；`FV`（面→顶点）。
   - 面重叠：`CF/FC`（cell↔face，折叠态正面积）→ BF 直接由它派生（`conversion.js:519-589`）。
   - 层序变量：`BF/BI`（`BF` 是无向 face pair 编码，`BI` 是 `Map<key,int>`）；约束表 `BT` 仅按变量号索引。
   - 另有 `ExE`（边-边重叠）、`ExF`（边-面穿越）、`CC`（taco-tortilla 连通分量）三种派生结构，均不是原始邻接。

5. **上游如何处理只共享顶点、不共享边的两个面？**
   无任何"共享顶点"专用路径。只有两种进入关系的方式：(a) 折叠后共处一个 cell（正面积）→ 进 BF（`conversion.js:519-589`）；(b) 折叠后有 proper 边-边交或边-面穿越 → 进 ExE/ExF 约束（`603-692`）。仅共享顶点且无重叠/无穿越 → 无变量无约束。miyamotoTower 的 71/112 表面上"共 cell 694"，但独立几何验证显示 cell 694 只是共线边界间的 0.0247 sliver（质心不在 71 内），不算 (a)。

6. **上游如何表示零面边、单面边界边、双面内部边？**
   `EV_FV_2_EF_FE`（flat-folder `conversion.js:400-435`；项目 `424-459`）：
   - 双面：`EF[i] = [f0, f1]`（槽位由 `(v2<v1)` 决定）
   - 单面：`EF[i] = [f]`（另一槽 `undefined`）
   - 零面：**`EF[i] = [undefined]`**（上游同样如此）
   详见 `ef-contract-comparison.md`。

7. **上游对非凸面、退化面、悬挂边、不连通面图的限制？**
   - 非凸：算法不假设凸（`V_FV_EV_EA_2_Vf_Ff` 用局部标架逐点映射，`338-399`），但要求每面是简单多边形；
   - 退化/自交面：无显式校验；`V_FV_2_VV` 的 while 无 guard（上游 `262-293`；项目 `conversion.js:299-316` 自行补了 `seenPrev/seenWalk`）；
   - 悬挂边：无 faces 时 `V_EV_2_VV_FV` 可能卷入桥边生成伪面；有 faces 时零面边产出 `[undefined]` 并污染 SF_map/CF（`448`）；
   - 不连通面图：`V_FV_EV_EA_2_Vf_Ff` 从 `FV[0]` 出发 Prim，不连通部分 `Vf=undefined`（只 `debugger`，`397`）；项目 `index.js:120-127` 判 `vf-undefined`。

---

## 4. M6-57 根因验证（A–D，详见 `constraint-variable-audit.md`）

复现数据（`diagnostics.json`）：
- 输入 `U:104 / M:20 / V:56 / F:88 / B:4`；rebuild 后 `V140 E289 F147`；EF 长度 `{0:3, 1:4, 2:282}`
- 平面化 `P776 SP1557 eps_i=3`，`cells=782`
- `BF_EF_SP_SE=1244` vs `BF_CF_2_BF=1245`，差集恰为 `[[71,112]]`
- `CF[694]=[2,4,11,13,25,27,47,71,112]`（面积 0.0247）；`FC[71]∩FC[112]={694}`
- ExF 共 2310 条约束，2 处缺 pair：`e=138 [71,113]+f3=112 → [71,112]`；`e=227 [112,46]+f3=71 → [112,71]`
- BF 生成器现象：BFS 首访 694 来自 cell 735 经 seg 113（`SP[47,48] SE[105] SC[735,694]`），`SF_map=[16,13]`，但 `CF[735] Δ CF[694]={13,16,71,127}`（4 面）→ 71 不在 SF_map → (71,112) 不入 BF
- 对偶违例：**14/1553** 条双 cell segment 的 `CF XOR ≠ SF_map`；改 BFS 起点 694 后 **213/782** 个 cell 的 CF 不同（路径依赖）
- 几何来源：折叠态 **15 个面自交**（展开态 0）；face 127 的边 80→104 与 83→106 在 `(254.16,257.41)` 相交（正是 seg 91/93 位置）
- **独立几何验证（新增）**：Sutherland–Hodgman 精确裁剪得 `area(71∩112)=0.0010157`（面 71 面积 524.65、面 112 面积 189.47 → 占比 5.36e-6）；`area(71∩113)=0`（负对照）、`area(112∩113)=187.80`（正对照）、`area(71∩46)=524.65`（真重叠）；cell 694 质心 `(245.7168,256.1424)` 在 112 内、不在 71 内；edge 138 与 face 112 的边 `82→128` 共线（偏差 ~5e-4）

**A.** `(71,112)` **不应成为**层序变量（无正面积重叠，只是边界 sliver）；`CF_2_BF` 含它是被 sliver cell 694 误导；`EF_SP_SE_CP_CF_2_BF` 不含它是**正确**的。
**B.** 是，变量应由折叠后正面积重叠产生（上游即如此）；当前缺陷在 cell 对偶一致性/退化 sliver 处理，而非"边邻接"。
**C.** 无公共边但折叠后**确实重叠**：走 `CF→BF` + `ExE/ExF/transitivity`；但 71/112 并不属于这种情况（仅共线接触）。
**D.** **会，且本次实际发生**：`ExF_fill_BT` 把共线边界接触（sliver）误判为"穿越"，生成前提不成立的伪约束 `[71,113,112,112]` 与 `[112,46,71,71]`；因所需 pair 不在真实重叠图里，`add_constraint` 取到 undefined 后崩（`conversion.js:624`）。

---

## 5. 最终结论（按执行边界，只给判断，不改生产）

### 5.1 值得直接借鉴
1. **数据结构与编码约定**（`V/VV/EV/EA/EF/FV/FE/CF/FC/BF/BI/BT/BA/GB/GA/GI/FO` + `M.encode_order_pair`）—— 已在用，继续沿用。
2. **`CON.implied` 预计算表 + `solver.infer` 查表传播**（constraints.js:35-100；solver.js:8-27）—— 确定性高、可测，直接沿用。
3. **transitivity 动态展开 + `FC_BF_BI_BT_2_CC` 剪枝**（conversion.js:705-770；solver.js:115-119）—— 直接沿用。
4. **`EV_EA_Ff_BF_BI_2_BA0` 由 EA 直接定初始序**（solver.js:181-193）—— 沿用。
5. **Step-Folder 的 `Y.FO_Ff_BF_2_BA0` 公式** —— 若本项目 `faceOrdersToBA0` 与之有差异，可对照借鉴（本轮只读，未改）。

### 5.2 需要重新设计（本轮不实施）
1. **`EF_SP_SE_CP_CF_2_BF` 的 BFS 首访依赖**：应改为直接由 `CF` 生成（上游现成备选 `CF_2_BF`, conversion.js:519-532），**但必须先过滤 sliver cell**（否则会把 `(71,112)` 这类伪重叠加进 BI —— 本实例多出的恰是伪对），或在生成前断言 cell 对偶一致性（`CF[c1] Δ CF[c2] == SF_map`）。
2. **`add_constraint` 的缺失 pair 防御**（conversion.js:622-624）：`BI.get` 为 undefined 时明确报错/记录，而不是 `debugger` 后崩。
3. **零面边 EF 契约**：统一 `[]`（A1 方向）并在 SF_map/CF 跳过 0 长 EF；同时 `Ctop_SC_SE_EF_Ff_2_SD` 的 `[fi,fj]=EF[ei]` 解构需要长度守卫。
4. **自动修复链（`rebuildFaces`）输出质量**：15 个折叠态自交面 / EA 104 条 `U` 被当作折线翻转 / 近共线重合边界（71 与 112 差 ~5e-4）→ 修复后应先校验面自交、EA 一致性、sliver cell 再进 DEFOX。
5. **ExF 的"穿越"判定**：`CF[c1]∩CF[c2]` 只能证明 f3 在两侧，不代表 f3 内部穿过该 segment；应增加"正面积"或"proper 交"检查。

### 5.3 不适用于当前 84 例数据
1. **Step-Folder 的 `FU/UV` flap 顶点与 `RV/RM/UF` 边型折叠态**（y.js:36-126）—— 项目/84 例 FOLD 没有这些字段；引入成本高、收益 0。
2. **`SOL2.additional_assignment` 依赖的 `H` 铰链字段**（solver2.js:7-85）—— 84 例输入无 `H`。
3. **`FOLD_2_CELL_D` 的更细 eps 重划分**（y.js:213）—— 与本轮问题无关；且 `L_eps_2_V_EV_EL` 成本高。
4. **`planarize-pipeline` / `planarize-bruteforce` 替代 `L_2_V_EV_EL`** —— 目前不是生产路径，84 例上只是 perf baseline 实验；本轮不动。

### 5.4 （用户原文第 4 条截断，以下为 Jev 补充，非原题）
按"数据/契约层缺陷"归类：零面边 `[undefined]`、`REBUILD` 后的折叠态自交面、CF 路径依赖、BI 与 ExF 的循环依赖 —— 都属于 **数据/契约层**，不是五模块算法本身缺陷。

---

## 6. 执行边界核对
- 未修改 `src/` 生产代码；未改算法；未删重复边；未跳过缺失 constraint；未改 EF/BF/BI 生产数据；未更新 performance baseline；未提交生产代码。
- 本轮新增仅本目录文档与 `diagnostics.json`（诊断脚本在 `/tmp/m6-58/`，未入库）。


---

## 附：M6-58 前序 report 原文（2026-12-30 07:05 版本，保留备查）

# M6-58 两个数据契约的语义审计

## B. constraints 缺失 pair（先做）

生成链：
- `ExF_fill_BT`：`EF[e].length==2` 的边 e（`[f1,f2]`）→ 取 cell 里的 `f3`
- 若 `check_overlap([f1,f2],BI) != 1` → `tortilla_tortilla [f1,f2,f3,f3]`
- `type_F_2_pairs(2) = [[A,C],[B,D]]` → 需要 `(f1,f3)`、`(f2,f3)` 都在 BI 里

实例：
- **edge 138**：EV [82,83]，EF [71,113]；BI 无 (71,113)
- f3 = 112（cell 119 含 112、113；cell 694 含 71、112）
- 缺 pair：**[71,112]**、[112,71]
- FV[71]=[83,82,116,106] · FV[112]=[82,120,85,128] → 只共享顶点 82

未定：face 只共享顶点时 tortilla_tortilla 是否在几何/拓扑语义上成立。

## A. EF 三态契约

| 边类型 | EF 语义 |
|---|---|
| 内部边 | [f1,f2] |
| 单侧边界边 | [f1] |
| 零面边 | 现产出 [undefined]（A1 实验应为 []） |

消费者：472/562 遍历 EF → undefined 进 CF（A0 崩）；642/701 `length!=2` 守卫跳过；833 解构 `[fi,fj]`。
A3（保留边但阻止进 SF_map）未执行。

## 未做

- 84 例回归
- A3
- 未改生产代码
