# M6-59-AY — Survivor/Z Geometric Constraint Conformance Audit

**最终结论（并存）：**

- `BOTH_CONFORMANT_86_OF_86_SOURCE_LINE_CONSTRAINT`
- `EXACT_INTERSECTION_PROXIMITY_SPLIT_65_BOTH_11_SURV_10_Z`
- `NO_SURVIVOR_Z_PRIMARY_CONSTRAINT_WINNER`
- `NO_PRODUCTION_FIX_APPROVED`

## AY1 — 方法与源约束

对 86 个 AF 事件，用生产 sweep source context 回放记录每个事件的：

- 源 segment line ids（left/right，2–3 个）
- exact line intersection x（86/86 与 inserted coord 一致）
- 源 segment vertex ids

主约束：点必须在所有源 lines 的 production eps 内（点到无限直线垂直距离）。
次级指标：点到 exact intersection x 的距离。

## AY2 — 结果

| 指标 | 结果 |
|---|---:|
| events | 86 |
| source contexts | 86 |
| exact x == inserted coord | 86/86 |
| source line ids per event | 2 或 3 |
| **主分类 BOTH_CONFORMANT** | **86/86** |
| SURVIVOR_ONLY_CONFORMANT | 0 |
| Z_ONLY_CONFORMANT | 0 |
| NEITHER_CONFORMANT | 0 |
| survivor max line distance | 3.2229107789061895e-9 |
| z max line distance | 4.756309606799522e-9 |
| survivor max line dist / eps | 0.104655 |
| z max line dist / eps | 0.154447 |

**结论：所有 86 个事件中 survivor 与 competing z 都满足原始 source-line 约束（两者到所有源线的最大距离均远小于 eps），主分类全部为 BOTH_CONFORMANT。**

次级 exact-x proximity：

| 分类 | 数量 |
|---|---:|
| BOTH within eps | 65 |
| SURVIVOR_ONLY | 11 |
| Z_ONLY | 10 |
| NEITHER | 0 |

- closer to exact x：survivor 47 / z 39
- line distance smaller：survivor 55 / z 31
- survivor exact-x max：3.598172715660254e-8；z max：3.428762660064556e-8
- exact x > eps：survivor 10 events，z 11 events

这显示 exact-intersection proximity 是混合分裂，不能作为单一 winner 判据；主 source-line constraint 无 winner。

## AY4 — 边界

已证明：
- 86/86 BOTH_CONFORMANT（source-line constraint）
- 没有 SURVIVOR_ONLY_CONFORMANT / Z_ONLY_CONFORMANT
- exact-x proximity 分类 65/11/10，closer split 47/39

未证明：
- survivor 与 z 哪个语义正确
- exact-x split 是否具有额外语义
- canonical/topological identity 或 survivor policy
- 生产输出损坏或生产修复

status：

`BOTH_CONFORMANT_86_OF_86_SOURCE_LINE_CONSTRAINT_NO_SURVIVOR_Z_WINNER_NO_PRODUCTION_FIX_APPROVED`

## AY6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AX 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 14/14

**AY 不批准生产接入或生产修复设计。**
