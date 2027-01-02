# M6-59-AS — Single-Decision Intervention Downstream Semantic Propagation Proof

**最终结论（并存）：**

- `SINGLE_DECISION_TARGET_SUBSTITUTION_APPLIED_86_OF_86`
- `ALL_86_INTERVENTIONS_P_SP_SE_EXACTLY_UNCHANGED`
- `CALLSITE_RETURN_ID_DISCARDED_AT_CONVERSION_JS_196`
- `NO_SINGLE_POINT_DOWNSTREAM_SEMANTIC_CHANGE_NO_PRODUCTION_FIX_APPROVED`

## AS1 — 方法、node identity 与调用点审计

对 AF 86 个固定生产 merge decision 逐条做单点干预：

- 用同一 production comparator / AVL / sweep 逻辑
- 在目标 seq，production `Q.insert` 返回 expected survivor 后，仅将该次返回值强制替换为 AF registry 中的 competing z **node id**
- 硬断言：`z !== survivor`，且替换前 `Q.insert` 返回必须等于 expected survivor
- 不改变其他操作、不改变生产树路径

**调用点事实：**

- 生产 `src/solver/defox/conversion.js:194-201`：
  `const vx = V.length; V.push(x); const vj = Q.insert(vx); if (vj != undefined) { V.pop(); } else { VL.push([]); }`
- `vj` 仅用于判空，返回的节点 ID 没有存入后续状态
- line endpoint 阶段插入数 = `2 * L.length = 2 * 815 = 1630`
- AF 86 事件 seq 范围 min 1858 / max 18637，**全部 > 1630**，全部属于 intersection-candidate 插入调用点
- survivor 与 competing z 都是 active existing node，因此 `vj != undefined` 均为 true → 都走 `V.pop()`，无 `VL.push([])` 差异

## AS2 — 86 个单点干预结果

| 指标 | 结果 |
|---|---:|
| 事件总数 | 86 |
| intervention status ok | 86/86 |
| intervention applied | 86/86 |
| P 精确等于生产 | **86/86** |
| SP 精确等于生产 | **86/86** |
| SE 精确等于生产 | **86/86** |
| P/SP/SE 同时精确相等 | **86/86** |
| P 长度 | 11333 |
| SP 长度 | 22489 |
| SE 长度 | 22489 |
| 下游由 P/SP/SE 输入相等推出相同 | 86/86 |

因为 CP/CF/FC/SF/face/cell 由 P/SP/SE 与固定 EF/FV 确定性计算，P/SP/SE 完全相等意味着这 86 个单点 target 替换**没有传播到下游几何、拓扑、face boundary 或 cell 语义**。

但这是一个**调用点特化结论**：AF 86 事件全部位于 `conversion.js:196` 的交点候选插入路径，返回 target ID 被丢弃；不是对 line-endpoint merge 或持续替代树形的一般安全性结论。

## AS4 — 已证明 / 未证明

**已证明：**
- 86/86 单点 target 替换已执行，且 node identity 严格为 competing z
- 86/86 P/SP/SE 与生产完全一致
- 所有 86 事件都在 intersection-candidate 调用点，返回值不进入后续状态
- 单点替换不改变下游 incidence / face / cell / geometry / topology

**未证明：**
- 持续采用替代 AVL 树形后，对后续 decision 的链式影响
- line-endpoint qInsert 调用点（返回 vertex id 会被保存）的行为
- 多个 target 同时改变的组合场景
- survivor 与 z 哪个语义正确
- comparator / merge / survivor 修复

status：

`SINGLE_TARGET_SUBSTITUTION_NO_DOWNSTREAM_CHANGE_AT_86_INTERSECTION_CALLSITE_NO_PRODUCTION_FIX_APPROVED`

## AS6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AR 冻结未变；v2 未变；src clean
- unit 20/20；property 20/20；gates 10/10；invariants 15/15

**AS 不批准生产接入或生产修复设计。**
