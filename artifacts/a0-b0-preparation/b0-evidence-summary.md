# B0 Existing Evidence Ledger Summary

**Status:** read-only index of existing frozen evidence; no new fixtures/tests/shadow execution.

- Total evidence records: 14
- Grades: {"VERIFIED":11,"OPEN":2,"INFERRED":1}
- Categories: {"ALGORITHM_SEMANTIC":8,"DOWNSTREAM_IMPACT":1,"SEMANTIC_AUDIT":1,"POLICY_DECISION":2,"FIXTURE_INDEPENDENCE":1,"GOVERNANCE_CONTEXT":1}
- Preserved raw metrics: 86 merge decisions; 0/86 proven semantic winners; 6 events / 720 permutations / 5 groupings; production grouping 240/720; 22 boundary-available / 64 missing-P; BO 12 requirements (9 missing / 3 partial / 0 available).

| ID | Grade | Category | Stage | Conclusion |
|---|---|---|---|---|
| B0-EV-001 | VERIFIED | ALGORITHM_SEMANTIC | AP | AVL operations require a strict weak ordering; AVL has no comparator validation or tie-break fallback; point_comp must be checked against irreflexivity, antisymmetry, transitivity of less/equivalence, and strict weak ordering. |
| B0-EV-002 | VERIFIED | ALGORITHM_SEMANTIC | AP | point_comp fails transitivity of equivalence and transitivity of strict ordering (equality A~B~C but A≁C; strict cycle A<B<C<A); it is not a strict weak order. |
| B0-EV-003 | VERIFIED | ALGORITHM_SEMANTIC | AP | Actual 6-event AO point set: 720 insertion permutations produce 5 distinct final groupings; production grouping occurs 240/720; fixed production order reproduces production grouping exactly; path sensitivity is proven at AVL/equivalence grouping level. |
| B0-EV-004 | VERIFIED | DOWNSTREAM_IMPACT | AS/AU/AV/AW/AX/BT3 | Single-target intervention leaves P/SP/SE unchanged in 86/86 events; persistent alternative trajectories change P in 11/86; downstream geometry diagnostics record cell polygon/area changes and 2 exact-turn-sign convex flips; these are distinct intervention scopes and must not be combined into one counterfactual. |
| B0-EV-005 | VERIFIED | ALGORITHM_SEMANTIC | AY/AZ/BA/BM | Support-line geometry conformance is BOTH_CONFORMANT for 86/86; finite-segment per-side diagnostic is BOTH 53 / SURVIVOR_ONLY 11 / Z_ONLY 0 / NEITHER 22; source semantics show sweep uses support-line intersection, not a finite-segment predicate, so finite diagnostic is not a production violation criterion. |
| B0-EV-006 | VERIFIED | ALGORITHM_SEMANTIC | BB/BL/BM | 86/86 merge decisions have distinct creation identity/sequence; boundary correspondence is closed under rule-set V1 with comp1/comp4 obstructed and comp3/comp9 evidence insufficient; topology equivalence is not established. |
| B0-EV-007 | VERIFIED | SEMANTIC_AUDIT | BM | Across 86 production merge decisions, all 86 have behavioral/geometric/provenance/boundary evidence, but 0/86 have a proven semantic winner; no explicit policy criterion exists. |
| B0-EV-008 | VERIFIED | POLICY_DECISION | BO | Representative-selection semantics have 12 enumerated requirements: 9 MISSING, 3 PARTIAL, 0 fully AVAILABLE as approved normative contract; decision readiness is 0/12. |
| B0-EV-009 | VERIFIED | POLICY_DECISION | BT | Policy owner decision package has 11 decisions D01–D11 all PENDING; policy gate open requires owner decision; semantic oracle gate closed pending policy/labels; topology gate closed unresolved; production change gate closed with no production fix approved. |
| B0-EV-010 | VERIFIED | FIXTURE_INDEPENDENCE | BP/BR/BS | Policy-neutral fixture infrastructure covers 86 event fixtures; exact_x reconstructed 86/86 under full sweep context; 49-field manifest complete with no unclassified fields and no winner label leakage; C4 remains fixture-only/hypothetical. |
| B0-EV-011 | OPEN | ALGORITHM_SEMANTIC | AP/BM/BT | Historical production output wrongness under the current fixed production order and safety of any comparator/merge fix remain OPEN; current fixed order reproduces production P/SP/SE exactly in tested corpus. |
| B0-EV-012 | OPEN | ALGORITHM_SEMANTIC | BL/BM/BT | Topology equivalence / full boundary correspondence remains OPEN: comp1/comp4 obstructed and comp3/comp9 evidence insufficient under rule-set V1; 64/86 boundary pairs lack P signatures. |
| B0-EV-013 | INFERRED | ALGORITHM_SEMANTIC | AP/BM/BT | Path-sensitivity evidence (6-event/720 permutations and 86-decision corpus) cannot by itself select survivor/z or authorize a production fix; any generalization beyond the tested corpus remains an inference/limitation, not a new verified claim. |
| B0-EV-014 | VERIFIED | GOVERNANCE_CONTEXT | BZ/CA/CB/CC | Governance/readiness context remains frozen and closed: 47 CB requirements, 20 decision ownership, 10 readiness gates CLOSED, 6 engineering work packages, BU accepted decisions 0, real owner decisions 0, production fixes approved 0; evidence is prototype/fixture/mock only for real trust/transaction boundaries. |

## Rules kept

- Only existing frozen artifacts/scripts/input snapshots were referenced; missing referenced files are recorded per record (should be empty).
- No new 720/86 fixture, no new simulation run, no production comparator change, no M6-59 gate change.
- VERIFIED / INFERRED / OPEN are kept separate; OPEN/INFERRED records are not promoted.
