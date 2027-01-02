# A1E-U01 Counterexamples and Gaps

**Status:** read-only source/design audit; no implementation or Schema freeze. Recommendation: DEFER.

## Enum/placement gaps

1. `transport_status=unknown` has no entry/exit/resolution rule; `transport_status=ok` boundary between protocol exchange and adapter delivery capability is unresolved (A1-F CF-04).
2. `execution_status=not_applicable` has no command-class registry; `running` must be session/live only, not terminal one-shot; timeout/cancel/crash mapping to current CLI/REST/MCP/WS is not implemented/verified.
3. `operation_status=partial` depends on A1D-U07 per-command partial rules and A1E-U02 partial/error rule; both OPEN/DEFER; U07 verified partial business path = 0.
4. `status` vs `operation_status` alias/rename remains OPEN (A1D-U06); duplication can create two authorities.
5. Top-level vs meta placement: top-level has best semantic alignment but no approval; meta has no source support; alternate enum set undefined.

## Real behavior gaps/counterexamples

- REST HTTP 200 + `ok:true` + CLI nonzero/-1: transport/execution/operation must be separated; legacy ok cannot equal operation status.
- WS `done` = frame loop end, not business success; abort has no terminal event; direct mapping would misclassify.
- MCP `isError` single boolean cannot express partial/transport/execution distinction.
- CLI `deliver` videoFailure retains artifacts + exit1; `pipeline` can lose deliver.videoError and possibly PASS/exit0; `pipeline` FAIL can return artifacts (artifact role unresolved, `UNRESOLVED_SEMANTIC_CONFLICT`).
- `generate` warning/criteria + exit0; `deliver` informational validation + exit0; warnings not structured diagnostics.
- No current adapter emits normalized transport/execution/operation statuses.

## Dependency status

- A1D-U05 OPEN/DEFER; A1D-U06 OPEN/DEFER; A1D-U07 OPEN/DEFER; A1E-U02 OPEN/DEFER; A1E-U01 OPEN.
- FB-02 BLOCKED; no schema delta applied; no enum/placement freeze.
