# M6-59-Q — Precedence Evidence Adjudication

**阶段结论：`PRECEDENCE_PARTIALLY_CLOSED`**

## 1. P1-B 的 170 条：已逐条审议

170 条 constraint_id 全部唯一，并可 170/170 join 到 G4 逐对证据。

| 分类 | 数量 | 证据含义 |
|---|---:|---|
| independent_exact_geometry_confirmed | 0 | 独立 exact geometry 与 FaceHealth 对无共享面 |
| geometry_health_shared_cause | 48 | zero-area-face 共享根因 |
| geometry_derived_from_health | 14 | degenerate-sliver 派生 |
| causal_relation_unknown | 108 | exact geometry 对与 FaceHealth 对共享面，独立性未证 |
| proof_insufficient | 0 | 逐对证据不足 |
| metadata_or_provenance_incomplete | 0 | 元数据不足 |

**关键发现：170/170 的 exact geometry 对与 FaceHealth 对共享至少一个面。** 因此原有 P1-B 的“独立 exact geometry vs FaceHealth conflict”在真实 170 条中并未得到独立几何证据支持；原先把标签共现当独立证据会高估冲突。

## 2. 三层语义已固定

- Layer 1 Geometry Fact：relation / proof_level / independence / causal_relation / eps / missing evidence。
- Layer 2 FaceHealth Status：self_intersect / zero_area / degenerate_sliver / valid / unknown。
- Layer 3 Policy Action：reject / quarantine / review_required / defer / admit_candidate，含 precedence_status、dual_status、conditions、unresolved_semantics。

## 3. Topology pending + FaceHealth 零样本

真实 topology pending 2 条，均为 `cell_support_absent`；真实 topology+FaceHealth 共现 **0** 条。8 条合成组合只验证双状态可共存与 fail-safe，不构成真实 precedence 批准。

## 4. 独立验证

- 独立 evaluator 回放 170 条：reject=18、quarantine=152，决策变化 **0**。
- 测试 **14/14** 通过。
- 既有 94,571 条决策保持 reject=12534、quarantine=72837、review_required=9198、defer=2。

## 5. 仍然 unresolved

1. **topology pending + FaceHealth invalid**：真实共现 0，defer vs quarantine 的 primary/secondary 固定优先级未批准。
2. **hypothetical independent exact geometry + FaceHealth invalid**：真实 170 条中 0 条独立确认；reject vs quarantine 的 precedence 仍未批准。
3. topology pending + independent exact geometry：defer vs reject 未批准。
4. 108 条 causal unknown 的因果独立性仍是证据缺口，但政策动作 quarantine 可依 N2 F 在条件约束下保持。

## 6. 冻结与安全

- G/H/I/J/K/L/M/N/O/P 冻结目录哈希未变（238 个文件）。
- v2 hash 与 P 基线一致：`794815567db688228fdb9b87fbf65429ac91f8a1b1ed25069e09fbbc36cd2fca`。
- core_BF=132437、pending=72、quarantine=68908。
- `git status -- src`：clean。
- 无 blocked 恢复，无 pending/quarantine 晋升。

**Q 阶段不批准生产接入。** 生产接入仍需另立阶段评审灰度、回滚、可观测性、数据迁移、故障隔离与生产决策审计。
