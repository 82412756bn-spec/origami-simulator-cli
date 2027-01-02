# A1-C Result Contract Invariants

**Status:** DRAFT / DESIGN_ONLY / NOT IMPLEMENTED.

## 1. Three orthogonal success dimensions

The current adapters conflate transport, process execution, and business operation outcomes. The internal model MUST keep them distinct:

| Dimension | Meaning | Examples |
|---|---|---|
| `transport_status` | Did the protocol exchange occur and return a response/frame? | HTTP response sent, MCP response sent, WS frame sent, CLI process launched |
| `execution_status` | Did the command runner finish executing? | `completed`, `timeout`, `cancelled`, `not_started`, `crashed` |
| `operation_status` | Did the requested business operation succeed? | `ok`, `partial`, `failed` |

In A1-C, `CommandResult.status` corresponds to **operation_status**; `CommandResult.ok` is **only** `operation_status === ok`. Transport/execution state must not be collapsed into this boolean. During a future schema revision, `meta` should carry `transport_status` and `execution_status`, or they should be explicit top-level fields; legacy protocol envelopes remain separate.

Examples:

- REST request delivered, CLI process completed with exitCode 1, business pipeline FAIL: `transport_status=OK`, `execution_status=completed`, `operation_status=failed`, `ok=false`. Legacy REST may still currently return HTTP 200 and `ok:true`; that legacy behavior is a compatibility bug/risk, not a license to merge semantics.
- Deliver produces SVG but mp4 dependency fails: transport OK, execution completed, `operation_status=partial`, `ok=false`, artifacts retained as partial/complete respectively.
- Spawn error before process starts: transport may be OK, execution `not_started`/`crashed`, operation `failed`.

## 2. Field invariants

| Field | Invariant |
|---|---|
| `status` | Exactly one of `ok`, `partial`, `failed`. `ok`: all required operation steps completed and required artifacts meet success criteria. `partial`: at least one usable result/artifact or completed business sub-result exists, but at least one requested/required step or artifact is incomplete/failed, with explicit diagnostics/error. `failed`: primary operation did not complete and no usable primary result/artifact is available. `partial` is a business-defined state, never simply `exitCode != 0`. |
| `ok` | Strictly `status === "ok"`. Invariant expression: `ok === (status === "ok")`. `partial` and `failed` both have `ok=false`. No adapter may set `ok=true` when business operation failed/partial. |
| `data` | Command-specific business output only (JSON-serializable). Must not contain diagnostics, artifact path lists, or transport metadata. May be null for file-only commands. Path-like values belong in `artifacts` or sanitized references, not raw local paths. |
| `artifacts` | Ordered list of produced artifacts; empty when no artifact is produced. Every item has stable identity within result, kind/media_type, internal location, external access reference (may be null), bytes/sha256 when available, generation_status, cleanup/retention metadata. A complete artifact must exist and be readable with matching bytes/hash at result creation; a partial artifact must declare partial generation; a failed artifact must not be advertised as usable. |
| `diagnostics` | Non-fatal and contextual messages with severity `info|warning|error`, stable code, message, optional details. Diagnostics never replace `data` or `error`. If any diagnostic has severity `error`, then `status` cannot be `ok`. Warning/info may accompany `ok`. |
| `error` | Non-null iff `status != ok`; null iff `status == ok`. Contains stable code from the approved error taxonomy, category, message, retriable, optional sanitized details. Primary cause; secondary failures remain in diagnostics. |
| `meta` | Execution/compatibility metadata: contract_version, protocol, adapter, request_id, duration_ms, optional command_version, optional legacy status fields. Must be JSON-serializable and safe for logs; no secrets or raw absolute paths. |

## 3. Partial-result semantics

- `partial` requires an explicit business success criterion per command (e.g. SVG retained while optional video failed).
- It requires at least one usable artifact/result and at least one failed/incomplete requested sub-operation with diagnostic/error explaining what is missing.
- It must not be inferred from a nonzero exit code alone; a command that exits nonzero because its primary operation failed is `failed`, not partial.
- Legacy exit codes remain mapped by each adapter separately; `partial` does not rewrite legacy CLI exit semantics without approval.

## 4. Artifact path/security invariants

- `internal_location` is trusted/internal and must not be exposed to remote clients by default.
- `external_access_reference` is an opaque handle/token/URL or null; remote adapters expose only this reference, never raw absolute temp paths.
- `bytes`/`sha256` are computed for complete artifacts; for partial artifacts they may be present only with `generation_status: partial` and cannot imply complete success.
- Cleanup/retention ownership and expiry are explicit; no command may leak temp files silently. Exact TTL/policy is an open question.
- A failed operation must not leave a usable external access reference to an orphan/incomplete file.

## 5. Error/details sanitization

- `error.message` is a stable, user-facing/sanitized summary; `error.details` only allowlisted structured fields.
- `error.cause`, stack traces, raw command output, environment variables, secrets, and absolute local paths must not be exposed by default; they may be retained in protected internal logs only if policy allows.
- Existing legacy stderr/stdout fields in CLI/REST/MCP remain compatibility assets and may contain rich diagnostics; the normalized contract must not copy them into `error.details` without redaction.
- RS-2323-style local path leakage risk: REST currently returns temp output paths; compatibility mode may preserve legacy fields, but target `external_access_reference` must be non-path.

## 6. Non-goals

- No changes to current CLI exit codes, REST HTTP status/body, MCP `isError`, or WS message types in A1-C.
- No storage/upload/cleanup implementation.
