# M1 — 72,953 spec_gap 分母与溯源审计

> 输入：`artifacts/m6-59-l/l4-spec-gap-registry.jsonl`、`l4-shadow-decision-registry.jsonl`。产物：`m1-spec-gap-denominator-audit.json`、`m1-overlap-membership.jsonl`（72,953 行）、`m1-overlap-combination-summary.json`、`m1-provenance-lineage-audit.json`。

## 1. 分母结论（重要）

| 口径 | 数值 |
|---|---:|
| spec_gap records | **72,953** |
| unique constraint_id | **72,953** |
| unique decision_id | **72,953** |
| unique case | **16** |
| unique triple | **N/A**（spec_gap registry 是 constraint 级 ExF/ExE，不携带 transitivity triple id；K1 的 16,308 triple 是独立分母，未混用） |
| `rule_overlap_facehealth_vs_ambiguous` | **65,926** |
| `rule_overlap_geometry_vs_facehealth` | **7,027** |
| 两组交集（同一 constraint 同时属于两组） | **0** |
| 并集 | **72,953** |

→ **72,953 就是 72,953 个唯一 constraint，不是 72,953 条规则匹配重数**；两组互斥（交集 0）。

其他：
- matched rules 数量分布：2 条规则 21,765；3 条 49,956；4 条 1,232。
- label 组合 68 种；rule 组合 10 种。
- provenance：每个 constraint 唯一决策 provenance `h3-semantic+ g4-registry`（unique provenance 值 1，constraints_with_multiple_provenance=0，lineage_resolved=72,953）。

## 2. 五个必须回答的问题
1. 两组是否互斥？ **是**（both_groups=0）。
2. 是否存在同一 constraint 同时属于两组？ **否**。
3. 72,953 是否等于 unique constraints？ **是**（72,953 = 72,953）。
4. overlap 是规则匹配冲突还是底层语义证据不一致？ **两者都有**：规则条件重叠由 labels 承载同一底层事实引起——self-intersect 标签同时带 `(relation=ambiguous)`（65,926），zero-area/sliver 标签同时带 geometry relation（7,027）；引擎按严格优先级裁决，但底层语义仍需 M2/M3 审查。
5. 是否存在重复映射/多对一 provenance？ **否**（每条 constraint 1 个 decision_id/provenance，无重复约束）。
