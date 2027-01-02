# A1D-U01 Version Negotiation Empirical Verification

**Decision ID:** A1D-U01  
**Current OPEN status:** `OPEN` (unchanged)  
**Evidence status:** read-only verification; recommendation: **DEFER**, not approve/reject. This is not formal approval or implementation authorization.

## 1. Question

Approve proposed contract version 1.1-draft-candidate and version negotiation mechanism

Candidate options from `owner-decision-dependency-map.json`:
- `APPROVE_1.1_CANDIDATE_WITH_EXPLICIT_VERSION_NEGOTIATION`
- `KEEP_1.0_DRAFT_ONLY`
- `RETURN_FOR_REWORK`

## 2. Existing design/schema evidence (DESIGN_ONLY)

- A1 original request/result schemas: `contract_version.const = "1.0-draft"`; A1-D candidate is `1.1-draft-candidate`. Deltas are NOT applied: A1-D status `PROPOSED_DELTA_NOT_APPLIED_NOT_APPROVED`.
- A1-D delta field counts: request 12, result 13, artifact 12.
- A1-D schema-versioning policy states no silent wire change and version negotiation required, but does not define a complete negotiation protocol.
- A1-E keeps 21 owner decisions OPEN; A1-F review = PASS_WITH_CONDITIONS; A1-G schema-freeze boundary FB-02 = BLOCKED_PENDING_OWNER_DECISION.
- A1-C error taxonomy has candidate E_VALIDATION/E_UNSUPPORTED, but mapping is proposal-only and unconfirmed for version negotiation.

## 3. Current adapter surface evidence (VERIFIED source-observed)

| Adapter | Current version surface | Contract version negotiation |
|---|---|---|
| CLI | package version via `--version` (2.181.0); commands=49 | NOT_PRESENT_OBSERVED |
| REST | URL path /api/v1/:command; GET /health version field | NOT_PRESENT_OBSERVED |
| MCP | initialize.protocolVersion = 2024-11-05; serverInfo.version = package version; tools/call has no contract_version | NOT_PRESENT_OBSERVED |
| WebSocket | path /api/v1/ws/fold; first frame {fold, options}; ack/frame/done/error | NOT_PRESENT_OBSERVED |

Important distinctions: CLI `--version` and serverInfo/health version are package version; REST `/api/v1` is route namespace; MCP `protocolVersion` is MCP protocol handshake; WS path `/api/v1/ws/fold` is route path. **None is a Command Contract version negotiation field.**

Source checks:
- `src/api/server.js` (148-150): pathname.startsWith('/api/v1/') -> command substring; no contract_version negotiation field [VERIFIED]
- `src/api/server.js` (231-235): /health returns version: VERSION (package version), not contract_version [VERIFIED]
- `src/api/ws-fold.js` (13-20, 53-100): WS path /api/v1/ws/fold; first frame {fold, options}; messages ack/frame/done/error; no contract_version [VERIFIED]
- `src/mcp/server.js` (315-320): initialize returns protocolVersion 2024-11-05 and serverInfo.version; no contract_version in tools/call [VERIFIED]
- `src/index.js` (--version): CLI package version 2.181.0; 49 commands; no contract_version negotiation option observed [VERIFIED]

## 4. Negotiation scenario matrix summary

| ID | Scenario | Status | Current evidence / gap |
|---|---|---|---|
| VN-01 | Caller does not specify version | UNVERIFIED | Current CLI/REST/MCP/WS surfaces have no Command Contract version field; no default-version behavior exists to observe. A1 schemas define contract_version const 1.0-draft only; A1-D leaves 1.1 candidate unapplied. |
| VN-02 | Caller explicitly specifies 1.0 | DESIGN_ONLY | A1 request/result schemas have contract_version const 1.0-draft; no current adapter parses or validates contract_version. |
| VN-03 | Caller explicitly specifies 1.1 | DESIGN_ONLY | A1-D proposes 1.1-draft-candidate and 12+13+12 field deltas, explicitly not applied; A1-G FB-02 schema freeze is BLOCKED; A1D-U01 OPEN. |
| VN-04 | Caller specifies unknown version | UNVERIFIED | No contract_version parser exists in current adapters; therefore no observed rejection behavior or error mapping. A1-C error taxonomy includes E_VALIDATION/E_UNSUPPORTED but mapping is proposal-only. |
| VN-05 | Server does not support requested version | UNVERIFIED | No multi-version support or negotiation state exists; current adapters expose only legacy surfaces and package/MCP protocol versions. No compatibility matrix tests exist. |
| VN-06 | Server supports multiple versions | UNVERIFIED | No adapter implements dual contract versions. REST `/api/v1` path is static; MCP reports one fixed protocolVersion; WS path is fixed; CLI has no contract version option. |
| VN-07 | Different protocol adapters express external versions differently | CONFLICT | CONFLICT/AMBIGUITY: current source exposes different version concepts—package version in CLI/REST health/serverInfo, `/api/v1` route namespace, MCP protocolVersion 2024-11-05, WS path `/api/v1/ws/fold`. None is a Command Contract version mapping. A1-D/E/F state adapter mapping is directional and non-lossless. |
| VN-08 | Old-version request maps to new internal semantics | UNVERIFIED | A1-D legacy-to-normalized mapping has 11 request + 11 result + 4 protocol rows; it explicitly says directional design, not lossless protocol expressibility. Known REST `200+ok:true+nonzero`, `outputFile` absolute path, `dieline-*` route gap remain compatibility debt. No dual-version adapter tests exist. |
| VN-09 | Current adapters actual version surfaces (control evidence) | VERIFIED | CLI --version=2.181.0; commands=49; REST /api/v1 path + /health version; MCP initialize protocolVersion=2024-11-05 + serverInfo.version; WS path /api/v1/ws/fold. No `contract_version` string observed in adapter source paths. |

Status counts: {"UNVERIFIED":5,"DESIGN_ONLY":2,"CONFLICT":1,"VERIFIED":1}.

## 5. Conclusion

- Evidence is sufficient to establish **what is currently absent/ambiguous**: no adapter has Command Contract version negotiation; existing version-like surfaces mean different things.
- Evidence is **not sufficient** to approve `APPROVE_1.1_CANDIDATE_WITH_EXPLICIT_VERSION_NEGOTIATION`: negotiation request/response rules, default/unknown/unsupported behavior, multi-version lifecycle, adapter mappings and dual-version compatibility tests are missing.
- Evidence does **not** justify `RETURN_FOR_REWORK`: no fundamental design contradiction is found; direction remains compatible with design principles.
- Therefore current internal engineering decision remains **DEFER**; A1D-U01 stays OPEN; FB-02 remains blocked.
