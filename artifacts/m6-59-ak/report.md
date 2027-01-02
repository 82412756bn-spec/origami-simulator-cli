# M6-59-AK — Topological Vertex Identity & Incidence Preservation Proof

**最终结论（并存）：**

- `IDENTITY_CANDIDATE_INCIDENCE_PRESERVATION_VERIFIED`
- `COINCIDENT_INDEPENDENT_EVENTS_NOT_MERGE_ELIGIBLE`
- `UNRESOLVED_MULTI_TOKEN_CLUSTERS_ISOLATED_FAIL_CLOSED`
- `TOPOLOGICAL_VERTEX_IDENTITY_PROOF_PARTIAL`
- `SURVIVOR_PRIORITY_UNRESOLVED_FAIL_CLOSED`

## AK1 — 289 identity-layer candidates

- candidates：**289**
- candidate unique original EV vertices：**289**
- bad EV mapping：**0**
- candidates used in final P：**269**
- EV vertices mapped to multiple snap clusters：**0**（全局）
- candidate EV vertices mapped to multiple snap clusters：**0**
- 下游 incidence：
  - final-P vertices：269
  - unique SP segments：752
  - unique SE lines：631
  - unique faces：299
  - unique cells：680

结论：289 个 endpoint-only cluster 的 endpoint tokens 映射到同一 original EV vertex，且该 EV vertex 不跨多个 snap cluster，生产 P/SP/SE/SF/cell incidence 已由单一 P vertex 表示；**identity-layer canonicalization 不需要改变现有生产 incidence**。但仍不是生产 merge/survivor 批准。

## AK2 — 196 coincident independent events

- counterexample status counts：{"shared_original_line_or_vertex_incidence_requires_topology_proof":191,"multiple_distinct_intersection_events_coincident_unproven":5}
- 原始 incidence 不相交、合并会新增 incidence 的 counterexamples：0
- 共享 original line/vertex incidence 仍需拓扑证明：191
- 代表 counterexample 20 条写入 ak2 JSON/JSONL

结论：196 个 cluster 虽然精确几何重合，但 source EV vertex/line-pair event identity 不同；191 个共享 line/vertex incidence 但缺少 vertex incidence 证明，5 个为多个 distinct intersection events，未发现 disjoint incidence 反例（不宣称会新增 incidence）。**not merge-eligible**。

## AK3 — 40 unresolved clusters 隔离

- unresolved：**40**
- multi-line token：14
- non-exact spread：33
- both：7
- neither：0
- 说明：14 与 33 是问题维度，重叠 7，不是 14+33=47 的总量。
- merge eligibility：**fail_closed_not_merge_eligible**

## AK4 — 拓扑证明矩阵

- same original EV vertex endpoint tokens：topological identity proven；incidence preservation confirmed（identity-layer candidate，非生产 merge 批准）
- coincident independent events：topological identity NOT proven；not merge-eligible
- evidence insufficient：NOT proven；fail-closed
- survivor priority：**unresolved**；identity-layer candidates 不足以解决 intersection/multi-source survivor policy

## AK5 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AJ 冻结未变；v2 未变；src clean
- unit 23/23；property 20/20；gates 10/10；invariants 17/17

**AK 阶段不批准生产接入或生产修复设计。**
