# M6-59-H — Constraint Semantics Closure（只读）

> 性质：约束语义闭环与 transitivity 变量域审计；**未改 `src/`、未改生产 BF/BI/CF/FC/EF/BT/ExF/ExE、未改 transitivity 实现、未将 pending/quarantine 加入 core_BF/BI、未扩大变量域、未静默跳过约束、未把 incomplete 当 solved、未改 baseline、未提交生产代码**；未修改 M6-59-G 产物（只读基线）。
> 运行：`node artifacts/m6-59-h/repro-m6-59h.js`

## H1 — Production Transitivity Contract

`h1-transitivity-contract.json` · `h1-transitivity-callgraph.md` · `h1-transitivity-contract-tests.json`

源码证据（本项目 `src/solver/defox/`）：
- `constraints.js:19-22`：transitivity pair_maps `[A,B],[B,C],[C,A]`（即 1 个 triple 需要 **3 个 BI pair**）；`valid` line 31；`CON.implied` build 35-100。
- `conversion.js:768-793` `FC_CF_CC_Bf_2_Bt3(FC,CF,CC,[f1,f2],trans_count)`：从共享 cell 生成 f3 列表，**不接收 BI、不检查 pair 是否存在**；使用 CC 做 taco-tortilla 剪枝。
- `solver.js:118-122` `unpack_cons`：`type==3` 时调用 `FC_CF_CC_Bf_2_Bt3(...).map(f3 => [f1,f2,f3])`；`solver.js:214-216`（initial_assignment）、`47-50`（propagate）、`88-91`（get_components）、`282-285`（error_faces）都走该路径。
- `solver.js:11-30` `infer`：line 19-21 `BA[BI.get(M.encode_order_pair([x,y]))]`；若 pair 不在 BI → `BA[undefined]=undefined` → tuple 含 undefined → `tuple.join("")` 查 `CON.implied[3]` 失败 → `I=undefined` → line 24 返回 undefined。
- `solver.js:197-242` `initial_assignment`：lines 219-224 只比较 `I==conflict/alive/dead`（undefined 均不等）→ line 225 `for (const [i_,a_] of I)` → **`TypeError: I is not iterable`**。

四层契约拆分（详见 callgraph md）：
- 数据结构契约：`BI` 被当作全函数 Map（所有 infer 查询的 pair 都有定义）；`BA` 按 BI 索引。
- 变量域契约：生产 transitivity 隐式要求 `FC∩CF` 产生的每个 triple 的 3 个 pair 都在 BF/BI。
- 约束逻辑前提：transitivity 只要求 triple 有共享 cell + CC 剪枝，不要求三 pair 都是几何正面积。
- Solver 实现假设：无 `BI.get===undefined` 防御，无 `I===undefined` 检查。

测试（`h1-transitivity-contract-tests.json`）：**5/5 通过**（缺 BI pair 的 infer 返回 undefined；initial_assignment 抛 `I is not iterable`；BI 全时正常；unpack_cons 无 BI 检查）。

## H2 — 8 个 Incomplete 根因复现 + 33 例扫描

`h2-incomplete-case-audit.json` · `h2-transitivity-missing-pairs.jsonl` · `h2-all-33-case-scan.json` · `h2-root-cause-report.md`

- **8/8 同一根因**：所有 8 个 G incomplete 都复现 `I is not iterable`，且全部找到缺失 pair；缺失 pair 的 G/C/V 状态 **全部是 quarantine**（无 pending）；分类全部 `B/C/D`（production BI 输入契约与 Shadow BI 不兼容 + transitivity 缺必要 pair + 被准入政策排除的几何/健康边缘）。
- 逐例（core_BF / legacy BI / CC 后 triples / 缺失唯一 pair）：
  `Curved_curvedcrease2 231/268/593/26`；`Curved_shell6 1154/1796/3496/516`；`miyamotoTower 976/1244/7452/264`；`flat_crane 1151/1423/33988/272`；`Polygami 2052/2485/52622/413`；`castlePopup 1489/2613/14371/963`；`popupSimple 1189/1884/59060/626`；`langOval 976/3151/23265/1548`。
  缺失 pair 关系：ambiguous / degenerate-contact / disjoint / boundary-touch / zero-area-face。
- **33 例全扫**（raw FC∩CF，无 CC）：**16/33 有潜在缺失 pair，17/33 没有**；缺失状态合计 **全部 quarantine（25,073 对）**，无 pending。除 G 的 8 个 incomplete 外，另外 8 例（6ptHypar/Moosers/hypar/geometricPopup/FTpoly7/wedge/miura-ori/sharpangle）在 G 中因 complexity_exceeded 等未走 solver，但同样存在潜在缺失 pair。

## H3 — 100,482 Blocked Constraints 语义审计

`h3-blocked-constraint-unique-stats.json` · `h3-blocked-label-overlap.json` · `h3-blocked-semantic-classification.json` · `h3-blocked-policy-matrix.md`

- 唯一约束 ID 规则：`file|source|type|F.join(",")`。
- registry 行 **100,482** → 唯一约束 **94,571**（合并重复行 5,911）。来源：ExF 93,069 唯一/98,958 行；ExE 1,502 唯一/1,524 行。
- 多标签：1 标签 37,418 / 2 标签 54,995 / 3 标签 2,152 / 4 标签 6；**标签命中数不能直接与 unique 相加比较**。
- 唯一约束主语义（互斥优先级）：
  - `determinate_invalid_constraint_premise_or_structure` **59,283**
  - `evidence_insufficient_or_ambiguous` **22,597**
  - `policy_undecided_strict_inside_or_review` **7,259**
  - `geometry_fact_false` **3,282**
  - `facehealth_or_zero_area_disallowed` **2,149**
  - `variable_not_admitted_topology_pending` **1**
  （合计 94,571）
- **F5 42,620 unresolved/manual 引用**：**42,620/42,620 全部匹配到 blocked unique 约束（unmatched 0）**，对应 23,168 个唯一 blocked 约束；命中标签：self-intersect quarantine 39,394、premise_needs_review_ambiguous 5,978、required_pair_quarantine:ambiguous 3,403、strict-inside 4,364、sliver 164、degenerate 188、premise_invalid 22、zero-area 223、boundary 24。无静默丢失。

## H4 — 准入政策候选矩阵

`h4-facehealth-policy-matrix.json` · `h4-constraint-admission-policy.json` · `h4-policy-review.md`

- FaceHealth 6 状态政策候选（valid / folded-area-inconsistent 549 / self-intersecting 406 / degenerate-sliver-likely 384 / collapsed 31 / valid-thin-candidate 5）：仅 valid 可正常准入；其余 quarantine/待证明；folded-area-inconsistent 需查单位/三角剖分/面积定义；self-intersect 仅 per-face 分解证据；sliver 禁单一 iso 阈值；valid-thin 暂 ambiguous-health。
- 约束前提政策候选：proper-crossing 默认允许（带 eps-sensitive）；strict-inside 暂阻断需类型语义评审；boundary/endpoint/no/ambiguous/quarantine/pending/zero-area/degenerate 均阻断或 quarantine；ExE collinear+unique 可允许，non-collinear/non-unique 阻断。未修改生产规则。

## 验收门槛（`acceptance-gates.json`，6/6 pass）
H1 源码契约+5/5 测试 · H2 8/8 解释+33 扫描 · H3 100,482 行/94,571 唯一/42,620 映射 0 unmatched · H4 矩阵存在（6 Health +10 premises） · isolation `git status -- src` clean。

## 八个最终问题
1. **8 个 incomplete 是否同一根因？** 是：全部 `I is not iterable`，全部因 transitivity 需要的 pair 不在 shadow core BI（缺失 pair 全为 quarantine）。
2. **production transitivity 是否依赖超出 core_BF 的 BI pair？** 是：`FC_CF_CC_Bf_2_Bt3` 生成 f3 后 `infer` 需要 `[f1,f2],[f2,f3],[f3,f1]` 三 pair 全在 BI；shadow core BI 不含 quarantine/pending → 缺键即崩。33 例中 16 例潜在存在此问题（25,073 个缺失 pair，全部 quarantine）。
3. **缺失 pair 语义上是否必须成为变量？** 否（按当前契约）：8/8 缺失 pair 均属 quarantine（ambiguous/degenerate/disjoint/boundary/zero-area），没有 pending；不应把它们填回 BI/变量域；需要 domain-aware transitivity 契约/Adapter。
4. **哪些 blocked 约束确定无效，哪些只是证据不足？** 确定无效主语义：constraint premise/structure invalid 59,283 + geometry_fact_false 3,282 + facehealth/zero-area 2,149（按主语义互斥，部分可重叠）；证据不足：ambiguous 22,597 + policy_undecided(strict-inside/review) 7,259 + pending 1。
5. **哪些 blocked 可能是合法约束但被当前准入政策排除？** 主要是 `evidence_insufficient_or_ambiguous` 22,597、`policy_undecided_strict_inside_or_review` 7,259、topology pending 标签 2（主语义 1），以及 self-intersect 分解候选（如 Moosers `[28,312]`）——需逐项评审；不能直接恢复。
6. **FaceHealth 哪些分类需要更强几何证明？** folded-area-inconsistent（549）、self-intersecting（406，需 per-face 分解面积/拓扑证明）、degenerate-sliver-likely（384）、valid-thin-candidate（5）；collapsed（31）已是零面积。
7. **是否已具备设计 Shadow Transitivity Adapter 的条件？** 是（仅设计条件）：源码契约已查明、8/8 根因复现、33 例扫描完成、缺失 pair 状态明确；Adapter 应显式处理非 core pair（阻断/标记/不生成不可解 triple），严禁回填 quarantine/pending。
8. **是否具备生产重构评审条件？** **否**：transitivity adapter 未设计/未实现、94,571 unique blocked 语义政策未批准、H4 准入政策仍为候选、G solver 仅 10/33 solved（8 incomplete/9 complexity/2 contradiction/4 no_constraints），且未做生产替换回归。**本阶段不批准生产重构。**
