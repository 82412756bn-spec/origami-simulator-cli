# M6-59-K — Constraint Policy Adjudication（只读生产；G/H/I/J 冻结）

> 性质：约束准入政策审议与求解风险闭环；**未改 `src/`、未改生产 BF/BI/CF/FC/EF/BT/ExF/ExE、未改 Production transitivity、未改 M6-59-I Adapter、未改变 core_BF/pending/quarantine、未把 quarantine 提升为正常变量、未把 insufficient_evidence 当 irrelevant、未把 A 升级 B、未覆盖 G/H/I/J 冻结产物、未改 baseline、未提交生产代码**。
> 运行：`node artifacts/m6-59-k/repro-m6-59k.js`

## K1 — 16,308 Potentially Relevant Triples 专项审计

`k1-potential-relevant-audit.json` · `k1-blocked-solution-impact.jsonl`（16,308 行） · `k1-two-solved-policy-review.md`
- 两例合计 16,308：Popup_castlePopup 4,808；Popup_popupSimple 11,500。
- 逐条结论（四类互斥）：
  - **`provably_irrelevant` 1,082**（castle 54、popupSimple 1,028）：所有 blocked pair 均为 exact 确定性非正（zero-area-face/degenerate-contact），无 ambiguous，附 proof certificate；
  - **`semantics_unresolved` 15,226**（castle 4,754、popupSimple 10,472）：blocked pair relation ambiguous / self-intersect sampling-estimate，几何/约束语义未定；
  - `potentially_solution_relevant` 0 · `insufficient_evidence` 0。
- 两 solved 状态保持 **A（solved_under_admitted_constraints）**：castle raw/eligible/blocked 14,371/9,492/4,879，accepted 1,844，unconstrained 2，solutions lower bound 2560，uniqueness_proven=false；popupSimple 59,060/47,292/11,768，accepted 888，unconstrained 0，lower bound 5，uniqueness_proven=false；accepted 约束检查 0 violations。

## K2 — 94,571 Unique Blocked Constraints 政策审议

`k2-constraint-policy-decisions.json` · `k2-policy-decision-registry.jsonl`（94,571 行） · `k2-policy-category-summary.json` · `k2-policy-adjudication-report.md`
- 唯一约束 ID 规则不变；100,482 行 → 94,571 唯一（重复 5,911）。
- 政策决策（唯一约束合计 94,571）：
  - **`reject` 62,565**（premise/structure invalid 59,283 + geometry fact false 3,282）
  - **`review_required` 29,856**（evidence insufficient/ambiguous 22,597 + strict-inside/review 7,259）
  - **`defer` 2,150**（facehealth/zero-area 2,149 + topology pending 1）
  - **`admit_candidate` 0**（无 blocked 约束在无未决前提下有充分证据）
- 来源：ExF reject 62,053/review 29,165/defer 1,851；ExE reject 512/review 691/defer 299。原标签全部保留；主语义互斥。

## K3 — Contradiction Core 语义复核

`k3-contradiction-policy-audit.json` · `k3-single-constraint-core-audit.json` · `k3-eps-sensitivity-audit.json` · `k3-core-policy-decision.md`
- 6 例全部复核；core 内 required pairs 均 core_BF，无 FaceHealth 特殊。
- 决定：`contradiction_verified_under_admitted_policy`（curvedcrease2/shell6/Polygami）3；`contradiction_verified_semantics_valid`（miyamoto/langOval）2；**`review_required`（flat_crane）1**。
- 单约束 core：miyamoto ExF type1 `[38,79,105]` 的 EA-derived BA0 tuple=`22`，langOval `[0,115,108]` tuple=`11`，均不在 `CON.valid[1]=["12","21"]`；约束 premise valid、pair core_BF、FaceHealth valid → 合法约束与 EA 初始赋值冲突。
- flat_crane：ExF edge104/f3=8 在 eps=1e-4/1e-3/1e-2 为 proper-crossing，eps=0.1 为 endpoint-touch（raw proper 1、proper 1→0、endpoint touches 2→3）；矛盾依赖该约束（删除后 sat）→ 需独立 eps_sensitive 政策状态。

## K4 — 三个 B 完整覆盖案例回归基准

`k4-complete-coverage-regression.json` · `k4-baseline-checksums.json` · `k4-complete-coverage-contract.md`
- 3/3 仍满足 B（solved + blocked constraints=0 + blocked triples=0 + unconstrained=0 + violations=0 + repeat checksum 一致）：
  - brochurefold: core_BF 28, accepted ExE 13, eligible transitivity 56, blocked 0/0, unconstrained 0, violations 0
  - mapfold: core_BF 28, accepted ExE 13, eligible transitivity 56, blocked 0/0, unconstrained 0, violations 0
  - russianTriangle: core_BF 20, accepted ExE 6, eligible transitivity 30, blocked 0/0, unconstrained 0, violations 0
- B 契约冻结；任何政策变更后必须重跑 K4，若不再满足 B 需如实降级。

## K5 — Shadow Policy Engine 设计规范

`k5-shadow-policy-engine-spec.json` · `k5-policy-rule-catalog.json` · `k5-policy-engine-design.md`
- 输入/输出五决策（admit/reject/quarantine/review_required/defer）；决策记录含 decision_id/constraint_id/required_pairs/geometry_evidence/facehealth_evidence/premise_validation/policy_rule_id/decision/reason/confidence/provenance。
- 规则目录 v1（PE-ADM-01 / PE-REJ-01/02 / PE-REV-01/02/99 / PE-QUA-01 / PE-DEF-01）；冲突最严格优先；规则版本化、可复现、无默认静默 admit、ambiguous 不自动 admit、eps-sensitive 保留精度、pending/quarantine 不自动提升。仅设计，未接入生产。

## K6 — 全量统计、隔离与验收

`k6-policy-coverage-summary.json` · `k6-invariant-tests.json`（**8/8**） · `k6-baseline-diff.json` · `acceptance-gates.json`（**7/7**）
- 分母严格区分：94,571 unique blocked constraints / 100,482 blocked rows / 553,925 blocked triple occurrences / 529,711 per-case unique blocked triples / 25,073 per-case unique blocked pairs。
- core_BF 132,437 / pending 72 / quarantine 68,908 与 G 基线一致；G/H/I/J 文件 hash 未变；`git status -- src` clean。

## 十个最终问题
1. **16,308 个 potentially relevant triples 有多少获得可复核结论？** 全部 16,308：`provably_irrelevant` 1,082（附证书）+ `semantics_unresolved` 15,226（逐条记录）。
2. **两个新增 solved 是否仍只能标记部分约束 solved？** 是，仍为 A；castle/popupSimple 仍有 4,808/11,500 potentially relevant blocked triples，uniqueness_proven=false，0 violations 只证明 admitted 子集有解。
3. **94,571 唯一 blocked constraints 政策分布？** reject **62,565** · admit_candidate **0** · review_required **29,856** · defer **2,150**。
4. **哪些政策仍缺乏几何证据？** review_required 的 29,856（ambiguous 22,597 + strict-inside/review 7,259）+ defer 的 2,150（FaceHealth/零面积 2,149 + topology pending 1）仍缺证据/模块政策；无 admit_candidate。
5. **miyamotoTower / langOval 单约束 contradiction 是否语义有效？** 是：两例约束 premise valid（proper-crossing/f1f2 positive）、pair core_BF、FaceHealth valid，单约束冲突来自 EA-derived BA0 tuple（22/11 不在 valid ["12","21"]）；归类 semantics_valid，但仍需 EA/几何初始序复核。
6. **flat_crane eps-sensitive core 是否需要独立政策？** 是：eps≤1e-2 proper-crossing、eps=0.1 endpoint-touch；矛盾依赖该约束 → review_required，需要独立 eps_sensitive 状态。
7. **其他四个 contradiction 是否依赖未批准政策？** 否：curvedcrease2/shell6/Polygami verified under admitted policy；miyamoto/langOval semantics valid；无 eps/health/policy 未决依赖（仅 flat_crane 例外）。
8. **三个 B 案例是否继续满足完整覆盖？** 是：3/3 仍 B（blocked 0/0、unconstrained 0、violations 0、checksum 一致）。
9. **Shadow Policy Engine 是否具备实现条件？** 是：K5 已给出输入/输出、决策记录字段、规则目录 v1、版本化与安全性质；可在影子侧实现（不代表生产准入/恢复 blocked）。
10. **是否具备生产重构评审条件？** **否**：94,571 政策中 32,006 仍 review/defer、无 admit_candidate；FaceHealth 最终规则、strict-inside/boundary/ambiguous 类型语义、solver completeness/budget、全量正确性证据仍缺；**不批准生产重构**。
