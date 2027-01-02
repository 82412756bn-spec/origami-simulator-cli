# M6-59-AM — Intersection Occurrence Identity & Production Vertex Mapping Proof

**最终结论（并存）：**

- `INTERSECTION_EVENT_IDENTITY_RETAINED`
- `OCCURRENCE_TO_P_MAPPING_PARTIAL_ONE_TO_MANY`
- `MULTI_P_INCIDENCE_NONEQUIVALENT`
- `SOURCE_LINE_ALIAS_SUBSTITUTION_CONFIRMED`
- `NO_SURVIVOR_RULE_APPROVED`

## AM1 — 18 events / 50 clusters / 405 occurrences

- events：18
- clusters：50
- occurrences：405
- mapped clusters / occurrences：15 / 198
- unmapped clusters / occurrences：35 / 207
- event status：0P **9** / 1P **4** / multi-P **5**

## AM2 — Occurrence → cluster → P 映射

- event identity layer：18 unique source line-pair events
- cluster identity layer：50 snap clusters；同一事件多个 cluster = numerical scatter > eps
- production P layer：15 P vertices；9 events 0 P，4 events 1 P，5 events multiple P
- occurrence → P mapping 是 partial + one-to-many：35/50 clusters 没有 production P identity

## AM3 — Multi-P 拓扑等价

- 5 个 multi-P event
- 所有 pairwise P incidence signatures **不相同**
- topological equivalence status：{"not_equivalent_distinct_incidence_signature":7}
- 结论：同一 source event identity 映射到多个 **非等价 incidence** 的 production vertices；不能合并/选单一代表。

## AM4 — Branch / incidence identity

- source line presence counts：{"both_source_lines_incident":13,"one_source_line_incident_alias_or_substitution":2}
- 全部 mapped P 保持 source pair both lines 的 events：8
- alias/substitution events：I:175|214
  - 其中 `I:175|214` 的 production P incidence 实际含 line 174/214，不含 source line 175 → source token line 到 production incidence 存在 alias/substitution
- 多个 cluster 不是不同 source line-pair branch：token 唯一非平行线对；多 cluster 为数值重复计算 split > eps。

## AM5 — 未闭合项

- 多 P event 无可证明的单一 production P 选择规则
- 9 个事件 0 production P（occurrence 未映射到 P）
- source line alias/substitution 存在（I:175|214: 175 → 174）
- distinct P incidence 拓扑等价未证明
- survivor policy 未批准

status：**INTERSECTION_OCCURRENCE_IDENTITY_RECONSTRUCTED_MAPPING_UNRESOLVED_FAIL_CLOSED**

## AM6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AL 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 17/17

**AM 阶段不批准生产接入或生产修复设计。**
