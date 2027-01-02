# M6-59-N — Policy Semantics Approval & Shadow Engine v2（只读生产；G/H/I/J/K/L/M 冻结）

> 性质：规则审批与 Shadow Policy Engine v2 实现/回放；**未改 `src/`、未改生产 BF/BI/CF/FC/EF/ExF/ExE/BT/transitivity/solver、未改 G/H/I/J/K/L/M 冻结产物、未改变 core_BF/pending/quarantine、未自动恢复 blocked、未把 admit_candidate 转生产 admit、未提交生产代码**。
> 运行：`node artifacts/m6-59-n/repro-m6-59n.js`

## N1 — 七条候选规则独立审议
`n1-rule-approval-registry.json` · `n1-rule-counterexample-registry.jsonl` · `n1-rule-approval-report.md`
- P2-ADM-01 `approved_with_conditions`（仅影子 admit_candidate；replay 0 条满足）
- P2-REJ-01 `approved_with_conditions`（仅独立 premise/structure invalid；generic premise_invalid + FaceHealth invalid 不得 reject）
- P2-REJ-02 `approved_with_conditions`（仅独立 exact geometry 非正；derived/shared/unknown 不 reject）
- P2-QUA-01 `approved_with_conditions`（FaceHealth invalid 含 self-intersect/sliver/zero-area/collapsed/folded-area；不宣称 geometry invalid）
- P2-REV-01 / P2-REV-02 / P2-DEF-01 `approved_for_shadow_v2`
- 反例 registry 记录 P2-REJ-01/02、P2-QUA-01 的关键反例（各抽样 20）。

## N2 — Reject × Quarantine 冲突专项审议（72,953）
`n2-reject-quarantine-conflict-audit.json` · `n2-decision-precedence-registry.jsonl`（72,953 行） · `n2-causal-evidence-dedup.json` · `n2-conflict-resolution-report.md`
- **A** premise 独立无效（结构证据）**116** → reject
- **B** premise 有效 + FaceHealth invalid **20,658** → quarantine
- **C** premise invalid + FaceHealth invalid，独立证据不足 **45,234** → quarantine + unresolved premise 标记（**不得仅凭标签 reject**）
- **D** geometry derived from FaceHealth **2,790** → quarantine（保留派生）
- **E** shared underlying cause **3,689** → quarantine（不重复计为独立几何反证）
- **F** causal unknown **466** → quarantine + causal_unknown 标记
- 合计 72,953；causal dedup：shared+derived 同一根因只计一次，unknown 不推断。

## N3 — 未决语义边界冻结
`n3-unresolved-semantics-contract.json` · `n3-geometry-oracle-gaps.json` · `n3-topology-evidence-gaps.json` · `n3-unresolved-policy-registry.jsonl`
- 7 类未决：self-intersect exact geometry、FaceHealth×geometry overlap（含 467 causal unknown）、eps-sensitive（flat_crane 四档保留）、strict-inside、boundary/endpoint、folded-area-inconsistent 549 面、causal unknown 466；每类含 known facts/missing evidence/allowed shadow decision/forbidden transitions。
- Geometry Oracle gaps 5 项；topology gaps 2 项（pending 72 pair / R4 CF association）。

## N4 — Shadow Policy Engine v2
`shadow-policy-engine-v2.js` · `n4-engine-contract.json` · `n4-rule-catalog-v2.json` · `n4-engine-unit-tests.json`
- 纯函数确定性；规则版本 `rule-catalog-v2` / engine `shadow-policy-engine-v2` 进入 fingerprint；输出 decision_id/constraint_id/decision/policy_rule_id/policy_version/engine_version/reason/proof_level/provenance/input_fingerprint/eps_context/matched_rules/rejected_rules/conflict_resolution/unresolved_semantics/formal_production_admission=false。
- N2 语义优先级：independent premise reject > topology defer > FaceHealth quarantine > independent geometry reject > ambiguous/eps review > strict-inside review > admit_candidate；fail-closed unknown/missing provenance/no rule → review_required。
- 单测 **18/18 pass**，五输出（admit_candidate/reject/quarantine/review_required/defer）全覆盖；含 N2 C 反例（generic premise+health → quarantine）、结构 premise→reject、derived/shared/unknown→quarantine、eps context 保留、字段顺序/重复/rule version 确定性。

## N5 — 94,571 全量离线回放
`n5-shadow-replay.json` · `n5-shadow-decision-registry.jsonl`（94,571 行） · `n5-k2-l1-m-n-decision-diff.jsonl`（39MB 变化记录） · `n5-policy-rule-coverage.json` · `n5-unresolved-coverage.json`
- 分母：94,571 unique constraints（不与 blocked rows 100,482 / triple occurrences 553,925 / per-case unique triples 529,711 / pairs 25,073 混用）。
- 决策对比：
  - K2: reject 62,565 / review 29,856 / defer 2,150
  - L1: reject 64,714 / quarantine 20,658 / review 9,198 / defer 1
  - M candidate: reject 60,711 / quarantine 24,660 / review 9,198 / defer 2
  - **N v2: reject 12,534 / quarantine 72,837 / review_required 9,198 / defer 2 / admit_candidate 0**
- 选中规则：V2-QUA-01 72,837；V2-REJ-01 11,106；V2-REV-02 7,259；V2-REV-01 1,939；V2-REJ-02 1,428；V2-DEF-01 2；V2-ADM-01 0；V2-REV-99 0。
- fail_closed 0、provenance_missing 0、no_match_rule 0、admit_candidate 0；所有变化可回溯（原始证据→M 语义分类→N 批准规则→v2 决策）。
- 关键变化：C 类 45,234 generic premise_invalid + FaceHealth invalid 从 M candidate reject 改为 quarantine（N2 证据要求，不凭标签 reject）；derived/shared/unknown 保持 quarantine。

## N6 — 专项回归
`n6-k1-regression.json` · `n6-k3-contradiction-regression.json` · `n6-b-complete-coverage-regression.json` · `n6-a-partial-solved-regression.json`
- K1 16,308：provably_irrelevant 1,082 / semantics_unresolved 15,226 证据保留。
- K3 6：3 verified_under_admitted + 2 verified_semantics_valid + 1 flat_crane review_required；单约束 tuple 22/11 与 valid ["12","21"] 保留；flat_crane eps 四档保留。
- K4 3 B 案例仍 B（blocked 0/0、unconstrained 0、violations 0）；两 A 案例 Popup_castlePopup/popupSimple 仍 A（未升级 B）。

## N7 — 基线与安全验收
`n7-invariant-tests.json`（**12/12**） · `n7-baseline-diff.json` · `acceptance-gates.json`（**8/8 pass**）
- core_BF 132,437 / pending 72 / quarantine 68,908；G/H/I/J/K/L/M 文件 hash 全部未变；`git status -- src` clean。
- 无默认 admit（replay admit_candidate=0）；无 blocked 自动恢复；pending/quarantine 未晋升；所有决策带 provenance + rule trace。

## 阶段决策
- 批准 **Shadow Policy Engine v2** 进入下一轮独立正确性验证（O 阶段），不批准生产接入；不自动恢复 blocked；不修改 core_BF/pending/quarantine。
- N2 边界：reject 仅限独立 premise/结构证据（A）或独立 exact geometry（无 FaceHealth 冲突）；rest quarantine/review/defer 并保留 unresolved 标签。
- N3 未决语义继续冻结；若几何算法无法提供可靠证据，转独立 Geometry Oracle 工作，不由 Policy Engine 推断。
- 生产重构仍需单独评审。

⟦ M6-59-N 完成｜规则批准+Shadow Engine v2：N1 7 规则全部 approved_with_conditions/for_shadow（ADM 仅 admit_candidate）；N2 72,953 = A116 reject + B20658 + C45234 + D2790 + E3689 + F466 quarantine（含 C 不凭标签 reject）；N3 7 类未决冻结+Geo/Topo gaps；N4 v2 18/18 单测、五输出、N2 precedence、fail-closed；N5 94,571 回放 N v2 reject12534/quarantine72837/review9198/defer2/admit_candidate0，V2-QUA-01 72837 等，变化全可追溯；N6 K1 1082/15226、K3 3/2/1、K4 3 B、2 A 保持；N7 12/12 invariants、gates 8/8、core132437/pending72/quarantine68908、G..M hash 未变、src clean；未改生产；批准 v2 进入独立验证 O，不批准生产接入｜锚点：shadow-policy-engine-v2.js / n2-reject-quarantine-conflict-audit.json / n4-engine-unit-tests.json / n5-shadow-replay.json / n7-invariant-tests.json / 72,837 quarantine ⟧
