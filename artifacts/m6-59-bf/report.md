# M6-59-BF — Boundary Signature Integrity & Local Order Reconstruction

**最终结论（并存）：**

- `BE_SIGNATURE_COUNTS_MATCH_8_OF_8`
- `SF_MULTIPLICITY_LOSS_12_CELLS_VIA_FC_INDIRECT`
- `ORDERED_BOUNDARY_FROM_CP_8_OF_8`
- `COMP1_COMP4_ORDERED_DISTINCT_UNRESOLVED_4_NO_PRODUCTION_FIX_APPROVED`

## BF1/BF2 — Signature 生成依据完整性

重新从生产 `c.SP / c.SE / c.sfMap / c.FC` 计算 8 个 P-mapped identities：

| 项 | 结果 |
|---|---:|
| BE counts 与重算一致 | **8/8** |
| SE duplicates | **0** |
| SF total entries | 86 |
| SF unique pairs | 74 |
| SF duplicate entries | **12** |
| 存在 SF multiplicity loss 的 identities | **4**（50:4, 682:4, 62:2, 7628:2） |

语义审计：

- **SP**：direct vertex-pair incidence
- **SE**：direct per-segment original line-id list（无重复）
- **SF**：通过 SE line ids → EF face incidence 得到；生产 sfMap 保留重复条目，BE set 签名丢失 multiplicity
- **faces**：SF face 的 union（set 级）
- **cells_via_FC**：face→FC 的**间接可达**，不是 direct boundary-cell incidence

Role switch 从 86 条原始 BB3 事件重算，结果与 BE 一致：`[1,1,1,6,4]`。

## BF4 — 从生产 CP 恢复局部有序边界

对 8 个 P identity，扫描 `c.CP` 中包含 P 的 cell boundary occurrence，取每个 cell 在 P 处的有向 wedge `prev→next`：

- 8/8 形成 in-degree=1 / out-degree=1 的**单一有向环**
- 环覆盖该 P 的全部 SP other endpoints
- 状态：**LOCAL_ORDER_RECONSTRUCTED_FROM_CP_CELL_BOUNDARY**

记录于 `bf3-ordered-boundary-registry.jsonl`。

几何角度排序仅作为 diagnostic，不作为拓扑证明；本阶段有序边界直接来自生产 CP cell boundary。

### comp1 / comp4 ordered signature 比较

- **comp1**：P62→11182 与 P7628→11181 的 ordered cycle 不同、neighbor set 不同 → ordered signatures **distinct**
- **comp4**：P50→8712 与 P682→8711 的 ordered cycle 不同 → ordered signatures **distinct**

即使共享部分 faces/cells 集合，ordered boundary 也不相同。

## BF5 — 边界

已证明：
- BE signature counts 与生产结构重算一致 8/8
- SF multiplicity 丢失 12 条 duplicate entries（4 identities）
- cells_via_FC 是间接可达，不是直接 cell boundary incidence
- 8/8 P identity 可从生产 CP cell boundary 恢复单一有向局部环
- comp1/comp4 ordered signatures distinct
- role switches 按 86 原始事件重算与 BE 一致

未证明：
- unresolved components 的拓扑等价
- direct cell-boundary incidence beyond FC reachability
- multiplicity-aware boundary equality 或语义正确性
- survivor/z winner 或生产修复

status：

`ORDERED_BOUNDARY_FROM_CP_8_OF_8_BE_COUNTS_MATCH_SF_MULTIPLICITY_LOSS_12_UNRESOLVED_4_REMAIN_NO_PRODUCTION_FIX_APPROVED`

## BF6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BE 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 16/16

**BF 不批准生产接入或生产修复设计。**
