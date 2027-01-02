# M6-59-AF — Comparator Operational Impact & Sweep Order Replay

**最终结论（并存）：**

- `POINT_COMP_NONTRANSITIVITY_ENTERS_PRODUCTION_OPERATIONS`
- `ACTUAL_NONTRANSITIVE_MERGE_EVENTS_CONFIRMED`
- `DOWNSTREAM_OUTPUT_EXPOSURE_CONFIRMED`
- `FIXED_INPUT_ORDER_REPLAY_EXACT`
- `COMPARATOR_FIX_REQUIRES_SEPARATE_REVIEW`

## AF1 — 实际 Q/AVL 操作日志

固定输入顺序生产 replay：

- P/SP/SE 与生产完全一致：true/true/true
- Q insert：18,690
- Q new vertex：11,906
- Q merge（comp==0）：6,784
- comparator calls：281,295
- Q remove_next 操作：11906
- max active Q size：521
- **non-transitive merge events：86**
- missed equivalent active events：0

## AF2/AF3 — 86 个实际非传递 merge 事件

下游暴露：

- survivor 坐标进入最终 P：**33/86 事件**
- z 坐标进入最终 P：**42/86 事件**
- 被 merge 掉的插入顶点进入最终 P：0
- unique survivor：14；unique z：13
- 最大坐标差：3.5981727157e-8
- 下游使用的 survivor 顶点：**5 个**
- 这些 survivor 关联最终 **19 条 SP segment**、**20 个 face**

实际事件局部 AVL 复现：

- 取 seq 1858 实际三元组 A(inserted)~B(survivor), A~C(z), B≁C
- 插入顺序 `A,B,C` → 最终 1 个节点 `[A]`
- 插入顺序 `B,A,C` → 最终 2 个节点 `[C,B]`
- 插入顺序 `A,C,B` → 最终 1 个节点 `[A]`
- 说明实际 non-transitive 三元组本身即可导致 AVL 合并结果随插入顺序变化。

## 判断

- comparator 非传递性 **确实进入生产 Q/AVL 操作**（86 次 merge）
- **存在真实下游暴露**：33 事件涉及最终 P 中 survivor，5 个 survivor 关联 19 SP/20 faces；代表点选择变化会改变坐标与 incident segment
- 固定生产输入顺序下 replay **仍精确复现** P/SP/SE
- 未观察到当前固定顺序下的实际输出错误；问题是缺乏排列不变性/strict weak order 保证
- 因此：不能把非传递性当作纯理论风险；也不能据此声称当前生产输出错误。需要单独立项决定 comparator 契约/安全 tie-break/等价类修复；AF 不修改生产代码。

## AF5 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AE 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 18/18

**AF 阶段不批准生产接入或生产修复设计。**
