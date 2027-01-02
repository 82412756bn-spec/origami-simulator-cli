# X3 — Provenance-Preserving Decomposition 候选

- 11 micro segments 拆为 28 个 provenance leaf（每 SE edge 一个），union EF incidence 全部保持。
- 但 leaf 共享同一个 snapped cell adjacency；face boundary multiplicity 改变，edge multiplicity 从 1 → SE_count。
- 拆分后原 8 个 conflict faces 仍全部存在（1, 45, 46, 48, 58, 61, 64, 104），并暴露额外冲突 face：7, 8, 15, 24, 26, 27, 28, 29, 34, 36, 37, 39, 40, 47, 51, 55, 57, 93, 101, 102。
- 结论：annotation 级 provenance 拆分不是 parity 修复；同一 cell pair 上多个 leaf 的 toggle 仍冲突。
- 可逆性：edge identity/coords/EF 可恢复；snap cluster 映射、逐 line 截取区间、raw intersection candidates 未保存；**exact unsnapped decomposition 不可唯一重建**，标记上游 provenance 部分丢失，不能猜测重建。
