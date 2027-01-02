# T1 — Geometry-only Oracle Dispatch Decoupling Prototype

- API：`evaluateGeometryOnlyPair(polyA, polyB, cfg)`，无 FaceHealth 参数。
- 方法分派只来自 raw polygon：isSimplePoly / isConvexPoly / triangulate / clip。
- 170 条 replay：relation match **170/170**，method match **170/170**，fail_closed **0**。
- FaceHealth 10 场景反事实：**170/170** 不变（scenario_runs=1700）。
- topology pending pair 183/233 geometry-only 结果：positive-area-overlap，proof=exact，method=triangulation+clip。
- 未修改生产；候选 Ready for review，不是生产批准。
