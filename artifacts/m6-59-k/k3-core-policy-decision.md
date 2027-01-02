# K3 — Contradiction Core 语义复核与政策决定

> 输入：`j2-contradiction-audit.json`、`j2-unsat-core-registry.jsonl`、`j2-contradiction-reproduction.json`。产物：`k3-contradiction-policy-audit.json`、`k3-single-constraint-core-audit.json`、`k3-eps-sensitivity-audit.json`。

## 1. 六例结论

| 案例 | core 大小 | eps / health | 政策决定 |
|---|---:|---|---|
| Curved_curvedcrease2 | 16 | 无 eps / 无 health 特殊 | `contradiction_verified_under_admitted_policy` |
| Curved_shell6 | 72 | 无 / 无 | `contradiction_verified_under_admitted_policy` |
| Kirigami_miyamotoTower | **1** | 无 / 无 | `contradiction_verified_semantics_valid` |
| Origami_flat_crane | **2** | **eps-sensitive** / 无 | **`review_required`**（需独立 eps 政策） |
| Polygami_polygamiCross | 2 | 无 / 无 | `contradiction_verified_under_admitted_policy` |
| Tessellations_langOval | **1** | 无 / 无 | `contradiction_verified_semantics_valid` |

全部 6 例 core 的 required pairs 均为 `core_BF`；无 FaceHealth 特殊状态。

## 2. 单约束 core 语义（miyamoto / langOval）

- **Kirigami_miyamotoTower**：core 仅 ExF type1 `F=[38,79,105]`；pairs `[38,105]` BA0=2、`[105,79]` BA0=1 → tuple=`22`，而 `CON.valid[1]=["12","21"]` → 初始 assignment 立即冲突。前提有效（proper-crossing + f1f2 positive-area-overlap）；pair 全 core_BF；面 FaceHealth valid；因此是**语义合法的单约束与 EA 初始赋值矛盾**，不是无效约束。
- **Tessellations_langOval**：core 仅 ExF type1 `F=[0,115,108]`；pairs `[0,108]` BA0=1、`[108,115]` BA0=1 → tuple=`11` 不在 `["12","21"]` → 同样 valid constraint + EA 冲突。

## 3. flat_crane eps-sensitive core

- core：ExF type1 `[40,11,8]`（edge 104 / f3=8）+ ExE type0 `[8,34,40,11]`。
- edge-face 分类：eps=1e-4/1e-3/1e-2 → `proper-crossing`（raw_proper=1/proper=1/endpoint touches=2）；eps=0.1 → `endpoint-touch`（raw_proper=1/proper=0/endpoint touches=3）。
- J2 已验证删除 ExF core 项后恢复 sat；因此矛盾依赖该 eps-sensitive 约束。政策：`review_required`，需要独立 `eps_sensitive` 状态；不能静默按单一 eps 归类。

## 4. 其余三例
`curvedcrease2` / `shell6` / `Polygami` core 内约束 premise valid、pair 全 core_BF、无 eps/health/policy 未决依赖 → 在当前 admitted policy 下 contradiction 成立。
（subset-minimal ≠ 全局最小基数，也不自动证明所有 constraint 在几何语义上永久合法；此限制保留。）
