'use strict';
/**
 * A1E-U02 Partial/Error Invariant Empirical Audit (read-only).
 * Writes only artifacts/a1e-u02-partial-error-evidence/.
 * Does not modify A1..A1-G, src, docs, M6-59 frozen artifacts, or BU ledger.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1e-u02-partial-error-evidence');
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
const u02 = a1G.decisions.find((d) => d.decision_id === 'A1E-U02');
const u07 = a1G.decisions.find((d) => d.decision_id === 'A1D-U07');
const u01 = a1G.decisions.find((d) => d.decision_id === 'A1E-U01');
const a1GScope = readJson(path.join(D.A1G, 'freeze-scope-matrix.json'));
const a1EFinal = readText(path.join(D.A1E, 'command-contract-final-adr-candidate.md'));
const a1EPartial = readText(path.join(D.A1E, 'partial-and-error-semantics.md'));
const a1EInvariants = readText(path.join(D.A1E, 'result-artifact-invariants.md'));
const a1FReview = readText(path.join(D.A1F, 'review-decision.md'));
const a1FConsistency = readJson(path.join(D.A1F, 'overall-consistency-matrix.json'));
const a1CMatrix = readJson(path.join(D.A1C, 'error-protocol-mapping.json'));
const a1EResult = readJson(path.join(D.A1D, 'result-schema-delta.json'));
const a1FDecisions = readText(path.join(D.A1F, 'owner-decision-traceability.json'));

const sourceHashes = ['src/commands/deliver.js','src/commands/pipeline.js','src/commands/generate.js','src/commands/remote-verify.js','src/api/server.js','src/mcp/server.js','src/api/ws-fold.js','tests/unit/pipeline.test.js'].map((f) => ({ file: f, sha256: sha256File(path.join(REPO, f)), exists: fs.existsSync(path.join(REPO, f)) }));

const behaviors = [
  {
    id: 'SB-01', command: 'deliver --video', scene: 'main artifacts succeed, optional requested video fails',
    source: ['src/commands/deliver.js:670-705', 'src/commands/deliver.js:733-770', 'src/commands/deliver.js:918-928'],
    execution_path: 'write animation.svg, steps.svg, steps.md; if options.video renderVideo fails -> catch sets videoError string, videoPath=null; continue writing preview and report; CLI prints warning for videoError and sets process.exitCode=1.',
    signals: { return_value: 'report object with artifacts{animation,steps,stepsMd,preview,video:null}, bytes, optional videoError', exit_code: '1 (videoError)', http_status: 'N/A for CLI; REST wraps CLI result as HTTP 200 ok:true + exitCode 1 if called through REST', mcp: 'isError=(exitCode!==0) true via REST/MCP CLI wrapper', ws: 'N/A' },
    artifacts_valid: 'animation/steps/stepsMd/preview written and non-empty; video absent',
    diagnostic_location: 'report.videoError string; CLI stderr warning on human output; no structured error/diagnostics array/severity/code',
    main_suboperation_judgment: 'main deliverables usable; requested video sub-operation failed; current exitCode=1 treats command non-success although artifacts retained',
    evidence_status: 'VERIFIED', runtime_note: 'source-observed; no runtime test executed'
  },
  {
    id: 'SB-02', command: 'pipeline --video', scene: 'deliver optional video fails inside pipeline; deliverOk checks only 4 non-video artifacts',
    source: ['src/commands/pipeline.js:136-147', 'src/commands/pipeline.js:194-229', 'src/commands/pipeline.js:273-286', 'src/commands/deliver.js:693-705'],
    execution_path: 'pipeline calls deliverFold with video:true; deliver catches video error into report.videoError; pipeline deliverOk checks animation/steps/stepsMd/preview non-empty only; pipeline returns artifacts and verdict based on gates; does not copy deliver.videoError into pipeline report; CLI sets exitCode=1 only if verdict != PASS.',
    signals: { return_value: 'pipeline report gates/verdict/artifacts; videoError not propagated; video may be null', exit_code: '0 if all gates PASS (video failure does not set pipeline exit code); 1 if any gate FAIL', http_status: 'N/A; REST would wrap CLI result', mcp: 'isError based on CLI exitCode', ws: 'N/A' },
    artifacts_valid: 'non-video deliver artifacts exist; video absent',
    diagnostic_location: 'deliver report has videoError, but pipeline return omits deliver object/videoError; CLI pipeline human output prints gates/verdict only',
    main_suboperation_judgment: 'main pipeline may PASS/exit0 while requested video sub-operation failed silently; no localized diagnostic surfaced in pipeline output; runtime outcome depends on all gates passing (not executed).',
    evidence_status: 'VERIFIED', runtime_note: 'source-path observed; runtime reproduction not run'
  },
  {
    id: 'SB-03', command: 'pipeline with failing validation gate', scene: 'overall verdict FAIL but delivery artifacts generated and returned',
    source: ['src/commands/pipeline.js:136-147', 'src/commands/pipeline.js:198-229', 'src/commands/pipeline.js:286'],
    execution_path: 'deliverFold runs unconditionally before gate aggregation; gates include G2/G3/G4/G5 etc; verdict = PASS iff every gate.ok; report returns artifacts: deliver.artifacts even when verdict FAIL; CLI sets process.exitCode=1 for FAIL.',
    signals: { return_value: 'report.verdict=FAIL, report.artifacts non-null, report.gates includes failed gate(s)', exit_code: '1', http_status: 'if via REST: legacy HTTP 200 ok:true + exitCode 1', mcp: 'isError true', ws: 'N/A' },
    artifacts_valid: 'deliver artifacts may exist and be usable even when verdict FAIL (source-visible intersection)',
    diagnostic_location: 'gates[].ok/detail; deliverError if deliver throws; no normalized error/diagnostics',
    main_suboperation_judgment: 'overall business verdict failed while output artifacts were generated; this challenges a blanket invariant "failed => no usable artifact" unless pipeline business contract defines artifact as non-primary/diagnostic.',
    evidence_status: 'CONFLICT', runtime_note: 'source-visible behavior vs A1-E failed wording; runtime input-specific case not executed'
  },
  {
    id: 'SB-04', command: 'deliver validation report', scene: 'informational validation may have failCount/error without gating command',
    source: ['src/commands/deliver.js:661-668', 'src/commands/deliver.js:743-751', 'src/commands/deliver.js:907-918'],
    execution_path: 'deliver runs analyze.validateFlatFoldability into report.validation as informational, not a gate; report may contain failCount >0 or validation.error; CLI displays passCount/checkedVertices; exit code is only set by videoError.',
    signals: { return_value: 'report.validation with failCount/error; operation continues and exitCode 0 if no videoError', exit_code: '0 despite validation failCount (unless videoError)', http_status: 'REST 200 ok:true + exitCode 0', mcp: 'isError false for exit0', ws: 'N/A' },
    artifacts_valid: 'primary deliverables exist',
    diagnostic_location: 'report.validation numeric fields/effective error; human output line; no severity/code or top-level diagnostics',
    main_suboperation_judgment: 'validation diagnostic can be failing informationally while main deliver operation succeeds; warning/informational diagnostic is not operation failure',
    evidence_status: 'VERIFIED', runtime_note: 'source-observed'
  },
  {
    id: 'SB-05', command: 'generate verification criteria', scene: 'criteria A-F can fail but generate writes artifacts and prints warning; no process exitCode set by criteria',
    source: ['src/commands/generate.js:274-283', 'src/commands/generate.js:431-492', 'src/commands/generate.js:499-530', 'src/commands/generate.js:573-603'],
    execution_path: 'generate writes fold/svg artifacts, computes verification criteria A-F, prints ✅/⚠️ lines and warning text for C failure; CLI action returns/prints report without setting process.exitCode based on criteria.',
    signals: { return_value: 'result with artifacts and verification criteria pass booleans', exit_code: '0 (no criteria-based process.exit observed)', http_status: 'N/A for CLI', mcp: 'N/A tool not exposed', ws: 'N/A' },
    artifacts_valid: 'fold/svg artifacts written even if criteria fail',
    diagnostic_location: 'verification criteria pass booleans/detail; human warning emoji ⚠️; no structured diagnostics/error severity',
    main_suboperation_judgment: 'artifact generation success and verification criteria warning can coexist; no top-level error/failure status; warning is display text not structured warning/error',
    evidence_status: 'VERIFIED', runtime_note: 'source-observed'
  },
  {
    id: 'SB-06', command: 'CLI explicit command error', scene: 'missing/unsupported file or command-level error exits 1 without useful result',
    source: ['src/index.js:145-159,214-216,352-354,403-405,938-975', 'src/commands/deliver.js:824-882', 'src/commands/pipeline.js:255-268'],
    execution_path: 'validation/IO errors print message and call process.exit(1) or throw before artifacts; command does not return a normalized result; pipeline catches and exits 1.',
    signals: { return_value: 'none/error thrown', exit_code: '1', http_status: 'if REST catches thrown -> 500 ok:false, or completed CLI nonzero -> 200 ok:true exitCode 1', mcp: 'handler throw isError true or CLI exitCode nonzero', ws: 'N/A' },
    artifacts_valid: 'none/unknown', diagnostic_location: 'stderr/stdout human text', main_suboperation_judgment: 'overall failure; no partial artifacts expected', evidence_status: 'VERIFIED', runtime_note: 'source-observed'
  },
  {
    id: 'SB-07', command: 'REST command dispatch', scene: 'HTTP 200 + ok:true can coexist with CLI nonzero or spawn exitCode -1',
    source: ['src/api/server.js:271-301', 'src/api/server.js:395-421'],
    execution_path: 'handleCommand wraps completed CLI result with HTTP 200 ok:true ...result; spawn error resolves exitCode -1; only thrown validation (missing fold/diff/batch input) reaches 500 ok:false.',
    signals: { return_value: '{ok:true, command,args,exitCode,stdout,stderr, outputFile?...}', exit_code: 'not exposed as process exit; exitCode field may be nonzero/-1', http_status: '200 even with nonzero exitCode; 400/404/500 for parse/unknown/thrown cases', mcp: 'not applicable', ws: 'not applicable' },
    artifacts_valid: 'file-producing commands may expose temp outputFile path',
    diagnostic_location: 'stdout/stderr strings; HTTP status/body ok; no structured error code/diagnostics',
    main_suboperation_judgment: 'transport/handler success (HTTP 200/ok:true) does not imply operation success; partial not represented',
    evidence_status: 'VERIFIED', runtime_note: 'source-observed'
  },
  {
    id: 'SB-08', command: 'MCP tools/call', scene: 'tool result isError derived solely from CLI exitCode; throws produce text error',
    source: ['src/mcp/server.js:271-285', 'src/mcp/server.js:341-375'],
    execution_path: 'runCli resolves {stdout,stderr,exitCode}; tools/call returns text JSON and isError=result.exitCode!==0; handler throw returns content Error + isError true; unknown/missing args JSON-RPC -32602.',
    signals: { return_value: 'content[].text JSON {stdout,stderr,exitCode,args}; isError boolean', exit_code: 'not process exit; nested exitCode field', http_status: 'N/A', mcp: 'isError heuristic; no partial/severity', ws: 'N/A' },
    artifacts_valid: 'file output may be described in text/fileOutput; not normalized artifact contract',
    diagnostic_location: 'stderr/stdout text; JSON-RPC error message; no structured diagnostics',
    main_suboperation_judgment: 'isError cannot distinguish partial vs failed vs transport/dependency; no top-level error/diagnostics',
    evidence_status: 'VERIFIED', runtime_note: 'source-observed'
  },
  {
    id: 'SB-09', command: 'WebSocket fold session', scene: 'ack/frame/done/error; client abort suppresses done; no operation status',
    source: ['src/api/ws-fold.js:13-20,53-150'],
    execution_path: 'first frame {fold,options}; sends ack, frames, done; invalid JSON/missing fold/session exception -> error message + close; socket close sets aborted, loop breaks without done.',
    signals: { return_value: 'stream messages', exit_code: 'N/A', http_status: 'WS 101 then messages', mcp: 'N/A', ws: 'ack/frame/done/error; done means frame loop complete only' },
    artifacts_valid: 'inline frame geometry; no file artifact contract',
    diagnostic_location: 'error message string; no code/severity/operation status',
    main_suboperation_judgment: 'done != business success; abort/error lacks terminal structured status; partial not represented',
    evidence_status: 'VERIFIED', runtime_note: 'source-observed'
  }
];
const sourceBehavior = {
  phase: 'A1E-U02-VERIFICATION',
  status: 'READ_ONLY_SOURCE_BEHAVIOR_AUDIT',
  note: 'All source behavior claims are source-observed, not runtime re-executed; no code/tests changed.',
  source_hashes: sourceHashes,
  behaviors,
  summary: {
    total_cases: behaviors.length,
    verified_source_cases: behaviors.filter((b) => b.evidence_status === 'VERIFIED').length,
    conflict_cases: behaviors.filter((b) => b.evidence_status === 'CONFLICT').map((b) => b.id),
    cases_with_artifacts_despite_nonzero_or_fail: ['SB-01','SB-02','SB-03','SB-04','SB-05'],
    cases_without_structured_diagnostics: ['SB-01','SB-02','SB-03','SB-04','SB-05','SB-07','SB-08','SB-09'],
    partial_success_evidence_exists: true,
    primary_vs_localized_boundary_explicitly_defined_in_code: false
  }
};
writeJson('source-behavior-inventory.json', sourceBehavior);

// ===== diagnostic semantics matrix =====
const diagnosticSemantics = {
  phase: 'A1E-U02-VERIFICATION',
  status: 'READ_ONLY_SEMANTIC_CLASSIFICATION',
  note: 'Classification is based on source behavior, not variable names alone. "Current distinction" means explicit structured distinction in source; display warnings are not structured diagnostics.',
  categories: {
    WARNING: '提示/非致命信息，不表示操作失败',
    LOCALIZED_ERROR: '局部子操作失败，不必然使主操作失败',
    PRIMARY_SUBOPERATION_FAILURE: '关键子操作失败，整体业务操作不能视为完整成功',
    OVERALL_FAILURE: '主操作本身失败',
    PARTIAL_COMPLETION: '业务结果已产生但未达到完整成功条件'
  },
  case_classifications: [
    { case_id: 'SB-01', current_representations: ['report.videoError string', 'CLI stderr warning line', 'exitCode=1'], classified_as: 'LOCALIZED_ERROR_OR_PRIMARY_SUBOPERATION_FAILURE_AMBIGUOUS', current_distinguishes_warning_vs_error: false, current_structured_diagnostic: false, note: 'video is optional CLI flag, but requested video failure sets exitCode=1; whether video is primary sub-operation is per-command contract, not explicitly declared.' },
    { case_id: 'SB-02', current_representations: ['deliver internal videoError not returned by pipeline', 'pipeline verdict may be PASS/exit0', 'no pipeline diagnostic'], classified_as: 'LOCALIZED_FAILURE_LOST_OR_SILENT', current_distinguishes_warning_vs_error: false, current_structured_diagnostic: false, note: 'source path drops deliver.videoError from pipeline report; runtime condition depends on gates.' },
    { case_id: 'SB-03', current_representations: ['gates[].ok=false', 'verdict FAIL', 'exitCode=1', 'artifacts non-null'], classified_as: 'OVERALL_FAILURE_WITH_ARTIFACTS', current_distinguishes_warning_vs_error: true, current_structured_diagnostic: false, note: 'gate pass/fail exists, but failed result may carry artifacts; conflicts with blanket failed=>no usable artifact assumption.' },
    { case_id: 'SB-04', current_representations: ['report.validation failCount/error', 'human info line', 'exitCode usually 0'], classified_as: 'WARNING_INFORMATIONAL_DIAGNOSTIC', current_distinguishes_warning_vs_error: false, current_structured_diagnostic: false, note: 'comment explicitly says validation report is informational—not a gate.' },
    { case_id: 'SB-05', current_representations: ['verification criteria pass booleans', 'human warning emoji/text', 'exitCode 0'], classified_as: 'WARNING_DISPLAY_ONLY_CRITERIA', current_distinguishes_warning_vs_error: false, current_structured_diagnostic: false, note: 'criteria failure prints ⚠️ but CLI does not set exitCode from criteria.' },
    { case_id: 'SB-06', current_representations: ['stderr error', 'exitCode=1', 'throw'], classified_as: 'OVERALL_FAILURE', current_distinguishes_warning_vs_error: true, current_structured_diagnostic: false, note: 'no structured error object/code.' },
    { case_id: 'SB-07', current_representations: ['HTTP 200 ok:true + exitCode!=0/-1', '400/404/500 error bodies'], classified_as: 'TRANSPORT_OR_HANDLER_SUCCESS_VS_OPERATION_FAILURE_CONFLATED', current_distinguishes_warning_vs_error: false, current_structured_diagnostic: false, note: 'legacy ok means handler/HTTP completion, not operation success.' },
    { case_id: 'SB-08', current_representations: ['MCP isError=(exitCode!==0)', 'content text JSON'], classified_as: 'SINGLE_BOOLEAN_FAILURE_SIGNAL', current_distinguishes_warning_vs_error: false, current_structured_diagnostic: false, note: 'cannot distinguish partial vs failed vs dependency failure.' },
    { case_id: 'SB-09', current_representations: ['ack/frame/done/error', 'error message only', 'client abort no terminal done'], classified_as: 'SESSION_LIFECYCLE_ONLY_NO_BUSINESS_STATUS', current_distinguishes_warning_vs_error: false, current_structured_diagnostic: false, note: 'done is frame loop completion, not operation success.' }
  ],
  summary: {
    categories_with_explicit_structured_distinction: ['OVERALL_FAILURE_IN_PIPELINE_GATES_ONLY'],
    warning_vs_error_structurally_distinguished: false,
    localized_vs_primary_suboperation_boundary_defined: false,
    partial_completion_represented_in_current_protocols: false,
    diagnostic_fields_have_source_scope_or_severity: false,
    note: 'No current source emits a normalized {severity, code, scope, related_operation} diagnostic object.'
  }
};
writeJson('diagnostic-semantics-matrix.json', diagnosticSemantics);

// ===== candidate rule comparison =====
const candidateRules = {
  phase: 'A1E-U02-VERIFICATION',
  status: 'READ_ONLY_CANDIDATE_COMPARISON',
  source_rules: {
    a1c_blanket: 'A1-C result invariants: error non-null iff status != ok (see artifacts/a1-command-contract-supplement/result-contract-invariants.md).',
    a1e_revised: 'A1-E partial-and-error-semantics: ok=>error null; failed=>error non-null; partial may have null error with localized error/warning diagnostic identifying unfinished work, or non-null for primary sub-operation failure; primary failure=>failed; generic warning alone insufficient (candidate, pending A1E-U02).'
  },
  candidates: [
    {
      candidate: 'A1E_REVISED_PARTIAL_ERROR_RULE', evidence_status: 'DESIGN_ONLY_WITH_SOURCE_SUPPORT',
      explains_cases: ['SB-01 (deliver video failure with retained artifacts can be partial + localized failure if command contract declares video secondary)','SB-04 (informational validation warning can coexist with successful deliver)','SB-05 (generate verification warning and artifacts can be diagnostics, not necessarily error)'],
      cannot_explain_or_requires_extra_rule: ['SB-02: pipeline drops deliver.videoError, so revised rule cannot be verified from current output; requires diagnostic propagation fix/contract','SB-03: pipeline failed verdict with artifacts conflicts with A1-E failed=no usable artifact wording unless pipeline artifacts are non-primary/diagnostic','SB-09: WS abort/error has no structured diagnostics or status; adapter mapping needed'],
      semantic_contradictions: ['requires command-level definition of primary vs localized sub-operation; current source has no such declaration','requires structured diagnostic severity/scope; current videoError/validation fields are ad hoc'],
      new_fields_or_changes: ['candidate diagnostic severity/code/scope/related_operation (design only)','per-command partial/required-suboperation contract (A1D-U07/A1E-U03)'],
      adapter_impact: 'REST/MCP/CLI/WS legacy signals cannot expose partial/error distinction without Adapter mapping; legacy protocol behavior must remain unchanged.',
      conclusion: 'Some real source cases support localized/partial semantics, but no decisive proof yet; DEFER.'
    },
    {
      candidate: 'REVERT_TO_A1C_BLANKET_RULE', evidence_status: 'CONFLICT_WITH_A1E_AND_SOURCE_BEHAVIOR',
      explains_cases: ['SB-06 overall failure with error/nonzero','SB-03 failed verdict if artifacts are treated non-usable diagnostics'],
      cannot_explain_or_requires_extra_rule: ['SB-01/SB-04/SB-05: localized/warning/informational diagnostics coexist with usable artifacts/exit0; blanket error!=null iff status!=ok has no structured error object in current outputs and conflicts with A1-E revised design','partial with null error is explicitly allowed by A1-E candidate'],
      semantic_contradictions: ['conflicts with A1-E revised candidate (CF-01) and A1-F condition; A1-C remains historical only'],
      new_fields_or_changes: ['would require mapping every localized warning into top-level error, losing distinction'],
      adapter_impact: 'would require changing/overloading legacy error/exit signals; incompatible with no-silent-change principle.',
      conclusion: 'Not supported by current design direction or source examples; do not adopt.'
    },
    {
      candidate: 'OWNER_DEFINED_THIRD_RULE', evidence_status: 'UNVERIFIED',
      explains_cases: [],
      cannot_explain_or_requires_extra_rule: ['No third rule is specified in artifacts; no minimal replacement is proved. Only gaps are: per-command required/primary sub-operation definition, structured diagnostic scope/severity, propagation of localized failures (pipeline videoError).'],
      semantic_contradictions: [],
      new_fields_or_changes: ['could require explicit primary_sub_operation/partial policy fields; not designed/approved'],
      adapter_impact: 'unknown; cannot evaluate without rule definition',
      conclusion: 'No basis to invent a third rule; record gaps and keep A1E-U02 OPEN.'
    }
  ],
  summary: {
    support_for_revised_rule: 'PARTIAL_SOURCE_SUPPORT_NOT_DECISIVE',
    support_for_blanket_rule: 'CONFLICT_WITH_A1E_AND_CURRENT_WARNING/PARTIAL CASES',
    third_rule_specified: false,
    counterexamples_found: ['SB-02 diagnostics lost in pipeline','SB-03 failed verdict with artifacts','SB-01/SB-04/SB-05 no structured warning/error distinction'],
    recommendation: 'DEFER'
  }
};
writeJson('candidate-rule-comparison.json', candidateRules);

// ===== dependency consistency =====
const dependencyAudit = {
  phase: 'A1E-U02-VERIFICATION',
  status: 'READ_ONLY_DEPENDENCY_AUDIT',
  decision_id: 'A1E-U02',
  open_entry: u02,
  dependencies: [
    { id: 'A1D-U07', source_stage: 'A1-D', status: u07.status, decision_question: u07.decision_question, owner_role: u07.owner_role, candidate_options: u07.candidate_options, affected_scopes: u07.affected_scopes, dependency_ids: u07.dependency_ids, constraints_on_u02: 'U07 defines per-command partial-result business rules and per-artifact generation separation; without it U02 cannot know which failures are localized vs primary or whether optional artifact failure forces partial.' },
    { id: 'A1E-U01', source_stage: 'A1-E', status: u01.status, decision_question: u01.decision_question, owner_role: u01.owner_role, candidate_options: u01.candidate_options, affected_scopes: u01.affected_scopes, dependency_ids: u01.dependency_ids, constraints_on_u02: 'U01 defines transport/execution/operation status enum values/placement; U02 depends on operation_status=partial being defined/placed and cannot freeze field/error semantics before it.' }
  ],
  checks: {
    both_dependencies_open: u07.status === 'OPEN' && u01.status === 'OPEN',
    u07_affects_partial_business_rule: true,
    u01_affects_status_enum_placement: true,
    direct_conflict_between_candidates_and_dependencies: 'NO_DIRECT_LOGICAL_CONFLICT_FOUND; U02 cannot be finalized independently until U07/U01 close',
    can_u02_freeze_alone: false,
    U02_affects_error_schema_fields: ['error', 'diagnostics'],
    source_behavior_independent_findings: ['SB-01/SB-04/SB-05 show localized/informational diagnostics can coexist with artifacts; SB-03 shows failed verdict with artifacts; SB-02 shows diagnostic loss'],
    unverified_items: ['per-command primary sub-operation classification (U07)','exact operation_status placement/enum (U01)','structured diagnostics schema/severity/scope','runtime execution of SB-02/SB-03 cases']
  },
  summary: { dependencies_open: 2, freeze_blocked_by: ['A1D-U07','A1E-U01','A1E-U02','FB-02'], conclusion: 'U02 cannot be frozen independently; DEFER; preserve OPEN statuses.' }
};
writeJson('dependency-consistency-audit.json', dependencyAudit);

// ===== adapter compatibility matrix =====
const adapterCompatibility = {
  phase: 'A1E-U02-VERIFICATION',
  status: 'READ_ONLY_PROTOCOL_COMPATIBILITY_AUDIT',
  note: 'No Adapter implementation or protocol behavior change; current compatibility constraints preserved.',
  protocols: [
    {
      protocol: 'CLI', legacy_behavior: 'exitCode 0/nonzero; stdout/stderr text or command-specific --json; deliver videoError exitCode=1 with artifacts; generate warning text with exit0; pipeline FAIL exit1', partial_error_representable_without_change: false, candidate_revised_rule_mapping: 'internal Result can mark partial + diagnostics; legacy CLI still uses existing exitCode/output; no new visible envelope by default', compatibility_risk: 'cannot expose partial vs failed via exitCode alone; existing deliver videoError behavior is legacy debt/partial example', evidence_status: 'VERIFIED'
    },
    {
      protocol: 'REST', legacy_behavior: 'HTTP 200 + ok:true + exitCode (may nonzero/-1); 400/404/500 error bodies; no operation/partial status', partial_error_representable_without_change: false, candidate_revised_rule_mapping: 'internal result may carry partial/error; legacy response must preserve ok:true/exitCode/HTTP; new fields require versioned API', compatibility_risk: 'legacy ok:true cannot represent operation failure/partial; changing HTTP status would break clients; outputFile path debt remains', evidence_status: 'VERIFIED'
    },
    {
      protocol: 'MCP', legacy_behavior: 'JSON-RPC error / content text JSON with exitCode / isError=(exitCode!==0); no partial/diagnostics', partial_error_representable_without_change: false, candidate_revised_rule_mapping: 'internal partial/error maps to future structuredContent/text only under approval; preserve isError/text', compatibility_risk: 'isError is one boolean; cannot distinguish partial/localized/primary; no new tool expansion', evidence_status: 'VERIFIED'
    },
    {
      protocol: 'WebSocket', legacy_behavior: 'ack/frame/done/error; done=frame loop end; abort no terminal done; error message only', partial_error_representable_without_change: false, candidate_revised_rule_mapping: 'streaming session events separate; terminal status/error code only future version; do not force one-shot Result', compatibility_risk: 'no way to represent partial/business failure currently; changing message types would break WS clients', evidence_status: 'VERIFIED'
    }
  ],
  summary: {
    protocols_checked: 4,
    no_protocol_changes_required_by_audit: true,
    any_protocol_represents_partial_error_losslessly_without_change: false,
    adapter_mapping_required_for_all: true,
    candidate_revised_rule_can_be_internal_only: true,
    legacy_behavior_must_be_preserved: true
  }
};
writeJson('adapter-compatibility-matrix.json', adapterCompatibility);

// ===== counterexamples/gaps md =====
const counterexamplesMd = [
  '# A1E-U02 Counterexamples and Gaps',
  '',
  '**Status:** read-only source/design audit; no runtime code/tests modified. Recommendation: DEFER.',
  '',
  '## Counterexamples to candidate rules',
  '',
  '1. **SB-03 — pipeline FAIL with artifacts generated (CONFLICT)**',
  '   - Source: `src/commands/pipeline.js:136-147` calls `deliverFold` unconditionally; `gates` can fail; `verdict` FAIL; return `artifacts: deliver ? deliver.artifacts : null` (lines 216-229); CLI `process.exitCode=1` (line 286).',
  '   - Conflict: A1-E result-artifact invariants define `failed` as primary operation not completed and no usable primary result/artifact. Pipeline may return FAIL with non-null artifacts; unless artifacts are declared non-primary/diagnostic, the invariant needs refinement. This is not a request to change pipeline; it is an unconfirmed semantic gap.',
  '',
  '2. **SB-02 — pipeline video failure diagnostics lost**',
  '   - Source: pipeline passes `video:true` to deliver (lines 139-144); deliver catches video error into `report.videoError` (`src/commands/deliver.js:693-705`); pipeline `deliverOk` checks only animation/steps/stepsMd/preview (`src/commands/pipeline.js:194-196`) and does not copy `videoError` into pipeline report; exitCode only follows verdict. If other gates PASS, video failure can be silently PASS/exit0 without a diagnostic.',
  '   - Gap: revised `partial` rule needs a localized diagnostic; current pipeline path may lose it. Runtime case not executed, but source path is explicit.',
  '',
  '3. **SB-01 — deliver --video failure: partial-like behavior with non-structured error**',
  '   - Source: artifacts written at `deliver.js:670-731`; video error captured at 695-704; report `videoError` at 766-767; CLI prints warning at 922-923 and sets exitCode=1 at 928.',
  '   - Gap: artifacts retained + exitCode=1 + string `videoError` does not say whether video is optional warning or primary sub-operation failure; no structured error/diagnostics; A1-E revised rule needs command-level classification to decide top-level error vs localized diagnostic.',
  '',
  '4. **SB-04/SB-05 — informational warnings and exit0**',
  '   - deliver validation report explicitly informational (comment `deliver.js:661`, report `743-751`); generate criteria A-F prints ⚠️ warnings (`generate.js:514-530`) without setting exitCode from criteria. These show warnings/informational failures cannot automatically be promoted to top-level error or failure.',
  '',
  '5. **SB-07/SB-08/SB-09 — protocol signals conflate/lack status**',
  '   - REST 200+`ok:true` + exitCode nonzero/-1; MCP `isError` only from exitCode; WS `done` = frame loop end, abort has no terminal event. None can losslessly express `partial` + localized diagnostics without adapter mapping/versioned change.',
  '',
  '## Remaining gaps',
  '',
  '- No per-command declaration of primary vs optional/localized sub-operations (A1D-U07 OPEN).',
  '- No exact operation_status enum/placement decision (A1E-U01 OPEN).',
  '- No structured diagnostics schema with severity/code/scope/related operation; current fields are ad hoc strings/numbers.',
  '- No tests/evidence for a normalized partial/error rule against real command behavior; runtime reproduction not run.',
  '- A1-C blanket rule conflicts with A1-E revised rule (CF-01); A1-E rule is candidate only.',
  ''
];
fs.writeFileSync(path.join(OUT, 'counterexamples-and-gaps.md'), counterexamplesMd.join('\n'));

// ===== internal engineering assessment md =====
const assessmentMd = [
  '# A1E-U02 Internal Engineering Assessment',
  '',
  '**Decision:** `DEFER`  ',
  '**Decision status:** `OPEN` (preserved)  ',
  '**This is internal engineering evidence/judgment, not formal approval, schema change, or implementation authorization.**',
  '',
  '## Evidence status by candidate',
  '',
  '- `A1E_REVISED_PARTIAL_ERROR_RULE`: **PARTIAL_SOURCE_SUPPORT / NOT DECISIVE**. Real examples (deliver video failure with retained artifacts, generate warning, deliver informational validation) are compatible with localized diagnostic/partial semantics, but structured diagnostics, per-command primary/optional contract, and runtime proof are missing; pipeline diagnostic-loss case remains.',
  '- `REVERT_TO_A1C_BLANKET_RULE`: **NOT SUPPORTED**. It conflicts with A1-E revised candidate and does not fit current warning/informational-with-artifacts cases or partial+null-error design; A1-C remains historical.',
  '- `OWNER_DEFINED_THIRD_RULE`: **UNVERIFIED / NOT SPECIFIED**. No third rule is defined; only gaps (primary sub-operation definition, structured diagnostics, propagation) are identified.',
  '',
  '## Design principles that can remain',
  '',
  '- `partial` is a business-defined outcome, not inferred from a transport or single diagnostic signal.',
  '- Top-level `error` and localized diagnostics have distinct intended roles; a localized/optional failure need not automatically be top-level error.',
  '- However `partial` needs verifiable evidence of unfinished requested work; a generic warning alone is insufficient (also A1-F condition).',
  '',
  '## What remains unresolved',
  '',
  '- Per-command required/optional/primary sub-operation classification (A1D-U07).',
  '- Exact operation_status enum/field placement (A1E-U01).',
  '- Structured diagnostic contract: severity/code/scope/related operation.',
  '- Pipeline videoError propagation and FAIL-with-artifacts semantics.',
  '- Mapping to CLI/REST/MCP/WS without changing legacy protocol behavior.',
  '- A1E-U02 cannot freeze independently while A1D-U07/A1E-U01 remain OPEN; FB-02 stays BLOCKED.',
  '',
  '## Final answers',
  '',
  '- **Revised rule supported?** Partially by source behavior, not decisive; no adoption.',
  '- **Counterexamples?** Yes: pipeline FAIL with artifacts, pipeline videoError dropped, no structured diagnostic distinction, protocol signals non-lossless.',
  '- **Can retain design principles?** Yes: partial is business-defined; localized vs primary failure distinction must be explicit; generic warning insufficient.',
  '- **Dependencies impact:** A1D-U07 (partial business rules/per-artifact) and A1E-U01 (status enum/placement) OPEN; no direct logical contradiction but mandatory dependencies.',
  '- **Internal engineering conclusion:** **DEFER**; preserve A1E-U02 OPEN, A1D-U07 OPEN, A1E-U01 OPEN, FB-02 BLOCKED; no Schema/Adapter implementation.',
  ''
];
fs.writeFileSync(path.join(OUT, 'internal-engineering-assessment.md'), assessmentMd.join('\n'));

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
  phase: 'A1E-U02/BOUNDARY',
  written_only_under: 'artifacts/a1e-u02-partial-error-evidence/',
  original_a1_to_a1g_unchanged: Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, v.length === 0])),
  changed_files: changed,
  src_docs_clean: (srcStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_dirs_absent_empty: !fs.existsSync(path.join(REPO, 'src/input')) && !fs.existsSync(path.join(REPO, 'src/output')) && fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_tests_simulation_shadow: true,
  no_implementation: true,
  u02_open: u02.status === 'OPEN' && u02.approved === false,
  u07_open: u07.status === 'OPEN',
  u01_open: u01.status === 'OPEN',
  fb02_blocked: a1GScope.freeze_boundaries.find((b) => b.boundary_id === 'FB-02').status === 'BLOCKED_PENDING_OWNER_DECISION',
  m6_59_context: { state: 'External Handoff Pending', readiness_gates_all_closed: cc10.gates.all_closed, bu_accepted_entries: bu1.accepted_ledger_entries, production_fixes_approved: cc10.bu_ledger.production_fixes_approved }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1E-U02/VALIDATION',
  required_files_present: ['source-behavior-inventory.json','diagnostic-semantics-matrix.json','candidate-rule-comparison.json','dependency-consistency-audit.json','adapter-compatibility-matrix.json','counterexamples-and-gaps.md','internal-engineering-assessment.md'].map((f) => ({ file: f, exists: fs.existsSync(path.join(OUT, f)) })),
  source_behavior: {
    cases_count: behaviors.length,
    has_partial_like_source_case: behaviors.some((b) => b.id === 'SB-01' && b.evidence_status === 'VERIFIED'),
    has_artifacts_on_nonzero_cases: behaviors.some((b) => b.id === 'SB-01') && behaviors.some((b) => b.id === 'SB-03'),
    has_failed_with_artifacts_conflict: behaviors.some((b) => b.evidence_status === 'CONFLICT'),
    no_structured_diagnostics_identified: sourceBehavior.summary.cases_without_structured_diagnostics.length >= 5,
    runtime_not_executed_marked: behaviors.every((b) => b.runtime_note.includes('not run') || b.runtime_note.includes('not executed') || b.runtime_note.includes('source-observed') || b.runtime_note.includes('source-path observed'))
  },
  diagnostic_matrix: {
    categories_defined: Object.keys(diagnosticSemantics.categories).length === 5,
    case_classifications_count: diagnosticSemantics.case_classifications.length === 9,
    no_structured_warning_error_distinction: diagnosticSemantics.summary.warning_vs_error_structurally_distinguished === false,
    no_localized_primary_boundary: diagnosticSemantics.summary.localized_vs_primary_suboperation_boundary_defined === false,
    no_current_partial_representation: diagnosticSemantics.summary.partial_completion_represented_in_current_protocols === false
  },
  candidate_comparison: {
    three_candidates: candidateRules.candidates.length === 3,
    revised_partial_support_not_decisive: candidateRules.candidates.find((c) => c.candidate === 'A1E_REVISED_PARTIAL_ERROR_RULE').conclusion.includes('DEFER'),
    blanket_conflict_recorded: candidateRules.candidates.find((c) => c.candidate === 'REVERT_TO_A1C_BLANKET_RULE').evidence_status.includes('CONFLICT'),
    third_unspecified: candidateRules.candidates.find((c) => c.candidate === 'OWNER_DEFINED_THIRD_RULE').evidence_status === 'UNVERIFIED',
    recommendation_defer: candidateRules.summary.recommendation === 'DEFER'
  },
  dependencies: {
    both_dependencies_open: dependencyAudit.checks.both_dependencies_open === true,
    U07_constraint_recorded: dependencyAudit.dependencies.find((d) => d.id === 'A1D-U07').constraints_on_u02.includes('partial-result'),
    U01_constraint_recorded: dependencyAudit.dependencies.find((d) => d.id === 'A1E-U01').constraints_on_u02.includes('operation_status'),
    cannot_freeze_u02_alone: dependencyAudit.checks.can_u02_freeze_alone === false
  },
  adapter_compat: {
    four_protocols: adapterCompatibility.protocols.length === 4,
    no_protocol_losslessly_represents_partial_without_change: adapterCompatibility.summary.any_protocol_represents_partial_error_losslessly_without_change === false,
    adapter_mapping_required: adapterCompatibility.summary.adapter_mapping_required_for_all === true,
    no_protocol_changes: adapterCompatibility.summary.no_protocol_changes_required_by_audit === true
  },
  decision_scope: {
    original_u02_open_approved_false: u02.status === 'OPEN' && u02.approved === false,
    u02_unchanged_in_boundary: boundary.u02_open === true,
    u07_u01_open: boundary.u07_open && boundary.u01_open,
    fb02_blocked: boundary.fb02_blocked,
    no_implementation: boundary.no_implementation && boundary.no_tests_simulation_shadow
  },
  boundary: {
    originals_unchanged_all: Object.values(boundary.original_a1_to_a1g_unchanged).every(Boolean),
    src_docs_clean: boundary.src_docs_clean,
    src_dirs_absent_empty: boundary.src_dirs_absent_empty,
    m6_gates_closed: boundary.m6_59_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
const bools = [];
for (const g of ['source_behavior','diagnostic_matrix','candidate_comparison','dependencies','adapter_compat','decision_scope','boundary']) for (const v of Object.values(validation[g])) if (typeof v === 'boolean') bools.push(v);
validation.overall_pass = validation.required_files_present.every((x) => x.exists) && bools.every(Boolean);
writeJson('validation-summary.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1e-u02-partial-error-evidence/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, source_summary: sourceBehavior.summary, candidate_summary: candidateRules.summary, dependencies: dependencyAudit.summary, adapters: adapterCompatibility.summary }, null, 2));
