# M6-59-CA — Trust Boundary, Rejected Decision Audit & Transactional Integrity

**主状态：TRUST_BOUNDARY_AND_ATOMICITY_VERIFIED_WITH_EXPLICIT_LIMITS**

> CA 只证明当前测试范围内的技术性质，不代替身份信任、治理授权或 owner 决策。任何未被证明的性质保留为未验证；mock verifier / fixture 通过不等于真实 authenticity 或真实 crash consistency。

## 1. 最终回答

1. **V2.1 到底能证明什么？** 只证明 **integrity**（payload/envelope/hash-chain 自洽）。不能证明 **authenticity**（提交者身份）、**authorization**（提交者是否有权提交该 decision）或 **non-repudiation**（可追溯提交证据）。CA2 的 mock verifier 只验证签名绑定字段、key rotation/revocation、授权表、owner/signer mismatch 等边界行为，不产生真实 authenticity。
2. **rejected decision 应采用哪一种结构？** 推荐 **R1 — 独立 append-only rejected log**，最小契约已给出 14 个字段；隔离性最好，不进入 accepted ledger、不改变 active/gate、不触发 supersede 或 stale 恢复，并可用 source_record_hash 为未来 R3 跨账本 lineage 留接口。R2 统一 ledger 易耦合 accepted 生命周期；R3 更强但工程/契约复杂度更高。仍需 owner 批准：rejection schema、reason taxonomy、提交来源/身份、保留策略、跨 ledger 关联政策等；本阶段未做正式契约变更。
3. **外部历史导入风险？** 存在重复导入、记录/sequence 冲突、旧 snapshot 覆盖、被 supersede 决策重新激活、跨 ledger 混淆等风险；CA4 18 个场景中仅完全有效且受 fixture 标记信任的导入被接受，重复导入被 quarantine，乱序/缺记录/旧 schema/旧快照/旧版本重激活被拒绝或隔离。注意 fixture 的 trusted flag 不是真实来源认证。
4. **append 故障点是否可能留下部分提交？** 在 **模拟范围内**：stage 1–9 故障均 NOT_COMMITTED（持久化旧状态不变）；stage 10–12（rename 后内存/快照/cache 故障）先进入 RECOVERY_REQUIRED / gate closed，重启后从 durable ledger 重建为 COMMITTED。没有未经检测的半提交被报告成功。**真实进程 kill、断电、真实文件系统/fsync 语义未测试（NOT_TESTED）**。
5. **BZ prefix recovery 是否有足够 lineage？** CA6 已补齐 lineage：original ledger hash、record count、prefix boundary、quarantine 来源索引、恢复前后 ledger hash、replay snapshot hash、gate、lineage descriptor 均可验证；prefix 10/11+quarantine1 与 prefix 5/11+quarantine6 均明确标记 original_history_complete=false，即不是完整原始历史。恢复产物是新审计产物，不覆盖原始证据；原始 quarantine 记录不能无重建直接回到 active。
6. **gate 能否抵御上述未验证输入？** CA7 矩阵中：authenticity 未验证、外部来源未验证、事务状态不确定、recovery lineage 缺失均在 fixture combined gate 被关闭；真实 gate 因缺少真实身份/签名/授权基础设施在所有 16 行均保持 closed，没有绕过路径。V2.1 单独 gate 不包含这些信任层信息。
7. **缺口分类：** 实现/技术证据缺口（真实 crash/fsync、真实外部导入 merge 语义、rejected log 正式实现）；外部信任基础设施缺口（真实身份、签名、授权注册表、key lifecycle、时间/审批系统）；治理政策未决定（rejected 记录契约与保留策略、import/trust 政策、D01–D11 等 policy owner 决策）。
8. **是否具备进入真实 owner decision intake 的技术条件？** **不具备。** 前置条件至少包括：owner 正式批准 rejected-decision audit 契约与 schema；提供真实身份/授权/签名/key lifecycle 基础设施；批准外部导入信任策略与跨 ledger lineage 规则；完成真实持久化/崩溃恢复设计与验证；完成 policy owner 对治理与 policy 决策的正式签署。当前 BU accepted ledger 仍为空、11 项 pending、真实 owner decisions 0、oracle/production gate closed。

## 2. 产物

- ca0-boundary-inventory.json
- ca2-authenticity-trust-model-audit.json
- ca3-rejected-decision-audit-design.json
- ca4-external-history-replay-audit.json
- ca5-crash-consistency-atomicity-audit.json
- ca6-recovery-provenance-audit.json
- ca7-cross-layer-gate-isolation.json
- ca8-fixture-matrix.json
- ca9-validation.json
- ca10-regression-freeze.json
- prototype/（mock trust verifier、R1 rejected audit、external import harness、tx simulator、recovery lineage）
- tests/
- repro-m6-59-ca.js

## 3. 验证摘要

- CA2 fixtures: 12/12
- CA3 lifecycle: 10/10; independence all=true
- CA4 scenarios: 18/18; accepted=1; quarantined=4; rejected=13
- CA5 simulated fault rows: 36; pre-commit NOT_COMMITTED=27; post-commit restart COMMITTED=9; half-commit success=0
- CA6 lineage cases: 5; all lineage verifiable=true; original history complete=false for all=true
- CA7 rows: 16/16; real gates closed all=true
- CA8 fixtures: 30; determinism 100 identical=true
- CA9 validation: 26/26
- unit: 20/20; property: 14/14; invariants: 20/20; acceptance gates: 11/11
- Regression: core_BF=132437; pending=72; quarantine=68908; 149=149/149; R4=20/20; noise=8 (false=0); V144=true; topology_pending=2; original8=8; X20=20; B4=4
- Freeze: G–BZ hashes unchanged=true; frozen files unchanged=true; v2 unchanged=true; P3 unchanged=true; src clean=true
- BU: accepted entries=0; pending=11; BU ledger empty=true; real owner decisions=0; production fixes approved=0; oracle gate=CLOSED; production gate=CLOSED_NO_PRODUCTION_FIX_APPROVED
