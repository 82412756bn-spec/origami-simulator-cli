# M6-59-AG — Comparator Semantics Separation: Ordering vs Merge vs Representative Selection

**最终结论（并存）：**

- `ORDERING_RELATION_SEPARATION_REQUIRED`
- `EPS_MERGE_EQUIVALENCE_NONTRANSITIVE_CONFIRMED`
- `TRANSITIVE_CLOSURE_OVERMERGE_COST_CONFIRMED`
- `REPRESENTATIVE_SELECTION_INSERTION_ORDER_DEPENDENT`
- `COMPARATOR_FIX_SEMANTICS_UNRESOLVED_FAIL_CLOSED`

## AG1 — 三个职责被混在 point_comp 中

| 职责 | 当前实现 | 问题 |
|---|---|---|
| AVL/Q 排序 | point_comp eps 字典序 | 相等不传递；排序依赖 epsilon-box 链与 tree path |
| 几何合并/等价 | comparator==0 返回 existing node | 等价关系隐式编码进 comparator，无 provenance 检查 |
| 代表点选择 | 搜索路径遇见的 first node 存活 | survivor 依赖插入顺序/树形；下游坐标使用 survivor |

AF 证据：86 non-transitive merge events；33 survivor 进入最终 P；5 survivor 被下游使用，关联 19 SP / 20 face。

## AG2 — Order 候选

| 候选 | strict weak order | total | 与 eps merge 耦合 | 结论 |
|---|---|---|---|---|
| O1 current point_comp | 否 | 否 | 是 | current failure |
| O2 point_comp + id tie-break | 否（存在 ordering cycle 反例） | 否 | 是 | 不能单独作为修复 |
| O3 exact coordinate order | 是 | 是 | 否 | 有效 total order 候选，需独立 merge 层 |
| O4 grid bucket order | 是 | 是 | 是 | total order 但改变合并语义 |

关键反例：point_comp+id tie-break 在 epsilon 链上仍可构成 ordering cycle（见 ag2 JSON）。

## AG3 — Geometric merge 候选

- M1 current pairwise epsilon：非传递，依赖 insertion order；AF 86 events。
- M2 transitive closure：
  - closure components **11,889** vs production snap clusters **11,906**
  - max component **160** vs production max **151**
  - 多 production cluster 被 chain-merge 的组件：**11**，涉及 production clusters **28**、points **468**
  - 结论：transitive 但 over-merges，无 chain guard
- M3 grid bucket：
  - buckets **11,955** vs production 11,906（+49）
  - max bucket 111 vs prod 151
  - multi-cluster buckets 8；prod clusters split across buckets 45
  - 结论：transitive 但不等于 epsilon-box equivalence，boundary artifacts
- M4 fail-closed no automatic merge：安全语义 reference，不是算法修复

## AG4 — Representative selection 候选

| 规则 | 86 事件中改变 survivor | 性质 |
|---|---:|---|
| R1 current path survivor | 0 | insertion/tree dependent |
| R2 min coordinate lex | **42** | deterministic/permutation-invariant，但无 provenance priority |
| R3 min vertex id | **24** | id 由 discovery order 分配，仍可能 construction-order dependent |

下游暴露事件中 min_coord 改变 18/33 个（涉及 2 个唯一 survivor）。

## AG5 — 职责分离契约（提案，未批准）

1. **Ordering layer**：strict total order on canonical point identity（exact coords + stable provenance ID），comparator 内禁止 epsilon 等价，禁止 returning 0 for distinct points。
2. **Geometric merge layer**：显式 merge relation（symmetric/transitive 或显式 ambiguity），必须 bounded chain policy + provenance + fail-closed；禁止 comparator==0 隐式合并。
3. **Representative layer**：确定性 provenance-based selector，独立于 insertion/tree order；禁止 first-path survivor；记录 rejected candidates。

状态：**SEMANTICS_UNRESOLVED_FIX_NOT_APPROVED**。需要先定义 canonical point identity/provenance IDs、merge ambiguity policy 和 representative priority proof，再另行设计生产候选；AG 不改代码。

## AG6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AF 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 20/20

**AG 阶段不批准生产接入或生产修复设计。**
