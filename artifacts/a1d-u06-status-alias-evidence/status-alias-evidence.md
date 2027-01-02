# A1D-U06 Status Alias and Rename Empirical Verification

**Decision ID:** A1D-U06  
**Current OPEN status:** `OPEN` (unchanged)  
**Recommendation:** **DEFER** final alias/rename decision; no implementation/schema freeze.

## 1. Question

Approve status/operation_status alias/rename policy (keep status required or deprecate)

Candidate options:
- `KEEP_STATUS_REQUIRED_AND_OPERATION_STATUS_ALIAS`
- `RENAME_STATUS_TO_OPERATION_STATUS_WITH_DEPRECATION`
- `KEEP_STATUS_ONLY_NO_ALIAS`

## 2. Source usage facts (VERIFIED)

- `operation_status` hits: source=0, tests=0, docs=0. No current normalized CommandResult implementation exists in `src/`.
- Source `status` hits: 29 across files; categories: SWEEP_STATUS_STRUCTURE, FFMPEG_PROCESS_EXIT_STATUS, DISPLAY_STATUS_LABEL, HTTP_REQUEST_LOG_STATUS, PRESETS_ACTION_NAME, DESCRIPTION_TEXT_ONLY, BROWSER_WINDOW_STATUS, COMMENT_DOMAIN_STATUS, HTTP_RESPONSE_STATUS.
- Source `ok` hits: 190; categories: REST_HTTP_ENVELOPE_OR_HEALTH, SOLVER_LOCAL_RESULT_BOOLEAN, COMMAND_LOCAL_RESULT_OR_CLI_JSON, CLI_LOCAL_PRESET_OR_COMMAND_RESULT, MCP_LOG_OR_TOOL_RESULT_AUXILIARY, UTILITY_LOCAL_RESULT_BOOLEAN.
- Tests `status` hits: 125 (HTTP/process status, perf-regression status enum, sweep-internal status; see inventory).
- Source `status` is not one unique semantic: sweep status BST, HTTP status, ffmpeg process status, display emoji, presets action, browser window status, HTTP response status, description/comment text.
- Source `ok` fields are local utility/solver/command results or REST/MCP legacy envelopes, not a normalized CommandResult.ok; REST `ok:true` can coexist with nonzero/exitCode -1; MCP isError derives from exitCode; WS uses ack/frame/done/error with no status/ok.

## 3. Design evidence (DESIGN_ONLY)

- A1-C defines CommandResult.status (ok/partial/failed) and candidate invariant `ok === (status === "ok")`; A1-D proposes operation_status alias/status relation; A1-E matrix uses operation_status and A1-F requires conditions; A1-G keeps A1D-U06 OPEN, FB-02 blocked.
- A1D-U05 is OPEN/DEFER; A1D-U01 is OPEN/DEFER. No schema delta is applied: original schemas keep `contract_version = "1.0-draft"` and result `status` enum ["ok","partial","failed"].

## 4. Adapter consumer audit

- **CLI**: consumes CommandResult.status=false; No CommandResult.status/operation_status. CLI --json command outputs use some local ok flags (e.g. cp-edit/fold-import/likeness); CLI process exit code is the primary legacy signal. Current success signal: exitCode 0/nonzero; process.exit(1); process.exitCode=1; command-specific text/JSON. Risk: Renaming/removing normalized status is not visible in current CLI (no normalized envelope), but changing existing CLI --json ok/exit behavior would be breaking.
- **REST**: consumes CommandResult.status=false; No response body status or operation_status. Response body has ok:true/false and exitCode; HTTP status is separate. `res.status` only in tests/mocks or HTTP client code, not normalized Result. Current success signal: HTTP status + body {ok, command, args, exitCode, stdout, stderr, outputFile...}; ok:true can coexist with nonzero exitCode; spawn error resolves exitCode -1 under 200 ok:true.. Risk: Adding/renaming normalized fields cannot change existing REST ok/exitCode/HTTP behavior; legacy ok is not operation success.
- **MCP**: consumes CommandResult.status=false; No status/operation_status; JSON-RPC error or content text {stdout,stderr,exitCode} + isError based on exitCode; logToolCall has auxiliary ok boolean. Current success signal: isError=(exitCode!==0), JSON-RPC -32602/-32700/-32601 errors; tool result text JSON. Risk: Renaming normalized field does not affect current MCP wire; future mapping must preserve isError/text and not conflate MCP protocolVersion with CommandResult status.
- **WebSocket**: consumes CommandResult.status=false; No status/ok/operation_status; message type ack/frame/done/error only; window.status in commercial-renderer is a browser helper unrelated to WS. Current success signal: ack/frame/done/error; done=frame loop finished; socket close aborts without terminal done. Risk: Renaming normalized field does not affect WS; future mapping cannot replace message type or treat done as operation ok.

No adapter currently consumes CommandResult.status/operation_status; no adapter has a body `status` field or `operation_status`. All current version surfaces/status concepts are protocol-local.

## 5. Option assessment

| Option | Evidence status | Main evidence | Compatibility / risk |
|---|---|---|---|
| `KEEP_STATUS_REQUIRED_AND_OPERATION_STATUS_ALIAS` | DESIGN_ONLY | CONDITIONAL: possible only if one runtime value backs both names; current code has neither normalized field | BEST: preserves required status in 1.0-draft; no current adapter consumes normalized field; Risk: status="ok", operation_status="failed", ok=true contradictory unless invariant enforced; A1-E/F flag dual truth |
| `RENAME_STATUS_TO_OPERATION_STATUS_WITH_DEPRECATION` | DESIGN_ONLY | Candidate simpler single field but no implementation; legacy status consumers need migration | HIGH RISK: A1 1.0 schema and any consumers using status would change; no current normalized implementation, but version dependency unresolved; No dual-field contradiction if no legacy alias; migration state can have old/new mismatch unless versioned |
| `KEEP_STATUS_ONLY_NO_ALIAS` | DESIGN_ONLY | STRONG: one field, no alias contradiction; current 1.0-draft already has status | HIGHEST: matches 1.0-draft schema; no rename; but semantic naming may remain ambiguous with transport/execution; No dual-field contradiction; ok===status==ok invariant candidate still required; status meaning must be documented as operation status |

## 6. Conclusion

- Existing `status` does **not** have a unique semantic in current source; it has many unrelated uses. Existing `ok` is not a normalized CommandResult field, so the candidate invariant `ok === (status === "ok")` is not currently observable/implemented.
- Dual-field `status` + `operation_status` is **not proven necessary** and introduces a direct contradiction risk (`status="ok", operation_status="failed", ok=true`) unless runtime single-truth + invariant validation is proven.
- Rename requires version negotiation A1D-U01 and deprecation/compatibility evidence; keep-status-only avoids dual truth but has naming-clarity risk; keep-status-with-alias has best legacy compatibility only if single-source invariant is enforced.
- No option is adopted; A1D-U06 stays OPEN and **DEFER**. No schema delta, adapter implementation, or freeze authorization.
