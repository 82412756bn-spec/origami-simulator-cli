# A1-C Command Contract Semantic Supplement Report

**Status:** DESIGN_ONLY_PROPOSED; original A1 artifacts untouched; no source/docs/frozen/BU changes; no implementation.

## Deliverables
- `request-contract-semantics.md`: inputs/options rules, request_metadata vs execution_context, cwd/temp_dir trust, timeout_ms principle, cancellation mapping.
- `result-contract-invariants.md`: three orthogonal status dimensions, field invariants, partial semantics, artifact path/security, error sanitization.
- `artifact-contract-semantics.md`: artifact identity/kind/media/internal/external/bytes/hash/generation status/retention/partial behavior/path exposure.
- `error-protocol-mapping.json`: 9 error codes x CLI/REST/MCP/WS current behavior, target expression, compatibility risk, unconfirmed mapping, owner approval.
- `a1-c-open-questions.json`: 12 open questions.

## Key semantic clarifications
- `status=ok|partial|failed` is operation_status; `ok === (status === "ok")`; transport/execution/operation are separate dimensions.
- `partial` is business-defined, not generic exitCode != 0; usable artifact/sub-result plus explicit incomplete/failed step required.
- `error` non-null iff status != ok; `error.details/cause` must not leak secrets/stacks/absolute paths.
- Artifacts separate `internal_location` from `external_access_reference`; remote adapters must not expose raw internal paths by default.
- `request_metadata`, `execution_context`, `cancellation_handle` are semantically separate; abort is not normal JSON data; remote cwd/temp_dir are server-controlled.
- Existing CLI exit codes, REST HTTP status/body, MCP isError, WS error events remain unchanged; legacy mapping must be explicit/approved.

## Known compatibility risks highlighted
- REST completed nonzero CLI can return HTTP 200 + ok:true + exitCode!=(0); operation failure not equivalent to legacy ok.
- REST spawn error can resolve exitCode -1 under HTTP 200 ok:true; must not map to operation success.
- REST `dieline-export`/`dieline-parse` declared file outputs are not in COMMAND_FLAGS (accepted/executable route gap from A1).
- WS direct solver path and error events have no error code; streaming contract must remain separate from one-shot result.

## Boundary
- Original A1 artifacts verified unchanged by hash (see validation/boundary).
- `src`/`docs` clean, no src/input/output/adapters changes, no A2/A3/A4/B1/B2/B4/B5 started, M6-59 External Handoff Pending/10 gates CLOSED/BU accepted 0.
