# M6-59-BE — Boundary Signature & Role-Transition Audit

**最终结论（并存）：**

- `BOUNDARY_SIGNATURES_8_IDENTITIES_ROLE_TRANSITIONS_5_PAIR_DIRECTIONS_2_MIXED_UNRESOLVED_4_REMAIN`
- `P_SIGNATURE_COMPARISONS_DISTINCT_COMP1_COMP4`
- `COHERENT_CONTROLS_SOURCE_ONLY_NOT_TOPOLOGY`
- `NO_PRODUCTION_FIX_APPROVED`

## BE1 — 方法

- 对 22 identities 中映射到 final P 的 8 个 identity 计算完整 boundary signature：
  - incident SP indices
  - incident SE line IDs
  - incident SF (SP:face) pairs
  - incident faces
  - cells via FC
- 对每个 identity 统计 role sequence、S/Z 次数、role switches
- 对 13 个 unordered identity pairs 统计方向：a_survivor_b_z / b_survivor_a_z
- 仅比较，不合并任何 identity

## BE2 — 角色转换与 pair 方向

### 5 个 both-role identities

| id | comp | events | S | Z | switches | first→last |
|---|---:|---:|---:|---:|---:|---|
| 50 | 4 | 7 | 3 | 4 | 1 | S→Z |
| 682 | 4 | 7 | 4 | 3 | 1 | Z→S |
| 2272 | 1 | 17 | 7 | 10 | 1 | Z→S |
| 3034 | 2 | 19 | 10 | 9 | 6 | Z→Z |
| 3775 | 2 | 14 | 4 | 10 | 4 | Z→Z |

### Pair direction

- 13 unordered pairs
- **2 mixed direction pairs**：
  - `50|682`：50 survivor /682 z = **3**；682 survivor /50 z = **4**
  - `3034|3775`：3034 survivor /3775 z = **10**；3775 survivor /3034 z = **4**
- 11 个 fixed direction pairs

## BE3 — Boundary signatures

- 22 identities 中 **8** 个有 boundary signature（对应 final P）
- **14** 个 identities 没有 final P boundary signature
- 8 identities：50, 62, 97, 427, 602, 682, 3836, 7628
- 每个 P signature 包含完整 SP/SE/SF/face/cell-via-FC 字段，记录于 `be3-boundary-signature-registry.jsonl`

## BE4 — Component boundary comparison

### comp1（mixed, unresolved）— 2 P signatures

- 62→P11182 vs 7628→P11181
- signature **distinct**
- shared：SP **1** / SE **3** / SF **4** / faces **4** / cells **3180**
- 2272/3456 没有 final P boundary signature
- 结论：仅通过 graph 与 partial provenance 连接；boundary signature 不等价，仍有 2 个 identity 无 P signature

### comp4（partial, unresolved）— 2 P signatures

- 50→P8712 vs 682→P8711
- signature **distinct**
- shared：SP **1** / SE **6** / faces **8** / cells **1228**
- 结论：共享 faces/cells 集合，但 SP/SE/SF incidence 结构不同；不能证明拓扑等价

### comp3、comp9（graph-only, unresolved）

- 各有 1 个 P identity（427→6372；97→11165）
- 另一个 identity（6011；11764）**无 final P boundary signature**
- boundary comparison 为 `INCOMPLETE_LESS_THAN_TWO_P_SIGNATURES`

### coherent controls

- comp2 / 7 / 8：0 个 P signature
- comp5 / 6：各 1 个 P signature
- 5 个 coherent controls 均无完整双 P signature 对照；shared source-line coherence ≠ boundary/topology equivalence

## BE5 — 未决与边界

- 4 个 unresolved components（1,3,4,9）保持 unresolved
- comp1/comp4 边界 signature 明确不同；comp3/9 缺失一侧 boundary signature
- coherent controls 也只提供 source-line coherence，不提供完整拓扑对应
- 不进行 canonical 合并，不选择 survivor/z winner，不批准生产修复

status：

`BOUNDARY_SIGNATURES_8_IDENTITIES_ROLE_TRANSITIONS_5_PAIR_DIRECTIONS_2_MIXED_UNRESOLVED_4_REMAIN_NO_PRODUCTION_FIX_APPROVED`

## BE6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BD 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 16/16

**BE 不批准生产接入或生产修复设计。**
