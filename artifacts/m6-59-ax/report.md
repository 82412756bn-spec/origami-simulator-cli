# M6-59-AX — Cell Geometry Predicate Margin & Robustness Audit

**最终结论（并存）：**

- `CONVEX_FLIP_EXACT_TURN_SIGN_CHANGE_2_OF_143_TURNS`
- `PRODUCTION_DOUBLE_MATCHES_EXACT_SIGN_ALL_143_TURNS`
- `CONVEX_FLIP_NOT_THRESHOLD_ONLY_BUT_THRESHOLD_SENSITIVE`
- `NO_PRODUCTION_FIX_APPROVED`

## AX1 — 方法与精确谓词

- 群体：33 cell-runs（11 AV runs × 3 cells）共 **143** 个 turn
- production 谓词：`oracle.isConvex`（oracle.js:41-49）使用 `orient > 1e-12 / < -1e-12`
- exact 谓词：IEEE-754 双精度解码为 BigInt 精确有理数，计算 orient 的精确符号
- normalized margin：`orient / (|edge_prev| * |edge_next|)`

## AX2 — 两个 convex flip 的裁决

- exact sign flips：**2/143**
- production threshold sign flips：**2/143**
- convex flips：production **2** / exact **2**
- exact 与 double 符号不一致：**0/143**

两个 flip 都是：

- cell **9319**，pos **4**，vertex **1959**
- seq **2746**、**4334**

具体 turn：

| 量 | baseline | candidate |
|---|---:|---:|
| double orient | **-4.4257766119047777e-10** | **+2.4343157130700660e-11** |
| exact sign | **-1** | **+1** |
| normalized sin | -7.114095664684917e-4 | +3.91127918508665e-5 |
| production sign | - | + |
| convex result | false | true |

因此这两个 convex flip 是**真实 exact turn sign change**，不是单纯 floating sign noise，也不是 production threshold=1e-12 下的 threshold-only artifact。

但该 turn 接近共线：

- 阈值若提高到 **4.5e-10**，baseline 与 candidate 都变 convex true，flip 消失
- 在阈值 **4e-10** 时仍保持 baseline false / candidate true
- production 阈值 **1e-12** 下，candidate |orient|=2.43e-11 ≈ 24.3× threshold，baseline 4.43e-10

所以结论是：**真实符号翻转 + 阈值敏感边界**。

## AX4 — 其它 margin

| cell | min | baseline orient | min | candidate orient |
|---|---:|---:|
| 9319 | 4.4258e-10 | 2.4343e-11 |
| 10470 | **4.6485e-12** | **4.6444e-12** |
| 11144 | 2.0046e-6 | 2.0046e-6 |

cell 10470 有一个 turn 仅约 **4.6× production threshold**（但 exact sign 未翻转，double 与 exact 一致），说明谓词 margin 仍在数值上较脆弱。cell 11144 的 margin 相对大。

## AX5 — 边界

已证明：
- 2/143 turn 的 exact orient sign 翻转，对应两个 convex false→true
- production double orient 在全部 143 turns 上与 exact sign 一致
- exact convex 与 production isConvex 在全部 33 cell-runs 上翻转判定一致
- 两 flip 在 production 阈值下不是 threshold-only；但阈值提高到约 4.5e-10 时会消失

未证明：
- candidate survivor/z 语义正确性
- 是否应更改阈值（阈值契约是独立政策决定）
- 生产输出损坏或生产修复

status：

`CONVEX_FLIP_EXACT_TURN_SIGN_CHANGE_2_OF_143_TURNS_NOT_THRESHOLD_ONLY_THRESHOLD_SENSITIVE_NO_PRODUCTION_FIX_APPROVED`

## AX6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AW 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15

**AX 不批准生产接入或生产修复设计。**
