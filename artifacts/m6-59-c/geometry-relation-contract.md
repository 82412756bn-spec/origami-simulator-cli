# M6-59-C · 几何关系契约（FaceRelation / EdgeFaceRelation）

> 性质：设计评审（只读，无生产代码改动）。依据：M6-58-B、M6-59-A、M6-59-B 与反例矩阵 `counterexample-matrix.json`。
> 目标：把“几何上重叠”“计算上共 cell”“逻辑上存在层序变量”“约束上需要引用”四件事拆开，先定义几何关系本身。

## 1. FaceRelation（面—面）

输入：两个面的折叠态多边形 `(polyA, polyB)` + 各自 FaceHealth（见 §2）+ 全局尺度 `scale`（bbox 对角线）与容差配置。
输出为**单一主分类 + 子字段证据**（不允许只有一个布尔）。

主分类（与 M6-59-C 指令一致）：

| 枚举 | 定义（操作化） | 层序变量含义（见 bf-bi-builder-design.md） |
|---|---|---|
| `positive-area-overlap` | 两面均为有效简单多边形；精确交集面积 `A∩B > areaFloor` 且 `ratio = A∩B / min(A,B) ≥ positiveThreshold` | **变量存在性候选 = true** |
| `disjoint` | 精确交集面积 = 0，且无接触 | false |
| `boundary-touch` | 交集面积 ≤ floor，且存在边界端点接触/共线接触但长度 ≤ touchLenFloor | false（记录为接触关系） |
| `degenerate-contact` | 交集面积 < degenerateThreshold 或按 eps 敏感性落在退化带（如 miyamoto `[71,112]` ratio 5.36e-6） | false（**当前 M6-58 的教训**） |
| `zero-area-face` | 任一面折叠态面积 ≤ areaFloor（见 Moosers 23 个、Polygami 3 个共线面） | false（quarantine；约束引用需报错记录） |
| `self-intersecting` | 任一面折叠态多边形非简单（如 Moosers 9 个） | false（quarantine） |
| `ambiguous` | 方法间不一致 / 落在阈值灰带 / 非简单面只能采样估计 | **不强行归类**；quarantine，不进入核心 BF，也不静默丢弃 |

**子字段（provenance）**：`intersection_area`、`area_a`、`area_b`、`ratio_to_min_area`、`method`（`convex-clip` / `triangulation+clip` / `sampling-256/512`）、`eps`、`thresholds`、`boundary_summary`、`degenerate_flags`。
**规则**：
- 主分类由**精确方法**决定（见 `geometry-oracle-design.md`）；`sampling` 只能标 `ambiguous` 或做交叉验证，不得直接判 `positive-area-overlap`。
- 阈值是可配置参数并记录到 provenance；未定阈值前保留 `ambiguous`。
- `zero-area-face`/`self-intersecting` 优先于几何重叠判定（FaceHealth 先行）。
- 面自交时，若无法建立简单多边形，不计算“准确面积”，只用采样区间并标 `ambiguous`。

### 反例回放（设计验收用例）
| 反例 | 期望 FaceRelation | 依据 |
|---|---|---|
| miyamotoTower `[71,112]` | `degenerate-contact`（eps≥1e-3）；eps=1e-4 可标 `ambiguous` | ratio 5.36e-6；`cell 694` 质心不在 71 内 |
| 6ptHypar 3 对 / Moosers 3 对 / FTpoly7 2 对 | `positive-area-overlap` | ratio 7e-3 ~ 0.61；B1 全部 A 类 |
| Polygami 36 对（faces 121/122/133） | `zero-area-face` / 退化退化面 → 不应是 robust positive overlap | 面面积 0.0137、等周比 1.45e-5；tiny-face-dominated 36/36 |
| Curved_shell14 的 51 个 BF pair | `disjoint`（ratio 0） | B5 convex-clip 交集 0 |
| FTpoly7 `[221,285]` | `ambiguous`（或按统一 oracle 复判） | A/B 方法差：triangulation 1.54e-4 vs sampling-64 未判 true |

## 2. FaceHealth（前置）

面在参与任何关系判断前必须输出健康记录：
`face_id`, `FV`, `Vf` 顶点、`signed_area_folded`, `signed_area_unfolded`, `convex`, `simple`, `self_intersection_pairs`, `repeated_vertex_ids`, `repeated_folded_coords`, `isoperimetric_ratio`, `collapsed`（folded area ≤ floor 且 unfolded > floor）, `validity`（`valid` / `collapsed-zero-area` / `self-intersecting` / `degenerate-sliver` / `ambiguous`）。
- 证据：Moosers 23 个零面积面全部 unfolded > 0（40000/20000/10000），折叠态塌缩；9 个自交，8 个 folded 坐标重复，6 个共线。
- 设计：不删除面、不按统一阈值过滤；Health 只标注，由下游按契约处理。

## 3. EdgeFaceRelation（边—面）

输入：一条折叠态边段（两个端点）与一个面多边形。
主分类：
- `proper-crossing`：边与面边界严格内部相交（交点距端点 > eps、夹角 sin > angleFloor）
- `endpoint-touch`：交点落在端点/端邻域
- `collinear-overlap`：近平行且共线重叠长度 > eps
- `strict-inside`：边两端点严格在面内部（边界距离 > eps），且无边界接触
- `no-intersection`：以上皆否
- `ambiguous`：落在 eps 灰带 / 面非简单只能用采样

**独立 flag**（可同时为真，别用单一互斥分类掩盖多重信息）：`proper_crossings>0`、`endpoint_touches>0`、`collinear_overlaps>0`、`strict_endpoints_inside>0`，并记录 `collinear_overlap_max_len`、`min_endpoint_distance`。
- 必须按 `eps=[1e-4,1e-3,1e-2,1e-1]` 输出敏感性（M6-59-B 已见 proper 193,622→178,888 的迁移）。
- **设计判断**：`strict-inside` 是否可算作“边与面相交”的合法语义、是否可用于 ExF 约束，是 **待验证假设**（见 `constraint-semantics.md`）；不能在契约层先删掉。

## 4. 统一数值政策（契约层）

- 容差必须以 `scale` 归一：`eps_abs = eps_rel · scale`（或分档列表）；禁止只用一个绝对 eps 得结论。
- 阈值以规范化参数表输出（`positiveThreshold`, `degenerateThreshold`, `angleFloor`, `lengthFloor`），并随每次判定写入 provenance。
- 判定必须按以下优先级：`FaceHealth invalid` → `zero-area/self-intersecting`；否则 score 落在 [degenerateThreshold, positiveThreshold] → `ambiguous`，不强行归类。
- 证据等级字段：`proof: exact | sampling-estimate | inconclusive`。

## 5. 契约不变式（下游可依赖）

1. 每条 FaceRelation 记录必须带 `method/proof/eps/thresholds/input-hash`（`input-hash` 见 oracle 设计）。
2. `positive-area-overlap` 仅当 `proof=exact` 且 `ratio≥positiveThreshold` 可成立。
3. `ambiguous` 永久保留，不强迫进 BF，也不静默丢弃（写入 quarantine）。
4. 任何消费方（BF builder / 约束生成器 / 校验器）不得把 `cell co-occurrence` 当作 `FaceRelation` 的证据替代物。
5. 不能因为某个 pair 不在 `BI` 而静默跳过约束（见 constraint-semantics）。
