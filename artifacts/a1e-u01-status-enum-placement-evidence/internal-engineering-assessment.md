# A1E-U01 Internal Engineering Assessment

**Decision:** `DEFER`  
**Decision status:** `OPEN` (preserved)  
**Scope:** internal evidence/judgment; not formal approval, schema freeze, or implementation authorization.

## Required answers

- **Three status dimensions separation:** empirically supported by U05/U06/U07 source observations and adapter behavior (REST 200+ok:true+nonzero, CLI exit1+artifacts, MCP isError, WS done/error). Keep as design principle.
- **Enum completeness:** NOT complete enough to approve. `transport_status=unknown` has no defined transition; transport ok/error boundary unresolved; execution `not_applicable`/`running`/timeout/cancel/crash mappings lack implementation/registry; operation partial depends on U07/U02; 63 matrix combinations are structurally complete but not semantically validated.
- **Top-level vs meta:** TOP_LEVEL_ENUMS_AS_PROPOSED has best semantic alignment (first-class dimensions, machine consumption, matrix/direct adapter mapping); META_PLACEMENT has no source support and risks treating core semantics as auxiliary; ALTERNATE_ENUM_SET is undefined. Top-level is preliminary tendency only, not adopted; external protocol wire formats remain unchanged via Adapter mapping.
- **Enums dependent on U07:** `operation_status=partial` (and artifact/result relationship), plus any per-command primary/optional sub-operation classification; U07 remains OPEN/DEFER with 0 verified partial business paths.
- **What must remain DEFER:** exact enum values/placement, transport boundary, not_applicable/running applicability, timeout/cancel/crash mapping, partial/error relationship, status alias.
- **Internal conclusion:** **DEFER**; preserve A1E-U01 OPEN, dependencies U05/U06/U07/U02 OPEN, FB-02 BLOCKED; no Schema/Adapter implementation.

The separation principle can be retained as a design input for U02, but it does not authorize freezing top-level fields, enum table, or any implementation.
