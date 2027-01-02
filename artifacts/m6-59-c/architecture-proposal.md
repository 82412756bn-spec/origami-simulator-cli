# M6-59-C · DEFOX 几何—拓扑—层序变量接口重构（架构提案）

> 性质：设计评审/目标架构，不是实施计划的第一步；**本阶段不改生产代码**。
> 依据：M6-58-A/B、M6-59-A/B 证据与 `counterexample-matrix.json`。

## 1. 四集合分离（本提案的核心）

当前 DEFOX 把四个概念粗糙地混在 `CF/FC`、`BF/BI`、`BT` 中。目标架构强制区分：

| 集合 | 语义 | 唯一 owner | 不是 |
|---|---|---|---|
| **G** Geometry Overlap Set | Geometry Oracle 判定的 `positive-area-overlap` pair（含 proof/ratio/provenance） | Layer 2 | 不是 cell 共现，不是 BF |
| **C** Cell Co-occurrence Set | `CF[c]`/`FC[f]` 与 cell 校验结果（含 false-positive/coverage-gap/dual-violation 标注） | Layer 3 | 不是几何真值 |
| **V** Variable Set (BF/BI) | 参与层序关系的变量，默认 `V ⊆ G`（valid & exact positive）；含 quarantine | Layer 4 | 不是 `CF_2_BF`、不是 BFS 结果 |
| **R** Constraint References | `BT` 里每条约束引用的 pair/F 元组 + 验证状态 | Layer 5 | 不是自动成立；缺 pair 必须显式失败 |

**设计不变式**：
- `V` 的存在性由 `G` + FaceHealth 决定（不依赖 C 的出现次序）；
- `C` 是计算候选/验证结构，可辅助召回、校验、解释；**不能反向定义 G/V**；
- `R` 中每条约束的每个 required pair 必须在 `BI(V)` 或 `BI_quarantine` 中有记录；否则不可进入可求解 BT。

## 2. 五层目标架构

```
┌─ L1 Folded Geometry ──────────────────────────────────────────────┐
│ 输入: V, FV, Ff, EA, Vf(Fold)                                     │
│ 输出: FaceGeometry{face_id, polygon, area, orientation,           │
│        FaceHealth(valid/collapsed/self-intersecting/sliver)}       │
│ 责任: 不判断关系；只产出可复用的几何与健康事实 + provenance        │
└───────────────────────────────┬───────────────────────────────────┘
                                │ FaceGeometry
┌─ L2 Geometry Relation Oracle ─┴───────────────────────────────────┐
│ FaceRelation / EdgeFaceRelation（exact-first；ambiguous 一等公民） │
│ 输出 provenance：method/proof/eps/thresholds/input_hash/score      │
└───────────────────────────────┬───────────────────────────────────┘
                                │ G: FaceRelation table + EdgeFace
┌─ L3 Cell & Incidence Validation ──────────────────────────────────┐
│ CF/FC (保留现有为索引) + CellRelation                               │
│ 校验: R1 CF↔FC互反, R2 无undefined, R3 CF项几何对齐,               │
│       R4 覆盖完整性(geometry true → 有 cell), R5 对偶一致性,       │
│       R6 orphan faces；输出 exception registry/coverage gaps       │
└───────────────────────────────┬───────────────────────────────────┘
                                │ C: CF/FC + validation evidence
┌─ L4 Layer-order Variable Builder ─────────────────────────────────┐
│ BF/BI 由 geometry-oracle(+health) 决定；候选可由 Spatial index/     │
│ CF/FC/旧BF 召回；BFS 仅优化器；输出 quarantine 与 provenance       │
└───────────────────────────────┬───────────────────────────────────┘
                                │ V: BF/BI (+quarantine)
┌─ L5 Constraint Builder & Solver ──────────────────────────────────┐
│ ExF/ExE/transitivity 按类型定义几何前提；BT 带 provenance/校验；    │
│ transitivity lazy 展开 + CC 剪枝；缺 pair 结构化失败而非 debugger  │
└───────────────────────────────────────────────────────────────────┘
```

### 层间接口（原则性）
- L1→L2：`FaceGeometry[]`（带 FaceHealth、geometry_hash）。
- L2→L3/L4/L5：只读 query（可按 pair/edge-face），带缓存与 provenance；
- L3→L4：`cell_evidence(pair)`（共享 cell 列表 + `CellRelation` 校验状态）——仅 evidence，不 gate；
- L4→L5：`BI`（Map key→index）+ `BF` + `BI_quarantine`（含原因）；
- L5→输出：`BT` + `constraint provenance` + `FO`；solver 只接受 validated constraints。

## 3. 每层的可复用 vs 需替换/新增（回答复盘问题）

| 层/模块 | 可直接复用 | 需重定义/替换 | 需新增 |
|---|---|---|---|
| L1 折叠态 | `V_FV_EV_EA_2_Vf_Ff`（`conversion.js:362-423`） | `Vf undefined` 的语义（`index.js:120-127` 判 vf-undefined）；正常/异常区分 | `FaceHealth`（自交/塌缩/等周比/重复坐标）+ provenance |
| L2 Oracle | 凸多边形 `clipConvex` 思路（M6-58-B 已用） | 阈值/容差统一；`report` 目前按 eps 列表 | 三角剖分 exact、非简单面降级、边界分类 flags、缓存/输入 hash、ambiguous 契约 |
| L3 CF/FC | `EF_FV_P_SP_SE_CP_SC_2_CF_FC` 作为索引（`467-541`）；`SF_map/SC` | 不把 CF 当真值；新增 R1–R6 校验报告与 exception registry | `CellRelation`（cell↔face 几何校验）、coverage gap 检测（采样点→cell）、双 cell dual 分类 |
| L4 BF/BI | `M.encode_order_pair`；`BF/BI` 结构本身；`CF_2_BF` 作为对照 | BF 生成：几何谓词主判定；BFS（`557-612`）降级为候选/对照；BI 不做隐式存在性假定 | quarantine 表、pair provenance、spatial candidate generator、legacy baseline 对照 |
| L5 Constraints/Solver | `CON.implied`（`constraints.js`）、`infer/propagate/guess_vars/solve`（`solver.js`）、`FC_BF_BI_BT_2_CC`、`FC_CF_CC_Bf_2_Bt3` | `ExF_fill_BT` 不直接以 `CF∩CF` 当穿越（需 EdgeFace 关系）；`add_constraint` 缺 pair 从 debugger 变结构化校验；Type1/2 前提分开定义 | 约束 provenance/validation、lazy transitivity 预算/缓存、ambiguous 约束 quarantine |

## 4. 反例如何在新契约下被处理（端到端）

| 反例 | G(Oracle) | C(CF/validation) | V(BF/BI) | R(constraint) |
|---|---|---|---|---|
| miyamoto `[71,112]` | `degenerate-contact`（/amb 1e-4） | cell 694 flagged `CF_geometry_false_positive`（sliver） | 不进 BF（quarantine） | ExF `[71,113,112,112]` premise fail + missing pair → quarantine，不崩 |
| B1 8 对 | `positive-area-overlap` exact | 共享 cell ✓ | in BF（provenance geometry-oracle） | 引用 pair 存在，passed |
| Polygami 36 对 | `zero-area-face`/degenerate-sliver | `FC_a=[]` → `orphan_face` + `CF_coverage_gap` | quarantine（非核心 BF） | 引用约束 quarantine |
| shell14 51 对 | `disjoint`（ratio 0） | `CF_geometry_false_positive` | 不进 BF | 不生成伪变量引用 |
| FTpoly7 `[221,285]` | `ambiguous`（A/B 方法差） | 共享 cell 证据记录 | quarantine | 不强判；报告 ambiguous |

## 5. 迁移顺序（仅路线图，不是本轮执行）
1. **契约冻结（M6-59-C 后）**：接受本设计的枚举/字段/不变式；最小几何复现校准阈值（M6-59-B 未完成部分）。
2. **只读 Oracle 影子模式**：在现有管线旁运行 L2/L1 健康检查与 provenance 采集，不改变 BF/BT/输出；输出 diff（B1/B2/B5 反例回归）。
3. **L3 校验影子模式**：R1–R6 全量只读，产出 registry；确认合法例外后再考虑生产断言。
4. **L4 BF 阴影构建**：`BF_geometry` 与现有 `BF/BFS/CF2` 并列输出；验收反例矩阵；仍不改生产输出。
5. **L5 约束校验**：ExF/ExE/transitivity 前提按类型逐类验证；先 quarantine，后选择性启用。
6. **切换与回滚**：仅在上述影子阶段验收通过后，才讨论生产替换（不在 M6-59-C）。

## 6. 非目标 / 本轮不做
- 不实现上述任何层到 `src/`；不改现有 `BF/BI/CF/FC/EF/BT/ExF/ExE`；不删面/边；不过滤 sliver；不改 baseline；不提交生产代码。
- 不把 `CF_2_BF` 或 BFS BF 任一方宣布为最终真值。
- 不预先决定 `strict-inside` 等语义的最终合法性（留给按类型验证）。

## 7. 评审问题速答（详见 `report.md`）
1. 保留：`V/VV/EV/EA/EF/FV/FE`、`M.encode_order_pair`、`CON.implied`、`solver` 骨架、CF/FC 作为索引。
2. 重定义：CF/FC 语义（索引 vs 几何真值）、`CF_2_BF`/BFS BF 的地位、`check_overlap` 循环语义、`add_constraint` 缺 pair 行为。
3. 可复用：`V_FV_EV_EA_2_Vf_Ff`（L1，需健康检查）、cell 拓扑构造、taco-tortilla `CC`/transitivity 约简、solver 传播回溯。
4. 需替换/新增验证层：BF 生成（geometry predicate 主判定）、ExF 穿越判据、CF 对偶/覆盖校验、Geometry Oracle。
5. **需要独立 Geometry Oracle**：是（M6-59-B 已证仅凭 CF/BF 不能作真值）。
6. 防漏/防伪：候选召回（空间/CF hint）+ exact oracle + quarantine；BFS/CF2 不 gate。
7. 约束 pair 存在性：`add_constraint` 必须有 `BI/BI_quarantine` 查询与结构化失败；未通过约束不进可求解 BT。
8. transitivity 规模：lazy per-variable + cache + CC + 上限诊断（不物化 19.4M）。
