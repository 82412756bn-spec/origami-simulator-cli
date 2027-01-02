# N1 — 七条候选规则独立审议

> 输入：M5 Policy Semantics v2、M2/M3 证据分类、N2 冲突审计。产物：`n1-rule-approval-registry.json`、`n1-rule-counterexample-registry.jsonl`。

| rule_id | 候选决策 | 审批状态 | 关键条件/证据 | 反例与限制 |
|---|---|---|---|---|
| P2-ADM-01 | admit_candidate | `approved_with_conditions` | 全 exact 证据 + FaceHealth valid + premise valid + core pairs；影子候选准入，非生产 admit | 94,571 replay 中 0 条满足全部条件；不得转生产 admit |
| P2-REJ-01 | reject | `approved_with_conditions` | 仅独立 premise/structure invalid（结构标签 non_unique/non_collinear/relation:self，或无 FaceHealth 冲突的 premise_invalid） | overlap1 中 45,234 条 generic premise_invalid + FaceHealth invalid 独立证据不足 → 不得仅凭标签 reject |
| P2-REJ-02 | reject | `approved_with_conditions` | 仅独立于 FaceHealth 的 exact geometry 非正（disjoint/boundary 等） | M3 显示 2,790 derived +3,689 shared +466 unknown（N2 重分类）不是独立几何反证；不得直接 reject |
| P2-QUA-01 | quarantine | `approved_with_conditions` | FaceHealth invalid（self-intersect/sliver/zero-area/collapsed/folded-area），包含 geometry ambiguous/derived；不声称 geometry invalid | self-intersect exact proof=0/sampling=100%；folded-area-inconsistent 549 面政策仍未定；scope 条件化 |
| P2-REV-01 | review_required | `approved_for_shadow_v2` | geometry ambiguous/sampling/eps-sensitive 且 FaceHealth valid；保留 eps_context/all eps classes | eps 政策未定，不自动裁决 |
| P2-REV-02 | review_required | `approved_for_shadow_v2` | strict-inside；语义未定 | 7,259 条仍缺 type1/type2 语义批准 |
| P2-DEF-01 | defer | `approved_for_shadow_v2` | V_topology_pending | 2 条 replay；不自动晋升 |

## 反例记录
`n1-rule-counterexample-registry.jsonl` 记录：
- P2-REJ-01 反例：generic `premise_invalid` + self-intersect（无独立证据）— 抽样 20 条；
- P2-REJ-02 反例：geometry label derived/shared/unknown — 抽样 20 条；
- P2-QUA-01 反例：self-intersect 只有 sampling-estimate，不可宣称 geometry invalid — 抽样 20 条。

**审批结论**：全部规则为 `approved_with_conditions` 或 `approved_for_shadow_v2`；未批准任何扩权/默认 admit；P2-ADM-01 仅是影子 admit_candidate。
