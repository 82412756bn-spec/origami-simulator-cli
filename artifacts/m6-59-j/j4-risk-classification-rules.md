# J4 — Blocked Triple 风险分类规则与口径

> 只读审计；不将 blocked triple 加入 BT3、不改变变量准入。产物：`j4-blocked-triple-risk-summary.json`、`j4-blocked-triple-risk-registry.jsonl`。

## 1. 统计口径（严格区分，不混用）

| 口径 | 数值 | 说明 |
|---|---:|---|
| blocked occurrences | **553,925** | 原始 triple 出现次数（raw 17,888,762 = eligible 17,334,837 + blocked 553,925） |
| per-case unique blocked triples | **529,711** | 每案例内按 canonical triple key 去重后的合计；**不是**跨 33 案例全局去重数（face id 按案例局部编号） |
| per-case unique blocked pairs | **25,073** | 每案例内至少出现在一个 blocked triple 中的一个非 core pair 的合计（同上，非跨案例全局） |
| cross-case global unique triple | 未计算/不定义 | 不同案例的 face id 不可直接合并；若要全局 ID 必须带 case 前缀（本文件 triple_id 已含 case） |

## 2. Cause 分类规则（每 unique blocked triple 取优先级最高的主因，并保留 pair 状态）

优先级（上→下）：
1. `topology_quarantine`：任一 required pair `v_state=V_topology_pending`（本数据集 0 条进入 blocked：pending 仅 72 pair，未出现在 blocked triple 中）
2. `facehealth_invalid`：任一 pair 为 quarantine 且 reason 含 `face-health-invalid` / `zero-area-face` / `sliver` / `self-intersecting` / `collapsed`
3. `ambiguous_evidence`：任一 pair relation=`ambiguous` 或 reason 含 `ambiguous`（sampling-estimate/灰带）
4. `geometry_invalid`：任一 pair relation ∈ {disjoint, degenerate-contact, boundary-touch, zero-area-face}（非正面积）
5. `policy_undecided_or_unresolved`：以上均不满足

## 3. Solution impact 分类规则（不凭 blocked reason 推断影响）

- 对 **solver status = solved** 的案例：
  - 若 blocked triple 的任一对 pair key 出现在该案例的 constrained variable 集合（accepted constraints + eligible transitivity triples 所引用的 pair）→ **`potentially_solution_relevant`**
  - 否则 → **`provably_irrelevant_to_current_constrained_solution`**
    - 证明依据：该 triple 的三个 pair 均不在当前已接受约束/eligible transitivity 所约束的变量集合内；在“当前 admitted constraints + 当前变量准入”下不改变已求解变量。
    - **限制**：不等于该 triple 在完整几何语义下永远无关；它仍属于 blocked/quarantine，未来若准入变更必须重新评估。
- 对 **solver status ≠ solved**（contradiction / complexity_exceeded / no_constraints）：
  - → **`insufficient_evidence`**（没有当前解可直接对照；不得声称无关）

## 4. 结果总览（J4）

- occurrences 553,925；per-case unique triples 529,711；per-case unique pairs 25,073。
- cause（per-case unique）：`facehealth_invalid 473,356` · `geometry_invalid 21,436` · `ambiguous_evidence 34,919`（合计 529,711）。
- impact（per-case unique）：`insufficient_evidence 513,388` · `potentially_solution_relevant 16,308` · `provably_irrelevant_to_current_constrained_solution 15`。
- 16,308 potentially_solution_relevant 全部来自两个新增 solved 案例：`Popup_castlePopup 4,808`（另有 15 provably_irrelevant）、`Popup_popupSimple 11,500`。
- 注意：所有 blocked triple 均在 registry 中保留 triple_id、faces、3 个 required pairs 的 G/C/V 状态、quarantine reason、cause/impact、occurrences、solver_status；未静默跳过。
