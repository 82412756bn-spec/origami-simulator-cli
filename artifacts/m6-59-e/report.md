# M6-59-E — Shadow Architecture Audit & Contract Calibration（只读）

> 性质：影子架构审计/契约校准；**未改 `src/`、未改生产 BF/BI/CF/FC/EF/BT/ExF/ExE、未删面/边/顶点、未过滤 sliver 或 self-intersecting face、未改 baseline/性能基准、未提交生产代码**。
> 全部实验代码与产物在 `artifacts/m6-59-e/`；运行：`node artifacts/m6-59-e/repro-m6-59e.js`（依赖 `artifacts/m6-59-d/` 的只读 shadow oracle/pipeline）。

---

## E1 — FaceHealth 阈值校准（sliver 1e-5 / 1e-4 / 1e-3）

**数据（33 个 CF-reachable 例，6156 面；`e1-facehealth-calibration.json` + `e1-facehealth-classification.jsonl`）**

| threshold | valid | self-intersecting | degenerate-sliver | collapsed-zero-area | Shadow BF | oracle ambiguous |
|---|---:|---:|---:|---:|---:|---:|
| 1e-5 | 5323 | 406 | **396** | 31 | **133,034** | 39,725 |
| 1e-4（基线） | 5308 | 406 | **411** | 31 | **132,509** | 39,703 |
| 1e-3 | 5292 | 406 | **427** | 31 | **132,122** | 39,668 |

- 原 411 个 sliver 面（1e-4）：
  - 1e-5 下 396 仍 sliver、**15 个变成 valid**；1e-3 下 411 全仍 sliver；
  - 1e-4 基线 411 个 sliver 面的面积全部 <0.93（最大 `Kirigami_miyamotoTower.fold` face 121 = 0.929, iso 5.46e-5）；**没有大面积候选**。
  - 15 个在 1e-5 变 valid 的例子包括 `Polygami` face 121/122/133（iso≈1.45e-5, area≈0.0137）→ 在 1e-5 下 **Polygami 36 对中 33 对进入 Shadow BF**；在 1e-4 / 1e-3 下 0 对。→ 阈值放宽会重新引入已知退化伪重叠。
- 1e-4 → 1e-3：**16 个 valid 面变成 sliver**；其中包含 `Curved_shell6.fold` face 958（area 656.52, iso 4.27e-4）这类较大细长面 → 1e-3 存在**合法细长面被错误隔离的候选证据**（需人工确认）。
- 回归（5 个代表样本）：
  | sample | BF@1e-5 / 1e-4 / 1e-3 | B1 识别 | Polygami 36 在 BF 数 |
  |---|---:|---:|---:|
  | miyamotoTower | 1004 / 976 / 956 | 0（无 B1 对该例） | 0 |
  | 6ptHypar-anti | 20495 / 20274 / 20153 | 3/3/3 | 0 |
  | Moosers | 11033 / 11033 / 11033 | 3/3/3 | 0 |
  | Polygami | 2227 / 2054 / 2054 | 0 | **33 / 0 / 0** |
  | FTpoly7 | 8867 / 8867 / 8792 | 2/2/2 | 0 |
- **结论（E1）**：`1e-5` 会放过 Polygami 类共线 sliver；`1e-3` 可能误伤合法细长面（如 shell6 f958）；1e-4 在当前数据上较平衡，但**没有证据支持冻结该阈值**，且“以 Shadow BF 数量接近旧 BF 为目标”未采用。

## E2 — B1 八对独立审计（含自交分解尝试）

`e2-b1-geometry-audit.json`：
- **6 对 exact BF**：6ptHypar 3 对（ratio 0.00706/0.01080/0.01149）、Moosers `[51,61]` (0.04550) / `[61,312]` (0.27077)、FTpoly7 `[183,221]` (4.001e-4) — 全部 `positive-area-overlap` / `proof=exact`，FaceHealth valid。
- **2 对 quarantine（self-intersecting face）**：
  - Moosers `[28,312]`：face 28 self-intersecting（1 crossing，edges 0/4）；Oracle 仅 `ambiguous` sampling-estimate（ratio 0.27066）；**分解尝试**：在交点 `(135.0087,1722.8245)` 拆为 2 个 simple part（area 10856.93/386.12），与 face 312 做 exact 裁剪 → `decomposed_overlap_area=413.4913`，`decomposed_ratio=0.27077`，**exact_evidence_recovered=true**。
  - FTpoly7 `[94,121]`：两面均 self-intersecting（face94 1 crossing edges0/2；face121 1 crossing edges0/5）；分解为 2+2 simple parts → `decomposed_overlap_area=2365.0627`，ratio 0.60814，**exact_evidence_recovered=true**。
- 结论：2 个 quarantine 对的“无法 exact”来自面自交，不是几何不存在；可验证分解能恢复 exact 证据（但按设计仍 quarantine，不降低门槛）。是否允许用分解结果进入 BF 属于**待评审策略**。

## E3 — R3/R4/R5 完整审计

### R3 全量（**无每例上限**，`e3-r3-full-validation.json` + `e3-r3-anomalies.jsonl`）
- **总检查 1,427,564 条 CF 项**（逐例 checked==expected 全部 33 例成立）
- 关系分布：`positive-area-overlap 1,207,791` · `ambiguous 199,443` · `degenerate-contact 16,139` · `disjoint 3,329` · `boundary-touch 139` · `zero-area-face 723`
- 非 positive 异常全部写入 `e3-r3-anomalies.jsonl`（每行 file/cell/face/relation/proof/ratio/face_validity/cell_validity）。

### R4 coverage gap（**72 个**，`e3-r4-gap-audit.json`）
- 分布：`Origami_flat_crane 69` · `Polygami 2` · `FTpoly7 1`
- 分类：
  - `cell_covers_point_but_CF_misses_one_face`: **38**
  - `new_exact_positive_missed_by_legacy_and_no_cell (candidate omission?)`: **34**
- 全部 72 对 `in_BF_BFS=false` 且 `in_CF2=false`（即 legacy BF 与 CF2 都没有）；**B1 的 8 对不在 R4 gaps 中**（它们有共享 cell）；R4 中存在**34 个新的 exact-positive pair 是 legacy BF/CF2 都漏且无任何 cell 覆盖**，这是新的漏建候选（主要 `flat_crane`）。

### R5 对偶异常（**1532 个**，`e3-r5-duality-audit.json` 全量列表）
- 每条例外含：seg/SP/SE/SC、CF_XOR_diff、SF_map、相邻 cell 面积/health/CF_card、涉及面 health（validity/iso/area/self-intersections）、涉及面对两 cell 的几何关系、分类标签。
- 多标签分类计数（一例可多标签）：
  `segment_near_collinear_at_vertex 1462` · `small_adjacent_cell 1220` · `invalid_face_health 977` · `self_intersect_face 771` · `SE_len>1 354` · `invalid_adjacent_cell_health 46` · **`unexplained 40`**
- 结论：绝大多数（1492/1532）至少有一个可解释标签；**40 条 unexplained 仍需追查**（不可当作已关闭）。

## E4 — 约束 missing pair 归因

`e4-constraint-missing-attribution.json` + `e4-missing-attribution.jsonl`（逐条 JSONL）。

### ExF（missing refs **124,474**；constraints with missing 见 premise-status 口径）
**pair 级归因（按 legacy type；合计=124,474）**
| pair attribution | type1 | type2 |
|---|---:|---:|
| 1 geometry disjoint | 855 | 144 |
| 2 degenerate contact | 3,188 | 2,938 |
| 3 boundary touch | 35 | 20 |
| 4 ambiguous | 97,130 | 16,477 |
| zero-area-face（额外类别） | 1,465 | 2,222 |
| 5 positive+invalid health / 6 BI omission | 0 | 0 |

**constraint 前提（constraint-level；有 missing 的约束）**
| legacy type | invalid | valid | needs-review |
|---|---:|---:|---:|
| 1 | 53,207 | 12,621 | 1,213 |
| 2 | 1,260 | 7,377 | 6,111 |

**primary（pair+premise 合成；按 ref）**
- type1: `7_premise_invalid` 75,831 · `8_premise_valid_variable_domain_insufficient` 26,842
- type2: `8_...` 20,187 · `7_...` 1,614
- 说明：1–4 为 pair 级几何归因（提供单独计数）；5/6 本次为 0；7 为约束自身前提不成立；8 为约束前提成立但新变量域无法表达（主要来自 ambiguous/health 隔离/pair 不在新 BI）。

### ExE（missing refs **3,323**）
- pair 归因：type0（41,257 约束）missing refs 2,259：boundary 65 / ambiguous 1701 / `other:self` 17 / degenerate 42 / zero-area 434；type1 923：amb 365 / deg 128 / boundary 55 / zero-area 308 / self 67；type2 141：amb 63 / deg 9 / boundary 2 / zero-area 51 / self 16。
- premise（有 missing 的约束）：type0 valid 593 / invalid 37；type1 valid 443 / invalid 122；type2 valid 104 / invalid 19。
- primary：type0 `7:114` / `8:2145`；type1 `7:203` / `8:720`；type2 `7:21` / `8:120`。
- 注意：`other:self` 是因为非唯一四元组导致同一 face id 出现在 pair；ExE 176 个 non-unique quads 需评审。

## E5 — Transitivity 语义与性能验证

`e5-transitivity-equivalence.json` + `e5-performance.json`：
- **小型案例全量**（8 例，共 133 变量全部逐项比较 lazy vs brute-force over all CF cells）：**0 mismatch**。
- **大型案例分块**（honeycombKiri 37,950 / 6ptHypar 21,894 / FTpoly7 16,383；各分 8 块，每块抽样 ~26 变量，共 208 抽样/例）：**0 mismatch**（对照用 FC[f1] 扫描的独立参考实现）。
- **cache limit 64 / 1024 / 10000**（honeycombKiri）：展开总数均 10,398,300，checksum 相同（sum 1,429,766,250, xor 0），ms 310/417/436；cache_size_at_end 受 limit 限制 → 逻辑结果不受 cache 影响。
- **CC pruning**：小样本测试中 `Bases_pinwheelBase` raw 48 → reduced 0，removed 48 全部满足 CC 规则，subset_mismatch 0；其余 3 个小例 0 removed。说明 CC 仅是合法子集过滤（当前样本）。
- **resource cap**：honeycombKiri pair [0,1] 真值 274，cap=10 → `truncated:true, error:'complexity_exceeded: 274 > 10'` 显式报告（未静默截断）。
- 性能：honeycombKiri limit 1024 展开 10,398,300 条流式、ms 391、cache 1024；6ptHypar 1,100,233 条 / 2757ms；FTpoly7 1,203,421 条 / 3657ms（均无全局物化，cache 受控）。

## 验收门槛（`acceptance-gates.json`，8/8 pass）

1. Shadow BF 不以接近旧 BF 为目标（E1 三阈值 133,034/132,509/132,122，未做目标匹配）
2. missing pair 未归零（ExF 124,474 / ExE 3,323 全部归因）
3. ambiguous 保留：ExF pair_attr `4_ambiguous` 共 **113,607** 条引用（1/2 型 97,130 + 16,477），未强行归类
4. B1 8 对：6 exact BF + 2 quarantine（均有 reason；分解 2/2 恢复 exact 证据）
5. R3 全量 1,427,564 项（逐例 checked==expected）；R4 72 全量列表；R5 1532 全量列表
6. 约束按类型：ExF type1/2 与 ExE type0/1/2 分别统计，未统一 proper-crossing
7. lazy transitivity：小例全量 0 mismatch、大例分块 0 mismatch、cache 变化结果一致、CC subset 0 mismatch、resource cap 显式
8. `git status -- src` clean（生产未变）

## 三项判断（按要求明确给出）

1. **Shadow Architecture 是否可以冻结接口契约？**
   **可以冻结“接口/schema/枚举/证据等级”层（G/C/V/R 分离、FaceRelation/EdgeFaceRelation 枚举、proof=exact|sampling-estimate|inconclusive、ambiguous 一等、quarantine/provenance 字段），但当前不能冻结“数值阈值与策略”**：
   - FaceHealth sliver 阈值存在 E1 所证敏感性（1e-5 放入 Polygami 33 对；1e-3 误伤疑似合法细长面 shell6 f958）；
   - 40 条 R5 unexplained、72 条 R4 gaps（含 34 条新的 exact-positive 无 cell 漏建）、124k/3.3k missing pair 归因仍待评审；
   - 自交面是否允许“分解后进入 BF”未有生产策略（E2 只证明分解可恢复 exact 证据）。
2. **是否具备进入独立集成测试阶段的条件？**
   **具备（有条件）**：影子 Oracle、阈值扫描、R3 全量、R4/R5、约束归因、lazy transitivity 均可运行、可复算、有 provenance；可进入独立集成测试/影子回归。但建议把 R4 72、R5 40 unexplained、Polygami 阈値策略、strict-inside 语义、self-intersect 分解策略列为**已知未决项（expected-fail/已知缺口）**，不作为测试通过标准。
3. **是否仍存在阻止生产重构的关键未决问题？**
   **是，至少五项**：① FaceHealth 阈值/“合法细长面 vs 退化面”判别未定（E1）；② R4 72（含 34 新 exact-positive 无 cell 漏建）与 R5 40 unexplained 未闭环；③ 新变量域与旧约束体系的兼容：ExF missing 124,474、ExE 3,323（大比例来自 ambiguous/health 隔离及 premise invalid），需先定约束前提语义（strict-inside/boundary-contact）；④ self-intersect 面策略（E2 分解是否可合并入 BF）；⑤ transitivity 虽 lazy 等价（小例/分块样本），但未对全部 19.4M 三元组做全量等价证明、也未见 CC 在大规模上的完整影响。以上未决前**不应进入生产替换**。

## 证据等级
- 已验证事实：E1 阈值计数/逐面 JSONL、E2 逐对几何/分解、E3 R3 1,427,564 全量计数、R4 72 全量、R5 1532 全量、E4 归因计数/JSONL、E5 小例全量/大例分块/cache/CC/resource cap 数值。
- 架构建议：接口枚举/proof 分级/quarantine/provenance 可冻结；阈值与策略需校准。
- 未验证：阈值最终值、R4/R5 未解释项的原因、strict-inside 的语义合法性、self-intersect 分解能否用于生产、全量 19.4M transitivity 等价性。
