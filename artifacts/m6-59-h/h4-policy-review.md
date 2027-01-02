# H4 — 准入政策候选矩阵评审

> 只输出政策候选，不修改任何生产规则。机读矩阵：`h4-facehealth-policy-matrix.json`、`h4-constraint-admission-policy.json`。

## 1. FaceHealth 状态候选政策（6 类）

| 状态 | 当前状态/证据 | 允许 core_BF | 允许约束前提 | 需额外几何证明 | 需人工复核 | 候选政策 | 风险 | 缺验证 |
|---|---|---|---|---|---|---|---|---|
| valid | F6: 4781 面 | 是（G positive exact + cell support） | 是（proper-crossing + core pairs） | 否 | 否 | 正常准入 | 漏检 area inconsistency | 无 |
| folded-area-inconsistent | F6: 549 面；Polygami 121-133 ratio 1.85e-5；shell6 f958 ratio 6477 | **否** | **否** | 是（面积守恒/EA/Vf） | 是 | 独立健康状态 quarantine；先查单位/三角剖分/自交面积定义 | 可能隐藏合法细长面或坐标缩放问题 | 单位一致性、面积定义、Vf/EA 一致性 |
| self-intersecting | F6: 406 面；Moosers 28/312 分解可过，FTpoly7 94/121 面积和差 10.46× | 否 | 否（除非 per-face 分解证明） | 是（分解映射/面积） | 是 | quarantine；仅逐面验证后才讨论 | 分解可能重复/面积膨胀 | 分解 part overlap/area sum/约束映射 |
| degenerate-sliver-likely | F6: 384 面；原 411 sliver 面面积<0.93 | 否 | 否 | 是 | 是 | quarantine；禁止单 iso 阈值，需多指标 | 阈值敏感（1e-5 放行 Polygami 33 对；1e-3 标记大细长面） | 多指标阈值校准 |
| collapsed | F6: 31 面 | 否 | 否 | 否 | 是 | quarantine/零面积，非变量 | 折叠塌缩成因 | Vf/EA 塌缩根因 |
| valid-thin-candidate | F6: 5 面（面积~1e-8） | 否（待定） | 否（待定） | 是（面积/尺度/拓扑） | 是 | 暂按 ambiguous-health 保留 | 可能是合法微面或数值伪影 | 尺度归一化阈值与精确几何 |

## 2. 约束前提准入候选政策（10+ 类）

| 前提/状态 | 证据（G4/H3） | 允许 core_BF | 允许约束前提 | 需额外证明 | 需人工 | 候选政策 | 风险/缺验证 |
|---|---|---|---|---|---|---|---|
| proper-crossing | ExF 主要通过类；G4 accepted dominant | 视 pair | **是**（默认） | 否（保留 eps-sensitive 标记） | eps-sensitive 时 | 允许，带 provenance | eps 边界敏感 |
| strict-inside | G4 blocked 10,509；F5 type1 14,932 / type2 2,174 refs | 视 pair | **否（暂定）** | 是（按 type1/2 语义） | 是 | 阻断；需类型语义评审 | 可能是合法覆盖边内部 |
| boundary-touch | G4/H3 blocked；F5 type 3,259/1,443 endpoint类 | 否 | 否 | 是（若将来允许） | 是 | 阻断，仅作 contact evidence | 边界接触语义待定义 |
| endpoint-touch | F5 edge-face class | 否 | 否 | 是 | 是 | 阻断 | 同上 |
| collinear-overlap | ExE 前提：unique+collinear 可入；ExF edge-face collinear 否 | pair 依赖 | ExE 可（unique+collinear），ExF 否 | 检查边几何 | 非平行/非唯一时 | 保留 ExE 允许，其余阻断 | SE_len>1/近共线 |
| no-intersection | F5 type1 1,084 / type2 166 | 否 | 否 | 否 | 否 | 阻断（前提无效） | 低 |
| ambiguous | G4 required pair quarantine ambiguous 4,779；needs-review ambiguous 4,499；H3 unique 22,597 主语义 | 否 | 否 | 是（更高精度/精确分解） | 是 | quarantine | 可能含真实重叠 |
| V_topology_pending | G2 72 pending；H3 2 label | 否 | 否 | 拓扑/cell support 证明 | 政策评审 | 保持独立状态，不自动提升 | 若强升破坏 solver/约束 |
| zero-area-face | F6 collapsed 31；H3 zero-area 3,746 unique constraints | 否 | 否 | 是（修复面后） | 是 | quarantine | 折叠塌缩根因 |
| degenerate-contact | H3 2,075 | 否 | 否 | 否 | 否 | 阻断（非正面积） | 低 |

## 3. 原则
- 不用经验阈值替代几何证明；不把 pending/quarantine 自动提升为 core_BF。
- 所有政策均为候选，生产规则不变。
