# U1 — 8 个 Conflict Faces 最小矛盾约束集

- conflict faces：**8**（1, 45, 46, 48, 58, 61, 64, 104）
- 全部找到 minimal core：**true**
- core length 分布：{"2":3,"3":5}
- 每个 core 为 face toggle-labeled adjacency graph 的最短奇环，cycle parity XOR=1；移除环上任意一条边后奇环被打破，约束可满足。

- face 1: conflict_edges=66, minimal_core_length=2, simple_cycle=true, parity=1
- face 45: conflict_edges=1, minimal_core_length=3, simple_cycle=true, parity=1
- face 46: conflict_edges=1, minimal_core_length=3, simple_cycle=true, parity=1
- face 48: conflict_edges=1, minimal_core_length=2, simple_cycle=true, parity=1
- face 58: conflict_edges=1, minimal_core_length=2, simple_cycle=true, parity=1
- face 61: conflict_edges=1, minimal_core_length=3, simple_cycle=true, parity=1
- face 64: conflict_edges=1, minimal_core_length=3, simple_cycle=true, parity=1
- face 104: conflict_edges=1, minimal_core_length=3, simple_cycle=true, parity=1
