# K2 — 94,571 Unique Blocked Constraints 政策审议

> 输入：H3 语义分类 + G4 failure registry（只读）。产物：`k2-constraint-policy-decisions.json`、`k2-policy-decision-registry.jsonl`（94,571 行）、`k2-policy-category-summary.json`。
> 唯一约束 ID 规则保持：`file|source|type|F.join(",")`；原 100,482 行 → 94,571 唯一（5,911 重复行合并；多标签全部保留，主语义互斥）。

## 1. 决策定义

| 决策 | 含义 |
|---|---|
| `reject` | 有充分证据证明前提无效或几何事实不成立 |
| `admit_candidate` | 证据支持，但需通过 Shadow Policy Engine 完整准入检查（**不是**生产准入、不自动加入 core_BF） |
| `review_required` | 语义或几何证据尚不充分，需人工/更高精度复核 |
| `defer` | 需其他模块或未来设计（FaceHealth/拓扑）才能决定 |

## 2. 决策分布（唯一约束 94,571）

| 决策 | 数量 | 主语义来源 | 规则 |
|---|---:|---|---|
| `reject` | **62,565** | `determinate_invalid_constraint_premise_or_structure` 59,283 + `geometry_fact_false` 3,282 | K2-REJ-01/02 |
| `review_required` | **29,856** | `evidence_insufficient_or_ambiguous` 22,597 + `policy_undecided_strict_inside_or_review` 7,259 | K2-REV-01/02 |
| `defer` | **2,150** | `facehealth_or_zero_area_disallowed` 2,149 + `variable_not_admitted_topology_pending` 1 | K2-DEF-01/02 |
| `admit_candidate` | **0** | 无 blocked unique constraint 在无未决前提下具备充分证据 | — |
| 合计 | **94,571** | 与 H3 主语义基线一致 | |

按来源：
- ExF：reject 62,053 / review_required 29,165 / defer 1,851
- ExE：reject 512 / review_required 691 / defer 299

## 3. 特别类别处置（政策候选，非生产改动）

- `premise_invalid` / `strict-inside` / `boundary` / `endpoint` / `collinear` / `no-intersection` / `ambiguous` / `self-intersecting` / `zero-area` / `sliver` / `degenerate` / `CF-pseudo` / `non-unique ExE`：全部在 registry 保留原标签与主语义；未合并标签。
- `strict-inside`（7,259 唯一）：review_required（需按 ExF type1/type2 语义评审）。
- `ambiguous`（22,597 唯一）：review_required（禁止自动 admit）。
- FaceHealth/zero-area（2,149）：defer（需 FaceHealth 政策/修复）。
- topology pending（1）：defer。
- 确定 reject 的 62,565 唯一约束已有明确证据链（failed registry uid/标签/provenance）。
- **0 admit_candidate**：当前没有 blocked 约束在证据上可直接候选；政策分类完成率 ≠ 政策批准率。
