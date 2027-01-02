# A1 Final Command Contract ADR — Candidate

**Status:** FINAL_ADR_CANDIDATE_PENDING_OVERALL_REVIEW  
**Supersedes:** none (A1, A1-C, A1-D remain historical input artifacts)  
**Not approved / not frozen / not implemented.**

## 1. Accepted design principles (from reviews)

- CLI/REST/MCP/WebSocket share normalized internal command semantics/result/error model; protocol wire bytes need not be identical.
- Existing CLI 49-command behavior, stdout/stderr/exit codes, REST routes/status/response fields, MCP tool names/schemas/isError/text, WS ack/frame/done/error are compatibility assets and must not change silently.
- `inputs` carries positional resources/inline data; `options` carries named behavior flags; per-command schema registry is required for exact normalization.
- `request_metadata`, `execution_context`, `cancellation_handle` are semantically separate; remote cwd/temp_dir are server-controlled; timeout has server cap; abort is out-of-band, not ordinary JSON.
- CommandResult separates transport, execution, and business operation status; transport success never implies business success.
- Artifact separates internal storage location from opaque external access capability; integrity (bytes/sha256) is separate from authorization and identity.
- No candidate schema version is production-approved; original `1.0-draft` stays untouched; `1.1-draft-candidate` is a proposal.

## 2. Candidate fields and invariants (not approved)

### Request
- `contract_version`, `command`, `inputs`, `options`, plus semantic groups `request_metadata`, server-controlled `execution_context`, out-of-band `cancellation_handle`.
- `context` from 1.0 is compatibility-only; candidate 1.1 split requires version negotiation approval.

### Result
- `status` = operation_status alias (`ok|partial|failed`); `ok === (status === "ok")`.
- Candidate explicit `transport_status` (`ok|error|unknown`), `execution_status` (`not_started|running|completed|timed_out|cancelled|crashed|not_applicable`), `operation_status` alias
- `data` business result only; `artifacts` artifact descriptors; `diagnostics` nonfatal/local issues; `error` primary failure; `meta` safe runtime/compatibility metadata.
- Candidate state combination matrix in `state-combination-matrix.json`; 63 combinations classified VALID/INVALID/CONDITIONAL/NOT_APPLICABLE.
- Revised partial/error invariant (pending approval): `ok` => error null; `failed` => error non-null; `partial` => error may be null if localized/optional failures are represented by diagnostics, or non-null for primary sub-operation failure. This supersedes A1-C blanket `error != null iff status != ok`.
- Candidate `diagnostics severity=error => status != ok`.
- Candidate `partial` is command-business-defined and never inferred from exitCode alone.

### Artifact
- `id` is identity; `kind`/`media_type`; `internal_location` internal only; `external_access_reference` opaque capability (nullable, future revocable/expirable/authorized); `bytes`/`sha256` integrity; `generation_status` complete/partial/failed; `cleanup_retention` unified policy reference; `role`/`metadata`.
- Required vs optional artifacts are per-command contract; optional artifact failure may or may not force `partial` based on command contract. `operation_status=ok` requires no required artifact violation. `generation_status=partial` never becomes complete.

## 3. Current protocol compatibility constraints

- CLI exits/text preserved; legacy `--json` command schemas preserved; internal normalized envelope not exposed by default.
- REST existing 12 command routes and `{ok,command,args,exitCode,stdout,stderr,outputFile...}` preserved; known 200+ok:true+nonzero/exitCode -1 anomalies remain legacy debt, not normalized success; `dieline-export`/`dieline-parse` declared file outputs not accepted routes is a known gap.
- MCP 10 tools/inputSchema/text/isError preserved; no new tools in A1.
- WS streaming session preserved (`ack/frame/done/error`), separate from one-shot CommandResult.
- Legacy-to-normalized mapping files are directional designs; they do not imply lossless protocol expressibility and must not silently change wire behavior.

## 4. Remaining owner decisions (all OPEN, not closed)

See `remaining-owner-decisions.json` (A1-D 14 decisions retained + A1-E added invariant decisions). Key unresolved items include schema version negotiation, timeout/cancel policy, status enum/field placement, partial/error policy, required/optional artifact policy, external reference authorization/lifecycle, retention/cleanup owner, error sanitization, per-command schema ownership, and REST compatibility expression of three status dimensions.

## 5. Unauthorized implementation items

- No schema edits/1.1 serialization implementation.
- No src/input, src/output, src/adapters directories.
- No CLI/REST/MCP/WS behavior change or shared execution service.
- No storage/upload/cleanup/external reference implementation.
- No A2/A3/A4, B1/B2/B4/B5, no M6-59 gate/BU change.

## 6. Inputs

- A1: artifacts/a1-command-contract-design/
- A1-C: artifacts/a1-command-contract-supplement/
- A1-D: artifacts/a1-command-contract-reconciliation/
- A1-E: this directory (state matrix, result/artifact invariants, partial/error semantics, remaining decisions, validation).
