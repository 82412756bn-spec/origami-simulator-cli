# M6-58-A 五模块源码级对照

> 基准：flat-folder `d500048` / line-folder `14d027e` / step-folder `215584b` / 本项目 `1b1dd32`
> 行号均指各仓库对应文件。flat-folder 与 line-folder 的 `src/flatfolder/*` hash 相同，下文合称"上游 flatfolder"。

---

## 模块 1：FOLD 输入解析、顶点/边/面数据结构、面提取

### 上游（flat-folder）
| 项 | 位置 | 内容 |
|---|---|---|
| FOLD 解析 | `src/io.js:178-219` `FOLD_2_V_EV_EA_VV_FV` | 读 `vertices_coords` / `edges_vertices`（端点排序 `v1<v2`，188-189）/ `edges_assignment`（缺省全 `U`，194-200）/ `faces_vertices`（有则 `M.sort_faces(FV,V)` 按面积降序**原地重排**，201-204）；无 `faces_vertices` 时用 `L_2_V_EV_EL` 从边建图（206-216） |
| 方向归一 | `src/io.js:267-275` | 若首面有向面积 <0 → 翻转 EA 并反序 FV；`side=false` 再翻转 |
| 洞剔除 | `src/io.js:277-283` | `EV_FV_2_EF_FE` 后删掉"所有边都为 B"的面（holes），若删了则重建 EF/FE |
| 边界赋值 | `src/io.js:284-288` | `EF[i].length==1` → `EA[i]="B"` |
| 顶点邻接 | `conversion.js:223-261` `V_EV_2_VV_FV` | 按极角排序邻接，half-edge 走 `previous_in_list` 提取面；`FV.pop()` 去掉外轮廓面（258-259） |
| 面→顶点邻接 | `conversion.js:262-293` `V_FV_2_VV` | 从 FV 的 next/prev 映射重建 VV（输入已有 faces 时 io.js:204 用这个） |
| EF/FE | `conversion.js:400-435` `EV_FV_2_EF_FE` | `EF[i]` 两槽按方向 `(v2<v1)?0:1` 写入；若只有一侧有面折叠成长度 1（414-420）；**两侧都没有面 → `[undefined]`** |
| 合法性辅助 | `conversion.js:294-337` `V_VV_EV_EA_2_VK` | Maekawa/Kawasaki 偏差（VK），不参与建图 |

数据约定（`src/NOTATION.txt:37-70`）：`V/VV/EV/EA/EF/EL/FV/Pf/Vf/Ff`、`P/SP/SE/CP/SC/CF/FC`、`BF/BT/BA/GB/GA/GI/FO`。

### 本项目
- `src/solver/defox/io.js` / `conversion.js` 与上游逐字节同源（除机械转换），**无算法差异**。
- `conversion.js:291-316`（项目）在 `V_FV_2_VV` 加了 `seenPrev`/`seenWalk` 防死循环 —— 上游无此保护（上游在 malformed face 上可能无限 push）。
- `src/solver/defox/index.js:74-110` 是项目的导入包装：`faces_vertices: []` 走"无 faces"分支；失败时统计"面边不在 edges_vertices"的数量；`FV` 经 `M.sort_faces` 后按顶点集合 `faceKey` 映射回输入面号（index.js:110-112, 145）。
- 额外的数据修复工具（项目自研，上游无）：`src/utils/normalize-faces.js`、`src/utils/rebuild-faces.js`（剪悬挂点 → `splitEdgesAtVertices` → `extractPlanarFaces`）。

### 结论 / 可否借鉴
- 数据结构与命名可直接沿用（已在用）。
- **风险**：`M.sort_faces` 会改 face id（已知，index.js 已做 remap）；`V_FV_2_VV` 对 malformed face 无保护（项目补丁是必要防御，建议保留）。

---

## 模块 2：折叠态坐标计算（Vf、M/V 传播、刚体变换）

### 上游（flat-folder）
`conversion.js:338-399` `V_FV_EV_EA_2_Vf_Ff`：
1. `EA_map` 用 `M.encode_order_pair` 编码无向边，`EF_map` 用有向 `encode([v2,v1])` 编码（339-349）。
2. 起点 = `FV[0]` 首条边 `[v1,v2]`（350-355）。
3. Prim 式优先队列（357-396）：队列项 `[face, i1, i2, len, parity]`，**按边长降序**取面（跨边时 `len = M.distsq(V[vi],V[vj])` 作优先级，379-392）。
4. 局部刚体变换（366-377）：
   - 展开系 `x = unit(V[i2]-V[i1])`、`y = perp(x)`；
   - 折叠系 `xf = unit(Vf[i2]-Vf[i1])`、`yf = perp(xf)`；
   - 面内每个未定顶点 `vj`：`dx = xf·dot(v,x)`，`dy = yf·dot(v,y)·(s?1:-1)`，`Vf[vj]=dx+dy+Vf[i1]`。
5. 奇偶翻转：`Ff[fi] = !s`（364）；跨边时 `a ∈ {M,V,U}` → `new_s = !s`，否则保持（382）。
6. 记录 `EF_map` 只用于寻找相邻面，顶点位置只写一次（372-378）。
7. 未定义顶点触发 `debugger`（397）。

### Step-Folder 扩展
`src/defox/y.js:36` `Y.V_FV_EV_EA_FU_UV_2_Vf_Ff(V,FV,EV,EA,FU,UV)`：
- 用 **2×2 反射矩阵** `A0 = I - 2·proj(R·d)` 与平移 `b0` 替代标量奇偶（y.js:60-126），沿面图用 `N.matmul/matadd/apply` 组合；
- 支持 flap 顶点 `FU/UV`（面是四边形拆成多个 flap，y.js:84-90）与额外边类型 `RV/RM/UF` 也触发翻转（y.js:98）；
- `seen.add(0)` 提前标记起始面（y.js:55）。

### 本项目
- 只用上游版 `V_FV_EV_EA_2_Vf_Ff`（`src/solver/defox/conversion.js:362-423`），**不处理 FU/UV**；`planarize-pipeline.js:22-32` 的 `foldToLines` 对 `Vf===undefined` 的顶点回落原始坐标 `V2[i]`（这是 pipeline 实验层，不是生产路径）。
- 生产路径 `index.js:119-127`：`Vf` 出现 undefined 直接返回 `stage:'folded-state', error:'vf-undefined'`（触发命令层 `rebuildFaces` 自动修复链）。

### 可否借鉴 / 风险
- Step-Folder 的矩阵写法等价于"边长奇偶反射"，若只处理普通折痕图无收益；**仅当要支持 flap/辅助顶点（FU/UV）或 RV/RM/UF 边型时才需引入**，且要改 IO 与数据结构（高成本）。
- 上游 `V_FV_EV_EA_2_Vf_Ff` 依赖 EA 的 `M/V/U` 语义；本数据中 `U`（未赋值）被当作折线翻转 —— 危险：miyamotoTower 原输入 `U:104`，会制造不一致折叠态（见 `face-overlap-analysis.md` §4）。**这是数据层风险，不是算法 bug**。

---

## 模块 3：面重叠检测（overlap graph、face overlap pairs）

### 上游（flat-folder）
1. **线段平面化** `L_2_V_EV_EL`（`conversion.js:7-28`）：对 eps 尝试多个尺度（i=3..27，`eps=d/2^i`），当"顶点数/边数连续 3 次稳定"时选 `eps_i`；内部用 `L_eps_2_V_EV_EL`（29-222，sweep + AVL + 线段交叉切分）。若仍残留 T 型/未闭合（`T.length != 0`）→ 返回 `[[],[],[]]`（200）。
2. **cell 图** `EF_FV_P_SP_SE_CP_SC_2_CF_FC`（443-518）：
   - `SF_map`：每条 segment → `SE[i]` 里各边的 `EF` 面集合的并（444-453）。
   - `SC_map`：有向 segment → cell（454-461）。
   - 从"只有 1 个 cell 且最长"的边界 segment 起始 BFS（464-479），`CF[ci] = SF_map(该 segment)`；
   - 跨 segment 到未访问 cell 时：`CF[cj] = CF[ci]` 对 `SF_map(segment)` 做**逐个 face 对称差**（499-505）——即 "跨过这条线 = 这些面进出重叠栈"。
   - `FC` 由 `CF` 反建（510-516）。
3. **变量集合 BF**（两种实现，`compute.js:84` / `line-folder compute.js:135` 用第 2 种）：
   - `CF_2_BF`（519-532）：直接对每个 cell 内所有 face 两两成对 —— **纯折叠重叠定义**。
   - `EF_SP_SE_CP_CF_2_BF`（533-589）：从 cell 0 起 BFS；初始放 `CF[0]` 的全对（555-561）；跨 segment 时，取 `SF_map(k)` 中满足 `fi ∈ CF[cj] 且 fi ∉ CF[ci]` 的"新进入面" `fi`，与 `CF[cj]` 内所有面成对（577-583）。**依赖不变量 `CF[cj] = CF[ci] Δ SF_map(k)`**。
4. **边-边重叠** `ExE_fill_BT`（603-652）：`ExE[a]` = 与 a 同属一个 segment（`SE` 里共存）的边集合（604-613）→ "properly overlapping edges"。
5. **边-面穿越** `ExF_fill_BT`（653-692）：对 `SC[i].length == 2` 的 segment，取 `CF[c1] ∩ CF[c2]` = 穿越该 segment 的面 `f3`，对每个 `ei ∈ SE[i]` 记 `ExF[ei].add(f3)`（654-672）。
6. `check_overlap(p, BI)`（590-592）：**只是查 BI 里有没有这对**，不做几何计算。

### Step-Folder
- `Y.FOLD_2_CELL`（y.js:202-211）与 flat-folder `get_cell` 完全同序。
- `Y.FOLD_2_CELL_D`（y.js:213-235+）：用 `L_eps_2_V_EV_EL` 更小 eps 重建更细 cell（用于 DEFOX 的"步骤"编辑，不改变重叠定义）。
- `Y.FOLD_CELL_2_BF_BI`（y.js:147-153）仍用 `X.EF_SP_SE_CP_CF_2_BF`。
- **未改** ExE/ExF/CF 算法。

### 本项目
- `src/solver/defox/conversion.js:467-541`（CF/FC）、`543-555`（CF_2_BF）、`557-612`（EF_SP_SE_CP_CF_2_BF）与上游一致（只行号偏移）。
- `index.js:139` 使用 `EF_SP_SE_CP_CF_2_BF`。
- `planarize-pipeline.js` / `planarize-bruteforce.js` 是**项目替代 `L_2_V_EV_EL` 的实验**（同格式 `[P,SP,SE,eps_i]`），只被 `scripts/perf-runner-84.js`、`scripts/audit-m6-*.js`、`artifacts/m6-27/28` 使用，**不被生产 `index.js` 调用**。

### 结论 / 可否借鉴
- 重叠定义本身就是"折叠后 cell 共现"，上游不存在"按原始边邻接生成变量"的算法。
- **`CF_2_BF` 不能盲目替换**：它直接由 CF 生成，不依赖 BFS 跨边不变量；但本次 miyamotoTower 上它多出的 1 对 `(71,112)` 经独立几何裁剪证实是 **sliver 伪重叠**（`area=0.00102`，占面 112 的 5.36e-6）。所以它同样受 sliver cell 影响，必须连同"过滤 sliver / 断言 cell 对偶一致性"一起重新设计（见 §约束审计与 face-overlap-analysis）。

---

## 模块 4：层序约束（taco-taco / taco-tortilla / tortilla-tortilla / transitivity）

### 上游 `constraints.js`（全文件 1-101）
- `T = {taco_taco:0, taco_tortilla:1, tortilla_tortilla:2, transitivity:3}`（6），`names`（7），`types`（8）。
- `pair_maps`（9-22）：
  - 0 taco-taco `[A,B,C,D]` → 6 对：`[A,B],[C,D],[C,B],[A,D],[A,C],[B,D]`
  - 1 taco-tortilla `[A,B,C]` → `[A,C],[C,B]`
  - 2 tortilla-tortilla `[A,B,C,D]` → `[A,C],[B,D]`
  - 3 transitivity `[A,B,C]` → `[A,B],[B,C],[C,A]`
- `valid`（24-32）：每类允许的赋值串（1/2 分别表示 A 在 B 上/下）。
- `build()`（35-100）：对每类约束枚举 3^n 个部分赋值，预计算 `implied[type]` Map：0=conflict, 1=alive, 2=dead, 数组=可推出的 `[index, assignment]`。

### 上游 `conversion.js` 约束生成
- **ExE_fill_BT**（603-652）：对共享 segment 的边对 `e1,e2`（都要求 `EF.length==2`），取 `f1,f2=EF[e1]`、`f3,f4=EF[e2]`，用三位 `choice = f1f2<<2 | f1f3<<1 | f1f4`（622-626）查表 → `cons`（628-645）：
  - 0→`taco_tortilla [f3,f4,f2]`；1→`tortilla_tortilla [f1,f2,f4,f3]`；2→`[f1,f2,f3,f4]`；3→`taco_tortilla [f3,f4,f1]`；5→`[f1,f2,f4]`；6→`[f1,f2,f3]`；7→`taco_taco [f1,f2,f3,f4]`；**4（两边都不重叠）跳过**（627）。
  - 注释 621 写"all of f1..f4 must be unique"，但**代码不检查**（潜在退化输入风险）。
- **ExF_fill_BT**（653-692）：对每个 `ExF[e]` 中的 `f3`（e 有 2 面、f3≠f1,f2）：
  - `f1f2 = check_overlap([f1,f2], BI)`；
  - 若 1 → `taco_tortilla [f1,f2,f3]`；否则 → `tortilla_tortilla [f1,f2,f3,f3]`（682-686）。
  - 注意 `[f1,f2,f3,f3]` 的 pair_map 结果是 `[f1,f3],[f2,f3]`（C=D）——所以该约束**只需要 (f1,f3),(f2,f3) 在 BI**。
- **add_constraint**（593-602）：`pairs = CON.type_F_2_pairs(type,F)`，对每对 `i = BI.get(encode_order_pair(p))`；**若 `i==undefined` 仅 `debugger` 然后 `BT[i][type].push(...)`**（599-600）→ Node 下 `debugger` 是空语句，下一行抛 `Cannot read properties of undefined (reading '2')`。
- **transitivity 计算** `FC_CF_CC_Bf_2_Bt3`（744-770）：对变量 `[f1,f2]`，取 `FC[f1] ∩ FC[f2]` 的公共 cell 里所有 `f3`（744-754，即三方重叠）；再用 `CC`（taco-tortilla 连通分量，705-743）滤掉已经被 taco-tortilla 传递覆盖的 `f3`（759-767）。**transitivity 不写进 BT，而是求解时动态展开**（`solver.js:115-119 unpack_cons`）。

### Step-Folder
- `constraints.js` 与 flat-folder **逐字节相同**。
- `conversion.js` 的 ExE/ExF/add_constraint **无差异**。
- `solver2.js:7-85` 新增的是 **BA 初始对齐**（把 H 铰链边两侧的 cell 内面序对齐），不新增约束类型。

### 本项目
- `constraints.js`、`conversion.js:614-793` 与上游一致（行号偏移：`add_constraint` 617，`ExE_fill_BT` 627，`ExF_fill_BT` 677，`FC_BF_BI_BT_2_CC` 729，`FC_CF_CC_Bf_2_Bt3` 768）。
- 注意一个细节差异：本项目 `conversion.js:623` 同样是 `if (i == undefined) { debugger; }`，因此行 624 才 crash —— 与 M6-57 追踪一致。

### 结论 / 可否借鉴
- 四类约束的语义表 + `implied` 预计算非常适合直接借鉴（已在用）。
- **风险**：`add_constraint` 没有"pair 不在 BI"的显式防御（只有 debugger）；`ExE_fill_BT` 的 "4 faces unique" 只有注释。二者都是上游原样带入，遇到异常数据就崩。**本轮按边界不修改。**

---

## 模块 5：faceOrders 求解（变量定义、约束传播、索引结构、求解策略）

### 变量与索引结构（上游）
| 结构 | 位置 | 定义 |
|---|---|---|
| `BF` | `conversion.js:519-589` | 变量数组；每个元素是 **`M.encode_order_pair([f1,f2])`** 的无向 face 对 key |
| `BI` | `compute.js:85-86` | `Map<key, index>`（key → 变量号） |
| `BT` | `conversion.js:694-698` | 按变量号索引的 `[T0[], T1[], T2[]]`；每个元素 `M.encode(F)`（约束面元组） |
| `BA` | `solver.js:181-193` | 按变量号的赋值 0/1/2（0 未定；1/2 为 FOLD 面序语义，随 Ff 定向） |
| `GB` | `solver.js:73-114` | 未定变量的连通分量（按约束邻接 BFS） |
| `GA` | `solver.js:120-180/241-266` | 每分量可行赋值列表；`M.bit_encode` 位串 |
| `GI` | `compute.js:141` | 选定的解编号 |
| `FO` | `conversion.js:783-788` | `edges_Ff_2_FO`：`[f1,f2, Ff[f2]?1:-1]` |

### 求解策略（上游 `solver.js`）
1. `EF_EA_Ff_BF_BI_2_BA0`（181-193）：EA 为 `M/V` 的边，用 `Ff[EF[0]]` 决定 1/2 初始序（`BI.get(EF[i] key)`）。
2. `initial_assignment`（194-240）：从已赋值变量 BFS 传播 `infer`（8-27）逐类约束推 `implied`；冲突返回 `[type,F,E]`。
3. `get_components`（73-114）：未赋值变量按约束连通分量分组（`unpack_cons` 展开 transitivity）。
4. `guess_vars`（120-180）：对每个分量回溯搜索（先试 1，失败换成 2），`lim` 限制解数。
5. `solve`（241-266）：对 `GB[1..]` 逐分量调 `guess_vars`；返回 `GA` 或失败分量号。
6. `propagate`（28-72）：BFS 传播赋值，冲突清空返回 `[]`。
7. `error_faces`（267-301）：回溯失败时回溯 BP 父链，收集参与面用于报错。
- transitivity 的动态展开：`unpack_cons`（115-119）在 `type==transitivity` 时调用 `X.FC_CF_CC_Bf_2_Bt3` 现场生成 `[f1,f2,f3]`。

### Step-Folder 扩展
- `Y.FO_Ff_BF_2_BA0`（y.js:16-35）：给一份 faceOrders 转回 BA0（`a1` 由 `Ff[g]` 与 `o` 符号决定；再用 `f<g` 规则对齐无向 key）——上游没有。
- `SOL2.additional_assignment`（solver2.js:7-11）：在 `initial_assignment` 之后，按 `H`（铰链边）沿 `EF`、`FC/CF/CS/SE` 找同一 cell 内的面，调用 `align_face` (22-51) / `align_edge` (53-85) 用 `get_assign`(14-20) 补齐 BA。
- `Y.FOLD_CELL_2_BF_BI_GB_GA`（y.js:156-190）：在 `X.BF_BI_EF_SE_CF_SC_2_BT` 后插入 `SOL2.additional_assignment` 和 `DIFF.infer_BA`。

### 本项目
- `src/solver/defox/solver.js` 与上游一致（仅机械转换）；`index.js:189-215` 走：BA0 → initial_assignment → get_components → solve(limit) → 解 0。
- CLI `src/commands/layer-order.js` 默认 `limit=1`（代码注释：honeycombKiri 用 Infinity 会 >260s）；`computeFaceOrders` 默认 `limit=Infinity`（index.js:182）。
- 项目**没有** Step-Folder 的 `SOL2.additional_assignment` / `FO_Ff_BF_2_BA0` 移植（但 `index.js` 有 `faceOrdersToBA0` 自称"取自 DEFOX y.js 的公式"，见 index.js:41 注释，需与 y.js:16 公式核对）。

### 结论 / 可否借鉴
- 求解器结构（implied 表 + BFS 传播 + 分量分解 + 回溯）是核心资产，直接沿用合理。
- `SOL2.additional_assignment` 与 `Y.FO_Ff_BF_2_BA0` **可借鉴但需评估**：前者依赖 `H`（铰链）字段（项目 FOLD 数据可能没有）；后者的公式本项目已有 `faceOrdersToBA0`，需核对一致性。
