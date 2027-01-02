# M6-59-I — Shadow Transitivity Adapter（只读生产，G/H 基线冻结）

> 性质：独立 Shadow Adapter 设计/实现/回归；**未改 `src/`、未改 production constraints/conversion/solver、未改 BF/BI/CF/FC/ExF/ExE、未改 G/H 产物、未扩大 core_BF/BI、未回填 quarantine/pending、未静默跳过 triple、未把 blocked 计为 solver 成功、未改 baseline、未提交生产代码**。
> 运行：`node artifacts/m6-59-i/repro-m6-59i.js`

## I1 — Adapter 接口设计

`i1-adapter-contract.json` · `i1-adapter-design.md` · `i1-adapter-contract-tests.json`（**7/7**）
- Triple 输入：`triple_id/source_case/source_faces/required_pairs/source/provenance/original_order`；
- Pair 状态查询：`getPairState(a,b) -> {v_state, relation, proof, reason, bi_has}`；
- 互斥状态：`eligible` / `blocked_missing_pair` / `blocked_quarantine` / `blocked_pending` / `blocked_invalid_triple` / `blocked_contract_error`，带优先级与多诊断标签；
- 去重：canonical triple key，raw occurrence 与 unique triple 分开，保留 source variables/original order。

## I2 — Adapter 模块与单元测试

`i2-adapter.js` · `i2-adapter-unit-tests.json`（**10/10**） · `i2-adapter-provenance.jsonl`
- 覆盖 A–J：3 core→eligible；1/2 quarantine；pending；core 但 BI 缺键→contract_error；unknown→missing_pair；非法结构→invalid_triple；重复输入聚合 provenance；pair 顺序 canonical 不变；重复运行 checksum 一致。
- 模块 API：`canonicalPairKey/canonicalTripleKey/normalizeTripleInput/classifyTriple/processTripleOccurrences`。

## I3 — 8 个 Incomplete 专项回归

`i3-eight-case-regression.json` · `i3-eight-case-triples.jsonl`（全部原始 triple 逐条记录）
- 8 例合计：**raw_triples 194,847 = eligible 150,999 + blocked 43,848**；blocked 全部 `blocked_quarantine`（无 pending/contract_error/missing）；raw 恒等式成立。
- 逐例（raw/eligible/blocked）：curvedcrease2 593/561/32；shell6 3496/2523/973；miyamoto 7452/6183/1269；flat_crane 33988/26628/7360；Polygami 52622/47577/5045；castlePopup 14371/9492/4879；popupSimple 59060/47292/11768；langOval 23265/10743/12522。
- 缺失 pair 全部有 G/C/V 状态保留；没有生成任何不完整 solver constraint；没有用 quarantine pair 补 BI。

## I4 — 33 例全量回归（raw FC∩CF triples，Adapter）

`i4-all-33-regression.json` · `i4-all-33-triple-registry.jsonl` · `i4-blocked-reason-summary.json`
- 总计：**raw_triples 17,888,762 = eligible 17,334,837 + blocked 553,925**（恒等成立）；blocked 全为 `blocked_quarantine`；**contract_error = 0**。
- **16 例有 blocked，17 例无 blocked**（与 H2 潜在缺失 16/17 一致）；**raw 与 H2 扫描基线逐例一致**（`raw_matches_H2_scan=true`）。
- unique triples 6,307,990；duplicate occurrences 11,580,772；per-case unique missing pairs 合计 **25,073**；blocked unique triples（per-case sum）**529,711**。
- 覆盖全部 33 例（包含 9 个 complexity_exceeded 案例，Adapter 未因 solver 预算跳过分类）。

## I5 — Shadow Solver 集成（Adapter-aware）

`i5-shadow-solver-regression.json` · `i5-solver-provenance.jsonl` · `i5-g-vs-i-comparison.json`
- Shadow solver 使用 `i-shadow-solver.js`（type3 transitivity 仅从 Adapter 生成的 BT3 eligible entries 读取，**不再调用 production 动态 FC_CF_CC_Bf_2_Bt3**）。
- 状态分布（33 例）：**solved 12 · contradiction 8 · no_constraints 4 · complexity_exceeded 9 · incomplete 0**（G 基线：solved10 / contradiction2 / incomplete8 / complexity9 / no_constraints4）。
- **G 的 10 个 solved 全部保持 solved**（`g_solved_preserved=true`）；illegal_assigned_pairs = 0；`any_I_is_not_iterable=false`。
- **原 8 个 incomplete 的转变**（不再有 `I is not iterable`）：
  - contradiction 6：curvedcrease2, shell6, miyamotoTower, flat_crane, Polygami, langOval
  - solved 2：Popup_castlePopup, Popup_popupSimple
  - incomplete 0（无新异常）
- 说明：状态变化不是“异常消失”或“把 blocked 当成功”：blocked triples 未进入 BT3；solved 仅基于 accepted constraints + eligible triples；contradiction 由 solver 真实冲突返回。

## I6 — 不变量与工程隔离

`i6-invariant-tests.json`（**13/13**） · `i6-baseline-diff.json`
- core_BF 合计 **132,437**、pending **72**、quarantine **68,908**，与 G 基线一致；BI 未混入 pending/quarantine；所有 eligible triple 3 对均在 BI；raw triples 全部有去向（I3/I4）；repeat checksum 一致；G/H 文件 hash 未变；`git status -- src` clean。
- `i6-baseline-diff.json`：G baseline vs 重算无差异；G/H 文件哈希未变。

## 验收门槛（`acceptance-gates.json`，7/7 pass）
I1 contract tests 7/7 · I2 unit tests 10/10 · I3 8-case raw identity · I4 all-33 raw identity and H2 match · I5 g_solved_preserved & no I not iterable · I6 13 invariants · isolation src clean。

## 十个最终问题
1. **Adapter 是否完全消除了缺失 BI pair 导致的异常？** 是（在 Shadow Solver 集成侧）：I5 无 `I is not iterable`/无 `adapter_guard_triggered`，incomplete 从 8 降为 0；生产未改。
2. **8 个 incomplete 是否全部正确分类？** 是（I3 raw 194,847 = eligible 150,999 + blocked 43,848，blocked 全为 `blocked_quarantine`；原始 triple 全部有记录；每例均无 pending/contract/missing）。
3. **33 案例多少 eligible/blocked triple？** raw **17,888,762** = eligible **17,334,837** + blocked **553,925**（全 quarantine；0 contract error）；unique triples 6,307,990；16 例有 blocked/17 例无。
4. **25,073 个 quarantine pair 实际影响多少 unique triples？** 影响 **529,711** 个 per-case unique blocked triples（per-case unique blocked pairs 合计 25,073；blocked occurrences 553,925）。
5. **是否存在 core_BF 与 BI 映射不一致 contract error？** I4 **0**；I3 **0**；I2 合成测试 E 证明该分支可检测；无现实 contract error。
6. **Adapter 是否改变任何几何事实或变量准入结果？** 否：core 132,437 / pending 72 / quarantine 68,908 与 G 一致；BI 未混入 pending/quarantine；Adapter 只分类/阻断，不修改 G/C/V/R。
7. **G 的 10 个 solved 是否保持正确性证据？** 是：`g_solved_preserved=true`（10/10 仍 solved）；solver 逻辑除 transitivity 来源改为 adapter eligible BT3 外同源；illegal assigned 0。
8. **原 8 个 incomplete 是否变成可解释状态？** 是：6 个 contradiction + 2 个 solved（castlePopup/popupSimple）；没有 incomplete/异常；blocked triples 保留 provenance 未静默丢弃。
9. **是否具备进入 Shadow Transitivity Adapter 独立评审的条件？** 是：接口契约、单元测试、8 例回归、33 例全量、solver 集成、不变量与基线 diff 全部有产物可复现。
10. **是否具备生产重构评审条件？** **否**：Adapter 仅是 Shadow 验证；生产仍需 94,571 unique blocked 约束政策、FaceHealth 最终规则、strict-inside/boundary/ambiguous 类型语义、solver completeness/complexity budget 与全量几何/拓扑/约束正确性证据。**不批准生产重构。**
