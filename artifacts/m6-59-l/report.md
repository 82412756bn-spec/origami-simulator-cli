# M6-59-L — Shadow Policy Engine Implementation & Replay（只读生产；G/H/I/J/K 冻结）

> 性质：独立 Shadow Policy Engine 实现 + K 阶段离线回放；**未改 `src/`、未改生产 BF/BI/CF/FC/EF/BT/ExF/ExE、未改 Production transitivity、未改 M6-59-I Adapter、未改 core_BF/pending/quarantine、未把 review/defer/quarantine 自动转 admit、未覆盖 G/H/I/J/K 冻结文件、未改 baseline、未提交生产代码**。
> 运行：`node artifacts/m6-59-l/repro-m6-59l.js`

## L1/L2/L3 — 引擎实现、规则目录与单元测试

- `shadow-policy-engine.js`：纯函数、无随机/时间/solver 依赖；确定性 canonical 输入 fingerprint（sha256，含 rule/engine version）；五决策 `admit/reject/quarantine/review_required/defer`；输出 `decision_id / constraint_id / decision / policy_rule_id / policy_version / reason / proof_level / provenance / input_fingerprint / eps_context / matched_rules / conflict_resolution`，并保留 `original_labels / primary_semantic / admission_class / formal_production_admission=false`。
- `l1-engine-contract.json`；`l2-rule-catalog-check.json`（8 条规则 ID 唯一、均在目录、版本 v1、无额外宽松规则）。
- `l3-engine-unit-tests.json`：**16/16 pass**，覆盖：premise invalid→reject；geometry false→reject；ambiguous→review_required；strict-inside→review_required；FaceHealth invalid→quarantine；topology pending→defer；quarantine 不自动 admit；eps-sensitive 保留 eps+review_required；unknown label→fail-closed review_required；missing provenance→fail-closed；多规则冲突严格优先级；重复同输出；字段/标签顺序 canonical；规则版本变化 fingerprint 区分；无匹配规则不默认 admit；admit 仅作为 `admit_candidate`（非生产 admit）。五种决策均被测试覆盖。
- L1 spec 对照：K5 规则目录 v1 实现完整，无新增宽松规则。

## L4 — K2 94,571 条全量离线回放

`l4-shadow-replay.json` · `l4-shadow-decision-registry.jsonl`（94,571 行） · `l4-k2-decision-diff.jsonl` · `l4-policy-rule-coverage.json` · `l4-spec-gap-registry.jsonl`
- 分母：K2 unique blocked constraints **94,571**（不复用 100,482 rows / 553,925 triple occurrences / 529,711 per-case unique triples / 25,073 pairs）。
- 引擎决策分布：**reject 64,714 · quarantine 20,658 · review_required 9,198 · defer 1 · admit 0**（`admit_candidate` 0）。
- 选中规则：PE-REJ-01 59,283 · PE-REJ-02 5,431 · PE-QUA-01 20,658 · PE-REV-01 1,939 · PE-REV-02 7,259 · PE-DEF-01 1（无 PE-ADM-01、无 PE-REV-99 selected）。
- fail_closed 0、provenance_missing 0、无匹配规则 0；多规则冲突 74,543（按 K5 优先级严格裁决）；**spec_gap 72,953**（记录于 `l4-spec-gap-registry.jsonl`）：`rule_overlap_facehealth_vs_ambiguous` 65,926（self-intersect 标签含 relation=ambiguous，同时命中 PE-QUA-01 与 PE-REV-01） + `rule_overlap_geometry_vs_facehealth` 7,027（zero-area/degenerate 同时命中 PE-REJ-02 与 PE-QUA-01）。
- 与 K2 决策差异 **22,807**，全部逐条记录且可追溯：
  - `K2_review_vs_K5_quarantine_facehealth_ambiguous_priority`: **20,658**（K2/H3 标签优先级把 ambiguous 映射为 evidence_insufficient→review_required；K5 规则同时匹配 PE-QUA-01 并按 quarantine>review 选择 quarantine）
  - `K2_defer_vs_K5_rule_catalog_decision(quarantine/reject)`: **2,149**（K2 对 FaceHealth/zero-area 用 defer；K5 catalog 用 quarantine/PE-REJ-02 reject）
  - 其余 K2 reject 62,565 与 review 9,198 完全一致；confusion matrix 见 `l7-decision-confusion-matrix.json`。
  - 未修改 K2 基线；差异归为 K5 rule catalog 与 K2 adjudication 决策定义/label-priority 不一致（非实现错误）。

## L5 — K1/K3 专项回放

`l5-k1-shadow-replay.json` · `l5-k3-core-shadow-replay.json` · `l5-eps-sensitive-policy-tests.json`
- K1（16,308）：`provably_irrelevant` 1,082 全部验证有 exact zero-area/degenerate 证书；`semantics_unresolved` 15,226 全部保留 ambiguous / self-intersect sampling-estimate 证据；failures **0**；保留 `j3_risk_impact` 原值；明确 triple 结论 ≠ constraint 级决策。
- K3（6 contradiction）：统一六例 = verified_under_admitted_policy **3** + verified_semantics_valid **2** + review_required **1**（flat_crane）；即除 flat_crane 外 **5 例已验证**（修正先前的“其他四个”表述）。单约束 core tuple 22/11 与 valid `["12","21"]` 保留；flat_crane eps 四档 {1e-4,1e-3,1e-2: proper-crossing; 0.1: endpoint-touch} 保留，engine 返回 review_required 且 eps_context 完整保留、不 admit。

## L6 — B 案例与基线不变量

`l6-b-complete-coverage-regression.json` · `l6-baseline-hash-check.json` · `l6-invariant-tests.json`（**7/7**）
- 三个 B 案例仍满足完整覆盖：brochurefold/mapfold/russianTriangle solved，blocked constraints 0、blocked triples 0、unconstrained 0、violations 0、checksum 与 K4 基线一致 (`all_checksum_match_k4=true`)。
- core_BF **132,437** · pending **72** · quarantine **68,908** 与 K/G 基线一致。
- G/H/I/J/K 目录文件 hash 全部未变；`git status -- src` clean。

## L7 — 覆盖率、混淆矩阵、确定性与安全审计

`l7-shadow-policy-coverage.json` · `l7-decision-confusion-matrix.json` · `l7-determinism-tests.json` · `l7-policy-safety-audit.md` · `acceptance-gates.json`（**8/8 pass**）
- 回放 checksum 两次一致（`0099cffb...e23c`）；重复/字段顺序/规则版本单测通过；deterministic=true。
- 无默认 admit；unknown label / 缺 provenance fail-closed；admit 仅 `admit_candidate`（replay admit=0）；eps-sensitive 保留 eps_context；pending/quarantine 未提升；K1 未决保留。
- K2 分母：94,571（不与 blocked rows/triple occurrences 混用）。

## 阶段决策
- Shadow Policy Engine 实现与离线回放通过，**只批准进入下一轮独立审议（例如 M6-59-M Policy Semantics Resolution）**。
- **不批准生产接入**；不批准自动恢复 blocked constraints；不批准调整 core_BF/pending/quarantine；不批准 solver/BF/BI 重构。
- 大量 `spec_gap`（72,953）与 K2-vs-K5 差异（22,807）是有效发现，需下一阶段在 K5/M 规则语义上裁决，不得为让引擎“看起来完整”而补入未经验证的几何规则。
