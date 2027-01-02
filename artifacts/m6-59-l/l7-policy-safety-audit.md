# L7 — Shadow Policy Engine Safety Audit

- Engine pure/deterministic: replay checksum equal = true
- No default silent admit: no matched rule -> review_required (unit test 15) = true
- Unknown labels / missing provenance fail-closed = true
- admit_candidate ≠ production admit: PE-ADM-01 output admission_class=admit_candidate/formal_production_admission=false = true
- K2 replay shadow admit count = 0 (should be 0)
- pending/quarantine not promoted: engine quarantine/defer decisions = {"reject":64714,"review_required":9198,"quarantine":20658,"defer":1}
- eps-sensitive preserves eps context: unit test 8 = true; flat_crane = true
- K2 vs shadow diffs = 22807 (all recorded with reason; by reason {"K2_review_vs_K5_quarantine_facehealth_ambiguous_priority":20658,"K2_defer_vs_K5_rule_catalog_decision(quarantine/reject)":2149})
- spec gaps recorded = 72953 (in l4-spec-gap-registry.jsonl)
- unresolved K1 retained = 15226 (verified failures 0)
- B cases still complete coverage = true
