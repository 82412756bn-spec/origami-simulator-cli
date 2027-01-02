# K1 — 16,308 Potentially Relevant Triples 专项审计 / 两 Solved 政策评审

> 输入：`artifacts/m6-59-j/j3-blocked-triple-risk.jsonl`、`j3-two-solved-audit.json`、`j4-blocked-triple-risk-registry.jsonl`。
> 产物：`k1-potential-relevant-audit.json`、`k1-blocked-solution-impact.jsonl`（16,308 行，逐条可追溯）。

## 1. 结论分类（逐 triple，按证据规则）

| 结论 | 数量 | 规则 |
|---|---:|---|
| `provably_irrelevant` | **1,082** | 所有 blocked required pair 的关系都是 exact 确定性非正面积（zero-area-face / degenerate-contact / disjoint / boundary-touch），且无 ambiguous pair；证明证书：required pair 无合法层序变量，triple 在当前契约下不能成为合法约束 |
| `potentially_solution_relevant` | **0** | 未出现“blocked pair 可能合法且需保留可能影响”的独立证据（ambiguous 归入 C） |
| `semantics_unresolved` | **15,226** | 任一 blocked pair 关系为 ambiguous / sampling-estimate / self-intersect（几何关系或约束语义未定） |
| `insufficient_evidence` | **0** | — |
| 合计 | **16,308** | 全部有明确去向（`k1-blocked-solution-impact.jsonl`） |

按案例：
- `Popup_castlePopup.fold`（4,808）：`provably_irrelevant` 54、`semantics_unresolved` 4,754
- `Popup_popupSimple.fold`（11,500）：`provably_irrelevant` 1,028、`semantics_unresolved` 10,472

blocked pair 状态（pair 出现次数）：`ambiguous` 30,150（self-intersect 27,524 + ambiguous 2,626）、`zero-area-face` 2,108、`degenerate-contact` 34（均为多次 pair/triple 计数，非唯一）。

## 2. 两 solved 现状（仍为 A，不升级 B）

| 指标 | Popup_castlePopup | Popup_popupSimple |
|---|---:|---:|
| raw / eligible / blocked triples | 14,371 / 9,492 / 4,879 | 59,060 / 47,292 / 11,768 |
| accepted constraints | 1,844 | 888 |
| unconstrained vars | 2 | 0 |
| solutions_per_component (lim=5) | `[1,2,2,2,2,2,4,4,5]`（lower bound 2560） | `[1,5]`（lower bound 5） |
| uniqueness_proven | **false** | **false** |
| accepted constraint violations | 0 | 0 |
| potentially relevant blocked triples | 4,808 | 11,500 |
| K1 结论 | provably_irrelevant 54 + semantics_unresolved 4,754 | provably_irrelevant 1,028 + semantics_unresolved 10,472 |

**政策结论**：两例均维持 `A_solved_under_admitted_constraints`；不能升级为 B。0 violations 只证明“当前 accepted 约束集合有满足解”，**不证明原始完整问题存在该解、不证明唯一性**（多解 + unconstrained / blocked triples）。
