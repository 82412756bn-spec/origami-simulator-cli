# M6-59-BI — SP/CP Wedge Adjacency Conservation Audit

**最终结论（并存）：**

- `SP_CP_WEDGE_ADJACENCY_CONSERVATION_CONFIRMED`
- `BH_CROSSWALK_INDEPENDENTLY_REPRODUCED`
- `NO_PRODUCTION_FIX_APPROVED`

## BI0 — 输入冻结核验

- BH2 12 → BH3 29 → BH4 B48/A0，8 个 P identity
- BH5 8 per-P，BH6 unresolved4
- 全部输入一致，无静默修正

## BI1 — SP endpoint registry

- 全部 production SP：22489
- 每个 SP 记录 endpoint order、SE line IDs、SF face occurrences
- production SP 无 geometric direction 字段
- duplicate SP endpoint-pair candidates：0

## BI2 — 独立 CP edge reference

从原始 c.CP 重建：

- 29 wedges × 2 edges = **58 edge references**
- 全部 **MAPPED**，unmapped/ambiguous = **0**
- incoming 29 / outgoing 29
- 每条 record 保留 wedge、cell、CP position、direction、edge endpoints、SP lookup method/status

## BI3 — SP→Wedge adjacency

| 指标 | 结果 |
|---|---:|
| (P identity, SP) groups | **29** |
| total edge references | **58** |
| pattern `2 refs /2 wedges /2 cells /in1 out1` | **29/29** |
| anomalies | **0** |
| duplicate within wedge | 0 |
| unmapped edges | 0 |

全部 classification = `EXPECTED_TWO_WEDGE_REFERENCES`。

## BI4 — 独立重建 BH crosswalk

- rebuilt pair count：**48**
- BH4 B pair count：**48**
- exact pair-key set equal：**true**
- only in rebuilt / only in BH：**0 / 0**
- per-identity / per-SP / per-SF match counts：全部一致

结论：BH4 的 48 条 B 级 crosswalk **完全由 SP endpoint + CP edge reference 的局部邻接关系投影生成**，不存在额外/缺失 pair。

## BI5 — 12 duplicate explanation

- 每条 duplicate SF occurrence 匹配 **4 unique wedges**
- 12 条 duplicate union → **8 wedges**
- wedge match distribution：**`{0:21, 4:4, 8:4}`**
- 每条 SF 的 edge reference matches =4（每 wedge 一个 SP edge）
- 同一 `(SP,face)` 的两个 line contributors 共享相同 wedge 集合
- 同一 pair 的两个 identity 记录 global wedge 集合相同，但各自 local per-identity wedge 集合互不重叠（2+2）
- 同一 wedge 的 `(SP,face)` 记录存在多 face 匹配；不存在不同 SP 同时匹配同一 wedge 的 duplicate record（仅共享 SP 自身）
- BH4 记录无法复现数量：**0**

## BI6 — 局部环守恒

8 个 P 全部满足：

- CP wedge count == cycle vertex count
- incident SP count == unique SP count
- total edge references == CP wedge count × 2
- 每个 SP 在单 P 上恰好 2 条 edge references（2 个 wedges、2 个 cells、1 incoming + 1 outgoing）
- 无 missing edge / duplicate edge / direction break / cell occurrence duplication

对于跨 P 共享 SP（17403、22225），两个 endpoint P 上各自都是 2 references，合计 2+2=4，对称成立。

## 最终问题回答

1. 每条 SF occurrence 匹配 2 个 wedge 的原因：独立证明——每个 SP 在本地有序环中恰好被两个相邻 wedge 各引用一次（incoming/outgoing）。
2. 12 duplicate → 8 wedges 分布：可独立复现 `{0:21,4:4,8:4}`。
3. 同一 pair 两个 line contributors：wedge 集合相同。
4. 每个 SP 在两端 P 的 wedge references：跨 P 共享 SP 两端均为 2 refs，对称。
5. 48 条 BH B crosswalk：100% 由 SP endpoint→CP edge reference 生成。
6. shared SP 之外是否有其他直接结构关联：无（A=0；C/D/E 非 direct）。
7. 是否增加 topology equivalence 证据：只解释局部邻接结构；不提升任何 component 的 topology equivalence，unresolved4 保持。

status：

`SP_CP_WEDGE_ADJACENCY_CONSERVATION_CONFIRMED_BH_CROSSWALK_INDEPENDENTLY_REPRODUCED_NO_PRODUCTION_FIX_APPROVED`

## BI7 — 负向验证

validation 18/18 全部通过，包括：
- 移除 edge reference / 改 endpoint / 翻转方向 / 复制 wedge / 替换 SP 均被检测
- 同一 wedge 两 edge 不误计两 wedge
- duplicate pair 检测
- SF contributor 缺失检测
- identity boundary violation 检测
- shuffle 后稳定 key 排序一致

## BI8 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BH 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 17/17
- BH0 invariants reconciliation 保留，未被覆盖

**BI 不批准生产接入或生产修复设计。**
