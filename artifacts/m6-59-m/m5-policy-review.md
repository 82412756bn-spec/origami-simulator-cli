# M5 — Policy Semantics v2 候选裁决矩阵评审

> 产物：`m5-policy-semantics-v2.json`、`m5-policy-decision-matrix.json`、`m5-unresolved-semantics-registry.jsonl`（6 类未决语义）。**仅候选规范，不修改生产/不改变 core_BF。**

## 1. 候选规则（基于 M1–M4 证据）

| policy_id | 条件 | 候选决策 | 证据依据 |
|---|---|---|---|
| P2-ADM-01 | 所有 required pairs core_BF+BI、premise valid、FaceHealth valid、exact positive-area、无 ambiguous/eps-sensitive | **admit_candidate**（非生产 admit） | M2/M4：只有全部 exact 证据才可候选准入 |
| P2-REJ-01 | constraint premise/structure invalid（与 FaceHealth 独立） | reject | M2/M3：premise 是约束级独立前提 |
| P2-REJ-02 | exact geometry non-positive 且**独立于 FaceHealth**（disjoint/boundary-touch；非 derived degenerate） | reject | M3：只有非 derived 的 exact geometry false |
| P2-QUA-01 | FaceHealth invalid（self-intersect/sliver/zero-area/collapsed/folded-area），含 geometry ambiguous 或 derived degenerate | **quarantine** | M2 65,926 self-intersect ambiguous；M3 3,746 shared zero-area + 2,814 derived sliver → 不是 geometry reject |
| P2-REV-01 | geometry ambiguous/sampling-estimate 且 FaceHealth valid | review_required | M4：sampling 不升级 exact |
| P2-REV-02 | premise strict-inside | review_required | M4：语义未定 |
| P2-DEF-01 | V_topology_pending | defer | 拓扑未支持 |

## 2. 对 spec_gap 的裁决方向
- **65,926 facehealth×ambiguous**：FaceHealth invalid 事实明确，geometry relation 仅 sampling-estimate 未定 → 候选 `quarantine`（不是 reject，不是 review）；同时保留 geometry unresolved 证据。M2 100% 为 B 类（FaceHealth invalid + geometry undetermined），exact proof 覆盖率 0。
- **7,027 geometry×facehealth**：3,746 shared_underlying_cause（zero-area）+ 2,814 geometry_derived_from_facehealth（sliver→degenerate-contact） → 候选 `quarantine`，不按 geometry reject；467 unknown 因果保留不推断。
- strict-inside 7,259 条仍 review_required；eps-sensitive flat_crane review_required；boundary/endpoint/collinear 独立语义；folded-area-inconsistent 549 面待查。

## 3. 未决语义（`m5-unresolved-semantics-registry.jsonl` 6 类）
U-SELFINTERSECT-GEOMETRY（65,926 constraints 缺 exact decomposition）、U-FACEHEALTH-GEOM-OVERLAP（7,027 需因果政策确认）、U-EPS-SENSITIVE（flat_crane）、U-STRICT-INSIDE（7,259）、U-BOUNDARY-ENDPOINT（129 boundary 等）、U-FOLDED-AREA（549 faces 需单位/三角剖分/面积定义验证）。未强行转成已裁决。
