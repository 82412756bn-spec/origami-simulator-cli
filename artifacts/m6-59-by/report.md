# M6-59-BY — Independent Replay Oracle & Lifecycle Adversarial Audit

**最终结论：**

- `INDEPENDENT_REPLAY_ORACLE_AGREES_WITH_V21`
- `COMPLEX_DEPENDENCY_GRAPH_AND_TRANSITIVE_STALE_VALIDATED`
- `LIFECYCLE_BOUNDARY_AND_TRUNCATION_FAIL_CLOSED`
- `GATE_MONOTONIC_SAFETY_VALIDATED_NO_PRODUCTION_FIX_APPROVED`

## BY1/BY2 — 独立 Replay Oracle

- `prototype/independent-replay-oracle.js` 不 import governance-v21/governance-v2
- 独立实现：canonical hash、chain 验证、payload 校验、active/superseded 重建、reverse-BFS stale 传播、cycle DFS、gate 评估
- 与 V2.1 在以下场景 cross-check **全部一致**：
  - complete fixture
  - D04 supersede
  - D06/D07/D09 reapprove
  - repeated supersession D04 v2→v3
- 比较字段：active hash/version、superseded set、reviewRequired set、gate

## BY3 — 复杂依赖图与对抗性测试

- **Diamond/Fan-out**：D04→D06/D07→D09→D10，且 D06→D11
  - D04 supersede 后 stale：**D06,D07,D09,D10,D11**
  - 按依赖顺序 reapprove 后全部清空，oracle 与 V2.1 一致
- **Multiple upstream**：D04+D05 同时 supersede → D06、D09 stale；重批后清空
- **Duplicate dependency / self dependency**：schema 均拒绝
- **Mutual dependency via supersession**：两者互相依赖旧版本 pin 时双方 stale，gate 关闭；hash-pinned active cycle 无法通过 append 构造

## BY4 — 生命周期边界与事件顺序

- rejected append attempts（duplicate version、bad supersedes、missing governance、stale target、first supersedes non-null）全部抛错
- **失败 append 后 ledger 与 gate state unchanged**
- truncated ledger（前 5 条）：V2.1 与 oracle 一致，policy gate `GATE_CLOSED_INCOMPLETE_DECISIONS`
- parallel active version 被拒绝
- repeated replay 确定性一致

## BY5 — Gate 单调安全

- incomplete / stale / truncated / tampered / conflict / evidence dependency → policy gate **never eligible**
- tampered ledger：chain invalid，gate `GATE_CLOSED_LEDGER_INVALID`
- 只有完整 + 无 stale + 无冲突 + 无 evidence dependency 时 policy gate eligible
- production gate 在所有场景保持 `PRODUCTION_GATE_CLOSED` / `_REVIEW_REQUIRED`
- failed append 不改变 gate
- 单调安全检查全部通过

## BY6/BY7 — 状态与验证

- actual BU ledger：**空，0 accepted entries / 11 pending**
- real owner decisions written：**0**
- 本阶段仅 prototype/fixtures，不修改 BU/BX/BW
- validation **12/12**
- unit **22/22**
- property **20/20**
- gates **10/10**
- invariants **16/16**

status：

`INDEPENDENT_REPLAY_ORACLE_VALIDATED_COMPLEX_DEPENDENCY_AND_GATE_MONOTONIC_SAFETY_REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED`

## BY8 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 不变；G..BX 冻结未变；v2 未变；src clean
- BU ledger 未被写入；BU/BX/BW 冻结产物未被修改

**BY 不写入真实 owner decision，不打开 oracle 或 production gate。**
