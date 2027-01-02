# S3 — FaceHealth 反事实不变性测试

- 场景数：10，pair 数：170
- 任意场景 method diff 的 pair：**170**
- 任意场景 relation diff 的 pair：**170**
- 任意场景 proof diff 的 pair：**170**
- 删除 FaceHealth（null）后几何结果不变：**170**
- 独立 geometry-only oracle 不变：**170**

关键场景：simple=false 导致 source faceRelation 从 exact clip 退化为 sampling-estimate；validity=self-intersecting 导致 ambiguous；health.convex=false 改变 convex-clip vs triangulation+clip 分派。结论：source path method dispatch 受 FaceHealth metadata 影响；独立几何 Oracle 路径不受影响。
