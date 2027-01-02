# M6-59-BJ — Unresolved Component Identity Discriminability & Evidence Sufficiency

**最终结论（严格分层）：**

- `IDENTITY_DISCRIMINABILITY_ESTABLISHED`
- `SOURCE_PROVENANCE_RELATION_ESTABLISHED_FOR_SHARED_SOURCE_PAIRS`
- `STRUCTURAL_INCIDENCE_RELATION_ESTABLISHED_FOR_SP_CP_ADJACENCY`
- `LOCAL_ORDERED_BOUNDARY_COMPARISON_AVAILABLE_NOT_EQUIVALENT`
- `BOUNDARY_CORRESPONDENCE_NOT_ESTABLISHED`
- `TOPOLOGY_EQUIVALENCE_NOT_ESTABLISHED`
- `SURVIVOR_Z_WINNER_NOT_ESTABLISHED`
- `NO_PRODUCTION_FIX_APPROVED`

## BJ0 — 输入冻结

- identities 22 / components 9 / unresolved4 / P identities 8 unique P8
- BI crosswalk 48/48 exact；BI 29/29 adjacency conservation
- BH0 invariant reconciliation 保留
- 全部基线通过

## BJ1 — 22 identity evidence profiles

- 22/22 profiles 建立
- 8 identities 有 P boundary signature
- 14 identities 明确 `NO_P_BOUNDARY_SIGNATURE`；SP/SE/SF/CP/FC 字段为 **null**，未从相邻 identity 推导
- 所有 profile 保留 creation seq/coord、source-line endpoints、role sequence、SF/SE multiplicity、CP occurrence
- 缺失字段不使用 0 代替未知

## BJ2 — Component pairwise comparison

- 9 components，共 **18 unordered pairs**
- structurally comparable pairs：**2**（comp1 62/7628；comp4 50/682）
- ordered-boundary comparable pairs：**2**
- ordered-boundary unavailable（缺 P signature）：**16**
- rotation-normalized equal：**0**
- orientation-reversing equal：**0**
- complete cycle graph isomorphic：**0**
- identity_equivalent=true：**0**
- topology_equivalence_claim=true：**0**

## BJ3 — Unresolved deep audit

- **comp1**：62 与其他节点无 shared source；与 7628 有 shared SP22225 局部邻接；2272/3456 final_P=null，无法恢复 P signature；P11182 len2 vs P11181 len3 cycles distinct
- **comp3**：427 line670 endpoint vs 6011 intersection [673,783]；6011 final_P=null，无 P boundary；不能从427推导
- **comp4**：50/682 共享 line56 但 source set/phase 不同；shared SP 仅 17403，两端各2 refs；SF multiset 不同；cycles len3 vs len7 完整局部环非同构
- **comp9**：97 P11165；11764 final_P=null，无 P boundary，与97无 shared source，无 correspondence 证据

## BJ4 — Coherent controls

comp2/5/6/7/8 全部：

- identity pair 均 distinct
- 无 ordered boundary comparison（P signature <2）
- shared source-line 不产生 identity/P correspondence
- shared SP/face/FC reachability 不产生 topology equivalence
- FC 仅 indirect

## BJ5 — Evidence sufficiency matrix

4 个 unresolved components × 7 targets：

- creation identity distinction：ESTABLISHED
- source provenance relation：PARTIALLY_ESTABLISHED / NOT_ESTABLISHED
- structural incidence relation：PARTIALLY_ESTABLISHED
- local ordered boundary comparison：comp1 PARTIAL、comp4 ESTABLISHED、comp3/9 NOT_ESTABLISHED
- boundary correspondence：全部 NOT_ESTABLISHED
- topology equivalence：全部 NOT_ESTABLISHED
- survivor/z winner：全部 NOT_ESTABLISHED

## BJ6 — 负向验证

10/10 通过：

- shared source/SP/face/FC 不得升级为 identity/boundary equivalence
- 缺失 P signature 不得复制其它 cycle
- unordered vertex set 不能替代 ordered cycle
- cycle length 不同拒绝完整 cycle isomorphism
- SF multiset→set loss 检测
- role transition 不等于 identity change
- 不同 creation ID 不可合并
- 缺失 provenance 不默认补齐

## BJ7 — Final decision boundary

- 所有 9 component identity 区分均 ESTABLISHED（creation identity 层）
- 两侧均有 P boundary 但不等价：**comp1（62/7628）与 comp4（50/682）**
- 缺第二侧 P boundary：**comp1（2272/3456）、comp3（6011）、comp9（11764）**
- 仅 creation/source provenance 层可区分：controls comp2/5/6/7/8
- topology equivalence established：**0 components**
- survivor/z winner established：**NONE**

状态：

`IDENTITY_DISCRIMINABILITY_ESTABLISHED_BOUNDARY_CORRESPONDENCE_AND_WINNER_NOT_ESTABLISHED_NO_PRODUCTION_FIX_APPROVED`

## BJ8 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BI 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 16/16
- BI 29/29 adjacency、48/48 crosswalk、BH0 reconciliation 保留

**BJ 不批准生产接入或生产修复设计。**
