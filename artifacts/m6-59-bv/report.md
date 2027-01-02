# M6-59-BV — Schema Completeness & Ledger Integrity Audit

**最终结论：**

- `BU_SCHEMA_GOVERNANCE_GAP_CONFIRMED`
- `BU_LEDGER_EMPTY_NO_CURRENT_CORRUPTION`
- `V2_PROTOTYPE_VALIDATED_NOT_APPLIED`
- `NO_PRODUCTION_FIX_APPROVED`

## BV1 — Schema Field Gap

BU schema 当前 required_fields（11 项）：

- decision_id
- requirement_id
- selected_option_id
- decision_status
- owner
- rationale
- scope
- policy_version
- effective_date
- exceptions
- evidence_refs

缺失的预期 governance/traceability 字段（7 项）：

- **reviewer**
- **approval_reference**
- **supersedes**
- **dependent_decisions**
- **candidate_impact**
- **oracle_impact**
- **production_gate_impact**

- BU validator 只检查 owner/rationale/scope/policy_version/effective_date、exceptions、evidence_refs 与 option membership
- BU ledger writer 只加 prev_hash/record_hash，不校验 governance 字段、不检查 supersedes/duplicate decision
- BU gate evaluator 不读取 reviewer/approval_reference/impact 字段
- BU 的 valid fixture 在缺少上述字段的情况下仍被判为 `POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE`

结论：**schema completeness gap 成立**；当前没有任何 owner decision 被接受（11 pending、0 accepted ledger），所以这是 latent gap，不是当前已污染 ledger。

## BV2 — Ledger Integrity

- actual ledger：空文件，entries=0，accepted ledger entries=0
- hash-chain fixture：prev_hash/record_hash 验证通过
- writer gap：`appendLedger` 没有 governance 字段校验、没有 supersedes/duplicate-decision 版本约束
- classification：`LATENT_LEDGER_INTEGRITY_GAP_NOT_CURRENTLY_TRIGGERED`

## BV3 — Validator Behavioral Audit

构造一个仅含 BU 旧字段的 ACCEPTED fixture：

- BU validator 返回 **0 errors**
- 没有触发任何 missing governance field 错误
- 直接证明该旧 validator 会接受缺 reviewer/approval_reference/supersedes/dependent_decisions/impact 字段的记录

## BV4 — Gate Evaluator Audit

当前 gates 全部关闭，但 evaluator 只依赖 decision status / schema errors / conflicts / dependencies：

- 不读取 governance 字段
- 不读取 candidate_impact / oracle_impact / production_gate_impact
- 不要求 approval_reference/reviewer
- 无法区分“合法审批记录的 impact”与“未完整治理的决策”

## BV5 — Prototype V2 Validation（不应用到 BU）

prototype：`prototype/policy-record-v2.schema.json`

新增字段：

- reviewer
- approval_reference
- supersedes
- dependent_decisions
- candidate_impact
- oracle_impact
- production_gate_impact
- decision_version

行为验证：

| 测试 | 结果 |
|---|---:|
| old v1 complete fixture 被 V2 拒绝 | **true**（缺 reviewer/approval_reference/impact 等） |
| V2 complete fixture 通过 | **true** |
| V2 missing governance fixture 被拒绝 | **true**（>=7 errors） |
| same decision 无 supersedes 被拒绝 | **true** |
| supersedes + hash chain 两记录通过 | **true** |
| dependent_decisions / impact enum 校验 | **true** |

V2 prototype 只在 BV artifact 中验证，**未修改 BU 冻结产物**。

## BV6/BV7 — 状态与验证

- BV7 validation **12/12**
- unit **22/22**
- property **20/20**
- gates **10/10**
- invariants **16/16**

status：

`BU_SCHEMA_GOVERNANCE_GAP_CONFIRMED_V2_PROTOTYPE_VALIDATED_BU_UNMODIFIED_NO_PRODUCTION_FIX_APPROVED`

## BV8 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 不变；G..BU 冻结未变；v2 未变；src clean
- BU 11 pending / 0 accepted 未变；oracle/production gates 仍关闭

**BV 不收集 owner decision，不打开 oracle 或 production gate，不修改 BU。**
