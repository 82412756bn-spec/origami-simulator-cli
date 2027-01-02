# M6-59-AQ — Production Merge Decision Impact & Downstream Dependency Proof

**最终结论（并存）：**

- `PRODUCTION_MERGE_PATH_DEPENDENCY_PROVEN_86_OF_86`
- `DOWNSTREAM_EXPOSURE_PROVEN_TO_5_P_19_SP_20_SE_46_SF_20_FACES_6501_CELLS_VIA_FC`
- `AO_SPLIT_EXEMPLAR_SEPARATE_P11006_P11007_DISTINCT_SP_SAME_FACE_CELL_SET`
- `SEMANTIC_OUTPUT_CORRUPTION_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED`

## AQ1 / AQ2 — 固定生产顺序下的 86 个 merge 决策

群体：AF 实际生产 sweep/Q/AVL 回放中的 **86 个 non-transitive merge events**。固定顺序回放 P/SP/SE = true/true/true。

- 86/86：AVL path 终点为记录 survivor，terminal trace 连续两次 comp=0
- 86/86：path 中 comp0 节点只有 terminal survivor
- path length：min 3 / max 10
- unique survivor vertices：14
- unique competing z：13

**逐个决策的核心事实：**

对 86/86 个事件，插入点 vi 同时满足：
- `point_comp(vi, survivor)=0`
- `point_comp(vi, competing z)=0`
- `point_comp(survivor, z) ≠ 0`

而实际 AVL path **从未访问 competing z**（0/86 on-path），所以路径先命中 survivor 并以其 comp=0 返回。若 path 先命中 z，AVL insert 会返回 z。即：**86/86 个 merge target 依赖实际路径避开 competing z**。

完整逐决策路径（path_nodes / path_comp_results / terminal / z / downstream）在：

`aq2-merge-decision-impact-registry.jsonl`

## AQ3 — 下游传播到哪一层

在 86 个决策中：

| 层 | 唯一实体数 | 状态 |
|---|---:|---|
| merge decision | 86 | 86/86 path-dependent |
| canonical survivor | 14 | 身份暴露 |
| final P | 5（33/86 事件） | survivor 坐标进入最终 P |
| SP | 19 | incidence 可达 |
| SE line ids | 20 | incidence 可达 |
| SF pairs | 46 | incidence 可达 |
| faces | 20 | incidence 可达 |
| cells via FC | 6501 | FC 成员可达性，**不是语义改变证明** |
| geometry/topology/order | — | 未证明 |

注意：6501 个 cell 是经由 production FC 从 20 个暴露 face 可达的集合，属于**成员关系可达性**，不等于每个 cell 的输出或语义已被证明改变。

逐 P 与唯一实体清单在：

`aq3-downstream-dependency-registry.json`

## AQ4 — AO 分裂 exemplar（独立群体，不与 86 合并分母）

AO 7 个 y3 planarize event 属于独立 registry，不与 AF 86 sweep Q merge log 混算。

- 6 个 insert/merge 决策指向 2 个 P：P11006 / P11007；1 个 skip
- P11006：3 SP / 2 SE / 8 SF / 4 faces / 6543 cells
- P11007：3 SP / 2 SE / 8 SF / 4 faces / 6543 cells
- union：5 SP / 2 SE / 12 SF / 4 faces / 6543 cells
- 两个 P 的 SP 集合不同（不同），但 faces/cells 集合相同

这说明分割后的两个 distinct P 可以在 SP 层保持 distinct signature，却在 face/cell 层汇聚到同一集合；仍是 exposure，不是输出损坏或 survivor 规则证明。

## AQ5 — 边界与状态

已证明：
- 86/86 merge decision 依赖 AVL 路径避开 competing z
- 依赖传播到 33 事件 / 5 P / 19 SP / 20 SE / 46 SF / 20 faces
- 经由 FC 可达 6501 cells（成员可达性）
- AO exemplar 两个 P 的 SP distinct、face/cell set same

未证明：
- 固定顺序下历史生产输出错误（P/SP/SE 仍精确复现）
- 哪个 alternative survivor/merge target 语义正确
- 6501 cells 的 cell-level 语义改变
- geometry/topology/order 正确性影响
- comparator/merge/survivor 修复

status：**PRODUCTION_MERGE_PATH_DEPENDENCY_PROVEN_DOWNSTREAM_EXPOSURE_TO_CELL_LIMITED_NO_PRODUCTION_FIX_APPROVED**

## AQ6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AP 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 16/16

**AQ 不批准生产接入或生产修复设计。**
