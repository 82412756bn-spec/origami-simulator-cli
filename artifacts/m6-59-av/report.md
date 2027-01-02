# M6-59-AV — Candidate Downstream Topology & Face/Cell Rebuild Audit

**最终结论（并存）：**

- `CANDIDATE_DOWNSTREAM_REBUILD_11_OF_11`
- `SP_SE_SF_CP_SC_CF_FC_BF_MEMBERSHIP_UNCHANGED_11_OF_11`
- `CELL_POLYGONS_CHANGED_3_PER_RUN_CELL_AREAS_CHANGED_20_TOTAL`
- `P1959_4_UNIQUE_CANDIDATE_COORDS_IDENTITY_NOT_SAME`
- `NO_PRODUCTION_FIX_APPROVED`

## AV1 — 方法与群体

对 AU 中 11 条 P 改变轨迹逐条做 candidate-only 下游完整重算：

- candidate P + exact production SP/SE（已验证相等）
- production X 函数重算 CP/SC/CF/FC/BF/BF_cell
- production oracle.areaAbs 重算 cellPoly/cellArea
- 与生产基线逐层比较

## AV2 — 逐层结果

| 层 | 结果 |
|---|---:|
| candidate runs | 11 |
| P[1959] 坐标改变 | 11/11 |
| P[1959] unique candidate coords | **4** |
| candidate coord in production P | **0/11** |
| SP 精确相等 | **11/11** |
| SE 精确相等 | **11/11** |
| SF map 由 SP/SE/EF 相等 | **11/11** |
| CP 精确相等 | **11/11** |
| SC 精确相等 | **11/11** |
| CF 精确相等 | **11/11** |
| FC 精确相等 | **11/11** |
| BF 精确相等 | **11/11** |
| BF_cell 精确相等 | **11/11** |
| cellPoly 改变 | **3 cells / run（总33）** |
| cellPoly 改变 indices | 全部为 **[9319,10470,11144]** |
| cellArea 改变 | **20 total**（10 runs 2 cells，1 run 0） |
| max cellArea delta | **7.450580596923828e-9** |

P[1959] 关联信息（11/11 相同，因 SP/SE 相同）：

- incident SP：3
- incident SE lines：[26, 35]
- incident faces：[8, 47, 57]
- via face cells：550
- cell boundary 引用 P1959：3

**重要身份边界：** 11 条轨迹虽然都改变数组 index1959，但候选坐标共有 **4 个不同值**，且都不在 production P 中；不能把同一数组下标当作同一几何/provenance 身份。

## AV4 — 结论边界

已证明：
- 11/11 candidate downstream rebuild 成功
- SP/SE/SF、CP/SC、CF/FC、BF/BF_cell 与生产精确一致
- cellPoly 每条轨迹改变 3 个 cell（9319,10470,11144），总计 33
- cellArea 总 20 个 cell 改变；最大面积差 7.45e-9
- P1959 候选坐标跨轨迹 4 个不同值

未证明：
- 3 个 cell polygon / 2 个 cell area 的改变在几何语义上是否可接受或拓扑显著
- candidate survivor/z 选择正确性
- faceHealth/折叠有效性变化（基于固定 FV/Vf 输入，未作 candidate-dependent 重算）
- 生产修复或 comparator/survivor 规则

status：

`CANDIDATE_P_CHANGE_PROPAGATES_TO_3_CELL_POLYGONS_20_CELL_AREAS_TOPOLOGY_MEMBERSHIP_UNCHANGED_NO_PRODUCTION_FIX_APPROVED`

## AV6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AU 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15

**AV 不批准生产接入或生产修复设计。**
