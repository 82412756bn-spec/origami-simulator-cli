# M6-59-BX — Lifecycle Replay, Version-Pinned Dependencies & Gate Consistency Audit

**最终结论：**

- `BW_LIFECYCLE_GAPS_CONFIRMED`
- `V21_VERSION_PINNED_TRANSITIVE_STALE_VALIDATED`
- `LEDGER_REPLAY_STATE_CONSISTENCY_VALIDATED`
- `REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED`

## BX1 — BW 生命周期缺口

确认三个 gap：

1. **无 version-pinned depends_on**：BW payload 无 depends_on；重新批准 D06 时不绑定新的 D04 版本
2. **仅直接 dependents stale**：D04→D06→D09 链中，supersede D04 只标记 D06，D09 不 stale
3. **无可独立重放的 ledger lifecycle**：BW 用内存可变 active/reviewRequired 状态；手动清空 reviewRequired/删除 active 后 hash chain 仍 valid

## BX2 — V2.1 契约

新增 payload 字段：

- `depends_on`：数组，项为 `{decision_id, record_hash, decision_version}`

规则：

- depends_on 不允许重复、不允许 self
- 目标 decision 必须 ACTIVE，且 record_hash + decision_version 必须匹配当前 ACTIVE
- 目标 decision 不能为 REVIEW_REQUIRED/stale
- supersede 后，旧 pin 的 dependents 直接 stale；stale 沿依赖图传递
- ledger replay 从不可变 entries 确定性重建 ACTIVE/SUPERSEDED/stale
- gate 只读 replay state，不信任内存状态

## BX3 — 生命周期与依赖测试

| 场景 | 结果 |
|---|---|
| 完整 11 decision fixture | chain valid，政策 gate eligible，replay == state |
| supersede D04 → v2 | D06、D07 直接 stale；D09 经 D06 transitive stale |
| D06 reapprove 绑定旧 D04 pin | **rejected** `DEPENDENCY_VERSION_MISMATCH` |
| D06 reapprove 绑定新 D04 pin | accepted |
| 全部 D06/D07/D09 reapprove | reviewRequired 清空，政策 gate 恢复 eligible，replay == state |
| shared dependency D05 supersede | D06 stale，D09 transitive stale；重批后清空 |
| repeated supersession D04 v2→v3 | 旧 v2 pin 的 D06 reapprove rejected；v3 pin accepted |
| tamper ledger payload | replay chain invalid `RECORD_HASH_MISMATCH` |

## BX4 — Gate 一致性

- gate 使用 replayLedger 状态计算，不依赖内存可变 reviewRequired
- 完整/pending/冲突/stale/evidence-dependency 场景均 fail-closed
- production gate 永远保持 `PRODUCTION_GATE_CLOSED` / `_REVIEW_REQUIRED`

## BX5/BX6 — 状态与验证

- actual BU ledger：**空，0 accepted entries / 11 pending**
- real owner decisions written：**0**
- 本阶段只在 BX prototype/fixtures 中验证，未修改 BU/BW
- validation **13/13**
- unit **22/22**
- property **20/20**
- gates **10/10**
- invariants **16/16**

status：

`LIFECYCLE_REPLAY_VERSION_PINNED_DEPENDENCIES_GATE_CONSISTENCY_VALIDATED_REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED`

## BX7 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 不变；G..BW 冻结未变；v2 未变；src clean
- BU ledger 未被写入；BU/BW 冻结产物未被修改

**BX 不写入真实 owner decision，不打开 oracle 或 production gate。**
