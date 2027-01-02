# M3 — Geometry Invalid × FaceHealth 语义与因果审议（7,027）

> 输入：`m1-overlap-membership.jsonl` 中 `rule_overlap_geometry_vs_facehealth` 的 7,027 唯一约束。产物：`m3-geometry-facehealth-audit.json`、`m3-causal-relation-registry.jsonl`（7,027 行）、`m3-causal-summary.json`。

## 1. 因果分类结果

| 因果类别 | 数量 | 规则 |
|---|---:|---|
| `shared_underlying_cause` | **3,746** | 标签 `zero-area-face`：FaceHealth collapsed 与 geometry zero-area 同一底层缺陷（同一标签） |
| `geometry_derived_from_facehealth` | **2,814** | 标签 `face-health-invalid:degenerate-sliver (relation=degenerate-contact)`：sliver 面健康状态显式导出 degenerate-contact 关系 |
| `facehealth_derived_from_geometry` | 0 | 无证据 |
| `independent` | 0 | 无充分证据；未凭标签共现推断 |
| `geometry_invalid_only` | 0 | 无（此 overlap 组均含 FaceHealth 相关标签） |
| `unknown` | **467** | 共现但无显式因果证据（如 geometry disjoint/boundary + self-intersect）→ 保留 unknown，不推断因果 |

## 2. 结论
- 大部分 overlap（6,560 / 7,027）有**明确标签内因果证据**：zero-area 与 sliver relation 不是独立几何事实，而是 FaceHealth 异常的导出/共享底层原因；对这类候选政策不应按“geometry fact false → reject”一刀切。
- 467 条属于标签共现但无因果方向证据，必须保留 unknown，不能让标签共现推断“独立”或方向。
- Geometry invalid 与 FaceHealth invalid **不能简单合并为一个标签**：需在政策中区分（M5：derived/shared → quarantine；independent exact geometry → reject）。
