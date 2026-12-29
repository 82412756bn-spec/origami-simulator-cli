# M6-57 零面边 EF 对照 + constraints 第二层定位

## A. 零面边对照（rebuildFaces 结果 V140 E289 F147）

| 实验 | 操作 | 结果 |
|---|---|---|
| A0 | 原始 EF（3 条 [undefined]） | cell: reading 'push'（conversion.js:538） |
| A1 | [undefined] → [] | cell PASS → constraints: reading '2' |
| A2 | 删零面边（= 去重全部 3 对，E 286） | cell PASS → constraints: reading '2' |
| A3 | 保留边但阻止进 SF_map | 未执行（效果等同 A1） |

→ cell crash 直接来自 EF 的 [undefined]（零面边的表示），与边本身无关

## B. 第二层 constraints 崩

- 位置：conversion.js:624 `BT[i][type].push(...)`（add_constraint，来自 ExF_fill_BT）
- 缺失 pair：`[71,112]`（F=[71,113,112,112]）· `[112,71]`（F=[112,46,71,71]）
- **与 M6-50 相同**；跳过这两条 constraint 后 BT 可完成（非修复）
- 面 71 与 112 只共享顶点 82，无公共边 → BF/BI 不含该 pair

## C. 重复边（保留为诊断线，未去重）

| 边对 | EF | 来源 |
|---|---|---|
| 15_57(=15_59) | [null] + [39,20] | splitEdgesAtVertices 双向（近重复顶点 15/59，5e-3） |
| 17_18 | [null] + [24,38] | original |
| 27_119(=27_122) | [null] + [35,25] | after splitEdgesAtVertices |
