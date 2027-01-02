# M6-59-C · BF / BI Builder 设计

> 设计评审；不修改生产代码。核心结论来自 M6-59-B：BFS BF 有 8 个真重叠漏建；`CF_2_BF`/CF 有退化/空交集伪重叠；两者都不能直接当真值。

## 1. 变量存在性准则（设计定义）

**定义（建议，待评审）**：`LayerOrderVariable(f1,f2)` 存在当且仅当：
1. `FaceHealth(f1) = valid` 且 `FaceHealth(f2) = valid`；
2. `GeometryOracle.faceRelation(f1,f2).relation == 'positive-area-overlap'`（`proof=exact`、`ratio ≥ positiveThreshold`）；
3. 该 pair 未被规则降级（见 §4）。

不允许以下定义：
- “BFS 版 BF 包含”；（反例 B1 8 对漏建）
- “`CF_2_BF` 包含”；（反例 miyamoto `[71,112]` 退化、shell14 51 对几何 0）
- “两面 share cell”；（反例 Polygami/ shell14）
- “按面积阈值过滤所有小面”；（反例：Polygami tiny-face 是共线退化面；但也不能把合法窄区域一刀切；见 §4）

## 2. 生成流程（不再依赖 BFS 发现次序）

```
候选生成（只负责召回，不决定存在性）
  ├─ 空间 bbox 网格/R-tree 重叠筛选
  ├─ CF/FC 共 cell 作为提示（recall hint）
  └─ 现有 BF/CF_2_BF 作为对照组（仅用于 diff 审计）
        ↓
Geometry Oracle 精确判定（每次带 provenance）
        ↓
BF = { pairs | relation=positive-area-overlap, proof=exact, health valid }
BI = Map<key, index>
BI_quarantine = { ambiguous / degenerate-contact / zero-area-face / self-intersecting / false-positive-CF }
        ↓
Cell/CF 校验（仅做 evidence，不做 gate）
        ↓
BT 约束生成（必须查询 BI；缺 pair 不允许 debugger/静默跳过）
```

**BFS 的定位**：仅允许作为候选召回优化或增量提示，不得决定变量存在性。
**CF 的定位**：提供 `cell_evidence` 与一致性校验；不作为最终成员判定，但可以作为候选来源。
**对照验证**：每次生成同时计算 `BF_geometry`、`BF_BFS`、`BF_CF2` 的 diff 并写入 artifact，不覆盖旧定义。

## 3. 每个 pair 的 provenance 记录（硬要求）

示例（schema 建议，字段名对齐 M6-59-C 要求）：

```json
{
  "pair": [132, 264],
  "geometry": {
    "relation": "positive-area-overlap",
    "overlap_ratio": 0.0070559666404095564,
    "intersection_area": 0.9571254175280046,
    "area_a": 401.8027, "area_b": 135.6477,
    "method": "convex-clip", "proof": "exact",
    "eps_rel_list": [1e-4,1e-3,1e-2,1e-1],
    "thresholds": {"positiveRel": 1e-4, "degenerateRel": 1e-5}
  },
  "face_health": {"a": "valid", "b": "valid"},
  "cell_evidence": [8797, 11031, 14011, 16884],
  "cell_consistency": {"positive_area_cells": 4, "geometry_false_positive_cells": 0},
  "variable_source": "geometry-oracle",
  "validation": "passed",
  "quarantine_reason": null
}
```
每个 pair 必须有：`geometry`、`face_health`、`cell_evidence`（如有）、`variable_source`、`validation`、`quarantine_reason`（如无则不出现或 null）。禁止的无来源 pair 只能停在 `BI_quarantine` 且带原因。

## 4. 特殊类别处理（不强行归类）

| 情况 | 处理 | 依据/反例 |
|---|---|---|
| `positive-area-overlap` & 两面 valid | 进核心 `BF`（无论 cell 是否含：无 cell 时同时记 `CF_coverage_gap`） | B1 8 对；Polygami 若是 valid 大面也须进（但其小面退化，按下一行） |
| `degenerate-contact` / `boundary-touch` | **不进 BF**；写 `BI_quarantine`（type=`contact`）；供约束层查证 | miyamoto `[71,112]` ratio 5.36e-6；`CF cell 694` centroid 不在 71 |
| `zero-area-face` / 塌缩面 | 不进 BF；face 标 `orphan/invalid`；相关 pair 进 quarantine | Moosers 23 零面积面、Polygami 121/122/133（等周比 1.45e-5） |
| `self-intersecting` 面 | 不进 BF（或仅 quarantine）；不允许“精确面积”声明 | Moosers 9/23 零面积面自交 |
| `ambiguous`（阈值灰带/方法不一致/采样不一致） | **保留在 BI_quarantine**，不自动 true/false；暴露 `ambiguous_count` | FTpoly7 `[221,285]`（A/B 方法差 1.54e-4）；miyamoto 1e-4 档 ambiguous |
| `CF_2_BF` 含但 geometry 为 disjoint/deg | 记 `CF_pseudo_variable`（不进 BF） | shell14 51 对交集 0；miyamoto 1 对 deg |

**禁止**：用“统一面积阈值过滤所有小面”。FaceHealth 必须区分 `valid 窄面` vs `退化/塌缩/共线/自交`，阈值需最小几何复现校准（M6-59-B 后仍属未验证假设）。

## 5. 保证（设计层面）

- **不漏真重叠**：候选生成覆盖所有 bbox 相交 pair（空间索引），每个候选都进 Geometry Oracle；任何 `positive-area-overlap` 必进 BF 或（若 proof 不 exact）进 quarantine。BFS 漏建不再可能决定存在性。
- **不引入退化伪重叠**：BF 入口要求 `FaceHealth valid` + `positive-area-overlap` + `proof=exact`；`CF_2_BF` 仅作参考集合，diff 写入审计。
- **可追溯**：每个 pair provenance；每个被拒 pair 也记录原因（quarantine record）。
- **可对照**：保留 `BF_BFS` 与 `BF_CF2` 两组 legacy 输出供回归比较（只读场景）。

## 6. 验收反例（对应 counterexample-matrix）
- miyamoto `[71,112]`：in quarantine (`degenerate-contact`)，不在 BF。
- B1 8 对：全部在 BF，provenance `variable_source=geometry-oracle`，`cell_evidence` 有共享 cell。
- 6ptHypar/Moosers/FTpoly7 B1：BF 必须包含；`BF_BFS` 仍可缺（对照保留）。
- Polygami 36 对：不进核心 BF（退化/极小面），进 quarantine + `CF_coverage_gap`/`orphan_face`。
- shell14 51 对：不进 BF（geometry disjoint），记 `CF_pseudo_variable`。
- FTpoly7 `[221,285]`：若 oracle 仍 ambiguous → quarantine；若统一方法后 exact true → 进 BF；两者都要有记录。

## 7. 未验证假设
- `positiveRel=1e-4` 等阈值是否合适；需 M6-59-B 后续最小几何校准。
- 非简单面的 "valid" 判定标准（能否修复/降级）；当前建议 quarantine 为主。
- 空间候选生成在 84 例（F 最高数千）上的性能未基准（设计阶段仅评估）。
