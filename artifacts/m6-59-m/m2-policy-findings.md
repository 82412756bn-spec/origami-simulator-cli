# M2 — FaceHealth × Ambiguous 语义审议（65,926）

> 输入：`m1-overlap-membership.jsonl` 中 `rule_overlap_facehealth_vs_ambiguous` 的 65,926 唯一约束。产物：`m2-facehealth-ambiguous-audit.json`、`m2-semantic-case-registry.jsonl`（65,926 行）、`m2-evidence-sufficiency.json`。

## 1. 分类结果（A–F）

| 类别 | 数量 |
|---|---:|
| A FaceHealth invalid 且 geometry fact 明确无效 | 0 |
| **B FaceHealth invalid 但 geometry relation 尚未确定** | **65,926** |
| C FaceHealth valid 但 geometry ambiguous | 0 |
| D FaceHealth 与 geometry evidence 均不充分 | 0 |
| E 标签冲突/来源错误 | 0 |
| F 其他 | 0 |

- 65,926/65,926 的标签是 `required_pair_quarantine:face-health-invalid:self-intersecting (relation=ambiguous)`（其中 18 条还带 `relation:self`）。
- 主语义分布：`determinate_invalid_constraint_premise_or_structure` 45,268；`evidence_insufficient_or_ambiguous` 20,658。
- 证据充分性：exact geometry proof **0**；sampling-only **65,926（100%）**；FaceHealth invalid 事实 **65,926**（self-intersect 检测精确）；geometry relation 未定 **65,926（100%）**；可据此 reject geometry **0**；可据此 quarantine FaceHealth **65,926**。

## 2. 核心回答：FaceHealth invalid 是否足以证明相关几何约束不可用？
**不足以单独证明“几何关系不存在/无效”，但足以将 face/pair 置于 quarantine 并禁止准入。**

- **FaceHealth invalid 是精确健康事实**：face self-intersecting，不能作为 core_BF 正常面；
- **geometry relation 未定**：非简单面只能 sampling-estimate（不能升级为 exact proof）；不能据此宣称正面积重叠或 zero-area；
- **因此**：不能因 FaceHealth invalid 自动把全部关联关系判 reject；也不能因 relation ambiguous 忽略 FaceHealth 的独立风险。正确候选处置：`quarantine`（FaceHealth invalid）并保留 `geometry_relation=ambiguous/sampling-estimate` 上下文；若约束 premise 本身 invalid（45,268 条），premise 规则可独立 reject，但不可把几何事实写死为假的。
- 与 M2/M5 关系：这解释了 L4 20,658 条 K2 review→L quarantine 差异——K2/H3 把 ambiguous 映射为 evidence_insufficient，而 L 规则按 quarantine>review 选了 quarantine；M2 证据支持“FaceHealth invalid 的事实足以 quarantine，同时 geometry unresolved 必须保留”。
