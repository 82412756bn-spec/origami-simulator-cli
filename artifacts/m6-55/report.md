# M6-55：B 方案属性与拓扑安全性验证（部分）

## A. 增强链完整性（最小案例）

| 阶段 | 原边 | nInner | t | 单调 | 顶点全在 | 新边重复 |
|---|---|---:|---|---|---|---:|
| after split | [0,2] | 1 | 0.005 | ✓ | ✓ | 1 |
| | [1,3] | 1 | 0.005 | ✓ | ✓ | 1 |
| after dedupe | [0,2] | 1 | 0.005 | ✓ | ✓ | 0 |
| | [1,3] | 1 | 0.005 | ✓ | ✓ | 0 |

去重删掉的是 `0_1`（a=1,b=0, EA=U）。

## B. 属性冲突

- 重复两边的 EA 相同（U/U，miyamotoTower 亦同）→ 去重暂未观察到属性损失
- 未测「EA 不同」的构造案例；splitEdgesAtVertices 无 provenance（sourceEdgeId），新段继承源边 EA

## C. miyamotoTower 去重 diff

- normalizeFaces: V143 E292 F144（dups 15_59 / 17_18 / 27_122）
- 去重后: E 289（删 3 条）
- `computeFaceOrders` → **vf-undefined（undefVf 3）**（回到 rebuildFaces 之前的状态，未到 cell/constraints）

## D. 84 例回归

未跑（无生产改动）。

## 未做

- EA 不同的冲突案例
- 84 例实验性去重回归
