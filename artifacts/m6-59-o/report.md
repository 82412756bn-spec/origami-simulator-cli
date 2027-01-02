# M6-59-O — Independent Correctness Validation（只读生产；G/H/I/J/K/L/M/N 冻结）

> 性质：对 M6-59-N 冻结 Shadow Policy Engine v2 进行独立正确性验证；**未改 `src/`、未改生产 BF/BI/CF/FC/EF/ExF/ExE/BT/transitivity/solver、未改 G/H/I/J/K/L/M/N 冻结产物、未改 shadow-policy-engine-v2.js、未改变 core_BF/pending/quarantine、未自动恢复 blocked、未把 admit_candidate 转生产 admit、未提交生产代码**。
> 运行：`node artifacts/m6-59-o/repro-m6-59o.js`

## O1 — 独立 Reference Evaluator
`reference-policy-evaluator.js`（+ 同内容 alias `o1-reference-evaluator.js`） · `o1-reference-contract.json` · `o1-reference-unit-tests.json`
- 独立实现：不 import/require `shadow-policy-engine-v2`，不使用 v2 规则函数/内部 helper；输入为原始 labels/primary/structured evidence/provenance；输出 constraint_id/reference_decision/reference_reason/evidence_class/premise_evidence/facehealth_evidence/geometry_evidence/causal_relation/topology_state/eps_context/proof_level/required_evidence_missing/unresolved_semantics/reference_rule_id/reference_trace/provenance。
- 单测 **15/15 pass**（含独立性静态检查 + N2 A-F/拓扑/ambiguous/strict/eps/admit/fail-closed 场景）。

## O2 — N2 Precedence 独立验证
`o2-precedence-test-matrix.json` · `o2-precedence-counterexamples.jsonl` · `o2-precedence-audit.md`
- 14/14 测试矩阵 pass（reference 与 v2 独立计算均匹配预期）；precedence 顺序：independent premise reject > topology defer > FaceHealth quarantine > independent geometry reject > ambiguous/eps review > strict-inside review > admit_candidate。
- **2 个 spec gap counterexample**：#4 topology pending+FaceHealth 与 #5 independent geometry+FaceHealth 的优先关系在 N2 中无显式规范依据（仅实现约定）；已标记 policy_spec_gap，不宣称 N2 已批准。

## O3 — 94,571 全量独立差分
`o3-independent-reference-replay.json` · `o3-v2-reference-diff.jsonl` · `o3-decision-confusion-matrix.json` · `o3-reason-proof-diff.json` · `o3-provenance-diff.json` · `o3-diff-root-cause-summary.json`
- 独立 reference 与 v2 决策：**exact_decision_match 94,571 / 94,571（0 mismatch）**；reference 决策分布 = v2 = reject 12,534 / quarantine 72,837 / review_required 9,198 / defer 2 / admit_candidate 0。
- 规则族匹配 94,571/94,571；reason 一致性 94,571/94,571；provenance 匹配 94,571/94,571；eps_context 匹配 94,571/94,571。
- **非决策类表示差异（如实保留）**：unresolved_semantics 字符串一致 24,439 / 不一致 70,132（reference 额外输出 `ambiguous_geometry_preserved` 等标签）；proof_level 字符串一致 22,192 / 不一致 72,379（reference `sampling-or-ambiguous` / `artifact-level-or-exact-label` vs v2 `artifact-level`）。差异经 root-cause 分类为 `unresolved_tag_representation_difference 70,132`、`proof_level_representation_difference 2,401`（diff_rows 72,533），**不是 decision mismatch，未自动修补 v2**；已逐条写入 `o3-v2-reference-diff.jsonl`。
- reference_unable_to_decide 0；missing evidence 0。

## O4 — 72,837 Quarantine 全量安全审计
`o4-quarantine-full-audit.json` · `o4-quarantine-evidence-registry.jsonl`（72,837 行） · `o4-quarantine-root-cause-summary.json` · `o4-quarantine-unexplained.jsonl`
- 全量（非抽样）逐条：`quarantine_supported_with_unresolved_geometry` **67,486** · `quarantine_supported` **5,351**；unexplained / provenance incomplete / rule mismatch = **0**。
- root cause tag（可重叠）：self_intersect 67,156、zero_area 3,689、sliver 2,841；multiple root cause tags 849；label template 48 种（top: premise_invalid+self-intersect 44,784；self-intersect 14,330 等）。
- 所有 quarantine 均保留原始 labels、geometry relation/ambiguous 证据、provenance 与 primary；quarantine 计数是政策隔离结果而非几何错误数。

## O5 — 12,534 Reject 全量独立证据审计
`o5-reject-full-audit.json` · `o5-reject-evidence-registry.jsonl` · `o5-unsupported-rejects.jsonl`
- basis：独立 premise（无 health）10,729 · independent structural premise 377 · independent geometry non-positive 1,428；unsupported **0**；rule_match 12,534 / rule_mismatch 0；proof_match 12,534 / proof_mismatch 0（artifact-level 11,106 / exact 1,428）。
- generic_label_only_reject **0**；derived/shared geometry reject **0**；causal_unknown reject **0**。

## O6 — 对抗性与性质测试
`o6-adversarial-test-catalog.json` · `o6-adversarial-test-results.json`（**19/19**） · `o6-property-test-results.json`（**10/10**）
- label/evidence conflict 7 类、geometry relation 11 类（proper/strict/boundary/endpoint/collinear/zero-area/degenerate/disjoint/ambiguous/sampling/unknown）、flat_crane eps 四档全部按证据分类通过；reference 与 v2 均一致。
- 性质：重复确定性、字段/标签顺序不变、rule version 改 fingerprint、删 provenance 不增权限、删 exact proof 不升级、加 ambiguous 不增准入、加 FaceHealth invalid 不把 geometry false 当已证明、重复 root cause 不增独立反证、未知输入不默认 admit、eps_context 不丢失。

## O7 — K1/K3/K4 与 A/B 回归
`o7-k1-regression.json` · `o7-k3-regression.json` · `o7-b-complete-coverage-regression.json` · `o7-a-partial-solved-regression.json`
- K1：1,082 provably_irrelevant / 15,226 semantics_unresolved 证据保留；triple 结论不混 constraint 级。
- K3：6 例 = 3 verified_under_admitted + 2 verified_semantics_valid + 1 flat_crane review_required；tuple 22/11 vs valid ["12","21"] 保留；flat_crane 四档 eps 保留。
- K4：3 B 案例保持 B（blocked 0/0、unconstrained 0、violations 0）；两 A 案例 Popup_castlePopup/popupSimple 仍 A，未升级 B。

## O8 — 基线与最终验收
`o8-invariant-tests.json`（**15/15**） · `o8-baseline-diff.json` · `acceptance-gates.json`（**9/9 pass**）
- core_BF **132,437** / pending **72** / quarantine **68,908**；G/H/I/J/K/L/M/N 目录 hash 全部未变；`shadow-policy-engine-v2.js` hash `79481556…2fca` 未变；`git status -- src` clean。
- 无自动恢复 blocked；无 pending/quarantine 晋升；所有 quarantine/reject 记录有 provenance 与规则 trace。

## 分项验收报告（不合并总体通过率）
1. Reference Evaluator 独立性：通过（无 v2 import/require；15/15 单测）。
2. N2 precedence 语义覆盖：14/14 测试通过；2 个组合（topology+health、independent geometry+health）缺少 N2 显式规范依据，标 spec gap。
3. 94,571 exact decision match：**94,571 / 94,571（0 mismatch）**。
4. reason/proof/provenance 一致性：rule/reason family 100%、provenance 100%、eps 100%；proof/unresolved 元数据表示差异 72,379 / 70,132 条（分类为 representation difference，已逐条登记，未改 v2）。
5. quarantine 全量证据覆盖：72,837/72,837，unexplained 0；supported 5,351 + supported-with-unresolved-geometry 67,486。
6. reject 全量独立证据覆盖：12,534/12,534，unsupported 0；generic-label-only 0，derived/shared 0，causal unknown 0。
7. unresolved 状态保留：K1 15,226、quarantine unresolved geometry 67,486、O3 unresolved tags 70,132 差异均保留。
8. 对抗性与性质测试：19/19 + 10/10。
9. K1/K3/K4 回归：全部保持。
10. 生产基线不变量：15/15。

## 阶段决策边界
- O 的验证证明：v2 决策与独立 reference 在 94,571 条上完全一致，72,837 quarantine 与 12,534 reject 均有可追溯证据依据，未发现 policy_unsupported_reject / quarantine_unexplained / 决策不一致。
- 仍存在未决/待修：2 个 precedence spec gap、O3 的 proof/unresolved 元数据表示差异、N3 未决语义类（self-intersect exact、eps、strict-inside、folded-area 等）。
- **不直接批准生产接入**；即使 O 通过也只可申请独立生产接入评审。不修改生产逻辑、不恢复 blocked、不改变 core_BF/pending/quarantine。

⟦ M6-59-O 完成｜独立验证：O1 reference 独立 15/15；O2 14/14（2 spec-gap precedence）；O3 94,571 决策 100% match（reject12534/quarantine72837/review9198/defer2/admit0），rule/provenance/eps 100%，proof/unresolved 表示差异 72,379/70,132 已登记；O4 quarantine 72,837 全审计 supported 5351+unresolved 67486，unexplained 0；O5 reject 12,534 全审计 basis 10729/377/1428，unsupported 0；O6 19/19+10/10；O7 K1/K3/K4/A/B 保持；O8 15/15 invariants、gates9/9、core132437/pending72/quarantine68908、G..N hash 与 v2 hash 未变、src clean；未改生产；不直接批准生产接入｜锚点：reference-policy-evaluator.js / o3-independent-reference-replay.json / o4-quarantine-full-audit.json / o5-reject-full-audit.json / o8-invariant-tests.json / 94571 match 0 mismatch ⟧
