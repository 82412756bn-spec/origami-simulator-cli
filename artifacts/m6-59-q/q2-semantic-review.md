# Q2 — 三层语义模型

三层已分开：

1. **Geometry Fact**：relation/proof/independence/causal_relation/eps/missing evidence。
2. **FaceHealth Status**：self_intersect / zero_area / degenerate_sliver / valid / unknown。
3. **Policy Action**：reject / quarantine / review_required / defer / admit_candidate，并带 precedence_status、dual_status、conditions、unresolved_semantics。

## 170 条观测分布

- Geometry Fact：shared_cause=48，derived_from_facehealth=14，causal_unknown=108，independent=0，insufficient=0
- FaceHealth：{"degenerate_sliver":14,"self_intersect":108,"zero_area":48}
- Policy Action：{"quarantine":152,"reject":18}

关键约束：geometry fact false 不自动等于 FaceHealth invalid；FaceHealth invalid 不自动把 geometry 变成 independent exact；policy action 是独立层，不能回写证据层。
