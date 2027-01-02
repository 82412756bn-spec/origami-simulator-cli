# A1-C Artifact Contract Semantics

**Status:** DRAFT / DESIGN_ONLY / NOT IMPLEMENTED. No file storage/upload/cleanup implementation.

## 1. Artifact descriptor

| Field | Meaning / invariant |
|---|---|
| `artifact_id` / `id` | Unique within one CommandResult/session result; deterministic identity from command/result order or content-addressed identity; same artifact can be referenced across adapters only via explicit external reference |
| `kind` | `file` for filesystem outputs; future values `stream`/`inline` need separate approval |
| `media_type` | IANA-style MIME when known (`application/json`, `model/stl`, `image/svg+xml`, `text/html`, `video/mp4`, ...); `application/octet-stream` when unknown |
| `internal_location` | Server/executor-internal path or storage key; trusted internal only; never exposed to remote clients by default |
| `external_access_reference` | Opaque reference (token/handle/URL) or null; the only field remote adapters may expose for downloading/access |
| `bytes` | Exact byte size for complete artifacts; optional/partial only with `generation_status: partial` |
| `sha256` | Hex digest of complete artifact bytes; required when complete if computable; absent/partial when unavailable |
| `generation_status` | `complete` / `partial` / `failed`; complete requires file existence/readability/size/hash validation; partial must not be advertised as complete; failed must not be externally usable |
| `cleanup_retention` | `{retention_policy: request_temp|session|persistent_candidate, expires_at?: ..., cleanup_owner: ...}`; actual values need approval; no silent deletion of evidence artifacts |
| `role` | Business role (e.g. `primary`, `diagnostic`, `auxiliary`) |
| `metadata` | Non-sensitive command-specific metadata; no secrets/raw absolute paths |

## 2. Generation / existence invariants

1. `generation_status: complete` ⇒ internal location exists, is readable, byte count matches `bytes` (if present), and `sha256` matches when present.
2. `generation_status: partial` ⇒ file may exist but missing optional/required segments; result `status` must be `partial` or `failed`, never `ok`.
3. `generation_status: failed` ⇒ no usable external reference; size/hash may be absent; diagnostics/error must identify failure.
4. Artifacts are immutable after publication; subsequent commands create new artifacts/ids rather than mutating a completed artifact.
5. Partial artifact behavior: partial commands (e.g. SVG retained while mp4 fails) must mark SVG complete and video partial/failed separately, with per-artifact status and result-level diagnostics.

## 3. Path exposure and security

- `internal_location` is never serialized to remote callers by default; remote responses use `external_access_reference`.
- Current REST `outputFile` returns a temp absolute path; this is a legacy compatibility field and a known exposure boundary. A future version must return an opaque external reference (or download endpoint) and may retain legacy `outputFile` only during a documented compatibility window.
- Current MCP `fileOutput`/CLI text paths follow the same sensitive-path rule; adapters must not add new raw path exposure.
- External references must be scoped to the requesting session/tenant and expire according to retention policy; no implicit public exposure.

## 4. Cleanup / retention

- Temp artifacts are owned by the execution context; cleanup happens after delivery/expiry according to policy and must not delete evidence marked persistent/audit.
- `cleanup_retention` is an explicit descriptor field; server implementation may choose temp-file GC, object storage, or repository artifact storage later.
- Quarantine/audit evidence retention is governed by separate M6-59/CA/CB policy; A1-C does not alter retention.

## 5. Adapter exposure matrix

| Adapter | Current | Target draft |
|---|---|---|
| CLI | Prints paths / writes files; legacy stdout text | May print legacy paths in compatibility mode; normalized mode emits artifact descriptors only if approved |
| REST | `outputFile` absolute temp path + `outputFilename`, `sizeBytes`; download endpoint exists | Legacy fields retained in compatibility mode; target exposes `external_access_reference` only |
| MCP | Returns CLI JSON text including paths/exitCode | Legacy text preserved; future structuredContent uses artifact descriptors |
| WebSocket | Streams frame geometry; no file artifact contract | Future session events may reference artifacts only via explicit descriptor; no path leakage |

## 6. Non-goals

- No upload/download service implementation, no storage backend selection, no cleanup daemon, no changes to current output files.
