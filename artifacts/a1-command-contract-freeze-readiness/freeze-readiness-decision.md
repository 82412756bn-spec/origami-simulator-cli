# A1-G Freeze Readiness Decision

**Decision:** `PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN`

**Scope:** Freeze-readiness & owner-decision gate only; not owner approval, not schema freeze, not implementation authorization.

## Freezable now (as design-principle candidates only)

- FS-01: Normalized internal command semantics shared by CLI/REST/MCP/WS; protocol wire bytes remain protocol-specific
- FS-02: CLI 49 commands, REST 12 routes, MCP 10 tools, WS ack/frame/done/error are compatibility assets; no silent wire behavior change
- FS-03: Inputs carry positional resources/inline data; options carry named behavior modifiers; generic rules insufficient without per-command schemas
- FS-04: Request metadata, server-controlled execution context, and out-of-band cancellation handle are semantically separate; remote clients do not choose arbitrary local paths
- FS-05: Transport, execution, and operation status are distinct dimensions; transport success never implies business success
- FS-06: Artifact identity, internal storage location, external access capability, and content integrity (bytes/sha256) are distinct; remote adapters must not expose internal_location by default
- FS-07: WebSocket streaming session (`ack/frame/done/error`) is separate from one-shot CommandResult; running is not a terminal one-shot result

These are eligible for design-principle freeze approval; freezing them does NOT freeze schema version, protocol behavior, per-command artifact contracts, or implementation.

## Conditional freeze candidates (not freezable as normative until conditions close)

- FS-08: 63-combination transport x execution x operation status matrix with VALID/CONDITIONAL/INVALID/NOT_APPLICABLE — Conditions: define transport boundary; restrict not_applicable to declared non-executing commands; running only session.
- FS-09: Required/optional artifact semantics and result-artifact relation (per-command contract) — Each command contract must declare artifact requirements; generic rule not enough.
- FS-10: Error taxonomy (9 codes) and legacy-to-normalized protocol mapping — Unconfirmed mappings (timeout/cancelled/permission etc) remain unconfirmed.
- FS-11: Partial business semantics (command-level partial, not exitCode-derived) and revised error/diagnostics split — Requires approval of A1E-U02 and tightening of partial + null-error diagnostics.
- FS-12: Context/cwd/temp_dir/timeout/cancellation wire mapping and schema delta 1.1 candidate — Original 1.0-draft remains; exact candidate wire representation unresolved.

## Blocked / owner-decision-required (cannot freeze normatively or implement)

- FS-13 [OWNER_DECISION_REQUIRED]: Schema 1.1-draft-candidate version/negotiation and applied schema deltas — All deltas remain unapplied; original 1.0-draft untouched.
- FS-14 [OWNER_DECISION_REQUIRED]: Revised partial/error invariant (partial may have null error with localized diagnostics) — Supersedes A1-C blanket rule only pending owner approval; generic warnings insufficient.
- FS-15 [OWNER_DECISION_REQUIRED]: Per-command artifact required/optional contract registry and artifact failure effect on operation status — No command owner-approved registry exists.
- FS-16 [OWNER_DECISION_REQUIRED]: External access reference authorization/revocation/expiry and artifact retention/cleanup policy ownership — No storage/upload/cleanup implementation.
- FS-17 [OWNER_DECISION_REQUIRED]: Per-command schema registry ownership/validation aliases and timeout/cancel policy details — Owner roles identified by category; no named approval or evidence yet.
- FS-18 [IMPLEMENTATION_NOT_AUTHORIZED]: Any schema change, 1.1 serialization, adapter/shared execution service, directory creation, storage/external-reference implementation — Separate implementation authorization required; not derivable from design freeze.

## Explicit freeze boundaries (no implicit derivation)

1. ADR design-principle freeze: **PARTIALLY_READY / candidate principles only**.
2. Schema version/delta freeze: **BLOCKED** (A1D-U01..U14 + A1E-U01/U02/U03/U05/U06 OPEN; 1.1 candidate unapplied).
3. CLI/REST/MCP/WS compatibility approval: **BLOCKED** for any behavior change; legacy no-silent-change principle only.
4. Per-command Artifact contract approval: **BLOCKED** (no command-owner-approved registry).
5. Implementation authorization: **NOT_AUTHORIZED** (separate approval required; cannot be inferred).

## Blocking reasons

- 21 owner decisions remain OPEN with no named owner identity/approval evidence.
- CF-01 (partial/error) and CF-02 (required/optional artifact) supersessions pending owner approval.
- Schema deltas are not applied; 1.0-draft remains original.
- Transport boundary/not_applicable/running conditions and partial diagnostic tightening remain review conditions.
- Per-command schema ownership/artifact registry not approved.
- Multiple legacy protocol debts intentionally preserved; any change requires separate approval.

## Final state

`A1_FREEZE_PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN`

Next step: owner decision gate only; no A2/A3/A4/B-line or implementation start.
