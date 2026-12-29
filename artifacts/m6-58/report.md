# M6-58 两个数据契约的语义审计

## B. constraints 缺失 pair（先做）

生成链：
- `ExF_fill_BT`：`EF[e].length==2` 的边 e（`[f1,f2]`）→ 取 cell 里的 `f3`
- 若 `check_overlap([f1,f2],BI) != 1` → `tortilla_tortilla [f1,f2,f3,f3]`
- `type_F_2_pairs(2) = [[A,C],[B,D]]` → 需要 `(f1,f3)`、`(f2,f3)` 都在 BI 里

实例：
- **edge 138**：EV [82,83]，EF [71,113]；BI 无 (71,113)
- f3 = 112（cell 119 含 112、113；cell 694 含 71、112）
- 缺 pair：**[71,112]**、[112,71]
- FV[71]=[83,82,116,106] · FV[112]=[82,120,85,128] → 只共享顶点 82

未定：face 只共享顶点时 tortilla_tortilla 是否在几何/拓扑语义上成立。

## A. EF 三态契约

| 边类型 | EF 语义 |
|---|---|
| 内部边 | [f1,f2] |
| 单侧边界边 | [f1] |
| 零面边 | 现产出 [undefined]（A1 实验应为 []） |

消费者：472/562 遍历 EF → undefined 进 CF（A0 崩）；642/701 `length!=2` 守卫跳过；833 解构 `[fi,fj]`。
A3（保留边但阻止进 SF_map）未执行。

## 未做

- 84 例回归
- A3
- 未改生产代码
