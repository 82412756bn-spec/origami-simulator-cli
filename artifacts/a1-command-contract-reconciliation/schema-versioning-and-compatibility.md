# A1-D Schema Versioning & Compatibility Policy

**Status:** PROPOSED / NOT APPROVED / NOT IMPLEMENTED.

## 1. Version states

- `1.0-draft`: original A1 schemas under `artifacts/a1-command-contract-design/` (unchanged, historical draft).
- `1.1-draft-candidate`: reconciliation candidate described by the three delta files (not written into original schemas, not approved).
- No production contract version is approved by A1-D.

## 2. Compatibility rules (proposed)

1. **No silent wire change**: CLI flags/stdout/stderr/exit code, REST paths/status/response fields, MCP tool names/inputSchema/isError/text content, and WS message types remain unchanged in compatibility mode.
2. **Adapter ownership**: each protocol adapter maps legacy wire format to/from the normalized internal contract; legacy fields are compatibility assets, not the normalized model.
3. **Additive first**: new normalized fields (`transport_status`, `execution_status`, `operation_status` alias, artifact generation/retention fields) are candidate additions. Breaking renames/removals (`context` split, `abort` removal, `location` split) require explicit version negotiation and approval.
4. **Version negotiation**: requests/responses carry explicit contract version; unsupported versions fail closed as validation/unsupported error, never silently downgraded. Exact negotiation mechanism (header/field/CLI flag) is unresolved.
5. **Legacy compatibility window**: `1.0-draft` readers retain old fields; `1.1-draft-candidate` adapters may provide both legacy compatibility fields and normalized fields only under an approved versioned mode. Duration/owner pending.
6. **Partial is business semantics**: adapting exit codes/HTTP status must not infer partial/failed from process exit code alone; per-command rules required.
7. **Artifact path safety**: target remote responses expose opaque `external_access_reference`, never raw `internal_location`; current REST `outputFile` path is legacy-only compatibility debt.
8. **Sanitization**: normalized `error.details/cause` are allowlisted/redacted; legacy stdout/stderr remain legacy fields and must not be copied raw into normalized error details.

## 3. Field rename/split compatibility matrix

| Legacy field | Target candidate | Compatibility strategy | Approval |
|---|---|---|---|
| `context.protocol/request_id` | `request_metadata.*` | compatibility adapter maps; 1.0 context still accepted in legacy mode | PENDING |
| `context.cwd/temp_dir` | `execution_context.*` server-controlled | reject/ignore remote input; CLI local policy only | PENDING |
| `context.timeout_ms` | `execution_context.timeout_ms` + optional requested timeout | only lower-than-cap client hint; exact wire unresolved | PENDING |
| `context.abort` | `cancellation_handle` out-of-band | remove from serialized JSON candidate; protocol adapter cancellation | PENDING |
| `status` | `operation_status` (alias) | retain status as required compatibility alias in 1.1 candidate | PENDING |
| `ok` | invariant `status == ok` | strict boolean; transport/execution separate | PENDING |
| `artifacts[].location` | `internal_location` + `external_access_reference` | legacy location internal-only compatibility mapping; no remote exposure | PENDING |
| `artifacts[].generation_status` absent | `complete/partial/failed` | new required candidate field; per-artifact status | PENDING |
| `error.details/cause` | sanitized allowlist | legacy fields retained, normalized sanitized | PENDING |

## 4. Adapter responsibility

- CLI adapter: preserve legacy command output/exit; construct/consume normalized contract only internally; no new visible envelope by default.
- REST adapter: preserve legacy HTTP mapping; normalized status/error/artifact fields only in versioned opt-in mode; known 200+ok:true+nonzero anomaly must not be treated as normalized success.
- MCP adapter: preserve tool names/schema/text/isError; optional structuredContent needs separate approval.
- WebSocket adapter: preserve separate streaming session model (`ack/frame/done/error`); do not force one-shot CommandResult onto frames.

## 5. Non-goals

- No original schema edits, no production code changes, no migration implementation, no approval of version semantics.
