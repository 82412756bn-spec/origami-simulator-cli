# R5 — 独立 Geometry Oracle 契约

契约核心：

1. 输入只能来自原始几何、明确允许的拓扑数据和 eps_context。
2. FaceHealth 标签不能作为几何真值或 proof 输入。
3. exact proof 必须可复核，记录 method、threshold_sensitive、eps_context。
4. sampling-only 必须标记，不得升级为 exact。
5. shared face 只是关联；shared cause 必须有独立上游依赖证据。
6. derived proof 必须带来源链。
7. unknown/missing fail-closed。

## 识别出的 Oracle 缺口

- GAP-1: faceRelation method eligibility uses health.simple/health.convex inputs
- GAP-2: E-lib buildShadowFast shortcuts self-intersect/degenerate-sliver to health-shortcut without geometry computation; G4 proof labels differ from D3 oracle exact proof
- GAP-3: topology pending pair 183/233 support missing in FC mapping though 28 cells cover intersection area
- GAP-4: Q1 shared-cause classification at label level over-attributed zero-area FaceHealth to geometry exact pair
- GAP-5: production does not consume independent support certificate or independent geometry evidence
