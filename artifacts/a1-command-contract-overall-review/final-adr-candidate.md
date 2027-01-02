# A1 Final Command Contract ADR — Overall Candidate

**Status:** A1_OVERALL_ADR_CANDIDATE_PENDING_FREEZE_APPROVAL  
**Review decision:** PASS_WITH_CONDITIONS  
**Implementation authorization:** NONE  
**Inputs:** A1 / A1-C / A1-D / A1-E artifacts (unchanged).

## 1. Accepted design principles

- Normalized internal command semantics/result/error model shared by CLI/REST/MCP/WebSocket; protocol wire bytes remain protocol-specific.
- Legacy CLI 49-command behavior/flags/stdout/stderr/exit codes, REST 12 routes/statuses/response fields, MCP 10 tool names/inputSchema/isError/text, WS ack/frame/done/error are compatibility assets; no silent change.
- `inputs` = positional resources/inline data; `options` = named behavior modifiers; per-command schema registry required.
- `request_metadata` vs `execution_context` vs `cancellation_handle`; remote cwd/temp_dir server-controlled; timeout capped; abort out-of-band.
- transport_status / execution_status / operation_status separated; transport success never implies operation success.
- Artifact identity (`artifact_id`) distinct from internal location (`internal_location`), external access capability (`external_access_reference`), and content integrity (`sha256`/`bytes`).

## 2. Candidate fields and invariants (pending approval)

- Candidate schema version: `1.1-draft-candidate`; original `1.0-draft` untouched and not replaced.
- Result: `status` = operation_status (`ok|partial|failed`); `ok === (status === "ok")`; candidate explicit transport_status (`ok|error|unknown`), execution_status (`not_started|running|completed|timed_out|cancelled|crashed|not_applicable`), operation_status alias.
- State matrix: 63 combinations classified: {"INVALID":20,"VALID":8,"CONDITIONAL":28,"NOT_APPLICABLE":7}.
- Partial/error candidate: `ok` => error null; `failed` => error non-null; `partial` may have null error only with a stable-code diagnostic identifying specific unfinished requested work/step/missing artifact (generic warning alone insufficient) or non-null for primary sub-operation failure. Primary overall failure => failed. This supersedes A1-C blanket rule pending A1E-U02 approval.
- Required/optional artifacts per-command: `operation_status=ok` forbids required artifact missing/partial/failed; optional artifact failure effect is per-command contract; artifact generation_status does not one-to-one determine result status; `generation_status=partial` never complete.
- Error taxonomy 9 codes x CLI/REST/MCP/WS mapping; unconfirmed mappings remain unconfirmed; error details/cause sanitized; legacy errors remain compatibility assets.
- Artifact descriptor candidate: id/kind/media_type/internal_location/external_access_reference/bytes/sha256/generation_status/cleanup_retention/role/metadata; external reference is opaque, revocable/expirable/authorized capability; cleanup_retention is unified policy reference.

## 3. Review conditions (must close before freeze/implementation)

1. Define transport_status boundary (protocol exchange vs adapter delivery capability) and prevent transport=error+execution=completed from being read as delivered success.
2. Restrict execution_status=not_applicable to explicitly declared non-executing commands; protocol rejection before task creation is not_started, not not_applicable.
3. Limit execution_status=running to live/session/progress models; never return it as terminal one-shot CommandResult.
4. Tighten partial + error=null: require stable-code diagnostic identifying specific unfinished work/step/missing artifact, distinguishable from generic warning; primary failure must be failed.
5. Per-command artifact contract registry (required/optional, success criteria, allowed generation_status, result impact, partial allowance, external reference authorization/expiry) required.
6. Keep all 21 owner decisions OPEN; final freeze requires separate owner approval; no schema/protocol behavior change without version approval.

## 4. Current protocol compatibility constraints

- CLI: 49 commands, legacy output/exit preserved; no new visible envelope by default.
- REST: 12 routes, legacy 400/404/500/200 and `{ok,command,args,exitCode,stdout,stderr,outputFile...}` preserved; known 200+ok:true+nonzero / spawn exitCode -1 risk and dieline-* route gap stay documented; no silent fix.
- MCP: 10 tools, inputSchema/text/isError preserved; no new tool auto-added.
- WS: separate streaming session (`ack/frame/done/error`), not forced into one-shot CommandResult.

## 5. Remaining owner decisions

See `owner-decision-traceability.json`: 21 OPEN (14 A1-D preserved + 7 A1-E added), all traceable, none approved.

## 6. Unauthorized implementation items

- No schema edits, no 1.1 serialization, no shared execution service.
- No src/input, src/output, src/adapters directories.
- No protocol/CLI/REST/MCP/WS behavior change, no storage/upload/cleanup/external reference implementation.
- No A2/A3/A4, B1/B2/B4/B5, no M6-59 gate/BU change.
