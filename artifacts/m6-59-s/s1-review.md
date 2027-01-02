# S1 — Oracle 源码依赖审计

- `faceRelation` (oracle.js:187-269) 接收 healthA/healthB，使用 `health.validity` 做 collapsed-zero-area 短路、使用 `health.simple` 选择 sampling-estimate、使用 `health.convex` 选择 convex-clip 或 triangulation+clip。
- `validators.makeRelationCache` 把 `c.faceHealth[a]/b` 传入 faceRelation。
- E-lib `makeFastRelCache` 对任何 invalid health 直接返回 `health-shortcut` 并跳过几何计算；`makeR3Engine` 同样短路。
- 结论：源码路径存在 **health_affects_method_selection**、**health_affects_result_filtering**、**health_affects_proof_label**；E-lib 还 **health_affects_geometry_input**（跳过计算）。
- 只有传入 null health 时，faceRelation 才回退到 raw geometry 的 selfIntersections/isConvex 计算，形成 geometry-only 路径。
