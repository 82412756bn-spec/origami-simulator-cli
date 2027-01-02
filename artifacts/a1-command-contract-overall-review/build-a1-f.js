'use strict';
/**
 * A1-F Overall Command Contract ADR Review builder (read-only).
 * Inputs: A1, A1-C, A1-D, A1-E artifacts.
 * Writes only artifacts/a1-command-contract-overall-review/.
 * Does not modify any original artifact, src, docs, M6-59 frozen artifacts, or BU ledger.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1-command-contract-overall-review');
const DIRS = {
  A1: path.join(REPO, 'artifacts', 'a1-command-contract-design'),
  A1C: path.join(REPO, 'artifacts', 'a1-command-contract-supplement'),
  A1D: path.join(REPO, 'artifacts', 'a1-command-contract-reconciliation'),
  A1E: path.join(REPO, 'artifacts', 'a1-command-contract-invariants')
};
fs.mkdirSync(OUT, { recursive: true });
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readText = (p) => fs.readFileSync(p, 'utf8');
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };
function snapshot(dir) { const o = {}; for (const f of fs.readdirSync(dir).sort()) if (fs.statSync(path.join(dir, f)).isFile()) o[f] = sha256File(path.join(dir, f)); return o; }
const before = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, snapshot(d)]));

const inventory = readJson(path.join(DIRS.A1, 'a1-command-inventory.json'));
const adapterMap = readJson(path.join(DIRS.A1, 'a1-protocol-adapter-mapping.json'));
const reqDelta = readJson(path.join(DIRS.A1D, 'request-schema-delta.json'));
const resDelta = readJson(path.join(DIRS.A1D, 'result-schema-delta.json'));
const artDelta = readJson(path.join(DIRS.A1D, 'artifact-schema-delta.json'));
const legacyMap = readJson(path.join(DIRS.A1D, 'legacy-to-normalized-field-mapping.json'));
const a1dOpen = readJson(path.join(DIRS.A1D, 'unresolved-contract-decisions.json'));
const a1eMatrix = readJson(path.join(DIRS.A1E, 'state-combination-matrix.json'));
const a1eDecisions = readJson(path.join(DIRS.A1E, 'remaining-owner-decisions.json'));
const a1eValidation = readJson(path.join(DIRS.A1E, 'validation.json'));
const a1eErrorMapping = readJson(path.join(DIRS.A1C, 'error-protocol-mapping.json'));

const matrixCounts = a1eMatrix.counts;
const allDecisions = [...a1eDecisions.a1d_decisions_preserved, ...a1eDecisions.a1e_added_decisions];
const decisionIds = allDecisions.map((d) => d.id);

// ===== Overall consistency matrix =====
const consistencyRows = [
  {
    id: 'OC-01', topic: 'Schema versioning / original vs candidate',
    sources: ['A1 request/result schema', 'A1-C request/result semantics', 'A1-D request/result/artifact deltas', 'A1-E final ADR candidate'],
    findings: {
      a1: '1.0-draft schemas define context, status/ok, artifacts[].location',
      a1c: 'semantic split/ invariants proposed; original schemas untouched',
      a1d: '1.1-draft-candidate deltas proposed, explicitly not applied; 14 OPEN decisions',
      a1e: 'final ADR candidate retains candidate status; 21 OPEN decisions'
    },
    status: 'CONDITIONAL',
    reason: 'Candidate semantics and schema deltas are not applied; original 1.0-draft remains the only schema artifact. No schema freeze approval exists.',
    condition: 'Owner approval of A1D-U01/versioning and explicit schema revision is required before any schema change.'
  },
  {
    id: 'OC-02', topic: 'Command surface and protocol adapter coverage',
    sources: ['A1 inventory', 'A1 adapter mapping', 'A1-E final ADR'],
    findings: {
      a1: '49 CLI commands; REST 12 routes; MCP 10 tools; WS fold streaming; REST FILE_OUTPUT_COMMANDS declares dieline-export/dieline-parse not in COMMAND_FLAGS',
      a1c: 'protocol mapping preserves legacy envelopes; WS separate session model; no new protocol changes',
      a1d: 'legacy-to-normalized mapping 11 request + 11 result + 4 protocol rows; no silent wire change rule',
      a1e: 'compatibility constraints retained in final ADR candidate'
    },
    status: 'CONDITIONAL',
    reason: 'Counts are consistent, but REST declared-vs-accepted route gap and REST 200+ok:true+nonzero semantics are known compatibility debts; no silent protocol change is allowed.',
    condition: 'Keep known gaps unmodified until versioned API approval; expand/repair routes only under separate approval.'
  },
  {
    id: 'OC-03', topic: 'Inputs/options normalization and per-command schema ownership',
    sources: ['A1 request schema', 'A1-C request semantics', 'A1-D request delta', 'A1-E final ADR'],
    findings: {
      a1: 'inputs/options are generic objects with additionalProperties true',
      a1c: 'positional resources map to inputs; named flags map to options; per-command schema required',
      a1d: 'inputs/options retained with tighten-via-per-command-schema pending',
      a1e: 'per-command schema registry remains owner decision A1D-U12'
    },
    status: 'CONDITIONAL',
    reason: 'Generic schema cannot validate 49 heterogeneous command signatures without per-command schemas; no per-command registry exists in the design artifacts.',
    condition: 'Per-command schema registry and validation owner must be approved before normalized execution is implemented.'
  },
  {
    id: 'OC-04', topic: 'Context split, path trust, timeout and cancellation',
    sources: ['A1 request context', 'A1-C request semantics', 'A1-D request delta', 'A1-E final ADR'],
    findings: {
      a1: 'single context with protocol/request_id/cwd/temp_dir/timeout_ms/abort',
      a1c: 'request_metadata / execution_context / cancellation_handle split; remote cwd/temp_dir server-controlled; timeout cap; abort not JSON',
      a1d: 'request delta proposes split, abort removal, timeout policy, compatibility mapping',
      a1e: 'accepted design principle in final ADR candidate; unresolved A1D-U02/U03/U04'
    },
    status: 'CONDITIONAL',
    reason: 'Semantics align across A1-C/A1-D/A1-E, but A1 schema still has old context and wire representation/timeout caps/cancellation protocols are OPEN.',
    condition: 'Do not implement; approve A1D-U02/U03/U04 and version negotiation.'
  },
  {
    id: 'OC-05', topic: 'Result fields and three status dimensions',
    sources: ['A1 result schema', 'A1-C result invariants', 'A1-D result delta', 'A1-E state matrix'],
    findings: {
      a1: 'status ok/partial/failed + ok + meta; no transport/execution statuses',
      a1c: 'transport/execution/operation dimensions; ok===status=="ok"; partial business-defined',
      a1d: 'adds candidate fields/aliases; original schema untouched; A1D-U05/U06 open',
      a1e: '63-combination matrix classifies VALID/INVALID/CONDITIONAL/NOT_APPLICABLE; original behavior not claimed'
    },
    status: 'CONDITIONAL',
    reason: 'Candidate semantics are internally aligned, but candidate fields are not in original Schema and exact enum/field placement remains OPEN.',
    condition: 'Approve A1D-U05/U06 and A1E-U01; keep original schema untouched until approved.'
  },
  {
    id: 'OC-06', topic: 'State combination matrix and transport/execution boundaries',
    sources: ['A1-E state-combination-matrix', 'A1-E review report', 'A1-C result invariants'],
    findings: {
      a1: 'no state combo matrix in original schema',
      a1c: 'three status dimensions defined semantically; no enumerated combos',
      a1d: 'status fields proposed; matrix not yet present',
      a1e: '63 combos: ' + JSON.stringify(matrixCounts) + '; transport ok + completed + failed VALID; not_started + ok INVALID; timeout/cancel/crash + ok INVALID; unknown + ok INVALID'
    },
    status: 'CONDITIONAL',
    reason: 'Matrix rules are coherent, but transport_status boundary (transport exchange vs adapter delivery capability) and execution_status=not_applicable eligibility need explicit command-class definition; running must stay session-only.',
    condition: 'Add review conditions: define transport_status boundary; restrict not_applicable to declared non-executing commands; forbid running in terminal one-shot results.'
  },
  {
    id: 'OC-07', topic: 'Partial and error invariant (A1-C vs A1-E)',
    sources: ['A1-C result invariants', 'A1-E partial-and-error semantics', 'A1-D result delta'],
    findings: {
      a1: 'error anyOf null/object; no iff invariant in schema',
      a1c: 'candidate invariant error != null iff status != ok',
      a1d: 'result delta adds candidate conditional error/status invariant',
      a1e: 'revised candidate: failed requires error; ok requires error null; partial may have null error with localized diagnostics or non-null primary failure; supersedes A1-C blanket pending approval'
    },
    status: 'CONFLICT_RESOLVED_PENDING_APPROVAL',
    reason: 'Original A1-C blanket rule conflicts with A1-E partial semantics; A1-E records an explicit candidate supersession, but it is not approved and A1-C file remains historical.',
    condition: 'Owner must approve A1E-U02 revised partial/error rule; tighten partial+null-error diagnostics so generic warnings alone cannot justify partial.'
  },
  {
    id: 'OC-08', topic: 'Required vs optional Artifact and partial result relation',
    sources: ['A1-C result invariants', 'A1-D artifact delta', 'A1-E result-artifact invariants'],
    findings: {
      a1: 'artifact item has id/kind/location; no required/optional concept',
      a1c: 'partial artifact -> result partial/failed (blanket wording)',
      a1d: 'artifact item delta adds generation_status/location split; no per-command required/optional registry',
      a1e: 'required/optional declared per-command; operation ok forbids required artifact violation; optional failure effect per command contract; artifact status not one-to-one with result status'
    },
    status: 'CONFLICT_RESOLVED_PENDING_APPROVAL',
    reason: 'A1-C blanket partial-artifact wording is superseded by A1-E required/optional model, but per-command artifact registry/owner rules are not yet defined.',
    condition: 'Approve A1E-U03 and A1D-U12; every command must declare required/optional artifacts, success criteria, allowed generation_status, result impact, external-reference rules.'
  },
  {
    id: 'OC-09', topic: 'Artifact identity, location, access and integrity',
    sources: ['A1 artifact schema', 'A1-C artifact semantics', 'A1-D artifact delta', 'A1-E result-artifact invariants'],
    findings: {
      a1: 'single required artifacts[].location',
      a1c: 'internal_location vs external_access_reference; identity/integrity/access separated',
      a1d: 'artifact delta replaces location candidate with internal/external + generation_status + cleanup_retention; legacy location compatibility-only',
      a1e: 'identity != path; external ref is capability not identity; sha256 is integrity not authorization; cleanup policy owner unified'
    },
    status: 'CONDITIONAL',
    reason: 'Semantics align; schema delta not applied and external reference authorization/revocation/expiry/retention remains OPEN.',
    condition: 'Approve A1D-U08/U09/U10 and A1E-U05/U06; keep legacy REST outputFile path compatibility-only.'
  },
  {
    id: 'OC-10', topic: 'Error taxonomy and protocol mapping',
    sources: ['A1-C error-protocol-mapping', 'A1 result error schema', 'A1-E partial/error semantics'],
    findings: {
      a1: 'error object has code/category/message/retriable/details/cause',
      a1c: '9 error codes x CLI/REST/MCP/WS mapping; timeout/cancelled/permission unconfirmed; legacy behaviors preserved',
      a1d: 'result delta retains error fields and adds sanitization/conditional candidate',
      a1e: 'error/diagnostics split; partial may have null error; diagnostics error => status != ok'
    },
    status: 'CONDITIONAL',
    reason: 'Taxonomy and mapping matrix are internally consistent as proposals; several protocol mappings remain unconfirmed and cannot be treated as current behavior.',
    condition: 'Approve A1D-U11/U13; keep unconfirmed mappings marked unconfirmed; no protocol behavior change.'
  },
  {
    id: 'OC-11', topic: 'Legacy protocol compatibility constraints',
    sources: ['A1 protocol adapter mapping', 'A1-D legacy mapping', 'A1-E final ADR'],
    findings: {
      a1: 'CLI 49/REST 12/MCP 10/WS fold; REST current 200+ok:true+nonzero and declared dieline gap',
      a1c: 'CLI/REST/MCP/WS legacy fields preserved; cancellation/timeout unconfirmed',
      a1d: 'no silent wire change; legacy-to-normalized mapping directional not lossless',
      a1e: 'compatibility constraints retained; no implementation authorized'
    },
    status: 'CONDITIONAL',
    reason: 'Design consistently protects legacy behavior, but known REST inconsistency and legacy path exposure remain; adapters must not normalize legacy ok into operation success.',
    condition: 'Separate API version/approval required for any REST change; retain known gaps documented.'
  },
  {
    id: 'OC-12', topic: 'Owner decisions traceability (21 OPEN)',
    sources: ['A1-D unresolved-contract-decisions', 'A1-E remaining-owner-decisions'],
    findings: {
      a1: 'no owner decision registry in original A1',
      a1c: '12 open questions',
      a1d: '14 unresolved decisions A1D-U01..U14',
      a1e: '21 remaining decisions: 14 preserved + 7 added A1E-U01..U07; all OPEN'
    },
    status: 'CONSISTENT',
    reason: 'All 14 A1-D decisions are preserved and traceable in A1-E remaining decisions; 7 new A1-E decisions are OPEN; none closed.',
    condition: 'All 21 decisions remain OPEN; final freeze requires separate approval.'
  },
  {
    id: 'OC-13', topic: 'Implementation / freeze boundary',
    sources: ['all four stages validations', 'boundary checks'],
    findings: {
      a1: 'design-only; no src/docs/frozen/BU changes',
      a1c: 'design-only; no implementation',
      a1d: 'design-only; original A1/A1-C unchanged',
      a1e: 'audit complete; no implementation; 21 OPEN'
    },
    status: 'CONSISTENT',
    reason: 'No stage authorized implementation, directory creation, protocol/schema changes, or M6-59/BU changes.',
    condition: 'No implementation authorization; retain A1 as design candidate until overall freeze approval.'
  }
];
const statusCounts = consistencyRows.reduce((a, r) => { a[r.status] = (a[r.status] || 0) + 1; return a; }, {});
const consistency = {
  phase: 'A1-F',
  review_input_stages: ['A1', 'A1-C', 'A1-D', 'A1-E'],
  status: 'OVERALL_REVIEW_CANDIDATE',
  consistency_rows: consistencyRows,
  summary: { total_rows: consistencyRows.length, status_counts: statusCounts, fatal_contradictions: 0, unresolved_conflicts: consistencyRows.filter((r) => r.status === 'CONFLICT_RESOLVED_PENDING_APPROVAL').map((r) => r.id) },
  conclusion: 'No fatal contradiction remains in the integrated candidate; two A1-C vs A1-E blanket invariants are explicitly superseded as PENDING owner approval; several conditional gaps remain; PASS_WITH_CONDITIONS is appropriate, not unconditional freeze.'
};
writeJson('overall-consistency-matrix.json', consistency);

// ===== Cross-stage conflict report =====
const conflictMd = [
  '# Cross-Stage Conflict Report',
  '',
  '**Overall review:** PASS_WITH_CONDITIONS (candidate ADR review; not owner approval, not freeze, not implementation authorization).',
  '',
  '## Confirmed cross-stage conflicts / supersessions',
  '',
  '| ID | Conflict | Stages | Status | Required resolution |',
  '|---|---|---|---|---|',
  '| CF-01 | `error != null iff status != ok` (A1-C) vs `partial` may have null error with localized diagnostics (A1-E) | A1-C ↔ A1-E | CONFLICT_RESOLVED_PENDING_APPROVAL | Approve A1E-U02 revised rule; tighten partial diagnostics (specific unfinished work + stable code; generic warning insufficient) |',
  '| CF-02 | Blanket `partial artifact -> result partial/failed` (A1-C) vs required/optional artifact rule (A1-E) | A1-C ↔ A1-E | CONFLICT_RESOLVED_PENDING_APPROVAL | Approve A1E-U03 per-command required/optional artifact contract; artifact status not one-to-one with result |',
  '| CF-03 | Original `1.0-draft` schema has single `context`, `artifacts[].location`, no transport/execution fields vs A1-D/A1-E candidate deltas | A1 ↔ A1-D ↔ A1-E | DELTA_PENDING_NOT_APPLIED | Keep 1.0 untouched; approve A1D-U01 and explicit 1.1/2.0 schema decision before applying any delta |',
  '| CF-04 | A1-D/A1-E candidate `transport_status` boundary is protocol exchange vs adapter delivery capability; `execution_status=not_applicable` eligibility not enumerated | A1-D ↔ A1-E | CONDITIONAL_GAP | Add review condition: define transport_status boundary; limit not_applicable to declared non-executing commands; running only session model |',
  '| CF-05 | A1-C `partial` may rely on a severity warning diagnostic; generic warning could hide unfinished work | A1-C ↔ A1-E | CONDITIONAL_GAP | Require diagnostic stable code + explicit unfinished-work/partial-cause reference; primary overall failure must be `failed` |',
  '| CF-06 | Protocol legacy behavior (REST 200+ok:true+nonzero, outputFile absolute path, dieline-* route gap) vs normalized operation/artifact semantics | A1 adapter map ↔ A1-D mapping ↔ A1-E ADR | COMPATIBILITY_DEBT_PENDING_APPROVAL | No silent wire change; keep gaps documented; separate versioned API approval before fixing |',
  '',
  '## Cross-stage non-conflicts verified',
  '',
  '- 49 CLI commands, REST 12 routes, MCP 10 tools, WS fold stream counts agree across A1/A1-D/A1-E.',
  '- Request context split, inputs/options rules, timeout/cancellation direction agree across A1-C/A1-D/A1-E.',
  '- Artifact internal/external location separation, identity/integrity/access distinction agree across A1-C/A1-D/A1-E.',
  '- 21 remaining owner decisions = 14 A1-D preserved + 7 A1-E added; all OPEN; none closed.',
  '',
  '## Interpretation',
  '',
  'No fatal contradiction remains in the design candidate. The two supersessions (CF-01/CF-02) are transparent and pending owner approval; they must not be represented as applied schema behavior.',
  ''
];
fs.writeFileSync(path.join(OUT, 'cross-stage-conflict-report.md'), conflictMd.join('\n'));

// ===== state & error review =====
const sampleIds = [
  ['ok','completed','ok'], ['ok','completed','failed'], ['ok','completed','partial'],
  ['ok','timed_out','failed'], ['ok','cancelled','failed'], ['ok','crashed','failed'],
  ['ok','not_started','failed'], ['ok','not_started','ok'], ['ok','timed_out','ok'],
  ['error','not_started','failed'], ['error','completed','ok'], ['error','completed','failed'],
  ['unknown','completed','ok'], ['unknown','completed','failed'],
  ['ok','running','ok'], ['ok','not_applicable','ok'], ['ok','not_applicable','partial']
];
const matrixFind = (t, e, o) => a1eMatrix.matrix.find((r) => r.transport_status === t && r.execution_status === e && r.operation_status === o);
const sampleRows = sampleIds.map(([t, e, o]) => {
  const r = matrixFind(t, e, o);
  return { transport_status: t, execution_status: e, operation_status: o, classification: r.classification, rationale: r.rationale };
});
const stateErrorMd = [
  '# State and Error Review',
  '',
  '**Review status:** PASS_WITH_CONDITIONS (candidate semantics, not current protocol behavior).',
  '',
  '## 1. Matrix coverage verification',
  '',
  '- A1-E matrix has 63/63 combinations: ' + JSON.stringify(matrixCounts) + '.',
  '- All rows are classified among VALID/INVALID/CONDITIONAL/NOT_APPLICABLE and carry rationale.',
  '- The matrix is explicitly internal candidate semantics; it does not assert current CLI/REST/MCP/WS wire behavior.',
  '',
  '## 2. Sample combinations reviewed',
  '',
  '| transport | execution | operation | classification | rationale |',
  '|---|---|---|---|---|',
  ...sampleRows.map((r) => '| ' + r.transport_status + ' | ' + r.execution_status + ' | ' + r.operation_status + ' | ' + r.classification + ' | ' + r.rationale.replace(/\|/g, '\\|') + ' |'),
  '',
  '## 3. Required clarifications (conditions)',
  '',
  '1. **transport_status boundary**: define whether it means protocol request/response exchange or adapter delivery capability; a result with `transport=error + execution=completed` must not be interpreted as delivered success. Clarify before implementation.',
  '2. **execution_status=not_applicable**: only explicitly declared non-executing command classes (e.g. metadata/help-like) may use it; it must not become a generic bypass for missing execution state. Protocol rejection before task creation is `not_started`, not `not_applicable`.',
  '3. **execution_status=running**: only allowed in an explicitly declared live/session/progress model; it must not be emitted as a terminal one-shot CommandResult.',
  '4. **timeout/cancelled/crashed**: `operation=ok` invalid; `partial` conditional on per-command contract; `transport=error` combinations remain internal/reconciliation-only, not client-visible success.',
  '5. **transport=unknown**: `operation=ok` invalid; must remain unresolved/reconciliation, not fabricated success.',
  '6. **partial + error=null**: require at least one diagnostic with stable code that identifies specific unfinished requested work/step/missing artifact and is distinguishable from ordinary informational warning; a generic warning alone cannot justify `partial`. If primary overall operation failed, use `failed`, not partial.',
  '7. **required/optional artifacts**: every command contract must declare required/optional, success criteria, allowed generation_status, effect on result, partial allowance, external-reference authorization/expiry; A1-E rule alone is not a per-command registry.',
  '',
  '## 4. Error mapping consistency',
  '',
  '- 9 error codes x 4 protocols mapping exists in A1-C: ' + a1eErrorMapping.matrix.length + ' error code entries.',
  '- Unconfirmed mappings (timeout/cancelled/permission and several REST/WS/MCP paths) remain unconfirmed; no protocol behavior is changed.',
  '- Error object/final ADR candidate aligns with A1-D error field delta, with the revised partial/error rule pending A1E-U02 approval.',
  '- Legacy CLI/REST/MCP/WS error/success envelopes remain compatibility assets and cannot be collapsed into normalized `ok`.',
  ''
];
fs.writeFileSync(path.join(OUT, 'state-and-error-review.md'), stateErrorMd.join('\n'));

// ===== owner decision traceability =====
const deps = {
  'A1D-U01': [], 'A1D-U02': ['A1D-U01'], 'A1D-U03': ['A1D-U01','A1D-U02'], 'A1D-U04': ['A1D-U01','A1D-U02'],
  'A1D-U05': ['A1D-U01'], 'A1D-U06': ['A1D-U05'], 'A1D-U07': ['A1D-U05','A1D-U06'], 'A1D-U08': ['A1D-U01'],
  'A1D-U09': ['A1D-U08'], 'A1D-U10': ['A1D-U08','A1D-U09'], 'A1D-U11': ['A1D-U05'], 'A1D-U12': ['A1D-U01','A1D-U02','A1D-U03'],
  'A1D-U13': ['A1D-U05','A1D-U06'], 'A1D-U14': ['A1D-U01','A1D-U05'],
  'A1E-U01': ['A1D-U05'], 'A1E-U02': ['A1D-U07','A1E-U01'], 'A1E-U03': ['A1D-U07','A1D-U12'], 'A1E-U04': ['A1E-U01'],
  'A1E-U05': ['A1D-U08','A1D-U09'], 'A1E-U06': ['A1D-U10'], 'A1E-U07': ['ALL_REMAINING_DECISIONS']
};
const a1dById = new Map(a1dOpen.decisions.map((d) => [d.id, d]));
const traceRows = allDecisions.map((d) => {
  const isD = d.id.startsWith('A1D-');
  const orig = isD ? a1dById.get(d.id) : null;
  return {
    decision_id: d.id,
    source_stage: isD ? 'A1-D' : 'A1-E',
    decision: d.decision,
    owner_role: d.owner_role,
    status: d.status,
    affected_or_impact: d.affected || d.impact || [],
    preserved_from: d.preserved_from || (isD ? 'A1-D unresolved-contract-decisions.json' : null),
    content_matches_a1d: isD ? !!orig && orig.decision === d.decision && orig.owner_role === d.owner_role && orig.status === 'OPEN' : null,
    depends_on: deps[d.id] || [],
    traceable: !!d.id && !!d.decision && !!d.owner_role && d.status === 'OPEN',
    approved: false
  };
});
const traceability = {
  phase: 'A1-F',
  total_open: traceRows.length,
  expected_open: 21,
  by_stage: traceRows.reduce((a, r) => { a[r.source_stage] = (a[r.source_stage] || 0) + 1; return a; }, {}),
  all_open: traceRows.every((r) => r.status === 'OPEN' && r.traceable && r.approved === false),
  preserved_14_match_a1d: traceRows.filter((r) => r.source_stage === 'A1-D').every((r) => r.content_matches_a1d === true),
  added_7_from_a1e: traceRows.filter((r) => r.source_stage === 'A1-E').length === 7,
  no_closed_decisions: traceRows.every((r) => r.status !== 'CLOSED' && r.status !== 'APPROVED'),
  decisions: traceRows,
  note: 'All 21 decisions remain OPEN; no owner approval or schema freeze is claimed.'
};
writeJson('owner-decision-traceability.json', traceability);

// ===== final ADR candidate =====
const finalAdr = [
  '# A1 Final Command Contract ADR — Overall Candidate',
  '',
  '**Status:** A1_OVERALL_ADR_CANDIDATE_PENDING_FREEZE_APPROVAL  ',
  '**Review decision:** PASS_WITH_CONDITIONS  ',
  '**Implementation authorization:** NONE  ',
  '**Inputs:** A1 / A1-C / A1-D / A1-E artifacts (unchanged).',
  '',
  '## 1. Accepted design principles',
  '',
  '- Normalized internal command semantics/result/error model shared by CLI/REST/MCP/WebSocket; protocol wire bytes remain protocol-specific.',
  '- Legacy CLI 49-command behavior/flags/stdout/stderr/exit codes, REST 12 routes/statuses/response fields, MCP 10 tool names/inputSchema/isError/text, WS ack/frame/done/error are compatibility assets; no silent change.',
  '- `inputs` = positional resources/inline data; `options` = named behavior modifiers; per-command schema registry required.',
  '- `request_metadata` vs `execution_context` vs `cancellation_handle`; remote cwd/temp_dir server-controlled; timeout capped; abort out-of-band.',
  '- transport_status / execution_status / operation_status separated; transport success never implies operation success.',
  '- Artifact identity (`artifact_id`) distinct from internal location (`internal_location`), external access capability (`external_access_reference`), and content integrity (`sha256`/`bytes`).',
  '',
  '## 2. Candidate fields and invariants (pending approval)',
  '',
  '- Candidate schema version: `1.1-draft-candidate`; original `1.0-draft` untouched and not replaced.',
  '- Result: `status` = operation_status (`ok|partial|failed`); `ok === (status === "ok")`; candidate explicit transport_status (`ok|error|unknown`), execution_status (`not_started|running|completed|timed_out|cancelled|crashed|not_applicable`), operation_status alias.',
  '- State matrix: 63 combinations classified: ' + JSON.stringify(matrixCounts) + '.',
  '- Partial/error candidate: `ok` => error null; `failed` => error non-null; `partial` may have null error only with a stable-code diagnostic identifying specific unfinished requested work/step/missing artifact (generic warning alone insufficient) or non-null for primary sub-operation failure. Primary overall failure => failed. This supersedes A1-C blanket rule pending A1E-U02 approval.',
  '- Required/optional artifacts per-command: `operation_status=ok` forbids required artifact missing/partial/failed; optional artifact failure effect is per-command contract; artifact generation_status does not one-to-one determine result status; `generation_status=partial` never complete.',
  '- Error taxonomy 9 codes x CLI/REST/MCP/WS mapping; unconfirmed mappings remain unconfirmed; error details/cause sanitized; legacy errors remain compatibility assets.',
  '- Artifact descriptor candidate: id/kind/media_type/internal_location/external_access_reference/bytes/sha256/generation_status/cleanup_retention/role/metadata; external reference is opaque, revocable/expirable/authorized capability; cleanup_retention is unified policy reference.',
  '',
  '## 3. Review conditions (must close before freeze/implementation)',
  '',
  '1. Define transport_status boundary (protocol exchange vs adapter delivery capability) and prevent transport=error+execution=completed from being read as delivered success.',
  '2. Restrict execution_status=not_applicable to explicitly declared non-executing commands; protocol rejection before task creation is not_started, not not_applicable.',
  '3. Limit execution_status=running to live/session/progress models; never return it as terminal one-shot CommandResult.',
  '4. Tighten partial + error=null: require stable-code diagnostic identifying specific unfinished work/step/missing artifact, distinguishable from generic warning; primary failure must be failed.',
  '5. Per-command artifact contract registry (required/optional, success criteria, allowed generation_status, result impact, partial allowance, external reference authorization/expiry) required.',
  '6. Keep all 21 owner decisions OPEN; final freeze requires separate owner approval; no schema/protocol behavior change without version approval.',
  '',
  '## 4. Current protocol compatibility constraints',
  '',
  '- CLI: 49 commands, legacy output/exit preserved; no new visible envelope by default.',
  '- REST: 12 routes, legacy 400/404/500/200 and `{ok,command,args,exitCode,stdout,stderr,outputFile...}` preserved; known 200+ok:true+nonzero / spawn exitCode -1 risk and dieline-* route gap stay documented; no silent fix.',
  '- MCP: 10 tools, inputSchema/text/isError preserved; no new tool auto-added.',
  '- WS: separate streaming session (`ack/frame/done/error`), not forced into one-shot CommandResult.',
  '',
  '## 5. Remaining owner decisions',
  '',
  'See `owner-decision-traceability.json`: 21 OPEN (14 A1-D preserved + 7 A1-E added), all traceable, none approved.',
  '',
  '## 6. Unauthorized implementation items',
  '',
  '- No schema edits, no 1.1 serialization, no shared execution service.',
  '- No src/input, src/output, src/adapters directories.',
  '- No protocol/CLI/REST/MCP/WS behavior change, no storage/upload/cleanup/external reference implementation.',
  '- No A2/A3/A4, B1/B2/B4/B5, no M6-59 gate/BU change.',
  ''
];
fs.writeFileSync(path.join(OUT, 'final-adr-candidate.md'), finalAdr.join('\n'));

// ===== review decision =====
const reviewDecision = [
  '# A1-F Overall Review Decision',
  '',
  '**Decision:** `PASS_WITH_CONDITIONS`',
  '',
  '**Scope:** overall read-only consistency review of A1 -> A1-C -> A1-D -> A1-E. Not an owner approval, not a schema freeze, not implementation authorization.',
  '',
  '## Reasons',
  '',
  '- Request/Result/Artifact/Error/state-matrix/protocol compatibility are directionally consistent across four stages; no fatal contradiction found.',
  '- A1-C vs A1-E blanket invariants are transparently superseded in A1-E as candidates pending approval (CF-01, CF-02); they are not applied schema behavior.',
  '- 21 owner decisions remain OPEN and traceable; original artifacts are intact; no implementation/stage expansion occurred.',
  '- Conditions below must be resolved in the final ADR/owner review before any design freeze or implementation.',
  '',
  '## Conditions (blocking for freeze/implementation)',
  '',
  '1. **transport_status boundary** must be explicitly defined as protocol exchange vs adapter delivery; ensure `transport=error`/`unknown` never presented as delivered business success.',
  '2. **execution_status=not_applicable** restricted to explicitly declared non-executing command classes; protocol rejection before task creation is `not_started`; no generic bypass.',
  '3. **execution_status=running** only in declared live/session/progress models; never terminal one-shot CommandResult.',
  '4. **partial + error=null** requires command contract allows partial, core result usable, and at least one stable-code diagnostic identifying specific unfinished requested work/step/missing artifact; generic warning alone invalid; primary failure => failed.',
  '5. **Per-command artifact contract registry** must define required/optional, success criteria, allowed generation_status, result impact, partial allowance, external reference auth/expiry.',
  '6. **All 21 owner decisions stay OPEN**; final schema freeze and implementation require separate approval; legacy protocol behaviors unchanged.',
  '',
  '## Non-authorizations',
  '',
  '- No schema delta applied; no 1.1-draft-candidate serialization; no directories created; no code/protocol change.',
  '- No A2/A3/A4; no B1/B2/B4/B5; no M6-59 gate/BU change; no tests/simulation/shadow.',
  '',
  '## Final status',
  '',
  '`A1_OVERALL_ADR_REVIEW_PASSED_WITH_CONDITIONS_PENDING_FREEZE_APPROVAL`',
  ''
];
fs.writeFileSync(path.join(OUT, 'review-decision.md'), reviewDecision.join('\n'));

// ===== boundary + validation =====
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
  phase: 'A1-F/BOUNDARY',
  written_only_under: 'artifacts/a1-command-contract-overall-review/',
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
  phase: 'A1-F/VALIDATION',
  required_files_present: ['overall-consistency-matrix.json','cross-stage-conflict-report.md','state-and-error-review.md','owner-decision-traceability.json','final-adr-candidate.md','review-decision.md'].map((f) => ({ file: f, exists: fs.existsSync(path.join(OUT, f)) })),
  consistency: {
    rows: consistencyRows.length,
    all_statuses_present: consistencyRows.every((r) => ['CONSISTENT','CONDITIONAL','CONFLICT_RESOLVED_PENDING_APPROVAL'].includes(r.status)),
    fatal_contradictions_zero: consistency.summary.fatal_contradictions === 0,
    conflict_supersessions_count: consistency.summary.unresolved_conflicts.length,
    decision_boundary_consistent: consistencyRows.find((r) => r.id === 'OC-13').status === 'CONSISTENT'
  },
  state_matrix_review: {
    matrix_total_63: a1eMatrix.matrix.length === 63,
    counts_match_a1e_counts: JSON.stringify(a1eMatrix.counts) === JSON.stringify(matrixCounts),
    transport_ok_completed_failed_valid: matrixFind('ok','completed','failed').classification === 'VALID',
    transport_ok_not_started_ok_invalid: matrixFind('ok','not_started','ok').classification === 'INVALID',
    transport_ok_timed_out_ok_invalid: matrixFind('ok','timed_out','ok').classification === 'INVALID',
    transport_error_not_started_failed_valid: matrixFind('error','not_started','failed').classification === 'VALID',
    transport_unknown_completed_ok_invalid: matrixFind('unknown','completed','ok').classification === 'INVALID',
    transport_error_completed_is_conditional: matrixFind('error','completed','failed').classification === 'CONDITIONAL',
    sample_rows_verified: sampleRows.every((r) => r.classification === matrixFind(r.transport_status, r.execution_status, r.operation_status).classification),
    conditions_present: stateErrorMd.join('\n').includes('transport_status boundary') && stateErrorMd.join('\n').includes('not_applicable') && stateErrorMd.join('\n').includes('running')
  },
  partial_error_review: {
    revised_rule_recorded: stateErrorMd.join('\n').includes('partial + error=null') && finalAdr.join('\n').includes('partial` may have null error') || finalAdr.join('\n').includes('partial` may have null error'),
    generic_warning_rejected: stateErrorMd.join('\n').includes('generic warning alone cannot justify'),
    primary_failure_rule: stateErrorMd.join('\n').includes('primary overall operation failed') || stateErrorMd.join('\n').includes('primary failure => failed'),
    conflict_report_has_cf01: conflictMd.join('\n').includes('CF-01')
  },
  artifact_review: {
    required_optional_condition: stateErrorMd.join('\n').includes('required/optional artifacts') || stateErrorMd.join('\n').includes('required/optional'),
    per_command_contract_condition: stateErrorMd.join('\n').includes('per-command artifact contract registry') || stateErrorMd.join('\n').includes('per-command registry'),
    artifact_identity_access_integrity: finalAdr.join('\n').includes('internal_location') && finalAdr.join('\n').includes('external_access_reference') && finalAdr.join('\n').includes('sha256')
  },
  owner_decisions: {
    total_open: traceRows.length,
    expected_21: traceRows.length === 21,
    all_open: traceRows.every((r) => r.status === 'OPEN' && r.approved === false && r.traceable),
    preserved_14_match: traceRows.filter((r) => r.source_stage === 'A1-D').every((r) => r.content_matches_a1d === true),
    added_7: traceRows.filter((r) => r.source_stage === 'A1-E').length === 7,
    no_closed: traceability.no_closed_decisions === true
  },
  protocol: {
    cli_commands_49: inventory.commands.length === 49,
    rest_routes_12: inventory.adapter_coverage.rest_command_count === 12,
    mcp_tools_10: inventory.adapter_coverage.mcp_tool_count === 10,
    ws_fold_stream: inventory.adapter_coverage.ws_stream_commands.join(',') === 'fold',
    known_rest_gap_present: conflictMd.join('\n').includes('dieline-*') && conflictMd.join('\n').includes('200+ok:true'),
    legacy_behavior_preservation: stateErrorMd.join('\n').includes('legacy CLI/REST/MCP/WS') || finalAdr.join('\n').includes('compatibility assets')
  },
  decision: {
    review_decision_pass_with_conditions: reviewDecision.join('\n').includes('`PASS_WITH_CONDITIONS`'),
    not_owner_approval_not_freeze_not_implementation: reviewDecision.join('\n').includes('Not an owner approval, not a schema freeze, not implementation authorization'),
    final_adr_distinguishes_sections: finalAdr.join('\n').includes('Accepted design principles') && finalAdr.join('\n').includes('Candidate fields and invariants') && finalAdr.join('\n').includes('Remaining owner decisions') && finalAdr.join('\n').includes('Unauthorized implementation items')
  },
  boundary: {
    a1_unchanged: boundary.original_stages_unchanged.A1,
    a1c_unchanged: boundary.original_stages_unchanged.A1C,
    a1d_unchanged: boundary.original_stages_unchanged.A1D,
    a1e_unchanged: boundary.original_stages_unchanged.A1E,
    src_docs_clean: boundary.src_docs_clean,
    src_dirs_absent_empty: boundary.src_dirs_absent_empty,
    m6_gates_closed: boundary.m6_59_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
const boolChecks = [];
for (const group of ['consistency','state_matrix_review','partial_error_review','artifact_review','owner_decisions','protocol','decision','boundary']) {
  for (const v of Object.values(validation[group])) if (typeof v === 'boolean') boolChecks.push(v);
}
validation.overall_pass = validation.required_files_present.every((x) => x.exists) && boolChecks.every(Boolean);
writeJson('validation.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1-command-contract-overall-review/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, consistency_summary: consistency.summary, traceability: { total: traceability.total_open, by_stage: traceability.by_stage, all_open: traceability.all_open }, review_decision: 'PASS_WITH_CONDITIONS' }, null, 2));
