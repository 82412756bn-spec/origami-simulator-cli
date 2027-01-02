# A1-D Schema Reconciliation Report

**Status:** PROPOSED_DRAFT_NOT_APPLIED_NOT_APPROVED.
**Inputs:** A1 original schemas + A1-C semantic supplement. **No original files modified.**

## Core reconciliation findings

- Original Request Schema has a single `context` containing protocol/request_id/cwd/temp_dir/timeout_ms/abort; A1-C requires semantic split request_metadata / execution_context / cancellation_handle. Delta proposes 1.1-draft-candidate split with legacy compatibility mapping; not applied.
- Original Result Schema has `status`/`ok`/`data`/`artifacts`/`diagnostics`/`error`/`meta`; A1-C requires operation_status invariant, explicit transport_status/execution_status, error non-null iff status!=ok, artifact split and partial semantics. Delta adds candidate fields/conditionals; original schema untouched.
- Original Artifact item has one `location`; A1-C requires internal_location + external_access_reference + generation_status + cleanup_retention. Delta proposes 1.1 candidate; legacy location compatibility-only internal mapping.
- A1-C error protocol matrix remains proposal-only: CLI stderr/exit, REST status/body, MCP error/isError, WS error event are compatibility assets; no protocol behavior changed.

## Field coverage

- Request delta fields: 12 covering context split, abort removal, timeout policy, inputs/options per-command schemas, versioning.
- Result delta fields: 13 covering status/ok/transport/execution/operation, artifacts/partial, diagnostics/error sanitization, meta.
- Artifact delta fields: 12 covering id/kind/location split/bytes/sha256/generation_status/retention/role/metadata.
- Legacy-to-normalized mappings: request 11, result 11, protocols 4.
- Unresolved decisions: 14.

## Validation / boundary

- `validation.json` checks delta coverage, required files, original A1/A1-C unchanged, src/docs clean, no production dirs, M6-59 gates closed, BU accepted 0.
- No implementation, no source/doc edits, no new tests/simulation, no A2/A3/A4/B1/B2/B4/B5 started.
