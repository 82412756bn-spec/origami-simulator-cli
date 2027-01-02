# M6-59-U — CF/FC Parity Uniqueness & Topological Soundness Audit

**阶段结论：`TOPOLOGICAL_SOUNDNESS_PARTIALLY_CLOSED`**

## 1. 8 个 conflict faces 最小矛盾约束集

- 8 个 conflict faces（1, 45, 46, 48, 58, 61, 64, 104）均找到最短奇环 core。
- core length 分布：{"2":3,"3":5}
- 每个 core 的 parity XOR=1，且为 simple cycle；移除任意一条边即可打破奇环，minimal core verified=true。

## 2. 301 consistent faces 解唯一性

- cell 邻接图连通分量：**1**（11157 cells，isolated=0）。
- 每个 consistent face 的 parity 解空间：**2**（仅全局翻转）。
- 给定 anchor cell 后唯一解：**是**（anchored solution count=1/face）。
- conflict faces 不参与唯一性声明。

## 3. 新增 membership 独立几何审计（1350）

- 独立几何支持（完全包含）：**1248**
- 几何反驳（零交面积）：**0**
- partial ambiguous：**15**
- invalid face 不可几何裁决：**87**
- boundary SF_map 含该 face：**184**
- 需后续：**102**

## 4. 删除 membership 安全审计（3237）

- 几何证明删除安全（零交面积）：**3195**
- 删除不安全（完全包含）：**0**
- partial ambiguous：**2**
- invalid face 不可几何裁决：**40**
- 需后续：**42**

## 5. 149 条遗漏修复反向验证

- T 的 149 条 true omissions：反向验证 **149/149**。
- 生产缺、候选有、FC 互映、完全包含、边界 SF_map 含 face、face valid 全部成立。
- T 的 64 条质心假阳性确认不是 full containment。

## 6. R4 20 个 real-overlap cells 拓扑证书复核

- real-overlap cells：**20**
- candidate CF 修复：**20/20**
- candidate FC 修复：**20/20**
- full containment：**18**，partial：**2**
- noise cells：**8**，未误纳入 **0**
- face 233 parity 状态：consistent。映射恢复不等于 pending 解除：生产仍保持 V_topology_pending。

## 7. Geometry-only Oracle 数值稳定性与退化输入

- 170 回放 relation match：**170/170**，fail_closed **0**，eps_sensitive **0**。
- 稳定性/退化用例：**8/8** 通过。
- 覆盖 exact boundary-touch、near 1e-7/1e-3、zero-area、very thin、non-simple nonzero-area、tiny overlap、non-finite；近边界保留 eps_sensitive/class_by_eps，退化输入 fail-closed。

## 8. 仍然 unresolved

1. 8 个 parity conflict faces 的最小矛盾核心已定位，但根因（拓扑矛盾 vs 数据传播缺陷）未解决。
2. 新增 membership 中 partial ambiguous 15 条、invalid face 87 条仍需拓扑/FaceHealth 联合审查。
3. 删除 membership 中 partial ambiguous 2 条、invalid face 40 条（其中 invalid face 40）仍需审查。
4. parity 满足 + 完全包含证据支持了候选语义，但 CF/FC 生产语义及修复接入仍需独立评审；2 条 topology pending 保留。
5. P1-B precedence 仍 unresolved；生产接入仍需灰度、回滚、可观测性、数据迁移、故障隔离与决策审计评审。

## 9. 冻结与验证

- core_BF=132437、pending=72、quarantine=68908
- G..T 冻结目录 358 个文件 hash 未变；T 证据文件未变
- v2 hash 未变且与 P 基线一致
- P3 94,571 决策保持：reject=12534、quarantine=72837、review_required=9198、defer=2
- src clean；无 blocked 恢复；无 pending/quarantine 晋升
- acceptance gates 10/10；invariants 16/16

**U 阶段不批准生产接入。**
