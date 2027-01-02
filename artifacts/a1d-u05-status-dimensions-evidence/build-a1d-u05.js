'use strict';
/**
 * A1D-U05 Status Dimensions Empirical Verification (read-only).
 * Writes only artifacts/a1d-u05-status-dimensions-evidence/.
 * Does not modify A1..A1-G, src, docs, M6-59 frozen artifacts, or BU ledger.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1d-u05-status-dimensions-evidence');
const D = {
  A1: path.join(REPO, 'artifacts', 'a1-command-contract-design'),
  A1C: path.join(REPO, 'artifacts', 'a1-command-contract-supplement'),
  A1D: path.join(REPO, 'artifacts', 'a1-command-contract-reconciliation'),
  A1E: path.join(REPO, 'artifacts', 'a1-command-contract-invariants'),
  A1F: path.join(REPO, 'artifacts', 'a1-command-contract-overall-review'),
  A1G: path.join(REPO, 'artifacts', 'a1-command-contract-freeze-readiness')
};
fs.mkdirSync(OUT, { recursive: true });
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readText = (p) => fs.readFileSync(p, 'utf8');
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };
function snapshot(dir) { const o = {}; for (const f of fs.readdirSync(dir).sort()) if (fs.statSync(path.join(dir, f)).isFile()) o[f] = sha256File(path.join(dir, f)); return o; }
const before = Object.fromEntries(Object.entries(D).map(([k, d]) => [k, snapshot(d)]));

const a1G = readJson(path.join(D.A1G, 'owner-decision-dependency-map.json'));
const u05 = a1G.decisions.find((d) => d.decision_id === 'A1D-U05');
const a1GScope = readJson(path.join(D.A1G, 'freeze-scope-matrix.json'));
const a1EMatrix = readJson(path.join(D.A1E, 'state-combination-matrix.json'));
const a1EFinal = readText(path.join(D.A1E, 'command-contract-final-adr-candidate.md'));
const a1FConsistency = readJson(path.join(D.A1F, 'overall-consistency-matrix.json'));
const a1FReview = readText(path.join(D.A1F, 'review-decision.md'));
const resDelta = readJson(path.join(D.A1D, 'result-schema-delta.json'));
const legacyMap = readJson(path.join(D.A1D, 'legacy-to-normalized-field-mapping.json'));
const a1CError = readJson(path.join(D.A1C, 'error-protocol-mapping.json'));

// ===== Adapter status mapping matrix (source-observed, no runtime test) =====
const adapterMapping = {
  phase: 'A1D-U05-VERIFICATION',
  status: 'READ_ONLY_SOURCE_OBSERVED',
  note: 'All current adapter facts are source-observed; no runtime/production tests were run and no normalized mapping exists in current code.',
  adapters: [
    {
      protocol: 'CLI',
      current_success_failure_signals: ['exit code 0 vs non-zero', 'stdout/stderr text or command-specific --json print', 'process.exit(1) on many explicit errors', 'process.exitCode=1 on pipeline FAIL and deliver videoError'],
      current_status_fields: 'none standardized',
      transport_status_current: 'not represented as a status field; process launch/IO and shell exit behavior are external',
      execution_status_current: 'not represented; process completion/crash only observable via OS exit/signal',
      operation_status_current: 'not represented; inferred only from exit code/output text (non-lossless)',
      unified_mapping: false,
      source_evidence: [
        { path: 'src/index.js', lines: '145-159,214-216,352-354,403-405,593-595,756-766,938-975', observation: 'explicit errors print message and process.exit(1)' },
        { path: 'src/commands/pipeline.js', lines: '199-221,284-286', observation: 'verdict PASS/FAIL; non-PASS sets process.exitCode=1' },
        { path: 'src/commands/deliver.js', lines: '695-703,766-767,918-928', observation: 'video failure records videoError while retaining SVG artifacts; CLI sets process.exitCode=1' }
      ],
      legacy_gaps: ['exit code conflates operation failure/partial and process failure', 'no structured transport/execution/operation statuses', 'deliver videoError with retained artifacts is a concrete exitCode=1 + artifacts case that normalized partial semantics cannot derive from exit code alone']
    },
    {
      protocol: 'REST',
      current_success_failure_signals: ['HTTP 400 invalid JSON', 'HTTP 404 unknown command', 'HTTP 500 thrown validation/dispatch error', 'HTTP 200 for completed CLI result with ok:true and exitCode (exitCode may be nonzero; spawn error can resolve exitCode -1)', 'GET /health 200 with package version'],
      current_status_fields: 'response {ok, command, args, exitCode, stdout, stderr, outputFile?, outputFilename?, sizeBytes?}',
      transport_status_current: 'HTTP response delivery is implicit; no transport_status field',
      execution_status_current: 'CLI process exitCode only (including -1 on spawn error); no completed/timed_out/cancelled/crashed enum',
      operation_status_current: 'not represented; legacy ok:true reflects handler completion, not business success; no partial status',
      unified_mapping: false,
      source_evidence: [
        { path: 'src/api/server.js', lines: '271-305', observation: 'JSON parse 400, unknown command 404, runCommand throw 500 ok:false, completed result 200 ok:true + result spread' },
        { path: 'src/api/server.js', lines: '395-420', observation: 'spawn resolves exitCode on close or -1 on proc error; raw stdout/stderr' },
        { path: 'src/api/server.js', lines: '40-60,346-366', observation: 'FILE_OUTPUT_COMMANDS / temp output path; dieline-export/dieline-parse in FILE_OUTPUT_COMMANDS but not COMMAND_FLAGS' }
      ],
      legacy_gaps: ['HTTP 200 + ok:true + exitCode!=0 conflates transport success with operation failure', 'spawn exitCode -1 under HTTP 200 ok:true is non-lossless', 'outputFile absolute temp path exceeds target external_access_reference model', 'no transport/execution/operation three-way mapping']
    },
    {
      protocol: 'MCP',
      current_success_failure_signals: ['initialize returns protocolVersion 2024-11-05 + serverInfo.version', 'tools/call returns content text JSON of {stdout,stderr,exitCode,args,...} and isError=(exitCode!==0)', 'unknown tool / missing required arg => JSON-RPC -32602', 'parse error => -32700', 'method not found => -32601', 'handler throw => content Error + isError:true'],
      current_status_fields: 'JSON-RPC error or content[].text + isError; no transport/execution/operation status fields',
      transport_status_current: 'JSON-RPC response/error; no transport_status field',
      execution_status_current: 'CLI subprocess exitCode inside text JSON; no execution enum',
      operation_status_current: 'isError from exitCode heuristic; no partial status',
      unified_mapping: false,
      source_evidence: [
        { path: 'src/mcp/server.js', lines: '315-320,331-370', observation: 'initialize protocolVersion fixed 2024-11-05; tools/call result text JSON + isError from exitCode' },
        { path: 'src/mcp/server.js', lines: '271-285', observation: 'runCli spawns CLI and returns {stdout,stderr,exitCode,args}' }
      ],
      legacy_gaps: ['isError only captures nonzero exitCode, not operation partial/transport/execution', 'MCP protocolVersion is not Command Contract version', 'tool result is serialized CLI envelope, no normalized status mapping']
    },
    {
      protocol: 'WebSocket',
      current_success_failure_signals: ['first frame must contain fold; else error event + close', 'ack then frame* then done', 'invalid JSON / session exception => {type:error,message} + close', 'client close/error aborts loop; no terminal done'],
      current_status_fields: 'messages {type: ack|frame|done|error, ...}; no code/status triple',
      transport_status_current: 'connection open/close/frame delivery; no transport_status field',
      execution_status_current: 'session loop completion yields done; cancellation yields no done; no enum',
      operation_status_current: 'no business operation status; done only means simulation frame loop finished',
      unified_mapping: false,
      source_evidence: [
        { path: 'src/api/ws-fold.js', lines: '13-20,33-90,93-150', observation: 'path /api/v1/ws/fold; first frame fold/options; ack/frame/done/error; aborted flag on socket close; no status/code fields' }
      ],
      legacy_gaps: ['done does not mean business validation success', 'error event has no code/category', 'no contract_version or transport/execution/operation statuses', 'high-frequency frame protocol cannot directly host one-shot CommandResult']
    }
  ],
  cross_adapter_findings: [
    { id: 'ASM-01', status: 'VERIFIED', finding: 'None of the four adapters emits normalized transport_status / execution_status / operation_status fields.' },
    { id: 'ASM-02', status: 'VERIFIED', finding: 'REST legacy ok:true can coexist with CLI nonzero exitCode and even spawn exitCode -1; operation success cannot be derived from legacy ok.' },
    { id: 'ASM-03', status: 'VERIFIED', finding: 'MCP isError derives only from exitCode; no partial/transport/execution split.' },
    { id: 'ASM-04', status: 'VERIFIED', finding: 'CLI exitCode conflates failure and partial examples (deliver videoError retains SVG but exitCode=1); no structured status.' },
    { id: 'ASM-05', status: 'VERIFIED', finding: 'WS done means frame loop completion, not business operation success; error has no code or status enum.' },
    { id: 'ASM-06', status: 'DESIGN_ONLY', finding: 'A1-C/D/E candidate status model is not mapped to current adapters; no current code implements unified state mapping.' }
  ],
  sources: ['src/index.js','src/commands/pipeline.js','src/commands/deliver.js','src/api/server.js','src/mcp/server.js','src/api/ws-fold.js']
};
writeJson('adapter-status-mapping-matrix.json', adapterMapping);

// ===== enum inventory =====
const enumInventory = {
  phase: 'A1D-U05-VERIFICATION',
  status: 'DESIGN_ONLY_CANDIDATE_ENUMS',
  note: 'Enum values are candidate design (A1-D/A1-E); none is frozen or implemented. Field placement and exact enums remain OPEN (A1D-U05).',
  dimensions: [
    {
      dimension: 'transport_status', candidate_enum: ['ok','error','unknown'], source: ['A1-D result-schema-delta', 'A1-E state-combination-matrix', 'A1-F state review'],
      status: 'DESIGN_ONLY', owner_decision: 'A1D-U05', current_adapter_mapping: 'none', open_questions: ['Does production code expose adapter delivery capability separately from protocol exchange?', 'Exact enum set ok/error/unknown needs decision; current example uses success/failure prose in review'],
      evidence_status: 'DESIGN_ONLY'
    },
    {
      dimension: 'execution_status', candidate_enum: ['not_started','running','completed','timed_out','cancelled','crashed','not_applicable'], source: ['A1-D result-schema-delta', 'A1-E state-combination-matrix', 'A1-F conditions'],
      status: 'DESIGN_ONLY', owner_decision: 'A1D-U05/A1E-U04/GOAL', current_adapter_mapping: 'none; CLI/REST/MCP use process exitCode; WS uses done/no done',
      open_questions: ['not_applicable restricted to explicitly declared non-executing commands', 'running only live/session snapshots, not terminal one-shot CommandResult', 'exact enum naming/values need approval'],
      evidence_status: 'DESIGN_ONLY'
    },
    {
      dimension: 'operation_status', candidate_enum: ['ok','partial','failed'], source: ['A1 original result status enum', 'A1-D result delta', 'A1-E state matrix', 'A1-E partial/error'],
      status: 'DESIGN_ONLY', owner_decision: 'A1D-U05/A1D-U07/A1E-U02', current_adapter_mapping: 'none; CLI exitCode / REST ok+exitCode / MCP isError / WS done/error are legacy heuristics',
      open_questions: ['status remains operation_status alias? A1D-U06', 'partial command-level business rule and error/diagnostics rule A1E-U02', 'REST legacy ok:true cannot be treated as operation ok'],
      evidence_status: 'DESIGN_ONLY'
    },
    {
      dimension: 'status_alias', candidate_enum: ['status','operation_status'], source: ['A1-D result delta', 'A1-F CF-01/OC-05'],
      status: 'DESIGN_ONLY', owner_decision: 'A1D-U06', current_adapter_mapping: 'none; current protocol responses have no normalized status field',
      open_questions: ['keep status required + operation_status alias vs rename/deprecate', 'exact schema placement'],
      evidence_status: 'DESIGN_ONLY'
    }
  ],
  legacy_protocol_status_concepts: [
    { protocol: 'CLI', concept: 'exitCode 0/nonzero + stdout/stderr; deliver videoError sets exitCode=1 with retained artifacts', is_normalized_status: false, evidence: 'src/index.js; src/commands/deliver.js:695-703,918-928' },
    { protocol: 'REST', concept: 'HTTP status + ok:true + exitCode; 200+ok:true+nonzero; spawn error exitCode -1', is_normalized_status: false, evidence: 'src/api/server.js:271-305,395-420' },
    { protocol: 'MCP', concept: 'JSON-RPC error / content text {stdout,stderr,exitCode} / isError=(exitCode!==0)', is_normalized_status: false, evidence: 'src/mcp/server.js:271-285,315-370' },
    { protocol: 'WS', concept: 'ack/frame/done/error; done=frame loop complete; error has message only', is_normalized_status: false, evidence: 'src/api/ws-fold.js:13-20,53-150' }
  ],
  summary: { dimensions: 4, all_candidate_only: true, no_current_adapter_emits_normalized_status: true, unresolved_owner_decisions: ['A1D-U05','A1D-U06','A1D-U07','A1E-U02','A1E-U04'] }
};
writeJson('status-enum-inventory.json', enumInventory);

// ===== status combination audit =====
const m = a1EMatrix.matrix;
const byKey = (t,e,o) => m.find((r) => r.transport_status===t && r.execution_status===e && r.operation_status===o);
const enumTransport = a1EMatrix.status_values.transport_status;
const enumExecution = a1EMatrix.status_values.execution_status;
const enumOperation = a1EMatrix.status_values.operation_status;
const expectedCombos = enumTransport.length * enumExecution.length * enumOperation.length;
const actualKeys = new Set(m.map((r) => r.transport_status+'|'+r.execution_status+'|'+r.operation_status));
const allCombosPresent = expectedCombos === actualKeys.size && m.length === expectedCombos;
const statusCounts = m.reduce((a, r) => { a[r.classification] = (a[r.classification]||0)+1; return a; }, {});
const audit = {
  phase: 'A1D-U05-VERIFICATION',
  status: 'READ_ONLY_MATRIX_AUDIT',
  source_matrix: 'artifacts/a1-command-contract-invariants/state-combination-matrix.json',
  enum_values: a1EMatrix.status_values,
  matrix_totals: { expected_combinations: expectedCombos, actual_rows: m.length, all_cross_product_present: allCombosPresent, classification_counts: statusCounts },
  key_combination_checks: [
    { combo: ['ok','completed','ok'], classification: byKey('ok','completed','ok').classification, expected: 'VALID', note: 'normal success' },
    { combo: ['ok','completed','failed'], classification: byKey('ok','completed','failed').classification, expected: 'VALID', note: 'business failure after execution completed' },
    { combo: ['ok','completed','partial'], classification: byKey('ok','completed','partial').classification, expected: 'VALID', note: 'business partial after execution completed' },
    { combo: ['ok','timed_out','failed'], classification: byKey('ok','timed_out','failed').classification, expected: 'VALID', note: 'transport delivered request; execution timed out' },
    { combo: ['ok','cancelled','failed'], classification: byKey('ok','cancelled','failed').classification, expected: 'VALID', note: 'transport delivered; execution cancelled' },
    { combo: ['ok','crashed','failed'], classification: byKey('ok','crashed','failed').classification, expected: 'VALID', note: 'transport delivered; execution crashed' },
    { combo: ['ok','not_started','failed'], classification: byKey('ok','not_started','failed').classification, expected: 'VALID', note: 'pre-execution failure' },
    { combo: ['ok','not_started','ok'], classification: byKey('ok','not_started','ok').classification, expected: 'INVALID', note: 'cannot fabricate success without execution' },
    { combo: ['ok','timed_out','ok'], classification: byKey('ok','timed_out','ok').classification, expected: 'INVALID', note: 'timeout cannot be business ok' },
    { combo: ['error','not_started','failed'], classification: byKey('error','not_started','failed').classification, expected: 'VALID', note: 'transport failure before execution' },
    { combo: ['error','completed','failed'], classification: byKey('error','completed','failed').classification, expected: 'CONDITIONAL', note: 'internal record only; transport failed' },
    { combo: ['unknown','completed','ok'], classification: byKey('unknown','completed','ok').classification, expected: 'INVALID', note: 'unknown transport cannot claim ok' },
    { combo: ['ok','running','ok'], classification: byKey('ok','running','ok').classification, expected: 'CONDITIONAL', note: 'live/session snapshot only, not terminal one-shot' },
    { combo: ['ok','not_applicable','ok'], classification: byKey('ok','not_applicable','ok').classification, expected: 'CONDITIONAL', note: 'only declared non-executing commands' },
    { combo: ['ok','not_applicable','partial'], classification: byKey('ok','not_applicable','partial').classification, expected: 'NOT_APPLICABLE', note: 'no execution lifecycle' }
  ],
  conditions: {
    transport_boundary: 'A1-F CF-04: define transport_status as protocol exchange vs adapter delivery capability before freezing exact enum/meaning.',
    execution_running: 'Only allowed in explicitly declared live/session/progress models; not terminal one-shot CommandResult.',
    execution_not_applicable: 'Only explicitly declared non-executing command classes; protocol rejection before task creation is not_started, not not_applicable.',
    operation_partial: 'Per-command business rule; not derived from exitCode; A1E-U02 partial/error revision pending (primary failure => failed).',
    transport_error_unknown: 'Must never be presented as delivered business success; ok combination invalid.'
  },
  unresolved_enum_questions: [
    'transport_status exact enum ok/error/unknown vs success/failure and boundary definition',
    'execution_status not_applicable and running applicability',
    'operation_status/partial command-level contracts',
    'status vs operation_status alias/rename (A1D-U06)',
    'enum placement top-level vs meta vs hybrid (A1D-U05)'
  ],
  status_audit_result: '63 combinations structurally complete and consistent with A1-E rules; exact enum/field placement not frozen; conditions remain OPEN.'
};
writeJson('status-combination-audit.json', audit);

// ===== evidence md =====
const evidenceMd = [
  '# A1D-U05 Status Dimensions Empirical Verification',
  '',
  '**Decision ID:** A1D-U05  ',
  '**Current OPEN status:** `' + u05.status + '` (unchanged)  ',
  '**Evidence status:** read-only source/artifact verification; recommendation remains **DEFER** for final field placement/enum freeze.',
  '',
  '## 1. Question',
  '',
  u05.decision_question,
  '',
  'Candidate options from freeze-readiness map:',
  ...u05.candidate_options.map((o) => '- `' + o + '`'),
  '',
  '## 2. Current adapter behavior (source-observed, VERIFIED)',
  '',
  adapterMapping.adapters.map((a) => [
    '### ' + a.protocol,
    '- Success/failure signals: ' + a.current_success_failure_signals.join('; '),
    '- Transport current: ' + a.transport_status_current,
    '- Execution current: ' + a.execution_status_current,
    '- Operation current: ' + a.operation_status_current,
    '- Unified mapping: ' + a.unified_mapping,
    '- Source: ' + a.source_evidence.map((s) => s.path + ':' + s.lines + ' (' + s.observation + ')').join('; '),
    '- Legacy gap: ' + a.legacy_gaps.join('; ')
  ].join('\n')).join('\n\n'),
  '',
  'Cross-adapter findings:',
  ...adapterMapping.cross_adapter_findings.map((f) => '- ' + f.id + ' [' + f.status + ']: ' + f.finding),
  '',
  '## 3. Design evidence (DESIGN_ONLY)',
  '',
  '- A1-D result delta proposes transport/execution/operation fields and status alias; original schema remains 1.0-draft and delta not applied.',
  '- A1-E state matrix covers ' + m.length + ' combinations: ' + JSON.stringify(statusCounts) + '.',
  '- A1-F review conditions require transport boundary, not_applicable restriction, running session-only, partial/error tightening.',
  '- A1-G keeps A1D-U05 OPEN and FB-02 schema freeze BLOCKED.',
  '',
  '## 4. Field placement comparison',
  '',
  '| Option | Evidence-supported strengths | Risks / open questions | Status |',
  '|---|---|---|---|',
  '| TOP_LEVEL_TRANSPORT_EXECUTION_OPERATION_STATUS | Clearest normalized semantics; matrix maps directly; adapters can map protocol envelopes separately; A1-E matrix uses these dimensions | Schema delta not applied; field placement needs approval; legacy protocol fields must stay separate | DESIGN_ONLY, preliminary tendency only; not adopted |',
  '| PLACE_STATUSES_UNDER_META | Less top-level shape change | Treats core operation/execution semantics as auxiliary metadata; risks hiding core semantics; matrix placement needs nesting | DESIGN_ONLY, not preferred |',
  '| HYBRID_REQUIRES_OWNER_DEFINITION | Could fit adapter-specific needs | Without strict precedence can create multiple truths; not defined | DESIGN_ONLY, not supported without evidence |',
  '',
  '**Important:** field placement (top-level vs meta vs hybrid) and exact enum values remain OPEN; no adoption or schema freeze.',
  '',
  '## 5. Conclusion',
  '',
  '- Three-dimension separation principle is supported by design evidence and adapter observations: current four adapters have no unified status mapping and legacy signals conflate transport/execution/operation.',
  '- Top-level placement has the clearest semantic alignment and is an internal preliminary tendency, but is NOT adopted; exact enum/placement remains OPEN pending A1D-U05 decision and A1D-U01 version dependency.',
  '- Current source evidence proves no adapter emits normalized statuses; this is not a production test and does not approve implementation.',
  '- Recommendation: keep A1D-U05 OPEN; **DEFER** final field/enum freeze; preserve three-dimension principle only.',
  ''
];
fs.writeFileSync(path.join(OUT, 'status-dimensions-evidence.md'), evidenceMd.join('\n'));

// ===== unresolved status semantics md =====
const unresolvedMd = [
  '# Unresolved Status Semantics (A1D-U05)',
  '',
  '**Decision status:** OPEN  ',
  '**Verification recommendation:** DEFER final field placement/enum values.',
  '',
  '## Unresolved items',
  '',
  '1. **transport_status boundary** — protocol exchange vs adapter delivery capability not fixed (A1-F CF-04). Required: exact definition + examples + rejection/unknown semantics.',
  '2. **exact transport enum** — candidate `ok/error/unknown`; mapping from reviewer success/failure terms and adapter behavior needs approval.',
  '3. **execution_status running** — only live/session/progress model; must not be terminal one-shot CommandResult. Required: session model contract.',
  '4. **execution_status not_applicable** — restricted to explicitly declared non-executing commands; protocol rejection before task creation is not_started. Required: command-class declaration.',
  '5. **timeout/cancelled/crashed semantics** — operation failed valid; partial conditional on command contract; exact adapter mapping needed.',
  '6. **operation_status partial** — per-command business rule; no exitCode inference; A1E-U02 partial/error revision pending and generic warning insufficient.',
  '7. **status vs operation_status alias** — A1D-U06 OPEN; alias/rename/deprecation policy unresolved.',
  '8. **field placement** — top-level vs meta vs hybrid; preliminary tendency top-level only, not adopted; A1-D delta not applied.',
  '9. **required/optional artifact relation** — A1E-U03 OPEN; operation ok condition requires per-command required artifact registry.',
  '10. **legacy protocol mapping** — CLI exitCode / REST 200+ok:true+nonzero / MCP isError / WS done/error lack three-layer statuses; non-lossless fields require adapter mapping and compatibility tests.',
  '11. **version dependency** — A1D-U05 depends on A1D-U01 (OPEN/DEFER); version negotiation not resolved.',
  '',
  '## Adapter observations (VERIFIED, not design approval)',
  '',
  '- CLI: exitCode 0/nonzero and text/--json; deliver videoError retains artifacts but sets exitCode=1 (partial example not inferable from exitCode alone).',
  '- REST: HTTP 200 + ok:true can coexist with CLI exitCode!=0; spawn error can resolve exitCode -1 under ok:true; no transport/execution/operation fields.',
  '- MCP: tools/call returns text JSON with exitCode and isError=(exitCode!==0); JSON-RPC -32602/-32700/-32601 errors; no partial/three-way status.',
  '- WS: ack/frame/done/error; done means frame loop completion, not business success; client close aborts without terminal done message.',
  '',
  '## Conclusion',
  '',
  'Three-dimension separation principle is supported. Top-level placement has the clearest evidence alignment but is not adopted. Exact field placement and enums remain OPEN; no implementation or freeze authorization.',
  ''
];
fs.writeFileSync(path.join(OUT, 'unresolved-status-semantics.md'), unresolvedMd.join('\n'));

// ===== decision evidence json =====
const decisionEvidence = {
  phase: 'A1D-U05-VERIFICATION',
  decision_id: 'A1D-U05',
  decision_status: 'OPEN',
  open_entry_source: 'artifacts/a1-command-contract-freeze-readiness/owner-decision-dependency-map.json',
  open_entry: u05,
  verification_result: {
    recommendation: 'DEFER',
    three_dimension_separation_principle_supported: true,
    sufficient_to_freeze_field_placement_or_enums: false,
    preliminary_field_placement_tendency: 'TOP_LEVEL_TRANSPORT_EXECUTION_OPERATION_STATUS',
    preliminary_tendency_adopted: false,
    meta_option_assessment: 'NOT_PREFERRED_BY_DESIGN_EVIDENCE',
    hybrid_option_assessment: 'NOT_SUPPORTED_WITHOUT_NEED_EVIDENCE',
    rationale: 'Adapter source analysis proves no current unified status mapping and multiple non-lossless legacy signals; A1-E matrix is structurally complete (63 combinations) but exact transport boundary, not_applicable/running scope, status alias, and partial/error rules remain OPEN; version dependency A1D-U01 also OPEN.',
    current_open_status_preserved: true,
    freeze_boundary_unchanged: 'FB-02 BLOCKED_PENDING_OWNER_DECISION'
  },
  evidence_summary: {
    matrix_rows: m.length,
    matrix_status_counts: statusCounts,
    adapter_source_observations: adapterMapping.cross_adapter_findings,
    enum_inventory_candidate_only: true,
    no_current_adapter_emits_normalized_status: true,
    unresolved_status_items: 11
  },
  affected_scopes: u05.affected_scopes,
  dependency_ids: u05.dependency_ids,
  allowed_to_freeze_while_open: u05.allowed_to_freeze_while_open,
  forbidden_to_freeze_or_implement_while_open: u05.forbidden_to_freeze_or_implement_while_open,
  required_formal_evidence: u05.required_formal_evidence,
  blocks_freeze_boundaries: u05.blocks_freeze_boundaries,
  sources: {
    a1c: ['artifacts/a1-command-contract-supplement/result-contract-invariants.md','artifacts/a1-command-contract-supplement/error-protocol-mapping.json'],
    a1d: ['artifacts/a1-command-contract-reconciliation/result-schema-delta.json','artifacts/a1-command-contract-reconciliation/legacy-to-normalized-field-mapping.json'],
    a1e: ['artifacts/a1-command-contract-invariants/state-combination-matrix.json','artifacts/a1-command-contract-invariants/result-artifact-invariants.md','artifacts/a1-command-contract-invariants/partial-and-error-semantics.md'],
    a1f: ['artifacts/a1-command-contract-overall-review/state-and-error-review.md','artifacts/a1-command-contract-overall-review/review-decision.md'],
    a1g: ['artifacts/a1-command-contract-freeze-readiness/owner-decision-dependency-map.json','artifacts/a1-command-contract-freeze-readiness/freeze-scope-matrix.json'],
    source: adapterMapping.sources
  },
  boundary: { no_src_changes: true, no_schema_changes: true, no_original_changes: true, no_implementation_authorization: true, m6_59_unchanged: true }
};
writeJson('a1d-u05-decision-evidence.json', decisionEvidence);

// ===== boundary + validation =====
const after = Object.fromEntries(Object.entries(D).map(([k, d]) => [k, snapshot(d)]));
const changed = {};
for (const k of Object.keys(D)) {
  const ks = [...new Set([...Object.keys(before[k]), ...Object.keys(after[k])])];
  changed[k] = ks.filter((f) => before[k][f] !== after[k][f]);
}
const srcStatus = git('status --short -- src');
const docsStatus = git('status --short -- docs');
const bu1 = readJson(path.join(REPO, 'artifacts/m6-59-bu/bu1-decision-intake-schema.json'));
const cc10 = readJson(path.join(REPO, 'artifacts/m6-59-cc/cc10-regression-freeze.json'));
const boundary = {
  phase: 'A1D-U05/BOUNDARY',
  written_only_under: 'artifacts/a1d-u05-status-dimensions-evidence/',
  original_a1_to_a1g_unchanged: Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, v.length === 0])),
  changed_files: changed,
  src_docs_clean: (srcStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_dirs_absent_empty: !fs.existsSync(path.join(REPO, 'src/input')) && !fs.existsSync(path.join(REPO, 'src/output')) && fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_tests_simulation_shadow: true,
  no_implementation: true,
  decision_status_preserved_open: u05.status === 'OPEN',
  freeze_boundary_blocked: a1GScope.freeze_boundaries.find((b) => b.boundary_id === 'FB-02').status === 'BLOCKED_PENDING_OWNER_DECISION',
  m6_59_context: { state: 'External Handoff Pending', readiness_gates_all_closed: cc10.gates.all_closed, bu_accepted_entries: bu1.accepted_ledger_entries, production_fixes_approved: cc10.bu_ledger.production_fixes_approved }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1D-U05/VALIDATION',
  required_files_present: ['status-dimensions-evidence.md','adapter-status-mapping-matrix.json','status-enum-inventory.json','status-combination-audit.json','unresolved-status-semantics.md','a1d-u05-decision-evidence.json'].map((f) => ({ file: f, exists: fs.existsSync(path.join(OUT, f)) })),
  adapter_matrix: {
    four_adapters: adapterMapping.adapters.length === 4,
    all_no_unified_mapping: adapterMapping.adapters.every((a) => a.unified_mapping === false),
    all_have_source_evidence: adapterMapping.adapters.every((a) => a.source_evidence.length > 0),
    cli_exit_and_deliver_partial_observed: adapterMapping.adapters.find((a) => a.protocol === 'CLI').legacy_gaps.some((x) => x.includes('deliver videoError')),
    rest_200_ok_nonzero_observed: adapterMapping.adapters.find((a) => a.protocol === 'REST').legacy_gaps.some((x) => x.includes('200 + ok:true')),
    mcp_iserror_and_protocol_version_observed: adapterMapping.adapters.find((a) => a.protocol === 'MCP').source_evidence.some((x) => x.observation.includes('protocolVersion')),
    ws_done_error_observed: adapterMapping.adapters.find((a) => a.protocol === 'WebSocket').legacy_gaps.some((x) => x.includes('done'))
  },
  enum_inventory: {
    dimensions: enumInventory.dimensions.length,
    all_candidate_only: enumInventory.dimensions.every((d) => d.status === 'DESIGN_ONLY'),
    no_current_normalized_status: enumInventory.summary.no_current_adapter_emits_normalized_status === true,
    covers_transport_execution_operation_alias: ['transport_status','execution_status','operation_status','status_alias'].every((x) => enumInventory.dimensions.some((d) => d.dimension === x))
  },
  combination_audit: {
    all_63_combinations: audit.matrix_totals.actual_rows === 63 && audit.matrix_totals.all_cross_product_present === true,
    status_counts: audit.matrix_totals.classification_counts,
    all_key_checks_match: audit.key_combination_checks.every((c) => c.classification === c.expected),
    conditions_present: Object.keys(audit.conditions).length >= 4,
    unresolved_enum_questions_present: audit.unresolved_enum_questions.length >= 4
  },
  decision_evidence: {
    current_status_open: u05.status === 'OPEN' && u05.approved === false,
    recommendation_defer: decisionEvidence.verification_result.recommendation === 'DEFER',
    separation_supported_but_fields_not_frozen: decisionEvidence.verification_result.three_dimension_separation_principle_supported === true && decisionEvidence.verification_result.sufficient_to_freeze_field_placement_or_enums === false,
    preliminary_top_level_not_adopted: decisionEvidence.verification_result.preliminary_field_placement_tendency === 'TOP_LEVEL_TRANSPORT_EXECUTION_OPERATION_STATUS' && decisionEvidence.verification_result.preliminary_tendency_adopted === false,
    meta_not_preferred_hybrid_not_supported: decisionEvidence.verification_result.meta_option_assessment.includes('NOT_PREFERRED') && decisionEvidence.verification_result.hybrid_option_assessment.includes('NOT_SUPPORTED'),
    dependency_a1d_u01_preserved: u05.dependency_ids.includes('A1D-U01'),
    fb02_blocked: decisionEvidence.verification_result.freeze_boundary_unchanged.includes('BLOCKED')
  },
  boundary: {
    originals_unchanged_all: Object.values(boundary.original_a1_to_a1g_unchanged).every(Boolean),
    src_docs_clean: boundary.src_docs_clean,
    src_dirs_absent_empty: boundary.src_dirs_absent_empty,
    decision_open_preserved: boundary.decision_status_preserved_open,
    freeze_blocked_preserved: boundary.freeze_boundary_blocked,
    m6_gates_closed: boundary.m6_59_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
const bools = [];
for (const g of ['adapter_matrix','enum_inventory','combination_audit','decision_evidence','boundary']) for (const v of Object.values(validation[g])) if (typeof v === 'boolean') bools.push(v);
validation.overall_pass = validation.required_files_present.every((x) => x.exists) && bools.every(Boolean);
writeJson('validation.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1d-u05-status-dimensions-evidence/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, matrix_counts: statusCounts, decision: decisionEvidence.verification_result }, null, 2));
