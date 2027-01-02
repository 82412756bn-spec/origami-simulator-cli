# A1-E Partial and Error Semantics

**Status:** CANDIDATE SEMANTICS — NOT APPROVED / NOT IMPLEMENTED.

## 1. Command-level partial conditions

`operation_status=partial` requires all of:

1. The command contract (per-command schema/business rule) explicitly allows a partial outcome.
2. At least one usable core/primary result or artifact exists (or a completed business sub-result remains usable).
3. At least one requested/required sub-operation or deliverable is incomplete/failed, identified by diagnostics/error.
4. It is not inferred from `exitCode != 0` alone; legacy exit codes are adapter compatibility data.

If no usable result remains, status is `failed`. If all required results/artifacts satisfy the contract, status is `ok` (optional non-blocking failure may remain ok only if the command contract says so and emits diagnostics).

## 2. Error vs diagnostics (revised candidate)

A1-C proposed `error != null iff status != ok`; A1-D review identified ambiguity for partial. A1-E proposes the following **replacement candidate invariant** (original A1-C remains historical; this candidate requires approval):

| status | `error` | `diagnostics` | Rule |
|---|---|---|---|
| `ok` | MUST be null | info/warning only; no severity=error | no primary or local failure |
| `partial` | MAY be null | MUST contain at least one diagnostic with severity=error or warning + stable code identifying the incomplete/failed part | top-level `error` is NOT required for localized/optional failures |
| `partial` (primary sub-operation failed) | MAY be non-null only if a primary requested sub-operation failed | diagnostics detail secondary/local failures | error describes primary failure, not every minor issue |
| `failed` | MUST be non-null | may add details; error is primary failure | if top-level error missing, invalid |

Clarified rules:

- `error` represents the primary/overall failure cause; `diagnostics` represents localized warnings/nonfatal issues and secondary details.
- For `partial`, the absence of top-level `error` is allowed when failures are localized and fully represented by diagnostics with severity=error/warning and stable codes.
- For `partial`, a local failure must never be silently dropped; at least one diagnostic must identify it.
- `error.details/cause` follow sanitization boundary (no raw stack/absolute path/secret by default).
- No adapter may infer `partial` from CLI exit code/HTTP status alone; adapters map from normalized operation semantics and per-command contract.

## 3. Diagnostics severity constraints

- `diagnostics[].severity=error` ⇒ `status` cannot be `ok` (candidate invariant; may be `partial` or `failed`).
- `diagnostics[].severity=warning` may accompany `ok`/`partial`/`failed` if the warning is non-blocking per command contract.
- Stable diagnostic code is required for programmatic handling; message is human-readable.

## 4. Local failure vs overall failure examples

- A requested optional MP4 fails while complete SVG exists: if MP4 is declared optional by deliver contract, diagnostics identify MP4 failure; result may be `ok` with warning or `partial` if contract says requested MP4 is part of deliverable. A1-E does not set deliver policy; per-command contract decides.
- Required primary artifact missing: `failed`, non-null `error`; diagnostics optional.
- Required artifact partial and core result usable: `partial`; `error` may be null if diagnostic identifies incomplete artifact, or non-null if the required sub-operation is considered primary failure—per-command contract must declare; cannot be invented by adapter.

## 5. Non-goals

- No command-specific policy chosen here; no change to CLI exit code/REST status/MCP isError/WS events; no implementation.
