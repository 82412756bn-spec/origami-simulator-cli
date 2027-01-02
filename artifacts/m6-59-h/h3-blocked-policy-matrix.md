# H3 — 100,482 Blocked Constraints 语义审计与政策矩阵

> 输入：`artifacts/m6-59-g/g4-constraint-failure-registry.jsonl`（只读基线，未修改）。
> 产物：`h3-blocked-constraint-unique-stats.json`、`h3-blocked-label-overlap.json`、`h3-blocked-semantic-classification.json`、本文件。

## 1. 唯一约束 ID 与去重口径

- 唯一约束 ID 规则：**`file|source|type|F.join(",")`**（F 保留约束面元组的顺序；source=ExF/ExE；type=0/1/2）。
- registry 行数：**100,482**
- 唯一约束数：**94,571**；被合并的重复行：**5,911**（同一约束从不同边/入口重复登记；标签并集保留）
- 来源分布（唯一 / 出现次数）：
  - ExF：93,069 / 98,958（type1 75,467/81,220；type2 17,602/17,738）
  - ExE：1,502 / 1,524（type0 813/813；type1 570/588；type2 119/123）
- 多标签唯一约束：1 标签 37,418；2 标签 54,995；3 标签 2,152；4 标签 6。
- **注意**：下文标签计数是多标签命中，不能相加与 unique/100,482 比较；唯一约束的主语义见 §3。

## 2. 标签 → 语义判定（回答 6 问）

每行依次回答：①几何事实不成立？②几何证据不够？③FaceHealth不允许？④变量不存在？⑤约束前提不成立？⑥政策未决？+ 推荐决定

| 标签 | 唯一约束 | ① | ② | ③ | ④ | ⑤ | ⑥ | 推荐 |
|---|---:|---|---|---|---|---|---|---|
| `premise_invalid` | 58,906 | 可能(取决于 pair) | 否 | 否 | 否 | **是** | 否 | 判无效/不入 BT；保留记录 |
| `premise_invalid_non_collinear_edges` | 245 | — | — | — | — | **是** | 否 | ExE 边对非共线，无效 |
| `premise_invalid_non_unique_quad` | 159 | — | — | — | — | **是** | 否 | 非唯一四元组，无效 |
| `required_pair_not_variable:relation:self` | 93 | — | — | — | — | **是** | 否 | 自引用 pair（同面），无效 |
| `premise_needs_review_strict_inside` | 9,953 | 否 | 是 | 否 | 否 | 待定 | **是** | 需按 type1/type2 语义验证，暂阻断 |
| `premise_needs_review_ambiguous` | 4,486 | 否 | **是** | 否 | 否 | 待定 | 是 | 保留 ambiguous；需更高精度 |
| `required_pair_quarantine:.*self-intersecting` | 67,195 | 否 | 是(非简单面) | **是** | 是(quarantine) | 否 | 是(分解政策) | quarantine；不自动提升；仅 per-face 分解证据后评审 |
| `required_pair_quarantine:.*degenerate-sliver` | 2,871 | 否 | 是 | **是** | 是(quarantine) | 否 | 是(阈值) | quarantine；多指标政策 |
| `required_pair_quarantine:ambiguous` | 3,445 | 否 | **是** | 否 | 是(quarantine) | 否 | 是 | quarantine/更高精度 |
| `required_pair_quarantine:degenerate-contact` | 2,075 | **是** | 否 | 否 | 是(quarantine) | 否 | 否 | 退化接触，非正面积 → 无效变量 |
| `required_pair_quarantine:boundary-touch` | 129 | **是** | 否 | 否 | 是(quarantine) | 否 | 是(边界语义) | 边界接触，非正面积 → 阻断 |
| `required_pair_quarantine:zero-area-face` | 3,746 | **是**(面积0) | 否 | **是** | 是(quarantine) | 否 | 否 | 零面积退化 → 阻断 |
| `required_pair_quarantine:CF/BF pseudo-variable (geometry disjoint)` | 583 | **是** | 否 | 否 | 是(quarantine) | 否 | 否 | 几何 disjoint → 阻断 |
| `required_pair_V_topology_pending:cell_support_absent` | 2 | 否 | 否 | 否 | 是(pending) | 否 | **是** | topology pending → 阻断直到 cell support |
| `required_pair_quarantine:.*self-intersecting/degenerate/zero` 等其他组合 | — | — | — | — | — | — | — | 按上述主因归类 |

## 3. 唯一约束主语义（互斥、取优先级规则）

优先级：constraint_premise_invalid > geometry_fact_false > facehealth_or_zero_area > evidence_insufficient > pending > strict_inside/review > other

| 主语义 | 唯一约束数 |
|---|---:|
| `determinate_invalid_constraint_premise_or_structure` | **59,283** |
| `evidence_insufficient_or_ambiguous` | **22,597** |
| `policy_undecided_strict_inside_or_review` | **7,259** |
| `geometry_fact_false` | **3,282** |
| `facehealth_or_zero_area_disallowed` | **2,149** |
| `variable_not_admitted_topology_pending` | **1** |
| 合计 | **94,571** |

说明：
- **确定无效**至少包括 constraint premise invalid（59,283）与 geometry fact false（3,282）及 zero-area/facehealth invalid（2,149）（部分可能和 premise 重叠，按主语义优先归类）；但具体决策仍需按标签组合复查（见 `semantic_sets_unique`）。
- **只是证据不足/政策未决**：evidence_insufficient 22,597（ambiguous）、policy_undecided 7,259（strict-inside 等）、pending 1（标签命中 2 条，主语义因与其它标签共存归入前者）。
- **可能合法但被当前准入政策排除**：ambiguous（22,597）+ strict-inside（7,259）+ pending（2 条 label）+ 部分 self-intersect 分解候选（Moosers `[28,312]` 等）需逐项评审；**不能直接恢复**。

## 4. F5 42,620 条 unresolved/manual 引用的去向

- 42,620/42,620 全部匹配到 blocked unique constraint（**unmatched = 0**），匹配到 **23,168** 个唯一 blocked 约束。
- 命中的标签（引用级）：self-intersecting quarantine 39,394；premise_needs_review_ambiguous 5,978；required_pair_quarantine:ambiguous 3,403；premise_needs_review_strict_inside 4,364；sliver 164；degenerate 188；premise_invalid 22；zero-area 223；boundary 24。
- 因此 F 的 unresolved/manual 引用没有静默丢失：全部进入 H3 registry 并可追到唯一约束与标签。
