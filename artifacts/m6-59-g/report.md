# M6-59-G — Independent Shadow Integration Test（只读生产）

> 性质：独立影子链路集成验证；所有代码/产物位于 `artifacts/m6-59-g/`；**未改 `src/`、未改生产 BF/BI/CF/FC/EF/BT/ExF/ExE、未删/过滤/合并面边点、未把 pending/quarantine 提升为 core_BF、未静默跳过 constraint、未改 baseline、未提交生产代码**。
> 运行：`node artifacts/m6-59-g/repro-m6-59g.js`

## G1 — 模块接口与契约测试

`g1-shadow-pipeline-schema.json`：定义 7 个模块（Folded Geometry / Geometry Oracle / CF-FC Validator / GCVR Classifier / BF-BI Builder / Constraint Validator / Shadow Solver）的输入输出、canonical pair key（`M.encode_order_pair`）、每 pair provenance 字段（`relation/proof/method/ratio/health/cell_support/source/validation/quarantine_reason`）、统一错误结构与阶段可重跑声明。

`g1-module-contract-tests.json`：**7/7 通过**（canonical key 无向；core/pending/quarantine/constraint/solver 记录字段齐全）。

## G2 — G/C/V/R 状态转换（完整链路）

`g2-gcvr-integration.json` · `g2-state-transition-tests.json`（**11/11** 通过）：
- 状态互斥：`core_BF` / `V_topology_pending` / `quarantine_*`；R 仅允许 `core_BF`；R→pending/quarantine 结构化阻断；R→不存在 pair 硬失败。
- 全链路总计：**core_BF 132,437** · **V_topology_pending 72** · **quarantine 68,908**（与 F 的 R4 72 pending 对齐）。
- 任何 pending/quarantine 未被提升：solver assigned 中 `illegal_assigned_pairs = 0`。

## G3 — CF/FC 与区域覆盖验证

### 区域覆盖（72 个 R4 gap）`g3-region-coverage-audit.json`
对每个 gap 用**精确交集多边形**（凸 clip / 三角+clip）与 cell union 做面积验证（不是质心单点）：
- tolerance：`eps = max(1e-9, 1e-6 * intersection_area)`；uncovered = max(0, area(P) − Σ area(P∩cell))；并用 64-grid 采样交叉核对。
- 结果：**72/72 `full_coverage`**（38 `CF_association_missing_face_geometry_covers_cell` + 34 `cell_covers_intersection_but_CF_misses_one_face` 均为 full；partial=0, ambiguous=0, no=0）。
- 覆盖比例 min 0.9999990、max 1.00000002（数值容差内）；最高 uncovered 1.01e-4（在 eps 容差内）；每 gap 交集 piece 数最多 2。
- 结论：R4 的 72 个 gap 不是 cell 覆盖缺失；是 **CF/FC 缺少关联**（cell 几何覆盖已由区域面积证明）。

### R5 复现 `g3-r5-reproduction.json`
- 40/40 复现，**stable=true**，mismatches 0：34 disjoint-CF +5 boundary-touch-CF +1 SF_map toggle stuck。

## G4 — Shadow BF/BI 与 Constraint Integration

`g4-shadow-bt-integration.json` · `g4-constraint-failure-registry.jsonl`

- 约束候选总计 **265,921**（ExF 223,385 + ExE 42,536）
- 接受进入 Shadow BT：**165,439**（ExF 124,427 / ExE 41,012）
- 阻断并登记 registry：**100,482**（ExF 98,958 / ExE 1,524）
- 阻断原因（多标签，记录于 registry）：
  - `premise_invalid` 63,951；`premise_needs_review_strict_inside` 10,509；`premise_needs_review_ambiguous` 4,499
  - `required_pair_quarantine:*`（self-intersecting 110,957 / ambiguous 4,779 / zero-area 4,480 / sliver 3,697 / degenerate 2,608 / CF-pseudo 999 / boundary 177）
  - `required_pair_V_topology_pending` 2
  - ExE prem: `non_collinear_edges` 245、`non_unique_quad` 166
  - `required_pair_not_variable:self` 100
- **没有静默跳过**：考虑数 = 接受 + 阻断；F 阶段要求的 42,620 个 unresolved/manual 引用均进入 registry（作为 blocked/premise_needs_review/ambiguous/required_pair quarantine），未自动放行。
- F4 自交：Moosers `[28,312]`、FTpoly7 `[94,121]` 仍按 quarantine/非变量处理，未进入 core_BF。

## G5 — Shadow Solver 集成

`g5-shadow-solver-regression.json` · `g5-solver-provenance.jsonl`

- 33 例状态分布：**solved 10** · **contradiction 2** · **incomplete 8** · **complexity_exceeded 9** · **no_constraints 4**
- 合法性与完整性：
  - `illegal_assigned_pairs = 0`（assigned 变量全在 core_BF；无 pending/quarantine）
  - `total_assigned_vars = 245`；`unconstrained_vars = 45`（明确记录，未把无约束变量当作已证明层序）
  - solved 例产出 FO（`fo_count` 记录）；provenance JSONL 含每例 status/core_BF/pending/quarantine/accepted/blocked/solver 结果
- `incomplete` 8 例原因均为**真实集成缺口**：`production_transitivity_requires_pairs_not_in_core_BI (I is not iterable)` —— 生产 transitivity 假设所有 FC∩CF 三元组对都在 BI 中；shadow core_BF 不含 quarantine/pending 对，导致 `SOLVER.initial_assignment` 在 transitivity 展开时遇到缺 pair。已结构化记录，未降级为 solved。
- `contradiction` 2：`Bases_birdBase.fold`、`Origami_flappingBird.fold`（initial_assignment/solver conflict）。
- `complexity_exceeded` 9：预算 `BF>5000 / accepted>5000 / trans triples>200000` 触发（explicit）。
- `status_category_tests`：solved / contradiction / incomplete / complexity_exceeded 四类合成/实际测试均通过（contradiction 用 type1 非法配置 [1,2]；solved 用 [0,0] 通过并得到 2 解）。

## G6 — 84 例回归与性能

`g6-corpus-regression.json` · `g6-performance.json`
- **可运行 33 例**：全部走完 Shadow 链路各阶段（core/pending/quarantine/constraints/solver statuses 见上）。
- **其余 51 例**：按 M6-59-A 阶段记录：`vf-undefined 38`、`precision-fail 10`、`import-error 3`（共 84 = 33 ok + 51）；未进入 solver 的案例**不计为 solver pass**。
- 与 legacy 对照（同 33 例）：legacy BF / CF2 / shadow core/pending/quarantine、legacy ExF+ExE vs shadow accepted/blocked 均在 per-case 中；不以旧系统结果为唯一正确性。
- 性能：全 G 运行约 **81.2s**（G3+G4/G5/G6；Node RSS ~570MB）；per-case timing（load/shadow_build/total）在 `g6-performance.json`。

## G7 / 验收门槛（`acceptance-gates.json`，7/7 pass）
1 Shadow Pipeline 端到端（33 例全阶段；module tests 7/7）
2 GCVR 一致（11/11；core 132,437 / pending 72 / quarantine 68,908）
3 R4 区域覆盖 **72/72 full_coverage**
4 R5 分类稳定 **40/40**
5 约束无静默跳过（consider=accept+block；blocked registry 100,482）
6 Solver 状态可解释（5 类状态 + synthetic tests；illegal assigned 0）
7 `git status -- src` clean（生产未变）

## 七个最终判断
1. **Shadow Pipeline 是否端到端运行？** 是（33 个 CF-reachable 例全部端到端；51 例在前置阶段失败并记录；solver 侧 10 solved / 2 contradiction / 8 incomplete / 9 complexity_exceeded / 4 no_constraints，均记录原因）。
2. **G/C/V/R 契约是否在完整链路保持一致？** 是（11/11；pending 72 未进 core；quarantine 未进 solver；illegal assigned 0）。
3. **R4 区域覆盖是否得到证明？** 是（72/72 full_coverage，区域面积容差 eps=1e-6，uncovered 最大值在容差内；非质心单点）。
4. **R5 分类是否稳定？** 是（40/40 复现，0 mismatch）。
5. **ExF/ExE 是否仍阻断求解的合法约束？** 是：100,482 条被阻断（premise invalid 63,951 / strict-inside 10,509 / ambiguous 4,499 / quarantine/required-pair 等），其中含 F 的 42,620 unresolved；另 production transitivity 对非 core pair 的假设导致 8 例 incomplete。语义政策未闭合前不能放行。
6. **Shadow Solver 是否具备可解释结果状态？** 是：5 类状态、provenance JSONL、illegal=0、unconstrained=45 单列、synthetic tests 四类通过。
7. **是否达到生产重构评审条件？** **否**。本次只证明影子链路可集成运行且状态可解释；仍需解决：transitivity 对非 core pair 的兼容（8 incomplete）、100k blocked 约束的语义政策（strict-inside/boundary/ambiguous）、complexity budget 9 例、以及 FaceHealth multi-metric policy；**不批准生产重构**。

## 证据等级
- 已验证（脚本复算）：G1 7/7、G2 11/11、G3 72/72 full_coverage + R5 40/40、G4 265,921 considered/165,439 accepted/100,482 blocked、G5 状态分布与 illegal=0、G6 84 阶段统计与耗时。
- 架构建议：V 三态、R 引用阻断、Shadow BT 仅收 core+premise valid；未在生产启用。
- 未验证/未决：production transitivity 兼容（incomplete 8）、blocked 语义政策（strict-inside/ambiguous 等）、complexity budget 阈值校准、legacy 对照 solver 未重跑（仅计数对照）、41 个前阶段失败样本的更深几何原因。
