# Unresolved Status Semantics (A1D-U05)

**Decision status:** OPEN  
**Verification recommendation:** DEFER final field placement/enum values.

## Unresolved items

1. **transport_status boundary** — protocol exchange vs adapter delivery capability not fixed (A1-F CF-04). Required: exact definition + examples + rejection/unknown semantics.
2. **exact transport enum** — candidate `ok/error/unknown`; mapping from reviewer success/failure terms and adapter behavior needs approval.
3. **execution_status running** — only live/session/progress model; must not be terminal one-shot CommandResult. Required: session model contract.
4. **execution_status not_applicable** — restricted to explicitly declared non-executing commands; protocol rejection before task creation is not_started. Required: command-class declaration.
5. **timeout/cancelled/crashed semantics** — operation failed valid; partial conditional on command contract; exact adapter mapping needed.
6. **operation_status partial** — per-command business rule; no exitCode inference; A1E-U02 partial/error revision pending and generic warning insufficient.
7. **status vs operation_status alias** — A1D-U06 OPEN; alias/rename/deprecation policy unresolved.
8. **field placement** — top-level vs meta vs hybrid; preliminary tendency top-level only, not adopted; A1-D delta not applied.
9. **required/optional artifact relation** — A1E-U03 OPEN; operation ok condition requires per-command required artifact registry.
10. **legacy protocol mapping** — CLI exitCode / REST 200+ok:true+nonzero / MCP isError / WS done/error lack three-layer statuses; non-lossless fields require adapter mapping and compatibility tests.
11. **version dependency** — A1D-U05 depends on A1D-U01 (OPEN/DEFER); version negotiation not resolved.

## Adapter observations (VERIFIED, not design approval)

- CLI: exitCode 0/nonzero and text/--json; deliver videoError retains artifacts but sets exitCode=1 (partial example not inferable from exitCode alone).
- REST: HTTP 200 + ok:true can coexist with CLI exitCode!=0; spawn error can resolve exitCode -1 under ok:true; no transport/execution/operation fields.
- MCP: tools/call returns text JSON with exitCode and isError=(exitCode!==0); JSON-RPC -32602/-32700/-32601 errors; no partial/three-way status.
- WS: ack/frame/done/error; done means frame loop completion, not business success; client close aborts without terminal done message.

## Conclusion

Three-dimension separation principle is supported. Top-level placement has the clearest evidence alignment but is not adopted. Exact field placement and enums remain OPEN; no implementation or freeze authorization.
