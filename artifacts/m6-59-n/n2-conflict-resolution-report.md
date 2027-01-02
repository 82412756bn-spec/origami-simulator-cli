# N2 — Reject × Quarantine 冲突专项审议

> 输入：M1 72,953 overlap constraints、M2 65,926、M3 7,027。产物：`n2-reject-quarantine-conflict-audit.json`、`n2-decision-precedence-registry.jsonl`（72,953 行）、`n2-causal-evidence-dedup.json`。

## 1. 逐条分类结果（72,953）

| 类别 | 数量 | 候选决策 | 依据 |
|---|---:|---|---|
| A premise 独立无效（结构证据） | **116** | reject | 结构标签（non_unique_quad/non_collinear_edges/relation:self）独立可验证 |
| B premise 有效 + FaceHealth invalid | **20,658** | quarantine | FaceHealth invalid 精确事实 |
| C premise invalid + FaceHealth invalid，独立 premise 证据不足 | **45,234** | quarantine（带 premise unresolved 标记） | **不得仅凭 generic premise_invalid 标签 reject** |
| D geometry 派生自 FaceHealth | **2,790** | quarantine（保留 causal derived） | sliver→degenerate-contact 明确派生 |
| E shared underlying cause | **3,689** | quarantine（保留 shared cause，不重复计为独立几何反证） | zero-area-face 同一缺陷 |
| F causal unknown | **466** | quarantine（带 causal_unknown unresolved 标记） | 仅标签共现，不推断因果 |
| 合计 | **72,953** | | |

## 2. 冲突规则裁决

- **reject 只用于有独立证据的 premise/structure invalid（A）**；generic premise_invalid 与 FaceHealth invalid 同时出现时（C）不作 reject，改为 quarantine + `premise_invalid_cooccurrence_not_independent` 标记。
- **FaceHealth invalid 优先于 derived/shared/unknown geometry**：D/E 不重复计为独立几何反证；F 保留 causal_unknown，不推断方向。
- **causal dedup**：shared 3,689 + derived 2,790 同一因果来源只计算一次；unknown 466 不推断。
- 结果：N2 候选决策分布 = reject 116 / quarantine 72,837（其余 overlap 组）。与 M candidate 的主要差异：C 类 45,234 从 reject 改为 quarantine。
