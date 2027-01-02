# Unresolved Status Alias Semantics (A1D-U06)

**Decision status:** OPEN  
**Recommendation:** DEFER

## Unresolved items

1. **Unique semantic of current `status`** — source uses status for sweep structure, HTTP status, process exit status, UI display, browser state, preset action, HTTP response; no CommandResult.status exists. Need product/API definition of normalized field not source rename.
2. **`ok` vs `status` invariant** — `ok === (status === "ok")` is design-only; no normalized CommandResult implementation; REST ok:true and CLI exitCode can disagree. Need implementation contract + validation tests.
3. **Schema alias vs runtime alias vs adapter mapping** — A schema with both status and operation_status can diverge; runtime single-source and serialized aliases need explicit invariant; adapter mapping needs per-protocol table.
4. **Dual-field necessity** — no current consumer of operation_status; no evidence that two serialized fields are required; must define why one field is insufficient.
5. **Rename/deprecation** — rename to operation_status needs version negotiation A1D-U01 and consumer migration; old A1 status enum and future clients need deprecation policy.
6. **Field placement / enum dependency** — A1D-U05 remains OPEN/DEFER (top-level vs meta vs hybrid; exact enums).
7. **Legacy adapter consumers** — CLI exitCode/partial deliver, REST ok:true+exitCode/HTTP status, MCP isError, WS ack/frame/done/error are not normalized status; future mapping must preserve external behavior.
8. **Status names in tests/docs** — perf-regression statuses (PASS/WARNING/etc), HTTP/spawn statuses, sweep status are different domains; must not conflate with CommandResult.status.
9. **Versioned migration / rollback** — no dual-version adapter test or migration/rollback evidence.

## Boundary

- A1D-U06 stays OPEN; A1D-U05 stays OPEN/DEFER; A1D-U01 stays OPEN/DEFER; FB-02 BLOCKED; no Schema/Adapter implementation.
