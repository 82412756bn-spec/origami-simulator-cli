# M6-48 normalizeFaces 顶点覆盖保持性诊断

## 结论：不是 extractPlanarFaces 丢失，而是 3 个顶点本来就是度 1 悬挂点

v37 / v50 / v110 在 normalizeFaces 的每一阶段都是 **degree 1**（只有 1 条关联边）：
- original 1/1/1 → after splitCreasesAtCrossings 1/1/1 → after splitEdgesAtVertices 1/1/1 → after extractPlanarFaces 1/1/1
- 旧面上的覆盖（5 / 4 / 1 个面）来自原转换器的错误面遍历（pinch walk 把它们串进了面）

extractPlanarFaces 按闭环扫面；度 1 顶点不在任何环上 → 0 个面含它们 → undefVf 3。

## rebuildFaces（layer-order 自动修复）之后

rebuildFaces 剪掉悬挂点：V 143→140、E 292→289、F 147 →
之后 computeFaceOrders 报 `cell: Cannot read properties of undefined (reading 'push')`。

## 未做修改

无代码改动（诊断 only）；84 例结果不变（layer-order ok 13，见 coverage-regression-84.json）。
