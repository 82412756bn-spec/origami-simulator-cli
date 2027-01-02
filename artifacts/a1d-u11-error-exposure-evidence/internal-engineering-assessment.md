# A1D-U11 Internal Engineering Assessment

**Decision:** `DEFER`  
**Decision status:** `A1D-U11 OPEN` (unchanged)  
**Scope:** internal evidence/judgment only; not SECURITY_OWNER approval, schema freeze, or implementation authorization.

## Summary answers

- **What is exposed today?** CLI stderr prints error.message and (with --debug) stack; CLI missing-file messages print absolute paths; layer-order --json can expose DEFOX stack; REST 400/404/500 expose error.message/user path/command and HTTP200 completed CLI includes raw stderr; MCP JSON-RPC/content text includes raw stderr/error.message; WS fixed validation messages safe, session exceptions pass err.message. Internal signals logs store metadata only, not error details/args values.
- **Verified sensitive exposure:** stack in CLI debug and layer-order --json DEFOX path; absolute/relative paths in CLI; user input echo in REST/MCP; internal peer_ip in local signals log. Potential exposure: JSON parse error.message snippets, third-party error.message context. No evidence found for env var values, credentials, tokens/cookies, or cause/details fields in current source; absence is not proof.
- **Field-flow/compatibility:** CLI stderr can flow into REST/MCP responses (raw capture); tests explicitly depend on error text/stderr/isError and REST outputFile absolute path; no tests found asserting stack format; legacy protocols must keep existing messages/fields unless separately approved.
- **Candidate comparison:** Option A has partial source support but no allowlist/cause schema and raw stderr bypass; Option B has no current normalized cause consumer and does not address legacy exposures; Option C has no existing reference infrastructure/access control. All remain UNVERIFIED/DESIGN_ONLY; no option selected.
- **Non-authorization:** no security policy, field allowlist, redaction, Adapter change, schema delta, or production implementation is approved.

## Internal conclusion

**DEFER** — evidence establishes real exposure surfaces and compatibility constraints, but policy choice needs SECURITY_OWNER decision, redaction/allowlist design, internal reference decision, runtime parse-check evidence, and explicit legacy compatibility approval. Keep A1D-U11 OPEN; FB-02 BLOCKED; M6-59 unchanged.
