# M6-59-J — Solver Soundness & Constraint Coverage Audit（只读）

> 性质：求解结果正确性与约束覆盖审计；**未改 `src/`、未改生产 BF/BI/CF/FC/EF/BT/ExF/ExE、未改 Production transitivity、未改 M6-59-I Adapter 实现、未将 blocked triples 加入 BT3、未将 quarantine/pending 加入 core_BF、未把单解当唯一解、未改 baseline、未提交生产代码**；G/H/I 产物只读且 hash 未变。
> 运行：`node artifacts/m6-59-j/repro-m6-59j.js`

## J1 — 求解状态与约束覆盖契约

`j1-solver-coverage-contract.json` · `j1-case-coverage-matrix.json` · `j1-status-classification-tests.json`（8/8）
- 定义 6 状态：A `solved_under_admitted_constraints`、B `solved_with_complete_constraint_coverage`、C `contradiction_under_admitted_constraints`、D `incomplete_due_to_blocked_constraints`、E `complexity_exceeded`、F `no_constraints`（区分 true_no_constraints vs all_constraints_blocked）。
- B 严格于 A：必须 A + blocked_triples=0 + blocked_constraints=0 + unconstrained_vars=0；A 不自动升级 B。
- 33 例语义状态：**A 9 · B 3 · C 8 · D 0 · E 9 · F 4**（合计 33）；B 仅 `brochurefold/mapfold/russianTriangle`（无 blocked、无 unconstrained）。

## J2 — 6 个 Contradiction 真实性审计

`j2-contradiction-audit.json` · `j2-unsat-core-registry.jsonl` · `j2-contradiction-reproduction.json`
- 6/6 复现 `status=contradiction`（stage initial_assignment），重复运行同 status/同 conflict；**constraint 顺序 shuffle、variable 顺序 reverse、variable 顺序 shuffle 均仍 contradiction**。
- 全部提取并验证 **subset-minimal unsat core**（1-minimal 删除验证）：
  | case | core size | 说明 |
  |---|---:|---|
  | Curved_curvedcrease2 | 16 | ExF type2 等 |
  | Curved_shell6 | 72 | ExF type2 等 |
  | Kirigami_miyamotoTower | **1** | ExF type1 `[38,79,105]` 单约束即不可满足 |
  | Origami_flat_crane | **2** | ExF type1 `[40,11,8]` + ExE type0 `[8,34,40,11]` |
  | Polygami_polygamiCross | **2** | ExF type1 `[13,17,38]` + ExE type1 `[38,17,13]` |
  | Tessellations_langOvalTessellation | **1** | ExF type1 `[0,115,108]` |
- 政策/几何敏感：`flat_crane` core 的 ExF edge104/face8：`proper-crossing` 在 eps=1e-4/1e-3/1e-2，但 eps=0.1 变 `endpoint-touch` → **eps_sensitive=true / policy_dependency=true**；其余 5 例 core 无 eps-sensitive、无 FaceHealth 特殊状态、不依赖 strict-inside/ambiguous/quarantine。所有 core 内 pair 均为 core_BF（未越过准入）。
- 每例 necessity 逐项验证：删除 core 中任一约束后变 sat（`still_unsat=false`），minimal_verified true。

## J3 — 2 个新增 Solved 正确性审计

`j3-two-solved-audit.json` · `j3-solution-verification.json` · `j3-blocked-triple-risk.jsonl`
- 两例均 `solved_under_admitted_constraints`（A，不是 B）：
  | case | raw | eligible | blocked | accepted | unconstrained | solutions_per_component (lim=5) | uniqueness_proven | 约束满足检查 |
  |---|---:|---:|---:|---:|---:|---|---|---|
  | Popup_castlePopup | 14,371 | 9,492 | **4,879** | 1,844 | 2 | `[1,2,2,2,2,2,4,4,5]`（lower bound 2560） | **false** | violations **0** / checked items |
  | Popup_popupSimple | 59,060 | 47,292 | **11,768** | 888 | 0 | `[1,5]`（lower bound 5） | **false** | violations **0** |
- 多解/唯一性：两例均有多个合法赋值（组件枚举到 lim=5 仍有满 5 分支，exhaustive=false）；`uniqueness_proven=false`（castle 另有 2 个 unconstrained vars）。
- blocked triple 风险：castle unique blocked 4,823：**4,808 potentially_solution_relevant** + 15 provably_irrelevant；popupSimple unique blocked 11,500：**11,500 potentially_solution_relevant**。→ 不能称完整约束覆盖。

## J4 — Blocked Triple 全量风险分类

`j4-blocked-triple-risk-summary.json` · `j4-blocked-triple-risk-registry.jsonl` · `j4-risk-classification-rules.md`
- 口径：occurrences **553,925**；per-case unique blocked triples **529,711**；per-case unique blocked pairs **25,073**（均非跨案例全局去重，face id 按案例局部）。
- cause（per-case unique）：`facehealth_invalid 473,356` · `geometry_invalid 21,436` · `ambiguous_evidence 34,919`（合计 529,711）。
- impact（per-case unique）：`insufficient_evidence 513,388`（全部非 solved 案例，保守不判无关）· `potentially_solution_relevant 16,308` · `provably_irrelevant_to_current_constrained_solution 15`。
- 16,308 潜在相关全部来自 `Popup_castlePopup 4,808` 与 `Popup_popupSimple 11,500`；规则与限制见 `j4-risk-classification-rules.md`（不凭 blocked reason 直接推断解影响）。

## J5 — 33 例全量状态重审

`j5-all-33-final-status.json` · `j5-g-i-j-status-diff.json`
- G 状态：solved10 / contradiction2 / incomplete8 / complexity9 / no_constraints4
- I 状态：solved12 / contradiction8 / complexity9 / no_constraints4 / incomplete0（G 10 solved 保持）
- J 语义：A 9 / B 3 / C 8 / D 0 / E 9 / F 4
- 9 个 complexity_exceeded 保持 E（未因 Adapter 分类被算 solver pass）；4 个 no_constraints 细分：`Bases_squareBase`、`SimpleFolds_simpleVertex` = true_no_constraints；`Curved_Improvisation-62`、`Curved_shell14` = all_constraints_or_triples_blocked。
- 2 个新增 solved 仅 A（非 B）；6 个新增 contradiction 均有 J2 core 证据；`g_solved_preserved=true`。

## J6 — 不变量与工程隔离

`j6-invariant-tests.json`（**10/10**） · `j6-baseline-diff.json`
- core_BF **132,437** / pending **72** / quarantine **68,908** 与 G 基线一致（注：统一为 68,908，非 928908）。
- adapter checksum 稳定；raw triples 全有去向；blocked triples provenance 保留（registry 529,711 行）；contradiction 可复现；solved 未越过准入；G/H/I 文件 hash 未变；`git status -- src` clean。

## 验收门槛（`acceptance-gates.json`，7/7 pass）
J1 contract+tests 8/8 · J2 6/6 cores verified · J3 both solved audited & solutions satisfy accepted constraints · J4 blocked risk full 529,711/553,925 · J5 33 status · J6 invariants 10/10 · isolation clean。

## 十一个最终问题
1. **6 个 contradiction 是否都能重复触发？** 是：6/6 重复运行同 status/conflict；constraint 顺序、variable 顺序变化下仍 contradiction。
2. **是否得到可信的最小冲突子集？** 是：6/6 提取并 1-minimal 验证（core size 16/72/1/2/2/1；删除任一核心约束后恢复 sat）。
3. **contradiction 是否依赖几何政策未决 pair？** 1/6 是：`flat_crane` core 的 ExF edge104/face8 在 eps=1e-3 proper-crossing、eps=0.1 endpoint-touch（eps_sensitive）；其余 5 例 core 不依赖 eps/health/policy未决（全部 core pair core_BF，无 strict-inside/ambiguous/quarantine）。
4. **两个新增 solved 是否只是部分约束集合下的解？** 是：两者均 A（`solved_under_admitted_constraints`），blocked triples 4,879/11,768，blocked constraints 也存在；不是 B 完整覆盖。
5. **是否证明两个 solved 解唯一？** 否：`uniqueness_proven=false`；castle solutions_per_component 有 2/4/5 分支（lower bound 2560，2 unconstrained vars）；popupSimple lower bound 5；均未穷举完 lim=5。
6. **blocked triples 中有多少可能影响已求解变量？** per-case unique **16,308** 个 `potentially_solution_relevant`（castle 4,808 + popupSimple 11,500）；另 15 provably_irrelevant（castle），其余 513,388 insufficient_evidence（非 solved 案例）。
7. **553,925 blocked occurrences 有多少已获可审计风险分类？** 全部：529,711 per-case unique triples 每个在 registry 有 cause/impact/pairs/states/occurrences；553,925 occurrences 由 occurrences 汇总覆盖。
8. **33 案例有多少达到完整约束覆盖？** **3/33** 达到 B（brochurefold/mapfold/russianTriangle，blocked=0/unconstrained=0）；9 例 A（部分约束 solved）；8 C；9 E；4 F；0 D。
9. **是否需将 solved 细分为部分约束 solved 与完整约束 solved？** 是：J1 明确 A vs B；9 A vs 3 B，且 2 个新增 solved 属 A。
10. **是否具备批准部分约束政策的证据？** **尚不具备全面批准条件**：J 提供了 contradiction core、A/B 区分、blocked 风险与 16,308 潜在相关 triples 的审计基础；但仍需逐类审批 H3/H4 的 ambiguous/strict-inside/facehealth 政策及 eps-sensitive 约束（如 flat_crane），本阶段不批准政策。
11. **是否具备生产重构评审条件？** **否**：仍需 94,571 unique blocked 约束政策、FaceHealth 最终规则、strict-inside/boundary/ambiguous 类型语义、solver 完整性与 complexity budget、以及全量几何/拓扑/约束正确性证据；**不批准生产重构**。
