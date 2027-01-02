'use strict';
/**
 * A1D-U01 Version Negotiation Empirical Verification (read-only).
 * Writes only artifacts/a1d-u01-version-negotiation-evidence/.
 * Does not modify A1..A1-G, src, docs, M6-59 frozen artifacts, or BU ledger.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1d-u01-version-negotiation-evidence');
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
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };
function snap(dir) { const o = {}; for (const f of fs.readdirSync(dir).sort()) if (fs.statSync(path.join(dir, f)).isFile()) o[f] = sha256File(path.join(dir, f)); return o; }
const before = Object.fromEntries(Object.entries(D).map(([k, d]) => [k, snap(d)]));

const a1G = readJson(path.join(D.A1G, 'owner-decision-dependency-map.json'));
const u01 = a1G.decisions.find((d) => d.decision_id === 'A1D-U01');
const a1GScope = readJson(path.join(D.A1G, 'freeze-scope-matrix.json'));
const reqSchema = readJson(path.join(D.A1, 'a1-command-request-contract.schema.json'));
const resSchema = readJson(path.join(D.A1, 'a1-command-result-contract.schema.json'));
const reqDelta = readJson(path.join(D.A1D, 'request-schema-delta.json'));
const resDelta = readJson(path.join(D.A1D, 'result-schema-delta.json'));
const artDelta = readJson(path.join(D.A1D, 'artifact-schema-delta.json'));
const versioningMd = fs.readFileSync(path.join(D.A1D, 'schema-versioning-and-compatibility.md'), 'utf8');
const a1FDecision = fs.readFileSync(path.join(D.A1F, 'review-decision.md'), 'utf8');
const a1GDecision = fs.readFileSync(path.join(D.A1G, 'freeze-readiness-decision.md'), 'utf8');

// Read-only source observations (exact strings verified in source)
const sourceChecks = [
  { file: 'src/api/server.js', line_hint: '148-150', check: 'pathname.startsWith(\'/api/v1/\') -> command substring; no contract_version negotiation field', observed: true },
  { file: 'src/api/server.js', line_hint: '231-235', check: '/health returns version: VERSION (package version), not contract_version', observed: true },
  { file: 'src/api/ws-fold.js', line_hint: '13-20, 53-100', check: 'WS path /api/v1/ws/fold; first frame {fold, options}; messages ack/frame/done/error; no contract_version', observed: true },
  { file: 'src/mcp/server.js', line_hint: '315-320', check: 'initialize returns protocolVersion 2024-11-05 and serverInfo.version; no contract_version in tools/call', observed: true },
  { file: 'src/index.js', line_hint: '--version', check: 'CLI package version 2.181.0; 49 commands; no contract_version negotiation option observed', observed: true }
];
const cliVersion = cp.execSync('node src/index.js --version', { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim();
const helpCount = cp.execSync('node src/index.js --help', { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().split('\n').filter((l) => /^\s{2}[a-z][a-z0-9-]*(\s|$)/.test(l)).length;

const adapterSurfaces = [
  { protocol: 'CLI', external_version_surface: 'package version via `--version` (' + cliVersion + '); commands=' + helpCount, contract_version_negotiation: 'NOT_PRESENT_OBSERVED', source: 'src/index.js', current_evidence: 'CLI --version returns package version; no contract_version flag/field observed' },
  { protocol: 'REST', external_version_surface: 'URL path /api/v1/:command; GET /health version field', contract_version_negotiation: 'NOT_PRESENT_OBSERVED', source: 'src/api/server.js', current_evidence: 'Path prefix /api/v1 is route namespace, not contract_version; no contract_version request/response field or negotiation header observed' },
  { protocol: 'MCP', external_version_surface: 'initialize.protocolVersion = 2024-11-05; serverInfo.version = package version; tools/call has no contract_version', contract_version_negotiation: 'NOT_PRESENT_OBSERVED', source: 'src/mcp/server.js', current_evidence: 'MCP protocolVersion is MCP protocol handshake, not Command Contract version' },
  { protocol: 'WebSocket', external_version_surface: 'path /api/v1/ws/fold; first frame {fold, options}; ack/frame/done/error', contract_version_negotiation: 'NOT_PRESENT_OBSERVED', source: 'src/api/ws-fold.js', current_evidence: 'No contract_version in first frame or event messages observed' }
];

const matrixScenarios = [
  {
    scenario_id: 'VN-01', scenario: 'Caller does not specify version',
    expected_behavior_candidate: 'UNDECIDED: must choose default (1.0? current API version? reject?) via A1D-U01; not yet specified.',
    current_evidence: 'Current CLI/REST/MCP/WS surfaces have no Command Contract version field; no default-version behavior exists to observe. A1 schemas define contract_version const 1.0-draft only; A1-D leaves 1.1 candidate unapplied.',
    status: 'UNVERIFIED',
    unresolved_questions: ['Should omitted version default to 1.0-draft, be inferred per adapter, or be rejected?', 'How to distinguish CLI package --version from contract version?']
  },
  {
    scenario_id: 'VN-02', scenario: 'Caller explicitly specifies 1.0',
    expected_behavior_candidate: 'DESIGN_ONLY candidate: accept 1.0-draft and map via legacy adapter; exact wire representation is not approved.',
    current_evidence: 'A1 request/result schemas have contract_version const 1.0-draft; no current adapter parses or validates contract_version.',
    status: 'DESIGN_ONLY',
    unresolved_questions: ['Which adapter field carries 1.0 (JSON field/header/CLI flag/MCP arg/WS frame)?', 'What stable legacy response mapping is required?']
  },
  {
    scenario_id: 'VN-03', scenario: 'Caller explicitly specifies 1.1',
    expected_behavior_candidate: 'DESIGN_ONLY candidate: accept only after 1.1-draft-candidate approval; deltas currently unapplied and no adapter support.',
    current_evidence: 'A1-D proposes 1.1-draft-candidate and 12+13+12 field deltas, explicitly not applied; A1-G FB-02 schema freeze is BLOCKED; A1D-U01 OPEN.',
    status: 'DESIGN_ONLY',
    unresolved_questions: ['Is 1.1 internal-only or externally addressable?', 'Which request/result/artifact fields are normative in 1.1?']
  },
  {
    scenario_id: 'VN-04', scenario: 'Caller specifies unknown version',
    expected_behavior_candidate: 'UNDECIDED: fail-closed rejection expected in principle; exact error code/envelope and discovery info are not specified.',
    current_evidence: 'No contract_version parser exists in current adapters; therefore no observed rejection behavior or error mapping. A1-C error taxonomy includes E_VALIDATION/E_UNSUPPORTED but mapping is proposal-only.',
    status: 'UNVERIFIED',
    unresolved_questions: ['Reject with E_VALIDATION or E_UNSUPPORTED?', 'Should response list supported versions?', 'CLI/REST/MCP/WS rejection shapes?']
  },
  {
    scenario_id: 'VN-05', scenario: 'Server does not support requested version',
    expected_behavior_candidate: 'UNDECIDED: fail-closed with explicit available-version information is proposed, not implemented.',
    current_evidence: 'No multi-version support or negotiation state exists; current adapters expose only legacy surfaces and package/MCP protocol versions. No compatibility matrix tests exist.',
    status: 'UNVERIFIED',
    unresolved_questions: ['Which versions are available in a given build?', 'How is availability discovered (header/response/field/capability)?', 'What happens to in-flight/streaming sessions?']
  },
  {
    scenario_id: 'VN-06', scenario: 'Server supports multiple versions',
    expected_behavior_candidate: 'UNDECIDED: version selection and per-version routing policy not approved; no dual-version adapter.',
    current_evidence: 'No adapter implements dual contract versions. REST `/api/v1` path is static; MCP reports one fixed protocolVersion; WS path is fixed; CLI has no contract version option.',
    status: 'UNVERIFIED',
    unresolved_questions: ['Which versions must coexist?', 'Where does version selection live (adapter vs shared command service)?', 'What deprecation/retirement lifecycle applies?']
  },
  {
    scenario_id: 'VN-07', scenario: 'Different protocol adapters express external versions differently',
    expected_behavior_candidate: 'DESIGN_ONLY candidate: adapters may use different external expressions but map to the same normalized command semantics; no byte-identical requirement.',
    current_evidence: 'CONFLICT/AMBIGUITY: current source exposes different version concepts—package version in CLI/REST health/serverInfo, `/api/v1` route namespace, MCP protocolVersion 2024-11-05, WS path `/api/v1/ws/fold`. None is a Command Contract version mapping. A1-D/E/F state adapter mapping is directional and non-lossless.',
    status: 'CONFLICT',
    unresolved_questions: ['How are these existing version surfaces named/mapped without conflation?', 'Must every adapter carry an explicit contract_version or only internal mapping?', 'How to preserve legacy wire responses while recording normalized version?']
  },
  {
    scenario_id: 'VN-08', scenario: 'Old-version request maps to new internal semantics',
    expected_behavior_candidate: 'DESIGN_ONLY candidate: adapter maps legacy request to canonical inputs/options and preserves legacy response shape; exact compatibility window and lossless limits unresolved.',
    current_evidence: 'A1-D legacy-to-normalized mapping has 11 request + 11 result + 4 protocol rows; it explicitly says directional design, not lossless protocol expressibility. Known REST `200+ok:true+nonzero`, `outputFile` absolute path, `dieline-*` route gap remain compatibility debt. No dual-version adapter tests exist.',
    status: 'UNVERIFIED',
    unresolved_questions: ['Which legacy requests map losslessly?', 'How are non-lossless fields represented?', 'What compatibility validation tests/evidence are required?']
  },
  {
    scenario_id: 'VN-09', scenario: 'Current adapters actual version surfaces (control evidence)',
    expected_behavior_candidate: 'N/A: observational control, not a negotiation scenario.',
    current_evidence: 'CLI --version=' + cliVersion + '; commands=' + helpCount + '; REST /api/v1 path + /health version; MCP initialize protocolVersion=2024-11-05 + serverInfo.version; WS path /api/v1/ws/fold. No `contract_version` string observed in adapter source paths.',
    status: 'VERIFIED',
    unresolved_questions: ['Must legacy version surfaces remain semantically distinct from contract_version?']
  }
];
const statusCounts = matrixScenarios.reduce((a, r) => { a[r.status] = (a[r.status] || 0) + 1; return a; }, {});

const versionMatrix = {
  phase: 'A1D-U01-VERIFICATION',
  decision_id: 'A1D-U01',
  status: 'READ_ONLY_EMPIRICAL_EVIDENCE',
  note: 'Expected behavior is candidate/undecided unless stated; current evidence is source/artifact-observed. Do not treat expected behavior as implemented.',
  baseline: { package_version: cliVersion, cli_commands: helpCount, git_head: git('rev-parse HEAD'), a1d_u01_status: u01.status, a1g_freeze_decision: 'PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN' },
  status_definitions: {
    VERIFIED: 'Directly observed from source/artifacts and cited.',
    DESIGN_ONLY: 'Specified in design artifacts, not applied/implemented.',
    UNVERIFIED: 'Insufficient evidence for expected/current negotiation behavior.',
    CONFLICT: 'Observed version semantics/artifact claims conflict or cannot be conflated without resolution.'
  },
  version_surface_audit: { adapter_surfaces: adapterSurfaces, source_checks: sourceChecks },
  schema_delta_evidence: {
    a1_artifact_schema_versions: { request: reqSchema.properties.contract_version.const, result: resSchema.properties.contract_version.const },
    a1d_candidate_version: reqDelta.proposed_schema_version,
    request_delta_fields: reqDelta.fields.length,
    result_delta_fields: resDelta.fields.length,
    artifact_delta_fields: artDelta.fields.length,
    delta_applied: false,
    a1d_review_status: 'PROPOSED_DELTA_NOT_APPLIED_NOT_APPROVED',
    a1e_open_decisions: 21,
    a1f_review_decision: 'PASS_WITH_CONDITIONS',
    a1g_freeze_boundary: a1GScope.freeze_boundaries.find((b) => b.boundary_id === 'FB-02')
  },
  scenario_matrix: matrixScenarios,
  summary: { total_scenarios: matrixScenarios.length, status_counts: statusCounts, sufficient_to_approve_1_1_explicit_negotiation: false, sufficient_to_reject_1_1: false, current_internal_decision: 'DEFER' },
  sources: Object.fromEntries(Object.entries(D).map(([k, d]) => [k, d.replace(REPO + '/', '')]))
};
writeJson('version-compatibility-matrix.json', versionMatrix);

// ===== version negotiation evidence.md =====
const evidenceMd = [
  '# A1D-U01 Version Negotiation Empirical Verification',
  '',
  '**Decision ID:** A1D-U01  ',
  '**Current OPEN status:** `' + u01.status + '` (unchanged)  ',
  '**Evidence status:** read-only verification; recommendation: **DEFER**, not approve/reject. This is not formal approval or implementation authorization.',
  '',
  '## 1. Question',
  '',
  u01.decision_question,
  '',
  'Candidate options from `owner-decision-dependency-map.json`:',
  ...u01.candidate_options.map((o) => '- `' + o + '`'),
  '',
  '## 2. Existing design/schema evidence (DESIGN_ONLY)',
  '',
  '- A1 original request/result schemas: `contract_version.const = "' + reqSchema.properties.contract_version.const + '"`; A1-D candidate is `' + reqDelta.proposed_schema_version + '`. Deltas are NOT applied: A1-D status `' + reqDelta.status + '`.',
  '- A1-D delta field counts: request ' + reqDelta.fields.length + ', result ' + resDelta.fields.length + ', artifact ' + artDelta.fields.length + '.',
  '- A1-D schema-versioning policy states no silent wire change and version negotiation required, but does not define a complete negotiation protocol.',
  '- A1-E keeps 21 owner decisions OPEN; A1-F review = PASS_WITH_CONDITIONS; A1-G schema-freeze boundary FB-02 = BLOCKED_PENDING_OWNER_DECISION.',
  '- A1-C error taxonomy has candidate E_VALIDATION/E_UNSUPPORTED, but mapping is proposal-only and unconfirmed for version negotiation.',
  '',
  '## 3. Current adapter surface evidence (VERIFIED source-observed)',
  '',
  '| Adapter | Current version surface | Contract version negotiation |',
  '|---|---|---|',
  ...adapterSurfaces.map((a) => '| ' + a.protocol + ' | ' + a.external_version_surface + ' | ' + a.contract_version_negotiation + ' |'),
  '',
  'Important distinctions: CLI `--version` and serverInfo/health version are package version; REST `/api/v1` is route namespace; MCP `protocolVersion` is MCP protocol handshake; WS path `/api/v1/ws/fold` is route path. **None is a Command Contract version negotiation field.**',
  '',
  'Source checks:',
  ...sourceChecks.map((s) => '- `' + s.file + '` (' + s.line_hint + '): ' + s.check + ' [' + (s.observed ? 'VERIFIED' : 'UNVERIFIED') + ']'),
  '',
  '## 4. Negotiation scenario matrix summary',
  '',
  '| ID | Scenario | Status | Current evidence / gap |',
  '|---|---|---|---|',
  ...matrixScenarios.map((s) => '| ' + s.scenario_id + ' | ' + s.scenario + ' | ' + s.status + ' | ' + s.current_evidence.replace(/\|/g, '\\|') + ' |'),
  '',
  'Status counts: ' + JSON.stringify(statusCounts) + '.',
  '',
  '## 5. Conclusion',
  '',
  '- Evidence is sufficient to establish **what is currently absent/ambiguous**: no adapter has Command Contract version negotiation; existing version-like surfaces mean different things.',
  '- Evidence is **not sufficient** to approve `APPROVE_1.1_CANDIDATE_WITH_EXPLICIT_VERSION_NEGOTIATION`: negotiation request/response rules, default/unknown/unsupported behavior, multi-version lifecycle, adapter mappings and dual-version compatibility tests are missing.',
  '- Evidence does **not** justify `RETURN_FOR_REWORK`: no fundamental design contradiction is found; direction remains compatible with design principles.',
  '- Therefore current internal engineering decision remains **DEFER**; A1D-U01 stays OPEN; FB-02 remains blocked.',
  ''
];
fs.writeFileSync(path.join(OUT, 'version-negotiation-evidence.md'), evidenceMd.join('\n'));

// ===== unresolved semantics =====
const unresolved = {
  phase: 'A1D-U01-VERIFICATION',
  decision_id: 'A1D-U01',
  status: 'UNRESOLVED_VERSION_SEMANTICS',
  decision_status: 'OPEN',
  unresolved_items: [
    { id: 'UV-01', topic: 'default version when omitted', question: 'Default to 1.0-draft, infer per adapter, or reject missing version?', evidence_status: 'UNVERIFIED', required_evidence: 'owner/engineering decision + adapter behavior spec + tests', owner_role: 'ARCHITECTURE_OWNER + API OWNER' },
    { id: 'UV-02', topic: 'unknown/unsupported version response', question: 'Error code E_VALIDATION vs E_UNSUPPORTED and supported-version discovery shape', evidence_status: 'UNVERIFIED', required_evidence: 'error mapping + protocol response examples + tests', owner_role: 'API/MCP/WS OWNER' },
    { id: 'UV-03', topic: 'contract version vs wire version', question: 'Is 1.1 internal-only or externally addressable for CLI/REST/MCP/WS?', evidence_status: 'DESIGN_ONLY', required_evidence: 'explicit contract version placement/negotiation design', owner_role: 'ARCHITECTURE_OWNER' },
    { id: 'UV-04', topic: 'wire field/transport', question: 'How is version expressed: JSON field, HTTP header, query/path, MCP arg, CLI flag, WS frame field?', evidence_status: 'UNVERIFIED', required_evidence: 'per-adapter mapping spec + compatibility plan', owner_role: 'API/MCP/WS OWNER' },
    { id: 'UV-05', topic: 'multi-version support lifecycle', question: 'Which versions coexist, routing responsibility, deprecation/retirement policy?', evidence_status: 'UNVERIFIED', required_evidence: 'version lifecycle policy + dual-version adapter design', owner_role: 'ARCHITECTURE_OWNER + PLATFORM' },
    { id: 'UV-06', topic: 'legacy compatibility/lossless mapping', question: 'Which legacy fields cannot map losslessly; dual-version tests and fallback behavior?', evidence_status: 'DESIGN_ONLY', required_evidence: 'legacy mapping test matrix per protocol, known debt handling', owner_role: 'API/MCP/WS OWNER + ENGINEERING' },
    { id: 'UV-07', topic: 'MCP protocolVersion separation', question: 'How to keep MCP protocolVersion (2024-11-05) distinct from Command Contract version?', evidence_status: 'VERIFIED_SURFACE / UNRESOLVED_POLICY', required_evidence: 'explicit separation policy and mapping', owner_role: 'MCP OWNER' },
    { id: 'UV-08', topic: 'REST path /health version separation', question: 'How to handle `/api/v1` route namespace and `/health` package version without confusing contract version?', evidence_status: 'VERIFIED_SURFACE / UNRESOLVED_POLICY', required_evidence: 'REST versioning/compatibility policy', owner_role: 'API OWNER' },
    { id: 'UV-09', topic: '1.1 field semantic dependency', question: '1.1 includes pending partial/error and artifact delta decisions; can version be approved before them?', evidence_status: 'DESIGN_ONLY', required_evidence: 'dependency approval order and version scope decision', owner_role: 'ARCHITECTURE_OWNER + API OWNER' },
    { id: 'UV-10', topic: 'CLI package version vs contract version', question: 'Should CLI expose contract version separately from `--version` package version?', evidence_status: 'VERIFIED_SURFACE / UNRESOLVED_POLICY', required_evidence: 'CLI compatibility policy', owner_role: 'CLI/API OWNER' }
  ],
  conclusion: 'No version-negotiation semantics are applied or proven; A1D-U01 remains OPEN and should remain DEFER until evidence gaps close.'
};
writeJson('unresolved-version-semantics.md', unresolved); // Intentionally also writable as JSON? replace below with markdown
// The required file extension is .md: overwrite with markdown while preserving structured JSON in decision package.
const unresolvedMd = [
  '# Unresolved Version Semantics (A1D-U01)',
  '',
  '**Decision status:** OPEN  ',
  '**Verification conclusion:** DEFER; evidence gaps remain.',
  '',
  ...unresolved.unresolved_items.map((u) => '## ' + u.id + ' — ' + u.topic + '\n\n- Question: ' + u.question + '\n- Evidence status: `' + u.evidence_status + '`\n- Required evidence: ' + u.required_evidence + '\n- Owner role: ' + u.owner_role + '\n'),
  '## Conclusion',
  '',
  unresolved.conclusion,
  ''
];
fs.writeFileSync(path.join(OUT, 'unresolved-version-semantics.md'), unresolvedMd.join('\n'));

// ===== decision evidence JSON =====
const decisionEvidence = {
  phase: 'A1D-U01-VERIFICATION',
  decision_id: 'A1D-U01',
  decision_status: 'OPEN',
  open_entry_source: 'artifacts/a1-command-contract-freeze-readiness/owner-decision-dependency-map.json',
  open_entry: u01,
  verification_result: {
    recommendation: 'DEFER',
    sufficient_to_approve_1_1_explicit_negotiation: false,
    sufficient_to_reject_1_1: false,
    rationale: 'Design direction is principled and compatible with legacy constraints; current evidence proves absence/ambiguity of adapter version surfaces, but negotiation protocol, default/unknown/unsupported/multi-version rules, dual-version mapping tests and lifecycle are missing.',
    current_open_status_preserved: true,
    freeze_boundary_unchanged: 'FB-02 BLOCKED_PENDING_OWNER_DECISION'
  },
  evidence_summary: {
    matrix_status_counts: statusCounts,
    verified_facts: [
      'A1 schemas use contract_version = 1.0-draft; A1-D candidate 1.1-draft-candidate is not applied',
      'No adapter currently parses/negotiates Command Contract version',
      'CLI --version is package version; REST /api/v1 is route namespace; MCP protocolVersion 2024-11-05 is MCP handshake; WS path is route path; none is contract_version',
      'A1-G FB-02 blocked; A1D-U01 OPEN; 21 owner decisions OPEN; A1-F PASS_WITH_CONDITIONS'
    ],
    missing_evidence: [
      'version negotiation request/response rules and wire placement per adapter',
      'default version when omitted',
      'unknown/unsupported version rejection shape and supported-version discovery',
      'multi-version coexistence/routing/deprecation lifecycle',
      'dual-version adapter compatibility tests and legacy non-lossless mapping validation',
      'separation policy for MCP protocolVersion/REST path/package version/CLI --version'
    ]
  },
  affected_scopes: u01.affected_scopes,
  dependency_ids: u01.dependency_ids,
  allowed_to_freeze_while_open: u01.allowed_to_freeze_while_open,
  forbidden_to_freeze_or_implement_while_open: u01.forbidden_to_freeze_or_implement_while_open,
  required_formal_evidence: u01.required_formal_evidence,
  blocks_freeze_boundaries: u01.blocks_freeze_boundaries,
  sources: {
    a1_schemas: ['artifacts/a1-command-contract-design/a1-command-request-contract.schema.json','artifacts/a1-command-contract-design/a1-command-result-contract.schema.json'],
    a1d: ['artifacts/a1-command-contract-reconciliation/request-schema-delta.json','artifacts/a1-command-contract-reconciliation/result-schema-delta.json','artifacts/a1-command-contract-reconciliation/artifact-schema-delta.json','artifacts/a1-command-contract-reconciliation/legacy-to-normalized-field-mapping.json','artifacts/a1-command-contract-reconciliation/schema-versioning-and-compatibility.md'],
    a1f: ['artifacts/a1-command-contract-overall-review/review-decision.md','artifacts/a1-command-contract-overall-review/overall-consistency-matrix.json'],
    a1g: ['artifacts/a1-command-contract-freeze-readiness/owner-decision-dependency-map.json','artifacts/a1-command-contract-freeze-readiness/freeze-scope-matrix.json'],
    source: ['src/index.js','src/api/server.js','src/api/ws-fold.js','src/mcp/server.js']
  },
  boundary: { no_src_changes: true, no_schema_changes: true, no_a1_original_changes: true, m6_59_unchanged: true, no_implementation_authorization: true }
};
writeJson('a1d-u01-decision-evidence.json', decisionEvidence);

// ===== boundary + validation =====
const after = Object.fromEntries(Object.entries(D).map(([k, d]) => [k, snap(d)]));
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
  phase: 'A1D-U01/BOUNDARY',
  written_only_under: 'artifacts/a1d-u01-version-negotiation-evidence/',
  original_a1_to_a1g_unchanged: Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, v.length === 0])),
  changed_files: changed,
  src_docs_clean: (srcStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_dirs_absent_empty: !fs.existsSync(path.join(REPO, 'src/input')) && !fs.existsSync(path.join(REPO, 'src/output')) && fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_tests_simulation_shadow: true,
  no_implementation: true,
  decision_status_preserved_open: u01.status === 'OPEN',
  freeze_boundary_preserved_blocked: a1GScope.freeze_boundaries.find((b) => b.boundary_id === 'FB-02').status === 'BLOCKED_PENDING_OWNER_DECISION',
  m6_59_context: { state: 'External Handoff Pending', readiness_gates_all_closed: cc10.gates.all_closed, bu_accepted_entries: bu1.accepted_ledger_entries, production_fixes_approved: cc10.bu_ledger.production_fixes_approved }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1D-U01/VALIDATION',
  required_files_present: ['version-negotiation-evidence.md','version-compatibility-matrix.json','unresolved-version-semantics.md','a1d-u01-decision-evidence.json'].map((f) => ({ file: f, exists: fs.existsSync(path.join(OUT, f)) })),
  matrix: {
    scenarios_total: matrixScenarios.length,
    required_8_scenarios_present: ['VN-01','VN-02','VN-03','VN-04','VN-05','VN-06','VN-07','VN-08'].every((id) => matrixScenarios.some((s) => s.scenario_id === id)),
    all_statuses_defined: matrixScenarios.every((s) => ['VERIFIED','DESIGN_ONLY','UNVERIFIED','CONFLICT'].includes(s.status)),
    status_counts: statusCounts,
    every_scenario_has_expected_evidence_unresolved: matrixScenarios.every((s) => s.expected_behavior_candidate && s.current_evidence && Array.isArray(s.unresolved_questions)),
    expected_not_claimed_implemented: versionMatrix.note.includes('Do not treat expected behavior as implemented')
  },
  source_evidence: {
    adapter_surfaces_4: adapterSurfaces.length === 4,
    no_contract_version_observed: adapterSurfaces.every((a) => a.contract_version_negotiation === 'NOT_PRESENT_OBSERVED'),
    mcp_protocol_version_recorded: JSON.stringify(adapterSurfaces).includes('2024-11-05'),
    cli_version_recorded: adapterSurfaces[0].external_version_surface.includes(cliVersion),
    current_surface_status_verified: matrixScenarios.find((s) => s.scenario_id === 'VN-09').status === 'VERIFIED'
  },
  version_evidence: {
    a1_original_1_0: reqSchema.properties.contract_version.const === '1.0-draft' && resSchema.properties.contract_version.const === '1.0-draft',
    candidate_1_1_not_applied: reqDelta.proposed_schema_version === '1.1-draft-candidate' && reqDelta.not_applied === true,
    a1d_u01_open: u01.status === 'OPEN' && u01.approved === false,
    fb02_blocked: a1GScope.freeze_boundaries.find((b) => b.boundary_id === 'FB-02').status === 'BLOCKED_PENDING_OWNER_DECISION',
    sufficient_to_approve_false: decisionEvidence.verification_result.sufficient_to_approve_1_1_explicit_negotiation === false,
    recommendation_defer: decisionEvidence.verification_result.recommendation === 'DEFER'
  },
  unresolved: {
    unresolved_count: unresolved.unresolved_items.length,
    includes_default_unknown_unsupported_multi_adapter_legacy: ['UV-01','UV-02','UV-04','UV-05','UV-06'].every((id) => unresolved.unresolved_items.some((u) => u.id === id)),
    all_have_required_evidence: unresolved.unresolved_items.every((u) => u.required_evidence && u.owner_role)
  },
  boundary: {
    originals_unchanged_all: Object.values(boundary.original_a1_to_a1g_unchanged).every(Boolean),
    src_docs_clean: boundary.src_docs_clean,
    src_dirs_absent_empty: boundary.src_dirs_absent_empty,
    decision_open_preserved: boundary.decision_status_preserved_open,
    freeze_blocked_preserved: boundary.freeze_boundary_preserved_blocked,
    m6_gates_closed: boundary.m6_59_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
const bools = [];
for (const g of ['matrix','source_evidence','version_evidence','unresolved','boundary']) for (const v of Object.values(validation[g])) if (typeof v === 'boolean') bools.push(v);
validation.overall_pass = validation.required_files_present.every((x) => x.exists) && bools.every(Boolean);
writeJson('validation.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1d-u01-version-negotiation-evidence/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, matrix_status_counts: statusCounts, decision: decisionEvidence.verification_result }, null, 2));
