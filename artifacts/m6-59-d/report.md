# M6-59-D — Geometry Oracle + BF/BI Shadow Builder（影子实现与差分验证）

> 性质：影子实现/只读生产路径（未改 `src/`；未改 BF/BI/CF/FC/EF/BT/ExF/ExE；未删面/边；未过滤 sliver；未改 baseline；未提交生产代码）。
> 代码：`oracle.js` · `pipeline.js` · `validators.js` · `run-m6-59d.js`
> 产物：`d1-oracle-calibration.json` · `d2-cf-validation.json` · `d3-bf-shadow-diff.json` · `d3-bf-shadow-provenance.jsonl` · `d3-quarantine.jsonl` · `d4-constraint-premise-validation.json` · `d5-corpus-regression.json` · `acceptance-gates.json`

---

## 1. 影子模块结构

| 文件 | 作用 | 与生产隔离 |
|---|---|---|
| `oracle.js` | FaceHealth / FaceRelation / EdgeFaceRelation（exact-first；sampling 只做 estimate；ambiguous 一等） | 独立实现，无 `src/` 写入 |
| `pipeline.js` | 只读加载生产管线（normalize/rebuild/IO/Vf/L_2/CF/FC/BF） | 只调既有函数 |
| `validators.js` | Shadow BF 构建；CF/FC R1–R6；ExF/ExE premise 校验；transitivity lazy | 不改 CF/BF/BT |
| `run-m6-59d.js` | D1–D5 + gates 执行器 | 输出只写 `artifacts/m6-59-d/` |

## 2. D1 — Geometry Oracle 与 `[221,285]` 校准（首要）

### 2.1 `[221,285]`（FTpoly7）
- face 221：简单非凸 6 边形（面积 4810.58）；face 285：凸三角形（面积 89.18，signed negative）
- `oracle.faceRelation`：**`positive-area-overlap`，`proof=exact`，`method=triangulation+clip`**
- `intersection_area = 0.0137754`，`ratio_to_min_area = 1.5447e-4`，`threshold_margin = 1.545`，`threshold_sensitive = true`
- 采样收敛（同一实现，独立交叉验证）：
  | N | 64 | 128 | 256 | 512 | 1024 |
  |---|---:|---:|---:|---:|---:|
  | ratio | 0 | 0 | 1.135e-4 | 1.419e-4 | 1.561e-4 |
  → N=64/128 因 sliver 面积太小全 miss（解释 M6-59-A sampling-64 未列 true）；N=256→1024 单调收敛到 exact 值附近；**exact 与高分辨率采样一致 → 判 exact positive，且明确 `threshold_sensitive`（仅超过 positiveRel 1e-4 的 1.54 倍）**。不是 ambiguous 的几何不确定，而是阈值策略敏感。

### 2.2 其他反例的 Oracle 真值（D1 交叉检查，13 项）
- miyamoto `[71,112]` → `degenerate-contact` exact ratio 5.36e-6（与 M6-58-B 一致）
- 6ptHypar 3 对 → `positive-area-overlap` exact（7.06e-3 / 1.08e-2 / 1.15e-2）
- Moosers：`[51,61]` 4.55e-2 exact；`[61,312]` 0.2708 exact；`[28,312]` → **`ambiguous` sampling-estimate ratio 0.2707（face 28 self-intersecting）**
- FTpoly7：`[183,221]` 4.00e-4 exact；`[94,121]` → **`ambiguous` sampling-estimate ratio 0.6082（两面 self-intersecting）**
- Polygami 121/5、121/11、121/13 → `degenerate-contact`（health: degenerate-sliver）ratio 0.500/1.000/1.000 → 明确不判 normal positive-area-overlap
- （完整列表见 `d1-oracle-calibration.json`）

## 3. D2 — CF/FC Validator（R1–R6）全量结果（33 例）

| 校验 | 结果 |
|---|---|
| R1 `CF↔FC` 互反 | mismatch = **0** |
| R2 CF 内无 undefined/null | bad = **0** |
| R3 CF 项几何对齐（limit 2000/例，共 34,092 项） | positive 28,608 / ambiguous 4,906 / disjoint 168 / boundary-touch 19 / degenerate-contact 253 / zero-area-face 138（**注：R3 每例仅检查前 2000 项，受控上限，非全量**） |
| R4 shadow BF pair 覆盖（有共享 cell） | gap = **72**（须在报告中列为待查） |
| R5 对偶一致性 | 全量违例 **1532**（与 M6-59-A 一致）；类别（invalid-face / self-intersect-face / SE_len>1 / small-adjacent-cell 可重叠） |
| R6 orphan faces | valid-face 且 FC=[] 的计数 = **0**（Polygami 121/122/133 是 degenerate-sliver，走 health 而非 R6） |

- R5 违例没有直接变成硬断言；全部保留归因与样本（`d2-cf-validation.json`）。
- R4 的 72 个 gap 是 shadow geometry true 但 `FC[a]∩FC[b]` 为空的双面（由 B5/corpus 差异产生），需后续人工/算法复核。

## 4. D3 — Shadow BF/BI 与三方差分（BFS / CF_2_BF / Shadow）

33 例汇总（`d5-corpus-regression.json -> aggregate`）：

| 指标 | 数值 |
|---|---:|
| candidate pair（bbox 相交 ∪ CF ∪ legacy BF） | — |
| **Shadow BF (`geometry-oracle`, exact, health valid)** | **132,509** |
| BF_BFS (`EF_SP_SE_CP_CF_2_BF`，生产) | 161,220 |
| BF_CF2 | 161,245 |
| Oracle relation counts（候选内） | positive 132,509 / degenerate-contact 2,313 / boundary-touch 21,071 / disjoint 38,747 / ambiguous 39,593 / zero-area-face 3,069 |
| quarantine 原因（主要） | self-intersecting→ambiguous 37,701；degenerate-sliver→boundary-touch 2,340 / degenerate-contact 1,078 / ambiguous 8；zero-area 3,069；boundary-touch 18,731；degenerate-contact 1,235；CF/BF pseudo（geometry disjoint）408；ambiguous 1,884 |

- **每个 BF pair 的 provenance 在 `d3-bf-shadow-provenance.jsonl`（132,509 行）**：字段 `file,pair,relation,proof,method,ratio,threshold_sensitive,health_a,health_b,candidate_from,source,validation`。
- **每条 quarantine 记录在 `d3-quarantine.jsonl`（66,454 行）**：含 `quarantine_reason`、relation/proof/ratio/health。
- 注意：Shadow BF 明显小于生产 BF（132,509 vs 161,220），主因是 FaceHealth 把 **406 self-intersecting 面 + 411 degenerate-sliver 面 + 31 collapsed-zero-area 面**（共 6156 面中）降级/隔离；这是影子契约的严格版结果，**不是生产改动**，需评审阈值/策略后再决定。

## 5. D4 — 约束前提验证（按类型；33 例）

### ExF（223,385；按 legacy type 与 EdgeFaceRelation；状态互斥+eps-sensitivity flag）
| legacy type | supported-proper-crossing | supported + eps-sensitive | needs-review strict-inside (+eps) | unsupported boundary-contact (+eps) | unsupported no-intersection (+eps) |
|---|---:|---:|---:|---:|---:|
| 1 | 144,226 | 11,725 | 14,227 (+785) | 8,239 (+2,182) | 542 (+136) |
| 2 | 34,662 | 799 | 3,251 (+170) | 2,092 (+259) | 90 (+0) |

- 全部 223,385 ✓，不改生成逻辑；**按类型分别输出，不统一要求 proper crossing**。
- `exf_f1f2_expect_mismatch = 52,274`：按 Oracle 的 f1f2 relation 与 legacy `BI.has(f1,f2)` 判定的 type 不一致（因 shadow BI/健康面域比 legacy 严格）；记录为契约差异，不作为生产改动。
- `exf_missing_required_pair = 124,474`：shadow BI 下需要的 pair 很多不在（大量被 health/quarantine）；说明用影子 V 直接验证现有 ExF 会暴露大量前提/pair 问题；不是修复结果。
- 样本保留在 `d4-constraint-premise-validation.json`。

### ExE（42,536；type0 41,257 / type1 1,115 / type2 164）
- `missing_required_pair = 3,323`（shadow BI 口径）；`non_unique_quads = 176`（与 M6-59-B 相同）；`nonparallel_edges` 计数在 per-case（M6-59-B 全量 250）。
- ExE 前提按“共线边重叠/唯一四元组/面健康”记录，不套用 ExF 的 proper-crossing 规则。

### Transitivity lazy（语义一致 + 规模）
- 33 例合计 `raw_triples_total = 19,406,122`（与 M6-59-B 一致）；sample reference 对比 1345 个变量，**mismatches = 0**。
- `honeycombKiri` benchmark：37,950 变量 × 274 f3 → **10,398,300 条被流式展开**，cache limit 1024（cache_hits=0/misses=37950），**ms=346**，reference sample 50 个变量 0 mismatch；未物化全局三元组（无 10.4M 数组）。

## 6. D5 — 验收门槛（`acceptance-gates.json`，9/9 pass，含需评审的注记）

| gate | pass | 证据 |
|---|---|---|
| 1 B1 8 对 Oracle 识别 | **true** | 6 对 `in_shadow_BF (exact)` + 2 对 `quarantined_recognized_sampling`（`[28,312]` ratio 0.2707，`[94,121]` 0.6082，均因 face self-intersecting）；缺失 0。**若要求 8/8 必须进 shadow BF，则仅 6/8** — 面健康策略需评审 |
| 2 miyamoto `[71,112]` | true | 不在 shadow BF；quarantine `degenerate-contact` exact ratio 5.36e-6；可追溯 |
| 3 shell14 51 个 CF pair 不进 shadow | true | in_shadow=0；quarantine reasons：CF/BF pseudo (geometry disjoint) 42、boundary-touch 7、face-health-invalid degenerate-sliver 2 |
| 4 Polygami 36 对不误判正常 V | true | in_shadow=0；quarantine：33 degenerate-sliver(relation=degenerate-contact) + 3 self-intersecting(relation=ambiguous) |
| 5 ambiguous 保留 | true | oracle ambiguous=39,593；quarantine relation=ambiguous=39,593；不强行归类 |
| 6 provenance | true | BF provenance 132,509 条 + quarantine 66,454 条（JSONL）；字段齐全 |
| 7 约束 premise 按类型 | true | ExF type1/2 分状态表 + ExE type0/1/2 + transitivity；未套用统一 proper-crossing |
| 8 transitivity lazy | true | honeycombKiri 10,398,300 条流式展开；sample 0 mismatch；cache 1024 不物化 |
| 9 生产结果未变 | true | `git status -- src` clean；未改任何生产数据/算法/baseline |

（gates 5 的 ambiguous_quarantined 在重算脚本中按 `relation=ambiguous` 重新计数，与 oracle ambiguous 39,593 一致。）

## 7. 未解决差异 / 需要评审
1. **gates 1 口径**：2 个 B1 对（self-intersecting 面）无法进核心 BF（FaceHealth invalid）→ 目前按“Oracle 已识别（sampling-estimate, ratio ≥ positiveRel）+ quarantine”计 pass；若决策认为必须进 BF，需要改 FaceHealth 策略或增加 pending tier。
2. **FaceHealth 阈值**：`sliverIsoperimetricFloor=1e-4` 标记了 411 个面为 degenerate-sliver（含 Polygami 目标面），可能过严/过宽；未校准。
3. **shadow BF 域缩小**（132,509 vs 161,220）主要来自健康面过滤；shadow ExF missing pair 激增到 124,474；用于生产前必须决定 health 语义及是否保留 degraded-face 变量。
4. **R3 仅限 2000 项/例**（34,092/未知全量）；R4 coverage gap 72 需逐项复核；R5 1532 与历史一致但未分类为合法例外/错误。
5. **`[221,285]`**：exact 判定为 positive（ratio 1.5447e-4，margin 1.54×），但 `threshold_sensitive=true`；需决定阈值策略（或在 V 中标记 threshold-sensitive）。
6. **non-simple 面**（self-intersecting）在 Oracle 目前走 sampling-estimate/ambiguous；无法提供 exact 面积证明；这是证据等级如实标注，不是 bug。
7. **ExF/ExE missing pair 数与 legacy 差**（124,474 / 3,323）是 shadow BI 口径的产物，需与约束语义评审一起决定预期计数。

## 8. 证据等级
- **已验证数值/实现事实**：D1 校准（exact/采样收敛）、D2 R1/R2/R5 全量、D3 shadow BF/quarantine 计数与 provenance 文件、D4 按类型状态与 lazy 0 mismatch/10,398,300 条、gates 9 项输出。
- **架构建议（影子实现体现）**：FaceHealth 先行、exact-first、ambiguous/quarantine 一等、BFS 仅候选、constraint 按类型、lazy transitivity；未在生产启用。
- **未验证假设**：阈值（positiveRel/degenerateRel/sliver iso/eps）未做 M6-59-B 后续最小几何校准；非简单面策略/是否允许进核心 BF；R3/R4 全量语义例外；shadow 域缩小是否可接受。
