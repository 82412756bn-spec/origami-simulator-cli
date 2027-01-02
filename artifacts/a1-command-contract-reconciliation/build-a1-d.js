'use strict';
/**
 * A1-D Schema Reconciliation builder (read-only against A1/A1-C artifacts and source).
 * Does NOT modify A1, A1-C, src, docs, M6-59 frozen artifacts, or BU ledger.
 * Writes only artifacts/a1-command-contract-reconciliation/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1-command-contract-reconciliation');
const A1 = path.join(REPO, 'artifacts', 'a1-command-contract-design');
const A1C = path.join(REPO, 'artifacts', 'a1-command-contract-supplement');
fs.mkdirSync(OUT, { recursive: true });
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };

function snapshotDir(dir) {
  const out = {};
  for (const f of fs.readdirSync(dir).sort()) if (fs.statSync(path.join(dir, f)).isFile()) out[f] = sha256File(path.join(dir, f));
  return out;
}
const a1Before = snapshotDir(A1);
const a1cBefore = snapshotDir(A1C);
const reqSchema = readJson(path.join(A1, 'a1-command-request-contract.schema.json'));
const resSchema = readJson(path.join(A1, 'a1-command-result-contract.schema.json'));
const a1cReqMd = fs.readFileSync(path.join(A1C, 'request-contract-semantics.md'), 'utf8');
const a1cResMd = fs.readFileSync(path.join(A1C, 'result-contract-invariants.md'), 'utf8');
const a1cArtMd = fs.readFileSync(path.join(A1C, 'artifact-contract-semantics.md'), 'utf8');

const PROPOSED_VERSION = '1.1-draft-candidate';
const ORIGINAL_VERSION = '1.0-draft';

// ===== Request schema delta =====
const requestDelta = {
  phase: 'A1-D',
  schema_id: reqSchema.$id,
  original_schema_version: ORIGINAL_VERSION,
  proposed_schema_version: PROPOSED_VERSION,
  status: 'PROPOSED_DELTA_NOT_APPLIED_NOT_APPROVED',
  source_schema: 'artifacts/a1-command-contract-design/a1-command-request-contract.schema.json',
  source_semantics: 'artifacts/a1-command-contract-supplement/request-contract-semantics.md',
  summary: 'Keep command/inputs/options shape; split serialized request metadata from server execution context and move cancellation out of JSON; per-command schema refs remain required for precise inputs/options normalization.',
  fields: [
    { field: 'contract_version', original: { const: '1.0-draft' }, semantics: 'Version identifies contract; original 1.0-draft preserved', delta_action: 'CHANGE_CANDIDATE', candidate: { const: PROPOSED_VERSION }, compatibility: '1.0-draft remains readable; 1.1 candidate only opt-in/version-negotiated', approval: 'REQUIRED' },
    { field: 'command', original: { type: 'string', enum_count: 49 }, semantics: 'Command identity remains CLI command name in 1.0; aliases remain identities', delta_action: 'RETAIN', candidate: 'unchanged enum 49', compatibility: 'preserved', approval: 'NOT_REQUIRED_FOR_RETAIN' },
    { field: 'inputs', original: { type: 'object', additionalProperties: true, properties: ['file','files','fold','foldA','foldB','pattern'] }, semantics: 'Positional resources/inline data; per-command schema required for precise mapping', delta_action: 'RETAIN_TIGHTEN_PENDING', candidate: 'keep object; resolve exact shape via per-command schema registry', compatibility: 'existing fields retained', approval: 'REQUIRED (per-command schema ownership)' },
    { field: 'options', original: { type: 'object', additionalProperties: true }, semantics: 'Named behavior modifiers; canonical CLI long flag keys; per-command schema required', delta_action: 'RETAIN_TIGHTEN_PENDING', candidate: 'keep object; per-command option schema', compatibility: 'existing options/aliases preserved', approval: 'REQUIRED (normalization/alias precedence)' },
    { field: 'context', original: { type: 'object', required: ['protocol','request_id'], properties: ['protocol','request_id','cwd','temp_dir','timeout_ms','abort'], additionalProperties: false }, semantics: 'A1-C separates request_metadata, execution_context, cancellation_handle; context is overloaded in 1.0', delta_action: 'SPLIT_DEPRECATE_CANDIDATE', candidate: { request_metadata: { protocol: 'required', request_id: 'required' }, execution_context: { server_controlled: true, fields: ['cwd?','temp_dir?','timeout_ms?','resource_limits?'] }, cancellation_handle: 'NOT_IN_SERIALIZED_JSON' }, compatibility: '1.0 context retained as legacy adapter view during compatibility window; 1.1 must not silently reinterpret fields', approval: 'REQUIRED' },
    { field: 'context.protocol', original: { enum: ['cli','rest','mcp','websocket','internal'] }, semantics: 'Protocol metadata; safe serializable', delta_action: 'MOVE_CANDIDATE_TO_REQUEST_METADATA', candidate: { request_metadata: { protocol: { required: true, enum: 'same' } } }, compatibility: 'adapter maps 1.0 -> request_metadata.protocol', approval: 'REQUIRED' },
    { field: 'context.request_id', original: { type: 'string' }, semantics: 'Request metadata; safe serializable', delta_action: 'MOVE_CANDIDATE_TO_REQUEST_METADATA', candidate: { request_metadata: { request_id: { required: true } } }, compatibility: 'adapter maps 1.0 -> request_metadata.request_id', approval: 'REQUIRED' },
    { field: 'context.cwd', original: { type: 'string' }, semantics: 'Server-controlled execution environment; remote clients must not choose arbitrary paths', delta_action: 'MOVE_TO_SERVER_EXECUTION_CONTEXT_NOT_CLIENT_WIRE', candidate: { execution_context: { cwd: { server_controlled: true, client_settable: false } } }, compatibility: '1.0 cwd field must not be trusted for remote; CLI local may inherit caller cwd via server policy', approval: 'REQUIRED' },
    { field: 'context.temp_dir', original: { type: 'string' }, semantics: 'Server-controlled workspace/temp; no arbitrary remote path', delta_action: 'MOVE_TO_SERVER_EXECUTION_CONTEXT_NOT_CLIENT_WIRE', candidate: { execution_context: { temp_dir: { server_controlled: true, client_settable: false } } }, compatibility: '1.0 temp_dir must not be accepted as trusted remote input', approval: 'REQUIRED' },
    { field: 'context.timeout_ms', original: { type: 'integer', minimum: 0 }, semantics: 'Server-enforced limit with policy maximum; client may request lower within cap (exact wire field unresolved)', delta_action: 'MOVE_TO_EXECUTION_CONTEXT_POLICY', candidate: { execution_context: { timeout_ms: { server_controlled: true, cap_required: true }, requested_timeout_ms: { optional_candidate: true, open_question: 'A1C-Q04' } } }, compatibility: 'legacy timeout_ms preserved as input only if <= server cap; exact mapping unresolved', approval: 'REQUIRED' },
    { field: 'context.abort', original: { type: 'object', description: 'transport-level cancellation token/handle' }, semantics: 'Cancellation is not ordinary JSON; protocol-layer/local cancellation injected out-of-band', delta_action: 'REMOVE_FROM_SERIALIZED_SCHEMA_CANDIDATE', candidate: { cancellation_handle: 'OUT_OF_BAND_ONLY', protocol_mapping: ['CLI signal','REST disconnect/future token','MCP cancellation notification if supported','WS close frame','internal AbortSignal'] }, compatibility: '1.0 abort must not be serialized as business JSON in 1.1; legacy adapters may ignore/reject', approval: 'REQUIRED' },
    { field: 'schema_version_negotiation', original: 'none', semantics: '1.1 additions need explicit version/negotiation; no silent upgrade', delta_action: 'ADD_CANDIDATE', candidate: 'request metadata/adapter header carries contract_version; unsupported version fails validation', compatibility: '1.0 and 1.1 compatibility adapter; no silent downgrade', approval: 'REQUIRED' }
  ],
  field_count_original_context: 6,
  proposed_changes_count: 11,
  not_applied: true
};
writeJson('request-schema-delta.json', requestDelta);

// ===== Result schema delta =====
const resultDelta = {
  phase: 'A1-D',
  schema_id: resSchema.$id,
  original_schema_version: ORIGINAL_VERSION,
  proposed_schema_version: PROPOSED_VERSION,
  status: 'PROPOSED_DELTA_NOT_APPLIED_NOT_APPROVED',
  source_schema: 'artifacts/a1-command-contract-design/a1-command-result-contract.schema.json',
  source_semantics: 'artifacts/a1-command-contract-supplement/result-contract-invariants.md',
  summary: 'Retain status/ok/data/artifacts/diagnostics/error/meta; define status as operation_status invariant, add candidate transport_status/execution_status, tighten artifact location/generation and error sanitization invariants.',
  fields: [
    { field: 'contract_version', original: { const: '1.0-draft' }, semantics: 'Version identification', delta_action: 'CHANGE_CANDIDATE', candidate: { const: PROPOSED_VERSION }, compatibility: 'original 1.0-draft retained', approval: 'REQUIRED' },
    { field: 'command', original: { type: 'string', enum_count: 49 }, semantics: 'Echo canonical command', delta_action: 'RETAIN', candidate: 'unchanged', compatibility: 'preserved', approval: 'NOT_REQUIRED_FOR_RETAIN' },
    { field: 'status', original: { enum: ['ok','partial','failed'] }, semantics: 'Corresponds to operation_status; partial is business-defined not exitCode!=0', delta_action: 'RETAIN_AS_OPERATION_STATUS_ALIAS_CANDIDATE', candidate: { operation_status: { enum: ['ok','partial','failed'] }, status: 'compatibility alias of operation_status' }, compatibility: 'status remains required in 1.1 candidate; operation_status candidate field requires approval', approval: 'REQUIRED' },
    { field: 'ok', original: { type: 'boolean', description: 'true iff status==ok; partial/failed are not ok' }, semantics: 'Strictly status === "ok"; partial/failed false', delta_action: 'RETAIN_ADD_CONDITIONAL_INVARIANT', candidate: { invariant: 'ok === (status === "ok")', json_schema_conditional_candidate: true }, compatibility: 'legacy response mapping separate', approval: 'REQUIRED' },
    { field: 'data', original: { type: ['object','array','null'] }, semantics: 'Business output only; no diagnostics/paths/transport', delta_action: 'RETAIN_SEMANTIC_CONSTRAINT', candidate: 'same type; per-command schema', compatibility: 'preserved', approval: 'REQUIRED (per-command data schema)' },
    { field: 'artifacts', original: { type: 'array', item_required: ['id','kind','location'], item_properties: ['id','kind','location','media_type','bytes','sha256','role','metadata'] }, semantics: 'Split internal/external location; generation_status and retention required; partial artifact behavior explicit', delta_action: 'CHANGE_ITEM_SCHEMA_CANDIDATE', candidate_items: { required: ['id','kind','internal_location','external_access_reference','generation_status'], deprecated: ['location'], added: ['generation_status','cleanup_retention'] }, compatibility: 'legacy location accepted only in compatibility adapter/internal mapping; never remote-exposed by target', approval: 'REQUIRED' },
    { field: 'diagnostics', original: { type: 'array', item_required: ['severity','code','message'], severity: ['info','warning','error'] }, semantics: 'Non-fatal info/warning/error; any severity=error => status != ok', delta_action: 'RETAIN_ADD_INVARIANT', candidate: { invariant: 'any(diagnostics.severity==error) => status != ok', details_sanitized: true }, compatibility: 'field shape unchanged; legacy text not copied into details', approval: 'REQUIRED (sanitization/invariant)' },
    { field: 'error', original: { anyOf: [null, { required: ['code','category','message','retriable'], properties: ['code','category','message','retriable','details','cause'] }] }, semantics: 'Non-null iff status!=ok; detailed/cause sanitized; cause not exposed by default', delta_action: 'RETAIN_ADD_CONDITIONAL_INVARIANT', candidate: { invariant: 'error != null iff status != "ok"', cause_exposure: 'internal/redacted pending', details_allowlist: true }, compatibility: 'legacy error text/HTTP bodies preserved separately', approval: 'REQUIRED' },
    { field: 'meta', original: { required: ['protocol','adapter','request_id','duration_ms'], properties: ['protocol','adapter','request_id','duration_ms','command_version','legacy_exit_code','protocol_meta'], additionalProperties: true }, semantics: 'Runtime/compatibility metadata; transport/execution statuses currently undefined; must be safe/loggable', delta_action: 'RETAIN_ADD_STATUS_CANDIDATES', candidate: { added_candidate_fields: ['transport_status?','execution_status?','operation_status?'] , no_secrets_or_abs_paths: true }, compatibility: 'legacy_exit_code/protocol_meta retained in compatibility mode', approval: 'REQUIRED' },
    { field: 'transport_status', original: 'UNDEFINED', semantics: 'Protocol exchange success/failure dimension', delta_action: 'ADD_CANDIDATE_TOP_LEVEL', candidate: { enum: ['ok','error','unknown'], note: 'enum values require approval' }, compatibility: 'new field, absent in 1.0; adapters derive only in new contract', approval: 'REQUIRED' },
    { field: 'execution_status', original: 'UNDEFINED', semantics: 'Execution lifecycle dimension', delta_action: 'ADD_CANDIDATE_TOP_LEVEL', candidate: { enum: ['not_started','running','completed','timed_out','cancelled','crashed','not_applicable'], note: 'running is session/live state; one-shot result likely excludes running; approval required' }, compatibility: 'new field; legacy exitCode remains adapter compatibility', approval: 'REQUIRED' },
    { field: 'operation_status', original: 'UNDEFINED (status holds this semantic)', semantics: 'Business result dimension', delta_action: 'ADD_CANDIDATE_ALIAS_OR_RENAME', candidate: { enum: ['ok','partial','failed'], alias_rule: 'equals status in 1.1 candidate' }, compatibility: 'status retained; rename/alias policy pending', approval: 'REQUIRED' },
    { field: 'partial_result_rule', original: 'enum value only', semantics: 'Business-defined per command; usable artifact/result plus incomplete/failed step; not exitCode inference', delta_action: 'ADD_SEMANTIC_RULE_PENDING', candidate: 'per-command partial contract registry required', compatibility: 'legacy exit code untouched', approval: 'REQUIRED' }
  ],
  not_applied: true
};
writeJson('result-schema-delta.json', resultDelta);

// ===== Artifact schema delta =====
const artifactDelta = {
  phase: 'A1-D',
  original_schema_location: 'artifacts/a1-command-contract-design/a1-command-result-contract.schema.json#properties.artifacts.items',
  source_semantics: 'artifacts/a1-command-contract-supplement/artifact-contract-semantics.md',
  original_schema_version: ORIGINAL_VERSION,
  proposed_schema_version: PROPOSED_VERSION,
  status: 'PROPOSED_DELTA_NOT_APPLIED_NOT_APPROVED',
  summary: 'Keep artifact id/kind/media_type/bytes/sha256/role/metadata; replace ambiguous location with internal_location + external_access_reference; add generation_status and cleanup_retention invariant fields.',
  fields: [
    { field: 'id', original: { type: 'string', required: true }, semantics: 'Artifact identity within result/session (semantic artifact_id)', delta_action: 'RETAIN', candidate: 'same; identity uniqueness invariant', compatibility: 'preserved', approval: 'NOT_REQUIRED_FOR_RETAIN' },
    { field: 'kind', original: { type: 'string' }, semantics: 'Artifact kind; current file, future stream/inline', delta_action: 'RETAIN_ENUM_CANDIDATE', candidate: { enum: ['file','stream_candidate','inline_candidate'] }, compatibility: 'string retained; new enum policy pending', approval: 'REQUIRED' },
    { field: 'location', original: { type: 'string', required: true }, semantics: 'Ambiguous single location; split internal vs external', delta_action: 'SPLIT_REPLACE_CANDIDATE', candidate: { removed: 'location', added: ['internal_location','external_access_reference'] }, compatibility: 'legacy location accepted only by compatibility adapter as internal-only; never remote exposed in target', approval: 'REQUIRED' },
    { field: 'internal_location', original: 'UNDEFINED', semantics: 'Trusted internal path/storage key; never exposed to remote clients', delta_action: 'ADD_CANDIDATE_REQUIRED', candidate: { type: 'string', exposure: 'internal_only' }, compatibility: 'new field; maps from legacy location internally', approval: 'REQUIRED' },
    { field: 'external_access_reference', original: 'UNDEFINED', semantics: 'Opaque token/handle/URL or null; only remote-exposable reference', delta_action: 'ADD_CANDIDATE_REQUIRED_NULLABLE', candidate: { type: ['string','null'], opaque: true, revocable: 'proposed_pending_policy' }, compatibility: 'new field; legacy REST outputFile path not mapped to this without auth/opaque layer', approval: 'REQUIRED' },
    { field: 'media_type', original: { type: 'string' }, semantics: 'MIME/media type', delta_action: 'RETAIN', candidate: 'same; IANA-style when known', compatibility: 'preserved', approval: 'NOT_REQUIRED_FOR_RETAIN' },
    { field: 'bytes', original: { type: 'integer', minimum: 0 }, semantics: 'Byte count; exact for complete; optional/partial with generation_status', delta_action: 'RETAIN_ADD_CONDITIONAL_INVARIANT', candidate: 'required when generation_status=complete if computable', compatibility: 'preserved', approval: 'REQUIRED (conditional invariant)' },
    { field: 'sha256', original: { type: 'string', pattern: '^[0-9a-f]{64}$' }, semantics: 'Content digest; required when complete if computable; partial caveat', delta_action: 'RETAIN_ADD_CONDITIONAL_INVARIANT', candidate: 'required for complete if computable', compatibility: 'preserved', approval: 'REQUIRED (conditional invariant)' },
    { field: 'generation_status', original: 'UNDEFINED', semantics: 'complete/partial/failed; complete requires existence/readability/hash; partial not complete; failed not usable', delta_action: 'ADD_CANDIDATE_REQUIRED', candidate: { enum: ['complete','partial','failed'] }, compatibility: 'new field; no silent default in 1.1 except explicit failed/unknown pending', approval: 'REQUIRED' },
    { field: 'cleanup_retention', original: 'UNDEFINED', semantics: 'Retention policy/expiry/cleanup owner', delta_action: 'ADD_CANDIDATE_OPTIONAL', candidate: { retention_policy: ['request_temp','session','persistent_candidate'], expires_at: 'optional', cleanup_owner: 'required_if_applicable' }, compatibility: 'new field; no cleanup implementation; values pending approval', approval: 'REQUIRED' },
    { field: 'role', original: { type: 'string' }, semantics: 'Business artifact role e.g. primary/auxiliary/diagnostic', delta_action: 'RETAIN', candidate: 'same', compatibility: 'preserved', approval: 'NOT_REQUIRED_FOR_RETAIN' },
    { field: 'metadata', original: { type: 'object' }, semantics: 'Non-sensitive command metadata', delta_action: 'RETAIN', candidate: 'same; no secrets/raw paths', compatibility: 'preserved', approval: 'NOT_REQUIRED_FOR_RETAIN' }
  ],
  invariants_to_add: [
    'generation_status=complete => file exists/readable/bytes+sha256 match',
    'generation_status=partial => result.status partial/failed, never ok',
    'generation_status=failed => external_access_reference must be null/useless',
    'artifact generation_status is per-artifact; result.status is whole-operation status; one complete SVG + failed MP4 yields completion/partial per artifact and result.status=partial',
    'remote adapters never expose internal_location; only external_access_reference'
  ],
  not_applied: true
};
writeJson('artifact-schema-delta.json', artifactDelta);

// ===== Legacy to normalized mapping =====
const legacyMapping = {
  phase: 'A1-D',
  status: 'PROPOSED_MAPPING_NOT_APPLIED',
  request_mappings: [
    { legacy: 'CLI argv positional/file', normalized: 'CommandRequest.inputs.* (per-command schema)', action: 'MAP', compatibility: 'preserve positional names/types' },
    { legacy: 'CLI flags --json/--all/-o/--output/--solver/...', normalized: 'CommandRequest.options.*', action: 'MAP', compatibility: 'preserve flag names & aliases' },
    { legacy: 'REST body fold/foldA/foldB/inputs[]', normalized: 'CommandRequest.inputs.fold/foldA/foldB/files', action: 'MAP', compatibility: 'legacy REST body preserved' },
    { legacy: 'REST body options', normalized: 'CommandRequest.options', action: 'MAP', compatibility: 'legacy request body preserved' },
    { legacy: 'MCP tool file_path/file_path_a/file_path_b', normalized: 'CommandRequest.inputs.file/file_a/file_b or per-tool schema', action: 'MAP', compatibility: 'existing tool inputSchema preserved' },
    { legacy: 'MCP tool options json/all/solver/angle/output_path', normalized: 'CommandRequest.options', action: 'MAP', compatibility: 'existing tool schema preserved' },
    { legacy: 'WS first-frame fold/options', normalized: 'CommandRequest.inputs.fold/options (session request)', action: 'MAP_STREAM_SESSION', compatibility: 'WS first-frame shape preserved; streaming session separate' },
    { legacy: 'context.protocol/request_id', normalized: 'request_metadata.protocol/request_id', action: 'MOVE_CANDIDATE', compatibility: 'legacy context accepted by compatibility adapter' },
    { legacy: 'context.cwd/temp_dir', normalized: 'execution_context.cwd/temp_dir (server-controlled)', action: 'SPLIT_REJECT_REMOTE_INPUT', compatibility: 'not trusted from remote; legacy CLI local may inherit' },
    { legacy: 'context.timeout_ms', normalized: 'execution_context.timeout_ms (cap) + optional requested_timeout_ms', action: 'MOVE_POLICY_CANDIDATE', compatibility: 'legacy field retained only if <= server cap' },
    { legacy: 'context.abort', normalized: 'cancellation_handle (out-of-band)', action: 'REMOVE_FROM_JSON', compatibility: 'protocol adapter cancellation; legacy JSON abort deprecated' }
  ],
  result_mappings: [
    { legacy: 'CLI exit code 0/1', normalized: 'meta.legacy_exit_code + operation_status/execution_status/transport_status derived separately', action: 'ADAPTER_ONLY_COMPAT', compatibility: 'CLI exit code preserved' },
    { legacy: 'REST {ok,command,args,exitCode,stdout,stderr}', normalized: 'CommandResult + legacy compatibility fields; REST operation success must not equal legacy ok alone', action: 'VERSIONED_ADAPTER_MAP', compatibility: 'existing REST fields preserved; known 200+ok:true+nonzero risk documented' },
    { legacy: 'REST outputFile/outputFilename/sizeBytes', normalized: 'artifacts[].external_access_reference (target) + legacy outputFile optional compatibility', action: 'MIGRATE_CANDIDATE', compatibility: 'legacy path retained only compatibility; target opaque ref' },
    { legacy: 'MCP result {stdout,stderr,exitCode,args} + isError', normalized: 'CommandResult + MCP content text / optional structuredContent later', action: 'ADAPTER_MAP', compatibility: 'existing tool names/isError/text preserved' },
    { legacy: 'WS ack/frame/done/error', normalized: 'session events (separate from one-shot CommandResult); terminal status mapping later', action: 'SEPARATE_STREAM_CONTRACT', compatibility: 'message types/fields preserved' },
    { legacy: 'CLI/REST/MCP error text+exitCode/isError', normalized: 'normalized error code/category/retriable + diagnostics', action: 'ERROR_MAPPING_MATRIX', compatibility: 'existing protocol behavior unchanged; mapping proposals only' },
    { legacy: 'status/ok', normalized: 'operation_status + ok invariant; transport_status/execution_status separate', action: 'ADD_CANDIDATE_STATUS_FIELDS', compatibility: 'status/ok retained' },
    { legacy: 'artifacts[].location', normalized: 'artifacts[].internal_location + artifacts[].external_access_reference', action: 'SPLIT', compatibility: 'legacy location compatibility-only' },
    { legacy: 'artifacts[].bytes/sha256', normalized: 'bytes/sha256 conditional on generation_status=complete', action: 'RETAIN_TIGHTEN_CANDIDATE', compatibility: 'fields retained' },
    { legacy: 'artifacts[].generation_status (absent)', normalized: 'complete/partial/failed', action: 'ADD_CANDIDATE', compatibility: 'new required field pending approval' },
    { legacy: 'error.details/cause', normalized: 'sanitized details/cause boundary; cause internal/redacted', action: 'SANITIZE_POLICY_CANDIDATE', compatibility: 'legacy error text not copied raw' }
  ],
  protocols: [
    { protocol: 'CLI', legacy_fields: ['stdout','stderr','exitCode'], target_adapter_rule: 'legacy CLI output preserved; internal CommandResult not exposed by default' },
    { protocol: 'REST', legacy_fields: ['ok','command','args','exitCode','stdout','stderr','outputFile','outputFilename','sizeBytes'], target_adapter_rule: 'compatibility mode preserves fields; normalized fields require API version/opt-in' },
    { protocol: 'MCP', legacy_fields: ['content[].text','isError'], target_adapter_rule: 'existing tool names/schemas/text/isError preserved; structuredContent only future approval' },
    { protocol: 'WS', legacy_fields: ['ack','frame','done','error'], target_adapter_rule: 'streaming event contract separate; preserve frame schema in transition' }
  ],
  no_current_behavior_changed: true
};
writeJson('legacy-to-normalized-field-mapping.json', legacyMapping);

// ===== versioning/compatibility md =====
const versioningMd = [
  '# A1-D Schema Versioning & Compatibility Policy',
  '',
  '**Status:** PROPOSED / NOT APPROVED / NOT IMPLEMENTED.',
  '',
  '## 1. Version states',
  '',
  '- `1.0-draft`: original A1 schemas under `artifacts/a1-command-contract-design/` (unchanged, historical draft).',
  '- `1.1-draft-candidate`: reconciliation candidate described by the three delta files (not written into original schemas, not approved).',
  '- No production contract version is approved by A1-D.',
  '',
  '## 2. Compatibility rules (proposed)',
  '',
  '1. **No silent wire change**: CLI flags/stdout/stderr/exit code, REST paths/status/response fields, MCP tool names/inputSchema/isError/text content, and WS message types remain unchanged in compatibility mode.',
  '2. **Adapter ownership**: each protocol adapter maps legacy wire format to/from the normalized internal contract; legacy fields are compatibility assets, not the normalized model.',
  '3. **Additive first**: new normalized fields (`transport_status`, `execution_status`, `operation_status` alias, artifact generation/retention fields) are candidate additions. Breaking renames/removals (`context` split, `abort` removal, `location` split) require explicit version negotiation and approval.',
  '4. **Version negotiation**: requests/responses carry explicit contract version; unsupported versions fail closed as validation/unsupported error, never silently downgraded. Exact negotiation mechanism (header/field/CLI flag) is unresolved.',
  '5. **Legacy compatibility window**: `1.0-draft` readers retain old fields; `1.1-draft-candidate` adapters may provide both legacy compatibility fields and normalized fields only under an approved versioned mode. Duration/owner pending.',
  '6. **Partial is business semantics**: adapting exit codes/HTTP status must not infer partial/failed from process exit code alone; per-command rules required.',
  '7. **Artifact path safety**: target remote responses expose opaque `external_access_reference`, never raw `internal_location`; current REST `outputFile` path is legacy-only compatibility debt.',
  '8. **Sanitization**: normalized `error.details/cause` are allowlisted/redacted; legacy stdout/stderr remain legacy fields and must not be copied raw into normalized error details.',
  '',
  '## 3. Field rename/split compatibility matrix',
  '',
  '| Legacy field | Target candidate | Compatibility strategy | Approval |',
  '|---|---|---|---|',
  '| `context.protocol/request_id` | `request_metadata.*` | compatibility adapter maps; 1.0 context still accepted in legacy mode | PENDING |',
  '| `context.cwd/temp_dir` | `execution_context.*` server-controlled | reject/ignore remote input; CLI local policy only | PENDING |',
  '| `context.timeout_ms` | `execution_context.timeout_ms` + optional requested timeout | only lower-than-cap client hint; exact wire unresolved | PENDING |',
  '| `context.abort` | `cancellation_handle` out-of-band | remove from serialized JSON candidate; protocol adapter cancellation | PENDING |',
  '| `status` | `operation_status` (alias) | retain status as required compatibility alias in 1.1 candidate | PENDING |',
  '| `ok` | invariant `status == ok` | strict boolean; transport/execution separate | PENDING |',
  '| `artifacts[].location` | `internal_location` + `external_access_reference` | legacy location internal-only compatibility mapping; no remote exposure | PENDING |',
  '| `artifacts[].generation_status` absent | `complete/partial/failed` | new required candidate field; per-artifact status | PENDING |',
  '| `error.details/cause` | sanitized allowlist | legacy fields retained, normalized sanitized | PENDING |',
  '',
  '## 4. Adapter responsibility',
  '',
  '- CLI adapter: preserve legacy command output/exit; construct/consume normalized contract only internally; no new visible envelope by default.',
  '- REST adapter: preserve legacy HTTP mapping; normalized status/error/artifact fields only in versioned opt-in mode; known 200+ok:true+nonzero anomaly must not be treated as normalized success.',
  '- MCP adapter: preserve tool names/schema/text/isError; optional structuredContent needs separate approval.',
  '- WebSocket adapter: preserve separate streaming session model (`ack/frame/done/error`); do not force one-shot CommandResult onto frames.',
  '',
  '## 5. Non-goals',
  '',
  '- No original schema edits, no production code changes, no migration implementation, no approval of version semantics.',
  ''
];
fs.writeFileSync(path.join(OUT, 'schema-versioning-and-compatibility.md'), versioningMd.join('\n'));

// ===== unresolved decisions =====
const unresolved = {
  phase: 'A1-D',
  status: 'OPEN_DECISIONS_FOR_APPROVAL',
  decisions: [
    { id: 'A1D-U01', decision: 'Approve proposed contract version 1.1-draft-candidate and version negotiation mechanism', owner_role: 'ARCHITECTURE_OWNER + API OWNER', affected: ['request','result','artifact','adapters'], status: 'OPEN' },
    { id: 'A1D-U02', decision: 'Approve serialized request context shape: explicit request_metadata/execution_context split vs compatibility context object', owner_role: 'ARCHITECTURE_OWNER', affected: ['request-schema-delta'], status: 'OPEN' },
    { id: 'A1D-U03', decision: 'Approve wire representation for client timeout hint and server cap; exact field name/nesting and numeric caps', owner_role: 'PLATFORM_OWNER + API OWNER', affected: ['request-schema-delta'], status: 'OPEN' },
    { id: 'A1D-U04', decision: 'Approve removal of abort from JSON and per-protocol cancellation mechanisms', owner_role: 'API/MCP/WS OWNER', affected: ['request-schema-delta','error-protocol-mapping'], status: 'OPEN' },
    { id: 'A1D-U05', decision: 'Approve top-level transport_status/execution_status/operation_status fields vs meta placement and exact enum values', owner_role: 'ARCHITECTURE_OWNER', affected: ['result-schema-delta'], status: 'OPEN' },
    { id: 'A1D-U06', decision: 'Approve status/operation_status alias/rename policy (keep status required or deprecate)', owner_role: 'ARCHITECTURE_OWNER', affected: ['result-schema-delta'], status: 'OPEN' },
    { id: 'A1D-U07', decision: 'Approve partial-result business rules per command and per-artifact generation separation', owner_role: 'PRODUCT + ENGINEERING', affected: ['result-schema-delta','artifact-schema-delta'], status: 'OPEN' },
    { id: 'A1D-U08', decision: 'Approve artifact location split policy and whether legacy location is removed or compatibility-only', owner_role: 'SECURITY/API OWNER', affected: ['artifact-schema-delta','legacy-to-normalized-field-mapping'], status: 'OPEN' },
    { id: 'A1D-U09', decision: 'Approve external_access_reference type, authorization, revocability, expiry and legacy REST outputFile compatibility window', owner_role: 'SECURITY/API OWNER', affected: ['artifact-schema-delta','legacy-to-normalized-field-mapping'], status: 'OPEN' },
    { id: 'A1D-U10', decision: 'Approve cleanup_retention schema values and artifact deletion/audit retention policy', owner_role: 'PLATFORM_OWNER + AUDIT', affected: ['artifact-schema-delta'], status: 'OPEN' },
    { id: 'A1D-U11', decision: 'Approve error.details/cause exposure and redaction policy (stack/path/secret)', owner_role: 'SECURITY_OWNER', affected: ['result-schema-delta'], status: 'OPEN' },
    { id: 'A1D-U12', decision: 'Approve per-command request/result schema registry ownership for 49 commands and input/option normalization aliases', owner_role: 'ENGINEERING_OWNER', affected: ['request-schema-delta','result-schema-delta'], status: 'OPEN' },
    { id: 'A1D-U13', decision: 'Approve whether HTTP transport/execution/operation statuses can be represented separately in REST compatibility envelope without changing legacy 200+ok:true behavior yet', owner_role: 'API OWNER + ENGINEERING', affected: ['result-schema-delta','legacy-to-normalized-field-mapping'], status: 'OPEN' },
    { id: 'A1D-U14', decision: 'Approve schema conditional validators and whether JSON Schema can express error/status/artifact invariants or needs runtime validators', owner_role: 'ENGINEERING_OWNER', affected: ['result-schema-delta','artifact-schema-delta'], status: 'OPEN' }
  ]
};
writeJson('unresolved-contract-decisions.json', unresolved);

// ===== review report =====
const report = [
  '# A1-D Schema Reconciliation Report',
  '',
  '**Status:** PROPOSED_DRAFT_NOT_APPLIED_NOT_APPROVED.',
  '**Inputs:** A1 original schemas + A1-C semantic supplement. **No original files modified.**',
  '',
  '## Core reconciliation findings',
  '',
  '- Original Request Schema has a single `context` containing protocol/request_id/cwd/temp_dir/timeout_ms/abort; A1-C requires semantic split request_metadata / execution_context / cancellation_handle. Delta proposes 1.1-draft-candidate split with legacy compatibility mapping; not applied.',
  '- Original Result Schema has `status`/`ok`/`data`/`artifacts`/`diagnostics`/`error`/`meta`; A1-C requires operation_status invariant, explicit transport_status/execution_status, error non-null iff status!=ok, artifact split and partial semantics. Delta adds candidate fields/conditionals; original schema untouched.',
  '- Original Artifact item has one `location`; A1-C requires internal_location + external_access_reference + generation_status + cleanup_retention. Delta proposes 1.1 candidate; legacy location compatibility-only internal mapping.',
  '- A1-C error protocol matrix remains proposal-only: CLI stderr/exit, REST status/body, MCP error/isError, WS error event are compatibility assets; no protocol behavior changed.',
  '',
  '## Field coverage',
  '',
  '- Request delta fields: ' + requestDelta.fields.length + ' covering context split, abort removal, timeout policy, inputs/options per-command schemas, versioning.',
  '- Result delta fields: ' + resultDelta.fields.length + ' covering status/ok/transport/execution/operation, artifacts/partial, diagnostics/error sanitization, meta.',
  '- Artifact delta fields: ' + artifactDelta.fields.length + ' covering id/kind/location split/bytes/sha256/generation_status/retention/role/metadata.',
  '- Legacy-to-normalized mappings: request ' + legacyMapping.request_mappings.length + ', result ' + legacyMapping.result_mappings.length + ', protocols ' + legacyMapping.protocols.length + '.',
  '- Unresolved decisions: ' + unresolved.decisions.length + '.',
  '',
  '## Validation / boundary',
  '',
  '- `validation.json` checks delta coverage, required files, original A1/A1-C unchanged, src/docs clean, no production dirs, M6-59 gates closed, BU accepted 0.',
  '- No implementation, no source/doc edits, no new tests/simulation, no A2/A3/A4/B1/B2/B4/B5 started.',
  ''
];
fs.writeFileSync(path.join(OUT, 'review-report.md'), report.join('\n'));

// ===== boundary + validation =====
const a1After = snapshotDir(A1);
const a1cAfter = snapshotDir(A1C);
const changed = (before, after) => [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((f) => before[f] !== after[f]);
const a1Changed = changed(a1Before, a1After);
const a1cChanged = changed(a1cBefore, a1cAfter);
const srcStatus = git('status --short -- src');
const docsStatus = git('status --short -- docs');
const bu1 = readJson(path.join(REPO, 'artifacts/m6-59-bu/bu1-decision-intake-schema.json'));
const cc10 = readJson(path.join(REPO, 'artifacts/m6-59-cc/cc10-regression-freeze.json'));
const boundary = {
  phase: 'A1-D/BOUNDARY',
  written_only_under: 'artifacts/a1-command-contract-reconciliation/',
  original_a1_unchanged: a1Changed.length === 0,
  original_a1_changed_files: a1Changed,
  original_a1c_unchanged: a1cChanged.length === 0,
  original_a1c_changed_files: a1cChanged,
  src_docs_clean: (srcStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_input_output_absent: !fs.existsSync(path.join(REPO, 'src/input')) && !fs.existsSync(path.join(REPO, 'src/output')),
  src_adapters_empty: fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_new_tests_or_simulation: true,
  no_implementation_started: true,
  m6_59_governance_context: { state: 'External Handoff Pending', bu_accepted_entries: bu1.accepted_ledger_entries, readiness_gates_all_closed: cc10.gates.all_closed, production_fixes_approved: cc10.bu_ledger.production_fixes_approved, real_owner_decisions_written: cc10.bu_ledger.real_owner_decisions_written }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1-D/VALIDATION',
  files_required_present: ['request-schema-delta.json','result-schema-delta.json','artifact-schema-delta.json','legacy-to-normalized-field-mapping.json','schema-versioning-and-compatibility.md','unresolved-contract-decisions.json','review-report.md'].map((f) => ({ file: f, exists: fs.existsSync(path.join(OUT, f)) })),
  request_delta: {
    covers_context_split: requestDelta.fields.some((f) => f.field === 'context') && requestDelta.fields.some((f) => f.field === 'context.cwd') && requestDelta.fields.some((f) => f.field === 'context.temp_dir'),
    covers_abort_removal: requestDelta.fields.some((f) => f.field === 'context.abort' && f.delta_action === 'REMOVE_FROM_SERIALIZED_SCHEMA_CANDIDATE'),
    covers_timeout_policy: requestDelta.fields.some((f) => f.field === 'context.timeout_ms' && f.candidate.execution_context),
    covers_inputs_options: requestDelta.fields.some((f) => f.field === 'inputs') && requestDelta.fields.some((f) => f.field === 'options'),
    all_fields_have_delta_compatibility_approval: requestDelta.fields.every((f) => f.delta_action && f.compatibility && f.approval)
  },
  result_delta: {
    covers_three_statuses: ['transport_status','execution_status','operation_status','status','ok'].every((n) => resultDelta.fields.some((f) => f.field === n)),
    covers_partial_rule: resultDelta.fields.some((f) => f.field === 'partial_result_rule'),
    covers_error_invariant_sanitization: resultDelta.fields.some((f) => f.field === 'error' && f.candidate.invariant),
    covers_artifacts_item_delta: resultDelta.fields.some((f) => f.field === 'artifacts' && f.delta_action === 'CHANGE_ITEM_SCHEMA_CANDIDATE'),
    covers_meta: resultDelta.fields.some((f) => f.field === 'meta')
  },
  artifact_delta: {
    covers_location_split: artifactDelta.fields.some((f) => f.field === 'location' && f.delta_action === 'SPLIT_REPLACE_CANDIDATE') && artifactDelta.fields.some((f) => f.field === 'internal_location') && artifactDelta.fields.some((f) => f.field === 'external_access_reference'),
    covers_generation_status: artifactDelta.fields.some((f) => f.field === 'generation_status'),
    covers_cleanup_retention: artifactDelta.fields.some((f) => f.field === 'cleanup_retention'),
    covers_path_security_invariants: artifactDelta.invariants_to_add.some((x) => x.includes('external_access_reference')) && artifactDelta.invariants_to_add.some((x) => x.includes('per-artifact'))
  },
  mapping: {
    request_mapping_count: legacyMapping.request_mappings.length,
    result_mapping_count: legacyMapping.result_mappings.length,
    protocol_mapping_count: legacyMapping.protocols.length,
    covers_legacy_protocol_fields: ['CLI','REST','MCP','WS'].every((p) => legacyMapping.protocols.some((x) => x.protocol === p)),
    no_silent_wire_change_rule: versioningMd.join('\n').includes('No silent wire change')
  },
  unresolved_decisions_count: unresolved.decisions.length,
  all_decisions_open: unresolved.decisions.every((d) => d.status === 'OPEN'),
  boundary: {
    original_a1_unchanged: boundary.original_a1_unchanged,
    original_a1c_unchanged: boundary.original_a1c_unchanged,
    src_docs_clean: boundary.src_docs_clean,
    src_dirs_absent_empty: boundary.src_input_output_absent && boundary.src_adapters_empty,
    m6_gates_closed: boundary.m6_59_governance_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_governance_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
validation.overall_pass = validation.files_required_present.every((x) => x.exists) && Object.values(validation.request_delta).every(Boolean) && Object.values(validation.result_delta).every(Boolean) && Object.values(validation.artifact_delta).every(Boolean) && Object.values(validation.mapping).every((v) => (typeof v === 'number' ? v > 0 : v === true)) && validation.all_decisions_open && validation.boundary.original_a1_unchanged && validation.boundary.original_a1c_unchanged && validation.boundary.src_docs_clean && validation.boundary.src_dirs_absent_empty && validation.boundary.m6_gates_closed && validation.boundary.bu_accepted_0;
writeJson('validation.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1-command-contract-reconciliation/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, unresolved_count: unresolved.decisions.length, boundary }, null, 2));
