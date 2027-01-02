# M6-59-BG — SF Multiplicity Provenance & CP Boundary Occurrence Audit

**最终结论（并存）：**

- `SF_DUP_12_TRACED_6_UNIQUE_PAIRS_DISTINCT_LINES`
- `SF_MULTIPLICITY_IS_REAL_MULTI_INCIDENCE`
- `CP_WEDGES_29_INDEPENDENTLY_SUPPORTED_8_OF_8`
- `NO_PRODUCTION_FIX_APPROVED`

## BG2 — SF Multiplicity 溯源

- identity-level SF duplicate entries：**12**
- unique (SP,face) pairs：**6**
- 12/12 都是 `occurrence_count=2`
- 12/12 来自 **2 个不同 SE line IDs**
- 12/12 每个 contributor 的 `EF[line]` 中目标 face 只出现 1 次
- same-line repeated：**0**
- 分类：全部为 **DISTINCT_LINE_IDS_SAME_FACE_MULTI_INCIDENCE**

按 identity：

- id50：4 条
- id682：4 条
- id62：2 条
- id7628：2 条

唯一 (SP,face) pair：

- SP 17403：faces 61,46,64,45
- SP 22225：faces 58,48

每个 pair 的两个 contributor line id：

- 17403 face61：56,58
- 17403 face46：56,160
- 17403 face64：60,62
- 17403 face45：60,154
- 22225 face58：73,77
- 22225 face48：73,78

结论：12 条重复不是同一 line/EF 的重复记账，而是**不同原始 line id 都关联到同一 face**的真实多重 incidence；后续必须使用 multiset/occurrence-level signature。

## BG4/BG5 — CP Boundary Occurrence 审计

从 `c.CP` 原始 cell boundary occurrence 独立重建 8 个 P 的局部环：

- P identities：8
- CP cycles 成功重建：**8/8**
- total CP wedges：**29**
- 每条 cycle edge 对应 **恰好 1 个** raw CP occurrence（cell, pos, prev→P→next）
- all 29/29 occurrences used exactly once
- 8/8 重建环与 BF 冻结 cycle 归一化后一致
- 每个 occurrence 的 cell 唯一（每个 affected cell 只出现一次）

状态：`CP_OCCURRENCE_WEDGES_ALL_SUPPORTED_SINGLE_CYCLE`

每条 cycle edge 的 supporting cell/position/raw triple 记录于：

`bg4-cp-boundary-occurrence-registry.jsonl`

## BG5 — 边界

已证明：
- 12 条 SF 重复项已逐条追溯到 6 个 unique SP-face pair 和 12 个 distinct line incidence 来源
- SF multiplicity 为真实 multi-incidence，不是重复记账
- 8/8 CP 局部环从原始 cell boundary occurrence 独立重建，29 条 wedge 全部恰好由一个 occurrence 支持
- 重建结果与 BF 环一致

未证明：
- unresolved components 拓扑等价
- survivor/z winner 或生产修复

status：

`SF_DUP_12_TRACED_6_UNIQUE_PAIRS_DISTINCT_LINES_CP_CYCLES_8_OF_8_OCCURRENCE_SUPPORTED_NO_PRODUCTION_FIX_APPROVED`

## BG6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BF 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15

**BG 不批准生产接入或生产修复设计。**
