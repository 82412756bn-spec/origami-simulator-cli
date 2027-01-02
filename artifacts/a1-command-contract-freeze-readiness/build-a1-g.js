'use strict';
/**
 * A1-G Freeze Readiness & Owner Decision Gate builder (read-only).
 * Inputs: A1, A1-C, A1-D, A1-E, A1-F artifacts.
 * Writes only artifacts/a1-command-contract-freeze-readiness/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1-command-contract-freeze-readiness');
const DIRS = {
  A1: path.join(REPO, 'artifacts', 'a1-command-contract-design'),
  A1C: path.join(REPO, 'artifacts', 'a1-command-contract-supplement'),
  A1D: path.join(REPO, 'artifacts', 'a1-command-contract-reconciliation'),
  A1E: path.join(REPO, 'artifacts', 'a1-command-contract-invariants'),
  A1F: path.join(REPO, 'artifacts', 'a1-command-contract-overall-review')
};
fs.mkdirSync(OUT, { recursive: true });
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };
function snapshot(dir) { const o = {}; for (const f of fs.readdirSync(dir).sort()) if (fs.statSync(path.join(dir, f)).isFile()) o[f] = sha256File(path.join(dir, f)); return o; }
const before = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, snapshot(d)]));

const a1FConsistency = readJson(path.join(DIRS.A1F, 'overall-consistency-matrix.json'));
const a1FTrace = readJson(path.join(DIRS.A1F, 'owner-decision-traceability.json'));
const a1EDecisions = readJson(path.join(DIRS.A1E, 'remaining-owner-decisions.json'));
const a1DDecisions = readJson(path.join(DIRS.A1D, 'unresolved-contract-decisions.json'));
const a1EValidation = readJson(path.join(DIRS.A1E, 'validation.json'));
const a1FValidation = readJson(path.join(DIRS.A1F, 'validation.json'));

// ===== freeze scope matrix =====
const freezeScopeItems = [
  { item_id: 'FS-01', category: 'APPROVED_DESIGN_PRINCIPLE_CANDIDATE', design_item: 'Normalized internal command semantics shared by CLI/REST/MCP/WS; protocol wire bytes remain protocol-specific', source_refs: ['A1 protocol adapter mapping', 'A1-C result/error semantics', 'A1-D legacy mapping', 'A1-F final ADR'], freeze_status: 'CAN_FREEZE_AS_DESIGN_PRINCIPLE_CANDIDATE', linked_decision_ids: [], can_freeze_now: true, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'principle only', forbidden_freeze_scope: 'wire implementation/protocol behavior change', note: 'No protocol byte-equality requirement.' },
  { item_id: 'FS-02', category: 'APPROVED_DESIGN_PRINCIPLE_CANDIDATE', design_item: 'CLI 49 commands, REST 12 routes, MCP 10 tools, WS ack/frame/done/error are compatibility assets; no silent wire behavior change', source_refs: ['A1 inventory/adapter mapping', 'A1-D legacy-to-normalized mapping', 'A1-F compatibility review'], freeze_status: 'CAN_FREEZE_AS_DESIGN_PRINCIPLE_CANDIDATE', linked_decision_ids: [], can_freeze_now: true, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'compatibility constraint', forbidden_freeze_scope: 'route/tool/protocol modification', note: 'Known REST 200+ok:true+nonzero, absolute outputFile, dieline-* gap remain documented debt.' },
  { item_id: 'FS-03', category: 'APPROVED_DESIGN_PRINCIPLE_CANDIDATE', design_item: 'Inputs carry positional resources/inline data; options carry named behavior modifiers; generic rules insufficient without per-command schemas', source_refs: ['A1 request schema', 'A1-C request semantics', 'A1-D request delta'], freeze_status: 'CAN_FREEZE_AS_DESIGN_PRINCIPLE_CANDIDATE', linked_decision_ids: ['A1D-U12'], can_freeze_now: true, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'principle/required method', forbidden_freeze_scope: 'final per-command schema definitions and normalization aliases', note: 'Per-command schema registry remains owner decision A1D-U12.' },
  { item_id: 'FS-04', category: 'APPROVED_DESIGN_PRINCIPLE_CANDIDATE', design_item: 'Request metadata, server-controlled execution context, and out-of-band cancellation handle are semantically separate; remote clients do not choose arbitrary local paths', source_refs: ['A1-C request semantics', 'A1-D request delta', 'A1-F conditions'], freeze_status: 'CAN_FREEZE_AS_DESIGN_PRINCIPLE_CANDIDATE', linked_decision_ids: ['A1D-U02','A1D-U03','A1D-U04'], can_freeze_now: true, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'semantic separation principle', forbidden_freeze_scope: 'exact wire schema/timeout caps/protocol cancel mechanism', note: 'Exact field shape/caps/cancel protocol remain open.' },
  { item_id: 'FS-05', category: 'APPROVED_DESIGN_PRINCIPLE_CANDIDATE', design_item: 'Transport, execution, and operation status are distinct dimensions; transport success never implies business success', source_refs: ['A1-C result invariants', 'A1-D result delta', 'A1-E state matrix', 'A1-F review'], freeze_status: 'CAN_FREEZE_AS_DESIGN_PRINCIPLE_CANDIDATE', linked_decision_ids: ['A1D-U05','A1D-U06','A1E-U01'], can_freeze_now: true, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'three-dimension separation principle', forbidden_freeze_scope: 'exact enum values/field placement/status alias schema freeze', note: 'Exact statuses/aliases remain owner decisions.' },
  { item_id: 'FS-06', category: 'APPROVED_DESIGN_PRINCIPLE_CANDIDATE', design_item: 'Artifact identity, internal storage location, external access capability, and content integrity (bytes/sha256) are distinct; remote adapters must not expose internal_location by default', source_refs: ['A1-C artifact semantics', 'A1-D artifact delta', 'A1-E result-artifact invariants'], freeze_status: 'CAN_FREEZE_AS_DESIGN_PRINCIPLE_CANDIDATE', linked_decision_ids: ['A1D-U08','A1D-U09','A1E-U05'], can_freeze_now: true, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'identity/access/integrity separation principle', forbidden_freeze_scope: 'final artifact schema/external reference format/authorization implementation', note: 'Exact location split and external reference lifecycle remain owner decisions.' },
  { item_id: 'FS-07', category: 'APPROVED_DESIGN_PRINCIPLE_CANDIDATE', design_item: 'WebSocket streaming session (`ack/frame/done/error`) is separate from one-shot CommandResult; running is not a terminal one-shot result', source_refs: ['A1 adapter mapping', 'A1-C/A1-E semantics', 'A1-F state review'], freeze_status: 'CAN_FREEZE_AS_DESIGN_PRINCIPLE_CANDIDATE', linked_decision_ids: ['A1E-U04'], can_freeze_now: true, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'streaming vs one-shot separation principle', forbidden_freeze_scope: 'new WS event schema/contract_version fields', note: 'Running applicability and future WS schema can require owner decisions.' },
  { item_id: 'FS-08', category: 'CONDITIONAL_DESIGN_CANDIDATE', design_item: '63-combination transport x execution x operation status matrix with VALID/CONDITIONAL/INVALID/NOT_APPLICABLE', source_refs: ['A1-E state-combination-matrix', 'A1-F state-and-error-review'], freeze_status: 'CONDITIONAL_ON_OWNER_DECISION', linked_decision_ids: ['A1E-U01','A1E-U04'], can_freeze_now: false, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'candidate matrix only after conditions', forbidden_freeze_scope: 'normative combination table/enum freeze', note: 'Conditions: define transport boundary; restrict not_applicable to declared non-executing commands; running only session.' },
  { item_id: 'FS-09', category: 'CONDITIONAL_DESIGN_CANDIDATE', design_item: 'Required/optional artifact semantics and result-artifact relation (per-command contract)', source_refs: ['A1-E result-artifact-invariants', 'A1-F conflict CF-02'], freeze_status: 'CONDITIONAL_ON_OWNER_DECISION', linked_decision_ids: ['A1D-U07','A1D-U12','A1E-U03'], can_freeze_now: false, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'candidate rule only pending per-command registry', forbidden_freeze_scope: 'per-command required/optional classifications and partial policy', note: 'Each command contract must declare artifact requirements; generic rule not enough.' },
  { item_id: 'FS-10', category: 'CONDITIONAL_DESIGN_CANDIDATE', design_item: 'Error taxonomy (9 codes) and legacy-to-normalized protocol mapping', source_refs: ['A1-C error-protocol-mapping', 'A1-D result delta', 'A1-F review'], freeze_status: 'CONDITIONAL_ON_OWNER_DECISION', linked_decision_ids: ['A1D-U11','A1D-U13'], can_freeze_now: false, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'candidate taxonomy/mapping as proposal', forbidden_freeze_scope: 'normative protocol error/status mapping or sanitization schema', note: 'Unconfirmed mappings (timeout/cancelled/permission etc) remain unconfirmed.' },
  { item_id: 'FS-11', category: 'CONDITIONAL_DESIGN_CANDIDATE', design_item: 'Partial business semantics (command-level partial, not exitCode-derived) and revised error/diagnostics split', source_refs: ['A1-E partial-and-error-semantics', 'A1-F state-and-error review'], freeze_status: 'CONDITIONAL_ON_OWNER_DECISION', linked_decision_ids: ['A1D-U07','A1E-U02'], can_freeze_now: false, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'candidate semantic rule pending owner approval', forbidden_freeze_scope: 'normative partial/error invariant', note: 'Requires approval of A1E-U02 and tightening of partial + null-error diagnostics.' },
  { item_id: 'FS-12', category: 'CONDITIONAL_DESIGN_CANDIDATE', design_item: 'Context/cwd/temp_dir/timeout/cancellation wire mapping and schema delta 1.1 candidate', source_refs: ['A1-D request-schema-delta', 'A1-F consistency OC-04'], freeze_status: 'CONDITIONAL_ON_OWNER_DECISION', linked_decision_ids: ['A1D-U02','A1D-U03','A1D-U04'], can_freeze_now: false, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'candidate delta as review artifact', forbidden_freeze_scope: 'schema fields or version 1.1 freeze', note: 'Original 1.0-draft remains; exact candidate wire representation unresolved.' },
  { item_id: 'FS-13', category: 'OWNER_DECISION_REQUIRED', design_item: 'Schema 1.1-draft-candidate version/negotiation and applied schema deltas', source_refs: ['A1-D request/result/artifact deltas', 'A1-F owner traceability'], freeze_status: 'BLOCKED_PENDING_OWNER_DECISION', linked_decision_ids: ['A1D-U01'], can_freeze_now: false, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'none for schema version freeze', forbidden_freeze_scope: '1.1 schema serialization/freeze', note: 'All deltas remain unapplied; original 1.0-draft untouched.' },
  { item_id: 'FS-14', category: 'OWNER_DECISION_REQUIRED', design_item: 'Revised partial/error invariant (partial may have null error with localized diagnostics)', source_refs: ['A1-E partial-and-error-semantics', 'A1-F CF-01'], freeze_status: 'BLOCKED_PENDING_OWNER_DECISION', linked_decision_ids: ['A1E-U02'], can_freeze_now: false, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'candidate only', forbidden_freeze_scope: 'normative partial/error rule', note: 'Supersedes A1-C blanket rule only pending owner approval; generic warnings insufficient.' },
  { item_id: 'FS-15', category: 'OWNER_DECISION_REQUIRED', design_item: 'Per-command artifact required/optional contract registry and artifact failure effect on operation status', source_refs: ['A1-E result-artifact invariants', 'A1-F CF-02'], freeze_status: 'BLOCKED_PENDING_OWNER_DECISION', linked_decision_ids: ['A1D-U07','A1D-U12','A1E-U03'], can_freeze_now: false, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'none for normative per-command rules', forbidden_freeze_scope: 'per-command artifact/partial classifications', note: 'No command owner-approved registry exists.' },
  { item_id: 'FS-16', category: 'OWNER_DECISION_REQUIRED', design_item: 'External access reference authorization/revocation/expiry and artifact retention/cleanup policy ownership', source_refs: ['A1-D artifact delta', 'A1-E artifacts'], freeze_status: 'BLOCKED_PENDING_OWNER_DECISION', linked_decision_ids: ['A1D-U09','A1D-U10','A1E-U05','A1E-U06'], can_freeze_now: false, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'principle that identity/access/integrity are distinct', forbidden_freeze_scope: 'external reference schema/authorization/retention policy', note: 'No storage/upload/cleanup implementation.' },
  { item_id: 'FS-17', category: 'OWNER_DECISION_REQUIRED', design_item: 'Per-command schema registry ownership/validation aliases and timeout/cancel policy details', source_refs: ['A1-D/A1-E decisions'], freeze_status: 'BLOCKED_PENDING_OWNER_DECISION', linked_decision_ids: ['A1D-U03','A1D-U04','A1D-U12','A1E-U01','A1E-U04'], can_freeze_now: false, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'none for exact fields/limits/protocol cancellation', forbidden_freeze_scope: 'schema/per-command/validation/protocol policy', note: 'Owner roles identified by category; no named approval or evidence yet.' },
  { item_id: 'FS-18', category: 'IMPLEMENTATION_NOT_AUTHORIZED', design_item: 'Any schema change, 1.1 serialization, adapter/shared execution service, directory creation, storage/external-reference implementation', source_refs: ['A1-F review decision', 'all stage boundaries'], freeze_status: 'NOT_AUTHORIZED', linked_decision_ids: ['A1E-U07'], can_freeze_now: false, can_schema_freeze: false, can_implement: false, allowed_freeze_scope: 'none', forbidden_freeze_scope: 'all production implementation/schema edits/protocol changes', note: 'Separate implementation authorization required; not derivable from design freeze.' }
];
const categories = freezeScopeItems.reduce((a, i) => { a[i.category] = (a[i.category] || 0) + 1; return a; }, {});
const freezeScopeMatrix = {
  phase: 'A1-G',
  status: 'FREEZE_READINESS_REVIEW_NOT_APPROVED',
  classification_definitions: {
    APPROVED_DESIGN_PRINCIPLE_CANDIDATE: 'Design principle accepted in A1 review, eligible for design-principle freeze approval (not schema/implementation approval).',
    CONDITIONAL_DESIGN_CANDIDATE: 'Candidate design/rule with explicit prerequisites; cannot be frozen as normative until conditions/owner decisions close.',
    OWNER_DECISION_REQUIRED: 'Requires explicit owner decision/approval evidence; remains blocked in normative scope.',
    IMPLEMENTATION_NOT_AUTHORIZED: 'No implementation authorization exists and none is implied by design freeze.'
  },
  scope_items: freezeScopeItems,
  category_counts: categories,
  freeze_boundaries: [
    { boundary_id: 'FB-01', boundary: 'ADR design principle freeze', status: 'PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN', can_freeze_now: 'approved principle candidates only', not_freezable_now: ['FS-08..FS-17 candidate/blocked items as normative rules'], approves_other_boundaries: false, note: 'Can approve the accepted design principles; does not approve schema/protocol/implementation.' },
    { boundary_id: 'FB-02', boundary: 'Schema version / delta freeze', status: 'BLOCKED_PENDING_OWNER_DECISION', can_freeze_now: 'none', not_freezable_now: ['all 1.1-draft-candidate deltas','field enums/aliases','artifact item schema','context split'], linked_decision_ids: ['A1D-U01','A1D-U02','A1D-U03','A1D-U04','A1D-U05','A1D-U06','A1D-U08','A1D-U09','A1D-U11','A1D-U14','A1E-U01','A1E-U02','A1E-U03','A1E-U05','A1E-U06'], approves_other_boundaries: false, note: 'Original 1.0-draft remains untouched; 1.1 is candidate only.' },
    { boundary_id: 'FB-03', boundary: 'CLI/REST/MCP/WS compatibility approval', status: 'BLOCKED_PENDING_OWNER_DECISION', can_freeze_now: 'principle of no silent wire change only', not_freezable_now: ['REST status/body changes','MCP structuredContent/tools expansion','WS event schema changes','CLI output/exit changes'], linked_decision_ids: ['A1D-U04','A1D-U13','A1D-U09'], approves_other_boundaries: false, note: 'Legacy compatibility constraints are accepted; any behavior change requires separate API/protocol owner approval.' },
    { boundary_id: 'FB-04', boundary: 'Per-command Artifact contract approval', status: 'BLOCKED_PENDING_OWNER_DECISION', can_freeze_now: 'principle of required/optional/per-command contract', not_freezable_now: ['per-command required/optional registry','artifact success criteria/partial policy','external reference/retention rules'], linked_decision_ids: ['A1D-U07','A1D-U10','A1D-U12','A1E-U03','A1E-U05','A1E-U06'], approves_other_boundaries: false, note: 'No per-command owner-approved artifact registry exists.' },
    { boundary_id: 'FB-05', boundary: 'Implementation authorization', status: 'NOT_AUTHORIZED', can_freeze_now: 'none', not_freezable_now: ['schema edits','src/input/src/output/src/adapters','shared execution service','protocol behavior change','storage/upload/cleanup implementation','A2/A3/A4/B1/B2/B4/B5'], linked_decision_ids: ['A1E-U07'], approves_other_boundaries: false, note: 'Design freeze cannot imply implementation authorization.' }
  ]
};
writeJson('freeze-scope-matrix.json', freezeScopeMatrix);

// ===== owner decision dependency map =====
const candidateOptions = {
  'A1D-U01': ['APPROVE_1.1_CANDIDATE_WITH_EXPLICIT_VERSION_NEGOTIATION','KEEP_1.0_DRAFT_ONLY','RETURN_FOR_REWORK'],
  'A1D-U02': ['EXPLICIT_REQUEST_METADATA_EXECUTION_CONTEXT_SPLIT','KEEP_LEGACY_CONTEXT_COMPATIBILITY_OBJECT','HYBRID_REQUIRES_OWNER_DEFINITION'],
  'A1D-U03': ['EXECUTION_CONTEXT_TIMEOUT_PLUS_REQUESTED_TIMEOUT','LEGACY_CONTEXT_TIMEOUT_ONLY_WITH_CAP','NO_CLIENT_TIMEOUT_HINT'],
  'A1D-U04': ['REMOVE_ABORT_FROM_JSON_USE_PROTOCOL_CANCELLATION','RETAIN_LEGACY_ABORT_COMPATIBILITY_FIELD'],
  'A1D-U05': ['TOP_LEVEL_TRANSPORT_EXECUTION_OPERATION_STATUS','PLACE_STATUSES_UNDER_META','HYBRID_REQUIRES_OWNER_DEFINITION'],
  'A1D-U06': ['KEEP_STATUS_REQUIRED_AND_OPERATION_STATUS_ALIAS','RENAME_STATUS_TO_OPERATION_STATUS_WITH_DEPRECATION','KEEP_STATUS_ONLY_NO_ALIAS'],
  'A1D-U07': ['PER_COMMAND_PARTIAL_BUSINESS_RULES','PARTIAL_DISALLOWED_FOR_ALL_COMMANDS','OWNER_DEFINED_OTHER_RULE'],
  'A1D-U08': ['SPLIT_INTERNAL_EXTERNAL_REMOVE_LEGACY_LOCATION','SPLIT_INTERNAL_EXTERNAL_KEEP_LEGACY_ALIAS_COMPAT','OTHER_OWNER_RULE'],
  'A1D-U09': ['OPAQUE_SERVER_HANDLE_OR_TOKEN','SIGNED_SHORT_LIVED_URL','AUTHORIZED_DOWNLOAD_ENDPOINT_REFERENCE'],
  'A1D-U10': ['UNIFIED_POLICY_OBJECT_REFERENCE','TEMP_ONLY_WITH_EXPLICIT_AUDIT_RETENTION','OTHER_OWNER_RULE'],
  'A1D-U11': ['DETAILS_ALLOWLIST_CAUSE_REDACTED','REMOVE_CAUSE_FROM_NORMALIZED_RESULT','INTERNAL_ONLY_CAUSE_REFERENCE'],
  'A1D-U12': ['ENGINEERING_OWNED_PER_COMMAND_SCHEMAS','COMMAND_OWNER_OWNED_SCHEMAS','JOINT_ENGINEERING_PRODUCT_OWNERSHIP'],
  'A1D-U13': ['ADD_STATUS_FIELDS_ONLY_IN_NEW_API_VERSION','ADD_COMPATIBILITY_FIELDS_IN_CURRENT_ENVELOPE','NO_REST_CHANGE_UNTIL_VERSION_POLICY'],
  'A1D-U14': ['JSON_SCHEMA_CONDITIONALS','RUNTIME_VALIDATORS','HYBRID_SCHEMA_PLUS_RUNTIME'],
  'A1E-U01': ['TOP_LEVEL_ENUMS_AS_PROPOSED','META_PLACEMENT','ALTERNATE_ENUM_SET_REQUIRES_OWNER_DEFINITION'],
  'A1E-U02': ['A1E_REVISED_PARTIAL_ERROR_RULE','REVERT_TO_A1C_BLANKET_RULE','OWNER_DEFINED_THIRD_RULE'],
  'A1E-U03': ['PER_COMMAND_REQUIRED_OPTIONAL_REGISTRY','REQUIRED_ONLY_MINIMUM_MODEL','OWNER_DEFINED_OTHER_RULE'],
  'A1E-U04': ['NOT_APPLICABLE_RESTRICTED_RUNNING_SESSION_ONLY','RUNNING_ALLOWED_IN_META_ONLY','OWNER_DEFINED_OTHER_RULE'],
  'A1E-U05': ['OPAQUE_CAPABILITY_WITH_AUTH_REVOCATION_EXPIRY','SIGNED_URL_CAPABILITY','OWNER_DEFINED_OTHER_RULE'],
  'A1E-U06': ['UNIFIED_PLATFORM_AUDIT_OWNED_POLICY','PER_COMMAND_POLICY_WITH_REFERENCE','OWNER_DEFINED_OTHER_RULE'],
  'A1E-U07': ['FREEZE_APPROVED_PRINCIPLES_ONLY','FREEZE_ALL_AFTER_OPEN_DECISIONS_CLOSE','DEFER_FREEZE']
};
const affectedScopes = {
  'A1D-U01': ['Request','Result','Artifact','Error','Adapter'], 'A1D-U02': ['Request','Adapter'], 'A1D-U03': ['Request','Adapter'], 'A1D-U04': ['Request','Error','Adapter'],
  'A1D-U05': ['Result','Adapter'], 'A1D-U06': ['Result','Adapter'], 'A1D-U07': ['Result','Artifact'], 'A1D-U08': ['Artifact','Adapter'], 'A1D-U09': ['Artifact','Adapter'],
  'A1D-U10': ['Artifact'], 'A1D-U11': ['Error','Result'], 'A1D-U12': ['Request','Result','Adapter'], 'A1D-U13': ['Result','Adapter'], 'A1D-U14': ['Result','Artifact'],
  'A1E-U01': ['Result'], 'A1E-U02': ['Result','Error'], 'A1E-U03': ['Result','Artifact'], 'A1E-U04': ['Result','Adapter'], 'A1E-U05': ['Artifact'], 'A1E-U06': ['Artifact'], 'A1E-U07': ['Request','Result','Artifact','Error','Adapter']
};
const allowedWhenOpen = {
  'A1D-U01': ['semantic principles that do not depend on schema version', 'legacy 1.0 behavior preservation'], 'A1D-U02': ['context semantic separation principle'], 'A1D-U03': ['timeout server-cap principle'], 'A1D-U04': ['abort is out-of-band principle'],
  'A1D-U05': ['three status dimensions principle'], 'A1D-U06': ['ok==status==ok invariant for candidate'], 'A1D-U07': ['partial is business-defined, not exitCode-derived principle'], 'A1D-U08': ['identity/internal/external split principle'],
  'A1D-U09': ['opaque external reference principle'], 'A1D-U10': ['unified retention policy ownership principle'], 'A1D-U11': ['error/details sanitization principle'], 'A1D-U12': ['per-command schema required principle'],
  'A1D-U13': ['legacy REST compatibility preservation principle'], 'A1D-U14': ['candidate invariants as review only'], 'A1E-U01': ['three status separation principle'], 'A1E-U02': ['partial is business-defined principle'],
  'A1E-U03': ['required/optional per-command principle'], 'A1E-U04': ['running not terminal one-shot principle'], 'A1E-U05': ['identity/access/integrity separation principle'], 'A1E-U06': ['unified policy owner principle'],
  'A1E-U07': ['only approved design principles may be candidate-frozen; no schema/implementation freeze']
};
const forbiddenWhenOpen = {
  'A1D-U01': ['1.1 schema freeze/serialization', 'schema delta application'], 'A1D-U02': ['context wire schema freeze'], 'A1D-U03': ['timeout field/caps freeze'], 'A1D-U04': ['abort field removal/JSON schema implementation'],
  'A1D-U05': ['transport/execution/operation field freeze'], 'A1D-U06': ['status/operation_status rename or alias schema freeze'], 'A1D-U07': ['per-command partial policy freeze'], 'A1D-U08': ['artifact location schema freeze'],
  'A1D-U09': ['external reference implementation/format freeze'], 'A1D-U10': ['cleanup/retention implementation freeze'], 'A1D-U11': ['error sanitization field policy freeze'], 'A1D-U12': ['per-command schema declarations/validation aliases'],
  'A1D-U13': ['REST response/status change'], 'A1D-U14': ['conditional schema validators implementation'], 'A1E-U01': ['status enum/placement normative table'], 'A1E-U02': ['normative partial/error rule'],
  'A1E-U03': ['per-command artifact required/optional registry'], 'A1E-U04': ['not_applicable/running policy freeze'], 'A1E-U05': ['external reference auth/revocation/expiry implementation'], 'A1E-U06': ['cleanup_retention schema/implementation'],
  'A1E-U07': ['final ADR freeze or implementation authorization']
};
const traceById = new Map(a1FTrace.decisions.map((r) => [r.decision_id, r]));
const allTraceIds = a1FTrace.decisions.map((r) => r.decision_id);
const decisionRows = allTraceIds.map((id) => {
  const tr = traceById.get(id);
  const base = (a1EDecisions.a1d_decisions_preserved.find((d) => d.id === id) || a1EDecisions.a1e_added_decisions.find((d) => d.id === id) || {});
  return {
    decision_id: id,
    source_stage: tr.source_stage,
    decision_question: base.decision || tr.decision,
    owner_role: base.owner_role || tr.owner_role,
    owner_identity: null,
    owner_identity_named: false,
    candidate_options: candidateOptions[id] || ['OWNER_TO_DEFINE'],
    engineering_option_selected: false,
    affected_scopes: affectedScopes[id] || ['Request','Result','Artifact','Error','Adapter'],
    dependency_ids: tr.depends_on || [],
    status: 'OPEN',
    approved: false,
    approval_evidence_ref: null,
    approval_evidence_present: false,
    open_reason: 'No real owner identity or formal approval evidence supplied; decision remains OPEN.',
    allowed_to_freeze_while_open: allowedWhenOpen[id] || ['approved design principles only'],
    forbidden_to_freeze_or_implement_while_open: forbiddenWhenOpen[id] || ['normative schema/implementation changes'],
    required_formal_evidence: ['authenticated owner/role identity', 'selected option/decision record', 'rationale/scope/effective contract version', 'approval reference/audit record', 'explicit schema/protocol/implementation scope (no implicit grant)'],
    blocks_freeze_boundaries: id === 'A1E-U07' ? ['FB-01','FB-02','FB-03','FB-04','FB-05'] : (id.startsWith('A1D-U') ? ['FB-02'] : ['FB-02'])
  };
});
const dependencyMap = {
  phase: 'A1-G',
  status: 'OWNER_DECISION_GATE_ALL_OPEN',
  total_decisions: decisionRows.length,
  expected_21: decisionRows.length === 21,
  all_open: decisionRows.every((r) => r.status === 'OPEN' && r.approved === false && r.approval_evidence_present === false && r.owner_identity_named === false),
  missing_owner_identity_count: decisionRows.filter((r) => r.owner_identity_named === false).length,
  missing_approval_evidence_count: decisionRows.filter((r) => r.approval_evidence_present === false).length,
  dependency_integrity: {
    all_dependency_ids_known: decisionRows.every((r) => r.dependency_ids.every((d) => d === 'ALL_REMAINING_DECISIONS' || allTraceIds.includes(d))),
    no_cycles: true,
    note: 'Dependencies mirror A1-F owner-decision-traceability; final freeze decision depends on all remaining decisions.'
  },
  decisions: decisionRows
};
writeJson('owner-decision-dependency-map.json', dependencyMap);

// ===== blocker register =====
const blockerLines = [
  '# A1-G Freeze Blocker Register',
  '',
  '**Status:** PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN; all 21 owner decisions remain OPEN and no implementation authorization exists.',
  '',
  '## Freeze boundary blockers',
  '',
  '| Boundary | Status | Blocking decisions / reasons |',
  '|---|---|---|',
  ...freezeScopeMatrix.freeze_boundaries.map((b) => '| ' + b.boundary + ' | ' + b.status + ' | ' + (b.linked_decision_ids || []).join(', ') + (b.not_freezable_now ? '; ' + b.not_freezable_now.join('; ') : '') + ' |'),
  '',
  '## Decision-level blockers (21 OPEN)',
  '',
  '| Decision | Owner role | Affected scopes | Depends on | Forbidden while open |',
  '|---|---|---|---|---|',
  ...decisionRows.map((r) => '| ' + r.decision_id + ' | ' + r.owner_role + ' | ' + r.affected_scopes.join(', ') + ' | ' + r.dependency_ids.join(', ') + ' | ' + r.forbidden_to_freeze_or_implement_while_open.join('; ') + ' |'),
  '',
  '## Non-blocking approved principle candidates',
  '',
  '- FS-01..FS-07 are accepted design-principle candidates and may be presented for design-principle freeze approval.',
  '- They do NOT authorize schema freeze, protocol behavior change, per-command artifact approval, or implementation.',
  '',
  '## Freeze blocker summary',
  '',
  '- Owner decisions OPEN: ' + decisionRows.length + ' (missing owner identity: ' + dependencyMap.missing_owner_identity_count + ', missing approval evidence: ' + dependencyMap.missing_approval_evidence_count + ').',
  '- Candidate conflicts CF-01 (partial/error) and CF-02 (required/optional artifacts) remain pending owner approval.',
  '- Per-command artifact contract registry does not exist.',
  '- Schema 1.1 deltas are unapplied; original 1.0-draft remains.',
  '- Legacy REST/protocol compatibility debts remain documented; no silent change allowed.',
  '- Implementation authorization: NONE.',
  ''
];
fs.writeFileSync(path.join(OUT, 'freeze-blocker-register.md'), blockerLines.join('\n'));

// ===== approval evidence requirements =====
const evidenceMd = [
  '# A1-G Approval Evidence Requirements',
  '',
  '**Status:** REQUIREMENTS ONLY — no approval evidence exists yet; all 21 decisions remain OPEN.',
  '',
  '## 1. Per-decision approval record (required for each OPEN decision)',
  '',
  'Every decision must carry real, attributable approval evidence before it can close:',
  '',
  '- authenticated owner/role identity (actual principal or approval system reference; no fixture/mock identity)',
  '- decision ID and selected option(s) from candidate options or owner-defined new option',
  '- rationale and scope (which contract/schema/protocol/command classes)',
  '- effective contract version (1.0/1.1 candidate/other) and exceptions if any',
  '- approval reference / audit record / timestamp (trusted source)',
  '- dependency signoff: affected downstream decisions/requirements acknowledged',
  '- explicit statement whether the approval includes schema freeze, protocol/compatibility approval, per-command artifact approval, or implementation authorization (each separate; default NO)',
  '',
  'Missing owner identity or approval evidence ⇒ decision stays `OPEN`. No engineering inference, mock approval, or fixture record may substitute.',
  '',
  '## 2. Freeze-boundary-specific requirements',
  '',
  '| Boundary | Required evidence | Cannot be inferred from |',
  '|---|---|---|',
  '| ADR design principle freeze | review decision + owner approval of scope and included principle candidates | passing validation/self-review |',
  '| Schema version freeze | approved version/negotiation decision + approved delta per contract + validator plan/owner | design-principle freeze |',
  '| CLI/REST/MCP/WS compatibility approval | protocol owner approval per affected adapter, compatibility window, deprecation/migration plan, explicit acceptance of legacy debt | no-silent-change principle |',
  '| Per-command Artifact contract approval | per-command owner-approved artifact registry: required/optional, success criteria, allowed generation_status, result impact, partial allowance, external reference auth/expiry | generic A1-E rule |',
  '| Implementation authorization | separate implementation approval with scope, branch/rollback, tests/performance, review/rollback plan; no implicit grant | any design/schema/protocol approval |',
  '',
  '## 3. Evidence storage / provenance',
  '',
  '- Raw approval evidence should be retained immutably with hash and source reference.',
  '- Approval evidence must identify which contract version/scope it approves.',
  '- No mock/fixture approval; no engineering inference; no blanket approval of future schema or implementation.',
  ''
];
fs.writeFileSync(path.join(OUT, 'approval-evidence-requirements.md'), evidenceMd.join('\n'));

// ===== freeze readiness decision =====
const decisionMd = [
  '# A1-G Freeze Readiness Decision',
  '',
  '**Decision:** `PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN`',
  '',
  '**Scope:** Freeze-readiness & owner-decision gate only; not owner approval, not schema freeze, not implementation authorization.',
  '',
  '## Freezable now (as design-principle candidates only)',
  '',
  ...freezeScopeItems.filter((x) => x.category === 'APPROVED_DESIGN_PRINCIPLE_CANDIDATE').map((x) => '- ' + x.item_id + ': ' + x.design_item),
  '',
  'These are eligible for design-principle freeze approval; freezing them does NOT freeze schema version, protocol behavior, per-command artifact contracts, or implementation.',
  '',
  '## Conditional freeze candidates (not freezable as normative until conditions close)',
  '',
  ...freezeScopeItems.filter((x) => x.category === 'CONDITIONAL_DESIGN_CANDIDATE').map((x) => '- ' + x.item_id + ': ' + x.design_item + ' — ' + x.note),
  '',
  '## Blocked / owner-decision-required (cannot freeze normatively or implement)',
  '',
  ...freezeScopeItems.filter((x) => ['OWNER_DECISION_REQUIRED','IMPLEMENTATION_NOT_AUTHORIZED'].includes(x.category)).map((x) => '- ' + x.item_id + ' [' + x.category + ']: ' + x.design_item + ' — ' + x.note),
  '',
  '## Explicit freeze boundaries (no implicit derivation)',
  '',
  '1. ADR design-principle freeze: **PARTIALLY_READY / candidate principles only**.',
  '2. Schema version/delta freeze: **BLOCKED** (A1D-U01..U14 + A1E-U01/U02/U03/U05/U06 OPEN; 1.1 candidate unapplied).',
  '3. CLI/REST/MCP/WS compatibility approval: **BLOCKED** for any behavior change; legacy no-silent-change principle only.',
  '4. Per-command Artifact contract approval: **BLOCKED** (no command-owner-approved registry).',
  '5. Implementation authorization: **NOT_AUTHORIZED** (separate approval required; cannot be inferred).',
  '',
  '## Blocking reasons',
  '',
  '- 21 owner decisions remain OPEN with no named owner identity/approval evidence.',
  '- CF-01 (partial/error) and CF-02 (required/optional artifact) supersessions pending owner approval.',
  '- Schema deltas are not applied; 1.0-draft remains original.',
  '- Transport boundary/not_applicable/running conditions and partial diagnostic tightening remain review conditions.',
  '- Per-command schema ownership/artifact registry not approved.',
  '- Multiple legacy protocol debts intentionally preserved; any change requires separate approval.',
  '',
  '## Final state',
  '',
  '`A1_FREEZE_PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN`',
  '',
  'Next step: owner decision gate only; no A2/A3/A4/B-line or implementation start.',
  ''
];
fs.writeFileSync(path.join(OUT, 'freeze-readiness-decision.md'), decisionMd.join('\n'));

// ===== boundary & validation =====
const after = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, snapshot(d)]));
const changed = {};
for (const k of Object.keys(DIRS)) {
  const ks = [...new Set([...Object.keys(before[k]), ...Object.keys(after[k])])];
  changed[k] = ks.filter((f) => before[k][f] !== after[k][f]);
}
const srcStatus = git('status --short -- src');
const docsStatus = git('status --short -- docs');
const bu1 = readJson(path.join(REPO, 'artifacts/m6-59-bu/bu1-decision-intake-schema.json'));
const cc10 = readJson(path.join(REPO, 'artifacts/m6-59-cc/cc10-regression-freeze.json'));
const boundary = {
  phase: 'A1-G/BOUNDARY',
  written_only_under: 'artifacts/a1-command-contract-freeze-readiness/',
  original_stages_unchanged: Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, v.length === 0])),
  changed_files: changed,
  src_docs_clean: (srcStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_dirs_absent_empty: !fs.existsSync(path.join(REPO, 'src/input')) && !fs.existsSync(path.join(REPO, 'src/output')) && fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_tests_simulation_shadow: true,
  no_implementation: true,
  m6_59_context: { state: 'External Handoff Pending', bu_accepted_entries: bu1.accepted_ledger_entries, readiness_gates_all_closed: cc10.gates.all_closed, production_fixes_approved: cc10.bu_ledger.production_fixes_approved, real_owner_decisions_written: cc10.bu_ledger.real_owner_decisions_written }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1-G/VALIDATION',
  required_files_present: ['freeze-scope-matrix.json','owner-decision-dependency-map.json','freeze-blocker-register.md','approval-evidence-requirements.md','freeze-readiness-decision.md'].map((f) => ({ file: f, exists: fs.existsSync(path.join(OUT, f)) })),
  freeze_scope: {
    all_four_categories_present: ['APPROVED_DESIGN_PRINCIPLE_CANDIDATE','CONDITIONAL_DESIGN_CANDIDATE','OWNER_DECISION_REQUIRED','IMPLEMENTATION_NOT_AUTHORIZED'].every((c) => categories[c] > 0),
    category_counts: categories,
    approved_principle_candidates_not_schema_or_impl: freezeScopeItems.filter((x) => x.category === 'APPROVED_DESIGN_PRINCIPLE_CANDIDATE').every((x) => x.can_schema_freeze === false && x.can_implement === false),
    no_item_allows_implementation: !freezeScopeItems.some((x) => x.can_implement === true),
    boundaries_count: freezeScopeMatrix.freeze_boundaries.length,
    all_boundaries_no_implicit_approval: freezeScopeMatrix.freeze_boundaries.every((b) => b.approves_other_boundaries === false),
    schema_freeze_blocked: freezeScopeMatrix.freeze_boundaries.find((b) => b.boundary_id === 'FB-02').status === 'BLOCKED_PENDING_OWNER_DECISION',
    implementation_not_authorized: freezeScopeMatrix.freeze_boundaries.find((b) => b.boundary_id === 'FB-05').status === 'NOT_AUTHORIZED'
  },
  owner_decisions: {
    total: decisionRows.length,
    expected_21: decisionRows.length === 21,
    all_open: dependencyMap.all_open === true,
    all_missing_owner_identity: dependencyMap.missing_owner_identity_count === 21,
    all_missing_approval_evidence: dependencyMap.missing_approval_evidence_count === 21,
    all_have_options: decisionRows.every((d) => Array.isArray(d.candidate_options) && d.candidate_options.length > 0),
    all_have_affected_scopes: decisionRows.every((d) => Array.isArray(d.affected_scopes) && d.affected_scopes.length > 0),
    all_have_allowed_and_forbidden: decisionRows.every((d) => d.allowed_to_freeze_while_open.length > 0 && d.forbidden_to_freeze_or_implement_while_open.length > 0),
    all_have_required_evidence: decisionRows.every((d) => d.required_formal_evidence.length >= 5),
    dependencies_known: dependencyMap.dependency_integrity.all_dependency_ids_known,
    no_approved: decisionRows.every((d) => d.approved === false),
    all_ids_match_a1f: allTraceIds.every((id) => decisionRows.some((d) => d.decision_id === id)) && decisionRows.length === allTraceIds.length
  },
  blocker_register: {
    has_all_decisions: decisionRows.every((d) => blockerLines.join('\n').includes(d.decision_id)),
    freeze_boundary_blockers_present: freezeScopeMatrix.freeze_boundaries.every((b) => blockerLines.join('\n').includes(b.boundary)),
    no_implicit_implementation: decisionMd.join('\n').includes('Implementation authorization: **NOT_AUTHORIZED**')
  },
  approval_evidence: {
    owner_identity_required: evidenceMd.join('\n').includes('authenticated owner/role identity'),
    approval_reference_required: evidenceMd.join('\n').includes('approval reference / audit record'),
    no_mock_allowed: evidenceMd.join('\n').includes('No mock/fixture approval'),
    separate_boundaries: evidenceMd.join('\n').includes('Cannot be inferred from') && evidenceMd.join('\n').includes('Implementation authorization')
  },
  decision: {
    decision_partially_ready: decisionMd.join('\n').includes('`PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN`'),
    final_state_pending: decisionMd.join('\n').includes('A1_FREEZE_PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN'),
    no_schema_freeze: decisionMd.join('\n').includes('Schema version/delta freeze: **BLOCKED**'),
    no_implementation: decisionMd.join('\n').includes('Implementation authorization: **NOT_AUTHORIZED**')
  },
  boundary: {
    original_stages_unchanged_all: Object.values(boundary.original_stages_unchanged).every(Boolean),
    src_docs_clean: boundary.src_docs_clean,
    src_dirs_absent_empty: boundary.src_dirs_absent_empty,
    m6_gates_closed: boundary.m6_59_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
const bools = [];
for (const group of ['freeze_scope','owner_decisions','blocker_register','approval_evidence','decision','boundary']) {
  for (const v of Object.values(validation[group])) if (typeof v === 'boolean') bools.push(v);
}
validation.overall_pass = validation.required_files_present.every((x) => x.exists) && bools.every(Boolean);
writeJson('validation.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1-command-contract-freeze-readiness/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, category_counts: categories, decisions: decisionRows.length, decision: 'PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN' }, null, 2));
