# S2 — 170 条独立 Exact Pair 全量复核

- 复核总数：**170**
- 独立几何 Oracle 重算成立：**170**
- source method 与独立 method 一致：**170**
- 关系分布：{"boundary-touch":67,"disjoint":103}
- 方法分布：{"triangulation+clip":105,"convex-clip":65}
- source dispatch 受 FaceHealth 影响：**170**

独立 geometry-only 路径不使用 FaceHealth 参数，从原始 polygon 重新 triangulate/clip，170/170 得到 exact non-positive relation，与 R1-R3 分类一致。但生产/shadow faceRelation 通过 health.simple/health.convex 做 method eligibility，因此按 S2 分类规则全部归为 `exact_but_health_dependent_dispatch`。这回答了“独立重算成立 170/170，但 source 计算路径 dispatch 独立尚未成立”。
