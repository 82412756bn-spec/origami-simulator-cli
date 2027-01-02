# M6-59-AL — Provenance-Based Survivor Selection & Representative Stability Proof

**最终结论（并存）：**

- `ENDPOINT_SURVIVOR_IDENTITY_STABLE`
- `INTERSECTION_MULTI_CLUSTER_SURVIVOR_UNRESOLVED`
- `MIN_DISTANCE_SELECTION_CHANGES_PRODUCTION_REPRESENTATION`
- `COINCIDENT_AND_UNRESOLVED_DOMAINS_EXCLUDED_FAIL_CLOSED`
- `NO_PRODUCTION_SURVIVOR_RULE_APPROVED`

## AL1 — Survivor domains

- Endpoint identity candidates：289（finalP 269）
- Same-event multi-cluster intersection events：18（50 clusters，15 production P vertices）
- Coincident independent events excluded：196
- Unresolved events excluded：40

## AL2 — 289 endpoint identity survivor

- exact coord spread 0：289/289
- snapped coord == raw endpoint coord：289/289
- unique original EV vertices：289
- finalP candidates：269
- survivor rule：original EV vertex identity + exact raw endpoint coordinate；permutation invariant；下游无需修改

结论：**endpoint survivor identity/coordinate stable**，仅适用于 endpoint identity domain。

## AL3 — 18 same-event multi-cluster events

- total clusters：50
- production finalP vertices：15
- events with 0 / 1 / >1 production P：9 / 4 / 5
- min-distance-to-exact cluster 不在 production P：**10/18**
- min-distance-to-exact 改变 production representation：**10/18**
- min-distance tie ambiguous：0

多 P 事件涉及的 downstream SP/faces：36 SP / 27 faces。

结论：intersection multi-cluster survivor rule 未解决；exact intersection 坐标确定性但不一定是 production P vertex；选择 min-distance cluster 会改变 production representation。

## AL4 — Survivor rule stability matrix

| 规则 | 状态 |
|---|---|
| S1 current production path survivor | rejected：insertion/tree dependent |
| S2 endpoint original EV vertex identity | proven for endpoint identity domain only |
| S3 exact source line intersection coordinate | deterministic but not production approved |
| S4 min distance to exact existing cluster | not approved：changes downstream（10/18） |
| S5 preserve all production occurrences fail-closed | safe fail-closed reference, not a fix |
| S6 provenance priority rule | unresolved：missing branch/identity/policy |

## AL5 — Exclusions & gaps

- 196 coincident independent events：禁止 cross-event survivor competition
- 40 unresolved：retain original fail-closed
- multi-line token identity / intersection survivor / topology incidence proof：unresolved

status：**SURVIVOR_SELECTION_PARTIALLY_PROVEN_FAIL_CLOSED**

## AL6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AK 冻结未变；v2 未变；src clean
- unit 25/25；property 21/21；gates 10/10；invariants 17/17

**AL 阶段不批准生产接入或生产修复设计。**
