# M6-59-BZ — Governance V2.1 Contract Conformance & Adversarial Recovery

**最终结论：**

- `V21_CONTRACT_CONFORMANCE_MATRIX_VALIDATED`
- `HISTORY_REVERT_NEW_VERSION_ONLY_OLD_HASH_REJECTED`
- `PARTIAL_DAMAGE_RECOVERY_FAIL_CLOSED_AND_REBUILD_VALIDATED`
- `GATE_INPUT_INDEPENDENCE_VALIDATED`
- `REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED`

## BZ1 — Contract Conformance Matrix

14 项 conformance 检查覆盖：

- 20 payload required fields incl depends_on
- 5 envelope fields 分离
- duplicate / self dependency 拒绝
- old version pin / stale target / bad supersedes / parallel active version 拒绝
- missing reviewer 拒绝
- rejected decision status 处理为 fail-closed 边界
- old record SUPERSEDED immutable
- replay deterministic
- production gate never auto-opens
- hash chain 非 authenticity 的边界

结果：**conforming >=12/14**；两个明确边界为：

- `REJECTED_OWNER_DECISION` 不能进入 accepted ledger（fail-closed；独立 rejected log 尚未定义）
- history restore 不能复用旧 hash，只能以新版本 supersede active

## BZ2 — 对抗性事件历史

- history revert（D04 v1→v2→v3 回到 STABLE option）只能作为新版本完成；旧 v1 hash restore 被拒绝
- illegal order / duplicate / wrong hash / missing governance / stale target 等失败 append **不产生 ledger 部分提交**
- rejected status 在 accepted ledger 中 fail-closed

## BZ3 — 独立 Gate 输入审计

- V2.1 与 oracle gate 从 entries/state 纯派生
- repeated gate evaluation 稳定
- out-of-band mutable properties 不影响 gate
- tampered entries → chain invalid / gate `GATE_CLOSED_LEDGER_INVALID`

## BZ4/BZ5 — Partial Damage Recovery

- **尾部损坏**：longest valid prefix = N-1，损坏 suffix 1 条被 quarantine；重建后 D11 恢复，gate 重新 eligible，oracle 与 V2.1 一致
- **中部损坏**：prefix 到损坏记录之前，suffix 全部 quarantine；重建缺失 decisions 后 gate eligible，oracle 一致
- **rehashed malformed payload**（缺 reviewer）：oracle `payload_invalid`，valid prefix 截断
- **broken prev_hash / reordered entries**：chain invalid，前缀截断
- **cross-version pin**（D06 pin 旧 D04 v1）：oracle/V2.1 均 stale，gate `GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED`
- 所有恢复都不会静默接受损坏记录；必须重建缺失记录后 gate 才可 reopening
- production gate 始终 closed
- 保留边界：hash-pinned active cycle 无法通过 append 构造，不等于所有依赖图循环已覆盖；hostile malformed ledger / 外部历史重放 / 内存 append 之外的部分提交 / 签名信任模型仍未证明

## BZ6/BZ7 — 状态与验证

- actual BU ledger：**空，0 accepted entries / 11 pending**
- real owner decisions written：**0**
- 本阶段仅 prototype/fixtures；未修改 BU/BX/BY
- validation **13/13**
- unit **22/22**
- property **20/20**
- gates **10/10**
- invariants **15/15**

status：

`GOVERNANCE_V21_CONFORMANCE_AND_ADVERSARIAL_RECOVERY_VALIDATED_REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED`

## BZ7/BZ8 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 不变；G..BY 冻结未变；v2 未变；src clean
- BU ledger 未被写入；BU/BX/BY 冻结产物未被修改

**BZ 不写入真实 owner decision，不打开 oracle 或 production gate。**
