# A1-E Result / Artifact Invariants

**Status:** CANDIDATE INVARIANTS — NOT APPROVED / NOT IMPLEMENTED.

## 1. Required vs optional artifacts (per-command contract)

Artifact requirement is **command-specific**, not universal:

| Artifact class | Contract meaning | Effect on operation_status |
|---|---|---|
| `required` | Must exist and be complete for operation success; declared by per-command schema | Missing/partial/failed required artifact prevents `operation_status=ok`; typically `partial` if core output usable, otherwise `failed` |
| `optional` | Requested or auxiliary output declared non-blocking by command contract | Failure may remain `ok` with warning diagnostic, or produce `partial`, depending on per-command business contract; never silently success without diagnostic |
| `diagnostic` | Non-deliverable output/evidence attached to result | Does not determine operation success; must not be advertised as primary usable artifact |

## 2. Generation status vs operation status

| `artifact.generation_status` | Meaning | Constraints |
|---|---|---|
| `complete` | Artifact exists, readable, bytes/sha256 match at result creation | May coexist with other failed/partial artifacts; per-artifact status does not itself determine result status |
| `partial` | Artifact exists/partially usable but incomplete per command contract | Never published as complete; if it is a required artifact, result cannot be `ok`; result may be `partial`/`failed` per business contract |
| `failed` | Artifact not usable/not externally accessible | Must not advertise usable external reference; may coexist with complete artifacts from same command |

**Revised invariant (supersedes blanket wording):** There is no universal rule "partial artifact => result partial/failed". Instead:

1. If a **required** artifact is missing/partial/failed, `operation_status` cannot be `ok`.
2. If an **optional** artifact fails while core business result is complete, `operation_status` is determined by the per-command business contract (may be `ok` with warning diagnostics or `partial` where contract declares optional output part of deliverable).
3. `generation_status=partial` must never be represented as `complete`, regardless of result status.
4. Artifact status and result status are related by constraints, not a simple one-to-one mapping.

## 3. Examples (candidate, not command policy approval)

- SVG complete + MP4 requested/failed: if MP4 is declared required by command contract, result=`partial` (or failed if no primary result); if MP4 is optional and SVG is primary complete output, result may remain `ok` with warning diagnostics. A1-E does not choose deliver's business rule; that must be declared per-command.
- Required primary file failed: result=`failed` even if an optional auxiliary artifact exists.
- Timeout with no usable artifact: result=`failed`; partial artifact only if command contract explicitly defines retained partial output.

## 4. Identity / integrity / access separation

- `artifact_id` is product identity, not a path. It remains stable within a result/session and does not change when external access reference rotates/expires.
- `internal_location` is trusted internal storage reference; never a remote protocol field by default.
- `external_access_reference` is an access capability (opaque token/handle/URL), not artifact identity; it must be revocable, expirable, and authorization-checked in a future approved implementation.
- `sha256`/`bytes` are content integrity facts, not authorization or identity tokens.
- `cleanup_retention` is a policy reference/policy descriptor owned by a unified policy owner; commands must not independently choose arbitrary retention/deletion periods. No cleanup implementation in A1-E.

## 5. Invariants summary

- `operation_status=ok` ⇒ no required artifact is missing/partial/failed.
- `generation_status=complete` ⇒ existence/readability/size/hash verified by producer; cannot be silently downgraded or upgraded by adapter.
- `generation_status=partial/failed` ⇒ must not be advertised as complete or externally usable.
- remote adapters expose only `external_access_reference` (or null), never `internal_location`.
- artifact `generation_status` and command `operation_status` are separate layers; do not derive one mechanically from the other.
