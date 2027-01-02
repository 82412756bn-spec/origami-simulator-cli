# M6-59-C · 约束语义审计与契约（ExF / ExE / transitivity）

> 设计评审；不修改生产代码。数据来源：`constraints.js`、`conversion.js:603-793`、`solver.js:115-119`、M6-59-B `exf-semantic-audit.json`。
> 结论：**不能统一要求 proper crossing**；必须按约束类型定义几何前提，且约束引用必须能追溯到 BF/BI 或显式 quarantine。

## 1. 四类约束与现有生成入口

| 类型 | name | pair_maps（`constraints.js:9-22`） | 上游生成入口 |
|---|---|---|---|
| 0 | taco-taco | `[A,B,C,D]` → 6 pairs | `ExE_fill_BT`（`conversion.js:627-675`），choice=7；Edge Edge 交叠 |
| 1 | taco-tortilla | `[A,B,C]` → `[A,C],[C,B]` | `ExE_fill_BT`（choice 0/3/5/6）与 `ExF_fill_BT`（f1f2 overlap=1） |
| 2 | tortilla-tortilla | `[A,B,C,D]` → `[A,C],[B,D]` | `ExE_fill_BT`（choice 1/2）与 `ExF_fill_BT`（f1f2 overlap=0，F=[f1,f2,f3,f3]） |
| 3 | transitivity | `[A,B,C]` → 3 pairs | 动态 `FC_CF_CC_Bf_2_Bt3`（`conversion.js:768-793`），`solver.unpack_cons`（`solver.js:118-121`） |

## 2. 现有 ExF 的几何前提是什么（代码事实）

`ExF_fill_BT`（`conversion.js:677-716`）：
1. 对每个 `SC[i].length == 2` 的 segment i，取 `F = CF[c1] ∩ CF[c2]`（穿越该 segment 的面）；
2. 对 `SE[i]` 里的每条 edge e（无论 e 是否覆盖整个 segment），`ExF[e].add(f)`；
3. 生成约束时：`EF[e].length==2` 取 `[f1,f2]`，`f1f2 = BI.has(f1,f2)`；若 1→type1 `[f1,f2,f3]`，否则 type2 `[f1,f2,f3,f3]`。
4. **没有对 edge e 与 face f3 做几何关系判定**；`CF[c1]∩CF[c2]` 即被当作“穿越”。

**M6-59-B 实测（33 例，223,385 条 ExF 约束，eps=1e-3 互斥分类）**：
| Type | proper-crossing | boundary-contact | strict-inside | no-intersection | total |
|---|---:|---:|---:|---:|---:|
| 1 taco-tortilla | 155,951 (85.7%) | 10,421 (5.7%) | 15,012 (8.2%) | 678 (0.4%) | 182,062 |
| 2 tortilla-tortilla | 35,461 (85.8%) | 2,351 (5.7%) | 3,421 (8.3%) | 90 (0.2%) | 41,323 |

eps 迁移：proper 193,622 (1e-4) → 178,888 (1e-1)；boundary 10,333→26,387。
→ **"没有 proper crossing"不等于约束无效**：`strict-inside`（边整段在面内部）可能仍是合法的“面覆盖边内部”语义，需逐类型论证；`boundary-contact`/`no-intersection` 更像前提不成立，但也要保留 `ambiguous` 与证据。

## 3. 建议的几何前提（设计草案，先评审，不直接改代码）

用 `EdgeFaceRelation` 的独立 flags 为每类写出**允许前提**：

| 约束类型 | 建议前提（候选，待评审） | 明确排除/降级 | 证据/理由 |
|---|---|---|---|
| ExF type1 (`taco-tortilla`) | （a) `FaceRelation(f1,f2)=positive-area-overlap`；(b) f3 与 edge e 的关系 ∈ {`proper-crossing`, `strict-inside`}（边界接触/共线/无交不算）；(c) 所需 pairs (f1,f3),(f3,f2) 可验证 | boundary-contact/collinear-only/no-intersection → 记 `premise-fail` 并 quarantine；ambiguous → quarantine | taco-tortilla 需 f1-f2 重叠且 f3 穿过/覆盖边；M6-59-B 显示 type1 14.3% 非 proper |
| ExF type2 (`tortilla-tortilla`) | （a) `FaceRelation(f1,f2)` 不为 positive-area-overlap（disjoint 或 degenerate-contact 需区分）；(b) f3-edge ∈ `proper-crossing`/`strict-inside`；(c) 所需 pairs (f1,f3),(f2,f3) | 同上；`f1f2` 若为 ambiguous 则 quarantine | M6-59-B type2 14.2% 非 proper；类型判定本身依赖 BI 现状，需 oracle 取代 `check_overlap` |
| ExE type0 (`taco-taco`) | 两条 edge 同 segment 且**共线重叠**（`collinear-overlap`，SE 共段）；四个面两两关系符合 `valid[0]` 交叠图；`e1,e2` 各自 2 面；face health valid | 非唯一四元组（M6-59-B 检出 176 条）→ quarantine | ExE 前提不是“穿越”而是“折叠后边共线重叠”；`edge_pair_sin_angle` 250 条非平行需复核 |
| ExE type1/2 | 同上（共线边对）+ `pairs` 存在；type2 的 `f1,f2` 不重叠；面健康检查 | 同上 | M6-59-B ExE total 42,536：type0 41,257 / type1 1,115 / type2 164 |
| transitivity type3 | `f1,f2,f3` 共享同一 cell（`FC[f1]∩FC[f2]` 的 cell 含 f3）且 **三对 FaceRelation 均 positive-area-overlap**（或至少非 degenerate 的 cell 证据）；需 CC 约简 | ambiguous / 缺 cell → quarantine；不一次性物化 | 现有 `FC_CF_CC_Bf_2_Bt3` 只用 FC/CF；需用 oracle 验证 |

**关键设计原则**：
- **禁止**把所有 ExF 改成“必须 proper crossing”的单一判据（会删掉严格在面内的合法边/面关系）。
- **禁止**因 `BI.get(pair) === undefined` 而 `debugger` 后崩溃（现状 `conversion.js:622-624`）或静默跳过；必须产生结构化 `constraint_premise_violation` 记录。
- `check_overlap(p, BI)`（`conversion.js:614-615`）的循环语义应替换/补强：先由 Geometry Oracle 判 FaceRelation，再查 BI；BI 缺失变成 `contract-violation` 而不是类型选择信号。

## 4. 约束 provenance 契约

每条约束记录（schema）：
```json
{
  "constraint_id": "BT:ExF:e138:type2",
  "type": 2,
  "F": [71, 113, 112, 112],
  "source": "ExF",
  "source_ref": {"edge": 138, "segment": 45, "cells": [694, 119]},
  "required_pairs": [[71,112],[112,71]],
  "pairs_status": [{"pair":[71,112],"in_BI":false,"face_relation":"degenerate-contact","quarantine":true}],
  "premise": {"edge_face_relation":"boundary-contact","eps":"1e-3","proof":"exact"},
  "validation": "failed-quarantined | passed",
  "reason": "premise-fail / missing-pair / ambiguous"
}
```
- 生成器必须：验证每个 required pair 在 `BI` 或 `BI_quarantine`；缺则记录并**阻断该约束进入可求解 BT**（在只读诊断模式中落盘，不静默丢）。
- 求解器只读 `BT` 中 `validation=passed` 的约束；quarantine 清单进入报告。

## 5. Transitivity 与规模

- 现有 `FC_CF_CC_Bf_2_Bt3`（`conversion.js:768-793`）在 `solver.js:118-121` 的 `unpack_cons` 中按需生成 `[f1,f2,f3]`，并做 `CC` 约简（`FC_BF_BI_BT_2_CC` 729-766）。
- M6-59-B：33 例原始 `FC∩CF` 三元组 **19,406,122**（`honeycombKiri` 单个 case 10,398,300；来自 1 个 cell 含 276 面）；变量 161,220 中 160,960 至少一个三元组。
- 设计：**禁止一次性物化**；采用 lazy expansion（已有方向）+ cache + 上限阈值 + CC 剪枝（见 `complexity-design.md`）。
- 语义前提：现 transitivity 只用 cell 三方共现；设计建议增加 `FaceRelation` 三对 positive 验证（或至少记录 oracle 校验结果），但不得把 19M 的三元组全部预先验证（lazy per-variable）。

## 6. 反例映射（对应 counterexample-matrix）
- miyamoto `[71,112]`：ExF 两条约束（`[71,113,112,112]`/`[112,46,71,71]`）`premise=boundary-contact/deg`，`required_pairs (71,112)/(112,71)` 不在 BI → 应 `validation=failed-quarantined`，不得崩溃。
- B1 8 对：所需 pair 应该在 BF（builder 修复后），约束 `pairs_status in_BI=true` → passed。
- Polygami 36 对：face 121/122/133 `zero-area-face/ops`，约束涉及它们需 quarantine；不静默生成。
- ExF 14.3% 非 proper：按类型与几何 flag 分层，`strict-inside` 不默认拒绝；`boundary/no` 列出待评审。
- ExE 176 非唯一四元组：quarantine + 报告（`ExE_fill_BT` 注释要求 unique 但无检查）。
