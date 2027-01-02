# M6-59-BM — Survivor/Z Decision Evidence Sufficiency Audit

**最终结论：**

- `DECISION_EVIDENCE_DESCRIBES_BEHAVIOR_NOT_SEMANTIC_WINNER`
- `NO_EXPLICIT_POLICY_SEMANTICS_FOR_WINNER`
- `BOUNDARY_CORRESPONDENCE_BRANCH_CLOSED_UNDER_V1`
- `NO_PRODUCTION_FIX_APPROVED`

## BM1 — 统一 decision framework

把 AQ–BL 的证据按 9 层统一放入 86 个 production merge decisions：

1. production fixed path behavior
2. counterfactual AVL tree behavior
3. single-decision intervention downstream
4. persistent tree effect
5. support-line geometric conformance
6. finite-segment diagnostic（非 production predicate）
7. creation provenance/identity
8. boundary identity/correspondence
9. policy semantics

**Winner sufficiency rule：** 仅当存在独立 policy/semantic criterion，并且在该规则下证明其中一方正确、同时下游语义一致时，才可宣布 winner。

## BM2/BM3 — 86 决策证据总览

| 维度 | 结果 | 语义判决 |
|---|---|---|
| fixed production path targets survivor | **86/86** | behavioral only，非 semantic winner |
| alternative tree returns z | **86/86** | behavioral only，非 semantic winner |
| support-line conformance | **86/86 BOTH_CONFORMANT** | no winner |
| finite-segment per-side diagnostic | BOTH 53 / SURV_ONLY 11 / Z_ONLY 0 / NEITHER 22 | diagnostic only，非 production predicate |
| AS single-target substitution | **86/86 P/SP/SE unchanged** | no downstream semantic priority |
| AU persistent tree | **11/86 P changed** | counterfactual trajectory only，非 winner |
| creation provenance | distinct ids+creation seq **86/86**；z exact target lines **80**；survivor subset target lines **51**；phase pairs 29/53/4 | descriptive provenance difference，非 winner |
| boundary evidence | available-not-equivalent events **22**；missing P events **64**；full correspondence **0** | closed under V1，non-winner |
| policy semantics | explicit policy **false** | missing |

**winner status：86/86 = `NO_PROVEN_SEMANTIC_WINNER`**

## BM4 — 主线状态整合

- **boundary correspondence branch**：CLOSED_UNDER_RULE_SET_V1（comp1/4 obstructed；comp3/9 evidence insufficient）
- **winner branch**：NO_PROVEN_SEMANTIC_WINNER
- **topology equivalence**：NOT_ESTABLISHED
- **production fix**：NOT_APPROVED

要改变 winner 结论，需要的新证据不是继续堆叠 shared SP/face/cell 统计，而是：

1. 明确的 survivor/z representative policy semantics
2. 绑定原始几何/下游拓扑的独立正确性判据
3. candidate 选择的完整 boundary/topology correspondence 或非等价证书
4. 若改变代表点会影响 downstream，需语义 differential proof

## BM5 — 负向验证

10/10 通过：production path、alt tree、support-line、finite diagnostic、provenance、partial boundary、no policy、distinct identity、AS 无变化、AU P 变化均不得被升级为 semantic winner。

status：

`DECISION_EVIDENCE_DESCRIBES_BEHAVIOR_NOT_SEMANTIC_WINNER_NO_PRODUCTION_FIX_APPROVED`

## BM6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BL 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 16/16

**BM 不批准生产接入或生产修复设计。**
