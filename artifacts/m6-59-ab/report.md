# M6-59-AB — Arrangement Differential & Provenance Closure

**最终结论（并存）：**

- `ARRANGEMENT_DIFFERENTIAL_EVENT_LOCALIZED`
- `PRODUCTION_INDEPENDENT_SP_DIFFERENCE_CONFIRMED`
- `DIFFERENTIAL_ROOT_CAUSE_PARTIALLY_CLOSED`
- `CELL_MISMATCH_TRACEABLE_TO_VERTEX_SUBSTITUTION`
- `PROVENANCE_GAP_REMAINS_FAIL_CLOSED`

## 差异清单

- 生产 SP：22,489；独立 geometric segments：22,469；common keys 22,465
- missing production SP：**24**
- extra independent segments：**4**
- leaf segments：独立 22,520 vs 生产 22,560，差 **-40**
- cell boundary mismatch：**2**
- cell keys：独立 11,136 vs 生产 11,157，common 11,114

## 逐条根因

| 类别 | 数量 | 证据 |
|---|---:|---|
| projection outside line interval within eps | **20** | 每条 missing endpoint 距离均在 eps 内（max distance/eps=0.0316），但投影 t 落在 [0,1] 外；独立 interval 谓词排除，生产 sweep/on_line 以 eps 语义纳入 |
| near-coincident vertex assignment difference | **8**（4 missing + 4 extra） | 涉及 11006/11007、11078/11080 等顶点/line 174/214；snap cluster provenance 存在，但生产与独立选择不同顶点 |
| cell boundary mismatch | **2** | 两个 mismatch 均由上述 near-coincident vertex substitution 直接解释（10962-11006↔10962-11007、11060? 等） |
| raw intersection missing | **0** | 所有 differential 端点都在 Y3 snap clusters 中 |
| snap cluster missing | **0** | 无缺失 snap cluster provenance |

## Cell mismatch 追踪

1. cell key 差异由 `10962-11006 ↔ 10962-11007`、`11007-11080 ↔ 11006-11080` 等 segment substitution 造成。
2. 第二处由 `10960-11006 ↔ 10960-11007`、`11007-11078 ↔ 11006-11078` 造成。
3. 11006/11007 snap cluster 坐标距离 3.965939e-8（约 1.288 eps）；两者都是真实存在的 cluster，无法仅靠现有 provenance 判定谁应在该 line interval 被选中。
4. 不是新增几何矛盾，是同一 near-coincident 顶点 assignment 差异在 cell boundary 上的投影。

## Provenance closure

- 30/30 differential events（28 segment + 2 cell）已 event-level localized。
- endpoint cluster 全部可用、source line/EF provenance 可用、independent clipped interval 可用。
- 但 **exact correctness resolved = 0/30**：现有 Y3 provenance 未提供每个 production SP 端点与 sweep on_line/active segment 决策的一一对应 trace；独立重建使用显式 eps distance 谓词，在 eps 边界产生不同 inclusion。
- 因此 remaining unresolved = 30，fail-closed。

## 最终回答

1. **24 missing 是什么原因？** 20 endpoint projection outside [0,1] but within eps + 4 near-coincident vertex assignment。
2. **4 extra 是什么原因？** 4 条均来自 lines 174/214 的 near-coincident vertex assignment（11006/11007、11078/11080），不是新几何。
3. **2 cell mismatch 是什么原因？** 由同一 vertex substitution 导致的边界 segment 替换，非独立拓扑矛盾。
4. **是 snap/intersection/clipping 哪一步？** snap 边界 inclusion 与 near-coincident vertex assignment；不是 raw intersection 丢失，也不是 missing snap cluster。
5. **是否已解决生产 vs 独立谁正确？** 没有。机制已定位，但 exact correctness 仍 unresolved。
6. **是否可以进入生产修复设计？** 不可以；需继续保留 fail-closed，补充 exact on_line/sweep decision trace 或明确 eps 语义契约后再评审。

## 冻结与测试

- 149 修复保持 149/149；R4 20/20；noise 8 排除；144 V unresolved；2 topology pending；original 8 / X20 / B4 保持
- core_BF=132437、pending=72、quarantine=68908；P3 94,571 决策未变；G..AA 冻结未变；v2 未变；src clean
- unit 24/24；property 24/24；gates 10/10；invariants 20/20

**AB 阶段不批准生产接入或生产修复设计。**
