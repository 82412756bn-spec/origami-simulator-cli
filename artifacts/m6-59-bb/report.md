# M6-59-BB — Survivor/Z Provenance & Geometric Identity Audit

**最终结论（并存）：**

- `SURVIVOR_Z_INDEPENDENT_TRACEABLE_PROVENANCE_86_OF_86`
- `PHASE_PAIRS_29_ENDPOINT_INTERSECTION_53_INTERSECTION_INTERSECTION_4_INTERSECTION_ENDPOINT`
- `SURVIVOR_ENDPOINT_NON_TARGET_LINE_26_OF_29`
- `DISTINCT_CREATION_IDENTITIES_86_OF_86_NO_SEMANTIC_WINNER_NO_PRODUCTION_FIX_APPROVED`

## BB1 — 方法

对 production-equivalent sweep replay 增加 retained vertex provenance：

- 每个 retained vertex 的 creation seq
- phase：`line_endpoint` 或 `intersection`
- line_endpoint：line_id + endpoint_index
- intersection：left/right source line ids、exact_x、current_vertex
- creation coord
- final P mapping（精确坐标）

86 个事件的 survivor/z 按 AF2 node id 精确 join；86/86 两边 provenance 均找到，target replay 与 AF2 survivor/vertex 0 mismatch。

## BB2 — 来源链与身份关系

| 指标 | 结果 |
|---|---:|
| provenance retained vertices | 11,906 |
| events | 86 |
| missing provenance | 0 |
| survivor/z distinct ids | **86/86** |
| survivor/z distinct creation seq | **86/86** |
| phase pairs | endpoint→intersection **29**，intersection→intersection **53**，intersection→endpoint **4** |
| survivor phase | line_endpoint 29 / intersection 57 |
| z phase | intersection 82 / line_endpoint 4 |
| line-endpoint survivor 来源 line 在 target lines 中 | **3/29** |
| line-endpoint survivor 来自非 target line | **26/29** |
| z source lines = target lines | **80/86** |
| z source lines ⊆ target lines | **84/86** |
| creation source lines 不同 | **40/86** |
| creation source lines 相同但不同 creation seq | **46/86** |
| survivor 早于 z | **62/86** |
| z 早于 survivor | **24/86** |

### 关键身份事实

- **86/86 的事件中 survivor 与 z 都是不同的 creation identity**：node id 不同、creation seq 不同
- **33/86** 事件二者创建 phase 不同：
  - 29 个 survivor 是 line_endpoint，z 是 intersection
  - 4 个 survivor 是 intersection，z 是 line_endpoint
- **26/29 line-endpoint survivors 来自不在 target source_line_ids 中的其它 line**：
  - 例：seq10094 target [673,783]，survivor 为 line670 endpoint，z 为 [673,783] intersection
  - 因此 survivor 可能代表“邻近端点身份”，z 代表“目标交点身份”，不只是坐标远近
- 53/86 二者都是 intersection，但 creation seq 不同；46/86 甚至共享同一 source-line set，仍是不同创建事件

### final P 身份角色

- survivor 进入 final P：33 events / 5 unique P
- z 进入 final P：42 events / 5 unique P
- 两者同时进入 final P：22 events；**同一事件同 P = 0**
- survivor-only：11；z-only：20；neither：33
- unique P 集合跨角色重叠：2 个 index（8711、8712）
- survivor/z node id 集合跨角色重叠：5 个 id（50、682、3034、3775、2272）

## BB4 — 结论与边界

已证明：
- 86/86 survivor 与 z 都有独立、可追溯 provenance 链
- 86/86 二者是不同 creation identity（id/creation seq 不同）
- 33/86 phase 不同；26/29 endpoint survivor 来自非 target line
- 40/86 source-line provenance 不同；46/86 共享 support 线但创建事件不同
- final P 角色和 incidence 身份不同（same-event same P=0）

未证明：
- survivor 与 z 哪个语义正确
- endpoint identity 是否应有优先级
- canonical/topological identity policy
- 生产输出损坏或生产修复

status：

`SURVIVOR_Z_INDEPENDENT_TRACEABLE_PROVENANCE_86_OF_86_DISTINCT_CREATION_IDENTITIES_NO_SEMANTIC_WINNER_NO_PRODUCTION_FIX_APPROVED`

## BB6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BA 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15

**BB 不批准生产接入或生产修复设计。**
