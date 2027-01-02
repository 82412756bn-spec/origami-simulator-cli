# M6-59-BW — Governance Contract V2 & Ledger Lifecycle Prototype

**最终结论：**

- `GOVERNANCE_CONTRACT_V2_SCHEMA_ENVELOPE_SEPARATED`
- `LIFECYCLE_SUPERSEDES_AND_DEPENDENT_REVIEW_VALIDATED`
- `GATE_INTEGRATION_VALIDATED`
- `REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED`

## BW1 — Contract V2：Payload 与 Envelope 分离

- decision payload required fields：**19**
  - decision identity/option/status/owner/rationale/scope/policy_version/effective_date/exceptions/evidence_refs
  - reviewer / approval_reference / supersedes / dependent_decisions
  - candidate_impact / oracle_impact / production_gate_impact / decision_version
- ledger envelope required fields：**5**
  - record_id / sequence_no / prev_hash / record_hash / ledger_version
- **prev_hash / record_hash 属于 envelope，不属于 payload schema**
- hash-chain 仅证明结构性完整性，**不证明 owner/reviewer/approval 真实性**

## BW2/BW3 — Lifecycle Prototype

实测 scenarios：

- 空 ledger：`GATE_CLOSED_INCOMPLETE_DECISIONS`，missing 11
- 完整 11 decision fixture：
  - ledger entries 11
  - chain valid true
  - policy gate：`POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE`
  - oracle gate：`ORACLE_GATE_ELIGIBLE_PENDING_ORACLE_SPEC`
  - production gate：`PRODUCTION_GATE_CLOSED`

Supersedes 生命周期：

- 新 D04 版本 supersedes 旧 D04 active hash，dependent_decisions=[D06,D07]
- 旧 D04 状态 → `SUPERSEDED`；新 D04 → `ACTIVE`
- 旧 record 保留在 ledger 历史，不变
- D06、D07 标记 `REVIEW_REQUIRED`
- policy gate → `GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED`
- D06、D07 分别以新版本 supersede 后：
  - reviewRequired 清空
  - policy gate 重新 `POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE`
  - ledger 14 条，ACTIVE 11 / SUPERSEDED 3
  - hash chain 仍 valid

拒绝/篡改测试：

- duplicate without supersedes → rejected
- bad supersedes hash → rejected
- missing reviewer → rejected
- unknown dependent decision → rejected
- payload tamper → `RECORD_HASH_MISMATCH`

## BW4 — Gate Integration

- `oracle_impact=BLOCKS_ORACLE` → oracle gate `ORACLE_GATE_CLOSED_POLICY_BLOCKS`
- `production_gate_impact=REQUIRES_PRODUCTION_REVIEW` → production gate `PRODUCTION_GATE_CLOSED_REVIEW_REQUIRED`
- topology representative/topology oracle without topology evidence → policy gate `GATE_CLOSED_EVIDENCE_DEPENDENCY`
- **production gate 在任何场景都不会自动打开**

## BW5/BW6 — 状态与验证

- actual BU ledger 保持空：**0 accepted entries / 11 pending**
- 本阶段 real owner decisions written：**0**
- validation **12/12**
- unit **22/22**
- property **20/20**
- gates **10/10**
- invariants **15/15**

status：

`GOVERNANCE_CONTRACT_V2_LIFECYCLE_AND_GATE_PROTOTYPE_VALIDATED_REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED`

## BW7 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 不变；G..BV 冻结未变；v2 未变；src clean
- BU ledger 未被写入；BU/BV 冻结产物未被修改

**BW 只在 prototype/fixture 中验证治理契约与生命周期，不写入真实 owner decision，不打开 oracle 或 production gate。**
