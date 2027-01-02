# M6-58-A 约束 / 变量索引域审计

> 基准：flat-folder `d500048`、step-folder `215584b`、本项目 `1b1dd32`
> 复现：`node /tmp/m6-58/diag.js` / `diag2.js` / `diag3.js` / `diag8.js`（只读）

## 1. 变量索引域的源码事实

| 项 | 上游 | 本项目 | 结论 |
|---|---|---|---|
| BF 定义 | `conversion.js:519-589`（`CF_2_BF` 或 `EF_SP_SE_CP_CF_2_BF`），输入是 `CF`（cell→faces） | `src/solver/defox/conversion.js:543-612` 同一代码 | **变量 = 折叠后共处一个 cell 的面两两配对**，不是原始边邻接 |
| 生成调用 | `src/compute.js:84`；line-folder `src/compute.js:135`；step-folder `y.js:150` | `index.js:139` | 全链一致 |
| BI | `compute.js:85-86`：`BF` 的 key→下标 Map | `index.js:140-141` 同 | 一致 |
| 约束生成入口 | `X.BF_BI_EF_SE_CF_SC_2_BT`（`conversion.js:693-704`） → `ExE_fill_BT`(603) + `ExF_fill_BT`(653) | `conversion.js:717-727`，之后 `FC_BF_BI_BT_2_CC`(729) | 一致 |
| pair→变量号查询 | `add_constraint` `conversion.js:593-602`：`BI.get(encode_order_pair(p))`，`undefined` 只 `debugger` | `conversion.js:617-625`（624 行 `BT[i][type].push`） | 一致（因此同样会 crash） |

**Q3 答案：不成立。** 当前 BF/BI 没有把"原始边邻接"当索引域：
- 原始边邻接只出现在 `ExE_fill_BT` 的 `SE`→`ExE`（`conversion.js:604-613`），它是**约束来源**而不是变量域；
- 变量域完全来自 `CF`（cell 共现）。
- 本次失败的直接机制是 **`EF_SP_SE_CP_CF_2_BF` 依赖不变量 `CF[cj] = CF[ci] Δ SF_map(seg)`，而本数据 14/1553 条双 cell segment 违反该不变量**（详见 `face-overlap-analysis.md` §4.3），导致 BFS 首访 cell 694 时漏掉 `(71,112)`，而 `CF_2_BF`（直接按 cell）包含它。

## 2. 缺失 pair 的两条约束（精确值）

复现结果（`diag.js` 的 ExF 重放，2310 条 ExF 约束里仅 2 处 pair 缺失）：

| # | 来源边 | EF[e] | f3 | 约束（type 2 = tortilla-tortilla） | `type_F_2_pairs(2)` 需要 | 缺失 |
|---|---|---|---|---|---|---|
| 1 | e=138 | `[71,113]` | 112 | `[71,113,112,112]` | `[71,112]`, `[113,112]` | `[71,112]` |
| 2 | e=227 | `[112,46]` | 71 | `[112,46,71,71]` | `[112,71]`, `[46,71]` | `[112,71]` |

约束 1 的几何前提（**修正：不成立**）：
- 边 138 属于 segment 45：`SP[45]=[16,39]`, `SE[45]=[138]`, `SC[45]=[694,119]`
- `CF[694]∩CF[119] = [2,4,11,13,25,27,47,112]` → 代码层面认为 112 位于两侧 cell
- **但独立几何验证（`/tmp/m6-58/overlap_probe.js` + `clip71_112.js`）**：
  - `area(71∩112) = 0.0010157`（面 71 面积 524.65，面 112 面积 189.47，占比 5.36e-6）→ 只是边界 sliver
  - `cell694 = 0.02468`（窄条，宽约 3e-4）；`cell694∩112 = 0.02468`，`cell694∩71 = 0.00102`；质心 `(245.7168,256.1424)` 在 112 内、**不在 71 内**
  - edge 138 与 face 112 的边 `82→128`（edge 227）**共线重合**（偏差 ~5e-4）；probe 报"边界 proper 交点 0"
  → 112 并未"穿过" edge 138；前提不成立。

约束 2 同理（**前提不成立**）：edge 227 的 EV `[82,128]` 就是 face 112 自身的边界边；face 71 的边 `82→83`（edge 138）是它的共线子段（`diag` 输出 `cells: [[108,694],[388,694],[585,735],[600,742]]` 只是 CF 伪共现）。

`ExE_fill_BT` 的重放检查（`diag8.js`）：共 12 条边对参与，`missing BI pair` = 0，非唯一四元组 = 0 —— 缺失只来自 ExF 路径。

## 3. 四类约束的数据面

（源码在 `constraints.js:9-32`、`conversion.js:603-793`，与上游一致）

- taco-taco：6 个 pair，要求 `A-B`、`C-D` 分别经由**边-边 proper 交**的折线相邻（ExE choice=7）。
- taco-tortilla：2 个 pair；ExE choice 0/3/5/6 与 ExF `f1f2=1` 分支。
- tortilla-tortilla：2 个 pair；ExE choice 1/2（两对边分别重叠、交叉关系）与 ExF `f1f2=0` 分支 `[f1,f2,f3,f3]`。
- transitivity：不在 BT 静态存储，由 `solver.js:115-119` 动态调 `FC_CF_CC_Bf_2_Bt3`（`conversion.js:744-770`）：取 `FC[f1]∩FC[f2]` 的公共 cell 的面 `f3`，用 `CC`（taco-tortilla 连通分量）剪掉已隐含的三元组。
- `CON.build()`（`constraints.js:35-100`）预计算 `implied[type]` 状态表（conflict/alive/dead/implied list），`solver.infer`（`solver.js:8-27`）查表。

## 4. 四个问答（A–D）的证据版

### A. `(71,112)` 是否应该成为层序变量？
**否（按几何正面积重叠定义）；但按 `CF[694]` 表观共现它会被算进去。**
- 上游变量定义 = "共处一个 cell 的面两两成对"（`conversion.js:519-589`），前提是 cell 划分有效。
- 数据：`CF[694]` 同时含 71、112，`FC[71]∩FC[112]={694}`；但独立几何验证 `area(71∩112)=0.00102`（面 112 的 5.36e-6），cell 694 只是共线边界间的 sliver（质心不在 71 内）→ **不是真重叠**。
- `CF_2_BF`（`conversion.js:543-555`）因 sliver 产出 1245 对含 `(71,112)`；`EF_SP_SE_CP_CF_2_BF` 产出 1244 对不含它——**后者漏掉它反而正确**。
- 该 pair 不存在的直接后果：`add_constraint` 取 `i=undefined` 后 `BT[undefined][2]` → 抛 `reading '2'`（项目 `conversion.js:622-624`；与 M6-57 堆栈一致）。

### B. 层序变量是否应当由折叠后的正面积重叠产生，而不是直接由原始边邻接产生？
**是，并且上游/本项目当前实现名义上就是这样。** 证据链：
- `BF` 的两个生产者都只吃 `CF`（`conversion.js:519, 533`），`CF` 由折叠态 `Vf` 的线段平面化 + cell BFS 得到（`compute.js:53-73`；项目 `index.js:132-136`）。
- `ExE/ExF` 只产生约束，不产生变量；`add_constraint` 永不用边邻接去建变量。
- 所以需要修的是 **变量生成对 cell 对偶一致性的依赖被破坏时如何兜底**（以及上游输入质量前提），不是"改为按边邻接"（那是错误方向）。

### C. 两个面没有公共边但折叠后确实重叠，上游如何处理？
- 通过 `CF→BF` 进入变量域（`conversion.js:519-589`）；通过 `ExE_fill_BT`（边-边交）与 `ExF_fill_BT`（跨 cell 的面）进入约束；`transitivity` 通过 `FC[f1]∩FC[f2]` 的三方 cell 交集生成（`conversion.js:744-755`）。
- 只用共享顶点的面，若折叠后无共 cell 也无穿越，则不产生任何变量/约束。
- 实例：71 与 112 无公共边（FV 只交集顶点 82），但**独立几何验证显示只有边界 sliver，不是正面积重叠**（§2 修正）——所以它不该进变量域；上游若输入合法 cell 分解也不会把它算进去。

### D. `type_F_2_pairs` 是否可能在几何前提不成立时生成不适用的约束？
**会，且本次已实际发生（修正此前判断）。**
- 机制：`ExF_fill_BT` 的"前提"完全从 `CF/SC/BI` 读出（`conversion.js:679-711`）：
  - `f3` 来自 `CF[c1]∩CF[c2]`（要求 SC 该段恰有 2 cell）；
  - `f1f2` 来自 `check_overlap([f1,f2],BI)`，而 BI 由 `BF` 决定 —— pair 缺失会把本应重叠判为"不重叠"，选错约束类型；
  - CF 路径依赖（本数据 213/782 cell）时，`CF[c1]∩CF[c2]` 可含几何上并不穿越该段的面 ⇒ 前提不成立。
- 本次两例：`area(71∩112)=0.00102` 为 sliver、edge 138 与 face 112 边界共线（见 §2）⇒ ExF 把"共线接触"误判为"穿越"，生成的 `[71,113,112,112]` 与 `[112,46,71,71]` 均为**前提不成立的伪约束**；它们需要的 pair 也不在真实重叠图里（所以崩溃其实是伪约束触发）。
- 额外风险（上游原样）：`ExE_fill_BT` 注释要求 f1..f4 唯一（`conversion.js:621`）但无代码检查；本数据未触发（diag8: 0 例）。

## 5. 可借鉴 / 不可借鉴（审计层）

- 可借鉴：`CON.implied` 预计算 + `solver.infer`；`FC_CF_CC_Bf_2_Bt3` 的 transitivity 约简；`BI` 作为唯一索引契约。
- 需重新设计（但本轮不改）：`EF_SP_SE_CP_CF_2_BF` 对 BFS 首访的依赖（注意：改 `CF_2_BF` 前需先过滤 sliver，否则会把伪重叠加进 BI —— 本实例多出的恰是伪对）；`add_constraint` 缺 pair 的防御；CF 对偶一致性的前置断言；退化共线边/近重合线的合并或过滤。
- 不适用：把变量域改成"边邻接对"——与上游语义不符，会把不共 cell 的面塞进 BI，破坏 `check_overlap` 语义。
