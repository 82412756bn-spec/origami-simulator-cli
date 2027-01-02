# M6-59-AZ — Finite Source-Segment & Exact Intersection Membership Audit

**最终结论（并存）：**

- `FINITE_SEGMENT_PER_SIDE_BOTH_53_SURV_ONLY_11_NEITHER_22_Z_ONLY_0`
- `ALL_LINE_STRICT_BOTH_45_SURV_ONLY_11_NEITHER_30_Z_ONLY_0`
- `EXACT_X_INSIDE_FINITE_SEGMENTS_PER_SIDE_53_ALL_LINE_45`
- `NO_PRODUCTION_FIX_APPROVED`

## AZ1 — 方法与有限线段定义

使用冻结 AY registry 的 86 条事件，源约束改用原始有限线段 `c.L[line_id] = [a,b]`，而非无限直线。

定义两种有限线段口径：

1. **per-side union（主口径）**：对 left_line_ids / right_line_ids 每一侧，点至少落在其中一条原始有限线段上（垂足 t∈[0,1] 且垂距 < eps）
2. **all-line strict（次口径）**：对 left∪right 的每一条 line id 都满足垂足在线段内且垂距 < eps

同时计算 segment-distance（点到有限线段最近距离）与 exact intersection x 的有限线段归属。

## AZ2 — 有限线段结果

### 主口径 per-side union

| 分类 | 数量 |
|---|---:|
| BOTH_CONFORMANT | **53** |
| SURVIVOR_ONLY_CONFORMANT | **11** |
| Z_ONLY_CONFORMANT | **0** |
| NEITHER_CONFORMANT | **22** |

- segment-distance 口径与 strict 口径完全一致（53/11/0/22）
- survivor per-side conformant：64/86
- z per-side conformant：53/86

### 次口径 all-line strict

| 分类 | 数量 |
|---|---:|
| BOTH_CONFORMANT | **45** |
| SURVIVOR_ONLY_CONFORMANT | **11** |
| Z_ONLY_CONFORMANT | **0** |
| NEITHER_CONFORMANT | **30** |

差异来自 8 个 multi-source-line-id 事件：per-side 下为 BOTH，all-line 下因额外 collinear line 不包含该点而失败。

### Exact intersection x 归属

| 指标 | 结果 |
|---|---:|
| exact x inside all finite segments（per-side） | **53/86** |
| exact x inside all finite segments（all-line） | **45/86** |
| exact x outside per-side | **33** |
| exact x outside all-line | **41** |
| exact x segment-distance < eps（per-side） | 62 |
| exact x segment-distance < eps（all-line） | 54 |

## 关键子集

### 11 SURVIVOR_ONLY events

seq：`10094,10174,10341,10498,10622,11100,11118,11132,11176,11279,18431`

- 11/11 survivor 位于有限线段端点（t≈0，垂距 0）
- 11/11 exact x 与 z 均在有限线段端点之外
- z 到有限线段距离约 **3.6744e-8 > eps**
- 这些事件是端点边界情形，不是 infinite-line 垂距问题

### 22 NEITHER events

- 22/22 exact intersection x 本身就在 finite source segments 之外
- 例如 seq4245：t≈1.6869 / -2.0635，segment distance≈825
- 这些是线段延长线交点；survivor 与 z 都无法满足 finite segment 约束

## AZ4 — 边界

已证明：
- AY 的 86/86 BOTH_CONFORMANT 在有限线段层面**不成立**：per-side 只有 53 BOTH，all-line 45 BOTH
- 0 个 Z_ONLY；11 个 SURVIVOR_ONLY（均为端点情形）；22 个 NEITHER（均为延长线交点）
- exact x 本身只有在 per-side 53 / all-line 45 事件中位于所有有限 source segments 内

未证明：
- survivor/z 语义 winner
- 22 个 extension-intersection 事件应如何从有限线段语义处理
- 11 个 endpoint boundary 事件是否应偏好 survivor
- 生产修复

status：

`FINITE_SEGMENT_PER_SIDE_BOTH_53_SURV_ONLY_11_NEITHER_22_Z_ONLY_0_EXACT_X_INSIDE_53_NO_PRODUCTION_FIX_APPROVED`

## AZ6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AY 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15

**AZ 不批准生产接入或生产修复设计。**
