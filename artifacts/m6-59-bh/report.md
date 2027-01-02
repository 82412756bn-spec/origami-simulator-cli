# M6-59-BH — SP-Face-Line / CP Cell-Boundary Occurrence Crosswalk

**最终结论（并存）：**

- `SF_CP_DIRECT_STRUCTURAL_CROSSWALK_12_OF_12_VIA_SHARED_SP`
- `NO_DIRECT_PRODUCTION_OCCURRENCE_IDS_A0`
- `TOPOLOGY_EQUIVALENCE_UNRESOLVED_ALL_COMPONENTS`
- `NO_PRODUCTION_FIX_APPROVED`

## BH0 — 基线与 invariant 对账

- BG3 12 条 duplicate records / 6 unique pair ✓
- BG4 29 raw CP occurrences / 8 cycles match BF ✓
- BF invariants 16/16 vs BG 15/15：
  - 精确同名 common 11 项；frozen-hash 名称从 G..BE→G..BF 改名，计为 baseline-equivalent 后共 12 项
  - BF-only 5 项（renamed frozen-hash + 4 stage checks）
  - BG-only 4 项（renamed frozen-hash + 3 stage checks）
  - 差异来自 stage 检查合并（4→3），不是 baseline 删除；BH 已显式补回 unresolved4/no-equivalence invariant。

## BH1 — 生产语义

- SP：vertex-pair incidence（X_map 合并）
- SE：per-SP line-id list（sort 无 dedupe）
- EF：line→face 原始列表
- SF：pipeline 37-43 将 SE→EF face push，保留 duplicates
- CP：cell boundary vertex sequence；无 face 字段，无 wedge ID
- CF/FC：face-cell membership；FC 不是 CP boundary occurrence

## BH2 — 12 SF duplicate records 展开

- 12 records，每条 2 个 contributor occurrences
- SF original occurrence index、line id、EF index、EF face count、source line endpoints 均记录
- 6 unique pair 保留两个 distinct line contributors
- 12/12 sf indices 唯一，face value match

## BH3 — 29 CP wedge occurrences 展开

- 29 wedges / 8 P identities
- 每条含 cell、cell_length、CP position、prev/P/next、raw triple、direction、edge SP ids、cycle_edge_index
- CP 本身无 direct face 字段；cell_faces_via_CF 只作上下文

## BH4 — SF ↔ CP Crosswalk

| 关系级别 | 结果 |
|---|---:|
| A direct production reference | **0** |
| B direct structural incidence（shared SP id） | **48 pair-level** |
| C indirect face-cell | 22 pair-level |
| D shared vertex context | 15 pair-level |
| E unresolved | 263 pair-level |

SF occurrence level：

- 12/12 duplicate SF records 有 direct structural crosswalk（shared SP）
- only indirect = **0**
- only shared context = **0**
- unresolved = **0**

Multiplicity 回答：

1. SF occurrence 直接关联 CP wedge：**12/12**
2. 仅间接 face-cell：**0**
3. 仅共享上下文：**0**
4. 完全 unresolved：**0**
5. 一个 SF → 多 CP wedge：**12/12**（每个 SF 匹配 **4** 个 wedge）
6. 多个 SF → 同一 CP wedge：**8 wedges** 有多个 SF；wedge 匹配分布 `{0:21, 4:4, 8:4}`
7. 一个 face → 多 CP wedge：**6 faces**，每个 face 匹配 **4** 个 wedge
8. 同一 cell 同 face 多个 direct SF：**12 cell-face pairs**，max **4**
9. 无 direct SF 的 CP wedge：**21/29**

注意：direct crosswalk 是 **shared SP structural incidence**，不是 shared occurrence ID；A 级 direct reference = 0。

## BH5 — 8 个 P 逐项

每个 P 的 raw SF occurrence 都恰好匹配 **2** 个同一 P 的 CP wedge；总 direct pairs = **172**；unmatched=0；每个 wedge 都有多个 SF 匹配。

- P11182/P11181：cycle 2 vs3，共享 SP 22225 的 direct structural crosswalk 存在，但无 occurrence identity/boundary equivalence
- P8712/P8711：cycle 3 vs7，共享 SP 17403 的 direct structural crosswalk 存在，但无 occurrence identity/boundary equivalence

## BH6 — Component 证据边界

- comp1：双 P crosswalk 存在（共享 SP 22225），ordered cycles distinct；TOPOLOGY_EQUIVALENCE_UNRESOLVED
- comp4：双 P crosswalk 存在（共享 SP 17403），ordered cycles distinct；TOPOLOGY_EQUIVALENCE_UNRESOLVED
- comp3/comp9：仅一侧 P signature，无第二侧 boundary 可比较；TOPOLOGY_EQUIVALENCE_UNRESOLVED
- 所有 9 components 仍保持 TOPOLOGY_EQUIVALENCE_UNRESOLVED
- unresolved4 不合并，不做 canonical identity

## BH7 — 验证与负向测试

validation 17/17 全部通过，包括：
- 移除 contributor / wedge 被检测
- 合并两个 line id 失败
- 重复 wedge 被检测
- 翻转 CP direction/position 被检测
- indirect 错标 direct 失败
- 多对多统计一致
- 不从几何距离补全关联

status：

`SF_CP_DIRECT_STRUCTURAL_CROSSWALK_12_OF_12_SF_VIA_SHARED_SP_OCCURRENCE_IDS_ABSENT_TOPOLOGY_UNRESOLVED_NO_PRODUCTION_FIX_APPROVED`

## BH8 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BG 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 17/17

**BH 不批准生产接入或生产修复设计。**
