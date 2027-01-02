# M6-59-BU — Policy Decision Intake & Traceability Framework

**最终结论：**

- `POLICY_DECISION_INTAKE_FRAMEWORK_READY`
- `CONFLICT_AND_DEPENDENCY_GATES_AUTOMATED`
- `OWNER_DECISIONS_PENDING_NO_AUTO_FILL`
- `NO_PRODUCTION_FIX_APPROVED`

## BU1 — Intake Schema

Accepted owner decision record 必填：

- decision_id / requirement_id
- selected_option_id（必须在对应 decision 的 option 列表中）
- owner / rationale / scope / policy_version / effective_date
- exceptions（显式数组）
- evidence_refs（冻结证据引用）

Pending record 强制：

- selected_option_id / owner / rationale / scope / policy_version / effective_date = **null**
- agent_default / agent_choice = **null**

当前 **11/11 decisions 全部 PENDING_POLICY_OWNER_DECISION**，accepted ledger entries = **0**。

## BU3 — Conflict / Dependency Rules

6 条 HARD_CONFLICT：

- CF-01 non-transitive epsilon + permutation/tree invariance
- CF-02 current first AVL path + non-fixed order invariance
- CF-03 topology boundary representative + geometry-only oracle
- CF-04 fail-closed retain both + incompatible ambiguity policy
- CF-05 provenance-priority representative + geometry-only oracle
- CF-06 transitive cluster canonical + current first AVL path

2 条 INCOMPLETE_REQUIRES_CLARIFICATION：

- CL-01 fail-closed + P_SP_SE_EXACT_ONLY downstream scope
- CL-02 component-level grouping + geometry-only oracle

2 条 evidence dependencies：

- ED-01 topology representative/topology oracle requires topology-boundary evidence（当前不可用）
- ED-02 fixed-order-only policy requires explicit owner rationale/exception

## BU4 — Gate Automation

实际状态：

- accepted owner decisions：**0**
- pending decisions：**11**
- current evaluation：**GATE_CLOSED_INCOMPLETE_DECISIONS**
- policy contract gate：**CLOSED_AWAITING_ALL_11_OWNER_DECISIONS**
- oracle construction gate：**CLOSED**
- production change gate：**CLOSED_NO_PRODUCTION_FIX_APPROVED**

Fixture 验证（仅测试，不写入 ledger）：

- 完整 coherent fixture → `POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE`
- 冲突 fixture（D01 non-transitive + D05 invariance）→ `GATE_CLOSED_CONFLICT_DETECTED`（CF-01）
- partial fixture → `GATE_CLOSED_INCOMPLETE_DECISIONS`
- missing rationale → schema error `missing_rationale`
- topology oracle fixture → `GATE_CLOSED_EVIDENCE_DEPENDENCY`（ED-01）
- hash chain fixture：prev_hash/record_hash 链接验证通过

所有 fixture 标记 `FIXTURE_ONLY`，不是 owner decisions，不进入 accepted ledger。

## BU5/BU6 — 状态与验证

- actual policy contract complete：**false**
- validation **12/12**
- unit **22/22**
- property **20/20**
- gates **10/10**
- invariants **15/15**

status：

`DECISION_INTAKE_FRAMEWORK_READY_OWNER_DECISIONS_PENDING_NO_PRODUCTION_FIX_APPROVED`

## BU7 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 不变；G..BT 冻结未变；v2 未变；src clean

**BU 不替 owner 决策，不批准 oracle 开工或生产修复。**
