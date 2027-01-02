# M6-58-B — 面 71 / 112 折叠态几何验证与证据固化

> 阶段：M6-58-B（只读；未改 `src/`、未改 EF/BF/BI/CF、未删边、未跳过约束、未动 baseline）
> 复现：`node artifacts/m6-58-b/repro-m6-58b.js`
> 证据文件：`input-pin.json` · `face-polygons.json` · `overlap-tests.json` · `cf-vs-geometry.json`

## 0. 输入固化（B1）

| 项 | 值 |
|---|---|
| 输入文件 | `/tmp/fix84/Kirigami_miyamotoTower.fold` |
| input sha256 | `0970a76e9ebb3e1e771d65f8eeba0beff12f351bc11c8ab855669d67cbf3863c`（27705 B） |
| 原始 84 语料文件 | `/tmp/hw84/Kirigami__miyamotoTower.fold`，sha256 `499da3e455dc077b09ca2c3a6382ba8e48d6d13045a6cdd689d7235710b2ed77` |
| 项目 commit | `1b1dd328c7720790f50d4b4b08f946920e0d7dd6`（工作区 dirty 仅 `artifacts/m6-58*/`，`src/` 未改） |
| rebuild 后 fold sha256 | `394cbb442503faec07c4aadd9473d2ce2d8506bb7fe4caa0632ccea634fb83ab` |
| Node | v20.20.2 |
| 流程 | `normalizeFaces → rebuildFaces → IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE('fold', side=true) → EF_sanitized（M6-57 A1 等价：去掉 undefined/null）→ V_FV_EV_EA_2_Vf_Ff → L_2_V_EV_EL → V_EV_2_VV_FV → EV_FV_2_EF_FE → EF_FV_P_SP_SE_CP_SC_2_CF_FC → EF_SP_SE_CP_CF_2_BF / CF_2_BF` |
| 参数 | `eps_i=3`，`min_line_length=8.600000009e-08`，`eps=1.075000001e-08` |
| 规模 | `V=140, EV=289, FV=147`；`P=776, SP=1557, SE=1557, cells=782` |
| EF 长度 | raw `{1:7, 2:282}`（3 条零面边以 `[undefined]` 形式长度为 1：edge 9/21/32）；sanitized `{0:3, 1:4, 2:282}` |
| face id 约定 | 本文件中的面号 = IO 输出 `FV` 下标（`M.sort_faces` 按面积重排之后的编号） |
| face id 映射（回 `rebuildFaces` 输入面） | 71→97 · 112→139 · 113→96 · 46→143；全表 unmapped=0（`input-pin.json: face_id_map`） |

> 注意：`FV` 下标与原始 `.fold` 的 `faces_vertices` 下标不同（`sort_faces` 重排）；M6-57/58 的 71/112 一直是 IO 后编号。映射按顶点集合 key 匹配。

---

## 1. 已验证的几何事实

### 1.1 四个面（折叠态 Vf）

| face | FV 顶点 | 面积（shoelace 绝对值） | 凸性 | 折叠态自交 |
|---|---|---|---|---|
| 71 | `[83,82,116,106]` | 524.6499 | 凸（+） | 0 |
| 112 | `[82,120,85,128]` | 189.4685 | 凸（-，翻面） | 0 |
| 113 | `[82,83,120,129]` | 1801.3387 | 凸（+） | 0 |
| 46 | `[82,113,116,128]` | 1129.4473 | 凸（-） | 0 |

共享关系：71 与 112 仅共享顶点 82（无公共边）；71 与 113 共享边 138（`EV[138]=[82,83]`, `EF[138]=[71,113]`）；112 与 113 重叠；71 与 46 重叠。

### 1.2 多边形裁剪（精确，凸面 Sutherland–Hodgman）

| 对 | 交集面积 | 占较小面比例 | 独立采样 N=512 近似 | 分类（按 §2 判据，eps 见敏感性） |
|---|---|---|---|---|
| **71 / 112** | **0.0010157** | **5.3608e-6** | 0.001022 | 见 §2：eps≥1e-3 → degenerate-contact |
| 71 / 113（负对照） | 0 | 0 | 0 | no-overlap |
| 112 / 113（正对照） | 187.8024 | 0.9912 | 187.8355 | true-overlap（proper crossing=2） |
| 71 / 46（正对照） | 524.6489 | 0.999998 | 524.8926 | true-overlap（ratio≥阈值且严格包含） |

- 71∩112 的交集多边形为 5 顶点、极小三角形/楔形：`[[245.722354,257.408209],[245.722145,257.408209],[245.722772,247.691209],...]`（`overlap-tests.json`）。
- 71 与 112 的边界近似共线：71 的左边 `82→83`（edge 138）与 112 的右边 `82→128`（edge 227）在 x 方向偏差约 `5e-4`。

### 1.3 边界分类的 eps 敏感性（B5）

`overlap-tests.json -> pairs -> sensitivity_by_eps`（数值原样保留）：

| pair | eps | raw proper | proper（剔端点/近平行） | endpoint touches | collinear overlap | 严格内含顶点 (A in B / B in A) | 分类 |
|---|---|---|---|---|---|---|---|
| 71/112 | 1e-4 | 1 | **1** | 4 | 0 | 1 / 0 | **ambiguous** |
| 71/112 | 1e-3 | 1 | **0** | 5 | 0 | 0 / 0 | **degenerate-contact** |
| 71/112 | 1e-2 | 1 | 0 | 5 | 0 | 0 / 0 | degenerate-contact |
| 71/112 | 1e-1 | 1 | 0 | 5 | 0 | 0 / 0 | degenerate-contact |
| 71/113 | 任意 | 0 | 0 | 6 | 1（max len 9.717） | 0 / 0 | no-overlap |
| 112/113 | 1e-4 | 2 | 2 | 6 | 1（11.552） | 0 / 1 | true-overlap |
| 112/113 | ≥1e-3 | 2 | 2（1e-1 时 1） | 7–8 | 1 | 0 / 0 | true-overlap |
| 71/46 | 1e-4 | 1 | 1 | 6 | 1（92.96） | 1 / 0 | true-overlap |
| 71/46 | ≥1e-3 | 1 | 0 | 7 | 1 | 1 / 0 | true-overlap |

**与先前探针的差异（按验收要求优先报告）**：先前 `/tmp/m6-58/overlap_probe.js` 报 71/112“boundary proper crossings 0”；正式脚本在**最严 eps=1e-4** 下把 1 个交点计为 proper（因为该交点距 face 71 的端点 83 为 **2.09e-4**，大于 1e-4），因此 1e-4 档判为 **ambiguous**（不强行归类）；eps≥1e-3 时该交点归为 endpoint touch，判为 **degenerate-contact**。差异来自容差边界，不是几何结论反转。

### 1.4 cell 694 与 CF/FC（B6 数据）

- `CF[694] = [2,4,11,13,25,27,47,71,112]`；面积 **0.02468**；质心 `(245.7168, 256.1424)`
- 质心：在 112 内、**不在 71 内**（在 113 内）
- `area(cell694 ∩ 71) = 0.0010157`（与 `area(71∩112)` 同值）；`area(cell694 ∩ 112) = 0.02468`（整格在 112 内）；`area(cell694 ∩ 113) = 0`
- cell 694 多边形非凸（`cell_polygon_convex=false`，实为极薄退化楔形）
- `FC[71] ∩ FC[112] = [694]`（唯一共现 cell）

### 1.5 ExF 两条约束的前提验证（B7）

ExF 共生成 **2310** 条约束，缺 pair 引用 2 条（与 M6-57 一致）：

| # | edge | EF | f3 | 约束 | 涉及 segment（SC） | CF 共享含 f3 | segment 端点 boundary dist | 中点严格在内 | proper crossing（任意 eps） | 判定 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 138 | `[71,113]` | 112 | `tortilla_tortilla [71,113,112,112]` | seg45 `SP[16,39]` `SC[694,119]` | true | `[0, 2.09e-4]` | 1e-4 档 true（偏移 ~5e-4） | 0 | **共线/端点接触，非 proper 穿越** |
| 2a | 227 | `[112,46]` | 71 | `tortilla_tortilla [112,46,71,71]` | seg46 `SP[16,40]` `SC[108,694]` | true | `[0, 5.7e-14]` | 1e-4 档 true | 0 | 边界接触 |
| 2b | 227 | `[112,46]` | 71 | 同上 | seg99 `SP[40,47]` `SC[388,694]` | true | `[5.7e-14, 1.692]` | false | 0（raw 2 均为端点级） | 端点接触 |
| 2c | 227 | `[112,46]` | 71 | 同上 | seg114 `SP[47,49]` `SC[585,735]` | false | `[1.692, 1.771]` | false | 0 | 无穿越 |
| 2d | 227 | `[112,46]` | 71 | 同上 | seg118 `SP[49,59]` `SC[600,742]` | false | `[1.771, 1.830]` | false | 0 | 无穿越 |

所需 pair 在 BI：`(71,112)` **false**、`(113,112)` true；`(112,71)` **false**、`(46,71)` true。
边界分类细表（每 eps 的 proper/endpoint/collinear/strict）见 `cf-vs-geometry.json -> exf_premise_checks`。

### 1.6 CF/BF 数据复核（B8）

- `BF (EF_SP_SE_CP_CF_2_BF) = 1244`；`BF (CF_2_BF) = 1245`；对称差恰为 `[[71,112]]`（`BF_only_in_CF_2_BF=[[71,112]]`，`BF_only_in_EF_SP_SE=[]`）
- 双 cell segment 共 **1553** 条；`CF[c1] Δ CF[c2] ≠ SF_map(seg)` 违例 **14** 条（全量列表在 `cf-vs-geometry.json -> dual_violations`）
- BFS 路径依赖：同一 toggle 规则改从 cell 694 起算，与从 cell 0 起算相比 **213 / 782** 个 cell 的 CF 不同
- 首次到达 694 的 BFS 转移：from cell 735 via seg 113（`SP[47,48]`, `SE[105]`, `SC[735,694]`），`SF_map=[16,13]`，而 `CF[735] Δ CF[694] = [13,16,71,127]`
- `CF[735]` start0 = `[2,4,11,16,25,27,47,112,127]`；start694 = `[2,4,11,16,25,27,47,71,112]`（路径依赖示例）

---

## 2. 判据（B6）与分类边界

脚本中写死的阈值（`overlap-tests.json -> criteria`）：

| 项 | 定义 |
|---|---|
| `TRUE_REL` | `1e-4`：`area(A∩B) / min(areaA,areaB) ≥ 1e-4` |
| `DEG_REL` | `1e-5`：`ratio < 1e-5` |
| proper crossing | 严格内部相交（端点距离 > eps 且 `sin(夹角) > 1e-3`） |
| 真重叠 | `ratio ≥ TRUE_REL` 且（`proper_crossings > 0` 或 严格内含顶点） |
| 退化接触 | `ratio < DEG_REL` 且 `proper_crossings == 0` |
| 不重叠 | `area(A∩B) == 0` |
| 其他 | `ambiguous`（不强行归类） |

**71/112 的判定输出原样**：
- eps=1e-4：`ratio=5.3608e-6 < 1e-4`，但 `proper_crossings=1`（交点距端点 2.09e-4）→ **ambiguous**
- eps=1e-3 / 1e-2 / 1e-1：`proper_crossings=0`，`ratio < 1e-5` → **degenerate-contact**
- 任何 eps 下都**没有**达到“真重叠”阈值 + crossing/containment 的组合；也**不是** `no-overlap`（交集面积非 0）。

> 结论按判据如实陈述：**不是有效正面积重叠**；在保守容差（≥1e-3）下是退化接触；在最严容差（1e-4）下存在 2e-4 量级的数值灰区，标为歧义。

---

## 3. 由数据支持的根因判断（区分于“已验证几何事实”）

1. **面 71 与 112 在折叠态不是正面积重叠**：交集仅为共线边界间 ~5e-4 宽、面积 0.00102 的 sliver（占面 112 的 5.36e-6），无 proper crossing（eps≥1e-3 时），无严格内含（eps≥1e-3 时）。
2. **cell 694 是退化 sliver cell**：面积 0.02468、质心不在 71 内、`cell∩71 = 0.00102`、`cell∩112 = 0.02468`；它是 71 与 112 的边界近共线（偏差 ~5e-4）被平面化切成两条线后的产物。
3. **`CF[694]` 把 71 纳入是 CF 对偶不一致的结果**：14/1553 条双 cell segment 的 `CF XOR ≠ SF_map`；同一起点切换即得 213/782 cell 变化；BFS 首访 694 的 SF_map（`[16,13]`）与 `CF[735] Δ CF[694]`（`[13,16,71,127]`）不一致。
4. **两条 ExF 缺失约束是按“CF 共 cell 即穿越”生成、但几何前提不成立**：edge 138 与 face 112 的边 82→128 近共线（端点距离 0 / 2.09e-4，无 proper crossing）；edge 227 即 face 112 自身边，face 71 的边 82→83 与其近共线。
5. **BF 差异可解释**：`EF_SP_SE_CP_CF_2_BF` 不含 `(71,112)`（因为 71 不在 seg113 的 SF_map 中），`CF_2_BF` 含它（因为 `CF[694]` 含 71）；两者差异恰为 1 对，与上述链条一致。
6. **崩溃路径**：`add_constraint` 在 `BI.get((71,112))=undefined` 时未防御（`conversion.js:622-624`）→ `BT[undefined][2]` 抛 `reading '2'`。

---

## 4. 尚未验证的推测（不当作已证明的因果）

1. **sliver 的“第一因”**：rebuildFaces/normalizeFaces 之后 15 个折叠态自交面、104 条 `U`（被 `V_FV_EV_EA_2_Vf_Ff` 当作折线翻转，`conversion.js:382`）与近共线边界 71/112 是否存在直接生成关系——目前只有相关（都在同一修复路径上），**没有隔离实验**证明是哪一步制造了 ~5e-4 偏移。
2. **修复 sliver 是否足以消除该崩溃**：未做任何修改，属未验证。
3. **是否只在 miyamotoTower 出现 / 其他 84 例有多少同类 sliver**：未做全量统计。
4. **CF 路径依赖是否只由 sliver 引起**：14/1553 违例里还有 face 127 自交相关 segment（87/88/89/91/93/112），它们与 sliver 的关系未逐条归因。
5. **cell 694 几何为何是退化非凸楔形**：与平面化切分/端点吸附的具体交互未逐事件追踪。

---

## 5. 下一阶段需要解决的问题（供决定 M6-59 方向）

1. **sliver cell 判定与过滤**：定义正面积阈值（绝对/相对），决定 CF/FC 是否丢弃 sliver；
2. **近共线边界治理**：平面化前合并/吸附近共线重合边（容差策略），或在 cell 生成后做对偶一致性校验；
3. **CF 自洽断言化**：把 `CF[c1] Δ CF[c2] == SF_map(seg)` 作为约束生成前的硬检查（14/1553 违例暴露）；
4. **ExF 穿越判定改造**：从“CF 共 cell”改为/补充“正面积 + proper crossing”判据，避免共线接触生成 tortilla-tortilla；
5. **rebuildFaces 输出校验**：折叠态自交面检查、`U` 赋值处理、EA 一致性；
6. **`add_constraint` 防御**：缺 pair 时明确报错/记录（不静默 `debugger`）；
7. **84 例全量统计**：同类 sliver/违例分布（本轮只做了单例）。

---

## 6. 结论分支（按用户给定规则）

- **确认退化接触（eps≥1e-3 生效）**：主结论 → 建议进入 **M6-59**（sliver cell、近共线边界、ExF 穿越判定的治理方案设计/只读对照）。
- **严格 eps=1e-4 下为 ambiguous**：按规则“结果有歧义 → 先解决几何鲁棒性与容差问题，不进入生产修复”。
- 未发现“真实重叠”分支证据（正对照 112/113、71/46 才表现为 true-overlap）。

## 7. 执行边界核对
- 仅新增 `artifacts/m6-58-b/`（4 个 JSON + 本报告 + `repro-m6-58b.js`）；未改 `src/`；未改 EF/BF/BI/CF；未删重复边；未跳过 ExF constraint；未改 baseline；未提交生产代码。
- 重跑命令：`node artifacts/m6-58-b/repro-m6-58b.js`（输入路径可通过 argv[2] 覆盖）。
