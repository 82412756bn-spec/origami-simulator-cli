# M6-59-C — DEFOX 几何—拓扑—层序变量接口重构设计评审（只读）

> 性质：架构设计评审；**未修改 `src/`、未改 BF/BI/CF/FC/EF/BT、未删面/边、未过滤 sliver、未改 ExF/ExE、未改 baseline、未提交生产代码**。
> 输入证据：M6-58-A/B、M6-59-A/B 产物与本目录 `counterexample-matrix.json`。
> 交付文件：`geometry-relation-contract.md` · `geometry-oracle-design.md` · `cf-fc-contract.md` · `bf-bi-builder-design.md` · `constraint-semantics.md` · `complexity-design.md` · `architecture-proposal.md` · `counterexample-matrix.json` · 本报告。

---

## 0. 评审结论摘要（先看这一段）

1. **保留数据结构骨架**（`V/VV/EV/EA/EF/FV/FE`、`CF/FC` 作为索引、`BF/BI`、`BT`、`CON.implied`、`solver` 传播/回溯框架）。
2. **重新定义四处语义**：
   - `CF/FC` = 拓扑索引 + 校验结果，**不再当几何真值**；
   - `BF/BI` 的成员存在性由 **Geometry Oracle 的 `positive-area-overlap` + FaceHealth** 决定；
   - `BFS BF` 与 `CF_2_BF` 均**降级为候选/对照**，不能相互取代或当 ground truth；
   - `add_constraint` 缺 pair 不能 `debugger`+崩溃或静默跳过，必须结构化失败/quarantine。
3. **必须引入独立 Geometry Oracle**（FaceRelation / EdgeFaceRelation；exact-first；ambiguous 一等公民；sampling 不作证明）。
4. **约束不能统一要求 proper crossing**：ExF type1/type2 与 ExE type0/1/2、transitivity 的几何前提分别定义；`strict-inside` 合法性留待按类型验证。
5. **transitivity 不物化**：已测 19,406,122 原始三元组（`honeycombKiri` 单例 10,398,300）；保持/强化 lazy + cache + CC 剪枝 + 显式上限诊断。
6. 每个 BF pair 与每条 constraint 都携带 provenance（geometry/health/cell_evidence/source/validation/quarantine_reason），可回答“为什么存在/为什么缺”。

---

## 1. 已验证事实（来自既有产物，不是本轮新猜测）

| 事实 | 数字/样本 | 来源 |
|---|---|---|
| BFS BF 真实漏建 | 8 对全为 A 类（6ptHypar 3、Moosers 3、FTpoly7 2）；全部 geometry true、有共享 cell、CF_2_BF 有、BFS BF 无；漏因 `both_already_in_parent_CF` / `one_face_in_parent_and_other_not_new_in_SF_map` | M6-59-B B1 |
| CF/BF 不能当几何真值 | FTpoly7 BF 含 1101 非真（570 deg + 531 amb）；shell14 BF 51 对交集全 0；miyamoto `[71,112]` degenerate ratio 5.36e-6 | B5 / M6-58-B |
| Polygami 更早层故障 | 36 对 tiny-face-dominated（face 121/122/133 area 0.0137、等周比 1.45e-5、FC_a=[]）；stage `cell_covers_point_but_CF_misses_one_face` | M6-59-B B2 |
| 零面积面污染 | Moosers 23 个 folded=0（unfolded>0）；9 自交/8 folded 重复坐标/6 共线；ExF 3076 引用（1950 缺 pair）、ExE 314（144 缺，85 非唯一四元组）；全局 658 zero-area unique pairs | M6-59-B B3 |
| ExF 非 proper 占 14.3% | 33 例 223,385 条：eps=1e-3 proper 191,412、boundary 12,772、strict-inside 18,433、no 768；type1 85.7% proper / type2 85.8% proper；eps 1e-4→1e-1 proper 193,622→178,888 | M6-59-B B4 |
| ExE/transitivity 前提不同 | ExE 42,536（type0 41,257/type1 1,115/type2 164），176 非唯一四元组；transitivity 原始三元组 19,406,122（honeycombKiri 10.4M） | M6-59-B B4 |
| CF 对偶/路径依赖 | 14/33 例 dual violations（1532/136099）；10/33 例 BFS 变化（10185/68049 cells） | M6-59-A |
| 方法与阈值不一致 | FTpoly7 `[221,285]`：B5 triangulation+clip ratio 1.54e-4 判 true vs A sampling-64 未列 true | M6-59-B B5 |

**证据等级说明**：上表为脚本复算数值（高）；"这些因素与失败因果的单一性"并未被隔离实验证明（见 §3 未验证假设）。

---

## 2. 架构建议（设计判断，不是已实现事实）

整体提案见 `architecture-proposal.md`，核心是把四个集合彻底拆开：

- **G = Geometry Overlap Set**（L2 Oracle）：唯一几何真值来源；
- **C = Cell Co-occurrence / Incidence**（L3）：CF/FC 是索引 + 校验证据；
- **V = Layer-order Variables**（L4 BF/BI）：`V ⊆ G`（valid & exact positive）+ quarantine；
- **R = Constraint References**（L5 BT）：每条约束引用必须在 `BI` 或 `BI_quarantine`，否则结构化 fail。

关键契约（详见各分文档）：
1. `FaceRelation` 七类（`positive-area-overlap`/`disjoint`/`boundary-touch`/`degenerate-contact`/`zero-area-face`/`self-intersecting`/`ambiguous`）；`EdgeFaceRelation` 六类（proper-crossing/endpoint-touch/collinear-overlap/strict-inside/no-intersection/ambiguous）。阈值归一化到 scale；`ambiguous` 一等公民；sampling 不作 exact 证明。
2. CF/FC 校验 R1–R6：R1 CF↔FC 互反、R2 无 undefined、R3 CF 项几何对齐、R4 geometry true pair 有 cell 覆盖、R5 对偶一致性（先做 exception registry，**不直接硬断言**）、R6 orphan face。边界接触默认不算关联，另存 contact_evidence。
3. BF/BI：`BF = {FaceRelation=positive-area-overlap ∧ FaceHealth valid ∧ proof=exact}`；候选可由空间索引/CF/BFS 提供，但 BFS 只允许作为优化器；`BI_quarantine` 记录 deg/boundary/zero/self-intersect/ambiguous/CF-pseudo。
4. 约束：按类型定义前提（ExF type1/type2、ExE type0/1/2、transitivity）；不要求统一 proper crossing；缺 pair 不允许 debugger/静默跳过；约束 provenance 写入 BT/日志。
5. 复杂度：transitivity lazy per-variable + cache + CC + quota 诊断；不物化 19.4M；候选走空间索引 + oracle 缓存。

---

## 3. 未验证的假设 / 需要后续阶段验证

- **阈值正确性**：`positiveRel=1e-4`、`degenerateRel=1e-5`、`angleSinFloor=1e-3` 等是沿用 M6-58-B 的暂定值，尚未做最小几何复现校准（M6-59-B 的 `[221,285]` 已显示阈值/方法敏感）。
- **`strict-inside` 的合法性**：ExF 14.3% 非 proper 中 8.2% 为 strict-inside（边整段在面内）；它可能合法（面覆盖边内部）也可能不满足上游“properly intersects”语义；需按约束类型单独验证，不能统一删。
- **边界接触是否应产生 face-cell 关联**：本设计默认“否，仅存 contact_evidence”；但未做生产语义验证。
- **Polygami 36 对是否全是退化面问题**：本设计判 tiny-face-dominated；但“极小面是否永远不作为变量”仍属策略选择（可合法窄区域不能一刀切过滤；需按健康度与阈值）。
- **非简单面的“valid”标准与能否精确判定**：当前 oracle 设计对非简单面判 ambiguous；实际有多少面可修复（triangulation/修复）未做。
- **性能预算**：19.4M 三元组/空间候选/oracle 调用成本的估算未做基准；quota 数值未定。
- **单因因果**：M6-59-A/B 只证相关性与逐对透传，未做隔离实验证明“sliver/自交→违例→漏建”的唯一因果。

---

## 4. 逐条回答评审问题

1. **哪些数据结构应该保留？**
   `V/VV/EV/EA/EF/FV/FE`、`P/SP/SE/CP/SC/CS`、`CF/FC`（作为索引）、`BF/BI`、`BT`、`CON.implied`、`BA/GB/GA/GI`、`M.encode_order_pair`；`V_FV_EV_EA_2_Vf_Ff`（加 FaceHealth）。理由：M6-59-B 的 B1/B5 反例均不是这些结构本身的问题，而是成员生成与语义边界。
2. **哪些数据结构需要重新定义语义？**
   - `CF/FC`：从“真值集合”改为“拓扑索引 + 校验结果”；
   - `BF/BI`：定义域 = Geometry Oracle 正面积重叠；新增 `BI_quarantine`/provenance；
   - `check_overlap(p,BI)`：当前“BI 存在=1”的循环语义需改为“先 oracle、再 BI 一致性检查”；
   - `add_constraint` 缺 pair 的行为（`debugger`→ 结构化 fail/quarantine）；
   - `BT` 需附约束 provenance/validation；
   - transitivity 的 `unpack_cons` 动态生成需加 lazy/cache/quota 元数据。
3. **哪些算法可以直接复用？**
   折叠态 `V_FV_EV_EA_2_Vf_Ff`（L1）；`EF_FV_P_SP_SE_CP_SC_2_CF_FC` 拓扑构造（L3 索引）；`EF_SP_SE_CP_CF_2_BF`/`CF_2_BF` 作为候选/对照；`CON.implied` 预计算 + `solver.infer` 查表；`solver.propagate/guess_vars/initial_assignment`；`FC_BF_BI_BT_2_CC` 与 `FC_CF_CC_Bf_2_Bt3`（transitivity/CC 约简，lazy 化）；`clipConvex`/边界分类思路（作为 oracle 实现的一部分）。
4. **哪些算法需要替换或增加验证层？**
   - 替换：BFS BF 作为变量最终判定（降级为候选/对照）；ExF 仅用 `CF∩CF` 判穿越（需 EdgeFace 关系）；`check_overlap` 的 BI 循环判定；
   - 增加：Geometry Oracle（FaceRelation/EdgeFaceRelation）；FaceHealth；CF/FC 校验（R1–R6）；cell coverage 校验；BF provenance/quarantine；约束 premises 验证；transitivity 上限诊断。
5. **是否需要独立 Geometry Oracle？**
   **需要**。M6-59-B 证据：CF_2_BF 含退化对（miyamoto `[71,112]`），BFS BF 漏真重叠（B1 8 对），BF 含 1101 非真（FTpoly7）与 shell14 51 对交集 0；没有任何现有集合可直接当几何真值。
6. **如何保证 BF/BI 不漏真重叠、不引入退化伪重叠？**
   所有 bbox 相交候选都过 Geometry Oracle（exact 优先；非简单/灰带→ambiguous/quarantine）；BF 只收 `positive-area-overlap ∧ proof=exact ∧ FaceHealth valid`；BFS/CF2 只作候选/对照；每次输出 `BF_geometry` 与 `BF_BFS`/`BF_CF2` 的 diff 审计；B1 8 对/FTpoly7 15285 true/`[221,285]` 作为回归验收。退化/零面/自交对不进 core BF。
7. **如何保证 constraint 引用的 pair 必须存在？**
   `add_constraint` 改为查 `BI`+`BI_quarantine`：缺则写 `constraint_premise_violation`（含 constraint type/F/edge/seg/cells/required_pairs/oracle relation）并阻断进入可求解 BT；绝不 `debugger` 后 `BT[undefined]` 崩，也不静默跳过；solver 只接受 `validation=passed`。
8. **如何控制 transitivity 计算规模？**
   不物化（19.4M 原始三元组，honeycombKiri 10.4M）；lazy per-variable 展开（现有 `unpack_cons` 方向）；`FC∩CF` 用排序数组/bitset；per-variable cache + CF/CC 版本失效；保留 `CC` 剪枝；加 `maxTriplesPerVariable`/`maxLazyExpansions`/`maxCacheEntries` 并显式报告触发（不静默截断）。

---

## 5. 交付与反例矩阵
- `counterexample-matrix.json`（14 个 entry：miyamoto `[71,112]`、B1 8 对、Polygami 36 对汇总+逐对、Moosers 零面积、shell14 51 对、FTpoly7 `[221,285]` 方法差异、FTpoly7 BF 非真/漏建汇总）。
- 所有设计文档：`geometry-relation-contract.md`、`geometry-oracle-design.md`、`cf-fc-contract.md`、`bf-bi-builder-design.md`、`constraint-semantics.md`、`complexity-design.md`、`architecture-proposal.md`。
- 本阶段无生产代码修改、无 baseline 修改、无提交生产代码。

## 6. 总体判断（与 M6-59-C 指令一致）
当前证据**足够启动架构重构设计**（本报告），但**不足以直接启动生产重写**：阈值/语义（strict-inside、边界接触关联、非简单面策略）、性能预算和最小几何复现仍需后续阶段（M6-59-B 的后续校准 / M6-60 影子实现）验证。
