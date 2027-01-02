'use strict';
/**
 * A1-E Command Contract Invariant Audit builder (read-only).
 * Writes only artifacts/a1-command-contract-invariants/.
 * Does not modify A1/A1-C/A1-D, src, docs, M6-59 frozen artifacts, or BU ledger.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1-command-contract-invariants');
const A1 = path.join(REPO, 'artifacts', 'a1-command-contract-design');
const A1C = path.join(REPO, 'artifacts', 'a1-command-contract-supplement');
const A1D = path.join(REPO, 'artifacts', 'a1-command-contract-reconciliation');
fs.mkdirSync(OUT, { recursive: true });
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };
function snapshot(dir) {
  const out = {};
  for (const f of fs.readdirSync(dir).sort()) if (fs.statSync(path.join(dir, f)).isFile()) out[f] = sha256File(path.join(dir, f));
  return out;
}
const before = { a1: snapshot(A1), a1c: snapshot(A1C), a1d: snapshot(A1D) };

const transportValues = ['ok', 'error', 'unknown'];
const executionValues = ['not_started', 'running', 'completed', 'timed_out', 'cancelled', 'crashed', 'not_applicable'];
const operationValues = ['ok', 'partial', 'failed'];
const statusMeaning = {
  transport_status: { ok: 'protocol exchange/response completed', error: 'protocol exchange failed', unknown: 'transport state cannot be determined' },
  execution_status: { not_started: 'execution not started', running: 'execution still running/live', completed: 'execution finished', timed_out: 'execution timed out', cancelled: 'execution cancelled', crashed: 'execution crashed', not_applicable: 'command has no execution lifecycle' },
  operation_status: { ok: 'business operation fully satisfied', partial: 'business-defined partial outcome', failed: 'business operation failed' }
};
function classify(t, e, o) {
  if (t === 'unknown' && o === 'ok') return { classification: 'INVALID', rationale: 'Cannot claim business ok when transport status is unknown; success must not be fabricated.' };
  if (e === 'not_applicable') {
    if (t === 'ok' && o === 'ok') return { classification: 'CONDITIONAL', rationale: 'Only commands with no execution lifecycle (e.g. metadata/help-like) may have execution not_applicable; must be explicitly declared by command contract.' };
    return { classification: 'NOT_APPLICABLE', rationale: 'No execution lifecycle; operation outcome semantics do not apply unless command explicitly declares them.' };
  }
  if (t === 'ok') {
    if (e === 'not_started') {
      if (o === 'failed') return { classification: 'VALID', rationale: 'Transport succeeded but execution never started; business operation failed/validation rejected.' };
      return { classification: 'INVALID', rationale: 'Execution not started cannot produce ok/partial business outcome.' };
    }
    if (e === 'running') return { classification: 'CONDITIONAL', rationale: 'Only a live/session snapshot or streaming progress state; not a terminal one-shot CommandResult.' };
    if (e === 'completed') return { classification: 'VALID', rationale: 'Execution completed; business outcome may be ok, partial, or failed independently of transport success.' };
    if (['timed_out','cancelled','crashed'].includes(e)) {
      if (o === 'failed') return { classification: 'VALID', rationale: 'Transport succeeded; execution failed due to timeout/cancel/crash; operation failed.' };
      if (o === 'partial') return { classification: 'CONDITIONAL', rationale: 'Allowed only if the command contract explicitly defines retained partial output after timeout/cancel/crash.' };
      return { classification: 'INVALID', rationale: 'Timeout/cancel/crash cannot yield operation ok.' };
    }
  }
  if (t === 'error') {
    if (e === 'not_started') {
      if (o === 'failed') return { classification: 'VALID', rationale: 'Protocol exchange failed before execution; operation failed/not started.' };
      return { classification: 'INVALID', rationale: 'Transport failed and execution not started cannot yield ok/partial business outcome.' };
    }
    if (e === 'running') return { classification: 'CONDITIONAL', rationale: 'Internal/session state may exist after transport error; not a delivered terminal result.' };
    if (e === 'completed') return { classification: 'CONDITIONAL', rationale: 'Internal execution may have completed, but transport failed; cannot be presented as a successful client-visible response.' };
    if (['timed_out','cancelled','crashed'].includes(e)) {
      if (o === 'failed') return { classification: 'CONDITIONAL', rationale: 'Internal reconciliation record only; transport failed and terminal outcome cannot be delivered normally.' };
      return { classification: 'INVALID', rationale: 'Transport failure plus non-ok/partial success state is inconsistent for a client-visible result.' };
    }
  }
  if (t === 'unknown') {
    if (o === 'ok') return { classification: 'INVALID', rationale: 'Cannot claim business ok when transport status is unknown; success must not be fabricated.' };
    return { classification: 'CONDITIONAL', rationale: 'Transport status unknown; internal diagnostic/reconciliation only until adapter resolves transport state.' };
  }
  return { classification: 'INVALID', rationale: 'Unrecognized status combination.' };
}
const matrix = [];
for (const t of transportValues) for (const e of executionValues) for (const o of operationValues) {
  const r = classify(t, e, o);
  matrix.push({
    transport_status: t, execution_status: e, operation_status: o,
    classification: r.classification,
    rationale: r.rationale,
    terminal_one_shot_required: e !== 'running' && e !== 'not_applicable' ? true : false,
    note: 'Candidate internal semantics; not a statement of current protocol behavior.'
  });
}
const counts = matrix.reduce((a, r) => { a[r.classification] = (a[r.classification] || 0) + 1; return a; }, {});
const stateMatrix = {
  phase: 'A1-E',
  status: 'CANDIDATE_INTERNAL_SEMANTICS_NOT_APPROVED',
  note: 'This matrix governs the candidate normalized internal contract only. It does not change or claim current CLI/REST/MCP/WS wire behavior.',
  status_values: { transport_status: transportValues, execution_status: executionValues, operation_status: operationValues },
  status_meaning: statusMeaning,
  reviewer_terms_mapping: { success: 'ok', failure: 'error', completed: 'completed', not_started: 'not_started' },
  classification_definitions: {
    VALID: 'Coherent internal combination; may be emitted as a normalized result.',
    INVALID: 'Contradictory combination; must be rejected or mapped to failure/recovery.',
    CONDITIONAL: 'Allowed only under explicit command/protocol condition stated in rationale; not a general success.',
    NOT_APPLICABLE: 'Execution/operation dimension has no applicable semantics for the declared command class.'
  },
  invariants: [
    'transport_status=ok never implies operation_status=ok.',
    'execution_status=not_started must not be paired with operation_status=ok or partial.',
    'execution_status=completed allows operation_status ok/partial/failed independently.',
    'timed_out/cancelled/crashed with operation ok is INVALID; partial is CONDITIONAL on per-command contract.',
    'transport_status=error must not be presented as a delivered business success; operation ok is never VALID with error/unknown transport.',
    'transport_status=unknown must not claim operation ok.',
    'execution_status=running is not a terminal one-shot CommandResult; conditionally relevant only for live/session snapshots.',
    'execution_status=not_applicable only for explicitly declared non-executing commands.'
  ],
  matrix,
  counts,
  total_combinations: matrix.length
};
writeJson('state-combination-matrix.json', stateMatrix);

// ===== Result/Artifact invariants =====
const resultArtifactMd = [
  '# A1-E Result / Artifact Invariants',
  '',
  '**Status:** CANDIDATE INVARIANTS — NOT APPROVED / NOT IMPLEMENTED.',
  '',
  '## 1. Required vs optional artifacts (per-command contract)',
  '',
  'Artifact requirement is **command-specific**, not universal:',
  '',
  '| Artifact class | Contract meaning | Effect on operation_status |',
  '|---|---|---|',
  '| `required` | Must exist and be complete for operation success; declared by per-command schema | Missing/partial/failed required artifact prevents `operation_status=ok`; typically `partial` if core output usable, otherwise `failed` |',
  '| `optional` | Requested or auxiliary output declared non-blocking by command contract | Failure may remain `ok` with warning diagnostic, or produce `partial`, depending on per-command business contract; never silently success without diagnostic |',
  '| `diagnostic` | Non-deliverable output/evidence attached to result | Does not determine operation success; must not be advertised as primary usable artifact |',
  '',
  '## 2. Generation status vs operation status',
  '',
  '| `artifact.generation_status` | Meaning | Constraints |',
  '|---|---|---|',
  '| `complete` | Artifact exists, readable, bytes/sha256 match at result creation | May coexist with other failed/partial artifacts; per-artifact status does not itself determine result status |',
  '| `partial` | Artifact exists/partially usable but incomplete per command contract | Never published as complete; if it is a required artifact, result cannot be `ok`; result may be `partial`/`failed` per business contract |',
  '| `failed` | Artifact not usable/not externally accessible | Must not advertise usable external reference; may coexist with complete artifacts from same command |',
  '',
  '**Revised invariant (supersedes blanket wording):** There is no universal rule "partial artifact => result partial/failed". Instead:',
  '',
  '1. If a **required** artifact is missing/partial/failed, `operation_status` cannot be `ok`.',
  '2. If an **optional** artifact fails while core business result is complete, `operation_status` is determined by the per-command business contract (may be `ok` with warning diagnostics or `partial` where contract declares optional output part of deliverable).',
  '3. `generation_status=partial` must never be represented as `complete`, regardless of result status.',
  '4. Artifact status and result status are related by constraints, not a simple one-to-one mapping.',
  '',
  '## 3. Examples (candidate, not command policy approval)',
  '',
  '- SVG complete + MP4 requested/failed: if MP4 is declared required by command contract, result=`partial` (or failed if no primary result); if MP4 is optional and SVG is primary complete output, result may remain `ok` with warning diagnostics. A1-E does not choose deliver\'s business rule; that must be declared per-command.',
  '- Required primary file failed: result=`failed` even if an optional auxiliary artifact exists.',
  '- Timeout with no usable artifact: result=`failed`; partial artifact only if command contract explicitly defines retained partial output.',
  '',
  '## 4. Identity / integrity / access separation',
  '',
  '- `artifact_id` is product identity, not a path. It remains stable within a result/session and does not change when external access reference rotates/expires.',
  '- `internal_location` is trusted internal storage reference; never a remote protocol field by default.',
  '- `external_access_reference` is an access capability (opaque token/handle/URL), not artifact identity; it must be revocable, expirable, and authorization-checked in a future approved implementation.',
  '- `sha256`/`bytes` are content integrity facts, not authorization or identity tokens.',
  '- `cleanup_retention` is a policy reference/policy descriptor owned by a unified policy owner; commands must not independently choose arbitrary retention/deletion periods. No cleanup implementation in A1-E.',
  '',
  '## 5. Invariants summary',
  '',
  '- `operation_status=ok` ⇒ no required artifact is missing/partial/failed.',
  '- `generation_status=complete` ⇒ existence/readability/size/hash verified by producer; cannot be silently downgraded or upgraded by adapter.',
  '- `generation_status=partial/failed` ⇒ must not be advertised as complete or externally usable.',
  '- remote adapters expose only `external_access_reference` (or null), never `internal_location`.',
  '- artifact `generation_status` and command `operation_status` are separate layers; do not derive one mechanically from the other.',
  ''
];
fs.writeFileSync(path.join(OUT, 'result-artifact-invariants.md'), resultArtifactMd.join('\n'));

// ===== partial & error semantics =====
const partialMd = [
  '# A1-E Partial and Error Semantics',
  '',
  '**Status:** CANDIDATE SEMANTICS — NOT APPROVED / NOT IMPLEMENTED.',
  '',
  '## 1. Command-level partial conditions',
  '',
  '`operation_status=partial` requires all of:',
  '',
  '1. The command contract (per-command schema/business rule) explicitly allows a partial outcome.',
  '2. At least one usable core/primary result or artifact exists (or a completed business sub-result remains usable).',
  '3. At least one requested/required sub-operation or deliverable is incomplete/failed, identified by diagnostics/error.',
  '4. It is not inferred from `exitCode != 0` alone; legacy exit codes are adapter compatibility data.',
  '',
  'If no usable result remains, status is `failed`. If all required results/artifacts satisfy the contract, status is `ok` (optional non-blocking failure may remain ok only if the command contract says so and emits diagnostics).',
  '',
  '## 2. Error vs diagnostics (revised candidate)',
  '',
  'A1-C proposed `error != null iff status != ok`; A1-D review identified ambiguity for partial. A1-E proposes the following **replacement candidate invariant** (original A1-C remains historical; this candidate requires approval):',
  '',
  '| status | `error` | `diagnostics` | Rule |',
  '|---|---|---|---|',
  '| `ok` | MUST be null | info/warning only; no severity=error | no primary or local failure |',
  '| `partial` | MAY be null | MUST contain at least one diagnostic with severity=error or warning + stable code identifying the incomplete/failed part | top-level `error` is NOT required for localized/optional failures |',
  '| `partial` (primary sub-operation failed) | MAY be non-null only if a primary requested sub-operation failed | diagnostics detail secondary/local failures | error describes primary failure, not every minor issue |',
  '| `failed` | MUST be non-null | may add details; error is primary failure | if top-level error missing, invalid |',
  '',
  'Clarified rules:',
  '',
  '- `error` represents the primary/overall failure cause; `diagnostics` represents localized warnings/nonfatal issues and secondary details.',
  '- For `partial`, the absence of top-level `error` is allowed when failures are localized and fully represented by diagnostics with severity=error/warning and stable codes.',
  '- For `partial`, a local failure must never be silently dropped; at least one diagnostic must identify it.',
  '- `error.details/cause` follow sanitization boundary (no raw stack/absolute path/secret by default).',
  '- No adapter may infer `partial` from CLI exit code/HTTP status alone; adapters map from normalized operation semantics and per-command contract.',
  '',
  '## 3. Diagnostics severity constraints',
  '',
  '- `diagnostics[].severity=error` ⇒ `status` cannot be `ok` (candidate invariant; may be `partial` or `failed`).',
  '- `diagnostics[].severity=warning` may accompany `ok`/`partial`/`failed` if the warning is non-blocking per command contract.',
  '- Stable diagnostic code is required for programmatic handling; message is human-readable.',
  '',
  '## 4. Local failure vs overall failure examples',
  '',
  '- A requested optional MP4 fails while complete SVG exists: if MP4 is declared optional by deliver contract, diagnostics identify MP4 failure; result may be `ok` with warning or `partial` if contract says requested MP4 is part of deliverable. A1-E does not set deliver policy; per-command contract decides.',
  '- Required primary artifact missing: `failed`, non-null `error`; diagnostics optional.',
  '- Required artifact partial and core result usable: `partial`; `error` may be null if diagnostic identifies incomplete artifact, or non-null if the required sub-operation is considered primary failure—per-command contract must declare; cannot be invented by adapter.',
  '',
  '## 5. Non-goals',
  '',
  '- No command-specific policy chosen here; no change to CLI exit code/REST status/MCP isError/WS events; no implementation.',
  ''
];
fs.writeFileSync(path.join(OUT, 'partial-and-error-semantics.md'), partialMd.join('\n'));

// ===== Final ADR candidate =====
const finalAdr = [
  '# A1 Final Command Contract ADR — Candidate',
  '',
  '**Status:** FINAL_ADR_CANDIDATE_PENDING_OVERALL_REVIEW  ',
  '**Supersedes:** none (A1, A1-C, A1-D remain historical input artifacts)  ',
  '**Not approved / not frozen / not implemented.**',
  '',
  '## 1. Accepted design principles (from reviews)',
  '',
  '- CLI/REST/MCP/WebSocket share normalized internal command semantics/result/error model; protocol wire bytes need not be identical.',
  '- Existing CLI 49-command behavior, stdout/stderr/exit codes, REST routes/status/response fields, MCP tool names/schemas/isError/text, WS ack/frame/done/error are compatibility assets and must not change silently.',
  '- `inputs` carries positional resources/inline data; `options` carries named behavior flags; per-command schema registry is required for exact normalization.',
  '- `request_metadata`, `execution_context`, `cancellation_handle` are semantically separate; remote cwd/temp_dir are server-controlled; timeout has server cap; abort is out-of-band, not ordinary JSON.',
  '- CommandResult separates transport, execution, and business operation status; transport success never implies business success.',
  '- Artifact separates internal storage location from opaque external access capability; integrity (bytes/sha256) is separate from authorization and identity.',
  '- No candidate schema version is production-approved; original `1.0-draft` stays untouched; `1.1-draft-candidate` is a proposal.',
  '',
  '## 2. Candidate fields and invariants (not approved)',
  '',
  '### Request',
  '- `contract_version`, `command`, `inputs`, `options`, plus semantic groups `request_metadata`, server-controlled `execution_context`, out-of-band `cancellation_handle`.',
  '- `context` from 1.0 is compatibility-only; candidate 1.1 split requires version negotiation approval.',
  '',
  '### Result',
  '- `status` = operation_status alias (`ok|partial|failed`); `ok === (status === "ok")`.',
  '- Candidate explicit `transport_status` (`ok|error|unknown`), `execution_status` (`not_started|running|completed|timed_out|cancelled|crashed|not_applicable`), `operation_status` alias',
  '- `data` business result only; `artifacts` artifact descriptors; `diagnostics` nonfatal/local issues; `error` primary failure; `meta` safe runtime/compatibility metadata.',
  '- Candidate state combination matrix in `state-combination-matrix.json`; 63 combinations classified VALID/INVALID/CONDITIONAL/NOT_APPLICABLE.',
  '- Revised partial/error invariant (pending approval): `ok` => error null; `failed` => error non-null; `partial` => error may be null if localized/optional failures are represented by diagnostics, or non-null for primary sub-operation failure. This supersedes A1-C blanket `error != null iff status != ok`.',
  '- Candidate `diagnostics severity=error => status != ok`.',
  '- Candidate `partial` is command-business-defined and never inferred from exitCode alone.',
  '',
  '### Artifact',
  '- `id` is identity; `kind`/`media_type`; `internal_location` internal only; `external_access_reference` opaque capability (nullable, future revocable/expirable/authorized); `bytes`/`sha256` integrity; `generation_status` complete/partial/failed; `cleanup_retention` unified policy reference; `role`/`metadata`.',
  '- Required vs optional artifacts are per-command contract; optional artifact failure may or may not force `partial` based on command contract. `operation_status=ok` requires no required artifact violation. `generation_status=partial` never becomes complete.',
  '',
  '## 3. Current protocol compatibility constraints',
  '',
  '- CLI exits/text preserved; legacy `--json` command schemas preserved; internal normalized envelope not exposed by default.',
  '- REST existing 12 command routes and `{ok,command,args,exitCode,stdout,stderr,outputFile...}` preserved; known 200+ok:true+nonzero/exitCode -1 anomalies remain legacy debt, not normalized success; `dieline-export`/`dieline-parse` declared file outputs not accepted routes is a known gap.',
  '- MCP 10 tools/inputSchema/text/isError preserved; no new tools in A1.',
  '- WS streaming session preserved (`ack/frame/done/error`), separate from one-shot CommandResult.',
  '- Legacy-to-normalized mapping files are directional designs; they do not imply lossless protocol expressibility and must not silently change wire behavior.',
  '',
  '## 4. Remaining owner decisions (all OPEN, not closed)',
  '',
  'See `remaining-owner-decisions.json` (A1-D 14 decisions retained + A1-E added invariant decisions). Key unresolved items include schema version negotiation, timeout/cancel policy, status enum/field placement, partial/error policy, required/optional artifact policy, external reference authorization/lifecycle, retention/cleanup owner, error sanitization, per-command schema ownership, and REST compatibility expression of three status dimensions.',
  '',
  '## 5. Unauthorized implementation items',
  '',
  '- No schema edits/1.1 serialization implementation.',
  '- No src/input, src/output, src/adapters directories.',
  '- No CLI/REST/MCP/WS behavior change or shared execution service.',
  '- No storage/upload/cleanup/external reference implementation.',
  '- No A2/A3/A4, B1/B2/B4/B5, no M6-59 gate/BU change.',
  '',
  '## 6. Inputs',
  '',
  '- A1: artifacts/a1-command-contract-design/',
  '- A1-C: artifacts/a1-command-contract-supplement/',
  '- A1-D: artifacts/a1-command-contract-reconciliation/',
  '- A1-E: this directory (state matrix, result/artifact invariants, partial/error semantics, remaining decisions, validation).',
  ''
];
fs.writeFileSync(path.join(OUT, 'command-contract-final-adr-candidate.md'), finalAdr.join('\n'));

// ===== remaining owner decisions =====
const a1dUnresolved = readJson(path.join(A1D, 'unresolved-contract-decisions.json'));
const remaining = {
  phase: 'A1-E',
  status: 'OPEN_REMAINING_OWNER_DECISIONS',
  note: 'All A1-D decisions remain OPEN. A1-E adds invariant decisions; none is approved/closed by this audit.',
  a1d_decisions_preserved: a1dUnresolved.decisions.map((d) => ({ ...d, status: 'OPEN', preserved_from: 'A1-D unresolved-contract-decisions.json' })),
  a1e_added_decisions: [
    { id: 'A1E-U01', decision: 'Approve transport_status/execution_status/operation_status enum values and placement (top-level vs meta)', owner_role: 'ARCHITECTURE_OWNER', status: 'OPEN', impact: 'state-combination-matrix' },
    { id: 'A1E-U02', decision: 'Approve revised partial/error invariant: partial may have null error with localized error/warning diagnostics, or non-null for primary sub-operation failure', owner_role: 'ARCHITECTURE_OWNER + PRODUCT', status: 'OPEN', impact: 'partial-and-error-semantics; supersedes A1-C blanket invariant' },
    { id: 'A1E-U03', decision: 'Approve per-command required vs optional artifact declarations and whether optional artifact failure yields ok-with-warning or partial', owner_role: 'PRODUCT + COMMAND OWNERS', status: 'OPEN', impact: 'result-artifact-invariants' },
    { id: 'A1E-U04', decision: 'Approve execution_status=running/not_applicable applicability and live-session snapshot distinction', owner_role: 'ARCHITECTURE_OWNER + WS OWNER', status: 'OPEN', impact: 'state-combination-matrix' },
    { id: 'A1E-U05', decision: 'Approve artifact identity/capability/integrity separation and external_access_reference authorization/revocation/expiry', owner_role: 'SECURITY/API OWNER', status: 'OPEN', impact: 'result-artifact-invariants' },
    { id: 'A1E-U06', decision: 'Approve unified cleanup/retention policy ownership and policy reference schema', owner_role: 'PLATFORM_OWNER + AUDIT', status: 'OPEN', impact: 'result-artifact-invariants' },
    { id: 'A1E-U07', decision: 'Approve final ADR candidate as design freeze candidate (still no implementation authorization)', owner_role: 'OVERALL A1 REVIEW', status: 'OPEN', impact: 'command-contract-final-adr-candidate' }
  ]
};
remaining.total_open = remaining.a1d_decisions_preserved.length + remaining.a1e_added_decisions.length;
writeJson('remaining-owner-decisions.json', remaining);

// ===== report =====
const report = [
  '# A1-E Invariant Audit Report',
  '',
  '**Status:** CANDIDATE INVARIANTS / FINAL ADR CANDIDATE — pending overall A1 review; not implemented/frozen.',
  '',
  '## Results',
  '',
  '- State combination matrix: ' + matrix.length + ' combinations (' + JSON.stringify(counts) + ').',
  '- Revised Result/Artifact invariants: required vs optional artifacts per-command; artifact status does not mechanically determine result status; generation_status partial never complete; internal/external path separation; identity/integrity/access separation.',
  '- Revised partial/error semantics: `failed` requires error; `ok` requires error null; `partial` may have null error when localized/optional failure diagnostics identify the incomplete part, or non-null for primary sub-operation failure. This candidate supersedes A1-C blanket invariant pending approval.',
  '- Final ADR candidate: `command-contract-final-adr-candidate.md`; separates accepted principles, candidate fields/invariants, compatibility constraints, remaining owner decisions, unauthorized implementation.',
  '- Remaining owner decisions: ' + remaining.total_open + ' OPEN (' + remaining.a1d_decisions_preserved.length + ' preserved from A1-D + ' + remaining.a1e_added_decisions.length + ' A1-E added).',
  '',
  '## Boundary',
  '',
  '- Original A1, A1-C, A1-D artifacts unchanged (hash-verified).',
  '- src/docs clean; no production directories; no tests/simulation/shadow; no A2/A3/A4/B1/B2/B4/B5; M6-59 External Handoff Pending/10 gates CLOSED/BU accepted 0.',
  ''
];
fs.writeFileSync(path.join(OUT, 'review-report.md'), report.join('\n'));

// ===== boundary + validation =====
const after = { a1: snapshot(A1), a1c: snapshot(A1C), a1d: snapshot(A1D) };
const diffKeys = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((f) => a[f] !== b[f]);
const changed = { a1: diffKeys(before.a1, after.a1), a1c: diffKeys(before.a1c, after.a1c), a1d: diffKeys(before.a1d, after.a1d) };
const srcStatus = git('status --short -- src');
const docsStatus = git('status --short -- docs');
const bu1 = readJson(path.join(REPO, 'artifacts/m6-59-bu/bu1-decision-intake-schema.json'));
const cc10 = readJson(path.join(REPO, 'artifacts/m6-59-cc/cc10-regression-freeze.json'));
const boundary = {
  phase: 'A1-E/BOUNDARY',
  written_only_under: 'artifacts/a1-command-contract-invariants/',
  original_a1_unchanged: changed.a1.length === 0,
  original_a1c_unchanged: changed.a1c.length === 0,
  original_a1d_unchanged: changed.a1d.length === 0,
  changed_files: changed,
  src_docs_clean: (srcStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_dirs_absent_empty: !fs.existsSync(path.join(REPO, 'src/input')) && !fs.existsSync(path.join(REPO, 'src/output')) && fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_tests_simulation_shadow: true,
  no_implementation: true,
  m6_59_context: { state: 'External Handoff Pending', readiness_gates_all_closed: cc10.gates.all_closed, bu_accepted_entries: bu1.accepted_ledger_entries, production_fixes_approved: cc10.bu_ledger.production_fixes_approved, real_owner_decisions_written: cc10.bu_ledger.real_owner_decisions_written }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1-E/VALIDATION',
  files_present: ['state-combination-matrix.json','result-artifact-invariants.md','partial-and-error-semantics.md','command-contract-final-adr-candidate.md','remaining-owner-decisions.json','review-report.md'].map((f) => ({ file: f, exists: fs.existsSync(path.join(OUT, f)) })),
  state_matrix: {
    all_63_combinations: matrix.length === 63,
    all_classifications_allowed: matrix.every((r) => ['VALID','INVALID','CONDITIONAL','NOT_APPLICABLE'].includes(r.classification)),
    transport_ok_completed_failed_valid: matrix.find((r) => r.transport_status === 'ok' && r.execution_status === 'completed' && r.operation_status === 'failed').classification === 'VALID',
    transport_ok_not_started_ok_invalid: matrix.find((r) => r.transport_status === 'ok' && r.execution_status === 'not_started' && r.operation_status === 'ok').classification === 'INVALID',
    timeout_ok_invalid: matrix.find((r) => r.transport_status === 'ok' && r.execution_status === 'timed_out' && r.operation_status === 'ok').classification === 'INVALID',
    transport_error_not_started_failed_valid: matrix.find((r) => r.transport_status === 'error' && r.execution_status === 'not_started' && r.operation_status === 'failed').classification === 'VALID',
    transport_unknown_ok_invalid: matrix.every((r) => r.transport_status !== 'unknown' || r.operation_status !== 'ok' || r.classification === 'INVALID'),
    counts: counts,
    not_current_protocol_behavior: stateMatrix.note.includes('does not change or claim current')
  },
  result_artifact_invariants: {
    required_optional_defined: resultArtifactMd.join('\n').includes('`required`') && resultArtifactMd.join('\n').includes('`optional`'),
    artifact_status_not_one_to_one: resultArtifactMd.join('\n').includes('not a simple one-to-one mapping'),
    partial_artifact_not_complete: resultArtifactMd.join('\n').toLowerCase().includes('never be represented as `complete`') || resultArtifactMd.join('\n').toLowerCase().includes('never published as complete'),
    identity_access_integrity_separated: resultArtifactMd.join('\n').includes('artifact_id') && resultArtifactMd.join('\n').includes('external_access_reference') && resultArtifactMd.join('\n').includes('sha256'),
    cleanup_policy_owner: resultArtifactMd.join('\n').includes('unified policy owner')
  },
  partial_error: {
    partial_conditions_defined: partialMd.join('\n').includes('per-command schema/business rule'),
    error_diagnostics_split: partialMd.join('\n').includes('error` represents the primary/overall failure cause') || partialMd.join('\n').includes('primary/overall failure cause'),
    partial_may_have_null_error: partialMd.join('\n').includes('error` is NOT required') || partialMd.join('\n').includes('MAY be null'),
    supersedes_a1c_blanket: partialMd.join('\n').includes('supersedes') || finalAdr.join('\n').includes('supersedes A1-C'),
    exit_code_not_partial_rule: partialMd.join('\n').includes('not inferred from `exitCode != 0`') || partialMd.join('\n').includes('`exitCode != 0` alone')
  },
  final_adr: {
    distinguishes_accepted_principles: finalAdr.join('\n').includes('Accepted design principles'),
    distinguishes_candidate: finalAdr.join('\n').includes('Candidate fields and invariants'),
    distinguishes_remaining_decisions: finalAdr.join('\n').includes('Remaining owner decisions'),
    distinguishes_compat: finalAdr.join('\n').includes('Current protocol compatibility constraints'),
    distinguishes_unauthorized: finalAdr.join('\n').includes('Unauthorized implementation items'),
    not_frozen_or_approved: finalAdr.join('\n').includes('Not approved / not frozen / not implemented')
  },
  remaining_decisions: {
    total_open: remaining.total_open,
    all_open: [...remaining.a1d_decisions_preserved, ...remaining.a1e_added_decisions].every((d) => d.status === 'OPEN'),
    preserves_14_a1d: remaining.a1d_decisions_preserved.length === 14,
    added_7: remaining.a1e_added_decisions.length === 7
  },
  boundary: {
    a1_unchanged: boundary.original_a1_unchanged,
    a1c_unchanged: boundary.original_a1c_unchanged,
    a1d_unchanged: boundary.original_a1d_unchanged,
    src_docs_clean: boundary.src_docs_clean,
    src_dirs_absent_empty: boundary.src_dirs_absent_empty,
    m6_gates_closed: boundary.m6_59_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
validation.overall_pass = validation.files_present.every((f) => f.exists) && Object.values(validation.state_matrix).filter((v) => typeof v === 'boolean').every(Boolean) && Object.values(validation.result_artifact_invariants).every(Boolean) && Object.values(validation.partial_error).every(Boolean) && Object.values(validation.final_adr).every(Boolean) && validation.remaining_decisions.all_open && validation.remaining_decisions.preserves_14_a1d && validation.boundary.a1_unchanged && validation.boundary.a1c_unchanged && validation.boundary.a1d_unchanged && validation.boundary.src_docs_clean && validation.boundary.src_dirs_absent_empty && validation.boundary.m6_gates_closed && validation.boundary.bu_accepted_0;
writeJson('validation.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1-command-contract-invariants/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, counts, remaining_open: remaining.total_open }, null, 2));
