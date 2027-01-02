# M6-59-M — Policy Semantics Resolution（只读生产；G/H/I/J/K/L 冻结）

> 性质：政策语义裁决研究；**未改 `src/`、未改 BF/BI/CF/FC/EF/ExF/ExE/BT/transitivity、未改 M6-59-L Shadow Policy Engine v1、未改 G/H/I/J/K/L 冻结产物、未改变 core_BF/pending/quarantine、未把 K2/L decision 当几何事实、未把 sampling 当 exact proof、未自动恢复 blocked、未提交生产代码**。
> 运行：`node artifacts/m6-59-m/repro-m6-59m.js`

## M1 — 72,953 spec_gap 去重与溯源

`m1-spec-gap-denominator-audit.json` · `m1-overlap-membership.jsonl`（72,953 行） · `m1-overlap-combination-summary.json` · `m1-provenance-lineage-audit.json` · `m1-report.md`
- records **72,953** = **unique constraint_id 72,953** = unique decision_id 72,953；unique case 16；**unique triple N/A**（spec_gap registry 是 constraint 级，不携带 transitivity triple id；K1 的 16,308 triple 独立，未混用）。
- 两组：`rule_overlap_facehealth_vs_ambiguous` **65,926** + `rule_overlap_geometry_vs_facehealth` **7,027** = 72,953；**交集 0（互斥）**。
- matched rules 数分布：2/3/4 条 = 21,765/49,956/1,232；label 组合 68 种，rule 组合 10 种。
- provenance：每 constraint 1 个 provenance（唯一值 `h3-semantic+ g4-registry`），无重复映射/多对一。

## M2 — FaceHealth × Ambiguous（65,926）

`m2-facehealth-ambiguous-audit.json` · `m2-semantic-case-registry.jsonl` · `m2-evidence-sufficiency.json` · `m2-policy-findings.md`
- A–F：**B（FaceHealth invalid 但 geometry relation 未确定）65,926**；A/C/D/E/F 0。
- 主语义：premise invalid 45,268；evidence insufficient/ambiguous 20,658。
- 证据：exact geometry proof **0**；sampling-only **100%**；FaceHealth invalid 精确计数 65,926；geometry relation 未定 65,926。
- 核心回答：**FaceHealth invalid 足以 quarantine face/pair，但不足以证明所有关联几何关系无效**；不能自动判 geometry reject，也不能忽略 FaceHealth 风险；候选处置 quarantine + 保留 ambiguous/sampling 证据。

## M3 — Geometry Invalid × FaceHealth（7,027）

`m3-geometry-facehealth-audit.json` · `m3-causal-relation-registry.jsonl` · `m3-causal-summary.json` · `m3-policy-findings.md`
- causal：`shared_underlying_cause` **3,746**（zero-area）+ `geometry_derived_from_facehealth` **2,814**（sliver→degenerate-contact）+ `unknown` **467**（标签共现但无因果证据）；independent / facehealth_derived / geometry_only = 0。
- 除标签内显式 derivation 外未推断因果；unknown 保留。

## M4 — Geometry Relation 与 eps 矩阵

`m4-geometry-relation-taxonomy.json` · `m4-relation-evidence-registry.jsonl` · `m4-eps-sensitivity-matrix.json` · `m4-flat-crane-independent-audit.json` · `m4-report.md`
- taxonomy 11 类（含额外 disjoint）：proper_crossing / strict_inside / boundary_touch / endpoint_touch / collinear_overlap / zero_area / degenerate_contact / disjoint / ambiguous / sampling_estimate / unknown；记录 exact/approx、proof method、eps/FaceHealth/sampling 依赖、正面积/零面积可证性与 eps-sensitive。
- flat_crane：eps≤1e-2 proper-crossing，eps=0.1 endpoint-touch（raw proper 1，proper 1→0，endpoint touches 2→3）；稳定事实 vs 阈值敏感 vs 精度不足 vs 政策未决 四者明确分开；矛盾依赖该约束，不抹去小 eps 证据。

## M5 — Policy Semantics v2 候选矩阵

`m5-policy-semantics-v2.json` · `m5-policy-decision-matrix.json` · `m5-unresolved-semantics-registry.jsonl`（6 类） · `m5-policy-review.md`
- 候选规则 P2-ADM-01（admit_candidate 仅全 exact 证据，非生产 admit）/ P2-REJ-01（premise invalid）/ P2-REJ-02（独立 exact geometry 非正）/ P2-QUA-01（FaceHealth invalid 含 derived/ambiguous → quarantine）/ P2-REV-01（ambiguous+健康 valid → review）/ P2-REV-02（strict-inside）/ P2-DEF-01（topology pending）。
- 对应 spec_gap 裁决方向：65,926 → quarantine（FaceHealth invalid + geometry unresolved preserved）；7,027 → derived/shared 部分 quarantine，unknown 不推断；strict-inside/eps/flat_crane 仍 review；未决 6 类写入 registry。
- 禁止规则全部遵守：ambiguous 不 admit、sampling 不升 exact、FaceHealth 不自动传播 invalid、geometry/health 不无条件合并、boundary/endpoint 不混 proper、eps 不丢上下文、pending/quarantine 不晋升、不为降 spec_gap 降 proof 标准。

## M6 — K2 / L1 / M-candidate 三套回放对照

`m6-candidate-policy-replay.json` · `m6-k2-l1-m-candidate-diff.jsonl`（24,661 行变化记录） · `m6-policy-confusion-matrix.json` · `m6-unresolved-impact-summary.json`
- 94,571 unique constraints 全量回放：K2 {reject 62,565, review_required 29,856, defer 2,150}；L1 {reject 64,714, quarantine 20,658, review_required 9,198, defer 1}；**candidate {reject 60,711, review_required 9,198, quarantine 24,660, defer 2, admit_candidate 0}**。
- K2 → candidate 混淆矩阵：reject→reject 60,711；review→review 9,198；review→quarantine 20,658；reject→quarantine 1,853；defer→quarantine 2,149；defer→defer 1；reject→defer 1。
- L1 → candidate：reject→reject 60,711；review→review 9,198；quarantine→quarantine 20,658；reject→quarantine 4,002；defer→defer 1；reject→defer 1。
- 所有变化行可追溯；candidate admit 0；离线回放不改变 core_BF/pending/quarantine/solver；三个 B 案例保持，两个 A 案例保持 A。

## M7 — 基线、不变量与验收

`m7-baseline-diff.json` · `m7-invariant-tests.json`（**11/11**） · `acceptance-gates.json`（**8/8 pass**）
- K2 94,571、L replay 94,571、K1 16,308、K3 6、K4 3 B、两 A 未变；core_BF 132,437 / pending 72 / quarantine 68,908；G/H/I/J/K/L 文件 hash 未变；`git status -- src` clean。

## 阶段决策
- 已获证据支持并可进入下一轮正式规则审议：FaceHealth invalid → quarantine（含 self-intersect/sliver/zero-area/folded）；derived/shared geometry→quarantine；独立 exact geometry false→reject；premise invalid→reject；ambiguous/strict-inside→review；topology pending→defer；全 exact 条件→admit_candidate（非生产）。
- 仍需几何算法/拓扑/人工证据：self-intersect 的 exact geometry（无 decomposition 证明）、strict-inside 类型语义、eps-sensitive 政策、boundary/endpoint 独立语义、folded-area-inconsistent 549 面、467 条 causal unknown。
- **不自动批准生产接入**；后续是否进入 Policy Engine v2 实现由本证据审议决定；若几何算法无法给出可靠证据，应列为独立 Geometry Oracle 问题，而非通过 Policy Engine 掩盖。
