# M6-59-AE — Sweep Operational Semantics & Missing Cell Reconstruction

**最终结论（并存）：**

- `POINT_COMP_AVL_ORDER_SENSITIVITY_CONFIRMED`
- `ACTUAL_CASE_RAW_NON_TRANSITIVE_TRIPLES_PRESENT`
- `MISSING_CELL_IDENTITY_AND_CAUSE_PROVEN`
- `RELATIVE_AREA_CELL_RECOVERY_EXACT`
- `CALIBRATED_V2_PRODUCTION_STRUCTURE_EXACT`
- `TOPOLOGY_BOUNDARY_UNRESOLVED_FAIL_CLOSED`

## AE1 — point_comp 在 AVL/Q 中的实际操作语义

- 形式反例：A=(0,0)、B=(0.9eps,0)、C=(1.8eps,0)；cmp(A,B)=0、cmp(B,C)=0、cmp(A,C)=-1 → 非传递，strict weak order=false。
- 生产 AVL 源码（`src/solver/defox/avl.js`）的 `#path/insert/remove/next` 依赖 comparator；合成三元组插入顺序不同导致树结果不同：`A,B,C` 与 `A,C,B` 得 2 个节点，`B,A,C` 只得 1 个节点（B 吞并 A/C）。**操作顺序敏感性实证确认。**
- 实际数据：
  - final P vertices：epsilon-box pairs=0，non-transitive triples=0（最终 P 点集不触发）
  - raw snap candidate points：18690 点，46318 epsilon-box pairs，**75193 non-transitive triples**（原始 sweep 候选中大量存在）
- 结论：非传递不是纯理论风险，但本轮未观察到生产错误结果；需要显式 comparator 契约/tie-break 或修复后才能假设遍历顺序无关。

## AE2 — 缺失 cell 的身份与来源

缺失 cell 为生产 CP 的 **cell 11156**：

- key：`1260,1261,1262`
- 坐标：三个近重合/近共线点（见 ae2 JSON）
- 边界 SP：`2562, 2565, 2563`
- SE lines：`252, 1, 132`
- EF faces：`[89,102], [1], [104,73]`
- production cellArea（绝对坐标公式）：**0**
- relative-area 公式：**3.2032219286e-11**
- 原因：绝对坐标 signedArea 发生灾难性抵消得到 0；calibrated independent traversal 用 `area>1e-12` 过滤，丢弃了这个微小正面积 cell；production face traversal 不做该 area filter，因此包含它。
- 分类：`zero_area_by_catastrophic_cancellation_cell_dropped_by_independent_positive_area_filter`
- 身份、边界、来源均已证明，不是 cell identity/canonical key/孤立 cell/缺 segment 问题。

## AE3 — Relative-area cell recovery

- 使用相对坐标 signed area（p_i - p0）+ 阈值 >0 重跑 cell traversal：
  - cells：**11,157**
  - missing production cells：**0**
  - extra cells：**0**
  - 目标 cell `1260,1261,1262` 恢复，area=3.2032219286e-11
- calibrated-v2 incidence：
  - SP/SE exact_match
  - SF union exact_match
  - face boundary exact_match
  - cell adjacency exact_match（含 11,157 cells）

## AE4 — 拓扑复核

- calibrated-v2 仍复现 production 8 conflicts / 301 consistent faces
- independent_topological_contradiction=0
- same_boundary_proven=0，boundary identity 仍未证明
- 结构一致不证明原 8 个 parity conflicts 是真实几何矛盾；继续 fail-closed。

## AE5 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AD 冻结未变；v2 未变；src clean
- unit 20/20；property 20/20；gates 10/10；invariants 20/20

**AE 阶段不批准生产接入或生产修复设计。**
