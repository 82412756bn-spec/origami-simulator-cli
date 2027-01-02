# M6-59-R — Evidence Independence & Oracle Closure

**阶段结论：`EVIDENCE_PARTIALLY_CLOSED`**

## 1. 最重要的修正

R 阶段用 d3 逐对 health_a/health_b（对应该记录自身 pair 顺序）确定真正 invalid face 后，发现 Q1 的“shared face = causal unknown/shared cause”判断过粗：

- **108 条 causal unknown**：exact geometry pair 两端均为 valid face，invalid face 不在 exact pair 中；proof=exact、method=convex-clip 或 triangulation+clip、threshold_sensitive=false。→ **108 条 independent_geometry_evidence_confirmed**。
- **48 条 shared cause**：zero-area 面是 collapsed-zero-area FaceHealth 根因，exact geometry pair 两端 valid 且不涉及 zero-area 面。→ **48 条 independent_observation_confirmed**，shared root cause 未确认。
- **14 条 derived geometry**：degenerate-sliver pair 的 G4/E-lib 关系确实使用 FaceHealth shortcut；但同一 constraint 另有一个 exact geometry pair 两端 valid、不涉及 sliver face。→ **derived chain 14/14 确认，independent exact pair 14/14 存在**。
- **两条 topology pending**：pending pair 183/233 的 support 缺失属于 **mapping_omission_in_FC**；28 个 cell 覆盖完整交集区域，其中 27 个在 FC[183]、0 个在 FC[233]、1 个不在两者。只读 support certificate 已建立，但生产状态保持 V_topology_pending。

因此，170/170 约束都存在可确认的独立 exact geometry pair（valid faces），同时存在 FaceHealth invalid pair。Q4 的 C5 “independent geometry + FaceHealth” 不再是零真实样本，而是 170 条真实证据；政策 precedence 仍为 unresolved，本阶段不改任何 policy decision。

## 2. 产物摘要

- R1：108 条全量审计、因果依赖图、unresolved 为空。
- R2：48 条 shared cause 机制审计；shared root cause 0、independent observation 48。
- R3：14 条 derived 依赖链全确认；无环；独立 exact pair 14/14。
- R4：2 条 topology pending 审计；28 cells certificate；pending 保留。
- R5：Oracle 契约 + 5 项 gap（FaceHealth 作为 method 输入、E-lib/G4 证明标注差异、FC 映射遗漏、Q1 label 级归因、生产未消费证书）。
- R6：独立 auditor；unit 8/8、property 12/12 通过；replay R1 108 independent、R2 48 independent observation、R3 14 derived、R4 2 pending retained。
- R7：core_BF=132437、pending=72、quarantine=68908；G..Q 268 个冻结文件 hash 未变；v2 hash 未变；P3 94,571 决策未变；src clean。

## 3. 仍然 unresolved

1. topology pending pair 183/233 的 FC 映射缺口未在生产修复；两条记录保持 V_topology_pending。
2. Oracle 契约尚未生产实现；faceRelation 仍使用 health.simple/convex 作为 method eligibility 输入，E-lib health-shortcut 与 D3 exact proof 的标注差异仍在。
3. independent geometry vs FaceHealth invalid 的 policy precedence 仍未批准；R 只确认证据独立性，不裁决 policy。
4. 14 条 derived pair 必须保留 derived 标记，不得冒充独立 proof；同一 constraint 的独立 exact pair 需单独表达。

**R 阶段不批准生产接入。** 生产接入仍需另立阶段评审灰度、回滚、可观测性、数据迁移、故障隔离与生产决策审计。
