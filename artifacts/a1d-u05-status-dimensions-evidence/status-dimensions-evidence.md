# A1D-U05 Status Dimensions Empirical Verification

**Decision ID:** A1D-U05  
**Current OPEN status:** `OPEN` (unchanged)  
**Evidence status:** read-only source/artifact verification; recommendation remains **DEFER** for final field placement/enum freeze.

## 1. Question

Approve top-level transport_status/execution_status/operation_status fields vs meta placement and exact enum values

Candidate options from freeze-readiness map:
- `TOP_LEVEL_TRANSPORT_EXECUTION_OPERATION_STATUS`
- `PLACE_STATUSES_UNDER_META`
- `HYBRID_REQUIRES_OWNER_DEFINITION`

## 2. Current adapter behavior (source-observed, VERIFIED)

### CLI
- Success/failure signals: exit code 0 vs non-zero; stdout/stderr text or command-specific --json print; process.exit(1) on many explicit errors; process.exitCode=1 on pipeline FAIL and deliver videoError
- Transport current: not represented as a status field; process launch/IO and shell exit behavior are external
- Execution current: not represented; process completion/crash only observable via OS exit/signal
- Operation current: not represented; inferred only from exit code/output text (non-lossless)
- Unified mapping: false
- Source: src/index.js:145-159,214-216,352-354,403-405,593-595,756-766,938-975 (explicit errors print message and process.exit(1)); src/commands/pipeline.js:199-221,284-286 (verdict PASS/FAIL; non-PASS sets process.exitCode=1); src/commands/deliver.js:695-703,766-767,918-928 (video failure records videoError while retaining SVG artifacts; CLI sets process.exitCode=1)
- Legacy gap: exit code conflates operation failure/partial and process failure; no structured transport/execution/operation statuses; deliver videoError with retained artifacts is a concrete exitCode=1 + artifacts case that normalized partial semantics cannot derive from exit code alone

### REST
- Success/failure signals: HTTP 400 invalid JSON; HTTP 404 unknown command; HTTP 500 thrown validation/dispatch error; HTTP 200 for completed CLI result with ok:true and exitCode (exitCode may be nonzero; spawn error can resolve exitCode -1); GET /health 200 with package version
- Transport current: HTTP response delivery is implicit; no transport_status field
- Execution current: CLI process exitCode only (including -1 on spawn error); no completed/timed_out/cancelled/crashed enum
- Operation current: not represented; legacy ok:true reflects handler completion, not business success; no partial status
- Unified mapping: false
- Source: src/api/server.js:271-305 (JSON parse 400, unknown command 404, runCommand throw 500 ok:false, completed result 200 ok:true + result spread); src/api/server.js:395-420 (spawn resolves exitCode on close or -1 on proc error; raw stdout/stderr); src/api/server.js:40-60,346-366 (FILE_OUTPUT_COMMANDS / temp output path; dieline-export/dieline-parse in FILE_OUTPUT_COMMANDS but not COMMAND_FLAGS)
- Legacy gap: HTTP 200 + ok:true + exitCode!=0 conflates transport success with operation failure; spawn exitCode -1 under HTTP 200 ok:true is non-lossless; outputFile absolute temp path exceeds target external_access_reference model; no transport/execution/operation three-way mapping

### MCP
- Success/failure signals: initialize returns protocolVersion 2024-11-05 + serverInfo.version; tools/call returns content text JSON of {stdout,stderr,exitCode,args,...} and isError=(exitCode!==0); unknown tool / missing required arg => JSON-RPC -32602; parse error => -32700; method not found => -32601; handler throw => content Error + isError:true
- Transport current: JSON-RPC response/error; no transport_status field
- Execution current: CLI subprocess exitCode inside text JSON; no execution enum
- Operation current: isError from exitCode heuristic; no partial status
- Unified mapping: false
- Source: src/mcp/server.js:315-320,331-370 (initialize protocolVersion fixed 2024-11-05; tools/call result text JSON + isError from exitCode); src/mcp/server.js:271-285 (runCli spawns CLI and returns {stdout,stderr,exitCode,args})
- Legacy gap: isError only captures nonzero exitCode, not operation partial/transport/execution; MCP protocolVersion is not Command Contract version; tool result is serialized CLI envelope, no normalized status mapping

### WebSocket
- Success/failure signals: first frame must contain fold; else error event + close; ack then frame* then done; invalid JSON / session exception => {type:error,message} + close; client close/error aborts loop; no terminal done
- Transport current: connection open/close/frame delivery; no transport_status field
- Execution current: session loop completion yields done; cancellation yields no done; no enum
- Operation current: no business operation status; done only means simulation frame loop finished
- Unified mapping: false
- Source: src/api/ws-fold.js:13-20,33-90,93-150 (path /api/v1/ws/fold; first frame fold/options; ack/frame/done/error; aborted flag on socket close; no status/code fields)
- Legacy gap: done does not mean business validation success; error event has no code/category; no contract_version or transport/execution/operation statuses; high-frequency frame protocol cannot directly host one-shot CommandResult

Cross-adapter findings:
- ASM-01 [VERIFIED]: None of the four adapters emits normalized transport_status / execution_status / operation_status fields.
- ASM-02 [VERIFIED]: REST legacy ok:true can coexist with CLI nonzero exitCode and even spawn exitCode -1; operation success cannot be derived from legacy ok.
- ASM-03 [VERIFIED]: MCP isError derives only from exitCode; no partial/transport/execution split.
- ASM-04 [VERIFIED]: CLI exitCode conflates failure and partial examples (deliver videoError retains SVG but exitCode=1); no structured status.
- ASM-05 [VERIFIED]: WS done means frame loop completion, not business operation success; error has no code or status enum.
- ASM-06 [DESIGN_ONLY]: A1-C/D/E candidate status model is not mapped to current adapters; no current code implements unified state mapping.

## 3. Design evidence (DESIGN_ONLY)

- A1-D result delta proposes transport/execution/operation fields and status alias; original schema remains 1.0-draft and delta not applied.
- A1-E state matrix covers 63 combinations: {"INVALID":20,"VALID":8,"CONDITIONAL":28,"NOT_APPLICABLE":7}.
- A1-F review conditions require transport boundary, not_applicable restriction, running session-only, partial/error tightening.
- A1-G keeps A1D-U05 OPEN and FB-02 schema freeze BLOCKED.

## 4. Field placement comparison

| Option | Evidence-supported strengths | Risks / open questions | Status |
|---|---|---|---|
| TOP_LEVEL_TRANSPORT_EXECUTION_OPERATION_STATUS | Clearest normalized semantics; matrix maps directly; adapters can map protocol envelopes separately; A1-E matrix uses these dimensions | Schema delta not applied; field placement needs approval; legacy protocol fields must stay separate | DESIGN_ONLY, preliminary tendency only; not adopted |
| PLACE_STATUSES_UNDER_META | Less top-level shape change | Treats core operation/execution semantics as auxiliary metadata; risks hiding core semantics; matrix placement needs nesting | DESIGN_ONLY, not preferred |
| HYBRID_REQUIRES_OWNER_DEFINITION | Could fit adapter-specific needs | Without strict precedence can create multiple truths; not defined | DESIGN_ONLY, not supported without evidence |

**Important:** field placement (top-level vs meta vs hybrid) and exact enum values remain OPEN; no adoption or schema freeze.

## 5. Conclusion

- Three-dimension separation principle is supported by design evidence and adapter observations: current four adapters have no unified status mapping and legacy signals conflate transport/execution/operation.
- Top-level placement has the clearest semantic alignment and is an internal preliminary tendency, but is NOT adopted; exact enum/placement remains OPEN pending A1D-U05 decision and A1D-U01 version dependency.
- Current source evidence proves no adapter emits normalized statuses; this is not a production test and does not approve implementation.
- Recommendation: keep A1D-U05 OPEN; **DEFER** final field/enum freeze; preserve three-dimension principle only.
