# M6-59-AI — Intersection Event Identity & Multi-Source Provenance Resolution

**最终结论（并存）：**

- `INTERSECTION_COLLISION_MECHANISMS_SEPARATED`
- `SINGLE_LINE_PAIR_EVENTS_IDENTITY_PROVEN`
- `MULTI_LINE_SET_TOKEN_IDENTITY_UNRESOLVED`
- `CLUSTER_MERGE_POLICY_UNRESOLVED`
- `INTERSECTION_EVENT_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED`

## AI1/AI2 — 19 collision token 逐条分类

| 分类 | 数量 |
|---|---:|
| `same_event_duplicate_occurrences_source_pair_proven` | **18** |
| `line_pair_set_identity_insufficient` | **1** |

关键结果：

- 18 个 token 均为 **单一 non-parallel source line pair**；直线上唯一交点由原 L 坐标确定，多个 cluster 是同源事件的重复数值计算（坐标散布超过 eps 导致 production snap cluster 分裂）。
- 唯一 identity 不足 token：**`I:78|76,77`**，左侧 line 78，右侧 lines 76,77；两个 line pair 的精确交点几乎重合（spread=2.02089743199621e-9），但 token 不能证明哪个 line pair/branch 产生各 occurrence。
- 19 个 token 总事件 occurrence：436；涉及唯一 cluster：50；其中 final-P clusters：15，下游 SP segments：49，faces：35。

## AI3 — Token 构造原因

1. **重复数值计算**：18/19 token 对同一 source line pair 在 sweep 中多次计算交点，near-parallel 线导致坐标抖动；当抖动超过 eps，snap cluster 分裂成多个 cluster，但 source event 身份仍唯一。
2. **line set token 折叠**：1/19 token `I:78|76,77` 把多条 right lines 折叠到同一 token；即使两两交点几乎重合，仍无法证明 occurrence 的 line-pair/branch 身份。

multi-source cluster context：multi-token clusters 525（mixed 214，intersection-only multi 22，endpoint-only multi 289，spread>eps 5）。

## AI4 — Canonical event identity 提案（条件性）

- 单 line pair：可为 `IE:<min_line_id>:<max_line_id>` 条件性 event identity，需 non-parallel determinant quality guard；精确交点由原 L 确定性计算。
- **注意**：event identity 只分组 occurrence，**不自动授权** clusters merge 或 survivor selection。
- 多 line set token：requires branch/line-pair qualification；当前 unresolved。
- status：**INTERSECTION_EVENT_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED**。
- proven identity：18；unresolved：1。

## AI5 — Multi-source resolution

- 18 个 same-event collision tokens 的 occurrence identity 可分组，但 cluster 坐标 spread > eps，merge/survivor policy 仍未决。
- 1 个 multi-line-set token 必须保留 ambiguous。
- 525 个 multi-token clusters 与 214 个 mixed clusters 的跨来源 merge proof 仍未建立；survivor priority 仍 unresolved。

## AI6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AH 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 18/18

**AI 阶段不批准生产接入或生产修复设计。**
