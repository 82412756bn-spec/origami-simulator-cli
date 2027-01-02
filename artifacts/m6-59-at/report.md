# M6-59-AT — Insert Acceptance Category & Line-Endpoint Return Consumption Audit

**最终结论（并存）：**

- `NEW_VERTEX_CATEGORY_INTERVENTION_9_OF_9_NO_P_SP_SE_CHANGE`
- `LINE_ENDPOINT_RETURN_ID_CONSUMED_1127_MERGES_0_ALTERNATIVE_EQUIV_ACTIVE`
- `LINE_ENDPOINT_ALT_TREES_7889_VALID_0_TARGET_CHANGE`
- `NO_SINGLE_POINT_CATEGORY_DOWNSTREAM_CHANGE_NO_PRODUCTION_FIX_APPROVED`

## AT1 / AT2 — NEW_VERTEX 类别干预（独立流 A）

来源：AR 1,978 合格替代树中有 9 次 NEW_VERTEX，分布于 8 个事件：
6728, 6769, 8535, 10547, 12921, 16896, 17750, 17912

对每个 NEW_VERTEX 结果做单点类别干预：
- 用 witness 的 exact active-set 构造顺序重建 Q
- 校验 production precheck 返回 AF expected survivor
- 插入 pending vertex，使生产 AVL 返回 undefined（NEW_VERTEX）
- 用该 Q 继续生产 sweep

结果：

| 指标 | 结果 |
|---|---:|
| NEW_VERTEX outcomes | 9 |
| 涉及事件 | 8 |
| intervention applied | **9/9** |
| alt precheck = NEW_VERTEX | **9/9** |
| P 精确等于生产 | **9/9** |
| SP 精确等于生产 | **9/9** |
| SE 精确等于生产 | **9/9** |
| P/SP/SE 同时精确相等 | **9/9** |
| 长度 | P 11333 / SP 22489 / SE 22489 |

即：即使调用分支从 `V.pop()` 变为 `VL.push([])`，这 9 个单点 NEW_VERTEX 类别干预在可观察输出 P/SP/SE 上仍与生产完全一致。

## AT3 — line-endpoint 返回 ID 消费审计（独立流 B）

调用点：`src/solver/defox/conversion.js:59-75`

`const j=Q.insert(vn); if (j==undefined) return vn; V.pop(); VL.pop(); return j;`

返回的 `vi/vj` 会存入 `LV`，并用于 `M.sub(V[vj],V[vi])`、`LU/LA/LD`、`VL[vi].push(li)`。因此不同于 conversion.js:196，line-endpoint 返回 ID 是**被消费**的。

line-endpoint 阶段审计：

| 指标 | 结果 |
|---|---:|
| line-endpoint qInsert 次数 | 1630（2×815） |
| 返回 existing（merge） | 1127 |
| 返回 new vertex | 503 |
| non-transitive merge events | 0 |
| 存在其他 active point_comp 等价节点的事件 | **0** |
| 替代构造测试（7 顺序 × 1127） | 7889 合格 exact-set 树 |
| 返回 same survivor | **7889** |
| 返回其他 existing target | 0 |
| 返回 NEW_VERTEX | 0 |

结论：line-endpoint 的返回 ID 确实被保存消费；但在固定生产 line-endpoint active sets 中，1127 个 merge 事件没有任何 alternate active point_comp 等价节点，7 种替代构造顺序的 7889 个合格树全部返回 same survivor，未观察到 target/category 改变。该结论不是全排列穷尽证明。

## AT4 — 边界

已证明：
- 9/9 NEW_VERTEX 类别干预 applied，P/SP/SE 精确不变
- line-endpoint 返回 ID 被 `conversion.js:59-75` 保存并消费
- 1127 line-endpoint merges 中 0 个存在 alternate active equivalent node；7889 合格替代树全部 same survivor

未证明：
- 多事件/链式持续替代树影响
- line-endpoint 全排列穷尽安全
- CP/CF/FC/SF/face/cell 的独立逐干预重算（未重算；仅由 P/SP/SE 精确相等与固定 EF/FV 推得预期相同）
- survivor vs z 语义正确性
- 生产修复或 comparator/survivor 规则

status：

`NEW_VERTEX_CATEGORY_NO_P_SP_SE_CHANGE_LINE_ENDPOINT_CONSUMED_NO_OBSERVED_TARGET_CHANGE_NO_PRODUCTION_FIX_APPROVED`

## AT6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AS 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15

**AT 不批准生产接入或生产修复设计。**
