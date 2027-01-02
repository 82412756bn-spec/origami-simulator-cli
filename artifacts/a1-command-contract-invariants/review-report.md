# A1-E Invariant Audit Report

**Status:** CANDIDATE INVARIANTS / FINAL ADR CANDIDATE — pending overall A1 review; not implemented/frozen.

## Results

- State combination matrix: 63 combinations ({"INVALID":20,"VALID":8,"CONDITIONAL":28,"NOT_APPLICABLE":7}).
- Revised Result/Artifact invariants: required vs optional artifacts per-command; artifact status does not mechanically determine result status; generation_status partial never complete; internal/external path separation; identity/integrity/access separation.
- Revised partial/error semantics: `failed` requires error; `ok` requires error null; `partial` may have null error when localized/optional failure diagnostics identify the incomplete part, or non-null for primary sub-operation failure. This candidate supersedes A1-C blanket invariant pending approval.
- Final ADR candidate: `command-contract-final-adr-candidate.md`; separates accepted principles, candidate fields/invariants, compatibility constraints, remaining owner decisions, unauthorized implementation.
- Remaining owner decisions: 21 OPEN (14 preserved from A1-D + 7 A1-E added).

## Boundary

- Original A1, A1-C, A1-D artifacts unchanged (hash-verified).
- src/docs clean; no production directories; no tests/simulation/shadow; no A2/A3/A4/B1/B2/B4/B5; M6-59 External Handoff Pending/10 gates CLOSED/BU accepted 0.
