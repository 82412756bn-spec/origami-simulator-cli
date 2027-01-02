# M6-59-BO — Representative Semantics Requirements & Policy Decision Readiness

**最终结论：**

- `POLICY_REQUIREMENTS_DEFINED`
- `POLICY_CANDIDATES_MUTUALLY_NON_EQUIVALENT`
- `POLICY_OWNER_DECISION_REQUIRED`
- `INDEPENDENT_ORACLE_REQUIRED`
- `NOT_READY_FOR_PRODUCTION_POLICY_APPROVAL`
- `NO_PRODUCTION_FIX_APPROVED`

## BO2 — Requirements Catalog

12 项 representative semantics 需求：

- RS-01 equivalence relation 定义
- RS-02 grouping scope
- RS-03 representative identity semantics
- RS-04 tie-break / canonical ordering
- RS-05 insertion-order/tree-shape invariance
- RS-06 downstream invariants
- RS-07 independent semantic acceptance
- RS-08 ambiguity/failure policy
- RS-09 provenance observability
- RS-10 independent oracle
- RS-11 governance / owner / approval
- RS-12 migration / rollback / performance

状态：**9 MISSING / 3 PARTIAL / 0 AVAILABLE**。

## BO3 — Candidate Semantics（互不等价）

| ID | Candidate | 状态 |
|---|---|---|
| C1 | KEEP_FIRST_PATH_SURVIVOR | IMPLEMENTATION_BEHAVIOR_NOT_NORMATIVE_POLICY |
| C2 | CANONICAL_TRANSITIVE_CLUSTER_REPRESENTATIVE | CANDIDATE_UNVALIDATED_REQUIRES_EQUIVALENCE_CONTRACT |
| C3 | PROVENANCE_PRIORITY_ENDPOINT_OR_INTERSECTION | CANDIDATE_UNVALIDATED_NO_SEMANTIC_WINNER |
| C4 | NEAREST_EXACT_INTERSECTION | CANDIDATE_UNVALIDATED_MIXED_EVIDENCE |
| C5 | STABLE_CANONICAL_COORDINATE_KEY | CANDIDATE_UNVALIDATED_ARBITRARY_KEY_RISK |
| C6 | FAIL_CLOSED_AMBIGUOUS_RETAIN_BOTH | SAFE_FAIL_CLOSED_CANDIDATE_NOT_WINNER |
| C7 | TOPOLOGY_BOUNDARY_PRESERVING_REPRESENTATIVE | UNAVAILABLE_NO_BOUNDARY_CORRESPONDENCE |

没有 approved candidate，winner_candidate = **null**。

## BO4 — Decision Readiness Matrix

- requirements_ready_count：**0**
- requirements_blocked_count：**12**
- owner_decision_ready：**false**
- oracle_ready：**false**
- policy_approval_ready：**false**
- production_change_ready：**false**

关键 blocker：

- 无传递性/等价关系契约（point_comp 非传递）
- 无 grouping/representative identity/tie-break 规范
- 无 insertion/tree 不变性要求
- 无独立 semantic acceptance / oracle
- 无 policy owner/versioning/approval 文档
- 无 migration/rollback/performance 验收计划

## BO5 — Two-Track Plan

### Normative track（PENDING_POLICY_OWNER_DECISION）

决策方必须明确：

1. equivalence relation / grouping scope
2. representative identity / tie-break / canonical order
3. permutation/tree invariance requirement
4. downstream semantic acceptance + ambiguity/failure policy
5. policy owner/versioning + migration/rollback/perf gates

### Verification track（NOT_STARTED_REQUIRES_INDEPENDENT_ORACLE）

需要：

1. 建立独立 representative-selection oracle（86 real events + boundary fixtures）
2. 验证 53 BOTH / 11 SURV_ONLY / 22 NEITHER 及 11 persistent P-change 案例
3. 测试 insertion-order/tree-shape permutation invariance
4. 下游 P/SP/SE/SF/face/cell/cell geometry differential；保留 fail-closed
5. 回归 149/R4/V144/core_BF/P3 + rollback/perf 计划

Stop gates：

- 无 normative policy decision 前不改 comparator/AVL/merge
- 无独立 oracle 和验收测试前不批准 policy
- 无 versioning/downstream invariant plan 前不迁移
- 不把 C1 行为或其他模块规则当 policy

status：

`POLICY_REQUIREMENTS_DEFINED_TWO_TRACKS_REQUIRED_NO_PRODUCTION_FIX_APPROVED`

## BO6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BN 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15
- BM winner baseline 保留：NO_PROVEN_SEMANTIC_WINNER

**BO 不批准生产接入或生产修复设计。**
