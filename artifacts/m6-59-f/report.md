# M6-59-F — Geometry–Cell Gap Closure & Constraint Contract Verification（只读）

> 性质：只读生产；所有实验写入 `artifacts/m6-59-f/`；未改 `src/`、未改生产 BF/BI/CF/FC/EF/BT/ExF/ExE、未删面/边/顶点、未改 baseline、未提交生产代码。
> 输入：M6-59-E 产物 + M6-59-D 影子 Oracle/Pipeline（只读）。
> 运行：`node artifacts/m6-59-f/repro-m6-59f.js`

## F1 — R4 72 coverage gaps 逐项闭环

`f1-r4-gap-closure.json` / `f1-r4-gap-details.jsonl`

**重要方法修正**：E 阶段对 34 个 `new_exact_positive_missed_by_legacy_and_no_cell` 使用 bbox 网格采样判断“无 cell”；F 阶段改用**精确交集多边形质心**（凸面 clip / 简单非凸三角剖分+clip）作为探针重新判定。结果：

| 闭合分类 | 数量 | 说明 |
|---|---:|---|
| `CF_association_missing_face_geometry_covers_cell` | **38** | 来自 E 的 A 类：cell 几何覆盖成立（cell-face relation positive-area-overlap），但 CF 缺一侧 face（face 存在 FC，非全局 orphan） |
| `cell_covers_intersection_but_CF_misses_one_face` | **34** | 来自 E 的 B 类：精确交集质心落在已有 cell 内，该 cell 的 CF 只含一侧 face，**不是 cell 覆盖缺失** |
| unresolved | **0** | |

- 按样本：`flat_crane 69`（37 + 32）、`Polygami 2`（1+1）、`FTpoly7 1`（0+1）。
- 全部 72 个 gap 的共性：**G 为 exact positive、FaceHealth valid、cell 几何覆盖存在，但 CF[c] 缺该 face 的关联**。E 所标的 34 个“no cell”在精确探针下全部落在 cell 内 → **当前无 cell-topology-coverage-gap，只有 CF association gap**（仍需评审 CF 构建/过滤逻辑，但不在本阶段改生产）。
- 34 个的精确交集质心/探针 cell 详情在 JSONL `extra.exact_probe_cells` / `exact_intersection_polygons`。

## F2 — R5 40个 unexplained 对偶异常闭环

`f2-r5-unexplained-closure.json` / `f2-r5-unexplained-details.jsonl`（全部 `Curved_shell14`）

| 闭合分类 | 数量 | 证据 |
|---|---:|---|
| `CF_contains_geometry_disjoint_faces_causing_XOR_mismatch` | **34** | CF[c1]/CF[c2] 含几何 disjoint 的 face（如 face 412/653），导致 CF_XOR 与 SF_map 不一致；面/cell 均 valid |
| `CF_contains_boundary_touch_faces_causing_XOR_mismatch` | **5** | CF 含相对两 cell 仅 boundary-touch 的 face（412/653），非 disjoint 也非 positive |
| `SF_map_toggle_mismatch_CF_face_stuck_or_absent` | **1** | seg 1720：CF1=CF2=[412] 而 SF_map=[412,653]：412 卡在两侧、653 两侧都没进；对应 cell 几何 412 positive/653 degenerate-contact、654 412 boundary/653 positive |
| unresolved | **0** | |

→ 40 条全部得到可追溯的新原因（**CF 的几何伪成员关系**），而非“无法解释”。

## F3 — G/C/V/R 契约与测试

`f3-gcvr-contract.json` · `f3-gcvr-contract-tests.json`（10/10 测试通过）

**契约核心（解决 V 是否需要 cell-support）**：不采用 `V=G` 或 `V=G∩C`，引入显式拓扑支持状态：

- `G`：Geometry Oracle 关系真值（不需要 cell 支持）；
- `C`：cell 拓扑索引/证据（CF/FC/cell 几何；不是几何真值）；
- `V` 三态：`core_BF`（G positive + FaceHealth valid + cell support） / `V_topology_pending`（G positive + health valid + 无 cell support） / `quarantine_*`（ambiguous/health-invalid/contact）；
- `R`：仅允许引用 `core_BF`；引用 `V_topology_pending` / quarantine 阻断并结构化诊断；引用不存在 pair 为硬违约。

10 个场景（G pos+C covered / G pos+C uncovered / G amb+C covered / G disjoint+C cooccur / G degenerate+C cooccur / G pos+health invalid / G pos+valid+no usable cell / R→normal / R→quarantine / R→nonexistent）全部按契约通过（见 tests JSON）。`F1` 的 72 个 shape 证实 `V_topology_pending` 状态是必要的（避免 `V=G∩C` 直接丢 72 个 exact-positive，也避免 `V=G` 直接进入 solver）。

## F4 — Self-intersect 分解语义验证

`f4-self-intersect-decomposition.json`：
- **Moosers `[28,312]`**：
  - face28 分解为 2 个 simple part（面积 10856.93 / 386.12，原面积 10470.81，sum 差 7.38%）；face312 simple（1527.07）。
  - part 自身无重叠（self_part_overlap=0, boundary-touch）；4 个原始顶点全被覆盖；只有 1 个 part-pair 交集（part0:0 = 413.4913，ratio 0.27077），**无重复 BF 候选**；ExF 引用 face28=430 / face312=72 / 两者共同=3 条可映射。
  - verdict: `topological_semantics_established=true`, **eligible_for_future_V_design=true**（仍需 policy：self-intersect 面处理，不在 F 改生产）。
- **FTpoly7 `[94,121]`**：
  - face94 分解 2 parts（sum vs 原 204110.56：rel diff 1.8e-7 一致）；face121 分解 2 parts（sum 44580.29 vs 原 3888.99：**rel diff 10.46，面积严重不一致**）。
  - 单 part-pair 交集（ratio 0.60814），但 **area_sum_consistency 不成立** → `topological_semantics_established=false`，**eligible_for_future_V_design=false**。
  - 结论：分解不能作为通用策略；需要额外拓扑/面积一致性门（已记录）。

## F5 — ExF/ExE missing pair 契约闭环

`f5-constraint-contract-audit.json` + `f5-constraint-unresolved.jsonl`（42,620 条 category 6）

对 E4 全部 127,797 条 missing ref（ExF 124,474 + ExE 3,323）按 6 类（每 ref）重新归因：

| kind/type | 1 geo invalid | 2 constraint premise invalid | 4 FaceHealth quarantine | 6 ambiguous/manual |
|---|---:|---:|---:|---:|
| ExF type1 | 1,655 | 75,831 | 314 | 24,873 |
| ExF type2 | 2,663 | 1,614 | 1,816 | 15,708 |
| ExE type0 | 64 | 114 | 434 | 1,647 |
| ExE type1 | 138 | 203 | 251 | 331 |
| ExE type2 | 9 | 21 | 50 | 61 |

（类别3/5 在本数据为 0；所有 ref 均有归因，无静默跳过；unresolved 42,620 对应 category 6，已写 JSONL）

补充语义细分（来自 E4 逐条字段）：
- ExF 有 missing 的约束中 edge-face：type1 `proper-crossing 83,391 / strict-inside 14,932 / endpoint-touch 3,259 / collinear 7 / no-intersection 1,084`；type2 `proper 18,013 / strict-inside 2,174 / endpoint 1,443 / col 5 / none 166`。
- ExF premise（有 missing 约束）：type1 invalid 75,831 / valid 24,445 / needs-review 2,397；type2 invalid 1,614 / valid 11,865 / needs-review 8,322。
- ExE `unique=false` 计数：type0 57 (`unique=false,collinear=false` 37 + 20 collinear true)，type1 202，type2 21；collinear=false 总数 type0 57、type1 9、type2 2（非平行边需复核）。

## F6 — FaceHealth 多指标校准

`f6-facehealth-multimetric.json`（6156 面全量指标；`metrics_definition` 含 area/perimeter/iso/bbox_fill/aspect/mean_width/thin_ratio/folded_unfolded_ratio/collinearity/self_intersections/repeated_coords）

**多指标分类结果**：
| category | count |
|---|---:|
| valid-normal | 4781 |
| **folded-area-inconsistent**（folded/unfolded 面积比 <0.5 或 >2） | **549** |
| self-intersecting | 406 |
| degenerate-sliver-likely | 384 |
| valid-thin-candidate | 5 |
| collapsed | 31 |

关键目标面：
- **Polygami 121/122/133**：area 0.01373, iso 1.45e-5, `folded_unfolded_ratio = 1.846e-5`（折叠/展开面积差 5 万倍）→ 多指标判 **folded-area-inconsistent**（不是普通 sliver 阈值问题；面积不守恒）。
- **Curved_shell6 face 958**：area 656.52, iso 4.27e-4, `folded_unfolded_ratio = 6477`（unfolded 0.101 vs folded 656.52）→ 同样 **folded-area-inconsistent**，并非“合法细长面被误伤”。
- 原 411 个 sliver 面（E1）：在新的多指标中主要落在 folded-area-inconsistent / self-intersect / degenerate-sliver 组合；F6 给出 `large_area_quarantined`（397 个 area>10 的被隔离面，最大为 self-intersecting 面如 FTpoly7 face2 area 3,994,976）。
- 5 个 `valid-thin-candidate` 均为极小面积（~1e-8），需再核。
- 结论：**单一 iso 阈值不是合适的健康度判据；面积守恒（folded vs unfolded）是更强指标**；FaceHealth 仍不能被冻结为生产规则。

## F7 / 验收门槛（`acceptance-gates.json`，7/7 pass）
1. R4 72 = 全部语义解释（unresolved 0；38+34）
2. R5 40 = 全部闭环（unresolved 0；34+5+1）
3. G/C/V/R 契约 + 10/10 测试
4. self-intersect 分解：2 对已评估（Moosers 可进未来设计，FTpoly7 不可）
5. 约束 missing：ExF 124,474 + ExE 3,323 全部归因；unresolved JSONL 42,620
6. FaceHealth 多指标已交付
7. `git status -- src` clean（生产未变）

## 七个最终问题回答
1. **R4 72 是否全部语义解释？** 是（38 CF association missing + 34 exact-intersection-cell-covered-but-CF-misses-one-face；E 的 34 no-cell 是采样漏判，精确探针纠正）。
2. **R5 40 unexplained 是否闭环？** 是（34 disjoint-CF 成员 +5 boundary-touch-CF 成员 +1 SF_map toggle stuck；全为 CF 伪成员）。
3. **V 是否需要 cell-support，或独立 topology-support 状态？** 需要独立状态：`core_BF` vs `V_topology_pending`（不是 `V=G`，也不是 `V=G∩C`）；R 只引用 `core_BF`。
4. **self-intersect 分解能否进入后续变量域设计？** 条件性：Moosers `[28,312]` 通过（面积差 7.4%、单 part-pair、顶点覆盖、无 part overlap）；FTpoly7 `[94,121]` **不通过**（face121 面积和差 10.46×）→ 不可作为通用策略。
5. **ExF/ExE 是否已具备可验证的变量域兼容契约？** 缺失 ref 已全部按 6 类归因（ExF/ExE 每 type 分开），但仍有 42,620 条 category 6（ambiguous/manual）与 strict-inside/needs-review 语义待评审 → **契约有框架，语义未完全闭合**。
6. **FaceHealth 是否仍阻止变量域冻结？** 是：549 个 folded-area-inconsistent 面 + 阈值敏感性 + 5 个 valid-thin 候选；需把面积守恒/自交/bbox/等周比组合成多指标政策，不能冻结单阈值。
7. **是否具备进入独立 Shadow Integration Test 的条件？** **基本具备（有条件）**：R4/R5 已闭环、GCVR 契约有测试、transitivity 在 E 阶段有小例全量/大例分块等价；但需把 F5 的 42,620 ambiguous/manual、F6 multi-metric policy、F4 FTpoly7 不自洽、以及 strict-inside/非唯一 ExE 等列为 expected-fail/未决门禁。仍**不具备生产重构条件**。
