# A1 Command Contract ADR

**Status:** PROPOSED_DRAFT_NOT_IMPLEMENTED  
**Baseline:** package 2.181.0, HEAD 1b1dd328c7720790f50d4b4b08f946920e0d7dd6  
**Scope:** A1 non-executing design study only. No source/docs/frozen artifact/BU changes; no directory creation or code migration.

## Context (observed)

- Current CLI exposes 49 commands via `src/index.js`; 26 `--json` option declarations exist across command modules, and human text output is common elsewhere.
- REST `src/api/server.js` exposes 12 commands (`analyze`, `summary`, `visualize`, `validate`, `kawasaki`, `maekawa`, `selfintersection`, `mvalternation`, `stl`, `fold`, `diff`, `batch-analyze`) and spawns CLI subprocesses. Response envelope currently carries `{ok, command, args, exitCode, stdout, stderr, outputFile...}`; completed CLI with nonzero exitCode can return HTTP 200 `ok:true`.
- MCP `src/mcp/server.js` exposes 10 tools and likewise spawns CLI subprocess; result text serializes `{stdout, stderr, exitCode}` and `isError` follows exitCode.
- WebSocket `src/api/ws-fold.js` streams `ack/frame/done/error` for `/api/v1/ws/fold`; its first frame is `{fold, options}` and it directly requires `FoldSimulator` and `SpringMassSolver`, bypassing command dispatch.
- A0 established 48 verified current dependency edges and identified 5 responsibility crossings / 4 adapter gaps; REST/MCP subprocess coupling, WS direct solver coupling, and pipeline orchestration mixing remain the core design inputs.
- Existing adapter surface gaps: REST `FILE_OUTPUT_COMMANDS` names `dieline-export`/`dieline-parse` while `COMMAND_FLAGS` does not expose them; MCP exposes 10/49 commands; WS has only fold stream.

## Decision (draft)

1. Define a shared **CommandRequest / CommandResult** internal contract; protocol adapters map their own wire envelopes to/from it. Wire bytes need not be identical across CLI/REST/MCP/WebSocket.
2. Keep command identity equal to the existing CLI command names in `1.0-draft`; aliases (`summary`, `visualize`, `validate`) remain command identities until a later alias-normalization decision.
3. Separate one-shot CommandResult from streaming session events: WebSocket fold streaming uses a separate event contract direction (`ack/frame/done/error`), not a forced single result envelope.
4. Preserve existing CLI/REST/MCP/WS behavior in compatibility mode; normalized fields require explicit future versioning/opt-in.
5. Error model uses explicit codes/categories/retriable/diagnostics, mapped separately by each adapter. Partial output (e.g. retained SVG when optional video fails) uses `status: partial` with retained artifacts and diagnostics.

## Contract outline

- Request: `contract_version`, `command`, `inputs`, `options`, `context{protocol,request_id,cwd?,temp_dir?,timeout_ms?,abort?}`. Per-command schemas define exact input/option fields.
- Result: `contract_version`, `command`, `status` (`ok|partial|failed`), `ok`, `data`, `artifacts[]`, `diagnostics[]`, `error|null`, `meta{protocol,adapter,request_id,duration_ms,...}`.
- Artifact: `{id, kind, location, media_type?, bytes?, sha256?, role?, metadata?}`.
- Error codes: E_VALIDATION, E_NOT_FOUND, E_UNSUPPORTED, E_DEPENDENCY, E_EXECUTION, E_TIMEOUT, E_CANCELLED, E_PERMISSION, E_INTERNAL.

## Protocol adapter mapping summary

| Adapter | Current | Draft mapping | Compatibility rule |
|---|---|---|---|
| CLI | argv/stdout/stderr/exit | legacy output preserved; normalized envelope not exposed by default | 49 commands + exit codes unchanged |
| REST | POST /api/v1/:command; subprocess; legacy envelope | map request/result; versioned normalized envelope later | existing 12 routes/response fields preserved; known `dieline-*` gap documented |
| MCP | 10 tools; CLI subprocess; text JSON result | preserve tool names; normalized structured result later | tool names/required args/isError preserved |
| WebSocket | /api/v1/ws/fold; ack/frame/done/error | separate streaming session/event contract | message types/fields preserved in transition |

## Non-goals / boundaries

- No implementation, no new directories, no module migration, no CLI behavior change, no solver/geometry/comparator change, no M6-59 gate/BU change.
- No protocol response byte-equality requirement; only normalized internal semantics/result/error model.

## Risks and migration constraints

- **A1-RISK-01** (high): Changing CLI behavior/output breaks existing users/automation Mitigation: internal contract wraps existing commands; preserve stdout/stderr/JSON/exit code by default; version normalized output opt-in only
- **A1-RISK-02** (high): REST/MCP subprocess wrapping hides semantic errors and duplicates protocol logic Mitigation: define normalized internal command request/result/error contract; adapters call a shared application layer in a later authorized phase
- **A1-RISK-03** (medium): REST command/status inconsistencies become part of normalized contract Mitigation: explicit legacy-to-normalized mapping table; do not silently change status codes; verify reachable command list before future expansion
- **A1-RISK-04** (medium): WebSocket streaming forced into one-shot result would break protocol/latency semantics Mitigation: define separate streaming session/event contract; keep one-shot CommandResult for non-streaming; preserve current message types during transition
- **A1-RISK-05** (medium): Command-specific options/positional inputs are heterogeneous; generic schema may lose validation precision Mitigation: per-command schema registry referenced by request/result schemas; do not collapse all command-specific fields into untyped free-form object in final design
- **A1-RISK-06** (medium): Adapter expansion/error taxonomy change may misclassify domain failures vs dependency failures Mitigation: map E_EXECUTION vs E_DEPENDENCY explicitly; keep diagnostics separate from error; partial status for retained outputs
- **A1-RISK-07** (low): Design drifts into implementing dirs/code before approval Mitigation: A1 is documents/schemas only; no directory creation/no code migration

## Approval status

- Draft only. Open questions and approval checklist: `a1-open-questions-and-approval-checklist.json`.
- Implementation authorization is NOT requested or granted by this ADR.
