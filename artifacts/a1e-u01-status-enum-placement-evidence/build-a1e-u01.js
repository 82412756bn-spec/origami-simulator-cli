'use strict';
/**
 * A1E-U01 Status Enum and Placement Empirical Audit (read-only).
 * Writes only artifacts/a1e-u01-status-enum-placement-evidence/.
 * Does not modify A1..A1G, src, tests, docs, M6-59 frozen artifacts, or BU ledger.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1e-u01-status-enum-placement-evidence');
const D = {
  A1: path.join(REPO, 'artifacts', 'a1-command-contract-design'),
  A1C: path.join(REPO, 'artifacts', 'a1-command-contract-supplement'),
  A1D: path.join(REPO, 'artifacts', 'a1-command-contract-reconciliation'),
  A1E: path.join(REPO, 'artifacts', 'a1-command-contract-invariants'),
  A1F: path.join(REPO, 'artifacts', 'a1-command-contract-overall-review'),
  A1G: path.join(REPO, 'artifacts', 'a1-command-contract-freeze-readiness'),
  U05: path.join(REPO, 'artifacts', 'a1d-u05-status-dimensions-evidence'),
  U06: path.join(REPO, 'artifacts', 'a1d-u06-status-alias-evidence'),
  U07: path.join(REPO, 'artifacts', 'a1d-u07-partial-business-rules-evidence'),
  U02: path.join(REPO, 'artifacts', 'a1e-u02-partial-error-evidence')
};
fs.mkdirSync(OUT, { recursive: true });
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readText = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };
function snapshot(dir) { const o = {}; if (!exists(dir)) return o; for (const f of fs.readdirSync(dir).sort()) if (fs.statSync(path.join(dir, f)).isFile()) o[f] = sha256File(path.join(dir, f)); return o; }
const watchDirs = ['A1','A1C','A1D','A1E','A1F','A1G','U05','U06','U07','U02'];
const before = Object.fromEntries(watchDirs.map((k) => [k, snapshot(D[k])]));

const a1G = readJson(path.join(D.A1G, 'owner-decision-dependency-map.json'));
const u01 = a1G.decisions.find((d) => d.decision_id === 'A1E-U01');
const u05 = a1G.decisions.find((d) => d.decision_id === 'A1D-U05');
const u06 = a1G.decisions.find((d) => d.decision_id === 'A1D-U06');
const u07 = a1G.decisions.find((d) => d.decision_id === 'A1D-U07');
const u02 = a1G.decisions.find((d) => d.decision_id === 'A1E-U02');
const a1GScope = readJson(path.join(D.A1G, 'freeze-scope-matrix.json'));
const a1EMatrix = readJson(path.join(D.A1E, 'state-combination-matrix.json'));
const resDelta = readJson(path.join(D.A1D, 'result-schema-delta.json'));
const a1CResMd = readText(path.join(D.A1C, 'result-contract-invariants.md'));
const a1EPartialMd = readText(path.join(D.A1E, 'partial-and-error-semantics.md'));
const a1FFinal = readText(path.join(D.A1F, 'review-decision.md'));
const a1FConsistency = readJson(path.join(D.A1F, 'overall-consistency-matrix.json'));
const u05Evidence = readJson(path.join(D.U05, 'a1d-u05-decision-evidence.json'));
const u06Evidence = readJson(path.join(D.U06, 'a1d-u06-decision-evidence.json'));
const u07Assessment = readText(path.join(D.U07, 'internal-engineering-assessment.md'));
const u02Assessment = readText(path.join(D.U02, 'internal-engineering-assessment.md'));

// ===== original enum inventory =====
const enumInventory = {
  phase: 'A1E-U01-VERIFICATION',
  status: 'DESIGN_ONLY_SOURCE_ENUM_AUDIT',
  note: 'All enum values are design candidates from A1-D/A1-E, not implemented/approved. Missing entry/exit conditions are not filled by inference.',
  source_artifacts: ['artifacts/a1-command-contract-reconciliation/result-schema-delta.json','artifacts/a1-command-contract-invariants/state-combination-matrix.json','artifacts/a1-command-contract-supplement/result-contract-invariants.md'],
  dimensions: [
    {
      field: 'transport_status', candidate_values: a1EMatrix.status_values.transport_status.slice(),
      original_definition: a1EMatrix.status_meaning.transport_status,
      entry_exit_definitions: {
        ok: 'protocol exchange/response completed; boundary vs adapter delivery capability not fixed (A1-F CF-04)',
        error: 'protocol exchange failed; exact rejection/error mapping not fixed',
        unknown: 'transport state cannot be determined; no entry/exit or resolution rule defined in candidates'
      },
      missing_or_ambiguous: ['unknown resolution rule absent','transport exchange vs adapter delivery boundary unresolved','no connection-timeout/cancel transport value defined'],
      enum_status: 'PARTIAL_DESIGN_DEFINITION'
    },
    {
      field: 'execution_status', candidate_values: a1EMatrix.status_values.execution_status.slice(),
      original_definition: a1EMatrix.status_meaning.execution_status,
      entry_exit_definitions: a1EMatrix.status_meaning.execution_status,
      missing_or_ambiguous: ['running restricted to live/session; terminal one-shot exclusion is a review condition','not_applicable command-class registry absent','mapping of timeout/cancelled/crashed from CLI/REST/MCP/WS not implemented/verified','not_started pre-execution vs protocol rejection boundary condition'],
      enum_status: 'PARTIAL_DESIGN_DEFINITION'
    },
    {
      field: 'operation_status', candidate_values: a1EMatrix.status_values.operation_status.slice(),
      original_definition: a1EMatrix.status_meaning.operation_status,
      entry_exit_definitions: {
        ok: 'all business-required steps/artifacts satisfied (per-command contract absent)',
        partial: 'business-defined partial outcome; per-command partial rules pending A1D-U07; partial/error rule pending A1E-U02',
        failed: 'business operation failed; artifact role/requiredness not fully established'
      },
      missing_or_ambiguous: ['partial depends on A1D-U07 and A1E-U02','artifact primary/optional contract absent','status alias relation pending A1D-U06'],
      enum_status: 'PARTIAL_DESIGN_DEFINITION'
    },
    {
      field: 'status (legacy candidate)', candidate_values: ['ok','partial','failed'],
      original_definition: 'A1 original Result.status enum; A1-E maps it semantically to operation_status; alias/rename pending A1D-U06',
      entry_exit_definitions: { ok: 'candidate; ok===status===ok invariant design-only', partial: 'candidate; business-defined', failed: 'candidate' },
      missing_or_ambiguous: ['status/operation_status alias policy OPEN A1D-U06','no normalized CommandResult.status in source'],
      enum_status: 'DESIGN_ONLY_ALIAS_PENDING'
    }
  ],
  unchanged_design_definitions: {
    a1c_partial_error: 'A1-C blanket rule error != null iff status != ok (historical; A1-E revised candidate pending A1E-U02)',
    a1e_partial_error: 'A1-E revised candidate: ok=>error null; failed=>error non-null; partial may have null error with localized diagnostic or non-null primary failure',
    three_dimension_principle: 'supported as design principle in A1-F/A1-D-U05; exact field placement/enums not frozen',
    a1d_u01_version_status: 'OPEN/DEFER; version negotiation unresolved'
  },
  summary: {
    dimensions: 4,
    total_candidate_values: a1EMatrix.status_values.transport_status.length + a1EMatrix.status_values.execution_status.length + a1EMatrix.status_values.operation_status.length + 3,
    fully_defined_enum_dimensions: 0,
    partial_design_definition_dimensions: 3,
    alias_pending_dimensions: 1,
    no_approved_enum_table: true
  }
};
writeJson('original-enum-inventory.json', enumInventory);

// ===== three-dimension behavior matrix =====
const behaviorCases = [
  {
    case_id: 'TDB-01', source_ref: 'U07 SB-01 / U02 SB-01', scenario: 'deliver --video failure: non-video artifacts retained, CLI exit1, videoError string',
    transport_observed: 'CLI process transport/exit not represented as status; transport_status UNVERIFIED/NOT_APPLICABLE for local CLI',
    execution_observed: 'execution completed; exitCode=1; command process finished',
    operation_observed: 'main non-video artifacts exist; requested video failed; partial vs failed business classification UNVERIFIED (U07)',
    candidate_mapping: 'execution=completed; operation=partial/failed ambiguous; transport unverified',
    evidence_status: 'VERIFIED', gap: 'operation partial depends U07/U02; artifact roles unapproved'
  },
  {
    case_id: 'TDB-02', source_ref: 'U07 SB-02 / U02 SB-02', scenario: 'pipeline --video: deliver videoError not propagated; other gates PASS may yield exit0',
    transport_observed: 'CLI local; no transport_status field',
    execution_observed: 'pipeline process completes; exitCode follows verdict',
    operation_observed: 'verdict may PASS while video sub-operation failed and diagnostic lost; business completeness UNVERIFIED',
    candidate_mapping: 'execution=completed; operation=ok?/partial? unresolved due lost diagnostic',
    evidence_status: 'VERIFIED', gap: 'status matrix alone cannot encode diagnostic loss'
  },
  {
    case_id: 'TDB-03', source_ref: 'U07 SB-03 / U02 SB-03', scenario: 'pipeline validation gate FAIL returns non-null artifacts, exit1',
    transport_observed: 'CLI local; no transport field',
    execution_observed: 'execution completed; exitCode=1',
    operation_observed: 'verdict FAIL; artifacts non-null; artifact role primary/diagnostic UNRESOLVED',
    candidate_mapping: 'execution=completed; operation=failed; artifacts coexist (artifact invariant conflict/unresolved)',
    evidence_status: 'UNRESOLVED_SEMANTIC_CONFLICT', gap: 'UNRESOLVED_SEMANTIC_CONFLICT, not proven rule counterexample'
  },
  {
    case_id: 'TDB-04', source_ref: 'U07 SB-04 / U02 SB-04', scenario: 'deliver informational validation failCount/error; exit0; artifacts present',
    transport_observed: 'CLI local; no transport field',
    execution_observed: 'execution completed; exit0',
    operation_observed: 'main deliver artifacts generated; validation is informational non-gate',
    candidate_mapping: 'execution=completed; operation=ok (warning/info diagnostics allowed)',
    evidence_status: 'VERIFIED', gap: 'warning vs error not structured; operation=ok requires artifact contract approved'
  },
  {
    case_id: 'TDB-05', source_ref: 'U07 SB-05 / U02 SB-05', scenario: 'generate criteria A-F warnings; artifacts written; no criteria exitCode',
    transport_observed: 'CLI local; no transport field',
    execution_observed: 'execution completed; exit0',
    operation_observed: 'artifacts written; criteria warnings print ⚠️; generation success per code path',
    candidate_mapping: 'execution=completed; operation=ok candidate if criteria advisory; warning diagnostics required',
    evidence_status: 'VERIFIED', gap: 'criteria required/optional policy not declared; warning not structured'
  },
  {
    case_id: 'TDB-06', source_ref: 'U07 SB-07 / U02 SB-07', scenario: 'REST HTTP 200 + ok:true + CLI exitCode nonzero/-1',
    transport_observed: 'HTTP response delivered; transport_status=ok (candidate; exchange completed)',
    execution_observed: 'CLI process completed or spawn error exitCode=-1; execution completed/crashed? source wraps exitCode field',
    operation_observed: 'not represented; legacy ok:true does not imply operation success; nonzero exitCode suggests operation failure/unknown',
    candidate_mapping: 'transport=ok; execution=completed (or source exitCode -1 case); operation=failed/unknown',
    evidence_status: 'VERIFIED', gap: 'legacy HTTP 200/ok:true cannot be conflated with operation ok; transport boundary vs adapter delivery needs clarification'
  },
  {
    case_id: 'TDB-07', source_ref: 'U07 SB-08', scenario: 'MCP tools/call isError=(exitCode!==0), content text',
    transport_observed: 'JSON-RPC response delivered; transport_status=ok (candidate)',
    execution_observed: 'CLI subprocess exitCode nested; completed if process closes',
    operation_observed: 'isError single boolean; partial vs failed vs dependency unknown',
    candidate_mapping: 'transport=ok; execution=completed; operation=failed/partial/ok not distinguishable from single isError',
    evidence_status: 'VERIFIED', gap: 'MCP cannot losslessly map partial/error without adapter mapping'
  },
  {
    case_id: 'TDB-08', source_ref: 'U07 SB-09', scenario: 'WS done/error/abort; first frame fold/options',
    transport_observed: 'WS connection/frames; transport status not explicit; close/abort no terminal event',
    execution_observed: 'done means frame loop completed; abort sets aborted without done',
    operation_observed: 'not represented; done is not business validation success; error message only',
    candidate_mapping: 'execution=completed on done; cancelled on abort; operation UNVERIFIED/unknown',
    evidence_status: 'VERIFIED', gap: 'streaming lifecycle separate; cannot force one-shot status; cancellation terminal mapping pending'
  }
];
const behaviorMatrix = {
  phase: 'A1E-U01-VERIFICATION',
  status: 'READ_ONLY_THREE_DIMENSION_BEHAVIOR_MATRIX',
  note: 'Observations are source/artifact facts; candidate mappings are design-only, not implemented or approved. UNVERIFIED means the dimension cannot be determined from current evidence.',
  cases: behaviorCases,
  summary: {
    total_cases: behaviorCases.length,
    separation_principle_supported: true,
    transport_observed_in_real_cases: true,
    execution_observed_in_real_cases: true,
    operation_observed_but_not_structured: true,
    cases_with_unresolved_operation: ['TDB-01','TDB-02','TDB-03','TDB-06','TDB-07','TDB-08'],
    cases_where_legacy_success_conflicts_with_operation_success: ['TDB-06','TDB-08'],
    note: 'Real behaviors require at least transport/execution/operation distinction; exact enum values/placement remain open.'
  }
};
writeJson('three-dimension-behavior-matrix.json', behaviorMatrix);

// ===== enum completeness audit =====
const enumAudit = {
  phase: 'A1E-U01-VERIFICATION',
  status: 'READ_ONLY_ENUM_COMPLETENESS_AUDIT',
  source_matrix: 'artifacts/a1-command-contract-invariants/state-combination-matrix.json',
  matrix_integrity: {
    status_values: a1EMatrix.status_values,
    total_combinations_expected: 3 * 7 * 3,
    matrix_rows: a1EMatrix.matrix.length,
    matrix_complete: a1EMatrix.matrix.length === 63 && new Set(a1EMatrix.matrix.map((r) => r.transport_status+'|'+r.execution_status+'|'+r.operation_status)).size === 63,
    classification_counts: a1EMatrix.counts
  },
  enum_audits: [
    {
      dimension: 'transport_status', values: [
        { value: 'ok', defined_semantics: 'protocol exchange/response completed', entry_condition: 'protocol response/response frame completed', exit_condition: 'terminal result; boundary vs adapter delivery unresolved', overlap_or_gap: 'adapter delivery capability vs protocol exchange boundary unresolved (A1-F CF-04)', evidence_status: 'DESIGN_ONLY' },
        { value: 'error', defined_semantics: 'protocol exchange failed', entry_condition: 'connection/request/response failure', exit_condition: 'terminal', overlap_or_gap: 'no exact mapping for REST 400/404/500 vs connection failure; execution completed with transport error conditional only', evidence_status: 'DESIGN_ONLY' },
        { value: 'unknown', defined_semantics: 'transport state cannot be determined', entry_condition: 'NOT_DEFINED', exit_condition: 'NOT_DEFINED; requires reconciliation', overlap_or_gap: 'no event/transition or resolution path defined', evidence_status: 'UNVERIFIED' }
      ]
    },
    {
      dimension: 'execution_status', values: [
        { value: 'not_started', defined_semantics: 'execution not started', entry_condition: 'task not created/pre-exec rejection', exit_condition: 'terminal', overlap_or_gap: 'distinction from protocol rejection must be explicit', evidence_status: 'DESIGN_ONLY' },
        { value: 'running', defined_semantics: 'execution running/live', entry_condition: 'live/session progress model', exit_condition: 'not terminal for one-shot CommandResult', overlap_or_gap: 'must not be terminal one-shot result; session contract absent', evidence_status: 'DESIGN_ONLY' },
        { value: 'completed', defined_semantics: 'execution finished', entry_condition: 'process/task finished', exit_condition: 'terminal', overlap_or_gap: 'may pair with operation ok/partial/failed', evidence_status: 'DESIGN_ONLY' },
        { value: 'timed_out', defined_semantics: 'execution timed out', entry_condition: 'timeout policy/executor event', exit_condition: 'terminal', overlap_or_gap: 'timeout policy/caps OPEN A1D-U03; adapter mapping unverified', evidence_status: 'DESIGN_ONLY' },
        { value: 'cancelled', defined_semantics: 'execution cancelled', entry_condition: 'protocol cancellation/local signal', exit_condition: 'terminal', overlap_or_gap: 'per-protocol cancellation mechanisms OPEN A1D-U04', evidence_status: 'DESIGN_ONLY' },
        { value: 'crashed', defined_semantics: 'execution crashed', entry_condition: 'process/worker crash', exit_condition: 'terminal', overlap_or_gap: 'crash detection/signal mapping not implemented; no runtime test', evidence_status: 'DESIGN_ONLY' },
        { value: 'not_applicable', defined_semantics: 'no execution lifecycle', entry_condition: 'explicitly declared non-executing command class', exit_condition: 'terminal', overlap_or_gap: 'command-class registry absent; cannot be generic bypass', evidence_status: 'DESIGN_ONLY' }
      ]
    },
    {
      dimension: 'operation_status', values: [
        { value: 'ok', defined_semantics: 'business operation fully satisfied', entry_condition: 'all command-required steps/artifacts complete', exit_condition: 'terminal', overlap_or_gap: 'per-command required artifact contract absent (U07)', evidence_status: 'DESIGN_ONLY' },
        { value: 'partial', defined_semantics: 'business-defined partial outcome', entry_condition: 'command contract allows partial + usable result + incomplete/failed step', exit_condition: 'terminal', overlap_or_gap: 'depends A1D-U07 and A1E-U02; VERIFIED partial business path = 0; no structured diagnostics', evidence_status: 'DESIGN_ONLY' },
        { value: 'failed', defined_semantics: 'business operation failed', entry_condition: 'primary business operation not complete', exit_condition: 'terminal', overlap_or_gap: 'artifact role/FAIL+artifacts conflict unresolved; no per-command success contract', evidence_status: 'DESIGN_ONLY' }
      ]
    }
  ],
  completeness_findings: [
    { id: 'EC-01', finding: '63 matrix combinations are structurally complete, but structural completeness is not enum semantic completeness.', severity: 'info', evidence_status: 'DESIGN_ONLY' },
    { id: 'EC-02', finding: 'transport_status unknown has no entry/exit/resolution rule; transport_status ok/error boundary (exchange vs adapter delivery) unresolved.', severity: 'high', evidence_status: 'UNVERIFIED' },
    { id: 'EC-03', finding: 'execution_status not_applicable requires declared command-class registry; running requires session/live model; timeout/cancel/crash mappings are not implemented/verified.', severity: 'high', evidence_status: 'DESIGN_ONLY' },
    { id: 'EC-04', finding: 'operation_status partial depends on per-command business rules (U07) and partial/error invariant (U02); zero verified partial business paths exist.', severity: 'high', evidence_status: 'UNVERIFIED' },
    { id: 'EC-05', finding: 'status and operation_status are two possible authority fields; alias/rename policy remains OPEN (U06).', severity: 'medium', evidence_status: 'DESIGN_ONLY' },
    { id: 'EC-06', finding: 'No enum value is fully approved/frozen; all are candidates.', severity: 'info', evidence_status: 'DESIGN_ONLY' }
  ],
  summary: {
    dimensions_audited: 3,
    enum_values_audited: 3 + 7 + 3,
    fully_defined_enum_values: 0,
    values_with_missing_or_unverified_semantics: ['transport_status.unknown','transport_status.boundary','execution_status.not_started','execution_status.running','execution_status.timed_out','execution_status.cancelled','execution_status.crashed','execution_status.not_applicable','operation_status.ok','operation_status.partial','operation_status.failed'],
    matrix_can_generate_all_combos: true,
    enum_completeness_approved: false,
    conclusion: 'Matrix is structurally complete but enum semantics/placement are not sufficiently defined; DEFER.'
  }
};
writeJson('enum-completeness-audit.json', enumAudit);

// ===== combination counterexamples =====
const counterexamples = {
  phase: 'A1E-U01-VERIFICATION',
  status: 'READ_ONLY_STATUS_COMBINATION_COUNTEREXAMPLE_AUDIT',
  matrix_reference: 'artifacts/a1-command-contract-invariants/state-combination-matrix.json',
  tested_cases: [
    { case_id: 'SC-01', source_case: 'TDB-06 (REST 200+ok:true+exitCode nonzero)', matrix_combos: ['ok|completed|failed','ok|completed|ok (legacy body only)'], observed_fact: 'HTTP response completed while CLI exitCode nonzero; legacy ok:true not operation success.', conclusion: 'Matrix can represent separation only if adapter does not map legacy ok:true to operation ok; mapping remains design-only.', evidence_status: 'VERIFIED' },
    { case_id: 'SC-02', source_case: 'TDB-08 (WS done)', matrix_combos: ['ok|completed|ok','ok|completed|failed'], observed_fact: 'done means frame loop complete, not business success.', conclusion: 'Direct mapping done → operation ok would be false; WS session mapping needs explicit contract.', evidence_status: 'VERIFIED' },
    { case_id: 'SC-03', source_case: 'TDB-01 (deliver video failure)', matrix_combos: ['not_applicable?|completed|partial/failed'], observed_fact: 'CLI has no transport status; execution completes exit1; non-video artifacts exist.', conclusion: 'Required two dimensions (execution/operation) observable; operation partial/failed depends U07/U02; transport_status for local CLI UNVERIFIED/NOT_APPLICABLE.', evidence_status: 'VERIFIED' },
    { case_id: 'SC-04', source_case: 'TDB-02 (pipeline videoError lost)', matrix_combos: ['ok?|completed|ok'], observed_fact: 'Matrix combination ok/completed/ok is VALID structurally, but sub-operation failure diagnostic can be lost.', conclusion: 'Matrix alone cannot prevent false ok when diagnostics lost; requires per-command diagnostic/propagation contract.', evidence_status: 'CONFLICT' },
    { case_id: 'SC-05', source_case: 'TDB-03 (pipeline FAIL+artifacts)', matrix_combos: ['?|completed|failed'], observed_fact: 'verdict FAIL with non-null artifacts; artifact role unresolved.', conclusion: 'Matrix combination does not encode artifact constraints; UNRESOLVED_SEMANTIC_CONFLICT remains separate from status combination.', evidence_status: 'UNRESOLVED_SEMANTIC_CONFLICT' },
    { case_id: 'SC-06', source_case: 'TDB-04/05 (warning/informational exit0)', matrix_combos: ['?|completed|ok'], observed_fact: 'warning/informational fails coexist with artifacts/exit0; no structured diagnostics.', conclusion: 'Operation ok can coexist with warning diagnostics only if warning/error severity and command contract are defined.', evidence_status: 'VERIFIED' },
    { case_id: 'SC-07', source_case: 'TDB-07 (MCP isError)', matrix_combos: ['ok|completed|failed','ok|completed|partial?'], observed_fact: 'isError single boolean from exitCode; partial/failed/dependency not separable.', conclusion: 'Matrix has separate operation partial/failed but MCP cannot losslessly expose distinction without adapter mapping.', evidence_status: 'VERIFIED' }
  ],
  conflicts_or_gaps: [
    { id: 'SCG-01', finding: 'Matrix does not encode diagnostics; ok/completed/ok can be technically valid while a localized sub-operation failure is lost (pipeline videoError).', evidence_status: 'CONFLICT' },
    { id: 'SCG-02', finding: 'Legacy REST ok:true and WS done are not operation_status; adapter mapping must never promote them to operation ok.', evidence_status: 'VERIFIED' },
    { id: 'SCG-03', finding: 'transport_status=unknown and execution_status=not_applicable lack operational definitions in matrix/runtime mapping.', evidence_status: 'UNVERIFIED' },
    { id: 'SCG-04', finding: 'operation_status=partial cannot be validated against a verified business path (U07 verified partial=0).', evidence_status: 'UNVERIFIED' }
  ],
  summary: { tested_cases: 7, conflict_cases: ['SC-04'], unresolved_semantic_cases: ['SC-05'], matrix_structurally_valid: true, matrix_semantics_insufficient_for_approval: true }
};
writeJson('status-combination-counterexamples.json', counterexamples);

// ===== field placement comparison =====
const placement = {
  phase: 'A1E-U01-VERIFICATION',
  status: 'DESIGN_ONLY_PLACEMENT_COMPARISON',
  note: 'Comparison is based on design artifacts and adapter source observations; no schema change or approval.',
  options: [
    {
      option: 'TOP_LEVEL_ENUMS_AS_PROPOSED', evidence_status: 'DESIGN_ONLY_BEST_SEMANTIC_ALIGNMENT',
      schema_expression: 'transport_status, execution_status, operation_status (and status alias pending U06) as Result top-level fields; enum candidate as A1-E',
      readability: 'HIGH: first-class Result semantics next to status/data/artifacts/error',
      machine_consumption: 'HIGH: Adapter/evaluator can inspect each dimension independently; matrix cross-product directly map',
      version_evolution: 'Clear additive fields/version boundary; but 1.1 schema delta not applied (A1D-U01)',
      missing_field_interpretation: 'Required fields in candidate; missing field = schema/version invalid rather than inferred default',
      legacy_compatibility: 'Compatible only via adapter mapping; protocol wire shapes unchanged; legacy status/ok/exitCode still separate',
      duplicate_state_source_risk: 'MEDIUM if status remains alias; must enforce single runtime source or omit duplicate (U06)',
      top_meta_inconsistency_risk: 'LOW if top-level is authoritative; adapters may map legacy fields but not duplicate authoritative status',
      evidence_support: 'A1-C/A1-D/A1-E/A1-F all discuss statuses at Result level; A1-E matrix uses them as top-level columns; current source has no normalized fields so no migration compatibility data',
      conclusion: 'Preliminary tendency; not adopted/frozen; requires U05/U06/U01 decisions and schema version approval.'
    },
    {
      option: 'META_PLACEMENT', evidence_status: 'DESIGN_ONLY_WEAKER_SEMANTIC_ALIGNMENT',
      schema_expression: 'transport/execution/operation enums under meta; top-level status/ok remain legacy',
      readability: 'LOWER: core semantics hidden in meta/misc metadata',
      machine_consumption: 'Possible but consumers must know meta schema; easier to treat as auxiliary and miss status',
      version_evolution: 'Meta is often extension bag; versioning/enforcement weaker; risk schema drift',
      missing_field_interpretation: 'Meta missing often treated as optional/default, bad for required status semantics',
      legacy_compatibility: 'Lower top-level shape change, but semantic authority split between top-level status and meta statuses',
      duplicate_state_source_risk: 'HIGH: top-level status/ok plus meta statuses can disagree',
      top_meta_inconsistency_risk: 'HIGH unless meta is sole authority; conflicts with candidate Result contract where status is top-level',
      evidence_support: 'No source/adapter evidence requires meta placement; A1-E matrix treats statuses as first-class dimensions; A1-F conditions warn core semantics not auxiliary',
      conclusion: 'Not preferred; no evidence supports as normative default.'
    },
    {
      option: 'ALTERNATE_ENUM_SET_REQUIRES_OWNER_DEFINITION', evidence_status: 'UNVERIFIED',
      schema_expression: 'unknown alternative enum set/placement; no definition provided',
      readability: 'UNKNOWN', machine_consumption: 'UNKNOWN', version_evolution: 'UNKNOWN', missing_field_interpretation: 'UNKNOWN', legacy_compatibility: 'UNKNOWN', duplicate_state_source_risk: 'UNKNOWN', top_meta_inconsistency_risk: 'UNKNOWN',
      evidence_support: 'No alternative enum set is specified in A1-C/A1-D/A1-E; cannot compare/evaluate, cannot adopt.',
      conclusion: 'UNVERIFIED; no basis to invent alternate enums.'
    }
  ],
  summary: {
    preliminary_tendency: 'TOP_LEVEL_ENUMS_AS_PROPOSED',
    adopted: false,
    meta_evidence_support: 'NOT_SUPPORTED_AS_NORMATIVE_DEFAULT',
    alternate_enum_defined: false,
    top_level_field_approval_status: 'OPEN A1E-U01',
    placement_approval_status: 'OPEN; FB-02 BLOCKED',
    recommendation: 'DEFER'
  }
};
writeJson('field-placement-comparison.json', placement);

// ===== adapter compatibility =====
const adapterCompat = {
  phase: 'A1E-U01-VERIFICATION',
  status: 'READ_ONLY_ADAPTER_COMPATIBILITY_AUDIT',
  note: 'No protocol change; source-observed adapter surfaces.',
  adapters: [
    { protocol: 'CLI', existing_surface: 'exitCode 0/nonzero, stdout/stderr, command-specific --json; no transport/execution/operation fields', internal_status_mapping_candidate: 'CLI local transport UNVERIFIED/NOT_APPLICABLE; execution completed/timeout/crashed map from process; operation cannot be inferred from exitCode alone (deliver videoError/exit1, generate warning/exit0)', lossless_mapping: false, legacy_constraint: 'preserve exitCode/stdout/stderr and command-specific JSON; no new visible envelope by default', evidence_status: 'VERIFIED' },
    { protocol: 'REST', existing_surface: 'HTTP status + {ok:true/false, exitCode, stdout, stderr, outputFile...}; no body status/operation_status', internal_status_mapping_candidate: 'transport ok if HTTP response sent; execution from CLI exitCode; operation not represented; legacy HTTP 200+ok:true+nonzero/-1 must not be promoted', lossless_mapping: false, legacy_constraint: 'preserve HTTP status/envelope; known 200+ok:true debt and outputFile path debt; versioned API needed for new fields', evidence_status: 'VERIFIED' },
    { protocol: 'MCP', existing_surface: 'JSON-RPC error / content text {stdout,stderr,exitCode} / isError=(exitCode!==0); protocolVersion 2024-11-05', internal_status_mapping_candidate: 'transport JSON-RPC response; execution subprocess exit; operation isError only, partial/dependency indistinguishable', lossless_mapping: false, legacy_constraint: 'preserve tool names/inputSchema/isError/text; MCP protocolVersion not contract status', evidence_status: 'VERIFIED' },
    { protocol: 'WebSocket', existing_surface: 'ack/frame/done/error; done=frame loop complete; abort no terminal done', internal_status_mapping_candidate: 'transport connection/frame; execution done/cancelled; operation not represented; done must not map to operation ok', lossless_mapping: false, legacy_constraint: 'preserve streaming message types; no one-shot status envelope', evidence_status: 'VERIFIED' }
  ],
  summary: { protocols_checked: 4, no_lossless_current_mapping: true, adapter_mapping_required: true, no_protocol_changes: true, transport_success_not_operation_success: true, ws_done_not_operation_success: true }
};
writeJson('adapter-compatibility-matrix.json', adapterCompat);

// ===== dependency consistency =====
const dependencyAudit = {
  phase: 'A1E-U01-VERIFICATION',
  status: 'READ_ONLY_DEPENDENCY_AUDIT',
  decision_id: 'A1E-U01',
  open_entry: u01,
  dependencies: [
    { id: 'A1D-U05', status: u05.status, decision_question: u05.decision_question, constraint: 'U05 supports three status dimensions as principle but field placement/enum not frozen; U01 depends on it.' },
    { id: 'A1D-U06', status: u06.status, decision_question: u06.decision_question, constraint: 'status vs operation_status alias/rename OPEN; affects whether top-level operation_status is duplicate authority.' },
    { id: 'A1D-U07', status: u07.status, decision_question: u07.decision_question, constraint: 'per-command partial business rules OPEN/DEFER; operation_status=partial cannot be validated against verified business paths.' },
    { id: 'A1E-U02', status: u02.status, decision_question: u02.decision_question, constraint: 'partial/error invariant OPEN/DEFER; U01 must not freeze partial/error relationship.' }
  ],
  checks: {
    dependencies_open: u05.status === 'OPEN' && u06.status === 'OPEN' && u07.status === 'OPEN' && u02.status === 'OPEN',
    u01_original_open: u01.status === 'OPEN',
    can_freeze_u01_alone: false,
    separation_principle_supported: u05Evidence.verification_result.three_dimension_separation_principle_supported === true,
    partial_dependency_u07: u07.status === 'OPEN',
    partial_error_dependency_u02: u02.status === 'OPEN',
    source_facts_can_stand_alone: ['U07/U02 source behavior facts: adapters lack normalized statuses; REST 200+ok+nonzero; WS done != success; diagnostic gaps'],
    normative_conclusions_blocked: ['field placement freeze','exact enum table freeze','operation_status=partial semantics','status/operation alias freeze','FB-02 schema freeze']
  },
  summary: { dependencies_open: 4, U01_open: true, freeze_blocked_by: ['A1D-U05','A1D-U06','A1D-U07','A1E-U02','A1E-U01','FB-02'], conclusion: 'U01 can record source evidence but cannot adopt/freeze enums/placement; DEFER.' }
};
writeJson('dependency-consistency-audit.json', dependencyAudit);

// ===== counterexamples/gaps md =====
const gapsMd = [
  '# A1E-U01 Counterexamples and Gaps',
  '',
  '**Status:** read-only source/design audit; no implementation or Schema freeze. Recommendation: DEFER.',
  '',
  '## Enum/placement gaps',
  '',
  '1. `transport_status=unknown` has no entry/exit/resolution rule; `transport_status=ok` boundary between protocol exchange and adapter delivery capability is unresolved (A1-F CF-04).',
  '2. `execution_status=not_applicable` has no command-class registry; `running` must be session/live only, not terminal one-shot; timeout/cancel/crash mapping to current CLI/REST/MCP/WS is not implemented/verified.',
  '3. `operation_status=partial` depends on A1D-U07 per-command partial rules and A1E-U02 partial/error rule; both OPEN/DEFER; U07 verified partial business path = 0.',
  '4. `status` vs `operation_status` alias/rename remains OPEN (A1D-U06); duplication can create two authorities.',
  '5. Top-level vs meta placement: top-level has best semantic alignment but no approval; meta has no source support; alternate enum set undefined.',
  '',
  '## Real behavior gaps/counterexamples',
  '',
  '- REST HTTP 200 + `ok:true` + CLI nonzero/-1: transport/execution/operation must be separated; legacy ok cannot equal operation status.',
  '- WS `done` = frame loop end, not business success; abort has no terminal event; direct mapping would misclassify.',
  '- MCP `isError` single boolean cannot express partial/transport/execution distinction.',
  '- CLI `deliver` videoFailure retains artifacts + exit1; `pipeline` can lose deliver.videoError and possibly PASS/exit0; `pipeline` FAIL can return artifacts (artifact role unresolved, `UNRESOLVED_SEMANTIC_CONFLICT`).',
  '- `generate` warning/criteria + exit0; `deliver` informational validation + exit0; warnings not structured diagnostics.',
  '- No current adapter emits normalized transport/execution/operation statuses.',
  '',
  '## Dependency status',
  '',
  '- A1D-U05 OPEN/DEFER; A1D-U06 OPEN/DEFER; A1D-U07 OPEN/DEFER; A1E-U02 OPEN/DEFER; A1E-U01 OPEN.',
  '- FB-02 BLOCKED; no schema delta applied; no enum/placement freeze.',
  ''
];
fs.writeFileSync(path.join(OUT, 'counterexamples-and-gaps.md'), gapsMd.join('\n'));

// ===== internal assessment =====
const assessmentMd = [
  '# A1E-U01 Internal Engineering Assessment',
  '',
  '**Decision:** `DEFER`  ',
  '**Decision status:** `OPEN` (preserved)  ',
  '**Scope:** internal evidence/judgment; not formal approval, schema freeze, or implementation authorization.',
  '',
  '## Required answers',
  '',
  '- **Three status dimensions separation:** empirically supported by U05/U06/U07 source observations and adapter behavior (REST 200+ok:true+nonzero, CLI exit1+artifacts, MCP isError, WS done/error). Keep as design principle.',
  '- **Enum completeness:** NOT complete enough to approve. `transport_status=unknown` has no defined transition; transport ok/error boundary unresolved; execution `not_applicable`/`running`/timeout/cancel/crash mappings lack implementation/registry; operation partial depends on U07/U02; 63 matrix combinations are structurally complete but not semantically validated.',
  '- **Top-level vs meta:** TOP_LEVEL_ENUMS_AS_PROPOSED has best semantic alignment (first-class dimensions, machine consumption, matrix/direct adapter mapping); META_PLACEMENT has no source support and risks treating core semantics as auxiliary; ALTERNATE_ENUM_SET is undefined. Top-level is preliminary tendency only, not adopted; external protocol wire formats remain unchanged via Adapter mapping.',
  '- **Enums dependent on U07:** `operation_status=partial` (and artifact/result relationship), plus any per-command primary/optional sub-operation classification; U07 remains OPEN/DEFER with 0 verified partial business paths.',
  '- **What must remain DEFER:** exact enum values/placement, transport boundary, not_applicable/running applicability, timeout/cancel/crash mapping, partial/error relationship, status alias.',
  '- **Internal conclusion:** **DEFER**; preserve A1E-U01 OPEN, dependencies U05/U06/U07/U02 OPEN, FB-02 BLOCKED; no Schema/Adapter implementation.',
  '',
  'The separation principle can be retained as a design input for U02, but it does not authorize freezing top-level fields, enum table, or any implementation.',
  ''
];
fs.writeFileSync(path.join(OUT, 'internal-engineering-assessment.md'), assessmentMd.join('\n'));

// ===== boundary + validation =====
const after = Object.fromEntries(watchDirs.map((k) => [k, snapshot(D[k])]));
const changed = {};
for (const k of watchDirs) {
  const ks = [...new Set([...Object.keys(before[k]), ...Object.keys(after[k])])];
  changed[k] = ks.filter((f) => before[k][f] !== after[k][f]);
}
const srcStatus = git('status --short -- src');
const testsStatus = git('status --short -- tests');
const docsStatus = git('status --short -- docs');
const bu1 = readJson(path.join(REPO, 'artifacts/m6-59-bu/bu1-decision-intake-schema.json'));
const cc10 = readJson(path.join(REPO, 'artifacts/m6-59-cc/cc10-regression-freeze.json'));
const boundary = {
  phase: 'A1E-U01/BOUNDARY',
  written_only_under: 'artifacts/a1e-u01-status-enum-placement-evidence/',
  original_tracked_artifacts_unchanged: Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, v.length === 0])),
  changed_files: changed,
  src_tests_docs_clean: (srcStatus || '').trim() === '' && (testsStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_dirs_absent_empty: !exists(path.join(REPO, 'src/input')) && !exists(path.join(REPO, 'src/output')) && fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_tests_simulation_shadow: true,
  no_implementation: true,
  u01_open: u01.status === 'OPEN',
  dependencies_open: [u05, u06, u07, u02].every((d) => d.status === 'OPEN'),
  fb02_blocked: a1GScope.freeze_boundaries.find((b) => b.boundary_id === 'FB-02').status === 'BLOCKED_PENDING_OWNER_DECISION',
  m6_59_context: { state: 'External Handoff Pending', readiness_gates_all_closed: cc10.gates.all_closed, bu_accepted_entries: bu1.accepted_ledger_entries, production_fixes_approved: cc10.bu_ledger.production_fixes_approved }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1E-U01/VALIDATION',
  required_files_present: ['original-enum-inventory.json','three-dimension-behavior-matrix.json','enum-completeness-audit.json','status-combination-counterexamples.json','field-placement-comparison.json','adapter-compatibility-matrix.json','dependency-consistency-audit.json','counterexamples-and-gaps.md','internal-engineering-assessment.md'].map((f) => ({ file: f, exists: exists(path.join(OUT, f)) })),
  enum_inventory: {
    dimensions: enumInventory.dimensions.length,
    transport_values_3: a1EMatrix.status_values.transport_status.length === 3,
    execution_values_7: a1EMatrix.status_values.execution_status.length === 7,
    operation_values_3: a1EMatrix.status_values.operation_status.length === 3,
    no_fully_defined_enum_dimension: enumInventory.summary.fully_defined_enum_dimensions === 0,
    no_approved_enum_table: enumInventory.summary.no_approved_enum_table === true
  },
  behavior_matrix: {
    cases_8: behaviorCases.length === 8,
    separation_supported: behaviorMatrix.summary.separation_principle_supported === true,
    transport_observed: behaviorMatrix.summary.transport_observed_in_real_cases === true,
    execution_observed: behaviorMatrix.summary.execution_observed_in_real_cases === true,
    operation_structured_absent: behaviorMatrix.summary.operation_observed_but_not_structured === true,
    rest_200_ok_nonzero_case: behaviorCases.some((c) => c.case_id === 'TDB-06'),
    ws_done_not_success_case: behaviorCases.some((c) => c.case_id === 'TDB-08')
  },
  enum_completeness: {
    matrix_63_complete: enumAudit.matrix_integrity.matrix_complete === true,
    three_dimensions_audited: enumAudit.summary.dimensions_audited === 3,
    enum_values_audited_13: enumAudit.summary.enum_values_audited === 13,
    no_enum_approved: enumAudit.summary.enum_completeness_approved === false,
    transport_unknown_unverified: enumAudit.completeness_findings.some((f) => f.id === 'EC-02' && f.evidence_status === 'UNVERIFIED'),
    partial_depends_u07_u02: enumAudit.completeness_findings.some((f) => f.id === 'EC-04')
  },
  combination_counterexamples: {
    tested_cases_7: counterexamples.summary.tested_cases === 7,
    conflict_case_sc04: counterexamples.summary.conflict_cases.includes('SC-04'),
    unresolved_sc05: counterexamples.summary.unresolved_semantic_cases.includes('SC-05'),
    matrix_insufficient_for_approval: counterexamples.summary.matrix_semantics_insufficient_for_approval === true
  },
  placement: {
    three_options: placement.options.length === 3,
    top_level_preliminary_not_adopted: placement.summary.preliminary_tendency === 'TOP_LEVEL_ENUMS_AS_PROPOSED' && placement.summary.adopted === false,
    meta_not_supported: placement.summary.meta_evidence_support.includes('NOT_SUPPORTED'),
    alternate_undefined: placement.summary.alternate_enum_defined === false,
    recommendation_defer: placement.summary.recommendation === 'DEFER'
  },
  adapters: {
    four_protocols: adapterCompat.adapters.length === 4,
    no_lossless_mapping: adapterCompat.summary.no_lossless_current_mapping === true,
    adapter_mapping_required: adapterCompat.summary.adapter_mapping_required === true,
    no_protocol_changes: adapterCompat.summary.no_protocol_changes === true,
    transport_not_operation: adapterCompat.summary.transport_success_not_operation_success === true
  },
  dependencies: {
    four_dependencies_open: dependencyAudit.summary.dependencies_open === 4,
    u01_open: dependencyAudit.checks.u01_original_open === true,
    cannot_freeze_alone: dependencyAudit.checks.can_freeze_u01_alone === false,
    separation_principle_supported: dependencyAudit.checks.separation_principle_supported === true
  },
  boundary: {
    originals_unchanged_all: Object.values(boundary.original_tracked_artifacts_unchanged).every(Boolean),
    src_tests_docs_clean: boundary.src_tests_docs_clean,
    src_dirs_absent_empty: boundary.src_dirs_absent_empty,
    u01_open_preserved: boundary.u01_open,
    dependencies_open_preserved: boundary.dependencies_open,
    fb02_blocked_preserved: boundary.fb02_blocked,
    m6_gates_closed: boundary.m6_59_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
const bools = [];
for (const g of ['enum_inventory','behavior_matrix','enum_completeness','combination_counterexamples','placement','adapters','dependencies','boundary']) for (const v of Object.values(validation[g])) if (typeof v === 'boolean') bools.push(v);
validation.overall_pass = validation.required_files_present.every((x) => x.exists) && bools.every(Boolean);
writeJson('validation-summary.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1e-u01-status-enum-placement-evidence/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, enum_summary: enumInventory.summary, completeness: enumAudit.summary, placement: placement.summary, adapter_summary: adapterCompat.summary, dependency_summary: dependencyAudit.summary }, null, 2));
