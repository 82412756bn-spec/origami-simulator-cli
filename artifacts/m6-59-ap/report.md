# M6-59-AP — point_comp Ordering Contract & AVL Path-Sensitivity Proof

**最终结论（并存）：**

- `AVL_REQUIRES_STRICT_WEAK_ORDERING`
- `POINT_COMP_VIOLATES_EQUIVALENCE_TRANSITIVITY`
- `POINT_COMP_HAS_ORDERING_CYCLE`
- `AVL_PATH_SENSITIVITY_PROVEN_ON_ACTUAL_EVENTS`
- `HISTORICAL_OUTPUT_CORRUPTION_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED`

## AP1 — AVL 比较器契约

`src/solver/defox/avl.js` 在以下操作依赖 comparator：

- `#path`（line75）：按 comp(x,node) 决定左右，comp==0 停止
- `#adj`（line87）、`insert`（line128）、`remove`（line175）、`next`（line184）、`remove_next`（line198）、`iter`（line215）

AVL 无 comparator 验证/无 tie-break fallback，假设严格弱序（strict weak ordering）：等价类传递、严格序传递、反对称。否则 tree invariant、合并等价类与 inorder order 不保。

## AP2 — point_comp 违反契约

**Equality 非传递反例（eps 归一化）**：
A=(-2.5eps,-2.5eps), B=(-2.5eps,-1.5eps), C=(-2.5eps,-0.5eps)
- cmp(A,B)=0
- cmp(B,C)=0
- cmp(A,C)≠0
→ equivalence transitivity **FAILS**

**Strict ordering cycle 反例**：
A=(-2.5eps,-0.5eps), B=(-0.5eps,-1.5eps), C=(1.5eps,-2.5eps)
- A<B
- B<C
- C<A
→ strict order transitivity **FAILS**，存在 ordering cycle

结论：point_comp 既非 strict weak order，也非 strict partial order；antisymmetry 在采样对上成立，但不弥补传递性失败。

## AP3 — AVL 路径敏感性

合成 cycle 点排列产生 3 种不同 inorder 顺序（分组仍为 3 个单点节点，但树/遍历顺序随插入顺序变化）。

**实际 AO 6 个会插入 Q 的 event points**：
- 720 个插入排列
- distinct final equivalence groupings：**5**
- production insertion order grouping：**e0,e1,e2|e3,e4,e5**
- 该 grouping 仅出现在 **240/720** 排列
- 其他排列得到不同 membership（例如 e0,e1,e2,e4,e5|e3）

**实际全部 7 个 raw event points**：
- 5040 个排列 → **5** 个 distinct groupings

即：path sensitivity 不只是 tree shape/survivor id 差异，而是 **最终 canonical equivalence grouping/membership** 会随插入顺序改变。

## AP4 — Production impact boundary

- 固定生产输入顺序 replay：P/SP/SE 与生产完全一致（deterministic）
- 当前 production grouping 是多个可能结果之一
- **未证明**当前固定顺序下历史 P/SP/SE 错误；也未逐项证明哪个 merge decision 改变了实际拓扑
- 受影响例子：event e4/e5 等在不同顺序下 attach 到不同 canonical group；下游 topology impact 需逐决策证明

## AP5 — 结论与所需后续

已证明：
- AVL comparator contract 被违反
- point_comp equality/strict order transitivity 失败
- 实际事件点 AVL path sensitivity 可改变最终 membership
- fixed production order 可重复，但 permutation invariance 不成立

未证明：
- 历史生产输出错误
- 各 merge decision 的下游拓扑影响
- 可保持全部语义的 comparator/merge fix
- survivor selection

status：**AVL_COMPARATOR_CONTRACT_VIOLATED_PATH_SENSITIVITY_PROVEN_NO_PRODUCTION_FIX_APPROVED**

## AP6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AO 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 17/17

**AP 阶段不批准生产接入或生产修复设计。**
