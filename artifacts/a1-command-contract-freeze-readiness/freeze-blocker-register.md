# A1-G Freeze Blocker Register

**Status:** PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN; all 21 owner decisions remain OPEN and no implementation authorization exists.

## Freeze boundary blockers

| Boundary | Status | Blocking decisions / reasons |
|---|---|---|
| ADR design principle freeze | PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN | ; FS-08..FS-17 candidate/blocked items as normative rules |
| Schema version / delta freeze | BLOCKED_PENDING_OWNER_DECISION | A1D-U01, A1D-U02, A1D-U03, A1D-U04, A1D-U05, A1D-U06, A1D-U08, A1D-U09, A1D-U11, A1D-U14, A1E-U01, A1E-U02, A1E-U03, A1E-U05, A1E-U06; all 1.1-draft-candidate deltas; field enums/aliases; artifact item schema; context split |
| CLI/REST/MCP/WS compatibility approval | BLOCKED_PENDING_OWNER_DECISION | A1D-U04, A1D-U13, A1D-U09; REST status/body changes; MCP structuredContent/tools expansion; WS event schema changes; CLI output/exit changes |
| Per-command Artifact contract approval | BLOCKED_PENDING_OWNER_DECISION | A1D-U07, A1D-U10, A1D-U12, A1E-U03, A1E-U05, A1E-U06; per-command required/optional registry; artifact success criteria/partial policy; external reference/retention rules |
| Implementation authorization | NOT_AUTHORIZED | A1E-U07; schema edits; src/input/src/output/src/adapters; shared execution service; protocol behavior change; storage/upload/cleanup implementation; A2/A3/A4/B1/B2/B4/B5 |

## Decision-level blockers (21 OPEN)

| Decision | Owner role | Affected scopes | Depends on | Forbidden while open |
|---|---|---|---|---|
| A1D-U01 | ARCHITECTURE_OWNER + API OWNER | Request, Result, Artifact, Error, Adapter |  | 1.1 schema freeze/serialization; schema delta application |
| A1D-U02 | ARCHITECTURE_OWNER | Request, Adapter | A1D-U01 | context wire schema freeze |
| A1D-U03 | PLATFORM_OWNER + API OWNER | Request, Adapter | A1D-U01, A1D-U02 | timeout field/caps freeze |
| A1D-U04 | API/MCP/WS OWNER | Request, Error, Adapter | A1D-U01, A1D-U02 | abort field removal/JSON schema implementation |
| A1D-U05 | ARCHITECTURE_OWNER | Result, Adapter | A1D-U01 | transport/execution/operation field freeze |
| A1D-U06 | ARCHITECTURE_OWNER | Result, Adapter | A1D-U05 | status/operation_status rename or alias schema freeze |
| A1D-U07 | PRODUCT + ENGINEERING | Result, Artifact | A1D-U05, A1D-U06 | per-command partial policy freeze |
| A1D-U08 | SECURITY/API OWNER | Artifact, Adapter | A1D-U01 | artifact location schema freeze |
| A1D-U09 | SECURITY/API OWNER | Artifact, Adapter | A1D-U08 | external reference implementation/format freeze |
| A1D-U10 | PLATFORM_OWNER + AUDIT | Artifact | A1D-U08, A1D-U09 | cleanup/retention implementation freeze |
| A1D-U11 | SECURITY_OWNER | Error, Result | A1D-U05 | error sanitization field policy freeze |
| A1D-U12 | ENGINEERING_OWNER | Request, Result, Adapter | A1D-U01, A1D-U02, A1D-U03 | per-command schema declarations/validation aliases |
| A1D-U13 | API OWNER + ENGINEERING | Result, Adapter | A1D-U05, A1D-U06 | REST response/status change |
| A1D-U14 | ENGINEERING_OWNER | Result, Artifact | A1D-U01, A1D-U05 | conditional schema validators implementation |
| A1E-U01 | ARCHITECTURE_OWNER | Result | A1D-U05 | status enum/placement normative table |
| A1E-U02 | ARCHITECTURE_OWNER + PRODUCT | Result, Error | A1D-U07, A1E-U01 | normative partial/error rule |
| A1E-U03 | PRODUCT + COMMAND OWNERS | Result, Artifact | A1D-U07, A1D-U12 | per-command artifact required/optional registry |
| A1E-U04 | ARCHITECTURE_OWNER + WS OWNER | Result, Adapter | A1E-U01 | not_applicable/running policy freeze |
| A1E-U05 | SECURITY/API OWNER | Artifact | A1D-U08, A1D-U09 | external reference auth/revocation/expiry implementation |
| A1E-U06 | PLATFORM_OWNER + AUDIT | Artifact | A1D-U10 | cleanup_retention schema/implementation |
| A1E-U07 | OVERALL A1 REVIEW | Request, Result, Artifact, Error, Adapter | ALL_REMAINING_DECISIONS | final ADR freeze or implementation authorization |

## Non-blocking approved principle candidates

- FS-01..FS-07 are accepted design-principle candidates and may be presented for design-principle freeze approval.
- They do NOT authorize schema freeze, protocol behavior change, per-command artifact approval, or implementation.

## Freeze blocker summary

- Owner decisions OPEN: 21 (missing owner identity: 21, missing approval evidence: 21).
- Candidate conflicts CF-01 (partial/error) and CF-02 (required/optional artifacts) remain pending owner approval.
- Per-command artifact contract registry does not exist.
- Schema 1.1 deltas are unapplied; original 1.0-draft remains.
- Legacy REST/protocol compatibility debts remain documented; no silent change allowed.
- Implementation authorization: NONE.
