# K4 — 三个完整覆盖 B 案例回归基准

> 输入：M6-59-J 的 B 状态三案例（`brochurefold` / `mapfold` / `russianTriangle`）。产物：`k4-complete-coverage-regression.json`、`k4-baseline-checksums.json`。

## 1. B 契约条件（冻结）

`solved_with_complete_constraint_coverage` 必须同时满足：
1. solver status = solved（按 Adapter 后的 shadow BT/BT3 求解）
2. accepted constraints/triples 全部满足（0 violations）
3. blocked constraints = 0
4. blocked triples = 0
5. unconstrained variables = 0
6. 重复运行 checksum 一致

任一不满足则如实降级，不得为保留 B 修改分类。

## 2. 回归结果（全部仍满足 B）

| case | core_BF | accepted ExF | accepted ExE | eligible transitivity triples | blocked constraints | blocked triples | unconstrained | violations | repeat checksum | 仍 B |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| SimpleFolds_brochurefold | 28 | 0 | 13 | 56 | 0 | 0 | 0 | 0 | true | **true** |
| SimpleFolds_mapfold | 28 | 0 | 13 | 56 | 0 | 0 | 0 | 0 | true | **true** |
| SimpleFolds_russianTriangle | 20 | 0 | 6 | 30 | 0 | 0 | 0 | 0 | true | **true** |

- 3/3 的 solver 状态 = solved；assignments、accepted 约束满足检查 0 violations；blocked 0；unconstrained 0；repeat checksum 一致。
- checksum 保存在 `k4-baseline-checksums.json`，作为后续政策调整的对照基线；任何政策变更若使这些案例不再满足 B，必须重跑 K4 并如实报告降级。
