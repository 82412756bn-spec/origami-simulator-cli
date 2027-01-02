# M4 — Geometry Relation 与 eps 语义矩阵

> 产物：`m4-geometry-relation-taxonomy.json`、`m4-relation-evidence-registry.jsonl`、`m4-eps-sensitivity-matrix.json`、`m4-flat-crane-independent-audit.json`。

## 1. 关系分类（严格分离，不合并接触关系）

taxonomy 共 **11** 类：`proper_crossing`、`strict_inside`、`boundary_touch`、`endpoint_touch`、`collinear_overlap`、`zero_area`、`degenerate_contact`、`disjoint`（额外补充）、`ambiguous`、`sampling_estimate`、`unknown`。

每类记录：exact/approx、proof method、eps 依赖、FaceHealth 依赖、sampling 依赖、能否证明 positive-area overlap、能否证明 zero_area、是否存在 eps-sensitive。
- exact 可证明正面积：proper_crossing（edge crosses face interior，context-dependent）/ strict_inside（语义待定）；
- exact 可证明零面积/非正：zero_area、disjoint；
- sampling-only：ambiguous、sampling_estimate（非简单面；不得当 exact proof）；
- boundary_touch/endpoint_touch/collinear_overlap/zero_area/degenerate_contact 全部分开保留。

## 2. eps 与 flat_crane 独立复核

| eps | class | raw proper | proper | endpoint touches |
|---:|---|---:|---:|---:|
| 1e-4 | proper-crossing | 1 | 1 | 2 |
| 1e-3 | proper-crossing | 1 | 1 | 2 |
| 1e-2 | proper-crossing | 1 | 1 | 2 |
| 0.1 | endpoint-touch | 1 | 0 | 3 |

- **稳定几何事实**：eps≤1e-2 时 proper-crossing（raw proper 1 存在）；
- **阈值敏感事实**：eps=0.1 时分类为 endpoint-touch（端点容差吞掉交点）；
- **精度不足**：否（raw 交点存在）；
- **政策未决定**：eps-sensitive 独立状态尚未批准。
- 不得因 eps=0.1 的 endpoint-touch 抹去其他 eps 的 proper-crossing 证据；flat_crane contradiction 依赖该 ExF 约束（J2 core necessity），因此政策上必须 `review_required` + 保留 eps_context，不能自动 admit。
