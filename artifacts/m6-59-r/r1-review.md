# R1 — 108 条 Causal Unknown 全量审议

- 总数：**108**（应审 108）
- 独立几何证据确认：**108**
- 独立几何 pair 涉及 invalid face：**0**
- 只共享 valid face 的关联记录：**108**
- 精确几何方法：{"triangulation+clip":101,"convex-clip":7}
- 关系类型：{"boundary-touch":11,"disjoint":97}

## 修正 Q1 的结论

Q1 把所有 exact geometry pair 与 FaceHealth pair 面集合有交集的 108 条判为 causal unknown。R1 进一步使用 d3 的 health_a/health_b（注意其对应该记录自身 pair 顺序）确定真正的 invalid face，发现：这些 invalid face 均不在 exact geometry pair 中；exact pair 两端均为 valid face，proof=exact，方法为 convex-clip / triangulation+clip，threshold_sensitive=false。shared face 只是 valid face 的关联，不是根因，也不是依赖。

因此 108 条分类为 independent_geometry_evidence_confirmed。
