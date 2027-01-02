# V3 — 8 个 Conflict Faces 最小奇环根因追踪

- 8/8 conflict core 都包含 micro-segment（length < 0.1；多数约 1e-8）。
- 8/8 core 的关键 segment 上，冲突 face 在 SF_map 中出现重复项（多个 SE edge 折叠到同一 SP segment）。
- 2/8 冲突 face 是 self-intersecting（face 1, 104），6/8 是 valid simple face；说明冲突不由 FaceHealth invalid 单独导致。
- 机制：near-coincident vertices 把多个 EF edges 折叠到同一 micro-segment，产生混合 face incidence；parity 图因此出现奇环。
- 不是 BFS propagation（约束来自静态 SP/SC/SF_map），不是面 ID 错配，也不能通过删除环上一条边“修复”。
- 根因已定位，未修复（本阶段不改算法）。
