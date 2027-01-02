# M6-59-BK — Cross-Identity Boundary Correspondence Audit

**最终结论（分层）：**

- `PARTIAL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_ESTABLISHED`
- `PARTIAL_SCOPE_SHARED_SP_EDGE_AND_TWO_INCIDENT_CP_CELLS_ONLY`
- `FULL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_NOT_ESTABLISHED`
- `TOPOLOGY_EQUIVALENCE_AND_WINNER_NOT_ESTABLISHED`
- `NO_PRODUCTION_FIX_APPROVED`

## BK0 — 冻结输入

- BJ profiles 22 / pairs 18
- BI crosswalk 48/48 reproduced；BI 29/29 adjacency conservation
- BH0 reconciliation 保留
- 全部通过

## BK2/BK3 — 两个可比较 pair 的部分对应

### comp1：62（P11182）vs 7628（P11181）

- cycles：P11182 **len2** `[11181,11184]`；P11181 **len3** `[11180,11182,11179]`
- shared SP：**22225**（仅1条）
- shared SE lines：**73,77,78**（3条，全部来自 shared SP22225）
- shared SF unique pairs：**4**（均在 shared SP 上，multiset 相等）
- shared CP cells：**1485,9709**（2个）
- shared cell-wedge pairs：**2**（每 cell 一个映射；wedge raw triples **不相等**）
- shared neighbor vertices beyond endpoints：**0**
- shared SP other-endpoint cycle positions：P11182 **0** ↔ P11181 **1**
- full cycle correspondence：**false**
- partial level：**PARTIAL_SHARED_SP_EDGE_AND_TWO_INCIDENT_CP_CELLS**
- extension beyond shared SP：**false**；failure：cycle length/neighbor mismatch

### comp4：50（P8712）vs 682（P8711）

- cycles：P8712 **len3** `[8714,8711,8709]`；P8711 **len7** `[8712,8692,8694,8695,8696,8697,8698]`
- shared SP：**17403**（仅1条）
- shared SE lines：**56,58,60,62,154,160**（6条，全部来自 shared SP17403）
- shared SF unique pairs：**8**（均在 shared SP 上，multiset 相等）
- shared CP cells：**5764,8923**（2个）
- shared cell-wedge pairs：**2**（wedge raw triples **不相等**）
- shared neighbor vertices beyond endpoints：**0**
- shared SP other-endpoint cycle positions：P8712 **1** ↔ P8711 **0**
- full cycle correspondence：**false**
- partial level：**PARTIAL_SHARED_SP_EDGE_AND_TWO_INCIDENT_CP_CELLS**
- extension beyond shared SP：**false**；failure：cycle length/neighbor mismatch

## 关键区分

- shared faces 数量 equal（comp1 4/4；comp4 8/8）与 FC reachability same cell set 只是 **indirect context**，不是 boundary correspondence
- shared SE line / SF provenance 全部属于 shared SP；不能当作额外独立 boundary 对应
- shared wedge **cell 映射**存在（2 cells），但 raw wedge triples 不同，因此不能宣称 wedge occurrence identity 相等
- 没有任何 shared neighbor vertex 超过 shared SP 的两个端点；最长连续共享 edge path = **1 edge**
- 完整 cycle mapping 在两对均因 cycle length 不同（2 vs3；3 vs7）与 neighbor set disjoint 失败

## BK4 — 其他 component

- comp3：只有427有 P signature，6011无 → **INSUFFICIENT_EVIDENCE_MISSING_P_BOUNDARY_SIGNATURE**
- comp9：只有97有 P signature，11764无 → **INSUFFICIENT_EVIDENCE_MISSING_P_BOUNDARY_SIGNATURE**
- comp2/5/6/7/8 controls：均不足两个 P signature，无 ordered boundary comparison
- comp1 的 2272/3456 无 P signature → 无对应

## BK5 — 结论边界

- partial cross-identity boundary correspondence：仅 comp1（62/7628）、comp4（50/682）
- 部分对应范围：shared SP edge + its two incident CP cells/wedges + shared SE/SF provenance on that SP
- full bound. correspondence：**NOT_ESTABLISHED**
- topology equivalence：**NOT_ESTABLISHED**
- survivor/z winner：**NOT_ESTABLISHED**
- negative validation：9/9 通过

status：

`CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_PARTIAL_SHARED_SP_EDGE_ONLY_COMP1_COMP4_FULL_NOT_ESTABLISHED_NO_PRODUCTION_FIX_APPROVED`

## BK6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BJ 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15

**BK 不批准生产接入或生产修复设计。**
