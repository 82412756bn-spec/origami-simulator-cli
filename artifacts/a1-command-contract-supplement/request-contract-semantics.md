# A1-C Request Contract Semantics

**Status:** DRAFT / DESIGN_ONLY / NOT IMPLEMENTED.  
**Scope:** Semantic clarifications for A1 `CommandRequest`; no schema migration or adapter behavior change.

## 1. `inputs` vs `options` responsibility

| Area | `inputs` | `options` |
|---|---|---|
| Role | Resources consumed by command: positional resources, input files/data, inline FOLD payloads | Command behavior modifiers / flags |
| CLI mapping | Positional arguments (`<file>`, `[file]`, `<old> <new>`, `<inputs...>`, `[pattern]`, `<outline>`) map by per-command schema | Named flags (`--json`, `--all`, `-o/--output`, `--solver`, `--search`, `--three`, etc.) map to canonical option keys |
| REST mapping | Body `fold`, `foldA`, `foldB`, `inputs[]` map to `inputs.*` | Body `options` maps to `options.*`; path command maps to `command` |
| MCP mapping | Tool args `file_path`, `file_path_a`, `file_path_b` map to `inputs.file` / `inputs.files` / `inputs.foldA` / `inputs.foldB` by tool schema | Tool args such as `json`, `all`, `solver`, `angle`, `thickness`, `output_path` map to `options.*` by tool schema |
| WebSocket mapping | First-frame `fold` maps to `inputs.fold` | First-frame `options` maps to `options.*` |

Rules:

- Positional resources always belong in `inputs`; named CLI flags always belong in `options`.
- A resource selector that is a CLI flag (for example `--preset`) remains an option; the selected resource is still declared in that command’s input schema as derived/effective input.
- `options` keys use canonical CLI long flag names without the `--` prefix unless a per-command schema explicitly defines an alias. Existing aliases (`-o`/`--output`) must resolve to one canonical key; no silent duplicate keys.
- Boolean flags are JSON booleans (`true`/`false`), numeric options are numbers, array/map options are typed by the command schema; adapters are responsible for CLI string conversion.
- Conflicting/unknown options are validation failures (`E_VALIDATION`); adapter-specific unsupported options are `E_UNSUPPORTED`. No adapter may reinterpret an option with different meaning.
- Inline data vs file reference must be explicit in per-command input schema (for example `inputs.fold` vs `inputs.file`); 1.0-draft does not require a universal polymorphic `file_or_fold` field.
- `command` identity remains the existing CLI command name in 1.0-draft; aliases (`summary`, `visualize`, `validate`) remain command identities until an alias-normalization decision is approved.

## 2. `request_metadata` vs `execution_context`

Current A1 draft put `protocol`, `request_id`, `cwd`, `temp_dir`, `timeout_ms`, `abort` together in `context`. A1-C proposes separating semantics into three groups (schema revision is NOT performed here):

| Group | Fields | Trust/serialization boundary |
|---|---|---|
| `request_metadata` | `contract_version`, `command`, `protocol`, `request_id`, client-visible protocol metadata | Serialized/loggable; no secrets, no server filesystem paths; immutable during execution |
| `execution_context` | server-assigned working directory, temp/workspace directory, resource limits, timeout cap, environment allowlist, adapter identity | Server-controlled; not accepted as arbitrary remote JSON; not copied verbatim into logs |
| `cancellation_handle` | local abort signal/token or protocol-layer cancellation event | Never transmitted as ordinary JSON payload; injected by local executor/protocol adapter |

### 2.1 `cwd` and `temp_dir` trust boundary

- Remote protocols (REST/MCP/WebSocket) MUST NOT let clients choose arbitrary `cwd` or `temp_dir`; server derives them from configured workspace/tenant policy.
- CLI local execution may inherit caller cwd, but temp outputs still belong to a managed workspace and must not silently escape it.
- If a future API accepts path-like parameters, they must be resolved inside an allowed root and validated against traversal/symlink escape. The request contract records only logical/relative references where possible.
- Request metadata may carry a logical workspace/tenant ID, not a trusted absolute path.

### 2.2 `timeout_ms`

- `timeout_ms` is an execution-context limit enforced by the server/executor, not a command-domain option.
- Each command class may have a server-policy maximum and default; a client request may request a lower limit within the cap, never exceed the cap. Exact numeric defaults/caps are an open policy question, not set in A1-C.
- Timeout expiry maps to `E_TIMEOUT`; an adapter must not treat timeout as successful completion.
- Browser/network/ffmpeg commands may have distinct dependency timeout policies; per-command parity is pending approval.

### 2.3 Cancellation (`abort`)

`abort` is not ordinary JSON request data. Cancellation mapping:

| Transport | Cancellation mechanism | Result/termination direction |
|---|---|---|
| CLI | SIGINT/SIGTERM/local signal handling | eventual process termination; legacy exit code/stderr preserved; whether structured `E_CANCELLED` is emitted is pending |
| REST | client disconnect/aborted HTTP request; optional future cancellation token endpoint | no guaranteed JSON response after disconnect; if a response is still possible, `E_CANCELLED`; current behavior must be source-verified before mapping |
| MCP | protocol cancellation notification (if supported by negotiated version) or client disconnect | JSON-RPC/tool result cancellation mapping is pending; do not send a serialized `abort` field as business input |
| WebSocket | socket close frame / connection drop | server marks session aborted; no terminal `done` frame; future error/cancel event mapping pending |
| Internal | AbortSignal/cancellation token injected by executor | local service observes handle; transport-agnostic cancellation layer |

## 3. Normalization invariants

- Request normalization is deterministic and adapter-independent after mapping: same command/inputs/options semantics produce the same canonical request.
- Protocol differences (REST JSON body, MCP tool args, WS first frame, CLI argv) are adapter concerns; `inputs`/`options` values must be normalized before validation/execution.
- Missing required inputs, unknown options, wrong types, invalid paths, and adapter-unsupported commands/options fail closed; no silent coercion beyond per-command schema rules.

## 4. Non-goals

- No schema change, no code change, no directory creation, no trust-policy implementation.
- No change to CLI flag names, existing REST body, MCP tool schemas, or WS first-frame fields.
