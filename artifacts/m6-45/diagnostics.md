# M6-45 诊断（只读）：84 例面覆盖 + pinch walk

输入：M6-44 修复后的转换结果 `/tmp/fix84/*.fold`（84 例）

## 1. vf-undefined 62 例的成因拆分

| 类别 | 例数 |
|---|---:|
| 未覆盖顶点 > 0（面覆盖不全） | 45（其中 44 有 deg-1 未覆盖顶点） |
| 未覆盖 0 但 Vf 遍历 undef > 0（面图不连通） | 13 |
| undefVf == 0 但仍报 vf-undefined（后续阶段所致） | 4（curvedcrease2 / miyamotoTower / polygamiCross / langWedgeDoubleFaced） |

- vf-undefined 中 26/62 有「无面分量」（components_no_face>0）；42/62 有多个连通分量
- 未覆盖顶点度数（vf-undefined 聚合）：deg1 2579 · deg3 93 · deg2 70 · deg4 5
- 全 84 例 components_no_face 总数 746；有 components_no_face 的文件 34

## 2. Pinch walk 诊断

- 退化面 1833 个（31 文件），重复顶点实例 20688
- 其中「至少含 1 个割点重复顶点」的面：**503 / 1833**
- 可分解为简单环（decomposable）的面：**429 / 1833**
- 每面重复顶点数分布：1 个 646 · 2 个 322 · 4 个 105 · 6 个 73 · 5 个 67

## 3. 交叉矩阵

| vf-undefined | pinch | layer-order ok | 文件数 |
|---|---:|---:|---:|
| 是 | 是 | 否 | 27 |
| 是 | 否 | 否 | 35 |
| 否 | 是 | 否 | 3 |
| 否 | 是 | 是 | 1 |
| 否 | 否 | 是 | 12 |
| 否 | 否 | 否 | 6 |

## 4. 回答

- **62 个 vf-undefined**：45 是面覆盖不全（44 个带 deg-1 悬挂未覆盖点）；13 是面图不连通（未覆盖 0 但 Vf 遍历失败）；4 是 undefVf=0 但后续阶段报 vf-undefined。
- **1833 个退化面中**：503 个确认含割点（pinch walk，可追溯到 repeated vertex 是 articulation point）；429 个能分解为简单环。其余是重复边/重复路径类（未达到「割点」判定），不能仅凭「重复顶点」就说都是割点造成。
