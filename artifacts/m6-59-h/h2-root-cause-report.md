# H2 — 8 个 Incomplete 根因复现报告

> 复现基线：`artifacts/m6-59-g/g5-shadow-solver-regression.json`（8 个 `incomplete`），只读生产源码/数据。产物：`h2-incomplete-case-audit.json`、`h2-transitivity-missing-pairs.jsonl`、`h2-all-33-case-scan.json`。

## 1. 结论（先看）

- **8/8 incomplete 均为同一根因**：`production transitivity` 生成的 `[f1,f2,f3]` 三元组中，部分 pair 不在 shadow `core_BF`/`BI` 中；`SOLVER.infer` 取 `BA[BI.get(pair)]` 得 `undefined`，查 `CON.implied[3]` 得 `I=undefined`，`initial_assignment` 执行 `for (const [i_,a_] of I)` 抛 `TypeError: I is not iterable`。
- 8/8 都成功复现同一错误信息 `I is not iterable`；8/8 均找到缺失 pair；缺失 pair 的 G/C/V 状态全部是 `quarantine`（relation: ambiguous / degenerate-contact / disjoint / boundary-touch / zero-area-face），**没有任何 pending**。
- 分类：`B/C/D: variable-domain incompatible + transitivity missing pair`（8/8）；不是 solver 实现 bug 单独导致，而是 production BI 输入契约与 Shadow BI 变量准入不兼容（B/C），缺失 pair 属于被当前准入政策排除的几何/健康类别（D）。
- 33 例全扫（raw FC∩CF，不应用 CC 剪枝）：**16/33 例存在潜在缺失 pair，17/33 没有**；G 的 8 个 incomplete 只是这 16 中的 8 个（其余 8 例因 complexity_exceeded/no_constraints 等未触发 solver 路径或 CC 剪枝后未进入）。

## 2. 8 个 Incomplete 逐例

| 案例 | core_BF | legacy BI | transitivity triples (CC 后) | 缺失唯一 pair | 缺失 pair 关系/状态 | 错误 |
|---|---:|---:|---:|---:|---|---|
| Curved_curvedcrease2 | 231 | 268 | 593 | 26 | quarantine: ambiguous 26 | I is not iterable |
| Curved_shell6 | 1,154 | 1,796 | 3,496 | 516 | quarantine: ambiguous 275, degenerate 241 | I is not iterable |
| Kirigami_miyamotoTower | 976 | 1,244 | 7,452 | 264 | quarantine: ambiguous 211, degenerate 53 | I is not iterable |
| Origami_flat_crane | 1,151 | 1,423 | 33,988 | 272 | quarantine: degenerate 37, disjoint 227, boundary 8 | I is not iterable |
| Polygami_polygamiCross | 2,052 | 2,485 | 52,622 | 413 | quarantine: ambiguous 383, zero-area 30 | I is not iterable |
| Popup_castlePopup | 1,489 | 2,613 | 14,371 | 963 | quarantine: zero-area 11, ambiguous 942, degenerate 10 | I is not iterable |
| Popup_popupSimple | 1,189 | 1,884 | 59,060 | 626 | quarantine: zero-area 92, ambiguous 534 | I is not iterable |
| Tessellations_langOvalTessellation | 976 | 3,151 | 23,265 | 1,548 | quarantine: ambiguous 1503, degenerate 45 | I is not iterable |

（`h2-transitivity-missing-pairs.jsonl` 含逐 pair 的 occurrence_count / variable_samples / status / relation / proof / reason。）

## 3. 33 例全扫（潜在不匹配，未触发异常也算）

- 扫描口径：shadow core_BF 变量、raw FC/CF 三方三元组（不含 CC 剪枝）→ 对 `[f1,f2,f3]` 检查 `[f1,f2],[f2,f3],[f3,f1]` 是否在 core BI。
- 结果：**16 例有潜在缺失 pair**（Curved_curvedcrease2, Curved_shell6, miyamotoTower, 6ptHypar-anti, Moosers, flat_crane, hypar, Polygami, castlePopup, geometricPopup, popupSimple, FTpoly7, langOval, langWedgeDoubleFaced, miura-ori, miura_sharpangle）；**17 例无**。
- G incomplete 8 例是其中子集；另 8 例（6ptHypar/Moosers/hypar/geometricPopup/FTpoly7/wedge/miura-ori/sharpangle）在 G 中因 `complexity_exceeded`（预算）等未走 solver，但扫描显示同样存在潜在缺失 pair —— 说明该契约问题不止于 8 个 incomplete，扩大 budget 后也会遇到。
- 无潜在缺失的 17 例：小图/约束少/无共享三方 cell。

## 4. 分类与边界
- 8/8 不是 A（数据结构损坏）：BF/BI/BT/FC/CF 结构本身可读、数组关系互反；问题是域成员不完整。
- 8/8 是 **B**（production BI 输入契约 = 要求 FC/CF 产生的全部 pair 在 BI；Shadow BI 只含 core_BF）、**C**（transitivity 三元组前提需要 3 个 pair 全在 BI）、并含 **D**（缺失 pair 是当前准入政策排除的合法几何/健康边缘：ambiguous/degenerate/boundary/zero）。
- **禁止的“修复”**：把 pending/quarantine 填回 BI 以消除 incomplete；本阶段只记录，不改。
