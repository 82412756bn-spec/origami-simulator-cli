# M6-59-BQ — Policy-Neutral Fixture Infrastructure Independence Audit

**最终结论：**

- `FIXTURE_INDEPENDENCE_PARTIAL`
- `RAW_SUPPORT_LINE_AND_FINITE_SEGMENT_REPRODUCIBLE_86_OF_86`
- `EXACT_X_SWEEP_CONTEXT_DEPENDENCY_FOUND`
- `C4_UNDECLARED_AY_DERIVED_INPUT_FOUND`
- `NO_PRODUCTION_FIX_APPROVED`

## BQ0 — 输入完整性

- BP fixture rows：**86/86**
- survivor/z coords、source line ids、source exact x、pair/component 全部存在
- source line ids 全部指向有效 c.L
- 无 winner/correct/approved 字段；winner_candidate=null

## BQ1 — 原始几何独立重算

从原始 production c.L + survivor/z 坐标独立重算：

| 特征 | 原始重算 vs fixture/AY/AZ |
|---|---:|
| support-line BOTH | **86/86 match** |
| finite-segment per-side | **86/86 match** |
| exact intersection from raw L line pair | **0/86 match** |
| exact-x secondary class from raw L pair | **4/86 match** |
| max raw vs source_x distance | **0.000005575515385084204** |

结论：
- support-line 和 finite-segment 特征可以独立从原始 c.L 重算
- `source_exact_x` 与 exact-x secondary 特征来自 sweep support context（当前 V/SU/SA/SD），不是原始 L 直线交点；仅用原始 L 的 line pair 无法独立复现
- 这是 **sweep-support-context dependency**，不是几何 bug 或生产错误

## BQ2 — Fixture Feature Provenance

- support_line_primary：FROZEN_LABEL_BUT_RAW_REPRODUCIBLE
- finite_segment_per_side：FROZEN_LABEL_BUT_RAW_REPRODUCIBLE
- source_exact_x / exact_x_secondary：SWEEP_SUPPORT_CONTEXT_DERIVED_NOT_RAW_L_RECOMPUTABLE
- fixed-path / alt-tree / AS / AU：FROZEN_EXECUTION_EVIDENCE_REFERENCE
- phase/provenance：FROZEN_PROVENANCE_REFERENCE
- boundary/closure：FROZEN_BOUNDARY_REFERENCE

## BQ3 — Adapter Dependency Audit

- C1 constant survivor（observed behavior only，非 oracle）
- C2/C3 constant null（缺 policy 参数）
- C4 **直接读取 AY3 的 `survivor_closer_to_exact_x/z_closer_to_exact_x`**，未使用声明的 fixture raw 字段 → FAILS_STRICT_INDEPENDENCE
- C5 使用 raw survivor/z coords（fixture-equivalent，无 winner label 依赖）
- C6 constant ambiguous
- C7 constant unavailable
- 全部 adapter 无 winner/correct/approved 读取

**hidden input：C4 → AY3 derived flags**；这是 derived-input dependency，不是 winner-label leakage，但违反“只用声明输入”的严格独立性。

## BQ4 — 循环验证边界

通过：
- fixture 无 winner/correct/approved
- winner_candidate=null
- no candidate approved
- topology equivalence not established
- semantic oracle not claimed

未通过/需修复：
- exact_x 层依赖 sweep support context，不可仅从 raw L 独立复现
- C4 读取未声明的 AY 派生字段

因此 BP 现在是 **可复用的 policy-neutral discussion harness**，但还不是完全独立的 oracle 基础设施；不能声称 fixture/adapter 已用独立几何完全重算。

## BQ5 — 修复要求

1. 从 raw sweep context（V/SU/SA/SD）重新计算 exact intersection x，或明确将其标记为 derived input
2. 从该 exact context 独立重算 exact-x distance/class 并对照 AY
3. 重构 C4，只接收声明 fixture fields，或把 AY3 作为显式输入并打 dependency tag
4. 所有 execution/provenance/boundary feature 必须带 source artifact/hash 标签
5. 增加 schema gate：禁止 undeclared input read 和 winner/correct/approved 字段

status：

`FIXTURE_INDEPENDENCE_PARTIAL_RAW_GEOMETRY_REPRODUCIBLE_EXACT_X_DEPENDENCY_AND_C4_DERIVED_INPUT_FOUND_NO_PRODUCTION_FIX_APPROVED`

## BQ6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BP 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 16/16
- BM winner baseline 保留：NO_PROVEN_SEMANTIC_WINNER

**BQ 不批准生产接入或生产修复设计。**
