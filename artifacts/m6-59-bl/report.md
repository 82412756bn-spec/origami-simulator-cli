# M6-59-BL — Boundary Correspondence Obstruction Certificate & Audit Closure

**最终结论：**

- `BOUNDARY_CORRESPONDENCE_OBSTRUCTION_CERTIFICATES_COMP1_COMP4_VALID`
- `MAXIMALITY_AUDIT_PASSED_SHARED_SP_EDGE_ONLY`
- `AUDIT_CLOSED_UNDER_RULE_SET_V1`
- `NO_PRODUCTION_FIX_APPROVED`

## BL1 — 规则集 V1

仅针对 BK/BJ 定义的 boundary correspondence 规则：

- R0 双方有 P boundary signature
- R1 双方有序局部 cycle 存在
- R2 cycle length 相等
- R3 ordered cycle 在 cyclic rotation（orientation-preserving）或 reversal diagnostic 下相等
- R4 incident SP set 相等
- R5 cycle adjacency 形成完整连续双射
- R6 wedge/cell provenance 兼容

该证书只证明 **在 RULESET_V1 下完整对应不成立**，不证明规则集之外的任意几何映射不存在。

## BL2 — Obstruction Certificates

### comp1 (62 / 7628)

- cycle lengths：**2 vs 3** → R2 violated
- ordered cycles：rotation equal **false**，reversal equal **false** → R3 violated
- SP sets：P11182 size2 vs P11181 size3，仅 shared SP **22225** → R4 violated
- shared neighbor vertices：**0** → R5 violated
- 触发规则：R2 / R3 / R4 / R5
- certificate：`FULL_BOUNDARY_CORRESPONDENCE_IMPOSSIBLE_UNDER_V1`

### comp4 (50 / 682)

- cycle lengths：**3 vs 7** → R2 violated
- ordered cycles：rotation equal **false**，reversal equal **false** → R3 violated
- SP sets：P8712 size3 vs P8711 size7，仅 shared SP **17403** → R4 violated
- shared neighbor vertices：**0** → R5 violated
- 触发规则：R2 / R3 / R4 / R5
- certificate：`FULL_BOUNDARY_CORRESPONDENCE_IMPOSSIBLE_UNDER_V1`

两份证书均 **valid**。

## BL3 — Maximality Audit

对两对 pair 重新枚举所有 shared boundary 元素：

| 元素 | comp1 | comp4 |
|---|---:|---:|
| shared SP | 1 | 1 |
| shared SE lines | 3 | 6 |
| shared SF unique pairs | 4 | 8 |
| shared CP cells | 2 | 2 |
| shared neighbor vertices | 0 | 0 |
| shared exact CP wedge ids | 0 | 0 |
| shared raw wedge triples | 0 | 0 |
| longest shared contiguous edge path | 1 | 1 |

**全部 shared SE/SF 和 2 个 shared CP cells 都只来自那一条 shared SP edge；**
没有额外的 shared neighbor vertex、exact CP wedge 或 raw wedge triple。
因此 maximality audit 通过：没有证据支持把 shared path 扩展到 >1 edge。

## BL4 — Audit Closure

- **comp1 (62/7628)**：`BOUNDARY_CORRESPONDENCE_AUDIT_CLOSED_OBSTRUCTED`
- **comp4 (50/682)**：`BOUNDARY_CORRESPONDENCE_AUDIT_CLOSED_OBSTRUCTED`
- **comp3 (427/6011)**：`BOUNDARY_CORRESPONDENCE_AUDIT_CLOSED_EVIDENCE_INSUFFICIENT`（6011 缺 P signature）
- **comp9 (97/11764)**：`BOUNDARY_CORRESPONDENCE_AUDIT_CLOSED_EVIDENCE_INSUFFICIENT`（11764 缺 P signature）

重新开启条件：

- 新独立 P boundary signature（例如2272/3456/6011/11764）
- 新 direct incidence 证据（不能由 shared SP/SE/SF/FC reachability 推导）

**未证明 topology equivalence，未证明 survivor/z winner。**

status：

`BOUNDARY_CORRESPONDENCE_OBSTRUCTION_CERTIFICATES_COMP1_COMP4_VALID_MAXIMALITY_PASSED_AUDIT_CLOSED_NO_PRODUCTION_FIX_APPROVED`

## BL5 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BK 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15

**BL 不批准生产接入或生产修复设计。**
