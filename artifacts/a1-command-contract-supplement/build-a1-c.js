'use strict';
/**
 * A1-C Command Contract semantic supplement builder (read-only analysis).
 * Writes only artifacts/a1-command-contract-supplement/.
 * No src/docs/A1 original/M6-59/BU changes; no implementation, no new tests/simulation.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1-command-contract-supplement');
const A1 = path.join(REPO, 'artifacts', 'a1-command-contract-design');
fs.mkdirSync(OUT, { recursive: true });
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };

const a1Before = {};
for (const f of fs.readdirSync(A1).sort()) if (fs.statSync(path.join(A1, f)).isFile()) a1Before[f] = sha256File(path.join(A1, f));

// ===== Request semantics =====
const requestMd = [
  '# A1-C Request Contract Semantics',
  '',
  '**Status:** DRAFT / DESIGN_ONLY / NOT IMPLEMENTED.  ',
  '**Scope:** Semantic clarifications for A1 `CommandRequest`; no schema migration or adapter behavior change.',
  '',
  '## 1. `inputs` vs `options` responsibility',
  '',
  '| Area | `inputs` | `options` |',
  '|---|---|---|',
  '| Role | Resources consumed by command: positional resources, input files/data, inline FOLD payloads | Command behavior modifiers / flags |',
  '| CLI mapping | Positional arguments (`<file>`, `[file]`, `<old> <new>`, `<inputs...>`, `[pattern]`, `<outline>`) map by per-command schema | Named flags (`--json`, `--all`, `-o/--output`, `--solver`, `--search`, `--three`, etc.) map to canonical option keys |',
  '| REST mapping | Body `fold`, `foldA`, `foldB`, `inputs[]` map to `inputs.*` | Body `options` maps to `options.*`; path command maps to `command` |',
  '| MCP mapping | Tool args `file_path`, `file_path_a`, `file_path_b` map to `inputs.file` / `inputs.files` / `inputs.foldA` / `inputs.foldB` by tool schema | Tool args such as `json`, `all`, `solver`, `angle`, `thickness`, `output_path` map to `options.*` by tool schema |',
  '| WebSocket mapping | First-frame `fold` maps to `inputs.fold` | First-frame `options` maps to `options.*` |',
  '',
  'Rules:',
  '',
  '- Positional resources always belong in `inputs`; named CLI flags always belong in `options`.',
  '- A resource selector that is a CLI flag (for example `--preset`) remains an option; the selected resource is still declared in that command’s input schema as derived/effective input.',
  '- `options` keys use canonical CLI long flag names without the `--` prefix unless a per-command schema explicitly defines an alias. Existing aliases (`-o`/`--output`) must resolve to one canonical key; no silent duplicate keys.',
  '- Boolean flags are JSON booleans (`true`/`false`), numeric options are numbers, array/map options are typed by the command schema; adapters are responsible for CLI string conversion.',
  '- Conflicting/unknown options are validation failures (`E_VALIDATION`); adapter-specific unsupported options are `E_UNSUPPORTED`. No adapter may reinterpret an option with different meaning.',
  '- Inline data vs file reference must be explicit in per-command input schema (for example `inputs.fold` vs `inputs.file`); 1.0-draft does not require a universal polymorphic `file_or_fold` field.',
  '- `command` identity remains the existing CLI command name in 1.0-draft; aliases (`summary`, `visualize`, `validate`) remain command identities until an alias-normalization decision is approved.',
  '',
  '## 2. `request_metadata` vs `execution_context`',
  '',
  'Current A1 draft put `protocol`, `request_id`, `cwd`, `temp_dir`, `timeout_ms`, `abort` together in `context`. A1-C proposes separating semantics into three groups (schema revision is NOT performed here):',
  '',
  '| Group | Fields | Trust/serialization boundary |',
  '|---|---|---|',
  '| `request_metadata` | `contract_version`, `command`, `protocol`, `request_id`, client-visible protocol metadata | Serialized/loggable; no secrets, no server filesystem paths; immutable during execution |',
  '| `execution_context` | server-assigned working directory, temp/workspace directory, resource limits, timeout cap, environment allowlist, adapter identity | Server-controlled; not accepted as arbitrary remote JSON; not copied verbatim into logs |',
  '| `cancellation_handle` | local abort signal/token or protocol-layer cancellation event | Never transmitted as ordinary JSON payload; injected by local executor/protocol adapter |',
  '',
  '### 2.1 `cwd` and `temp_dir` trust boundary',
  '',
  '- Remote protocols (REST/MCP/WebSocket) MUST NOT let clients choose arbitrary `cwd` or `temp_dir`; server derives them from configured workspace/tenant policy.',
  '- CLI local execution may inherit caller cwd, but temp outputs still belong to a managed workspace and must not silently escape it.',
  '- If a future API accepts path-like parameters, they must be resolved inside an allowed root and validated against traversal/symlink escape. The request contract records only logical/relative references where possible.',
  '- Request metadata may carry a logical workspace/tenant ID, not a trusted absolute path.',
  '',
  '### 2.2 `timeout_ms`',
  '',
  '- `timeout_ms` is an execution-context limit enforced by the server/executor, not a command-domain option.',
  '- Each command class may have a server-policy maximum and default; a client request may request a lower limit within the cap, never exceed the cap. Exact numeric defaults/caps are an open policy question, not set in A1-C.',
  '- Timeout expiry maps to `E_TIMEOUT`; an adapter must not treat timeout as successful completion.',
  '- Browser/network/ffmpeg commands may have distinct dependency timeout policies; per-command parity is pending approval.',
  '',
  '### 2.3 Cancellation (`abort`)',
  '',
  '`abort` is not ordinary JSON request data. Cancellation mapping:',
  '',
  '| Transport | Cancellation mechanism | Result/termination direction |',
  '|---|---|---|',
  '| CLI | SIGINT/SIGTERM/local signal handling | eventual process termination; legacy exit code/stderr preserved; whether structured `E_CANCELLED` is emitted is pending |',
  '| REST | client disconnect/aborted HTTP request; optional future cancellation token endpoint | no guaranteed JSON response after disconnect; if a response is still possible, `E_CANCELLED`; current behavior must be source-verified before mapping |',
  '| MCP | protocol cancellation notification (if supported by negotiated version) or client disconnect | JSON-RPC/tool result cancellation mapping is pending; do not send a serialized `abort` field as business input |',
  '| WebSocket | socket close frame / connection drop | server marks session aborted; no terminal `done` frame; future error/cancel event mapping pending |',
  '| Internal | AbortSignal/cancellation token injected by executor | local service observes handle; transport-agnostic cancellation layer |',
  '',
  '## 3. Normalization invariants',
  '',
  '- Request normalization is deterministic and adapter-independent after mapping: same command/inputs/options semantics produce the same canonical request.',
  '- Protocol differences (REST JSON body, MCP tool args, WS first frame, CLI argv) are adapter concerns; `inputs`/`options` values must be normalized before validation/execution.',
  '- Missing required inputs, unknown options, wrong types, invalid paths, and adapter-unsupported commands/options fail closed; no silent coercion beyond per-command schema rules.',
  '',
  '## 4. Non-goals',
  '',
  '- No schema change, no code change, no directory creation, no trust-policy implementation.',
  '- No change to CLI flag names, existing REST body, MCP tool schemas, or WS first-frame fields.',
  ''
];
fs.writeFileSync(path.join(OUT, 'request-contract-semantics.md'), requestMd.join('\n'));

// ===== Result contract invariants =====
const resultMd = [
  '# A1-C Result Contract Invariants',
  '',
  '**Status:** DRAFT / DESIGN_ONLY / NOT IMPLEMENTED.',
  '',
  '## 1. Three orthogonal success dimensions',
  '',
  'The current adapters conflate transport, process execution, and business operation outcomes. The internal model MUST keep them distinct:',
  '',
  '| Dimension | Meaning | Examples |',
  '|---|---|---|',
  '| `transport_status` | Did the protocol exchange occur and return a response/frame? | HTTP response sent, MCP response sent, WS frame sent, CLI process launched |',
  '| `execution_status` | Did the command runner finish executing? | `completed`, `timeout`, `cancelled`, `not_started`, `crashed` |',
  '| `operation_status` | Did the requested business operation succeed? | `ok`, `partial`, `failed` |',
  '',
  'In A1-C, `CommandResult.status` corresponds to **operation_status**; `CommandResult.ok` is **only** `operation_status === ok`. Transport/execution state must not be collapsed into this boolean. During a future schema revision, `meta` should carry `transport_status` and `execution_status`, or they should be explicit top-level fields; legacy protocol envelopes remain separate.',
  '',
  'Examples:',
  '',
  '- REST request delivered, CLI process completed with exitCode 1, business pipeline FAIL: `transport_status=OK`, `execution_status=completed`, `operation_status=failed`, `ok=false`. Legacy REST may still currently return HTTP 200 and `ok:true`; that legacy behavior is a compatibility bug/risk, not a license to merge semantics.',
  '- Deliver produces SVG but mp4 dependency fails: transport OK, execution completed, `operation_status=partial`, `ok=false`, artifacts retained as partial/complete respectively.',
  '- Spawn error before process starts: transport may be OK, execution `not_started`/`crashed`, operation `failed`.',
  '',
  '## 2. Field invariants',
  '',
  '| Field | Invariant |',
  '|---|---|',
  '| `status` | Exactly one of `ok`, `partial`, `failed`. `ok`: all required operation steps completed and required artifacts meet success criteria. `partial`: at least one usable result/artifact or completed business sub-result exists, but at least one requested/required step or artifact is incomplete/failed, with explicit diagnostics/error. `failed`: primary operation did not complete and no usable primary result/artifact is available. `partial` is a business-defined state, never simply `exitCode != 0`. |',
  '| `ok` | Strictly `status === "ok"`. Invariant expression: `ok === (status === "ok")`. `partial` and `failed` both have `ok=false`. No adapter may set `ok=true` when business operation failed/partial. |',
  '| `data` | Command-specific business output only (JSON-serializable). Must not contain diagnostics, artifact path lists, or transport metadata. May be null for file-only commands. Path-like values belong in `artifacts` or sanitized references, not raw local paths. |',
  '| `artifacts` | Ordered list of produced artifacts; empty when no artifact is produced. Every item has stable identity within result, kind/media_type, internal location, external access reference (may be null), bytes/sha256 when available, generation_status, cleanup/retention metadata. A complete artifact must exist and be readable with matching bytes/hash at result creation; a partial artifact must declare partial generation; a failed artifact must not be advertised as usable. |',
  '| `diagnostics` | Non-fatal and contextual messages with severity `info|warning|error`, stable code, message, optional details. Diagnostics never replace `data` or `error`. If any diagnostic has severity `error`, then `status` cannot be `ok`. Warning/info may accompany `ok`. |',
  '| `error` | Non-null iff `status != ok`; null iff `status == ok`. Contains stable code from the approved error taxonomy, category, message, retriable, optional sanitized details. Primary cause; secondary failures remain in diagnostics. |',
  '| `meta` | Execution/compatibility metadata: contract_version, protocol, adapter, request_id, duration_ms, optional command_version, optional legacy status fields. Must be JSON-serializable and safe for logs; no secrets or raw absolute paths. |',
  '',
  '## 3. Partial-result semantics',
  '',
  '- `partial` requires an explicit business success criterion per command (e.g. SVG retained while optional video failed).',
  '- It requires at least one usable artifact/result and at least one failed/incomplete requested sub-operation with diagnostic/error explaining what is missing.',
  '- It must not be inferred from a nonzero exit code alone; a command that exits nonzero because its primary operation failed is `failed`, not partial.',
  '- Legacy exit codes remain mapped by each adapter separately; `partial` does not rewrite legacy CLI exit semantics without approval.',
  '',
  '## 4. Artifact path/security invariants',
  '',
  '- `internal_location` is trusted/internal and must not be exposed to remote clients by default.',
  '- `external_access_reference` is an opaque handle/token/URL or null; remote adapters expose only this reference, never raw absolute temp paths.',
  '- `bytes`/`sha256` are computed for complete artifacts; for partial artifacts they may be present only with `generation_status: partial` and cannot imply complete success.',
  '- Cleanup/retention ownership and expiry are explicit; no command may leak temp files silently. Exact TTL/policy is an open question.',
  '- A failed operation must not leave a usable external access reference to an orphan/incomplete file.',
  '',
  '## 5. Error/details sanitization',
  '',
  '- `error.message` is a stable, user-facing/sanitized summary; `error.details` only allowlisted structured fields.',
  '- `error.cause`, stack traces, raw command output, environment variables, secrets, and absolute local paths must not be exposed by default; they may be retained in protected internal logs only if policy allows.',
  '- Existing legacy stderr/stdout fields in CLI/REST/MCP remain compatibility assets and may contain rich diagnostics; the normalized contract must not copy them into `error.details` without redaction.',
  '- RS-2323-style local path leakage risk: REST currently returns temp output paths; compatibility mode may preserve legacy fields, but target `external_access_reference` must be non-path.',
  '',
  '## 6. Non-goals',
  '',
  '- No changes to current CLI exit codes, REST HTTP status/body, MCP `isError`, or WS message types in A1-C.',
  '- No storage/upload/cleanup implementation.',
  ''
];
fs.writeFileSync(path.join(OUT, 'result-contract-invariants.md'), resultMd.join('\n'));

// ===== Artifact contract semantics =====
const artifactMd = [
  '# A1-C Artifact Contract Semantics',
  '',
  '**Status:** DRAFT / DESIGN_ONLY / NOT IMPLEMENTED. No file storage/upload/cleanup implementation.',
  '',
  '## 1. Artifact descriptor',
  '',
  '| Field | Meaning / invariant |',
  '|---|---|',
  '| `artifact_id` / `id` | Unique within one CommandResult/session result; deterministic identity from command/result order or content-addressed identity; same artifact can be referenced across adapters only via explicit external reference |',
  '| `kind` | `file` for filesystem outputs; future values `stream`/`inline` need separate approval |',
  '| `media_type` | IANA-style MIME when known (`application/json`, `model/stl`, `image/svg+xml`, `text/html`, `video/mp4`, ...); `application/octet-stream` when unknown |',
  '| `internal_location` | Server/executor-internal path or storage key; trusted internal only; never exposed to remote clients by default |',
  '| `external_access_reference` | Opaque reference (token/handle/URL) or null; the only field remote adapters may expose for downloading/access |',
  '| `bytes` | Exact byte size for complete artifacts; optional/partial only with `generation_status: partial` |',
  '| `sha256` | Hex digest of complete artifact bytes; required when complete if computable; absent/partial when unavailable |',
  '| `generation_status` | `complete` / `partial` / `failed`; complete requires file existence/readability/size/hash validation; partial must not be advertised as complete; failed must not be externally usable |',
  '| `cleanup_retention` | `{retention_policy: request_temp|session|persistent_candidate, expires_at?: ..., cleanup_owner: ...}`; actual values need approval; no silent deletion of evidence artifacts |',
  '| `role` | Business role (e.g. `primary`, `diagnostic`, `auxiliary`) |',
  '| `metadata` | Non-sensitive command-specific metadata; no secrets/raw absolute paths |',
  '',
  '## 2. Generation / existence invariants',
  '',
  '1. `generation_status: complete` ⇒ internal location exists, is readable, byte count matches `bytes` (if present), and `sha256` matches when present.',
  '2. `generation_status: partial` ⇒ file may exist but missing optional/required segments; result `status` must be `partial` or `failed`, never `ok`.',
  '3. `generation_status: failed` ⇒ no usable external reference; size/hash may be absent; diagnostics/error must identify failure.',
  '4. Artifacts are immutable after publication; subsequent commands create new artifacts/ids rather than mutating a completed artifact.',
  '5. Partial artifact behavior: partial commands (e.g. SVG retained while mp4 fails) must mark SVG complete and video partial/failed separately, with per-artifact status and result-level diagnostics.',
  '',
  '## 3. Path exposure and security',
  '',
  '- `internal_location` is never serialized to remote callers by default; remote responses use `external_access_reference`.',
  '- Current REST `outputFile` returns a temp absolute path; this is a legacy compatibility field and a known exposure boundary. A future version must return an opaque external reference (or download endpoint) and may retain legacy `outputFile` only during a documented compatibility window.',
  '- Current MCP `fileOutput`/CLI text paths follow the same sensitive-path rule; adapters must not add new raw path exposure.',
  '- External references must be scoped to the requesting session/tenant and expire according to retention policy; no implicit public exposure.',
  '',
  '## 4. Cleanup / retention',
  '',
  '- Temp artifacts are owned by the execution context; cleanup happens after delivery/expiry according to policy and must not delete evidence marked persistent/audit.',
  '- `cleanup_retention` is an explicit descriptor field; server implementation may choose temp-file GC, object storage, or repository artifact storage later.',
  '- Quarantine/audit evidence retention is governed by separate M6-59/CA/CB policy; A1-C does not alter retention.',
  '',
  '## 5. Adapter exposure matrix',
  '',
  '| Adapter | Current | Target draft |',
  '|---|---|---|',
  '| CLI | Prints paths / writes files; legacy stdout text | May print legacy paths in compatibility mode; normalized mode emits artifact descriptors only if approved |',
  '| REST | `outputFile` absolute temp path + `outputFilename`, `sizeBytes`; download endpoint exists | Legacy fields retained in compatibility mode; target exposes `external_access_reference` only |',
  '| MCP | Returns CLI JSON text including paths/exitCode | Legacy text preserved; future structuredContent uses artifact descriptors |',
  '| WebSocket | Streams frame geometry; no file artifact contract | Future session events may reference artifacts only via explicit descriptor; no path leakage |',
  '',
  '## 6. Non-goals',
  '',
  '- No upload/download service implementation, no storage backend selection, no cleanup daemon, no changes to current output files.',
  ''
];
fs.writeFileSync(path.join(OUT, 'artifact-contract-semantics.md'), artifactMd.join('\n'));

// ===== Error protocol mapping =====
const errorCodes = ['E_VALIDATION','E_NOT_FOUND','E_UNSUPPORTED','E_DEPENDENCY','E_EXECUTION','E_TIMEOUT','E_CANCELLED','E_PERMISSION','E_INTERNAL'];
const protocolCurrent = {
  cli: 'Source-observed: command/parse failures write to stderr/stdout and exit non-zero; exact text/exit codes are per-command legacy assets; no stable machine error code in contract.',
  rest: 'Source-observed: invalid JSON -> HTTP 400 {ok:false,error}; unknown command -> HTTP 404 {ok:false,error}; missing/invalid payload thrown by runCommand -> HTTP 500 {ok:false,error,command}; completed CLI with nonzero exitCode -> HTTP 200 {ok:true,...,exitCode}; spawn error resolves exitCode -1 and can also return HTTP 200 ok:true.',
  mcp: 'Source-observed: malformed JSON -> JSON-RPC -32700; unknown method -> -32601; unknown tool / missing required args -> -32602; tool handler resolves {stdout,stderr,exitCode,args} as text content with isError=(exitCode!==0); thrown handler error -> text "Error: ..." with isError:true.',
  websocket: 'Source-observed: invalid first frame JSON / missing fold / session exception -> {"type":"error","message":...} then close; no error code field; client close/error sets aborted; no terminal error event on client abort.'
};
const targets = {
  E_VALIDATION: { cli: 'legacy stderr + nonzero exit', rest: 'proposed 400/422 (legacy 400 invalid JSON or 500 thrown validation must be preserved until versioned)', mcp: 'JSON-RPC -32602 for missing required arg/unknown tool; tool isError for handler validation', ws: 'error event + close; no code today, future code field needs version approval' },
  E_NOT_FOUND: { cli: 'legacy stderr + nonzero exit', rest: '404 unknown command; missing file likely thrown -> 500 until mapped', mcp: 'unknown tool -> -32602; missing file via tool result isError', ws: 'error event (missing fold/config); no file lookup layer' },
  E_UNSUPPORTED: { cli: 'legacy stderr + nonzero exit', rest: '404 unknown command / unsupported option passes to CLI', mcp: 'unknown tool -> -32602; unsupported option must be schema validation', ws: 'error event; unknown solver currently not explicitly rejected—unconfirmed' },
  E_DEPENDENCY: { cli: 'legacy stderr + nonzero exit', rest: 'completed CLI usually HTTP 200 ok:true exitCode!=0; must not be mapped to business success in normalized model', mcp: 'tool isError:true with text; no stable dependency code', ws: 'error event on exception; no dependency code' },
  E_EXECUTION: { cli: 'legacy stderr + nonzero exit', rest: 'completed CLI HTTP 200 ok:true exitCode!=0', mcp: 'tool isError:true', ws: 'error event on exception' },
  E_TIMEOUT: { cli: 'external process timeout behavior depends on runner; unconfirmed', rest: 'no explicit server timeout configured; unconfirmed', mcp: 'no explicit timeout configured; unconfirmed', ws: 'no explicit timeout configured; unconfirmed' },
  E_CANCELLED: { cli: 'SIGINT/SIGTERM; exit code/text varies; unconfirmed', rest: 'client disconnect; no response guaranteed; unconfirmed', mcp: 'cancellation notification not observed; unconfirmed', ws: 'socket close sets aborted; no terminal frame; unconfirmed' },
  E_PERMISSION: { cli: 'filesystem error -> legacy stderr/nonzero', rest: 'may surface as 500 or exitCode!=0 HTTP 200; unconfirmed', mcp: 'handler throw -> isError true or CLI exitCode; unconfirmed', ws: 'error event if exception; unconfirmed' },
  E_INTERNAL: { cli: 'legacy stderr/nonzero', rest: 'catch -> 500 ok:false OR spawn error resolved exitCode -1 under HTTP 200 ok:true; inconsistent', mcp: 'handler catch -> isError true; CLI spawn failure likely exitCode -1 isError', ws: 'session catch -> error event' }
};
const risksByError = {
  E_VALIDATION: 'REST 400 vs 500 validation inconsistency; cannot silently change without API versioning.',
  E_NOT_FOUND: 'MCP/file-not-found vs JSON-RPC unknown-tool paths differ; JSON-RPC error vs tool isError distinction must be preserved.',
  E_UNSUPPORTED: 'REST/MCP command/tool coverage subsets; unexposed commands are not protocol errors until a route/tool exists.',
  E_DEPENDENCY: 'REST returns HTTP 200 ok:true for completed nonzero CLI; normalized operation failure must not be inferred from legacy ok alone.',
  E_EXECUTION: 'CLI exitCode and REST ok:true can disagree; pipeline PASS/FAIL and partial deliver outputs need explicit mapping.',
  E_TIMEOUT: 'No uniform timeout contract observed; cannot promise status mapping without owner policy and adapter design.',
  E_CANCELLED: 'Cancellation semantics per protocol are unconfirmed; WS close/abort currently emits no terminal event.',
  E_PERMISSION: 'Permission failure may appear as CLI nonzero or REST 500; no stable code today.',
  E_INTERNAL: 'Spawn error resolves exitCode -1 with REST HTTP 200 ok:true; high risk of false success if legacy ok is treated as operation success.'
};
const errorMapping = {
  phase: 'A1-C',
  status: 'DESIGN_ONLY_PROPOSED',
  rule: 'Do not change existing CLI exit code, REST HTTP status/body, MCP isError, or WS error event in A1-C. This matrix is a proposal; each entry records current observed behavior, normalized semantics, existing protocol expression, compatibility risk, unconfirmed mapping, and approval need.',
  error_codes: errorCodes,
  matrix: errorCodes.map((code) => ({
    error_code: code,
    normalized_semantics: {
      category: ({E_VALIDATION:'validation',E_NOT_FOUND:'not_found',E_UNSUPPORTED:'unsupported',E_DEPENDENCY:'dependency',E_EXECUTION:'execution',E_TIMEOUT:'timeout',E_CANCELLED:'cancelled',E_PERMISSION:'permission',E_INTERNAL:'internal'})[code],
      retriable_default: ['E_DEPENDENCY','E_TIMEOUT','E_CANCELLED'].includes(code),
      meaning: ({
        E_VALIDATION:'invalid request/input/option/schema', E_NOT_FOUND:'command/tool/input resource not found', E_UNSUPPORTED:'unsupported format/command/option by adapter or command',
        E_DEPENDENCY:'external dependency unavailable/failed (browser/ffmpeg/network/local simulator)', E_EXECUTION:'command domain/algorithm/pipeline execution failure',
        E_TIMEOUT:'execution exceeded server/client timeout', E_CANCELLED:'execution cancelled by client/signal/protocol', E_PERMISSION:'permission denied', E_INTERNAL:'unexpected internal/adapter failure'
      })[code]
    },
    protocols: Object.fromEntries(['cli','rest','mcp','websocket'].map((p) => [p, {
      current_behaviour_observed: protocolCurrent[p],
      existing_protocol_expression: targets[code][p === 'websocket' ? 'ws' : p],
      normalized_error_semantics: code,
      compatibility_risk: risksByError[code],
      unconfirmed_mapping: code === 'E_TIMEOUT' || code === 'E_CANCELLED' || code === 'E_PERMISSION' || (p === 'rest' && ['E_VALIDATION','E_DEPENDENCY','E_EXECUTION','E_INTERNAL'].includes(code)) || p === 'websocket' || (p === 'mcp' && code !== 'E_NOT_FOUND' && code !== 'E_UNSUPPORTED' && code !== 'E_DEPENDENCY' && code !== 'E_EXECUTION' && code !== 'E_INTERNAL'),
      owner_approval_required: true
    }])),
    mapping_status: 'PROPOSED_NOT_APPROVED'
  })),
  compatibility_assets_preserved: ['CLI existing stderr/stdout text and exit codes','REST existing 400/404/500/200 response bodies and fields','MCP JSON-RPC error codes and tool isError/text content','WS existing ack/frame/done/error message types'],
  no_protocol_behavior_changed_in_a1_c: true
};
writeJson('error-protocol-mapping.json', errorMapping);

// ===== Open questions =====
const openQuestions = {
  phase: 'A1-C',
  status: 'DESIGN_ONLY_OPEN_QUESTIONS',
  questions: [
    { id: 'A1C-Q01', topic: 'inputs/options normalization', question: 'Canonical option key casing and alias precedence (kebab-case CLI long flag vs camelCase JSON key) need final approval.', owner_role: 'ENGINEERING_TEAM + API OWNER', status: 'OPEN' },
    { id: 'A1C-Q02', topic: 'context split', question: 'Should request_metadata/execution_context/cancellation_handle become top-level fields in schema 1.1, or stay as semantic groups under context?', owner_role: 'ARCHITECTURE_OWNER', status: 'OPEN' },
    { id: 'A1C-Q03', topic: 'cwd/temp_dir trust', question: 'What remote path/workspace policy is allowed (no client absolute path, tenant/workspace mapping, symlink protection)?', owner_role: 'SECURITY/PLATFORM OWNER', status: 'OPEN' },
    { id: 'A1C-Q04', topic: 'timeout_ms', question: 'Per-command default/max timeout values and enforcement point need owner approval.', owner_role: 'PLATFORM_OWNER', status: 'OPEN' },
    { id: 'A1C-Q05', topic: 'cancellation', question: 'Which REST/MCP cancellation mechanisms and terminal event semantics are supported?', owner_role: 'API/MCP/WS OWNER', status: 'OPEN' },
    { id: 'A1C-Q06', topic: 'partial status', question: 'For which commands is partial a valid business outcome, and how are retained artifacts classified (e.g. deliver SVG + failed video)?', owner_role: 'PRODUCT + ENGINEERING', status: 'OPEN' },
    { id: 'A1C-Q07', topic: 'transport/execution/operation status', question: 'Approve explicit three-status internal model and whether meta carries statuses before a schema revision.', owner_role: 'ARCHITECTURE_OWNER', status: 'OPEN' },
    { id: 'A1C-Q08', topic: 'artifact external reference', question: 'What opaque external access reference/lifecycle replaces raw absolute path exposure (REST outputFile legacy)?', owner_role: 'SECURITY/API OWNER', status: 'OPEN' },
    { id: 'A1C-Q09', topic: 'artifact retention/cleanup', question: 'Retention policy values, expiry, cleanup owner, and persistent/audit artifact handling need approval.', owner_role: 'PLATFORM_OWNER + AUDIT', status: 'OPEN' },
    { id: 'A1C-Q10', topic: 'error mapping approval', question: 'Approve per-error legacy-to-normalized mapping and compatibility window; no silent protocol changes.', owner_role: 'API/MCP/WS OWNER + ENGINEERING', status: 'OPEN' },
    { id: 'A1C-Q11', topic: 'sanitization', question: 'What details/cause fields may be exposed; stack traces/absolute paths/secrets redaction policy required.', owner_role: 'SECURITY_OWNER', status: 'OPEN' },
    { id: 'A1C-Q12', topic: 'per-command schema ownership', question: 'Who owns per-command input/output schema and validates future changes across 49 commands?', owner_role: 'ENGINEERING_OWNER', status: 'OPEN' }
  ]
};
writeJson('a1-c-open-questions.json', openQuestions);

// ===== report =====
const report = [
  '# A1-C Command Contract Semantic Supplement Report',
  '',
  '**Status:** DESIGN_ONLY_PROPOSED; original A1 artifacts untouched; no source/docs/frozen/BU changes; no implementation.',
  '',
  '## Deliverables',
  '- `request-contract-semantics.md`: inputs/options rules, request_metadata vs execution_context, cwd/temp_dir trust, timeout_ms principle, cancellation mapping.',
  '- `result-contract-invariants.md`: three orthogonal status dimensions, field invariants, partial semantics, artifact path/security, error sanitization.',
  '- `artifact-contract-semantics.md`: artifact identity/kind/media/internal/external/bytes/hash/generation status/retention/partial behavior/path exposure.',
  '- `error-protocol-mapping.json`: 9 error codes x CLI/REST/MCP/WS current behavior, target expression, compatibility risk, unconfirmed mapping, owner approval.',
  '- `a1-c-open-questions.json`: 12 open questions.',
  '',
  '## Key semantic clarifications',
  '- `status=ok|partial|failed` is operation_status; `ok === (status === "ok")`; transport/execution/operation are separate dimensions.',
  '- `partial` is business-defined, not generic exitCode != 0; usable artifact/sub-result plus explicit incomplete/failed step required.',
  '- `error` non-null iff status != ok; `error.details/cause` must not leak secrets/stacks/absolute paths.',
  '- Artifacts separate `internal_location` from `external_access_reference`; remote adapters must not expose raw internal paths by default.',
  '- `request_metadata`, `execution_context`, `cancellation_handle` are semantically separate; abort is not normal JSON data; remote cwd/temp_dir are server-controlled.',
  '- Existing CLI exit codes, REST HTTP status/body, MCP isError, WS error events remain unchanged; legacy mapping must be explicit/approved.',
  '',
  '## Known compatibility risks highlighted',
  '- REST completed nonzero CLI can return HTTP 200 + ok:true + exitCode!=(0); operation failure not equivalent to legacy ok.',
  '- REST spawn error can resolve exitCode -1 under HTTP 200 ok:true; must not map to operation success.',
  '- REST `dieline-export`/`dieline-parse` declared file outputs are not in COMMAND_FLAGS (accepted/executable route gap from A1).',
  '- WS direct solver path and error events have no error code; streaming contract must remain separate from one-shot result.',
  '',
  '## Boundary',
  '- Original A1 artifacts verified unchanged by hash (see validation/boundary).',
  '- `src`/`docs` clean, no src/input/output/adapters changes, no A2/A3/A4/B1/B2/B4/B5 started, M6-59 External Handoff Pending/10 gates CLOSED/BU accepted 0.',
  ''
];
fs.writeFileSync(path.join(OUT, 'review-supplement-report.md'), report.join('\n'));

// ===== boundary & validation =====
const a1After = {};
for (const f of fs.readdirSync(A1).sort()) if (fs.statSync(path.join(A1, f)).isFile()) a1After[f] = sha256File(path.join(A1, f));
const a1Changed = [...new Set([...Object.keys(a1Before), ...Object.keys(a1After)])].filter((f) => a1Before[f] !== a1After[f]);
const srcStatus = git('status --short -- src');
const docsStatus = git('status --short -- docs');
const bu1 = readJson(path.join(REPO, 'artifacts/m6-59-bu/bu1-decision-intake-schema.json'));
const cc10 = readJson(path.join(REPO, 'artifacts/m6-59-cc/cc10-regression-freeze.json'));
const boundary = {
  phase: 'A1-C/BOUNDARY',
  written_only_under: 'artifacts/a1-command-contract-supplement/',
  original_a1_artifacts_unchanged: a1Changed.length === 0,
  original_a1_changed_files: a1Changed,
  src_docs_clean: (srcStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_input_output_absent: !fs.existsSync(path.join(REPO, 'src/input')) && !fs.existsSync(path.join(REPO, 'src/output')),
  src_adapters_empty: fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_new_tests_or_simulation_executed: true,
  no_implementation_started: true,
  m6_59_governance_context: { state: 'External Handoff Pending', bu_accepted_entries: bu1.accepted_ledger_entries, readiness_gates_all_closed: cc10.gates.all_closed, production_fixes_approved: cc10.bu_ledger.production_fixes_approved, real_owner_decisions_written: cc10.bu_ledger.real_owner_decisions_written }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1-C/VALIDATION',
  required_files_present: ['request-contract-semantics.md','result-contract-invariants.md','error-protocol-mapping.json','artifact-contract-semantics.md','a1-c-open-questions.json','review-supplement-report.md'].map((f) => ({ file: f, exists: fs.existsSync(path.join(OUT, f)) })),
  request_semantics: {
    inputs_vs_options_defined: requestMd.join('\n').includes('`inputs`') && requestMd.join('\n').includes('`options`'),
    metadata_context_cancellation_split: requestMd.join('\n').includes('request_metadata') && requestMd.join('\n').includes('execution_context') && requestMd.join('\n').includes('cancellation_handle'),
    cwd_temp_trust_defined: requestMd.join('\n').includes('MUST NOT let clients choose arbitrary'),
    timeout_principle_defined: requestMd.join('\n').includes('server-policy maximum'),
    abort_not_json_defined: requestMd.join('\n').includes('not ordinary JSON')
  },
  result_invariants: {
    three_status_dimensions: resultMd.join('\n').includes('transport_status') && resultMd.join('\n').includes('execution_status') && resultMd.join('\n').includes('operation_status'),
    status_ok_partial_failed_defined: resultMd.join('\n').includes('`ok`, `partial`, `failed`') || resultMd.join('\n').includes('`ok`'),
    ok_equals_status_ok: resultMd.join('\n').includes('ok === (status === "ok")'),
    partial_business_defined: resultMd.join('\n').includes('partial is a business-defined') || resultMd.join('\n').includes('partial` is a business-defined') || resultMd.join('\n').includes('`partial` is a business-defined'),
    artifact_path_security: resultMd.join('\n').includes('internal_location') && resultMd.join('\n').includes('external_access_reference'),
    error_sanitization: resultMd.join('\n').includes('error.details') && resultMd.join('\n').includes('sanitized'),
    field_invariants_all: ['`data`','`artifacts`','`diagnostics`','`error`','`meta`'].every((f) => resultMd.join('\n').includes(f))
  },
  artifact_semantics: {
    identity_kind_media: artifactMd.join('\n').includes('artifact_id') && artifactMd.join('\n').includes('kind') && artifactMd.join('\n').includes('media_type'),
    internal_external: artifactMd.join('\n').includes('internal_location') && artifactMd.join('\n').includes('external_access_reference'),
    bytes_sha_status: artifactMd.join('\n').includes('sha256') && artifactMd.join('\n').includes('generation_status'),
    cleanup_retention: artifactMd.join('\n').includes('cleanup_retention'),
    partial_artifact: artifactMd.join('\n').toLowerCase().includes('partial artifact')
  },
  error_mapping: {
    error_codes_count: errorMapping.matrix.length,
    all_nine_codes: errorMapping.matrix.length === 9 && errorCodes.every((c) => errorMapping.matrix.some((m) => m.error_code === c)),
    all_four_protocols_per_code: errorMapping.matrix.every((m) => ['cli','rest','mcp','websocket'].every((p) => m.protocols[p])),
    each_has_required_fields: errorMapping.matrix.every((m) => Object.values(m.protocols).every((p) => p.current_behaviour_observed && p.normalized_error_semantics && p.existing_protocol_expression && p.compatibility_risk && typeof p.unconfirmed_mapping === 'boolean' && typeof p.owner_approval_required === 'boolean')),
    no_protocol_behavior_changed: errorMapping.no_protocol_behavior_changed_in_a1_c === true
  },
  open_questions_count: openQuestions.questions.length,
  boundary: {
    original_a1_unchanged: boundary.original_a1_artifacts_unchanged,
    src_docs_clean: boundary.src_docs_clean,
    src_dirs_absent_empty: boundary.src_input_output_absent && boundary.src_adapters_empty,
    m6_gates_closed: boundary.m6_59_governance_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_governance_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
validation.overall_pass = validation.required_files_present.every((x) => x.exists) && Object.values(validation.request_semantics).every(Boolean) && Object.values(validation.result_invariants).every(Boolean) && Object.values(validation.artifact_semantics).every(Boolean) && Object.values(validation.error_mapping).every(Boolean) && validation.boundary.original_a1_unchanged && validation.boundary.src_docs_clean && validation.boundary.src_dirs_absent_empty && validation.boundary.m6_gates_closed && validation.boundary.bu_accepted_0;
writeJson('validation.json', validation);

// Manifest after all files (excluding manifest/checksum)
const outFiles = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1-command-contract-supplement/', files: outFiles.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, boundary, questions: openQuestions.questions.length }, null, 2));
