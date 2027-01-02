# K5 — Shadow Policy Engine 设计规范

> 只形成设计，不接入生产。机读：`k5-shadow-policy-engine-spec.json`、`k5-policy-rule-catalog.json`。

## 1. 输入与输出

输入：
- Geometry Oracle `FaceRelation` / `EdgeFaceRelation`（含 proof/method/ratio/eps 列表）
- FaceHealth（valid / folded-area-inconsistent / self-intersecting / degenerate-sliver-likely / collapsed / valid-thin-candidate）
- G/C/V/R 状态（core_BF / V_topology_pending / quarantine / not_variable）
- Constraint type（ExF type1/2、ExE type0/1/2、transitivity type3）与 premise
- Provenance、eps-sensitivity 与数值精度

输出（五决策）：`admit` / `reject` / `quarantine` / `review_required` / `defer`

## 2. 决策记录字段（硬要求）

`decision_id`（确定性 hash）、`constraint_id`、`required_pairs`、`geometry_evidence`、`facehealth_evidence`、`premise_validation`、`policy_rule_id`、`decision`、`reason`、`confidence/proof_level`、`provenance`。

## 3. 规则目录（版本 v1，见 rule catalog）

| rule_id | 条件 | 决策 |
|---|---|---|
| PE-ADM-01 | 所有 required pairs core_BF+BI、premise valid、FaceHealth valid、G exact positive、非 eps-sensitive、无 ambiguous | admit（候选，不是生产准入） |
| PE-REJ-01 | constraint premise invalid（ExF endpoint/collinear/no-intersection、类型 premise mismatch；ExE non-collinear/non-unique/self-pair） | reject |
| PE-REJ-02 | required pair exact 非正/不存在（disjoint/degenerate/boundary/zero-area/非 core） | reject |
| PE-REV-01 | required pair ambiguous/sampling-estimate/premise eps-sensitive | review_required |
| PE-REV-02 | premise strict-inside 或未批准语义类 | review_required |
| PE-QUA-01 | required pair FaceHealth invalid（self-intersect/sliver/folded-area/zero-area/collapsed） | quarantine |
| PE-DEF-01 | V_topology_pending / 拓扑未支持 | defer |
| PE-REV-99 | 无匹配规则 | review_required（默认绝不放行） |

冲突解决：`reject > quarantine > defer > review_required > admit`（最严格优先）。

## 4. 安全性质
- 政策规则与几何事实分离；规则版本化（rule_id+version+hash），可做版本差异比较。
- 每个决定可复现；不允许默认规则静默 admit。
- `ambiguous` 永不自动 admit；`eps-sensitive` 不丢失精度信息；`pending/quarantine` 永不自动提升 core_BF。
- 不修改生产，不自动恢复 blocked constraints。
