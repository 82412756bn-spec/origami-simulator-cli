# M6-59-B — BF 真实重叠漏建与 CF/ExF 最小复现（只读）

> 输入：`/tmp/fix84` 语料（同一 rebuild 管线）；数据：M6-59-A（`artifacts/m6-59-a/`）
> 复现：`node artifacts/m6-59-b/repro-m6-59b.js`（可 `--section=B1..B5`）
> 产物：`true-overlap-reproduction.json` · `polygami-cell-missing.json` · `moosers-zero-area-audit.json` · `exf-semantic-audit.json` · `bf-cf-bfs-comparison.json`
> 边界：只读；未改 `src/`、未删零面积面、未过滤 sliver、未改 BF/BI/CF/EF/ExF、未跳过 constraint、未动 baseline、未提交生产代码。

## 0. 结论先行（本轮最重要的三条）

1. **B1 证实 8 个真实重叠漏建候选全部是 A 类**（两面确有正面积重叠、存在共享 cell、`CF_2_BF` 有、BFS 版 BF 没有）。逐对的 BFS 追踪显示漏因是 **BFS 首访只在"新进入面 ∈ SF_map"时成对**，而这些对在其共享 cell 被首访时（`both_faces_already_in_parent_CF` 或 `one_face_in_parent_and_other_not_new_in_SF_map`），于是永不入 BF。
2. **B2 修正了 Polygami 36 对的解释**：逐对独立几何确认这些 pair 的"高重叠比例"来自**极小/退化共线面**（face 121/122/133，面积 0.0137，等周比 1.45e-5；与伙伴面面积比 2e-6~8.8e-4）——不是正常大面之间的 robust 正面积重叠；它们的 `FC` 为空（36/36 `FC_a_cells=[]`），交集点落在有 cell 覆盖但 `CF` 缺小面的区域 → 消失阶段在 **FC/CF（face↔cell 关联）**，不在 BF。按"tiny-face-dominated"分类 36/36。
3. **B4 更新语义结论**：ExF 的 `CF[c1]∩CF[c2]` 确实被当作"穿越"使用（代码），但全量 33 例按约束类型拆分后 **type1 (taco-tortilla) 85.7% 有 proper crossing、type2 (tortilla-tortilla) 85.8% 有 proper crossing**，剩余 14% 分布为 boundary-contact/strict-inside/no-intersection，且 `eps` 变化会迁移。**不能一刀切"必须 proper crossing"**——需要按约束类型定义几何前提。

---

## 1. B1：8 个真实重叠漏建候选（逐对追踪链）

数据来源：`artifacts/m6-59-a/per-case-metrics.json -> bf_diff.only_in_CF_2_BF_geometry (classification=true-overlap-candidate)`。
独立几何（本轮 `robustOverlap`：凸面精确裁剪 / 非凸面三角剖分+三角裁剪 / 非简单面 sampling-256&512 双验证）：

| 样本 | pair (FV ID) | rebuild-input face | 独立几何 ratio | areaA/areaB | 共享 cell 数 | CF_2_BF | BF_BFS | BFS 漏因（共享 cell 首访） | 分类 |
|---|---|---|---:|---|---:|---|---|---|---|
| 6ptHypar-anti | [132,264] | [153,309] | 0.007056 | 401.8/135.65 | 4 | true | **false** | both_already_in_parent / one_face_not_new_in_SF_map | **A** |
| 6ptHypar-anti | [132,265] | [153,310] | 0.010801 | 401.8/83.12 | 7 | true | **false** | both_already_in_parent | **A** |
| 6ptHypar-anti | [159,264] | [174,309] | 0.011495 | 54.81/135.65 | 2 | true | **false** | one_face_not_new_in_SF_map / both_already | **A** |
| Moosers | [28,312] | [145,8] | 0.270663 (non-simple sampling) | 10470.8/1527.1 | 1 | true | **false** | one_face_in_parent_and_other_not_new_in_SF_map | **A** |
| Moosers | [51,61] | [7,61] | 0.045501 | 10000/10000 | 2 | true | **false** | one_face_in_parent_and_other_not_new_in_SF_map | **A** |
| Moosers | [61,312] | [61,8] | 0.270774 | 10000/1527.1 | 1 | true | **false** | one_face_in_parent_and_other_not_new_in_SF_map | **A** |
| FTpoly7 | [94,121] | [92,116] | 0.608221 (non-simple sampling) | 204110.6/3889.0 | 8 | true | **false** | both_already_in_parent_CF | **A** |
| FTpoly7 | [183,221] | [220,231] | 0.000400 (triangulation) | 65457.2/4810.6 | 1 | true | **false** | one_face_in_parent_and_other_not_new_in_SF_map | **A** |

说明：
- 8/8 都是 **A 类**（真实正面积重叠、有共享 cell、`CF_2_BF` 包含、BFS BF 漏建）；无 B/C/D 类。
- 逐对边界分类（proper-crossing / endpoint / collinear / strict）在 `true-overlap-reproduction.json -> boundary_classification_by_eps`；例如 `[183,221]` 的 overlap 较小（ratio 4e-4），但独立方法为 `triangulation+convex-clip` 且 strict/边界信息完整。
- **完整追踪链**：几何重叠（robust） → `FC/CF` 共享 cell 存在（1–8 个） → `CF_2_BF` 已含该 pair → BFS 版 `EF_SP_SE_CP_CF_2_BF` 未含（`BI` 无）→ 该 pair 被 `ExF/ExE` 需求时触发 `add_constraint` 缺失。每个共享 cell 的首访 parent/seg/SF_map/Fi/Fj/原因都在 JSON `bfs_miss_trace.cells`。
- 与 M6-59-A 的差异（按验收优先报告）：B5 的独立几何评估在 `Tessellations_FTpoly7` 多识别 1 对 `[221,285]`（ratio 1.54e-4，triangulation；M6-59-A 用 sampling-64 未判 true）。B1 的 8 对来自 A 的 bf_diff 清单；`[221,285]` 只出现在 B5 的 candidate 评估，未混入 B1 清单。

## 2. B2：Polygami 36 对真实重叠候选（逐对追踪）

来源：`artifacts/m6-59-a/exf-geometry-audit.json` 中 `Polygami_polygamiCross` 的唯一 true-overlap missing pair（36 个）。

结果（`polygami-cell-missing.json`）：
- **36/36**：独立几何 `intersection_area > 0` 且 ratio 0.08–1.0（因为交叠的是极小面），但 **`face_degeneracy.tiny_face_dominated=true`**（等周比 1.45e-5、面积 0.0137；与伙伴面面积比 2e-6–8.8e-4）。按正常面之间的正面积重叠标准，**36/36 应判为"退化面主导"，不是 robust 真重叠**。
- 涉及面：`121/122/133`（每个 12 对）为共线 sliver 面；伙伴面 15–6322 面积。
- **`FC_a_cells = []`（36/36）**：这三个面根本没有被任何 cell 覆盖（FC 为空）；`CF` 共享 cell 数 0；`CF_2_BF` false；`BF` false。
- 交集采样点落在有 cell 覆盖的区域，但该 cell 的 `CF` 只含伙伴面、不含小面 → 消失阶段统一为 **`cell_covers_point_but_CF_misses_one_face`**（face→cell 关联/过滤阶段，而非 BFS BF 阶段）。
- 结论：Polygami 不是 B1 的 "BFS 漏建"同类；它是 **极小/共线退化面未进入 CF 体系**，同时在 A 的"ratio to min face"分类下被误报为 true-overlap。不能据此把几何变量域当成"全部 36 对都是真重叠"。

## 3. B3：Moosers 零面积面（23 个）

`moosers-zero-area-audit.json`：
- **23 个零面积面**（folded area ≤1e-12）；**unfolded 面积全部 >0**（如 40000/20000/10000）→ 是**折叠态塌缩**（Vf 映射后顶点重合/共线/自交），不是展开面本身退化。
- 退化特征（可重叠）：
  - `zero_area_and_self_intersecting = 9`；`zero_area_and_repeated_folded_coords = 8`；`zero_area_and_collinear_vertices = 6`；`repeated_vertex_ids = 0`。
  - 例：face 7（6 顶点，unfolded 40000 → folded 0，folded 坐标重复）；face 78（4 顶点，self-intersecting，仍在 155 个 CF cell 中）。
- 参与情况：**9/23** 出现在 CF（有 CF_cells），9/23 出现在 BF/BF_cell；**ExF 引用 3076 条（1950 条缺 pair）**；**ExE 引用 314 条（144 条缺 pair，非唯一四元组 85）**；BF pairs 数量逐面见 JSON。
- 全局 `zero-area-face` 唯一缺失 pair：**658**（Moosers 631、Polygami 26、Curved_shell6 1），与 M6-59-A 一致。
- 另：Moosers 的 tiny-positive 面 1 个（面积 >1e-12 且 ≤1e-10·bbox，记录在 `tiny_positive_faces`）。
- 边界：未删面、未按统一面积阈值过滤。

## 4. B4：ExF / ExE / transitivity 语义复核（33 例）

`exf-semantic-audit.json`（所有 33 个 CF-reachable 例，eps 四档保留）：

### 4.1 ExF（按 constraint type；eps=1e-3 互斥分类）
| type | proper-crossing | boundary-contact | strict-inside | no-intersection | total |
|---|---:|---:|---:|---:|---:|
| 1 (`taco-tortilla`，f1f2 重叠) | 155,951 (85.7%) | 10,421 (5.7%) | 15,012 (8.2%) | 678 (0.4%) | 182,062 |
| 2 (`tortilla-tortilla`，f1f2 不重叠) | 35,461 (85.8%) | 2,351 (5.7%) | 3,421 (8.3%) | 90 (0.2%) | 41,323 |

另：独立 flag 计数（可重叠）：eps=1e-3 下 `endpoint_touches` 22,397 (type1) / 4,733 (type2)；`collinear_overlaps` 7 / 4。
eps 敏感性：proper-crossing 从 1e-4 的 193,622 降到 1e-1 的 178,888；boundary-contact 从 10,333 升到 26,387（迁移，不是稳定语义）。

**代码事实（回答"是否把 cell 共现直接当边穿越"）**：`ExF_fill_BT`（`src/solver/defox/conversion.js:677-716`）对每个 `SC[i].length==2` 的 segment，取 `CF[c1]∩CF[c2]` 作为 f3，并对 `SE[i]` 里的每个 edge 一律 `ExF[ei].add(f3)`；之后只检查 `EF[e].length==2` 与 `f3 != f1,f2`，**不检查几何穿越**。因此 ExF 的语义是"cell 共现 + 边属 segment"，proper crossing 只在结果上约 85.7% 成立。

### 4.2 ExE（33 例合计）
- 总计 **42,536**：type0 (`taco-taco`) 41,257、type1 (`taco-tortilla`) 1,115、type2 (`tortilla-tortilla`) 164。
- 缺失 BI pair 引用 382；**非唯一四元组 176**（`ExE_fill_BT` 注释要求 f1..f4 unique，但无代码检查）。
- 边-边几何前提：`edge_pair_sin_angle.max_sin=0.994`，`count_nonparallel=250`（绝大多数是共线重叠，少数非平行需查，源于 SE 中近共线/重复边）。
- 与 ExF 区别：ExE 的几何前提是"折叠后共线边重叠（SE 共段）"，不是"穿越"；不应拿 ExF 的 proper-crossing 判据要求它。

### 4.3 Transitivity（动态）
- 33 例变量 161,220；原始 `FC[f1]∩FC[f2]` 的三方 cell 三元组 **19,406,122**（160,960 个变量至少有一个）。`FC_CF_CC_Bf_2_Bt3` 的 CC 约简未在本轮重算（原函数在线）；语义前提是**三方 cell 共现**，没有边-面 proper-crossing 前提。

## 5. B5：CF/BF/BFS 对照（FTpoly7 / Curved_shell14 / miyamotoTower）

`bf-cf-bfs-comparison.json`（对每个候选 pair 独立几何评估 + 各来源集合 + BFS 起点差异）：

| 指标 | FTpoly7 | Curved_shell14 | miyamotoTower |
|---|---:|---:|---:|
| faces / cells | 309 / 11157 | 1326 / 1326 | 147 / 782 |
| BF_BFS(start0) | 16383 | 51 | 1244 |
| BF_CF_2_BF | 16401 | 51 | 1245 |
| BF_bfs(seed=max_card) | 16363 | 51 | 1245 |
| BF_bfs(seed=max_area) | 16383 | 50 | 1244 |
| only_CF2_not_BFS | 18 | 0 | 1 |
| only_BFS_not_CF2 | 0 | 0 | 0 |
| start0 vs seed_card 差异对 | 46 (33 只在 start0, 13 只在 seed_card) | 0 | 1 (seed_card 多 `[71,112]`) |
| candidates 的几何分类 | true 15285；BF 内含 true 15282 + deg 570 + amb 531；CF2 独有 15 deg + 3 true | BF 51 对全部 geometry ratio=0（deg） | BF 1184 true + 35 amb + 25 deg；CF2 独有 1 deg `(71,112)` |
| true 几何 pair 未入 BF_BFS | **3**（`[94,121]` 0.608、`[183,221]` 4.0e-4、`[221,285]` 1.54e-4） | 0 | 0 |
| BF 对非 true geometry | 1101 | 51 | 60 |

要点：
- **四个集合不能混用**：真实几何重叠集合、cell 共现集合、BF 变量集合、constraint 引用集合在数量上互不相等。例：FTpoly7 BF 含 1101 个 non-true（570 deg + 531 amb）候选对；shell14 的 BF 51 对全部几何交集为 0（CF 共 cell 但无几何重叠）；miyamoto CF2 多出的 1 对是 deg（`[71,112]`，M6-58-B 已证）。
- FTpoly7 的 BF 起点敏感性：seed=max_card 与 start0 有 46 对差异；miyamoto seed=max_card 恰好把 `[71,112]` 加进 BF（进一步说明 BF 不是 canonical 集合）。
- BF 漏建真实重叠在 B5 统计为 3 对（比 A 的 2 对多 `[221,285]`，见 §1 差异说明）。

## 6. 尚不能解释 / 需要后续验证的差异

1. `Tessellations_FTpoly7 [221,285]`：B5 用 triangulation+clip 判 true（ratio 1.54e-4），而 M6-59-A 用 sampling-64 未列为 true；需要确认面是否 simple/凸及边界是否接近阈值。
2. `Curved_shell14`：BF/CF2 的 51 对独立几何交集全为 0（ratio 0，convex-clip）——CF 把这些面放进同一 cell，但几何不重叠，需查 CF 传播（`CF[c1]ΔCF[c2]` 52 违例、BFS 起点变化 98.3%）与面几何。
3. `Moosers [28,312]` / `FTpoly7 [94,121]` 的面非简单（self-intersect 面），独立几何用 sampling-256/512；其精确面积仍需 simple-polygon 前提修复后才能定论（当前保留 true 但标注 method）。
4. `ExF type2` 的 `strict-inside` 8.3% 是否可接受为 "edge 整个在面内"（可能仍是合法穿越语义）——未定，不能自动判无效。
5. `ExE` 的 250 条非平行边对（sin>1e-3）来源与影响未逐条归因。
6. 原点面 ID 映射：rebuildFaces 后原 fix84 face 号大多数无法无歧义匹配（`original_fix84_face` 多为 null）；现以 rebuild-input face 为准。

## 7. 对"变量集合应由几何重叠还是 cell 共现决定"的回答

**数据支持：几何重叠应作为"变量是否存在"的判定依据；cell 共现只能作为计算/验证手段，不能反向定义几何事实。** 证据：
- B1 的 8 对都是几何正面积重叠但 BFS BF 漏建（且 `CF_2_BF` 有）；只靠某一次 BFS 的 cell 共现会漏变量。
- B5/FTpoly7：BF 中含 1101 个几何非真（deg/amb）候选；shell14 BF 51 对交集为 0 → 只用 cell 共现会引入伪变量。
- B2：Polygami 36 对在按 "min face 比例" 下看似 true，实为极小共线退化面主导 → 需要"独立几何 + 面几何健康度"校验，单靠比例也不行。
→ 后续需要 **独立几何重叠验证层 + cell/CF 一致性校验层 + BF 变量生成层** 三段式，而不是在 `CF_2_BF` vs `BFS BF` 二选一。

## 8. 执行边界核对
未改 `src/`、未删零面积面、未过滤 sliver、未改 BF/BI/CF/EF/ExF、未跳过 constraint、未改 baseline、未提交生产代码。全部结论可 `node artifacts/m6-59-b/repro-m6-59b.js` 复算（但 B4 需要全量 33 例重算（分钟级））。
