# M6-59-AH — Canonical Point Identity & Provenance Contract

**最终结论（并存）：**

- `ENDPOINT_PROVENANCE_IDENTITY_CONDITIONALLY_STABLE`
- `INTERSECTION_PROVENANCE_IDENTITY_UNRESOLVED`
- `MULTI_SOURCE_CLUSTER_MERGE_IDENTITY_UNRESOLVED`
- `SURVIVOR_PRIORITY_REQUIRES_IDENTITY_PROOF`
- `CANONICAL_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED`

## AH1 — Canonical identity 候选

| 候选 | 状态 | 依据 |
|---|---|---|
| I1 production vertex id | not_stable | 由 discovery/insertion order 分配；AF 顺序敏感 |
| I2 snap cluster canonical id | not_stable | 派生自生产 Q/AVL merge path |
| I3 raw exact coordinate | insufficient | 仅坐标相等；不编码拓扑身份 |
| I4 endpoint token `E:line:side` | conditionally stable | cross-cluster collisions **0**；需冻结 endpoint side 规则 |
| I5 intersection token `I:left|right` | unresolved | cross-cluster collisions **19**，最大跨 cluster 距离 1.6936e-6 > eps；重复成员 token **2247** |
| I6 cluster token-set identity | unresolved | multi-token 525、mixed 214、spread>eps 14、token-set collisions 19 |

## AH2 — Provenance completeness

- 11,906 clusters / 18,690 members
- endpoint members 1,630 / intersection members 17,060
- single-token clusters 11,381 / multi-token 525
- endpoint-only 289 / intersection-only 11,403 / mixed 214
- spread > eps：14 clusters
- endpoint token cross-cluster collisions：**0**
- intersection token cross-cluster collisions：**19**
- 含 collision token 的 clusters：**50**
- 含有重复 token member 的 clusters：**2187**

结论：endpoint provenance 足以构成条件性 identity；intersection provenance 缺少 branch/occurrence 唯一身份，不能单独作为 canonical identity。

## AH3 — Merge safe evidence matrix

| 证据 | 足以证明 identity | 足以证明 merge | 问题 |
|---|---|---|---|
| E1 相同 endpoint token | 条件性 yes | 条件性 same endpoint | endpoint side 规则待冻结 |
| E2 相同 intersection token | 否 | 否 | 19 cross-cluster collisions >eps |
| E3 相同 exact raw coord | 否 | 否 | 不同 token 可同坐标 |
| E4 distinct tokens within eps | 否 | 否 | 非传递；AF 86 / raw 75,193 triples |
| E5 cluster diameter > eps | 否 | 否 | 14 clusters 链式 spread |
| E6 mixed endpoint/intersection | partial | 否 | 214 mixed clusters |
| E7 missing token | 否 | 否 | fail-closed；当前 0 |

## AH4 — Survivor priority

- production survivor（final-P clusters）：
  - endpoint member：**483**
  - intersection member：**10,850**
  - unmatched：0
- 候选规则（final-P clusters 中改变 production survivor 的数量）：
  - endpoint_first_token：900
  - min_token：900
  - min_coordinate：1043
- 下游影响（min_coordinate）：改变 final-P clusters 1043，影响唯一 SP segments 3935、唯一 faces 308

结论：代表点规则会改变真实下游坐标来源；在 intersection identity 未解决前，不能批准任何稳定 survivor 规则。

## AH5 — Contract proposal（未批准）

状态：**CANONICAL_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED**

- 已建立部分：endpoint identity `E:line:side` 可作为条件性稳定 token；缺失/歧义 provenance 必须 fail-closed
- 未解决部分：
  - intersection identity 缺少 branch/occurrence id
  - multi-token cluster 缺少 merge proof
  - survivor priority 缺少已证明 identity 基础
  - production vertex/canonical id 不能作为稳定 identity
- 禁止：用 production vertex canonical id 作为 stable identity；用 insertion order/AVL path 作为 survivor priority；用 epsilon equality 作为 identity；合并 unresolved intersection identity token。

## AH6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AG 冻结未变；v2 未变；src clean
- unit 23/23；property 20/20；gates 10/10；invariants 20/20

**AH 阶段不批准生产接入或生产修复设计。**
