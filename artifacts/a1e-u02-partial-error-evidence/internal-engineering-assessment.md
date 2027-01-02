# A1E-U02 Internal Engineering Assessment

**Decision:** `DEFER`  
**Decision status:** `OPEN` (preserved)  
**This is internal engineering evidence/judgment, not formal approval, schema change, or implementation authorization.**

## Evidence status by candidate

- `A1E_REVISED_PARTIAL_ERROR_RULE`: **PARTIAL_SOURCE_SUPPORT / NOT DECISIVE**. Real examples (deliver video failure with retained artifacts, generate warning, deliver informational validation) are compatible with localized diagnostic/partial semantics, but structured diagnostics, per-command primary/optional contract, and runtime proof are missing; pipeline diagnostic-loss case remains.
- `REVERT_TO_A1C_BLANKET_RULE`: **NOT SUPPORTED**. It conflicts with A1-E revised candidate and does not fit current warning/informational-with-artifacts cases or partial+null-error design; A1-C remains historical.
- `OWNER_DEFINED_THIRD_RULE`: **UNVERIFIED / NOT SPECIFIED**. No third rule is defined; only gaps (primary sub-operation definition, structured diagnostics, propagation) are identified.

## Design principles that can remain

- `partial` is a business-defined outcome, not inferred from a transport or single diagnostic signal.
- Top-level `error` and localized diagnostics have distinct intended roles; a localized/optional failure need not automatically be top-level error.
- However `partial` needs verifiable evidence of unfinished requested work; a generic warning alone is insufficient (also A1-F condition).

## What remains unresolved

- Per-command required/optional/primary sub-operation classification (A1D-U07).
- Exact operation_status enum/field placement (A1E-U01).
- Structured diagnostic contract: severity/code/scope/related operation.
- Pipeline videoError propagation and FAIL-with-artifacts semantics.
- Mapping to CLI/REST/MCP/WS without changing legacy protocol behavior.
- A1E-U02 cannot freeze independently while A1D-U07/A1E-U01 remain OPEN; FB-02 stays BLOCKED.

## Final answers

- **Revised rule supported?** Partially by source behavior, not decisive; no adoption.
- **Counterexamples?** Yes: pipeline FAIL with artifacts, pipeline videoError dropped, no structured diagnostic distinction, protocol signals non-lossless.
- **Can retain design principles?** Yes: partial is business-defined; localized vs primary failure distinction must be explicit; generic warning insufficient.
- **Dependencies impact:** A1D-U07 (partial business rules/per-artifact) and A1E-U01 (status enum/placement) OPEN; no direct logical contradiction but mandatory dependencies.
- **Internal engineering conclusion:** **DEFER**; preserve A1E-U02 OPEN, A1D-U07 OPEN, A1E-U01 OPEN, FB-02 BLOCKED; no Schema/Adapter implementation.
