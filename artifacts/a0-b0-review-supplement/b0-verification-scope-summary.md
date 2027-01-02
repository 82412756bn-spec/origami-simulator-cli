# B0 Verification Scope Supplement

Original 14 records and raw metrics are preserved; only `verification_scope` and scope interpretation fields are added.

**Key rule:** `VERIFIED` means only that the record’s stated fact/historical behavior/structural observation is supported within its listed scope. It does **not** mean algorithm semantic correctness or production acceptance.

| ID | Grade | Primary scope | Scopes | Note |
|---|---|---|---|---|
| B0-EV-001 | VERIFIED | STRUCTURAL_OBSERVATION | STRUCTURAL_OBSERVATION | Source-level AVL/comparator contract requirement; not a behavioral or semantic proof. |
| B0-EV-002 | VERIFIED | STRUCTURAL_OBSERVATION | STRUCTURAL_OBSERVATION | Formal counterexample for comparator properties; not historical output wrongness. |
| B0-EV-003 | VERIFIED | HISTORICAL_BEHAVIOR | HISTORICAL_BEHAVIOR, STRUCTURAL_OBSERVATION | Observed permutation/path behavior on a fixed event set; not semantic winner. |
| B0-EV-004 | VERIFIED | HISTORICAL_BEHAVIOR | HISTORICAL_BEHAVIOR | Observed/counterfactual downstream behavior; single-point and persistent-tree scopes remain distinct. |
| B0-EV-005 | VERIFIED | STRUCTURAL_OBSERVATION | STRUCTURAL_OBSERVATION, HISTORICAL_BEHAVIOR | Source semantics plus conformance/diagnostic observations; finite diagnostic is not production predicate. |
| B0-EV-006 | VERIFIED | STRUCTURAL_OBSERVATION | STRUCTURAL_OBSERVATION | Provenance/boundary identity observations; topology equivalence is not established. |
| B0-EV-007 | VERIFIED | STRUCTURAL_OBSERVATION | STRUCTURAL_OBSERVATION, HISTORICAL_BEHAVIOR | Evidence audit verdict over 86 decisions; says no semantic winner proven. |
| B0-EV-008 | VERIFIED | STRUCTURAL_OBSERVATION | STRUCTURAL_OBSERVATION | Requirement catalog/readiness state; not approved semantics. |
| B0-EV-009 | VERIFIED | STRUCTURAL_OBSERVATION | STRUCTURAL_OBSERVATION | Policy-decision/gate status inventory; production change gate closed. |
| B0-EV-010 | VERIFIED | ARTIFACT_INTEGRITY | ARTIFACT_INTEGRITY, STRUCTURAL_OBSERVATION | Fixture/input contract provenance and manifest integrity; not semantic oracle. |
| B0-EV-011 | OPEN | SEMANTIC_CORRECTNESS | HISTORICAL_BEHAVIOR, SEMANTIC_CORRECTNESS, PRODUCTION_ACCEPTANCE | OPEN question: historical wrongness/fix safety/production acceptance not proven. |
| B0-EV-012 | OPEN | STRUCTURAL_OBSERVATION | STRUCTURAL_OBSERVATION, SEMANTIC_CORRECTNESS | OPEN topology/boundary correspondence question; no semantic equivalence claim. |
| B0-EV-013 | INFERRED | HISTORICAL_BEHAVIOR | HISTORICAL_BEHAVIOR, SEMANTIC_CORRECTNESS | INFERRED corpus-scope limitation; must not become policy default. |
| B0-EV-014 | VERIFIED | STRUCTURAL_OBSERVATION | STRUCTURAL_OBSERVATION | Governance/readiness state snapshot; does not unlock gates. |

Summary: VERIFIED records claiming SEMANTIC_CORRECTNESS = 0; VERIFIED records claiming PRODUCTION_ACCEPTANCE = 0.
