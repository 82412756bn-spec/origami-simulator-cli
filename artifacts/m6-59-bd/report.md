# M6-59-BD — Component Provenance Coherence & P Reachability Audit

**最终结论（并存）：**

- `COMPONENT_PROVENANCE_5_COHERENT_1_MIXED_2_GRAPH_ONLY_1_PARTIAL`
- `COHERENT_EVENTS_36_MIXED_32_GRAPH_ONLY_11_PARTIAL_7`
- `FINAL_P_REACHABILITY_8_IDENTITIES_8_P_ONE_TO_ONE`
- `UNRESOLVED_COMPONENTS_4_NOT_MERGED_NO_PRODUCTION_FIX_APPROVED`

## BD1 — 方法

对 BC 的 9 个 components 逐一比较 identity 的 creation provenance：

- phase、creation_seq、source_lines
- component 内事件 edge 与 pair relation
- both-role 变化
- final P 映射与 production incidence（SP/SE/faces/cells via FC）

Coherence 分类：

- `COHERENT_SHARED_SOURCE_LINES`：component 内所有 node pair exact same source_line set + phase
- `PARTIAL_SHARED_SOURCE_LINES_DIFFERENT_PHASE`：source-line provenance 有重叠但 source set/phase 不同
- `MIXED_PROVENANCE_CLUSTERS`：component 内 >1 provenance cluster，且存在 source overlap
- `GRAPH_ONLY_NO_SHARED_SOURCE`：provenance graph 分裂，仅靠事件角色 edge 连接

## BD2 — 9 个 component 分类

| 类别 | 组件数 | 覆盖 events |
|---|---:|---:|
| COHERENT_SHARED_SOURCE_LINES | **5**（2,5,6,7,8） | **36** |
| MIXED_PROVENANCE_CLUSTERS | **1**（1） | **32** |
| GRAPH_ONLY_NO_SHARED_SOURCE | **2**（3,9） | **11** |
| PARTIAL_SHARED_SOURCE_LINES_DIFFERENT_PHASE | **1**（4） | **7** |

### 逐组件要点

- **comp1（32 events）**：nodes [62,2272,3456,7628]；provenance clusters **2**
  - 62: line_endpoint line73，P11182
  - 2272/3456/7628: intersection lines [78,77,76]/[78,77] cluster，其中 7628→P11181
  - 62 与其它节点无 shared source，仅通过事件 role 连接 → mixed
- **comp2（19 events）**：nodes [2599,3034,3775] 全部 intersection source [73,4] → coherent；无 final P
- **comp3（10 events）**：nodes [427,6011]；427 endpoint line670→P6372，6011 intersection [673,783]；无 shared source → graph-only
- **comp4（7 events）**：nodes [50,682]；50 endpoint line56→P8712，682 intersection [62,56]→P8711；共享 line56 但 source set/phase 不同 → partial
- **comp5（7 events）**：nodes [602,1789,2372] 全部 intersection [26,35] → coherent；602→P1959
- **comp6（7 events）**：nodes [2742,3836] 全部 intersection [3,2] → coherent；3836→P11308
- **comp7（2 events）**：nodes [2627,5097] 全部 intersection [2,276] → coherent；无 P
- **comp8（1 event）**：nodes [850,1839] 全部 intersection [189,204] → coherent；无 P
- **comp9（1 event）**：nodes [97,11764]；97 endpoint line135→P11165，11764 intersection [247,246]；无 shared source → graph-only

## BD4 — Final P reachability

- 8 identities 对应 8 个 unique P，1:1
- 含 P 的 components：**1,3,4,5,6,9**
- 无 P 的 components：**2,7,8**
- P 映射：
  - comp1：62→11182，7628→11181
  - comp3：427→6372
  - comp4：50→8712，682→8711
  - comp5：602→1959
  - comp6：3836→11308
  - comp9：97→11165
- 每个 P 均记录了 production SP/SE/faces/cells-via-FC incidence；这些计数只属于下游引用，不等同于拓扑身份证明。

## BD5 — 未决与边界

- 4 个 component 未被归为 coherent：comp1 mixed、comp3/9 graph-only、comp4 partial
- 这些 component 内节点**保持 unresolved，不合并成 canonical vertex**
- 5 coherent components 也仅说明 shared source-line provenance；仍不等于拓扑等价或必然同一 winner
- final P reachability 是 registry 精确坐标映射，不是拓扑身份或语义正确性证明

status：

`COMPONENT_PROVENANCE_5_COHERENT_1_MIXED_2_GRAPH_ONLY_1_PARTIAL_P_REACHABILITY_8_ONE_TO_ONE_NO_PRODUCTION_FIX_APPROVED`

## BD6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BC 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15

**BD 不批准生产接入或生产修复设计。**
