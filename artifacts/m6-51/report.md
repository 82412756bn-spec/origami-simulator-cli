# M6-51 重复边与缺失 pair 因果验证（诊断）

## A. 重复边来源（miyamotoTower，各阶段）

| 阶段 | E | 重复边对 |
|---|---:|---|
| original | 272 | 17_18 |
| afterCrossings | 288 | 17_18 |
| afterTSplits | 292 | **15_59 · 17_18 · 27_122** |
| normalizeFaces | 292 | 15_59 · 17_18 · 27_122 |
| rebuildFaces | 289 | **15_57 · 17_18 · 27_119** |

- 17_18 在原始 FOLD 里就是重复边
- 15_59 / 27_122 在 `splitEdgesAtVertices`（T-split）之后出现
- rebuildFaces 的 `_pruneDangling` 重编号 → 15_59→15_57、27_122→27_119

## B. EF 语义测试（设计，未写代码）

见 ef-semantic-tests.json：内部边（2 面）、单侧边界边（1 面）、无面悬挂边（应为 []，现为 [undefined]）、平行边各自语义、undefined 检测。

## C. 缺失 pair (71,112)

- type=2 tortilla_tortilla；缺 [71,112]（F=[71,113,112,112]）与 [112,71]（F=[112,46,71,71]）
- FV[71]=[83,82,116,106] · FV[112]=[82,120,85,128] · FV[113]=[82,83,129,120] · FV[46]=[128,113,116,82]
- 71 与 112 **只共享顶点 82，不共享边** → BF 无 (71,112) 对 → BI.get undefined → 崩
- 跳过 2 条后 BF_BI_EF_SE_CF_SC_2_BT 可完成

## D. 未做

- 未把 ef/constraints 测试落成真正的单测（仅设计）
- 未修生产代码
