# State and Error Review

**Review status:** PASS_WITH_CONDITIONS (candidate semantics, not current protocol behavior).

## 1. Matrix coverage verification

- A1-E matrix has 63/63 combinations: {"INVALID":20,"VALID":8,"CONDITIONAL":28,"NOT_APPLICABLE":7}.
- All rows are classified among VALID/INVALID/CONDITIONAL/NOT_APPLICABLE and carry rationale.
- The matrix is explicitly internal candidate semantics; it does not assert current CLI/REST/MCP/WS wire behavior.

## 2. Sample combinations reviewed

| transport | execution | operation | classification | rationale |
|---|---|---|---|---|
| ok | completed | ok | VALID | Execution completed; business outcome may be ok, partial, or failed independently of transport success. |
| ok | completed | failed | VALID | Execution completed; business outcome may be ok, partial, or failed independently of transport success. |
| ok | completed | partial | VALID | Execution completed; business outcome may be ok, partial, or failed independently of transport success. |
| ok | timed_out | failed | VALID | Transport succeeded; execution failed due to timeout/cancel/crash; operation failed. |
| ok | cancelled | failed | VALID | Transport succeeded; execution failed due to timeout/cancel/crash; operation failed. |
| ok | crashed | failed | VALID | Transport succeeded; execution failed due to timeout/cancel/crash; operation failed. |
| ok | not_started | failed | VALID | Transport succeeded but execution never started; business operation failed/validation rejected. |
| ok | not_started | ok | INVALID | Execution not started cannot produce ok/partial business outcome. |
| ok | timed_out | ok | INVALID | Timeout/cancel/crash cannot yield operation ok. |
| error | not_started | failed | VALID | Protocol exchange failed before execution; operation failed/not started. |
| error | completed | ok | CONDITIONAL | Internal execution may have completed, but transport failed; cannot be presented as a successful client-visible response. |
| error | completed | failed | CONDITIONAL | Internal execution may have completed, but transport failed; cannot be presented as a successful client-visible response. |
| unknown | completed | ok | INVALID | Cannot claim business ok when transport status is unknown; success must not be fabricated. |
| unknown | completed | failed | CONDITIONAL | Transport status unknown; internal diagnostic/reconciliation only until adapter resolves transport state. |
| ok | running | ok | CONDITIONAL | Only a live/session snapshot or streaming progress state; not a terminal one-shot CommandResult. |
| ok | not_applicable | ok | CONDITIONAL | Only commands with no execution lifecycle (e.g. metadata/help-like) may have execution not_applicable; must be explicitly declared by command contract. |
| ok | not_applicable | partial | NOT_APPLICABLE | No execution lifecycle; operation outcome semantics do not apply unless command explicitly declares them. |

## 3. Required clarifications (conditions)

1. **transport_status boundary**: define whether it means protocol request/response exchange or adapter delivery capability; a result with `transport=error + execution=completed` must not be interpreted as delivered success. Clarify before implementation.
2. **execution_status=not_applicable**: only explicitly declared non-executing command classes (e.g. metadata/help-like) may use it; it must not become a generic bypass for missing execution state. Protocol rejection before task creation is `not_started`, not `not_applicable`.
3. **execution_status=running**: only allowed in an explicitly declared live/session/progress model; it must not be emitted as a terminal one-shot CommandResult.
4. **timeout/cancelled/crashed**: `operation=ok` invalid; `partial` conditional on per-command contract; `transport=error` combinations remain internal/reconciliation-only, not client-visible success.
5. **transport=unknown**: `operation=ok` invalid; must remain unresolved/reconciliation, not fabricated success.
6. **partial + error=null**: require at least one diagnostic with stable code that identifies specific unfinished requested work/step/missing artifact and is distinguishable from ordinary informational warning; a generic warning alone cannot justify `partial`. If primary overall operation failed, use `failed`, not partial.
7. **required/optional artifacts**: every command contract must declare required/optional, success criteria, allowed generation_status, effect on result, partial allowance, external-reference authorization/expiry; A1-E rule alone is not a per-command registry.

## 4. Error mapping consistency

- 9 error codes x 4 protocols mapping exists in A1-C: 9 error code entries.
- Unconfirmed mappings (timeout/cancelled/permission and several REST/WS/MCP paths) remain unconfirmed; no protocol behavior is changed.
- Error object/final ADR candidate aligns with A1-D error field delta, with the revised partial/error rule pending A1E-U02 approval.
- Legacy CLI/REST/MCP/WS error/success envelopes remain compatibility assets and cannot be collapsed into normalized `ok`.
