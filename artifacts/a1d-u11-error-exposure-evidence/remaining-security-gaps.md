# A1D-U11 Remaining Security Evidence Gaps

**Status:** read-only audit; A1D-U11 remains OPEN; internal conclusion DEFER; no SECURITY_OWNER approval.

## Verified exposure findings

- CLI `--debug` prints `error.stack` in multiple command catches (render, bind, dieline, template, fold-helpers, fold-diff, fold-obj, fold-merge, deliver, analyze).
- CLI `layer-order --json` spreads DEFOX error object including `stack` (first 6 lines) when constraints exception occurs (`src/solver/defox/index.js:143-150`, `src/commands/layer-order.js:133-136`); normal text output omits stack.
- CLI missing-file messages use `path.resolve` and print absolute paths (`src/index.js:934-940`).
- REST 404/unknown-command error echoes pathname/command + available commands; REST 500 returns `error.message`; completed CLI raw `stderr` is returned in HTTP 200 JSON (`src/api/server.js:153-155,285-290,294-300,402-410`).
- MCP tool result text JSON includes raw CLI `stdout/stderr/args` (`src/mcp/server.js:271-285,360-368`); JSON-RPC parse error passes `e.message`.
- WS fixed parse/missing-fold messages do not include input/error message; session exception sends `err.message` only.
- Internal signals logs store metadata only (REST route/method/status/peer_ip; MCP tool/args_len/ok/ms/peer); argument values never written; log failure warning includes fs `err.message` on stderr.

## Gaps to close before candidate/policy selection

- No structured `error.details`/`cause` contract or allowlist schema in current source; `cause` not present in legacy errors.
- No centralized redaction policy/implementation for stack, absolute paths, user input, JSON parse snippets, third-party messages.
- No stable internal error reference/correlation id across CLI/REST/MCP/WS; logs lack error detail linkage.
- Runtime behavior of Node `JSON.parse(e.message)` (whether input snippet included) not verified; mark POTENTIAL_EXPOSURE.
- Exact legacy client dependencies beyond inspected tests (tests assert error messages/stderr/outputFile paths; no test asserts stack format; external scripts unknown).
- No policy decision on how to preserve legacy stderr/outputFile compatibility while sanitizing normalized results.
- No SECURITY_OWNER approval evidence; formal field allowlist/redaction policy and retention/access control not approved.
