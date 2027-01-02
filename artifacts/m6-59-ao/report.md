# M6-59-AO — Sweep Canonical Vertex Split & Occurrence-to-P Mapping Proof

**最终结论（并存）：**

- `CANONICAL_VERTEX_SPLIT_MECHANISM_EXPLAINED`
- `CANONICAL_IDS_EXECUTION_STABLE_NOT_PROVENANCE_STABLE`
- `ACTUAL_NON_TRANSITIVE_POINTCOMP_TRIPLE_ATTACHMENT_PROVEN`
- `MULTI_P_INCIDENCE_NONEQUIVALENT_CONFIRMED`
- `NO_SURVIVOR_RULE_APPROVED_FAIL_CLOSED`

## AO1 — 11261 / 11503 两个 canonical vertices

- 11261 → finalP **11006**，3 members，全部 left175/right214
- 11503 → finalP **11007**，3 members：1×left175/right214 + 2×left174/right214
- 两 canonical vertices 坐标差：
  - dx = 3.8475263863801956e-8（> eps）
  - dy = -9.618815965950489e-9
  - distance = 3.9659394220991436e-8
  - point_comp(11261,11503) = **-1**
- 二者是不同的 canonical vertices。

## AO2 — Split 因果与 point_comp 矩阵

7 条 raw events 顺序：

| event | source | action | canonical | finalP | point_comp to event0 | point_comp to event3 |
|---:|---|---|---:|---:|---:|---:|
| 0 | 175|214 | new_intersection_vertex | 11261 | 11006 | 0 | -1 |
| 1 | 175|214 | merged_into_existing_vertex | 11261 | 11006 | 0 | -1 |
| 2 | 175|214 | merged_into_existing_vertex | 11261 | 11006 | 0 | -1 |
| 3 | 175|214 | new_intersection_vertex | 11503 | 11007 | 1 | 0 |
| 4 | 174|214 | merged_into_existing_vertex | 11503 | 11007 | 1 | 0 |
| 5 | 174|214 | merged_into_existing_vertex | 11503 | 11007 | 1 | 0 |
| 6 | 214|174 | skip_behind_within_eps | null | null | 1 | 0 |

关键步骤：

1. event0（175/214）创建 11261。
2. event1/2 与 event0 point_comp=0，合并入 11261。
3. event3（同为175/214）与 event0 dx=3.8475e-8 > eps，point_comp=-1 → 新建 11503。
4. event4/5（174/214）与 event3 point_comp=0 → merge 11503；非传递关系为 event2~event4、event4~event3，但 event2≁event3（point_comp=-1）。
5. event6 point_comp=0 但 action skip_behind_within_eps → 不插入。

实际非传递三元组（示例）：**event2 ~ event4**，**event4 ~ event3**，但 **event2 ≁ event3**（point_comp=-1）。AVL 搜索路径将 event4/5 挂到 11503，而不是 11261。

原始坐标到对应精确交点偏移最大值：3.8228439954582766e-8（约 1.24 eps）；split 根因是数值 scatter 跨过 eps x 边界 + point_comp 非传递 + AVL path。

## AO3 — 身份稳定性与拓扑

- 固定生产输入顺序 replay：P/SP/SE 与生产完全一致（deterministic）
- canonical IDs 11261/11503 是 discovery order 分配，**provenance stable / permutation invariant = false**
- P11006 vs P11007 incidence signature：**不相同**
  - P11006 incident lines [174,214]
  - P11007 incident lines [174,214]
- topological equivalence：**未证明**；不能选择单一 survivor。

## AO4 — 映射机制与剩余 gap

- 源事件→canonical→P：
  - 175/214 ×3 → 11261 → P11006
  - 175/214 ×1 → 11503 → P11007
  - 174/214 ×2 → 11503 → P11007
  - 214/174 ×1 → skip_behind_within_eps
- 机制已解释；但 topology equivalence 与 survivor 仍 unresolved，fail-closed。

status：**CANONICAL_VERTEX_SPLIT_MECHANISM_EXPLAINED_TOPOLOGY_UNRESOLVED_FAIL_CLOSED**

## AO5 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AN 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 19/19

**AO 阶段不批准生产接入或生产修复设计。**
