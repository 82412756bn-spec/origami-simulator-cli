# M6-59-AR — Counterfactual AVL Path Reachability & Merge-Target Sensitivity Proof

**最终结论（并存）：**

- `COUNTERFACTUAL_AVL_TARGET_SENSITIVITY_PROVEN_86_OF_86`
- `EXACT_ACTIVE_IDENTITY_SET_PRESERVED_1978_ALT_TREES`
- `Z_REACHABLE_BY_NONBASE_ALTERNATIVE_CONSTRUCTION_86_OF_86`
- `SEMANTIC_CORRECTNESS_AND_DOWNSTREAM_DIFF_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED`

## AR1 — 方法与严格条件

对 AF 86 个固定生产 merge 事件，逐事件捕获插入前 active AVL 节点集合（id + coord）、实际生产 tree hash、生产 iter 集合、pending vertex/coord。

替代 AVL 构造严格条件：
- 用同一 production `point_comp`、同一 production `AVL` class
- 重建时每个 active 节点必须作为新节点保留，不能发生 comp=0 collapse/merge
- 构建后 sorted active ID 集合必须与 production active identity set **完全相同**
- tree hash 必须与 production 实际 tree hash 不同
- 插入同一 pending event（同 vertex/coord）

每事件尝试 23 个构造顺序：base、reverse、id asc/desc、x/y 排序、rotations、16 个 deterministic shuffles。

## AR2 — 结果

| 指标 | 结果 |
|---|---:|
| 事件总数 | 86 |
| snapshot/P/SP/SE 校验 | 86/86 exact |
| 合格替代树（exact active set） | **1,978**（86×23） |
| collapse/失效构造 | **0** |
| 替代树 hash 均不同于生产树 | **1,978/1,978** |
| 可由 non-base 替代构造命中 competing z 的事件 | **86/86** |
| 总结果分布 | survivor 1101 / z 868 / NEW_VERTEX 9 / other existing 0 |

**核心证明：** 对 86/86 个事件，保持完全相同的 active node identity set、同一 comparator、同一 pending event，仅改变 AVL 构造顺序/树形，存在 non-base 构造使 `insert` 返回 **competing z** 而不是生产 survivor。

- total z hits：868
- non-base z hits：850
- 每个事件 z hit 构造分布 3–19；non-base z hit 分布 3–18
- 另有 9 次构造返回 NEW_VERTEX；无其他 existing target

per-decision 见证（witness order name / order ids / active set exact / tree hash 差异 / result）在：

`ar3-counterfactual-decision-registry.jsonl`

## AR4 — 边界

已证明：
- 86/86 事件存在同 active identity set、同 comparator、同 pending event 的替代 AVL 构造，返回 competing z
- 这些替代树 hash 均不同于实际生产树
- 固定生产回放仍精确复现 P/SP/SE

未证明：
- survivor 与 z 哪个几何/拓扑正确
- 替代 target 是否会改变 final P/SP/SE/SF/face/cell 输出
- cell/face 边界或拓扑是否改变
- 生产修复、comparator 修改或 survivor 规则

status：**COUNTERFACTUAL_AVL_TARGET_SENSITIVITY_PROVEN_86_OF_86_NO_PRODUCTION_FIX_APPROVED**

## AR6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AQ 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15

**AR 不批准生产接入或生产修复设计。**
