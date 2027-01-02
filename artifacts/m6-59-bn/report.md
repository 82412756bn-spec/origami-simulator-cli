# M6-59-BN — Representative Selection Policy & Semantic Contract Audit

**最终结论：**

- `NO_NORMATIVE_REPRESENTATIVE_SELECTION_POLICY_IN_DEFOX_AVL`
- `IMPLEMENTATION_BEHAVIOR_ONLY_PATH_DEPENDENT_CANONICAL_CONSUMPTION`
- `OTHER_MODULE_RULES_NOT_DEFOX_CONTRACT`
- `STOP_WINNER_BEHAVIOR_TESTS_UNTIL_POLICY_SPECIFIED`
- `NO_PRODUCTION_FIX_APPROVED`

## BN1 — 搜索与文档审计

审计 13 个相关源码/文档/配置文本文件（Defox、AVL、planarize、creasing、BP sweep）：
- 没有针对 Defox `L_eps_2_V_EV_EL` Q/AVL 的 normative representative-selection policy 文档
- 没有针对 Defox point_comp / representative tie-break 的测试
- 关键词命中只显示 comparator/实现注释、无关模块的吸附/去重/状态覆盖行为

## BN2 — Defox / AVL 代表点契约

无 normative policy；只有 implementation behavior：

- `conversion.js:34`：`point_comp` 为 epsilon-box comparator
- `conversion.js:55`：`Q = new AVL((vi, vj) => point_comp(...))`
- `conversion.js:63-68`：`Q.insert(vn)` 返回已有 vertex id 时 `V.pop(); VL.pop(); return j;`
- `conversion.js:196-197`：	extbf{intersection candidate} Q.insert(vx) 后注释仅 "point near existing point"，`vj` 仅用于判空，identity 被丢弃
- `avl.js:75/128/139`：`insert(x)` 注释 "adds x, or returns x equiv if already in set"；返回沿搜索路径遇到的首个 `x_`
- 无 tie-break、无 provenance priority、无 canonical coordinate/key、无 policy 文档
- `src/solver/defox/README.md` 只记录 vendored/patch/faceMap 等行为，无代表点选择 contract
- `index.js:132-136` 直接消费 `P/SP/SE`，无 representative 验证/canonicalization

结论：**Defox/AVL 的 survivor/z 选择是 path-dependent 实现行为，不是规范语义策略。**

## BN3 — 其他模块的策略候选（均非 Defox 契约）

- `planarize-bruteforce.js`（明确“实验，不接入主流程”）：
  - line77 注释 "代表坐标（用簇内第一个）"，使用并查集 cluster-first
  - 该规则只属于实验 planarize，不是主流程 Defox/Avl 的策略
- `crease-pattern-2d.js`：
  - `nearVertexTolerance` 默认 `?? 0`，仅当显式 >0 时交点吸附 nearest vertex（非 Defox）
- `crease-pattern-normalizer.js`：
  - `dedupeVertices` 按量化坐标 key 保留首次出现 Vertex（非 Defox）
- `cp-editor.js`：
  - `findVertex` 返回 tolerance 内首个顶点（UI CP 编辑器，非 Defox）
- boxpleat BP sweep：
  - `generalIntersector.js:106` 明确 "epsilon-equality is not transitive"、local decisions can contradict
  - `generalComparators.js` 有 event/status comparator tie-break key
  - `statusBST.js:29-47` 等价 key 线性扫描 overwrite value
  - 这些是 BP status queue 实现行为，不是 Defox point representative contract

## BN4 — 隐式语义消费链

1. `Q.insert` return → line endpoint mapping (`conversion.js:63-68`)
2. intersection candidate Q.insert → target discarded (`conversion.js:194-201`)
3. `P/SP/SE` 输出被 `index.js:132-136` 消费
4. downstream CP/CF/FC/BF/BI/BT/FO 全部继承选中的 vertex ids

即：**代码隐式把 AVL path 返回的 node id 当 canonical vertex representative，但没有任何 contract/validation/doc 定义这一语义选择。**

## BN5 — 结论与停止决定

- normative Defox/AVL representative policy：**不存在**
- implementation behavior：存在（返回路径首个 equivalent node）
- implicit semantic consumption：**确认**
- winner determinable from code policy：**否**
- 其他模块的吸附/去重/覆盖规则不能 retroactively 当 Defox winner policy

后续要解决 winner 问题，必须先定义：

1. 等价关系契约（是否传递、epsilon/local 语义、容差 owner）
2. 等价 vertex 的 representative identity/coordinate 规则
3. tie-break / canonical ordering / provenance 规则
4. 独立语义 oracle 与 downstream 验证要求
5. policy 的 owner 与验收测试

status：

`NO_NORMATIVE_REPRESENTATIVE_SELECTION_POLICY_IN_DEFOX_AVL_IMPLEMENTATION_BEHAVIOR_ONLY_NO_PRODUCTION_FIX_APPROVED`

## BN6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BM 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15
- BM winner baseline 保留：NO_PROVEN_SEMANTIC_WINNER
- BL boundary closure scope 保留

**BN 不批准生产接入或生产修复设计。**
