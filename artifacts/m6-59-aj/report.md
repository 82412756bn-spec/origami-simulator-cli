# M6-59-AJ — Multi-Source Cluster Identity & Merge Eligibility Proof

**最终结论（并存）：**

- `MULTI_SOURCE_CLUSTER_CLASSIFICATION_COMPLETE`
- `SAME_EVENT_REPEATED_RECORDS_ENDPOINT_ONLY_PROVEN`
- `COINCIDENT_INDEPENDENT_EVENTS_TOPOLOGY_UNPROVEN`
- `MULTI_LINE_AND_NEAR_SPREAD_FAIL_CLOSED`
- `MULTI_SOURCE_MERGE_ELIGIBILITY_PARTIALLY_CLASSIFIED_FAIL_CLOSED`

## AJ1 — 525 multi-token clusters 盘点

- 组成：endpoint-only 289 / intersection-only 22 / mixed 214
- exact point equality（spread ≤1e-12）：492
- non-exact spread：33
- multi-line token clusters：14
- endpoint tokens share one original EV vertex：500
- endpoint original-vertex unresolved：0

## AJ2 — 三类身份分类

| 分类 | 数量 | 含义 |
|---|---:|---|
| `same_event_repeated_records` | 289 | 多个 endpoint token 映射到同一 original EV vertex ID 且坐标精确相等 |
| `multiple_independent_events_coincident` | 196 | 不同 source event identity（不同 original vertex / source line pair）在同一精确几何点重合 |
| `evidence_insufficient_to_distinguish` | 40 | multi-line token、non-exact spread 或 original vertex mapping 未决；无法证明同事件或独立事件 |

组成 × 分类：{"endpoint_only|same_event_repeated_records":289,"mixed|evidence_insufficient_to_distinguish":23,"mixed|multiple_independent_events_coincident":191,"intersection_only|evidence_insufficient_to_distinguish":17,"intersection_only|multiple_independent_events_coincident":5}

## AJ3 — Merge eligibility matrix

| 分类 | merge eligibility | 说明 |
|---|---|---|
| same_event_repeated_records | identity_merge_candidate_proven_downstream_policy_unapproved | 仅 identity 层等价；仍需下游 SP/SE/SF/face/survivor 政策批准 |
| multiple_independent_events_coincident | not_merge_eligible_topology_proof_required | 仅几何重合；拓扑 vertex/incidence/boundary 证明缺失 |
| evidence_insufficient_to_distinguish | fail_closed_not_merge_eligible | multi-line token / non-exact spread / 未决映射，必须 fail-closed |

merge eligibility counts：{"identity_merge_candidate_proven_downstream_policy_unapproved":289,"fail_closed_not_merge_eligible":40,"not_merge_eligible_topology_proof_required":196}

结论：只有 endpoint same-original-vertex 聚类属于 identity-merge candidate；重合的独立事件需要拓扑证明；证据不足 fail-closed。**没有生产 cluster merge 获批。**

## AJ4 — 未闭合项

- multi-line token clusters：14
- non-exact spread clusters：33
- coincident independent event clusters：196
- endpoint original-vertex unresolved：0
- survivor priority 仍未解决：需要稳定 provenance priority + 下游政策批准

status：**MULTI_SOURCE_MERGE_ELIGIBILITY_PARTIALLY_CLASSIFIED_FAIL_CLOSED**

## AJ5 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AI 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 17/17

**AJ 阶段不批准生产接入或生产修复设计。**
