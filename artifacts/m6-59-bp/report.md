# M6-59-BP — Policy-Neutral Verification Infrastructure

**最终结论：**

- `POLICY_NEUTRAL_FIXTURE_INFRASTRUCTURE_BUILT_86_EVENTS`
- `CANDIDATE_ADAPTERS_HYPOTHETICAL_NO_WINNER`
- `SEMANTIC_ORACLE_NOT_READY_WITHOUT_POLICY`
- `NO_PRODUCTION_FIX_APPROVED`

## BP1/BP2 — Fixture infrastructure

建立 86-event fixture registry（`bp2-event-fixture-registry.jsonl`），每个事件包含：

- survivor/z id、坐标、source line ids、source exact x
- fixed-path behavior / alt-tree behavior / AS single-target downstream
- persistent-tree P equality
- support-line primary conformance
- exact-x secondary class
- finite-segment per-side diagnostic
- creation phase pair、z-target-line provenance
- boundary status、closure status

关键 fixture 覆盖：

- fixed path avoids z：**86/86**
- alt tree returns z：**86/86**
- support-line BOTH_CONFORMANT：**86/86**
- finite per-side：BOTH 53 / SURV_ONLY 11 / NEITHER 22
- exact-x secondary：BOTH 65 / SURV_ONLY 11 / Z_ONLY 10
- persistent P changed：11
- boundary correspondence available：22 events；missing P：64 events

## BP3 — Boundary fixtures

记录全部边界/诊断类，不附 winner 标签：

- SF duplicate records 12 / unique SP-face 6 / CP wedges 29 / edge refs 58 / adjacency 29 conserved
- cell geometry fixture：3 cells、cellPoly 3/run、cellArea total20、convex flips [2746,4334]
- winner baseline：NO_PROVEN_SEMANTIC_WINNER 86

## BP4/BP5 — Candidate adapter harness

7 个候选 adapter，全部 policy-neutral，不接受/不输出 winner/correct/approved：

| Candidate | 状态 | 输出计数 |
|---|---|---|
| C1 fixed path survivor | OBSERVED_BEHAVIOR_ONLY | SURVIVOR 86 |
| C2 transitive cluster canonical | NOT_EVALUABLE_REQUIRES_POLICY_PARAMETER | null 86 |
| C3 provenance priority | NOT_EVALUABLE_REQUIRES_POLICY_PARAMETER | null 86 |
| C4 nearest exact intersection | HYPOTHETICAL_CANDIDATE_OUTPUT | SURVIVOR 47 / Z 39 |
| C5 canonical coordinate key | HYPOTHETICAL_CANDIDATE_OUTPUT | computed 86（非批准） |
| C6 fail-closed ambiguous | AMBIGUOUS_RETAIN_BOTH | AMBIGUOUS 86 |
| C7 topology boundary preserving | UNAVAILABLE | null 86 |

`winner_candidate = null`，无 correctness oracle 结论。

## BP6 — Infrastructure readiness

- neutral fixture verification：**ready**
- semantic correctness oracle：**not ready**
- 阻塞项：policy owner 定义 equivalence/grouping/representative/tie-break 语义；独立 oracle spec；C2/C3 policy 参数与 C4/C5/C6/C7 approval

基础设施现在可以做：

- 跑 86 event fixtures 和 boundary classes
- 对比候选假设输出/differentials
- 强制 policy-neutral schema（禁止 winner/correct/approved 字段）
- 一旦 adapter 规范定义，测试 permutation/tree invariance
- 验证 downstream observation coverage 与 fixture 可复现

但不能：

- 宣布 survivor/z 语义正确
- 批准任何候选
- 替代 policy owner 决策
- 用 fixture alignment 声称 topology equivalence

## BP7 — 验证

validation **14/14**，包括：
- 86 fixtures 与边界计数
- candidate output 无 winner/correct/approved
- C1/C4/C6/C2/C3 状态检查
- negative fixtures：遗漏 output 必须失败、C4 nearest 不能当 correctness oracle、boundary alignment 不能 claim topology equivalence

status：

`POLICY_NEUTRAL_VERIFICATION_INFRASTRUCTURE_BUILT_86_FIXTURES_NO_WINNER_NO_PRODUCTION_FIX_APPROVED`

## BP8 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BO 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 16/16

**BP 不批准生产接入或生产修复设计。**
