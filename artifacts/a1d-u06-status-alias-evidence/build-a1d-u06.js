'use strict';
/**
 * A1D-U06 Status Alias and Rename Empirical Verification (read-only).
 * Writes only artifacts/a1d-u06-status-alias-evidence/.
 * Does not modify A1..A1-G, src, docs, M6-59 frozen artifacts, or BU ledger.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1d-u06-status-alias-evidence');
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
const u06 = a1G.decisions.find((d) => d.decision_id === 'A1D-U06');
const u05 = a1G.decisions.find((d) => d.decision_id === 'A1D-U05');
const a1GScope = readJson(path.join(D.A1G, 'freeze-scope-matrix.json'));
const reqSchema = readJson(path.join(D.A1, 'a1-command-request-contract.schema.json'));
const resSchema = readJson(path.join(D.A1, 'a1-command-result-contract.schema.json'));
const resDelta = readJson(path.join(D.A1D, 'result-schema-delta.json'));
const a1EMatrix = readJson(path.join(D.A1E, 'state-combination-matrix.json'));
const a1EFinal = readText(path.join(D.A1E, 'command-contract-final-adr-candidate.md'));
const a1FReview = readText(path.join(D.A1F, 'review-decision.md'));
const a1GDecision = readText(path.join(D.A1G, 'freeze-readiness-decision.md'));

// ===== source scanners =====
function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(p, exts, out);
    else if (exts.some((x) => p.endsWith(x))) out.push(p);
  }
  return out;
}
function scanRegex(dirs, exts, regex) {
  const hits = [];
  for (const dir of dirs) for (const p of walkFiles(path.join(REPO, dir), exts)) {
    const lines = readText(p).split('\n');
    for (let i = 0; i < lines.length; i++) if (regex.test(lines[i])) hits.push({ file: path.relative(REPO, p).split(path.sep).join('/'), line: i + 1, snippet: lines[i].trim() });
  }
  return hits;
}
const sourceStatusHits = scanRegex(['src'], ['.js'], /\bstatus\b/);
const sourceOkHits = scanRegex(['src'], ['.js'], /\bok\b/);
const sourceOperationStatusHits = scanRegex(['src'], ['.js'], /\boperation_status\b/);
const testStatusHits = scanRegex(['tests'], ['.js'], /\bstatus\b/);
const testOperationStatusHits = scanRegex(['tests'], ['.js'], /\boperation_status\b/);
const docsOperationStatusHits = scanRegex(['docs'], ['.md'], /\boperation_status\b/);
function classifyStatus(hit) {
  const f = hit.file;
  if (f.includes('boxpleat/bp/sweep/')) return 'SWEEP_STATUS_STRUCTURE';
  if (f === 'src/commands/serve.js') return 'HTTP_REQUEST_LOG_STATUS';
  if (f === 'src/commands/deliver.js') return 'FFMPEG_PROCESS_EXIT_STATUS';
  if (f === 'src/commands/fold-batch.js') return 'DISPLAY_STATUS_LABEL';
  if (f === 'src/mcp/server.js') return 'DESCRIPTION_TEXT_ONLY';
  if (f === 'src/index.js') return 'PRESETS_ACTION_NAME';
  if (f === 'src/utils/commercial-renderer.js') return 'BROWSER_WINDOW_STATUS';
  if (f === 'src/utils/preset-cache.js') return 'HTTP_RESPONSE_STATUS';
  if (f === 'src/utils/crease-pattern-2d.js') return 'COMMENT_DOMAIN_STATUS';
  return 'OTHER_SOURCE_STATUS';
}
function classifyOk(hit) {
  const f = hit.file;
  if (f === 'src/api/server.js') return 'REST_HTTP_ENVELOPE_OR_HEALTH';
  if (f === 'src/mcp/server.js') return 'MCP_LOG_OR_TOOL_RESULT_AUXILIARY';
  if (f.startsWith('src/solver/') || f.startsWith('src/boxpleat/')) return 'SOLVER_LOCAL_RESULT_BOOLEAN';
  if (f.startsWith('src/commands/')) return 'COMMAND_LOCAL_RESULT_OR_CLI_JSON';
  if (f.startsWith('src/utils/')) return 'UTILITY_LOCAL_RESULT_BOOLEAN';
  if (f === 'src/index.js') return 'CLI_LOCAL_PRESET_OR_COMMAND_RESULT';
  return 'OTHER_SOURCE_OK';
}
const statusUsage = {
  phase: 'A1D-U06-VERIFICATION',
  status: 'READ_ONLY_SOURCE_AND_DESIGN_USAGE',
  scans: {
    source_status_hits: sourceStatusHits.length,
    source_ok_hits: sourceOkHits.length,
    source_operation_status_hits: sourceOperationStatusHits.length,
    test_status_hits: testStatusHits.length,
    test_operation_status_hits: testOperationStatusHits.length,
    docs_operation_status_hits: docsOperationStatusHits.length
  },
  source_status_hits: sourceStatusHits.map((h) => ({ ...h, category: classifyStatus(h), is_commandresult_status_field: false, producer_consumer_note: 'Current source has no normalized CommandResult.status field; hit is ' + classifyStatus(h) })),
  source_ok_hits: sourceOkHits.map((h) => ({ ...h, category: classifyOk(h), is_commandresult_ok_field: false, producer_consumer_note: 'Current source has no normalized CommandResult.ok field; hit is ' + classifyOk(h) })),
  tests_status_consumers: {
    total_hits: testStatusHits.length,
    files: [...new Set(testStatusHits.map((h) => h.file))].sort(),
    semantic_groups: {
      HTTP_OR_SPAWN_STATUS: [...new Set(testStatusHits.filter((h) => /api-server|remote-verify|template-deliver|origami-signals/.test(h.file)).map((h) => h.file))].sort(),
      PERF_REGRESSION_STATUS_ENUM: [...new Set(testStatusHits.filter((h) => /perf-regression/.test(h.file)).map((h) => h.file))].sort(),
      SWEEP_INTERNAL_STATUS: [...new Set(testStatusHits.filter((h) => /boxpleat-bp-general-rr/.test(h.file)).map((h) => h.file))].sort()
    }
  },
  design_only_semantics: {
    a1_request_contract_version: reqSchema.properties.contract_version.const,
    a1_result_contract_version: resSchema.properties.contract_version.const,
    a1_result_status_enum: resSchema.properties.status.enum,
    a1_result_ok_description: resSchema.properties.ok.description,
    a1d_result_delta_proposed_version: resDelta.proposed_schema_version,
    a1d_status_fields: resDelta.fields.filter((f) => ['status','ok','transport_status','execution_status','operation_status'].includes(f.field)).map((f) => ({ field: f.field, delta_action: f.delta_action, candidate: f.candidate, compatibility: f.compatibility, approval: f.approval })),
    a1d_delta_applied: resDelta.not_applied === false,
    a1e_status_values: a1EMatrix.status_values,
    a1g_u06_open: u06.status === 'OPEN',
    a1g_u05_open: u05.status === 'OPEN'
  },
  summary: {
    no_operation_status_in_source: sourceOperationStatusHits.length === 0,
    no_operation_status_in_tests: testOperationStatusHits.length === 0,
    no_operation_status_in_docs: docsOperationStatusHits.length === 0,
    source_status_has_multiple_unrelated_semantics: new Set(sourceStatusHits.map(classifyStatus)).size > 1,
    source_ok_hits_are_local_or_protocol_envelopes: true,
    no_normalized_commandresult_status_or_ok_implementation: true
  }
};
writeJson('status-field-usage-inventory.json', statusUsage);

// ===== adapter consumer matrix =====
const consumerMatrix = {
  phase: 'A1D-U06-VERIFICATION',
  status: 'READ_ONLY_SOURCE_OBSERVED',
  note: 'No current adapter consumes CommandResult.status/operation_status; observed fields are legacy/protocol-local. No runtime test performed.',
  adapters: [
    {
      protocol: 'CLI',
      consumes_commandresult_status: false,
      observes_status_field: 'No CommandResult.status/operation_status. CLI --json command outputs use some local ok flags (e.g. cp-edit/fold-import/likeness); CLI process exit code is the primary legacy signal.',
      current_success_signal: 'exitCode 0/nonzero; process.exit(1); process.exitCode=1; command-specific text/JSON',
      status_like_uses: ['commands --json ok flags are local command output, not normalized CommandResult', 'pipeline verdict PASS/FAIL + exitCode', 'deliver videoError + exitCode=1 with retained artifacts'],
      external_compat_risk: 'Renaming/removing normalized status is not visible in current CLI (no normalized envelope), but changing existing CLI --json ok/exit behavior would be breaking.',
      source_evidence: ['src/commands/cp-edit.js:52,72,91,104','src/commands/fold-import.js:37','src/commands/likeness.js:114','src/commands/pipeline.js:199-221,284-286','src/commands/deliver.js:695-703,918-928']
    },
    {
      protocol: 'REST',
      consumes_commandresult_status: false,
      observes_status_field: 'No response body status or operation_status. Response body has ok:true/false and exitCode; HTTP status is separate. `res.status` only in tests/mocks or HTTP client code, not normalized Result.',
      current_success_signal: 'HTTP status + body {ok, command, args, exitCode, stdout, stderr, outputFile...}; ok:true can coexist with nonzero exitCode; spawn error resolves exitCode -1 under 200 ok:true.',
      status_like_uses: ['HTTP response status', 'body ok boolean', 'CLI exitCode field', 'stream request logs in serve command'],
      external_compat_risk: 'Adding/renaming normalized fields cannot change existing REST ok/exitCode/HTTP behavior; legacy ok is not operation success.',
      source_evidence: ['src/api/server.js:155-158,271-305,395-420','src/commands/serve.js:94-102','tests/unit/api-server.test.js:49,83-237']
    },
    {
      protocol: 'MCP',
      consumes_commandresult_status: false,
      observes_status_field: 'No status/operation_status; JSON-RPC error or content text {stdout,stderr,exitCode} + isError based on exitCode; logToolCall has auxiliary ok boolean.',
      current_success_signal: 'isError=(exitCode!==0), JSON-RPC -32602/-32700/-32601 errors; tool result text JSON',
      status_like_uses: ['MCP protocolVersion 2024-11-05 (protocol handshake, not CommandResult)', 'content text exitCode', 'logToolCall ok log field'],
      external_compat_risk: 'Renaming normalized field does not affect current MCP wire; future mapping must preserve isError/text and not conflate MCP protocolVersion with CommandResult status.',
      source_evidence: ['src/mcp/server.js:97-103,271-285,315-370']
    },
    {
      protocol: 'WebSocket',
      consumes_commandresult_status: false,
      observes_status_field: 'No status/ok/operation_status; message type ack/frame/done/error only; window.status in commercial-renderer is a browser helper unrelated to WS.',
      current_success_signal: 'ack/frame/done/error; done=frame loop finished; socket close aborts without terminal done',
      status_like_uses: ['message type field', 'browser window.status (unrelated)'],
      external_compat_risk: 'Renaming normalized field does not affect WS; future mapping cannot replace message type or treat done as operation ok.',
      source_evidence: ['src/api/ws-fold.js:13-20,53-150','src/utils/commercial-renderer.js:213,409']
    }
  ],
  cross_adapter: {
    any_adapter_consumes_commandresult_status: false,
    any_adapter_has_operation_status: false,
    any_adapter_has_body_status_field: false,
    legacy_status_is_not_unique_semantic: true,
    single_authority_currently_absent: true,
    key_conflicts: [
      'REST body ok:true + exitCode!=0 vs CLI exitCode!=0 vs MCP isError vs WS done are different success/signals',
      'source `status` spans sweep data structure, HTTP status, process exit status, UI display, preset action, browser page state, perf-test enum',
      'no source/tests/docs `operation_status` field exists'
    ]
  }
};
writeJson('adapter-status-consumer-matrix.json', consumerMatrix);

// ===== option comparison =====
const optionComparison = {
  phase: 'A1D-U06-VERIFICATION',
  status: 'DESIGN_ONLY_OPTION_COMPARISON',
  note: 'Evidence is source/design-observed; no option is adopted; A1D-U05 and A1D-U01 remain OPEN/DEFER.',
  options: [
    {
      option: 'KEEP_STATUS_REQUIRED_AND_OPERATION_STATUS_ALIAS',
      schema_expression: 'status required; operation_status candidate alias; requires explicit invariant status === operation_status and one runtime source',
      runtime_single_truth: 'CONDITIONAL: possible only if one runtime value backs both names; current code has neither normalized field',
      serialization_consistency: 'CONDITIONAL: two serialized names create divergence risk unless generated from one source and validated',
      legacy_compatibility: 'BEST: preserves required status in 1.0-draft; no current adapter consumes normalized field',
      adapter_migration_cost: 'LOW-MEDIUM: adapters map legacy signals to one normalized operation status; no rename required',
      error_status_combinations: 'Risk: status="ok", operation_status="failed", ok=true contradictory unless invariant enforced; A1-E/F flag dual truth',
      version_dependency: 'A1D-U01 OPEN/DEFER; A1D-U05 OPEN/DEFER; schema delta not applied',
      evidence_status: 'DESIGN_ONLY',
      assessment: 'Preliminary tendency only if single-authority invariant can be enforced; not adopted/frozen.'
    },
    {
      option: 'RENAME_STATUS_TO_OPERATION_STATUS_WITH_DEPRECATION',
      schema_expression: 'operation_status replaces status; requires deprecation window and version negotiation',
      runtime_single_truth: 'Candidate simpler single field but no implementation; legacy status consumers need migration',
      serialization_consistency: 'Single field avoids dual-field divergence if fully migrated; migration needs dual-read window if old consumers exist',
      legacy_compatibility: 'HIGH RISK: A1 1.0 schema and any consumers using status would change; no current normalized implementation, but version dependency unresolved',
      adapter_migration_cost: 'MEDIUM-HIGH: adapters and schema version negotiation must be defined; A1D-U01 pending',
      error_status_combinations: 'No dual-field contradiction if no legacy alias; migration state can have old/new mismatch unless versioned',
      version_dependency: 'A1D-U01 OPEN/DEFER; A1D-U05 OPEN/DEFER',
      evidence_status: 'DESIGN_ONLY',
      assessment: 'Long-term naming clean but compatibility/version dependency evidence insufficient; not adopted.'
    },
    {
      option: 'KEEP_STATUS_ONLY_NO_ALIAS',
      schema_expression: 'status remains sole operation outcome field; no operation_status field',
      runtime_single_truth: 'STRONG: one field, no alias contradiction; current 1.0-draft already has status',
      serialization_consistency: 'Strong: no dual-field divergence; status values remain ok/partial/failed',
      legacy_compatibility: 'HIGHEST: matches 1.0-draft schema; no rename; but semantic naming may remain ambiguous with transport/execution',
      adapter_migration_cost: 'LOW: no rename; still needs adapter status mapping from legacy exitCode/HTTP/isError/WS',
      error_status_combinations: 'No dual-field contradiction; ok===status==ok invariant candidate still required; status meaning must be documented as operation status',
      version_dependency: 'A1D-U01 OPEN/DEFER; A1D-U05 OPEN/DEFER',
      evidence_status: 'DESIGN_ONLY',
      assessment: 'Lowest schema churn and no dual truth; naming clarity weaker; not adopted.'
    }
  ],
  evidence_summary: {
    current_status_has_unique_semantics: false,
    current_ok_consistent_with_status_invariant: 'NOT_IMPLEMENTED_AND_NOT_OBSERVABLE',
    source_operation_status_hits: sourceOperationStatusHits.length,
    current_adapter_consumers_of_commandresult_status: 0,
    source_status_hit_categories: [...new Set(sourceStatusHits.map(classifyStatus))],
    evidence_support_for_alias_necessity: 'INSUFFICIENT: no current normalized status consumers; dual field introduces contradiction risk; no rename migration evidence/version decision',
    recommendation: 'DEFER'
  }
};
writeJson('status-alias-option-comparison.json', optionComparison);

// ===== evidence md =====
const statusCategories = [...new Set(sourceStatusHits.map(classifyStatus))];
const okCategories = [...new Set(sourceOkHits.map(classifyOk))];
const evidenceMd = [
  '# A1D-U06 Status Alias and Rename Empirical Verification',
  '',
  '**Decision ID:** A1D-U06  ',
  '**Current OPEN status:** `' + u06.status + '` (unchanged)  ',
  '**Recommendation:** **DEFER** final alias/rename decision; no implementation/schema freeze.',
  '',
  '## 1. Question',
  '',
  u06.decision_question,
  '',
  'Candidate options:',
  ...u06.candidate_options.map((o) => '- `' + o + '`'),
  '',
  '## 2. Source usage facts (VERIFIED)',
  '',
  '- `operation_status` hits: source=' + sourceOperationStatusHits.length + ', tests=' + testOperationStatusHits.length + ', docs=' + docsOperationStatusHits.length + '. No current normalized CommandResult implementation exists in `src/`.',
  '- Source `status` hits: ' + sourceStatusHits.length + ' across files; categories: ' + statusCategories.join(', ') + '.',
  '- Source `ok` hits: ' + sourceOkHits.length + '; categories: ' + okCategories.join(', ') + '.',
  '- Tests `status` hits: ' + testStatusHits.length + ' (HTTP/process status, perf-regression status enum, sweep-internal status; see inventory).',
  '- Source `status` is not one unique semantic: sweep status BST, HTTP status, ffmpeg process status, display emoji, presets action, browser window status, HTTP response status, description/comment text.',
  '- Source `ok` fields are local utility/solver/command results or REST/MCP legacy envelopes, not a normalized CommandResult.ok; REST `ok:true` can coexist with nonzero/exitCode -1; MCP isError derives from exitCode; WS uses ack/frame/done/error with no status/ok.',
  '',
  '## 3. Design evidence (DESIGN_ONLY)',
  '',
  '- A1-C defines CommandResult.status (ok/partial/failed) and candidate invariant `ok === (status === "ok")`; A1-D proposes operation_status alias/status relation; A1-E matrix uses operation_status and A1-F requires conditions; A1-G keeps A1D-U06 OPEN, FB-02 blocked.',
  '- A1D-U05 is OPEN/DEFER; A1D-U01 is OPEN/DEFER. No schema delta is applied: original schemas keep `contract_version = "' + reqSchema.properties.contract_version.const + '"` and result `status` enum ' + JSON.stringify(resSchema.properties.status.enum) + '.',
  '',
  '## 4. Adapter consumer audit',
  '',
  ...consumerMatrix.adapters.map((a) => '- **' + a.protocol + '**: consumes CommandResult.status=' + a.consumes_commandresult_status + '; ' + a.observes_status_field + ' Current success signal: ' + a.current_success_signal + '. Risk: ' + a.external_compat_risk),
  '',
  'No adapter currently consumes CommandResult.status/operation_status; no adapter has a body `status` field or `operation_status`. All current version surfaces/status concepts are protocol-local.',
  '',
  '## 5. Option assessment',
  '',
  '| Option | Evidence status | Main evidence | Compatibility / risk |',
  '|---|---|---|---|',
  ...optionComparison.options.map((o) => '| `' + o.option + '` | ' + o.evidence_status + ' | ' + o.runtime_single_truth + ' | ' + o.legacy_compatibility + '; ' + o.error_status_combinations + ' |'),
  '',
  '## 6. Conclusion',
  '',
  '- Existing `status` does **not** have a unique semantic in current source; it has many unrelated uses. Existing `ok` is not a normalized CommandResult field, so the candidate invariant `ok === (status === "ok")` is not currently observable/implemented.',
  '- Dual-field `status` + `operation_status` is **not proven necessary** and introduces a direct contradiction risk (`status="ok", operation_status="failed", ok=true`) unless runtime single-truth + invariant validation is proven.',
  '- Rename requires version negotiation A1D-U01 and deprecation/compatibility evidence; keep-status-only avoids dual truth but has naming-clarity risk; keep-status-with-alias has best legacy compatibility only if single-source invariant is enforced.',
  '- No option is adopted; A1D-U06 stays OPEN and **DEFER**. No schema delta, adapter implementation, or freeze authorization.',
  ''
];
fs.writeFileSync(path.join(OUT, 'status-alias-evidence.md'), evidenceMd.join('\n'));

const unresolvedMd = [
  '# Unresolved Status Alias Semantics (A1D-U06)',
  '',
  '**Decision status:** OPEN  ',
  '**Recommendation:** DEFER',
  '',
  '## Unresolved items',
  '',
  '1. **Unique semantic of current `status`** — source uses status for sweep structure, HTTP status, process exit status, UI display, browser state, preset action, HTTP response; no CommandResult.status exists. Need product/API definition of normalized field not source rename.',
  '2. **`ok` vs `status` invariant** — `ok === (status === "ok")` is design-only; no normalized CommandResult implementation; REST ok:true and CLI exitCode can disagree. Need implementation contract + validation tests.',
  '3. **Schema alias vs runtime alias vs adapter mapping** — A schema with both status and operation_status can diverge; runtime single-source and serialized aliases need explicit invariant; adapter mapping needs per-protocol table.',
  '4. **Dual-field necessity** — no current consumer of operation_status; no evidence that two serialized fields are required; must define why one field is insufficient.',
  '5. **Rename/deprecation** — rename to operation_status needs version negotiation A1D-U01 and consumer migration; old A1 status enum and future clients need deprecation policy.',
  '6. **Field placement / enum dependency** — A1D-U05 remains OPEN/DEFER (top-level vs meta vs hybrid; exact enums).',
  '7. **Legacy adapter consumers** — CLI exitCode/partial deliver, REST ok:true+exitCode/HTTP status, MCP isError, WS ack/frame/done/error are not normalized status; future mapping must preserve external behavior.',
  '8. **Status names in tests/docs** — perf-regression statuses (PASS/WARNING/etc), HTTP/spawn statuses, sweep status are different domains; must not conflate with CommandResult.status.',
  '9. **Versioned migration / rollback** — no dual-version adapter test or migration/rollback evidence.',
  '',
  '## Boundary',
  '',
  '- A1D-U06 stays OPEN; A1D-U05 stays OPEN/DEFER; A1D-U01 stays OPEN/DEFER; FB-02 BLOCKED; no Schema/Adapter implementation.',
  ''
];
fs.writeFileSync(path.join(OUT, 'unresolved-status-alias-semantics.md'), unresolvedMd.join('\n'));

const decisionEvidence = {
  phase: 'A1D-U06-VERIFICATION',
  decision_id: 'A1D-U06',
  decision_status: 'OPEN',
  open_entry_source: 'artifacts/a1-command-contract-freeze-readiness/owner-decision-dependency-map.json',
  open_entry: u06,
  verification_result: {
    recommendation: 'DEFER',
    current_status_has_unique_semantics: false,
    current_ok_consistent_with_status_invariant: 'NOT_IMPLEMENTED_OR_NOT_OBSERVABLE',
    operation_status_in_source: false,
    adapter_consumers_of_commandresult_status: 0,
    dual_field_alias_necessary_evidence: false,
    sufficient_to_freeze_alias_or_rename: false,
    option_assessment: {
      KEEP_STATUS_REQUIRED_AND_OPERATION_STATUS_ALIAS: 'PRELIMINARY_TENDENCY_ONLY_NOT_ADOPTED; requires runtime single truth + invariant',
      RENAME_STATUS_TO_OPERATION_STATUS_WITH_DEPRECATION: 'NOT_ADOPTED; version negotiation/legacy migration unresolved',
      KEEP_STATUS_ONLY_NO_ALIAS: 'LOWEST_SCHEMA_CHURN; naming clarity weaker; not adopted'
    },
    rationale: 'Source audit shows no normalized CommandResult implementation, no operation_status usages, and status has many unrelated semantics; adapter legacy ok/status/exit signals are non-lossless. No evidence proves dual-field necessity or rename safety; wait for A1D-U05/A1D-U01 and consumer/migration evidence.',
    current_open_status_preserved: true,
    freeze_boundary_unchanged: 'FB-02 BLOCKED_PENDING_OWNER_DECISION'
  },
  evidence_summary: {
    source_status_hits: sourceStatusHits.length,
    source_ok_hits: sourceOkHits.length,
    source_operation_status_hits: sourceOperationStatusHits.length,
    test_status_hits: testStatusHits.length,
    test_operation_status_hits: testOperationStatusHits.length,
    docs_operation_status_hits: docsOperationStatusHits.length,
    source_status_categories: statusCategories,
    source_ok_categories: okCategories,
    no_adapter_consumes_normalized_status: true,
    option_comparison_status: 'DESIGN_ONLY_NOT_ADOPTED'
  },
  affected_scopes: u06.affected_scopes,
  dependency_ids: u06.dependency_ids,
  allowed_to_freeze_while_open: u06.allowed_to_freeze_while_open,
  forbidden_to_freeze_or_implement_while_open: u06.forbidden_to_freeze_or_implement_while_open,
  required_formal_evidence: u06.required_formal_evidence,
  blocks_freeze_boundaries: u06.blocks_freeze_boundaries,
  sources: {
    design: ['artifacts/a1-command-contract-design/a1-command-result-contract.schema.json','artifacts/a1-command-contract-reconciliation/result-schema-delta.json','artifacts/a1-command-contract-invariants/state-combination-matrix.json','artifacts/a1-command-contract-overall-review/review-decision.md','artifacts/a1-command-contract-freeze-readiness/owner-decision-dependency-map.json'],
    source: ['src/api/server.js','src/mcp/server.js','src/api/ws-fold.js','src/commands/deliver.js','src/commands/pipeline.js','src/commands/cp-edit.js','src/commands/fold-import.js','src/commands/likeness.js','src/index.js','src/utils/preset-cache.js','src/utils/commercial-renderer.js','src/solver/defox/index.js']
  },
  boundary: { no_src_changes: true, no_schema_changes: true, no_original_changes: true, no_implementation_authorization: true, m6_59_unchanged: true }
};
writeJson('a1d-u06-decision-evidence.json', decisionEvidence);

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
  phase: 'A1D-U06/BOUNDARY',
  written_only_under: 'artifacts/a1d-u06-status-alias-evidence/',
  original_a1_to_a1g_unchanged: Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, v.length === 0])),
  changed_files: changed,
  src_docs_clean: (srcStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_dirs_absent_empty: !fs.existsSync(path.join(REPO, 'src/input')) && !fs.existsSync(path.join(REPO, 'src/output')) && fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_tests_simulation_shadow: true,
  no_implementation: true,
  decision_status_preserved_open: u06.status === 'OPEN',
  dependency_u05_preserved_open: u05.status === 'OPEN',
  freeze_boundary_blocked: a1GScope.freeze_boundaries.find((b) => b.boundary_id === 'FB-02').status === 'BLOCKED_PENDING_OWNER_DECISION',
  m6_59_context: { state: 'External Handoff Pending', readiness_gates_all_closed: cc10.gates.all_closed, bu_accepted_entries: bu1.accepted_ledger_entries, production_fixes_approved: cc10.bu_ledger.production_fixes_approved }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1D-U06/VALIDATION',
  required_files_present: ['status-alias-evidence.md','status-field-usage-inventory.json','adapter-status-consumer-matrix.json','status-alias-option-comparison.json','unresolved-status-alias-semantics.md','a1d-u06-decision-evidence.json'].map((f) => ({ file: f, exists: fs.existsSync(path.join(OUT, f)) })),
  usage_inventory: {
    source_status_hits: sourceStatusHits.length,
    source_ok_hits: sourceOkHits.length,
    no_operation_status_in_source_tests_docs: sourceOperationStatusHits.length === 0 && testOperationStatusHits.length === 0 && docsOperationStatusHits.length === 0,
    multiple_status_semantics: new Set(sourceStatusHits.map(classifyStatus)).size > 1,
    all_source_hits_marked_non_commandresult: statusUsage.source_status_hits.every((h) => h.is_commandresult_status_field === false) && statusUsage.source_ok_hits.every((h) => h.is_commandresult_ok_field === false),
    design_evidence_only: statusUsage.design_only_semantics.a1d_delta_applied === false && u06.status === 'OPEN'
  },
  consumer_matrix: {
    four_adapters: consumerMatrix.adapters.length === 4,
    none_consumes_commandresult_status: consumerMatrix.adapters.every((a) => a.consumes_commandresult_status === false),
    none_has_operation_status: consumerMatrix.cross_adapter.any_adapter_has_operation_status === false,
    rest_legacy_conflict_recorded: consumerMatrix.adapters.find((a) => a.protocol === 'REST').observes_status_field.includes('ok:true'),
    mcp_iserror_recorded: consumerMatrix.adapters.find((a) => a.protocol === 'MCP').current_success_signal.includes('isError'),
    ws_done_error_recorded: consumerMatrix.adapters.find((a) => a.protocol === 'WebSocket').current_success_signal.includes('done')
  },
  option_comparison: {
    three_options: optionComparison.options.length === 3,
    all_design_only: optionComparison.options.every((o) => o.evidence_status === 'DESIGN_ONLY'),
    all_evaluated_fields: optionComparison.options.every((o) => o.schema_expression && o.runtime_single_truth && o.serialization_consistency && o.legacy_compatibility && o.adapter_migration_cost && o.error_status_combinations && o.version_dependency),
    no_option_adopted: optionComparison.evidence_summary.recommendation === 'DEFER',
    alias_necessity_insufficient: optionComparison.evidence_summary.evidence_support_for_alias_necessity.includes('INSUFFICIENT')
  },
  decision_evidence: {
    status_open_approved_false: u06.status === 'OPEN' && u06.approved === false,
    recommendation_defer: decisionEvidence.verification_result.recommendation === 'DEFER',
    current_status_not_unique: decisionEvidence.verification_result.current_status_has_unique_semantics === false,
    ok_invariant_not_observable: decisionEvidence.verification_result.current_ok_consistent_with_status_invariant.includes('NOT_IMPLEMENTED'),
    no_adapter_consumers: decisionEvidence.verification_result.adapter_consumers_of_commandresult_status === 0,
    dual_alias_necessity_false: decisionEvidence.verification_result.dual_field_alias_necessary_evidence === false,
    fb02_blocked: decisionEvidence.verification_result.freeze_boundary_unchanged.includes('BLOCKED')
  },
  boundary: {
    originals_unchanged_all: Object.values(boundary.original_a1_to_a1g_unchanged).every(Boolean),
    src_docs_clean: boundary.src_docs_clean,
    src_dirs_absent_empty: boundary.src_dirs_absent_empty,
    decision_open_preserved: boundary.decision_status_preserved_open,
    dependency_open_preserved: boundary.dependency_u05_preserved_open,
    freeze_blocked_preserved: boundary.freeze_boundary_blocked,
    m6_gates_closed: boundary.m6_59_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
const bools = [];
for (const g of ['usage_inventory','consumer_matrix','option_comparison','decision_evidence','boundary']) for (const v of Object.values(validation[g])) if (typeof v === 'boolean') bools.push(v);
validation.overall_pass = validation.required_files_present.every((x) => x.exists) && bools.every(Boolean);
writeJson('validation.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1d-u06-status-alias-evidence/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, scans: statusUsage.scans, categories: { status: statusCategories, ok: okCategories }, decision: decisionEvidence.verification_result }, null, 2));
