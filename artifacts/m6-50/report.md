# M6-50 无界面边数据契约与 constraints 崩溃诊断

## A. 三条边追踪（rebuildFaces 后）

| 边对 | EF（idx 低的） | EF（idx 高的） |
|---|---|---|
| 17-18 | [null]（idx 9） | [24,38]（idx 191） |
| 27-119 | [null]（idx 21） | [35,25]（idx 193） |
| 15-57 | [null]（idx 32） | [39,20]（idx 57） |

**rebuildFaces 后这三对端点各出现两条平行边**：一条无界面（EF=[undefined]），一条有面。

## B. EF 契约

- EF 生产者 `EV_FV_2_EF_FE`：`EF[i]=[F[c]]`，当 F[0]、F[1] 都 undefined → `[undefined]`（不是 `[]`）
- 消费者：
  - line 472 / 562：`for (const f of EF[ei])` → undefined 进入 SF_map → CF → FC[undefined].push 崩（cell）
  - line 642 / 701：`EF[e].length != 2` → 跳过 0/1 面边（不崩）
  - line 833：`const [fi, fj] = EF[ei]`（假设 2 面边）
- 三种边语义：内部边 len 2 · 单侧边界边 len 1 · **零面悬挂边 EF=[undefined]**

## C. constraints 崩塌（清 EF 后的第二层）

- `conversion.js:624  BT[i][type].push(...)`，`i = BI.get(encode(pair))` = undefined
- type=2（tortilla_tortilla）
- 缺的 pair：`[71,112]`（F=[71,113,112,112]）· `[112,71]`（F=[112,46,71,71]）
- 即 BF/BI 中没有 (71,112) 这个重叠对
- 跳过这两条后 `BF_BI_EF_SE_CF_SC_2_BT` 可跑完（BT ok with skip）

## 结论

尚未做生产修复；有两层契约问题：
1. EF 的「零面边」表示成 `[undefined]` → 下游把它当面 ID → cell 崩
2. 去掉 undefined 后 → constraints 引用 BI 里不存在的 pair (71,112) → 崩

产品：edge-face-trace.json / ef-contract-audit.json / constraints-crash-trace.json / report.md
