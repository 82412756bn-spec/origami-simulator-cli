# M6-47 IO 边界面过滤 / normalizeFaces 修复验证（只读实验）

## Task A — 全 B 面过滤（3 例）

| 文件 | 模式 | F | undefVf | layer-order | 错误 |
|---|---|---:|---:|---|---|
| Curved/curvedcrease2 | orig（过滤） | 47 | 2 | ✗ | vf-undefined |
| | keep（全保留） | 48 | **0** | ✗ | crash: reading 'push' |
| | diag | 47 | 2 | ✗ | vf-undefined |
| Polygami/polygamiCross | orig | 104 | 4 | ✗ | vf-undefined |
| | keep | 105 | **0** | ✗ | crash: reading '1' |
| | diag | 105 | **0** | ✗ | crash: reading '1' |
| Tessellations/langWedgeDoubleFaced | orig | 230 | 19 | ✗ | vf-undefined |
| | keep | 231 | **0** | ✗ | precision-error |
| | diag | 230 | 19 | ✗ | vf-undefined |

- 被丢的面都是 **face 0（全 B 边的外边界环）**
- keep 能消掉 undefVf，但立刻撞下一个错误（crash / precision-error），没有 faceOrders
- diag 规则（全 B 面仅当它覆盖「别的面都没覆盖的顶点」才保留）：只对 polygamiCross 生效
- curvedcrease2 / langWedge 的 undefVf 顶点其实**被面覆盖但面图不连通**（不是 coverage 问题）

## Task B — miyamotoTower normalizeFaces

- before: V135 E272 F121 · after: V143 E292 F144
- report: crossings 8（split 16，+8 顶点）、tSplits 4、faces 144
- undefVf after = [37, 50, 110]（原覆盖面 5 / 4 / 1 个 → 现在 0 个）
  → 重建面（extractPlanarFaces）没覆盖这 3 个顶点
- 面图 1 个连通分量（所以是 coverage 不全，非连通性）
- dupEdges 3 · zeroLen 0 · degenerateFaces 0

## Task C — 84 例回归（keep-all-B monkeypatch）

- orig 13 ok → keep 2 ok
- 11 个原本 ok 的案例失败：face-edge-missing ×7、vf-undefined ×3、assign-error ×1
- → keep-all 不能作为全局规则

## 结论

keep-all-B 能消除 3 例 undefVf，但把 84 例成功数从 13 拉到 2 → **不能纳入正式实现**。
diag（coverage 条件保留）只救 1/3，且该例之后仍失败。
