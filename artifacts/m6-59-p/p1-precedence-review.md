# P1 — Precedence Spec Gap 闭合评审

> 产物：`p1-precedence-spec.json` · `p1-precedence-evidence-registry.jsonl` · `p1-precedence-counterexamples.jsonl`。只读规范审议，不改 v2/生产。

## 1. P1-A：topology pending + FaceHealth invalid → `unresolved`
- 证据：实际 94,571 约束中拓扑 pending 仅 2 条（topology_only=2），**topology+FaceHealth 实际共现 = 0**；FaceHealth only 72,783。O2 case4 反例记录显示 defer/quarantine 优先级来自实现约定，N2/N1 无显式规范。
- 语义分析：topology pending 表示当前无 cell/拓扑支持，defer 保护“拓扑未定”；FaceHealth invalid 是独立健康事实，quarantine 保护健康风险；两者可以同时成立 → 应记录 primary decision + secondary status，而非偷偷固定一个优先级。
- 结论：**unresolved**（缺 policy decision 与 dual-status 契约）；禁止：defer↔quarantine 静默互转、任何升级 admit；需后续 topology/dual-status 评审。

## 2. P1-B：independent geometry non-positive + FaceHealth invalid → `unresolved`
- 证据：实际共现 **170** 条（independent_geometry_and_facehealth=170）；independent_geometry_only 2,191；O2 case5 反例记录；N2 只覆盖 FaceHealth 派生/shared/unknown，未定义独立 geometry reject 与 FaceHealth quarantine 的优先级。
- 语义分析：independent exact geometry proof 可支持 reject（几何事实 false）；FaceHealth invalid 可支持 quarantine；两者语义不同，需保持“几何事实 / FaceHealth 状态 / 最终政策动作”三层分离；不能用实现现状反推优先级。
- 结论：**unresolved**（缺 reject vs quarantine precedence 与 dual-status 政策）；禁止：把 FaceHealth invalid 当 geometry false 证明、把独立 geometry reject 静默改 quarantine、升级 admit；需后续政策评审。

## 3. 规范闭合状态
- 两个 precedence gap 均 **unresolved**，未擅自补规范；`stage_conclusion = SPEC_PARTIALLY_CLOSED`。
- 未批准任何 precedence 改动；P4 保持 O 基线决策不变。
