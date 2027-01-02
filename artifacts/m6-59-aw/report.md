# M6-59-AW — Candidate Cell Geometry & Fold Health Sensitivity Audit

**最终结论（并存）：**

- `CELL_POLYGON_CHANGE_IS_SINGLE_VERTEX_COORDINATE_SUBSTITUTION_33_CELL_RUNS`
- `CELL_VALIDITY_SIMPLE_SELF_INTERSECTION_UNCHANGED_CONVEX_CHANGED_2`
- `FACEHEALTH_309_OF_309_EQUAL_VALID239_SELFINT70`
- `NO_PRODUCTION_FIX_APPROVED`

## AW1 — 冻结输入与方法

直接使用冻结 `artifacts/m6-59-av/av3-candidate-downstream-registry.jsonl`，不重新运行 persistent sweep / AV candidate 下游重算。

- 11 candidate runs × 3 affected cells = 33 cell-runs
- candidate cell polygon 由 production CP（AV 已证 CP equal）和 P[1959] 的 frozen candidate 坐标重建
- polygonHealth 用 shadow oracle
- faceHealth 用 production fixed FV/Vf/V 对 309 faces 逐个重算

## AW2 — 三个 cell 的变化类型

| 指标 | 结果 |
|---|---:|
| cell-runs | 33 |
| boundary order identical | **33/33** |
| P[1959] 在每个 polygon 出现次数 | **1** |
| affected cells | `[9319, 10470, 11144]` |
| vertex displacement max | **7.667352498812746e-8** |
| displacement / eps | **2.4897491468072466 eps** |
| edge length delta max | **7.667280037034573e-8** |
| area delta max | **7.450580596923828e-9** |
| area relative delta max | **0.007407407407407408（0.7407%）** |
| area delta / bboxArea max | ≈ **4.27e-16** |

变化性质：**单顶点坐标替换**，不是边界顺序/顶点索引序列变化；每条 affected polygon 中仅 P1959 对应的位置改变，其相邻边随之改变。

按 cell 的相对面积变化：

- cell 9319：max relative **2.0213e-7**（0.00002%）
- cell 10470：max relative **2.6799e-6**（0.00027%）
- cell 11144：max relative **0.0074074**（0.74%，该 cell 本身仅 1.0058e-6 面积极小多边形）

面积差相对于整个模型 bboxArea（1.7435e7）可忽略（<1e-15 相对），但相对于极小 cell 11144 自身面积约为 0.74%。

## AW4 — 健康与有效性

### cell polygon health

- validity 变化：**0/33**
- simple 变化：**0/33**
- self-intersection 变化：**0/33**
- convex 变化：**2/33**
  - cell 9319，seq 2746 和 4334：baseline false → candidate true
- 最小 candidate isoperimetric ratio：**0.00024376784781521776**
- sliver threshold `1e-4`：**未跨越**（margin ≈ 1.4377e-4）

### faceHealth

- 重算 face 数：**309**
- 与基线精确相等：**309/309**
- validity 分布：**valid 239 / self-intersecting 70**（不变）
- 输入依赖：production `oracle.faceHealth(faceId, FV, Vf, V)` 使用固定原始 face geometry；candidate P/SP/SE 坐标不进入 faceHealth，因此 candidate-dependent 重算结果与基线相同。
- 未发现 fold validity 变化；cell polygon validity 全部仍为 valid。

## AW5 — 边界

已证明：
- 33 cell-runs 的 polygon 变化均为单顶点坐标替换，边界顺序不变
- displacement max 2.49 eps；面积相对变化在极小 cell11144 上最高0.74%，其余 cell 很小
- cell validity/simple/self-intersection 全部不变；convex 有2次变化
- faceHealth 309/309 与基线一致，validity 分布不变

未证明：
- 这些 cell geometry 变化在几何语义上是否可接受
- candidate survivor/z 选择是否正确
- 固定 faceHealth 输入闭包之外的“candidate-dependent fold validity”（本 oracle 中不存在 alternate face polygon model）
- 生产修复或 comparator/survivor 规则

status：

`CELL_POLYGON_COORD_SUB_33_CELL_RUNS_VALIDITY_SIMPLE_UNCHANGED_CONVEX_2_FACEHEALTH_309_EQUAL_NO_PRODUCTION_FIX_APPROVED`

## AW6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AV 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 16/16

**AW 不批准生产接入或生产修复设计。**
