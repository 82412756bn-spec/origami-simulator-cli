# Cross-Stage Conflict Report

**Overall review:** PASS_WITH_CONDITIONS (candidate ADR review; not owner approval, not freeze, not implementation authorization).

## Confirmed cross-stage conflicts / supersessions

| ID | Conflict | Stages | Status | Required resolution |
|---|---|---|---|---|
| CF-01 | `error != null iff status != ok` (A1-C) vs `partial` may have null error with localized diagnostics (A1-E) | A1-C ↔ A1-E | CONFLICT_RESOLVED_PENDING_APPROVAL | Approve A1E-U02 revised rule; tighten partial diagnostics (specific unfinished work + stable code; generic warning insufficient) |
| CF-02 | Blanket `partial artifact -> result partial/failed` (A1-C) vs required/optional artifact rule (A1-E) | A1-C ↔ A1-E | CONFLICT_RESOLVED_PENDING_APPROVAL | Approve A1E-U03 per-command required/optional artifact contract; artifact status not one-to-one with result |
| CF-03 | Original `1.0-draft` schema has single `context`, `artifacts[].location`, no transport/execution fields vs A1-D/A1-E candidate deltas | A1 ↔ A1-D ↔ A1-E | DELTA_PENDING_NOT_APPLIED | Keep 1.0 untouched; approve A1D-U01 and explicit 1.1/2.0 schema decision before applying any delta |
| CF-04 | A1-D/A1-E candidate `transport_status` boundary is protocol exchange vs adapter delivery capability; `execution_status=not_applicable` eligibility not enumerated | A1-D ↔ A1-E | CONDITIONAL_GAP | Add review condition: define transport_status boundary; limit not_applicable to declared non-executing commands; running only session model |
| CF-05 | A1-C `partial` may rely on a severity warning diagnostic; generic warning could hide unfinished work | A1-C ↔ A1-E | CONDITIONAL_GAP | Require diagnostic stable code + explicit unfinished-work/partial-cause reference; primary overall failure must be `failed` |
| CF-06 | Protocol legacy behavior (REST 200+ok:true+nonzero, outputFile absolute path, dieline-* route gap) vs normalized operation/artifact semantics | A1 adapter map ↔ A1-D mapping ↔ A1-E ADR | COMPATIBILITY_DEBT_PENDING_APPROVAL | No silent wire change; keep gaps documented; separate versioned API approval before fixing |

## Cross-stage non-conflicts verified

- 49 CLI commands, REST 12 routes, MCP 10 tools, WS fold stream counts agree across A1/A1-D/A1-E.
- Request context split, inputs/options rules, timeout/cancellation direction agree across A1-C/A1-D/A1-E.
- Artifact internal/external location separation, identity/integrity/access distinction agree across A1-C/A1-D/A1-E.
- 21 remaining owner decisions = 14 A1-D preserved + 7 A1-E added; all OPEN; none closed.

## Interpretation

No fatal contradiction remains in the design candidate. The two supersessions (CF-01/CF-02) are transparent and pending owner approval; they must not be represented as applied schema behavior.
