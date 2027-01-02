# M6-59-BC — Cross-Event Identity Graph & P Mapping Audit

**最终结论（并存）：**

- `IDENTITY_GRAPH_22_IDENTITIES_9_COMPONENTS_13_PAIRS`
- `EVENT_IDENTITY_REUSE_17_OF_22_MULTI_EVENT`
- `FINAL_P_MAPPING_ONE_TO_ONE_8_IDENTITIES_8_P`
- `CROSS_ROLE_P_OVERLAP_SAME_ID_50_682`
- `NO_PRODUCTION_FIX_APPROVED`

## BC1 — 图模型

- identity nodes：86 个事件中的 unique creation node IDs（22）
- event edges：每个事件连接 survivor identity 与 z identity（unordered pair）
- final P link：identity → final P index（精确坐标映射）
- components：identity graph 连通分量

## BC2 — Identity 复用与图结构

| 指标 | 结果 |
|---|---:|
| events | 86 |
| unique identities | **22** |
| survivor role IDs | 14 |
| z role IDs | 13 |
| both-role IDs | **5**（50, 682, 3034, 3775, 2272） |
| identities 被多事件复用 | **17/22** |
| single-event identities | 5 |
| 最大 reuse | **id 7628：22 events（全为 z）** |
| distinct unordered pairs | **13** |
| repeated pairs | **10**（3 singleton） |
| connected components | **9** |
| 最大 component | **32/86 events**（nodes 62, 2272, 3456, 7628） |
| 前两 component 覆盖 | **51/86 events** |

Component 事件分布：

`[32, 19, 10, 7, 7, 7, 2, 1, 1]`（合计 86）

主要重复 pair：

- 62|7628：15 events
- 3034|3775：14
- 2272|3456：10
- 427|6011：10
- 2272|7628：7
- 50|682：7
- 602|1789：6
- 2599|3034：5
- 2742|3836：7
- 2627|5097：2

## BC5 — Final P 映射

- 22 identities 中有 **8** 个映射到 final P
- 8 个 identity 对应 **8 个不同 final P**：`1959,6372,8711,8712,11165,11181,11182,11308`
- **每个 P 只有 1 个 identity** → identity→P 为 **one-to-one**
- **多个不同 identity 映射到同一 P 的组数 = 0**
- 跨 survivor/z 角色出现的 P 重叠（8711,8712）来自**同一个 identity ID** 分别在不同事件充当 survivor/z：
  - id **50** → P8712
  - id **682** → P8711
- 22 个 identity 的 creation coord 全部不同（duplicate coord 0）
- 3 个 both-role IDs（2272,3034,3775）没有 final P；2 个 both-role IDs（50,682）有 final P
- P 关联 incidence 已记录于 `bc5-p-mapping-and-boundary.json`

## BC5/Boundary

已证明：
- 86 事件不是 86 个独立二选一问题，而是 **22 identities / 13 pairs / 9 components** 的复用图
- 17/22 identity 多事件复用；top2 component 覆盖 51/86 events
- identity→final P one-to-one；无 multi-identity→same-P 汇聚
- 跨角色 P 重叠由同一 identity 50/682 引起，不是不同 identity 共享 P
- creation coord 无重复

未证明：
- survivor/z 哪个语义正确
- component-level survivor policy
- canonical/topological identity policy
- 生产输出损坏或生产修复

status：

`IDENTITY_GRAPH_22_IDENTITIES_9_COMPONENTS_13_PAIRS_P_MAPPING_ONE_TO_ONE_NO_PRODUCTION_FIX_APPROVED`

## BC6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BB 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15

**BC 不批准生产接入或生产修复设计。**
