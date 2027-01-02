# M6-59-A — 84 例折叠态几何退化与 CF/ExF 一致性普查

> 阶段：M6-59-A（只读；未改 `src/`；未过滤 sliver；未吸附近共线；未改 CF/BF/BI/EF；未跳过 ExF；未动 baseline）
> 复现：`node artifacts/m6-59-a/repro-m6-59a.js`（输入语料 `/tmp/fix84`，84 个 `.fold`）
> 产物：`corpus-summary.json` · `per-case-metrics.json` · `degenerate-cases.json` · `cf-duality-violations.json` · `exf-geometry-audit.json`

## 0. 口径与限制（先读）

- **管线与 M6-58-B 完全一致**（rebuild path）：
  `normalizeFaces → rebuildFaces → IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE('fold', side=true) → EF_sanitized（把 `[undefined]` 等零面边过滤为 `[]`，=M6-57 A1 等价）→ V_FV_EV_EA_2_Vf_Ff → L_2_V_EV_EL → V_EV_2_VV_FV → EV_FV_2_EF_FE → EF_FV_P_SP_SE_CP_SC_2_CF_FC → EF_SP_SE_CP_CF_2_BF / CF_2_BF`
- **漏斗很重要**：84 例中只有 **33 例**走到 cell/CF 阶段（见 §1）；所有 CF 对偶 / BFS / ExF 统计的分母是这 33 例（33 例合计 `FV=6156, cells=68049, BF=161220, ExF 约束=223385, 双 cell segment=136099`）。**不得把这 33 例的比例外推到剩余 51 例**（那些在前置阶段失败）。
- 判据与 M6-58-B 一致并保留 eps 敏感性：`EPS_LIST=[1e-4,1e-3,1e-2,1e-1]`；`TRUE_REL=1e-4`、`DEG_REL=1e-5`；近共线用 `sin(angle)` 阈值；端点接触用点-段距离阈值。
- 上下文组（direct path，不重建）一并记录在 `corpus-summary.json -> funnel.direct_path_stage_counts`：`ok 12 / vf-undefined 68 / error 2 / no-faces 1 / precision-fail 1`。
- 限制：`sliver` 用 `cell area / bbox area` 与 `cell area / median cell area` 两种相对量分别计数；bbox 相对阈值在密集镶嵌中会把正常小格也算进去（33 例 cells 的 bbox 相对面积分布见 `per-case-metrics.json -> sliver.rel_bbox_quantiles`），**本文不把该阈值当“无效 cell”结论**。

## 1. 84 例漏斗（B1–B2）

| 阶段（rebuild path） | 例数 |
|---|---:|
| `ok`（到 CF/FC） | **33** |
| `vf-undefined` | 38 |
| `precision-fail`（`L_2_V_EV_EL` 返回空） | 10 |
| `import-error` | 3 |

文件清单：`corpus-summary.json -> stage_file_lists`（每例阶段也在 `per-case-metrics.json`）。

> 另：direct path 仅 12 例 `ok`；所以后续所有 CF/ExF 统计只覆盖 "能走到 cell 的 33 例"。

33 例中 **27 例至少带一个异常标记**（`degenerate-cases.json`），**6 例无标记**（均为极小图：squareBase/honeycombKiri/cubeunwrapping/brochurefold/mapfold/simpleVertex）。
标记分布（一例可多标）：

| flag | 例数 |
|---|---:|
| near-collinear-at-vertex (sin≤1e-3) | 27 |
| sliver-cell（列表 rel_bbox<1e-5；rel_bbox<1e-6 同样是 19 例，描述性） | 19 |
| self-intersecting-faces | 15 |
| endpoint-contact (1e-3) | 14 |
| cf-duality-violation | 14 |
| bfs-path-dependence | 10 |
| exf-missing-pair | 7 |
| bf-missed-true-overlap | 3 |

## 2. 总体指标（33 个 CF-reachable 样本汇总）

| 指标 | 数值 |
|---|---:|
| 折叠态自交面 | 422 个，分布于 **15/33** 例 |
| 绝对零面积面（≤1e-12） | 31 个（4 例）；相对 tiny 面（≤1e-10·bboxArea） | 467 个（10 例） |
| 双 cell segment | 136,099 |
| `CF[c1]ΔCF[c2] ≠ SF_map` 违例 | **1,532**（1.13%），分布于 **14/33** 例 |
| 总 cells | 68,049 |
| BFS 路径依赖（两个确定性备选起点，取最大） | **10/33** 例有变化；合计 **10,185/68,049 (14.97%)** |
| 近共线（共享顶点、sin≤1e-3） | 128,918 对，27 例 |
| 端点接触（1e-3） | 15,776 个，14 例 |
| ExF 约束总数 | 223,385 |
| ExF 缺失 BF/BI pair 引用 | **2,456** 条（**7** 例）；按唯一 pair 去重后 810 个 |
| BF vs CF_2_BF 差集 | 25 对（4 例）；其中 true-overlap-candidate **8** 对（3 例） |
| ExF 缺失 pair 中真实正面积重叠候选 | 唯一 pair **45** 个（8 个在 BF_cell 内、37 个不在） |

### 2.1 eps 敏感性（所有 ExF 约束的 edge-vs-face 分类）

| eps | proper-crossing | boundary-contact | strict-inside | no-intersection |
|---|---:|---:|---:|---:|
| 1e-4 | 193,622 | 10,333 | 18,636 | 794 |
| 1e-3 | 191,412 | 12,772 | 18,433 | 768 |
| 1e-2 | 183,217 | 21,449 | 18,008 | 711 |
| 1e-1 | 178,888 | 26,387 | 17,478 | 632 |

（`strict-inside` = edge 两端点严格在 f3 内；`boundary-contact` 含端点接触/共线重叠；分类统计在 total=223,385 上互斥求和）

### 2.2 缺失 pair 引用的 edge-vs-face 分类（2,456 条）

| eps | proper-crossing | boundary-contact | strict-inside | no-intersection |
|---|---:|---:|---:|---:|
| 1e-4 | 1,737 | 368 | 332 | 19 |
| 1e-3 | 1,679 | 451 | 307 | 19 |
| 1e-2 | 1,652 | 489 | 296 | 19 |
| 1e-1 | 1,651 | 490 | 296 | 19 |

## 3. 六个重点问题的回答

### Q1：84 例中有多少例出现 CF 对偶违例？
**14 / 33 个 CF-reachable 例**（占全 84 例的 14/84；占能到 CF 的 33 例的 42.4%）；合计 1532/136099 条双 cell segment（1.13%）。
逐例名单/计数见 `per-case-metrics.json -> cf_duality` 与 `cf-duality-violations.json`（含每条违例的 `seg / SP / SE / SC / CF_XOR_diff / SF_map / cell 面积 / self-intersect 归因`）。

### Q2：对偶违例是否集中于自交面、sliver 或近共线边界？
**总体相关，但不是单一因素**：
- 1532 条违例中 **816 条 (53.3%)** 涉及自交面（`involves_self_intersect_face`）；
- **1220 条 (79.6%)** 至少一侧 cell 的面积/bbox < 1e-5；**104 条 (6.8%)** 一侧 cell 面积/median < 1e-3；
- 在 14 个有违例的样本中：14/14 有近共线顶点对（sin≤1e-3），13/14 有 bbox-rel<1e-6 的 sliver，11/14 有自交面，11/14 有端点接触；
- 违例最集中：`Tessellations_FTpoly7` 1091 条（71.3% 全部违例；该例 selfInt=70、BFS 变化 74.8%）、`Moosers` 234、`Curved_shell14` 52、`miura-ori` 33、`geometricPopup` 32、`miura_sharpangle` 23、`6ptHypar-anti` 20、`Polygami` 16、`miyamotoTower` 14。
- 例子：`MiyamotoTower` 14/1553 违例，15 个自交面；`FTpoly7` 1091/22448，70 自交面。
→ 数据支持"自交面/近共线/sliver 与违例强相关"，**不能推出唯一因果**（见 §5 证据等级）。

### Q3：BFS 路径依赖是否普遍存在？
**10/33 例（30.3%）出现 CF 变化**（最大变化口径：两个确定性备选起点 `max_face_card` 与 `max_area` 中取较大者；baseline = cell 0）；合计变化 **10,185 / 68,049 cells (14.97%)**。
变化比例悬殊：
- `Curved_shell14` 1303/1326 (98.3%)；
- `Tessellations_FTpoly7` 8341/11157 (74.8%)；
- `Origami_flat_crane` 12/33 (36.4%)；
- `miura-ori` 58/170 (34.1%)；
- `miura_sharpangle` 385/10287 (3.7%)；
- `miyamotoTower` 29/782 (3.7%)；`Moosers` 22/1976 (1.1%)；其余均 <1%。
每例的两个 seed 明细见 `per-case-metrics.json -> bfs_path_dependence.seeds`。

### Q4：ExF 是否存在把 cell 共现错误解释为 proper crossing 的情况？
**存在，且不是个别样本**。全部 223,385 条 ExF 约束在 eps=1e-3 下：
- proper crossing **191,412 (85.7%)**；
- boundary-contact **12,772 (5.7%)**；
- strict-inside **18,433 (8.2%)**；
- no-intersection **768 (0.34%)**。
即 **31,973 条 (14.3%)** 没有 proper crossing 证据（主要是 boundary-contact / strict-inside / no-intersection）。
代表性高的样本：`Moosers`（21,937 条中 boundary 25.7%）、`FTpoly7`（strict-inside 22.8%、no-intersection 0.9%）、`miyamotoTower`（boundary 5.7% + strict-inside 18.4%）。`Curved_shell14` 的 57 条 ExF 约束中 50 条 no-intersection。

### Q5：缺失 BF/BI pair 是否都能追溯到几何前提不成立？
**不能。** 2,456 条缺失引用中（eps=1e-3）：proper-crossing 1679 (68.4%)、boundary-contact 451 (18.4%)、strict-inside 307 (12.5%)、no-intersection 19 (0.8%)。
按**唯一缺失 pair**（810 个）做几何配对检查：
- `zero-area-face`（至少一侧是零/极小的面） **658**（81.2%）；
- `degenerate-contact` **107**（13.2%）；
- `true-overlap-candidate` **45**（5.6%）。
所以主要是**零面积/极小面**（无法在任何 cell 有正面积共现）与**退化接触**；但仍有 45 个缺失 pair 具备真实正面积重叠证据（下一条）。

### Q6：是否存在真实正面积重叠却被当前 BF 构建流程漏掉的反例？
**存在，两类证据**：
1. **BF vs CF_2_BF 差集**：4 例共 25 对，其中 **8 对是 true-overlap-candidate**（`6ptHypar-anti` 3 对：`[132,264] ratio=0.0071`、`[132,265] 0.0108`、`[159,264] 0.0115`；`Moosers` 3 对：`[51,61] 0.0455`、`[28,312] 0.271`、`[61,312] 0.271`；`FTpoly7` 2 对：`[94,121]`、`[183,221]`）。即 **CF_2_BF 有、BFS 版 BF 没有**——BF 构建的 BFS 首访机制在真实重叠对上漏建。
2. **ExF 缺失 pair 中真实重叠**：唯一 pair **45 个**（87 条引用为 convex-clip，24 条引用为 sampling-128）：
   - **8 个在 BF_cell 内**（即 CF_2_BF 有但 BF=BI 没有）：6ptHypar 3、Moosers 3、FTpoly7 2；
   - **37 个不在 BF_cell 也不在 BF**：Polygami 36 + FTpoly7 1（cell/CF 本身就没把它们放进同一 cell）。
   - 其中 50 条引用的 edge-vs-f3 有 proper crossing（eps=1e-3），61 条没有（但 pair 几何有正面积）。
举例（`corpus-summary.json -> exf_missing_unique_pairs.true_overlap_pairs`）：
- `Origami_6ptHypar-anti`: `[132,264] ratio=7.06e-3`、`[132,265] 1.08e-2`、`[159,264] 1.15e-2`（均 in BF_cell=true）
- `Origami_MoosersTrainRigid-Gardner`: `[51,61] 4.55e-2`、`[28,312] 0.271`、`[61,312] 0.271`（in BF_cell=true）
- `Polygami_polygamiCross`: `[121,5] 0.500`、`[121,11] 1.0`、`[121,13] 1.0` …（in BF_cell=false，共 36 对）
- `Tessellations_FTpoly7`: 3 对（2 在 BF_cell 内，1 不在）。
→ **反例存在，但集中在少数样本**（6ptHypar/Moosers/FTpoly7 的 BF BFS 漏建；Polygami 的 cell/CF 漏建）。`miyamotoTower` 不在反例里（其缺失 pair 均为 degenerate-contact，5.36e-6）。

## 4. 异常样本清单与代表案例

完整机读清单：`degenerate-cases.json`、`per-case-metrics.json`、`cf-duality-violations.json`、`exf-geometry-audit.json`。

### 4.1 代表案例（数值均可在对应 JSON 复算）

| 样本 | FV/cells | dual viol | BFS changed | selfInt | ExF miss | 备注 |
|---|---:|---:|---:|---:|---:|---|
| `Tessellations_FTpoly7` | 309 / 11157 | 1091 / 22448 | 8341/11157 (74.8%) | 70 | 75 (唯一45) | 最严重；BF_diff 18（true 2）；sliver 极多 |
| `Origami_MoosersTrainRigid-Gardner` | 484 / 1976 | 234 / 3781 | 22/1976 | 34 | 2119 (唯一693) | 23 零面积面 → 2011 条 zero-area-face；BF_diff 3 全 true |
| `Curved_shell14` | 1326 / 1326 | 52 / 2645 | 1303/1326 (98.3%) | 0 | 0 | ExF 约束 57 条中 50 条 no-intersection；path 依赖最高 |
| `Origami_6ptHypar-anti` | 338 / 19680 | 20 / 39264 | 7/19680 | 5 | 12 (唯一6) | 6 个缺失 pair 全部 true-overlap，且都在 BF_cell |
| `Polygami_polygamiCross` | 135 / 441 | 16 / 835 | 0 | 13 | 244 (唯一95) | 36 个 true-overlap pair 连 BF_cell 都没有 |
| `Kirigami_miyamotoTower` | 147 / 782 | 14 / 1553 | 29/782 | 15 | 2 | 与 M6-58-B 一致：缺失 pair 为 degenerate-contact (5.36e-6) |
| `Tessellations_miura-ori` | 152 / 170 | 33 / 324 | 58/170 (34.1%) | 2 | 0 | path 依赖 + dual 违例存在但缺 pair 为 0 |
| `Tessellations_miura_sharpangle` | 265 / 10287 | 23 / 20665 | 385/10287 | 71 | 2 (唯一1) | |
| `Popup_geometricPopup` | 354 / 4012 | 32 / 7943 | 21/4012 | 35 | 0 | |
| `Popup_popupSimple` | 72 / 217 | 1 / 409 | 0 | 16 | 0 | 含 4 个零面积面但无 missing pair |

### 4.2 最小化复现入口
```
node artifacts/m6-59-a/repro-m6-59a.js                 # 全量 84
node artifacts/m6-59-a/repro-m6-59a.js --only=FTpoly7  # 单例
```

## 5. 证据等级（对应验收要求）

| 类别 | 内容 |
|---|---|
| **已验证的数值事实（脚本可复算）** | 漏斗 33/38/10/3；33 例 total cells 68049；dual 违例 1532/136099 分布于 14 例；BFS 变化 10185/68049 分布于 10 例；ExF 约束 223385、缺失引用 2456（唯一 pair 810）；缺失 pair 唯一分类 658 zero-area / 107 deg-contact / 45 true-overlap；全部 ExF edge-vs-face 4 档 eps 分类计数；BF vs CF_2_BF 25 对（8 true） |
| **由数据支持的判断** | CF 对偶违例与自交面/近共线/sliver 高度共现（§Q2），但非单因；ExF 约 14.3% 约束没有 proper-crossing 证据；缺失 pair 的主因是零/极小面积面（658/810 唯一 pair），其次是退化和真实重叠两个子类；存在 BF 漏建真实重叠的具体反例（8 对在 CF_2_BF，37 对连 CF 都没有） |
| **尚未验证的推测** | 自交面/近共线是 sliver/违例的**唯一**第一因（无隔离实验）；修 sliver 或改 ExF 判据后崩溃/违例是否消失；51 个前置失败样本（vf-undefined/precision-fail/import-error）内部的 CF/ExF 状态（未跑到该阶段）；`sampling-128` 判出的 24 条 true-overlap 的精度（非凸面无精确裁剪，仅采样交叉验证） |
| **下一阶段待解决** | ① sliver 判定与合法窄区域区分（本轮不做过滤）；② 零面积面/极小面在 CF/ExF/BF 中的契约；③ BF BFS 首访 vs CF_2_BF 的选择与对偶断言；④ ExF“穿越”判据（proper crossing vs strict-inside vs boundary-contact）；⑤ 51 个前置失败样本的归类与 vf 覆盖问题；⑥ 前置失败是否掩盖同一类退化 |

## 6. 回应“底线”（未做的事）
- 未过滤任何小面积 cell；未吸附近共线；未把 `CF XOR == SF_map` 变硬断言；未改 ExF 判据；未改 `src/`、BF/BI、CF、EF；未动 baseline；未提交生产代码。
- 所有分类都保留原始各 eps 数值；`ambiguous` 分类字段保留（本轮测量中该字段落 0，但脚本/JSON 保留判据，未强行归类）。
