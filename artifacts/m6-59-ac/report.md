# M6-59-AC — Exact On-Line Semantics & Endpoint Assignment Proof

**最终结论（并存）：**

- `ON_LINE_SEMANTICS_ESTABLISHED`
- `MISSING_20_PREDICATE_MISMATCH_PROVEN`
- `LINES174_214_ENDPOINT_ORDER_PROVEN`
- `DIFFERENTIAL_30_SEMANTICS_RESOLVED`
- `TOPOLOGY_BOUNDARY_UNRESOLVED_FAIL_CLOSED`

## AC1 — 生产 on_line 精确语义

源码 `src/solver/defox/conversion.js`：

- `point_seg_dist(vi, si) = SD[si] - dot(perp(SU[si]), V[vi])`（有符号无穷直线距离）
- `on_line(vi, si) = abs(point_seg_dist) < eps`（严格小于；没有 `t∈[0,1]` 限制）
- `point_comp`：|dy|>eps 比较 y；否则 |dx|>eps 比较 x；否则相等；Q/AVL 按此 eps 字典序处理顶点

因此生产 on_line 语义是 **infinite-line distance < eps**，不是有限 segment interval 检查。

## AC2 — 20 条 missing 证明

20/20 missing 事件：

- 失败端点投影 t 在 [0,1] 外，但垂直距离 < eps（distance/eps 最大 0.0316）
- production on_line 对全部失败端点返回 **true**
- independent interval predicate 对全部失败端点返回 **false**
- Y3 on_line hit trace 有实际命中记录：**20/20** 事件 backed
- 分类：`production_on_line_infinite_line_confirmed_independent_interval_predicate_too_strict`
- **正确性判定**：生产行为符合源码契约；差异来自独立原型使用了 `t∈[0,1]` interval 谓词，不是生产错误。

## AC3 — lines174/214 的 8 条差异

- 事件：4 missing + 4 extra，全部围绕顶点 11006/11007 的排序
- 生产 `point_comp`：dx=3.8475e-8 > eps，dy=-9.62e-9 < eps → 按 x 比较 → **11006 < 11007**
- 精确投影 t：line174 上 t(11007)=0.13941671477198972 < t(11006)=0.13941671487106538; line214 同理
- 生产顺序（line174）：`[10960,11006,11007,11080]`
- 独立顺序（按 exact t）：`[10960,11007,11006,11080]`
- line214 同理：production `[10962,11006,11007,11078]`，independent `[10962,11007,11006,11078]`
- 分类：`point_comp_eps_lexicographic_order_vs_exact_t_sort_tie_break`
- **正确性判定**：生产 sequence 与 point_comp 源码一致；独立 exact-t 排序偏离生产契约。

## AC4 — 30 条 differential disposition

- missing24 = 20 infinite-line on_line semantics + 4 point_comp order tie-break
- extra4 = 4 point_comp order tie-break
- cell mismatch2 = 11006/11007 endpoint order swap 的派生结果
- resolved semantics：**30/30**；unresolved：**0**
- production_matches_source_contract：**true**
- independent_reconstruction_deviation_confirmed：**true**
- production_bug_found：**false**

## AC5 — 剩余边界

AC 解决了 AB differential 的语义，但**没有**解决 topological boundary identity 或 parity 语义：

- independent prototype 需要按生产 on_line infinite-line 和 point_comp eps 顺序重新校准
- boundary identity / parity conflict 的拓扑解释仍未证明
- 生产修复和接入仍未批准

## AC6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908；P3 94,571 决策未变；G..AB 冻结未变；v2 未变；src clean
- unit 24/24；property 22/22；gates 10/10；invariants 19/19

**AC 阶段不批准生产接入或生产修复设计。**
