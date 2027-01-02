# M6-59-P — Policy Specification Closure（只读生产；G/H/I/J/K/L/M/N/O 冻结）

> 性质：规范与证据闭合（不重实现 v2、不改生产、不恢复 blocked、不改状态）；**未改 `src/`、未改 `shadow-policy-engine-v2.js`、未改 G..O 冻结产物、未改变 core_BF/pending/quarantine、未提交生产代码**。
> 运行：`node artifacts/m6-59-p/repro-m6-59p.js`

## P1 — 两个 Precedence Spec Gap 闭合
`p1-precedence-spec.json` · `p1-precedence-evidence-registry.jsonl` · `p1-precedence-counterexamples.jsonl` · `p1-precedence-review.md`
- **P1-A topology pending + FaceHealth invalid**：**unresolved**。实际共现 **0** 条（topology_only 2、facehealth_only 72,783）；语义上 defer 保护拓扑未定、quarantine 保护 FaceHealth，两者可并存，应 primary+secondary status；N1/N2 无显式优先级 → 不批准固定 precedence，禁止静默互转/升级 admit。
- **P1-B independent geometry non-positive + FaceHealth invalid**：**unresolved**。实际共现 **170** 条（independent_geometry_only 2,191）；独立 exact geometry 可支持 reject、FaceHealth invalid 可支持 quarantine，语义冲突且 N2 未定义；需三层分离（几何事实/FaceHealth/政策动作）与 dual-status 政策，不批准固定优先级。
- 两个 gap 均未解决；`stage_conclusion = SPEC_PARTIALLY_CLOSED`；未批准 precedence 变更。

## P2 — Proof / Unresolved Metadata Contract
`p2-metadata-contract.json` · `p2-proof-level-taxonomy.json` · `p2-unresolved-taxonomy.json` · `p2-legacy-canonical-mapping.json` · `p2-metadata-diff-registry.jsonl`（72,533 行） · `p2-metadata-review.md`
- O3 diff 72,533 行逐条分类：`proof_granularity_mismatch` **69,764** + `semantic_content_mismatch` **2,007** + `legacy_compatibility` **762** = 72,533；`unexplained` 0；`unresolved_scope_mismatch` 作为 secondary **70,132**；`missing_evidence_reference` 0。
- 规范：raw 字段完整保留；canonical 字段并列；decision 不被 canonicalization 改写；proof rank `exact > structural > sampling_or_ambiguous > artifact_summary > inconclusive > unknown/missing`，artifact/sampling 不升 exact，`artifact-level-or-exact-label` → `unresolved_granularity`（保留 raw）；unresolved 10 规范标签 + `unmapped:<raw>`；未知/缺证据 fail-closed。
- 不把 policy decision 反向写为 proof；不假设表示差异=语义等价。

## P3 — Canonicalization 只读回放（94,571）
`canonical-metadata-evaluator.js` · `p3-canonical-metadata-replay.json` · `p3-canonical-metadata-registry.jsonl`（94,571 行） · `p3-unmapped-or-ambiguous.jsonl`（2,191 行） · `p3-determinism-tests.json`
- mapping_status：`mapped` **92,380** · `unresolved_or_ambiguous` **2,191**。
- canonical diff：equivalent **20,763** · proof_and_unresolved_diff **70,132** · proof_diff **3,676**。
- canonical proof equal 20,763；canonical unresolved equal 24,439；重复运行 checksum 一致（`d0ca829a…1d9b`）；无法安全映射保留原始值并标 unresolved。

## P4 — 独立决策回归
`p4-decision-regression.json` · `p4-decision-diff.jsonl`（0 行变化） · `p4-rule-reason-regression.json` · `p4-proof-unresolved-regression.json` · `p4-provenance-regression.json` · `p4-policy-change-registry.jsonl`
- **decision_changes 0 / rule_family_changes 0 / reason_changes 0 / provenance_changes 0 / eps_changes 0 / policy_changes 0 / precedence_changes 0**；decisions_unchanged 94,571（O 基线保持）。
- metadata-only：proof canonicalization changes **73,808**、unresolved canonicalization changes **70,132**（不改变决策）。
- P1 unresolved → 未生成/none applied 政策变更（registry 记录 P1-A/P1-B no_change_unresolved）。

## P5 — 对抗与性质测试
`p5-adversarial-test-catalog.json` · `p5-adversarial-test-results.json`（**18/18**） · `p5-property-test-results.json`（**8/8**）
- 覆盖 P1 双条件、FaceHealth/geometry 组合、派生/shared/causal unknown、exact 删除、provenance 删除、unresolved 增加、proof 降级、字段顺序、legacy+canonical 标签、unknown 标签、不完整映射、重复根因、eps 缺失/变化。
- 性质：canonicalization 不改 decision、不制造 exact、不提升 rank、unknown 不自动 resolved、重复根因不重复计数、字段顺序无关、未批准 precedence 不静默固化、重复确定性。

## P6 — 基线与冻结审计
`p6-invariant-tests.json`（**14/14**） · `p6-baseline-diff.json` · `acceptance-gates.json`（**7/7 pass**）
- core_BF **132,437** / pending **72** / quarantine **68,908**；G/H/I/J/K/L/M/N/O 文件 hash 全部未变；`shadow-policy-engine-v2.js` hash 未变；O3 原始差异文件未覆盖；`git status -- src` clean；无生产变更/无 blocked 恢复/无状态晋升。

## 最终阶段决策
**`SPEC_PARTIALLY_CLOSED`**（部分闭合）：
- 已闭合：元数据 canonical contract（P2）、94,571 条 canonical 回放（P3）、决策回归零变化（P4）、对抗/性质测试与基线不变量（P5/P6）。
- **未闭合**：两个 precedence spec gap（P1-A topology+FaceHealth 0 实际样本；P1-B independent geometry+FaceHealth 170 实际样本）仍为 `unresolved`，未以实现现状反推规范，O 基线决策保持不变。
- 不自动批准生产接入；未决项继续隔离，后续需独立 policy/topology/Oracle 审议；生产接入另立阶段评审。

⟦ M6-59-P 完成｜规范闭合：P1 两个 precedence gap 均 unresolved（topology+health 实际0；indep geo+health 170；未批准优先级）；P2 diff 72,533=proof_granularity 69,764+semantic 2,007+legacy 762，secondary unresolved_scope 70,132，unexplained 0；P3 canonical 94,571 mapped 92,380/unresolved_or_ambiguous 2,191，equivalent 20,763/proof+unres 70,132/proof 3,676，checksum 一致；P4 decision/rule/reason/provenance/eps changes 0，decisions_unchanged 94,571；P5 18/18+8/8；P6 14/14、gates7/7、core132437/pending72/quarantine68908、G..O 与 v2 hash 未变、src clean；未改生产；阶段结论 SPEC_PARTIALLY_CLOSED，不批准生产接入｜锚点：p1-precedence-spec.json / p2-metadata-contract.json / p3-canonical-metadata-replay.json / p4-decision-regression.json / p6-invariant-tests.json / SPEC_PARTIALLY_CLOSED ⟧
