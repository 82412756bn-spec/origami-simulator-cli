# P2 — Proof / Unresolved Metadata Contract 评审

> 产物：`p2-metadata-contract.json` · `p2-proof-level-taxonomy.json` · `p2-unresolved-taxonomy.json` · `p2-legacy-canonical-mapping.json` · `p2-metadata-diff-registry.jsonl`（72,533 行） · `p3-*`。

## 1. 差异分类（72,533 O3 diff rows，逐条分类）

| 主类 | 数量 | 说明 |
|---|---:|---|
| `proof_granularity_mismatch` | **69,764** | v2 `artifact-level` vs reference `sampling-or-ambiguous`：粒度不同，不能视为语义等价 |
| `semantic_content_mismatch` | **2,007** | 一方 `exact` 另一方非 exact（proof strength 实质不一致） |
| `legacy_compatibility` | **762** | reference legacy `artifact-level-or-exact-label` 无法安全映射为 exact |
| `serialization_or_label_representation` | 0（主类） | 原始字符串差异但 canonical 相等时归此类；本批为 0 |
| `unresolved_scope_mismatch` | 0（主类） | **作为 secondary**：70,132 行有 unresolved diff（reference 多 `ambiguous_geometry_preserved`） |
| `missing_evidence_reference` | 0 | — |
| `unexplained` | **0** | 所有 diff 均已归类 |

说明：O3 diff rows 72,533；其中 70,132 行同时包含 unresolved 表示差异（secondary unresolved_scope_mismatch）；不能把 70,132 与 72,533 直接相加。O3 原始汇总：proof mismatch 72,379、unresolved mismatch 70,132、diff rows 72,533。

## 2. Canonical Metadata Contract（只读规范）
- 原始字段完整保留，canonical 字段并列输出；**decision 永不被 canonicalization 改写**，不把 policy decision 反向写成 proof。
- Proof taxonomy：`exact(5) > structural(4) > sampling_or_ambiguous(3) > artifact_summary(2) > inconclusive(1) > unknown/missing(0)`；`artifact_summary`/`sampling_or_ambiguous` 不得升级 exact；`artifact-level-or-exact-label` → `unresolved_granularity`（unresolved，保留 raw）；删除证据不得提升 rank。
- Unresolved taxonomy：规范 10 个标签（含 `AMBIGUOUS_GEOMETRY_PRESERVED`）；集合去重；未知标签保留为 `unmapped:<raw>`（ambiguous）；tags 只作审计元数据，不自动转决策；**不宣称缺标签=无歧义**。
- Legacy mapping：见 `p2-legacy-canonical-mapping.json`，每一 legacy 值给出 canonical/status/basis；无法安全映射保留原值并标 unresolved。

## 3. P3 全量 canonical 回放（94,571）
- mapping_status：`mapped` **92,380** · `unresolved_or_ambiguous` **2,191**。
- canonical 等价：equivalent **20,763** · proof_and_unresolved_diff **70,132** · proof_diff **3,676**（合计 94,571）。
- canonical proof equal **20,763**；unresolved equal **24,439**；unmapped/ambiguous registry 2,191 行；重复运行 checksum 一致。
- 结论：canonicalization 不改变任何 decision；把可安全映射的表示统一，把不安全映射（legacy 模糊/未知）保留为 unresolved，不制造 exact proof。
