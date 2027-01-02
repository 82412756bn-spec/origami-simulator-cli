# A1E-U02 Remaining Evidence Gaps (Dependency-Aware Reassessment)

**Status:** read-only reassessment; all decisions remain OPEN/DEFER; FB-02 BLOCKED.

## Business semantics gaps (from U07)

- primary artifact verifiable definition: 0 formally approved primary artifacts; 8 role candidates UNVERIFIED; no per-command contract.
- optional sub-operation definition: 49 commands (8 audited, 41 unaudited); no required/optional declaration.
- per-command partial conditions: VERIFIED partial business path = 0; candidate source paths deliver/pipeline only.
- primary sub-operation failure boundary: not defined; pipeline videoError loss; SB-01 video optional/required ambiguous.

## Status semantics gaps (from U01)

- operation_status=partial complete normative semantics: not closed; depends U07/U02; 13 enum values 0 fully approved.
- partial/ok/failed exclusivity/combination: 63 matrix structurally complete but not semantically approved.
- enum terminal meanings: transport unknown/boundary, execution not_applicable/running/timeout/cancelled/crashed unresolved.
- field placement: top-level preliminary tendency not adopted; meta unsupported; alternate enum undefined.

## Diagnostic/error gaps (from U02 + U07 propagation)

- No structured warning vs error, localized vs primary failure, diagnostic severity/scope/operation association.
- pipeline drops deliver.videoError; optional threeError/autoSolve not gate conditions.
- Branch 1 (partial + error=null + localized diagnostics): not sufficient; generic warning cannot justify partial.
- Branch 2 (partial + non-null error + primary failure): not sufficient; primary/optional boundary undefined.
- `failed` with artifacts / pipeline FAIL+artifacts remains UNRESOLVED_SEMANTIC_CONFLICT (artifact role undefined).

## Formal dependency vs semantic association correction

- U02 formal dependency_ids: `A1D-U07`, `A1E-U01`.
- U01 formal dependency_ids: `A1D-U05` only; U06/U07/U02 are semantic associations, not original formal dependencies.
- U07 formal dependency_ids: `A1D-U05`, `A1D-U06`.
- U05 formal: none; U06 formal: `A1D-U05`.
- No dependency map modification; all OPEN preserved.
