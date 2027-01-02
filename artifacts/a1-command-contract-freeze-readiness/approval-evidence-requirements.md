# A1-G Approval Evidence Requirements

**Status:** REQUIREMENTS ONLY — no approval evidence exists yet; all 21 decisions remain OPEN.

## 1. Per-decision approval record (required for each OPEN decision)

Every decision must carry real, attributable approval evidence before it can close:

- authenticated owner/role identity (actual principal or approval system reference; no fixture/mock identity)
- decision ID and selected option(s) from candidate options or owner-defined new option
- rationale and scope (which contract/schema/protocol/command classes)
- effective contract version (1.0/1.1 candidate/other) and exceptions if any
- approval reference / audit record / timestamp (trusted source)
- dependency signoff: affected downstream decisions/requirements acknowledged
- explicit statement whether the approval includes schema freeze, protocol/compatibility approval, per-command artifact approval, or implementation authorization (each separate; default NO)

Missing owner identity or approval evidence ⇒ decision stays `OPEN`. No engineering inference, mock approval, or fixture record may substitute.

## 2. Freeze-boundary-specific requirements

| Boundary | Required evidence | Cannot be inferred from |
|---|---|---|
| ADR design principle freeze | review decision + owner approval of scope and included principle candidates | passing validation/self-review |
| Schema version freeze | approved version/negotiation decision + approved delta per contract + validator plan/owner | design-principle freeze |
| CLI/REST/MCP/WS compatibility approval | protocol owner approval per affected adapter, compatibility window, deprecation/migration plan, explicit acceptance of legacy debt | no-silent-change principle |
| Per-command Artifact contract approval | per-command owner-approved artifact registry: required/optional, success criteria, allowed generation_status, result impact, partial allowance, external reference auth/expiry | generic A1-E rule |
| Implementation authorization | separate implementation approval with scope, branch/rollback, tests/performance, review/rollback plan; no implicit grant | any design/schema/protocol approval |

## 3. Evidence storage / provenance

- Raw approval evidence should be retained immutably with hash and source reference.
- Approval evidence must identify which contract version/scope it approves.
- No mock/fixture approval; no engineering inference; no blanket approval of future schema or implementation.
