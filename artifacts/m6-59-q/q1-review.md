# Q1 — 170 条真实共现逐条审议

- 总数：**170**（constraint_id 唯一：true）
- 独立 exact geometry 确认：**0**
- shared cause：**48**
- derived from FaceHealth：**14**
- causal relation unknown：**108**
- proof insufficient：**0**
- metadata/provenance incomplete：**0**

## 关键发现

1. 170 条均能 join 到 G4 逐对证据（170/170）。
2. 170 条中 exact geometry pair 与 FaceHealth pair **全部共享至少一个面**（shared_face_overlap=170/170），因此约束级标签共现不能证明几何证据独立于 FaceHealth。
3. 48 条由 zero-area-face 共享根因触发，14 条由 degenerate-sliver 派生触发，108 条属于 exact geometry 对与 FaceHealth 对共享面、因果关系未知。
4. 本阶段未发现可确认的 independent exact geometry + FaceHealth 真实样本；P1-B 的“独立几何 reject vs FaceHealth quarantine”冲突在真实 170 条中未得到独立几何证据支持。
