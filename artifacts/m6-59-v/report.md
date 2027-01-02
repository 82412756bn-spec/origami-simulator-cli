# M6-59-V — Ambiguous Membership Adjudication & Conflict Root-Cause Closure

**阶段结论：`AMBIGUOUS_MEMBERSHIP_AND_CONFLICT_ROOT_CAUSE_PARTIALLY_CLOSED`**

## 1. 102 条新增 uncertain membership

- 全部分类为 explicit unresolved，无一条被强行升级为 supported。
- 分类：{"unresolved_add_invalid_face_boundary_supported":21,"unresolved_add_invalid_face_boundary_absent":66,"unresolved_add_partial_near_full_boundary_supported":5,"unresolved_add_partial_overlap_boundary_supported":9,"unresolved_add_partial_boundary_absent":1}
- 证据维度：geometry（invalid/partial）、boundary SF occurrence、parity face 状态、anchor 状态分别保存。
- invalid self-intersecting face 不因 invalid 判映射错误；partial overlap 不因非零面积判支持/反驳。

## 2. 42 条删除 uncertain membership

- 全部分类为 explicit unresolved。
- 分类：{"unresolved_remove_partial_near_zero_boundary_supported":2,"unresolved_remove_invalid_face_boundary_absent":28,"unresolved_remove_invalid_face_boundary_supported":12}
- 40 条 invalid self-intersecting face + 2 条 partial near-zero overlap（0.0079 / 0.00026）；不升级为 safe deletion。

## 3. 8 个 conflict faces 根因

- 8/8 core 都包含 micro-segment（length < 0.1，多数 ~1e-8），且关键 segment 上冲突 face 在 SF_map 中出现重复项（多个 SE edge 折叠到同一 SP segment）。
- 2/8（face 1,104）self-intersecting；6/8（45,46,48,58,61,64）valid simple，说明冲突不由 FaceHealth 单独导致。
- 机制：near-coincident vertices → 多 EF edge 折叠到 micro-segment → 混合 face incidence → parity 奇环。
- 不是 BFS propagation（静态 SP/SC/SF_map 约束），不是面 ID 错配；不能靠删环上一条边修复。
- 根因已定位，未修复。

## 4. 301 consistent faces anchor 可信度

- anchor 来源：T 候选按“与 production membership 最小差异”选方向，tie flip=0；anchor 依赖 production prior。
- 分类：{"anchor_supported_by_independent_geometry":233,"anchor_not_geometry_adjudicable_invalid_face":68}
- candidate 方向决定性几何支持：4443
- flip 方向支持：0
- spot-check 反例：0
- 结论：有几何证据的 face 支持 candidate 方向；无决定性证据/无效 face 仍依赖 production prior，不能把 anchored unique 等同于 anchor verified。

## 5. 144 条 Identity Registry

- 总数 144 = added 102 + removed 42。
- unique identity_key（direction|cell|face）：144，duplicate=0。
- 每条恰好一个 primary classification，全部 unresolved；geometry/boundary/parity/anchor 证据并存。

## 6. 冻结与基线

- core_BF=132437、pending=72、quarantine=68908
- G..U 冻结目录 380 个文件 hash 未变；U 证据文件未变
- v2 hash 未变且与 P 基线一致
- P3 94,571 决策保持：reject=12534、quarantine=72837、review_required=9198、defer=2
- src clean；无 blocked 恢复；无 pending/quarantine 晋升
- acceptance gates 10/10；invariants 14/14

## 7. 仍然 unresolved

1. 144 条 uncertain membership 已逐条建立 identity，但均未获足够联合证据裁决；invalid face 与 partial overlap 需要不同的拓扑/几何语义。
2. 8 个 conflict faces 根因定位到 micro-segment 折叠，但修复方案与上游顶点/segment 规范化未实现。
3. 301 consistent faces 中无决定性几何证据的部分仍依赖 production prior anchor。
4. 2 条 topology pending 保留；P1-B precedence 仍 unresolved；生产接入未批准。

**V 阶段不批准生产接入。**
