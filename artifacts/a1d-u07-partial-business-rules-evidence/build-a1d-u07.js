'use strict';
/**
 * A1D-U07 Per-Command Partial Business Rules Empirical Audit (read-only).
 * Writes only artifacts/a1d-u07-partial-business-rules-evidence/.
 * Does not modify A1..A1G, src, tests, docs, M6-59 frozen artifacts, or BU ledger.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1d-u07-partial-business-rules-evidence');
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
const u07 = a1G.decisions.find((d) => d.decision_id === 'A1D-U07');
const u05 = a1G.decisions.find((d) => d.decision_id === 'A1D-U05');
const u06 = a1G.decisions.find((d) => d.decision_id === 'A1D-U06');
const a1GScope = readJson(path.join(D.A1G, 'freeze-scope-matrix.json'));
const cmdInv = readJson(path.join(D.A1, 'a1-command-inventory.json'));
const a1FReview = readText(path.join(D.A1F, 'review-decision.md'));
const a1EFinal = readText(path.join(D.A1E, 'command-contract-final-adr-candidate.md'));
const a1EMatrix = readJson(path.join(D.A1E, 'state-combination-matrix.json'));

// key source files hashed for traceability
const sourceFiles = ['src/commands/deliver.js','src/commands/pipeline.js','src/commands/generate.js','src/commands/remote-verify.js','src/commands/fold-import.js','src/commands/cp-edit.js','src/commands/layer-order.js','src/commands/fold-batch.js'];
const sourceHashes = sourceFiles.map((f) => ({ file: f, sha256: sha256File(path.join(REPO, f)) }));

// ===== 49 command business inventory =====
const audited = {
  deliver: {
    source: 'src/commands/deliver.js', source_lines: ['661-668','670-705','733-770','895-928'],
    business_goal: 'Turn a .fold/pattern into animation SVG, steps SVG, steps.md, preview HTML, optional mp4.',
    required_suboperations: 'Source writes animation.svg, steps.svg, steps.md, preview.html before optional video; whether all four are business-required is not explicitly declared as per-command policy.',
    optional_suboperations: ['--video (optional mp4; failure captured as videoError and CLI sets exitCode=1)','--json/--quiet output modes; validation report is informational non-gate'],
    artifacts_hint: ['animation.svg','steps.svg','steps.md','preview.html','optional video mp4'],
    existing_success_failure: 'No explicit normalized success check on four non-video artifacts; CLI exitCode=1 iff report.videoError; source throws/exits1 on input/solver failure.',
    partial_path: 'SOURCE_VISIBLE_PARTIAL_CANDIDATE: non-video artifacts retained while requested video fails; business classification optional vs primary UNVERIFIED; no structured status/diagnostics.',
    evidence_status: 'VERIFIED', partial_path_verified: false
  },
  pipeline: {
    source: 'src/commands/pipeline.js', source_lines: ['136-147','149-163','194-229','271-286'],
    business_goal: 'Run input → analysis/kawasaki/maekawa/faces/overlap/faceOrders → deliver gates and return PASS/FAIL.',
    required_suboperations: 'G1..G6 gates; deliverOk checks non-empty animation/steps/stepsMd/preview; all gates must be ok for verdict PASS.',
    optional_suboperations: '--three writes optional 3D HTML (threeError not included in gates/verdict); --video passed to deliver but video output not checked by deliverOk; --auto-solve/--search optional preprocessing.',
    artifacts_hint: ['deliver artifacts (animation/steps/stepsMd/preview, optional video)','optional 3D HTML','gates/verdict report'],
    existing_success_failure: 'verdict PASS iff every gate ok; exitCode=1 iff verdict != PASS; deliver called unconditionally before gate aggregation; artifacts returned when deliver returned report even if verdict FAIL.',
    partial_path: 'UNRESOLVED_SEMANTIC_CONFLICT: FAIL with non-null artifacts; videoError not propagated to pipeline report; runtime outcome depends on gates.',
    evidence_status: 'VERIFIED', partial_path_verified: false
  },
  generate: {
    source: 'src/commands/generate.js', source_lines: ['274-283','431-530','573-603'],
    business_goal: 'Generate a crease pattern .fold + .svg pair and print A–F verification criteria.',
    required_suboperations: 'Write artifacts pair; compute verification A–F criteria.',
    optional_suboperations: '--json/--quiet output; criteria A–F warnings print ⚠️ but no process.exitCode from criteria is set.',
    artifacts_hint: ['fold','svg','in-memory/printed verification criteria'],
    existing_success_failure: 'Artifacts are written; criteria failures are warning display; no criteria-based exit code observed.',
    partial_path: 'NO_VERIFIED_PARTIAL_PATH: warning/criteria failure with artifacts and exit0; warning is not structured error/partial.',
    evidence_status: 'VERIFIED', partial_path_verified: false
  },
  'remote-verify': {
    source: 'src/commands/remote-verify.js', source_lines: ['43-103','105-144'],
    business_goal: 'Load a .fold/.svg into origamisimulator.org and report accept/reject.',
    required_suboperations: 'Browser load/import; detect visible error/dialog stuck; result ok=!error.',
    optional_suboperations: '--screenshot (CDP screenshot; non-fatal, may be saved even when result.ok=false)',
    artifacts_hint: ['result JSON report','optional screenshot'],
    existing_success_failure: 'result.ok boolean; CLI exitCode=1 iff !ok.',
    partial_path: 'FAILED_WITH_DIAGNOSTIC_ARTIFACT_CANDIDATE: screenshot may exist while ok=false; no partial business state.',
    evidence_status: 'VERIFIED', partial_path_verified: false
  },
  import: {
    source: 'src/commands/fold-import.js', source_lines: ['16-48'],
    business_goal: 'Import SVG/.cp crease pattern into FOLD.',
    required_suboperations: 'Read input, importCreaseFile must return ok; optional output write.',
    optional_suboperations: '-o output FOLD; --json output',
    artifacts_hint: ['optional .fold output'],
    existing_success_failure: 'if !r.ok throws; catch prints error and process.exit(1); output written only after ok.',
    partial_path: 'NO_VERIFIED_PARTIAL_PATH: failure throws/exit1; no partial artifact written.',
    evidence_status: 'VERIFIED', partial_path_verified: false
  },
  cp: {
    source: 'src/commands/cp-edit.js', source_lines: ['38-108'],
    business_goal: 'CP editor subcommands new/line/bisector/finalize to export .fold.',
    required_suboperations: 'new/finalize or addLine/angleBisector result must be ok; finalize CP; optional output write.',
    optional_suboperations: '-o output; --json',
    artifacts_hint: ['optional .fold output'],
    existing_success_failure: 'if addLine/bisector !r.ok throw; catch prints error and process.exit(1); output written after successful finalize.',
    partial_path: 'NO_VERIFIED_PARTIAL_PATH',
    evidence_status: 'VERIFIED', partial_path_verified: false
  },
  'layer-order': {
    source: 'src/commands/layer-order.js', source_lines: ['70-158'],
    business_goal: 'Solve faceOrders via DEFOX; optional rebuildFaces/dropF/search fallback.',
    required_suboperations: 'computeFaceOrders/inferFaceOrders must return r.ok; write output only if r.ok.',
    optional_suboperations: '--rebuild-faces, automatic vf-undefined rebuild/dropF, --search; --json',
    artifacts_hint: ['optional .fold output containing faceOrders','r JSON/report diagnostics'],
    existing_success_failure: 'if !r.ok process.exit(1); output written only when r.ok; fallback attempts recorded in r fields.',
    partial_path: 'NO_VERIFIED_PARTIAL_PATH: fail exit1 and no output file written; search/fallback diagnostics are report data.',
    evidence_status: 'VERIFIED', partial_path_verified: false
  },
  'batch-analyze': {
    source: 'src/commands/fold-batch.js', source_lines: ['250-327'],
    business_goal: 'Run fold-analyzer checks over multiple .fold inputs; optional JUnit XML.',
    required_suboperations: 'Per-file checks; all files/checks pass for exit0.',
    optional_suboperations: '--junit writes XML report; --continue controls early break on failure.',
    artifacts_hint: ['JUnit XML report (if requested)','stdout summary'],
    existing_success_failure: 'exitCode=1 if totalFailures>0 else 0; JUnit XML written before exit when requested (even with failures).',
    partial_path: 'FAILED_WITH_DIAGNOSTIC_REPORT_CANDIDATE: failed batch retains JUnit report; not partial business success.',
    evidence_status: 'VERIFIED', partial_path_verified: false
  }
};
const commands = cmdInv.commands.map((c) => {
  const a = audited[c.command];
  if (a) return { command: c.command, source_hint: c.source_hint, cli_description: c.description, audited: true, ...a };
  return {
    command: c.command, source_hint: c.source_hint, cli_description: c.description, audited: false,
    business_goal: 'CLI description only; full source business audit not performed in U07',
    required_suboperations: 'UNVERIFIED',
    optional_suboperations: 'UNVERIFIED',
    artifacts_hint: [],
    existing_success_failure: 'UNVERIFIED',
    partial_path: 'UNVERIFIED',
    evidence_status: 'UNVERIFIED',
    partial_path_verified: false,
    unverified_reason: 'No full source/test audit in this pass; not inferred from command name or comments.'
  };
});
const commandInventory = {
  phase: 'A1D-U07-VERIFICATION',
  status: 'READ_ONLY_COMMAND_BUSINESS_AUDIT',
  total_commands: commands.length,
  audited_commands: Object.keys(audited),
  unaudited_commands: commands.filter((c) => !c.audited).map((c) => c.command),
  commands,
  summary: {
    total: commands.length,
    audited: Object.keys(audited).length,
    unaudited: commands.length - Object.keys(audited).length,
    verified_partial_business_path_commands: commands.filter((c) => c.partial_path_verified === true).map((c) => c.command),
    candidate_partial_source_path_commands: ['deliver','pipeline','remote-verify','batch-analyze'],
    commands_with_no_verified_partial_path: commands.filter((c) => c.partial_path_verified !== true).length,
    note: 'No command has a business-contract-verified partial path in U07. Source-level artifact-retention cases are candidates requiring per-command business rules.'
  }
};
writeJson('command-business-inventory.json', commandInventory);

// ===== artifact role inventory =====
const artifactRoles = [
  { artifact_id: 'ART-01', command: 'deliver', path_hint: 'animation.svg', source: 'src/commands/deliver.js:670-678', generated_when: 'after input/frames built, unconditionally before optional video', retained_on_failure: 'video failure: retained; input/solver failure: not reached', downstream: 'preview.html links it; pipeline deliverOk checks non-empty', final_delivery_candidate: true, role_hypothesis: 'PRIMARY', test_evidence: 'not specifically verified in U07', role_class: 'UNVERIFIED', role_confidence: 'MEDIUM', note: 'business-required status not declared by per-command contract' },
  { artifact_id: 'ART-02', command: 'deliver', path_hint: 'steps.svg', source: 'src/commands/deliver.js:680-686', generated_when: 'unconditionally before optional video', retained_on_failure: 'video failure retained', downstream: 'preview links; pipeline checks non-empty', final_delivery_candidate: true, role_hypothesis: 'PRIMARY', test_evidence: 'not specifically verified in U07', role_class: 'UNVERIFIED', role_confidence: 'MEDIUM', note: 'per-command required status undeclared' },
  { artifact_id: 'ART-03', command: 'deliver', path_hint: 'steps.md', source: 'src/commands/deliver.js:688-691', generated_when: 'unconditionally before optional video', retained_on_failure: 'video failure retained', downstream: 'preview/manual teaching', final_delivery_candidate: true, role_hypothesis: 'PRIMARY_OR_SUPPORTING', test_evidence: 'not specifically verified in U07', role_class: 'UNVERIFIED', role_confidence: 'MEDIUM', note: 'shared with steps.svg; business role undeclared' },
  { artifact_id: 'ART-04', command: 'deliver', path_hint: 'preview.html', source: 'src/commands/deliver.js:707-731', generated_when: 'after optional video attempt, unconditionally', retained_on_failure: 'video failure retained; written even when video missing', downstream: 'local preview/delivery', final_delivery_candidate: true, role_hypothesis: 'SUPPORTING', test_evidence: 'not specifically verified in U07', role_class: 'UNVERIFIED', role_confidence: 'MEDIUM', note: 'pipeline deliverOk treats it required non-empty' },
  { artifact_id: 'ART-05', command: 'deliver', path_hint: 'video mp4', source: 'src/commands/deliver.js:693-705,766-767,918-928', generated_when: 'only if --video; failure sets videoError and CLI exitCode=1', retained_on_failure: 'failed video not retained; other artifacts retained', downstream: 'preview optionally links; no pipeline video gate', final_delivery_candidate: 'OPTIONAL_REQUESTED', role_hypothesis: 'OPTIONAL_SUPPORTING', test_evidence: 'no failure test observed in U07', role_class: 'UNVERIFIED', role_confidence: 'MEDIUM', note: 'optional flag vs requested failure exit1 makes primary/optional ambiguous' },
  { artifact_id: 'ART-06', command: 'deliver', path_hint: 'validation report (in-memory)', source: 'src/commands/deliver.js:661-668,743-751', generated_when: 'analysis validation attempted; error caught', retained_on_failure: 'report.validation may contain failCount/error; deliver continues', downstream: 'printed/report JSON only; not pipeline gate', final_delivery_candidate: false, role_hypothesis: 'DIAGNOSTIC', test_evidence: 'source comment says informational—not a gate', role_class: 'DIAGNOSTIC', role_confidence: 'HIGH', note: 'warning/informational error does not change operation status' },
  { artifact_id: 'ART-07', command: 'pipeline', path_hint: 'gates/verdict report', source: 'src/commands/pipeline.js:198-229', generated_when: 'always after gate aggregation (unless earlier fatal error)', retained_on_failure: 'returned with verdict FAIL and failed gates', downstream: 'CLI --json/human output', final_delivery_candidate: false, role_hypothesis: 'REPORT/DIAGNOSTIC', test_evidence: 'pipeline.test.js checks verdict FAIL', role_class: 'DIAGNOSTIC', role_confidence: 'HIGH', note: 'contains gate details; not normalized error/diagnostics' },
  { artifact_id: 'ART-08', command: 'pipeline', path_hint: 'deliver artifacts (returned as pipeline.artifacts)', source: 'src/commands/pipeline.js:136-147,216-229', generated_when: 'deliverFold called unconditionally before gates; artifacts returned even if verdict FAIL', retained_on_failure: 'non-null if deliver returned; videoError not propagated', downstream: 'caller/inspection; G6 checks 4 non-video artifacts', final_delivery_candidate: 'depends on gates/contract', role_hypothesis: 'DELIVERABLE_OR_INTERMEDIATE', test_evidence: 'no direct test of FAIL-with-artifacts in U07', role_class: 'UNVERIFIED', role_confidence: 'LOW', note: 'cannot assume primary or non-primary' },
  { artifact_id: 'ART-09', command: 'generate', path_hint: 'fold + svg pair', source: 'src/commands/generate.js:274-283,495-530', generated_when: 'generatePattern writes pair before verification report', retained_on_failure: 'criteria failures do not prevent artifacts; write/input errors may throw', downstream: 'artifact pair consumers/visualization', final_delivery_candidate: true, role_hypothesis: 'PRIMARY_ARTIFACT_PAIR', test_evidence: 'generate CLI/docs describe mandatory pair; no per-command contract approval', role_class: 'UNVERIFIED', role_confidence: 'MEDIUM', note: 'artifact role inferred from generation docs/tests? approvals absent' },
  { artifact_id: 'ART-10', command: 'generate', path_hint: 'verification criteria A-F', source: 'src/commands/generate.js:431-530', generated_when: 'after artifacts written, every generatePattern', retained_on_failure: 'criteria warnings printed; no exit code from criteria observed', downstream: 'stdout/--json report', final_delivery_candidate: false, role_hypothesis: 'DIAGNOSTIC', test_evidence: 'source print warning path', role_class: 'DIAGNOSTIC', role_confidence: 'HIGH', note: 'warning display only; not structured diagnostics' },
  { artifact_id: 'ART-11', command: 'remote-verify', path_hint: 'screenshot', source: 'src/commands/remote-verify.js:81-99', generated_when: 'if --screenshot, CDP capture; failure non-fatal', retained_on_failure: 'screenshot may be saved even result.ok=false', downstream: 'CLI output/report path', final_delivery_candidate: false, role_hypothesis: 'DIAGNOSTIC', test_evidence: 'source-observed non-fatal catch', role_class: 'DIAGNOSTIC', role_confidence: 'HIGH', note: 'diagnostic artifact retained on failure' },
  { artifact_id: 'ART-12', command: 'batch-analyze', path_hint: 'JUnit XML report', source: 'src/commands/fold-batch.js:319-326', generated_when: 'if --junit; written after checks before process.exit', retained_on_failure: 'written even if failures; exit1 after write', downstream: 'CI systems', final_delivery_candidate: 'CI_REPORT', role_hypothesis: 'DIAGNOSTIC/CI_REPORT', test_evidence: 'source-observed', role_class: 'DIAGNOSTIC', role_confidence: 'HIGH', note: 'report includes failures; not primary business artifact' },
  { artifact_id: 'ART-13', command: 'import/cp/layer-order', path_hint: 'optional .fold output', source: 'src/commands/fold-import.js:31-33; src/commands/cp-edit.js:51,71,90,103; src/commands/layer-order.js:128-132', generated_when: 'only after successful result r.ok/finalize', retained_on_failure: 'not written on thrown/failed result', downstream: 'pipeline/analysis consumers', final_delivery_candidate: true, role_hypothesis: 'PRIMARY', test_evidence: 'not fully verified all tests in U07', role_class: 'UNVERIFIED', role_confidence: 'MEDIUM', note: 'per-command contract not approved' }
];
const artifactRoleInventory = {
  phase: 'A1D-U07-VERIFICATION',
  status: 'READ_ONLY_ARTIFACT_ROLE_AUDIT',
  note: 'role_class UNVERIFIED means no per-command contract establishes business-required primary status; role_hypothesis is not an approval. DIAGNOSTIC roles are source-explicit only.',
  artifacts: artifactRoles,
  summary: {
    total: artifactRoles.length,
    diagnostic_count: artifactRoles.filter((a) => a.role_class === 'DIAGNOSTIC').length,
    unverified_primary_candidate_count: artifactRoles.filter((a) => a.role_class === 'UNVERIFIED').length,
    formally_approved_primary_artifact_count: 0,
    intermediate_confirmed_count: 0,
    note: 'No artifact has been formally labeled primary by an approved per-command artifact contract; diagnostic artifacts are source-explicit.'
  }
};
writeJson('artifact-role-inventory.json', artifactRoleInventory);

// ===== partial completion matrix =====
const cases = [
  { id: 'PC-01', command: 'deliver', scenario: 'deliver --video: non-video artifacts generated; video fails; exitCode=1; report.videoError string', business_result_candidate: 'PARTIAL_CANDIDATE_UNVERIFIED_OPTIONAL_VS_PRIMARY', artifacts_observed: 'animation/steps/stepsMd/preview exist; video absent', exit_or_signal: 'CLI exitCode=1; REST would wrap 200 ok:true+exit1; MCP isError true', partial_path_verified: false, reason: 'No per-command declaration whether video is optional or required primary; no structured error/diagnostics; source shows artifacts retained.', evidence_status: 'VERIFIED' },
  { id: 'PC-02', command: 'pipeline', scenario: 'pipeline --video: deliver internal videoError may be lost; deliverOk ignores video; possible verdict PASS/exit0 while video absent', business_result_candidate: 'SUBCOMMAND_FAILURE_LOST_UNVERIFIED', artifacts_observed: 'non-video artifacts exist; video absent', exit_or_signal: 'exitCode 0 if all gates PASS (else 1)', partial_path_verified: false, reason: 'Source path does not propagate deliver.videoError into pipeline report; business impact depends on per-command contract.', evidence_status: 'VERIFIED' },
  { id: 'PC-03', command: 'pipeline', scenario: 'validation gate FAIL while deliver artifacts are generated/returned', business_result_candidate: 'OVERALL_FAILURE_WITH_ARTIFACTS_UNRESOLVED', artifacts_observed: 'artifacts non-null from deliver', exit_or_signal: 'verdict FAIL, exitCode=1', partial_path_verified: false, reason: 'Artifacts may be primary or intermediate/diagnostic; A1-E failed/no-usable-artifact wording vs source-visible artifacts is UNRESOLVED, not automatically a contradiction.', evidence_status: 'UNRESOLVED_SEMANTIC_CONFLICT' },
  { id: 'PC-04', command: 'deliver', scenario: 'validation report informational failCount/error; non-video deliverables written; exit usually 0', business_result_candidate: 'COMPLETE_WITH_INFORMATIONAL_DIAGNOSTIC', artifacts_observed: 'primary candidate artifacts present', exit_or_signal: 'exitCode 0 unless videoError', partial_path_verified: false, reason: 'Validation is explicitly informational—not a gate; warning is not error/failure.', evidence_status: 'VERIFIED' },
  { id: 'PC-05', command: 'generate', scenario: 'verification criteria A-F fail/warn; .fold/.svg written; no criteria-based exitCode', business_result_candidate: 'COMPLETE_WITH_WARNING_DIAGNOSTIC', artifacts_observed: 'fold/svg written', exit_or_signal: 'exitCode 0 (no criteria exit observed)', partial_path_verified: false, reason: 'Warnings are display-only; no structured warning/error status.', evidence_status: 'VERIFIED' },
  { id: 'PC-06', command: 'remote-verify', scenario: 'verification ok=false but screenshot captured', business_result_candidate: 'FAILED_WITH_DIAGNOSTIC_ARTIFACT', artifacts_observed: 'screenshot optional diagnostic exists', exit_or_signal: 'result.ok=false, exitCode=1', partial_path_verified: false, reason: 'Diagnostic artifact is not business partial completion.', evidence_status: 'VERIFIED' },
  { id: 'PC-07', command: 'batch-analyze', scenario: 'some files/checks fail; JUnit XML written before exit1', business_result_candidate: 'FAILED_WITH_DIAGNOSTIC_REPORT', artifacts_observed: 'JUnit report includes failures', exit_or_signal: 'exitCode 1 if totalFailures>0', partial_path_verified: false, reason: 'Diagnostic/CI report retained on failed batch; not partial business success.', evidence_status: 'VERIFIED' },
  { id: 'PC-08', command: 'import', scenario: 'importCreaseFile fails/input missing', business_result_candidate: 'FAILED_NO_PRIMARY_ARTIFACT', artifacts_observed: 'none written before ok', exit_or_signal: 'throw/process.exit(1)', partial_path_verified: false, reason: 'Output written only after success; failure path exits.', evidence_status: 'VERIFIED' },
  { id: 'PC-09', command: 'cp', scenario: 'edit/finalize failure', business_result_candidate: 'FAILED_NO_PRIMARY_ARTIFACT', artifacts_observed: 'none written before successful finalize', exit_or_signal: 'throw/process.exit(1)', partial_path_verified: false, reason: 'Subcommand failure throws; no partial output path observed.', evidence_status: 'VERIFIED' },
  { id: 'PC-10', command: 'layer-order', scenario: 'DEFOX solve fails after fallback/search attempts', business_result_candidate: 'FAILED_NO_OUTPUT_ARTIFACT', artifacts_observed: 'output only written if r.ok; fallback diagnostics in JSON report only', exit_or_signal: 'exitCode=1', partial_path_verified: false, reason: 'No partial file output; fallback attempts are report fields.', evidence_status: 'VERIFIED' }
];
const partialMatrix = {
  phase: 'A1D-U07-VERIFICATION',
  status: 'READ_ONLY_PARTIAL_COMPLETION_AUDIT',
  definitions: {
    complete: 'All business-required steps/artifacts satisfy the command contract.',
    partial_candidate: 'Business result exists but at least one requested/required sub-operation incomplete; requires per-command primary/optional rule to confirm.',
    failed: 'Primary operation not complete; may still retain diagnostic/intermediate artifacts.',
    unverified: 'No per-command business contract or runtime proof.'
  },
  cases,
  summary: {
    total_cases: cases.length,
    verified_partial_business_path_commands: [],
    candidate_partial_source_path_commands: ['deliver','pipeline'],
    verified_partial_business_path_count: 0,
    verified_failed_with_artifacts_cases: ['PC-03','PC-06','PC-07'],
    unresolved_semantic_conflict_cases: ['PC-03'],
    note: 'Source shows artifact-retention/nonzero cases but no command has a verified partial business contract; artifact role ambiguity and diagnostics propagation must be resolved.'
  }
};
writeJson('partial-completion-matrix.json', partialMatrix);

// ===== composite propagation audit =====
const propagationAudit = {
  phase: 'A1D-U07-VERIFICATION',
  status: 'READ_ONLY_COMPOSITE_PROPAGATION_AUDIT',
  note: 'Pipeline is the only audited composite command; source-observed, no runtime reproduction.',
  pipeline: {
    calls_deliver: { source: 'src/commands/pipeline.js:136-147', behavior: 'deliverFold called unconditionally with video option if requested; deliverError caught', conditional: false },
    gates_and_verdict: { source: 'src/commands/pipeline.js:194-229,286', behavior: 'deliverOk checks non-empty animation/steps/stepsMd/preview; verdict PASS iff all gates ok; exit1 iff verdict != PASS' },
    propagation_findings: [
      { id: 'PROP-01', finding: 'deliver videoError is included in deliver report but pipeline does not copy it into returned pipeline report or gate detail; deliverOk ignores video artifact.', source: 'pipeline.js:136-147,194-196,216-229 vs deliver.js:693-705,766-767', evidence_status: 'VERIFIED', impact: 'requested video sub-operation failure can be lost/silent if other gates pass; not a verified runtime result in U07' },
      { id: 'PROP-02', finding: 'pipeline calls deliver unconditionally before gates; returns artifacts even if verdict FAIL.', source: 'pipeline.js:136-147,216-229', evidence_status: 'VERIFIED', impact: 'FAIL may carry artifacts; whether primary/auxiliary/diagnostic unknown; unresolved semantic conflict' },
      { id: 'PROP-03', finding: '--three optional 3D error is returned as threeError in report but not included in gates/verdict; human output prints only gates/verdict.', source: 'pipeline.js:149-163,223-224,279-285', evidence_status: 'VERIFIED', impact: 'optional artifact failure can remain report field without affecting verdict/exit' },
      { id: 'PROP-04', finding: '--auto-solve/--search optional preprocessing failures are recorded in autoSolve report; not independent gate conditions unless downstream gates fail.', source: 'pipeline.js:86-121,198-229', evidence_status: 'VERIFIED', impact: 'optional preprocessing failure may not alone determine verdict/partial' },
      { id: 'PROP-05', finding: 'deliverError thrown path sets deliverError and likely G6 deliver gate false; returned deliverError field; exit1 on verdict FAIL.', source: 'pipeline.js:136-147,195-196,212,227,286', evidence_status: 'VERIFIED', impact: 'fatal deliver failure propagates more clearly than optional videoError' }
    ]
  },
  summary: {
    composite_commands_audited: ['pipeline'],
    subcommand_failure_propagated_completely: false,
    findings: ['PROP-01','PROP-02','PROP-03','PROP-04','PROP-05'],
    critical_gap: 'videoError lost; FAIL+artifacts semantics unresolved; optional artifacts not in gates',
    recommendation: 'DEFER U07; do not define per-command policy until artifact roles and propagation are specified'
  }
};
writeJson('composite-command-propagation-audit.json', propagationAudit);

// ===== candidate comparison =====
const candidateComparison = {
  phase: 'A1D-U07-VERIFICATION',
  status: 'READ_ONLY_CANDIDATE_COMPARISON',
  candidates: [
    {
      option: 'PER_COMMAND_PARTIAL_BUSINESS_RULES', evidence_status: 'PARTIAL_SOURCE_SUPPORT_NOT_ADOPTED',
      supporting_cases: ['deliver --video retains non-video artifacts but exit1 (optional/required ambiguous)','pipeline FAIL with artifacts and optional video/three fields','generate warning/criteria with artifacts exit0','batch-analyze JUnit report with failures exit1'],
      counterexamples_or_gaps: ['no per-command declarations of required/optional/primary artifacts exist','pipeline videoError propagation lost','artifact role of pipeline artifacts unresolved','warnings vs error not structured'],
      conclusion: 'Source behaviors differ enough that one generic rule is unlikely; per-command rules direction is plausible but no per-command contract evidence/approval; cannot adopt/freeze.'
    },
    {
      option: 'PARTIAL_DISALLOWED_FOR_ALL_COMMANDS', evidence_status: 'UNSUPPORTED_BY_CURRENT_CASES',
      supporting_cases: ['import/cp/layer-order fail without output; fold-batch failed batch has diagnostic report'],
      counterexamples_or_gaps: ['deliver video failure retains non-video deliverables and exit1; generate warnings+artifacts exit0; remote-verify screenshot on ok=false; pipeline FAIL+artifacts; these need classification as complete/failed or diagnostic, but blanket disallow would hide partial-retention cases unless explicitly declared failed with diagnostic artifacts'],
      conclusion: 'Not sufficient evidence to disallow globally; also cannot assume all artifact-retention cases are partial without per-command contract.'
    },
    {
      option: 'OWNER_DEFINED_OTHER_RULE', evidence_status: 'UNVERIFIED',
      supporting_cases: [], counterexamples_or_gaps: ['No third rule specified; only needed fields are primary/optional artifact declarations, diagnostic severity/scope, propagation constraints'],
      conclusion: 'No evidence-based third rule proposed; record gaps.'
    }
  ],
  summary: {
    support_per_command_partial_rules: 'PLAUSIBLE_BUT_NOT_PROVEN',
    support_disallow_all: 'WEAK_UNSUPPORTED',
    third_rule_specified: false,
    verified_partial_business_path_commands: [],
    recommendation: 'DEFER'
  }
};
writeJson('candidate-rule-comparison.json', candidateComparison);

// ===== dependency consistency =====
const dependencyAudit = {
  phase: 'A1D-U07-VERIFICATION',
  status: 'READ_ONLY_DEPENDENCY_AUDIT',
  decision_id: 'A1D-U07',
  open_entry: u07,
  depends_on: [
    { decision_id: 'A1D-U05', status: u05.status, question: u05.decision_question, constraint: 'three status dimensions principle supported, but exact field placement/enum OPEN/DEFER; U07 partial business rules depend on operation_status=partial placement/semantics' },
    { decision_id: 'A1D-U06', status: u06.status, question: u06.decision_question, constraint: 'status/operation_status alias/rename OPEN/DEFER; per-command business rules must not assume one canonical field without U06' }
  ],
  consistency: {
    both_dependencies_open: u05.status === 'OPEN' && u06.status === 'OPEN',
    U07_original_open: u07.status === 'OPEN',
    can_freeze_per_command_policy_alone: false,
    source_facts_independent_of_dependencies: ['artifact-retention/exit0/exit1 behaviors in deliver/generate/remote-verify/pipeline/batch-analyze are source facts','pipeline videoError propagation gap is source fact','no per-command artifact contract exists'],
    normative_conclusions_blocked: ['assigning primary/optional artifact roles','deciding partial business rules per command','freezing operation_status/partial semantics'],
    direct_conflicts_with_dependencies: 'NO_DIRECT_LOGICAL_CONFLICT_FOUND; mandatory dependencies remain OPEN; U07 cannot freeze independently'
  },
  downstream:
    ['A1E-U01 depends on A1D-U05; U07 evidence informs U01 enum/placement', 'A1E-U02 depends on A1D-U07/U01; U07 cannot be closed before artifact/partial rules'],
  summary: { dependencies_open: 2, U07_open: true, freeze_blocked_by: ['A1D-U05','A1D-U06','A1D-U07','FB-02'], conclusion: 'U07 cannot freeze independently; DEFER; preserve all OPEN/FB-02.' }
};
writeJson('dependency-consistency-audit.json', dependencyAudit);

// ===== counterexamples/gaps md =====
const gapsMd = [
  '# A1D-U07 Counterexamples and Gaps',
  '',
  '**Status:** read-only source/design audit; no tests/runtime executed. Recommendation: DEFER.',
  '',
  '## Key counterexamples / unresolved cases',
  '',
  '1. **PROP-01 / PC-02 — pipeline loses deliver.videoError**',
  '   - Source: `pipeline.js:136-147` passes video to deliver; `deliver.js:693-705` captures `videoError`; `pipeline.js:194-196` `deliverOk` ignores video; `pipeline.js:216-229` pipeline report omits deliver object/videoError; exitCode only from verdict at `286`. If other gates pass, video failure can be silent PASS/exit0. Runtime case not executed.',
  '',
  '2. **PC-03 / PROP-02 — pipeline FAIL with artifacts**',
  '   - Source: `pipeline.js:136-147` calls deliver before gates; `pipeline.js:216-229` returns `artifacts: deliver ? deliver.artifacts : null` even for verdict FAIL; `286` exit1.',
  '   - Status: `UNRESOLVED_SEMANTIC_CONFLICT`, not automatically a violation: artifacts may be primary, intermediate, or diagnostic; U07 has no approved artifact-role contract.',
  '',
  '3. **PC-01 — deliver --video failure retains non-video artifacts**',
  '   - Source: artifacts written `deliver.js:670-731`; video error captured `693-705`; report `videoError` at `766-767`; CLI warning at `922-923`, exitCode=1 at `928`.',
  '   - Gap: no per-command declaration whether video is optional/secondary or primary; no structured error/diagnostics; source-visible partial candidate but not verified partial business path.',
  '',
  '4. **PC-04/PC-05 — warnings/informational failures with exit0**',
  '   - deliver validation explicitly informational-not-gate (`deliver.js:661,743-751`); generate criteria warnings print ⚠️ (`generate.js:514-530`) without criteria-based exitCode. Warning cannot be promoted to error/partial automatically.',
  '',
  '5. **PC-06/PC-07 — diagnostic artifacts on failed operations**',
  '   - remote-verify screenshots saved even when ok=false (`remote-verify.js:81-99`); batch-analyze JUnit XML written before exit1 (`fold-batch.js:319-326`). These are diagnostic/report artifacts, not partial business success.',
  '',
  '6. **Business contract absence**',
  '   - No per-command required/optional/primary artifact registry; no test covering FAIL-with-artifacts or videoError propagation in U07; no normalized partial/error implementation.',
  '',
  '## Gaps to close before U07 freeze',
  '',
  '- Artifact roles per command (primary/supporting/intermediate/diagnostic) with explicit success criteria.',
  '- Per-command partial paths and primary sub-operation definitions.',
  '- Pipeline propagation contract for child warning/error/artifact classification.',
  '- Dependency closure: A1D-U05 and A1D-U06 remain OPEN/DEFER; A1E-U01/U02 remain OPEN.',
  ''
];
fs.writeFileSync(path.join(OUT, 'counterexamples-and-gaps.md'), gapsMd.join('\n'));

// ===== internal engineering assessment =====
const assessmentMd = [
  '# A1D-U07 Internal Engineering Assessment',
  '',
  '**Decision:** `DEFER`  ',
  '**Decision status:** `OPEN` (unchanged)  ',
  '**Scope:** internal evidence and judgment; not formal approval, schema freeze, or implementation authorization.',
  '',
  '## Answers to required questions',
  '',
  '- **Commands with VERIFIED partial business path:** none. No command has an approved per-command business contract proving a partial path.',
  '- **Source-level partial candidates:** `deliver --video` (non-video artifacts retained while video fails, exit1, videoError string) and `pipeline --video` (subcommand failure info potentially lost; optional 3D/video propagation gaps). These are UNVERIFIED business classification, not adopted partial paths.',
  '- **Commands with no verified partial path:** all 49 commands in the inventory (8 source-audited commands have no verified partial business path; 41 not fully audited marked UNVERIFIED for details).',
  '- **Reliably classified artifacts:** source-explicit diagnostic artifacts: deliver validation report, pipeline gates/verdict report, generate verification criteria report, remote-verify optional screenshot, batch-analyze JUnit XML. Their business role is diagnostic/report, not primary.',
  '- **Artifact roles not reliably classified:** deliver animation/steps/steps.md/preview and video (no per-command contract; primary/supporting/optional hypotheses only), pipeline returned artifacts on FAIL, generate fold/svg pair (role hypothesis only), import/cp/layer-order output FOLD (hypothesis only). No artifact is formally approved as primary by a per-command artifact contract.',
  '- **Unresolved business completeness boundaries:** primary vs optional sub-operations; pipeline FAIL+artifacts; videoError propagation; warning vs error; required artifact completeness; per-command success conditions for unaudited commands.',
  '',
  '## Candidate assessment',
  '',
  '- `PER_COMMAND_PARTIAL_BUSINESS_RULES`: **PARTIAL_SOURCE_SUPPORT_NOT_ADOPTED**. Command behaviors vary (deliver artifact retention+exit1, generate warning+exit0, remote/batch diagnostic artifacts, pipeline propagation gaps); per-command rules are plausible but no per-command contract exists.',
  '- `PARTIAL_DISALLOWED_FOR_ALL_COMMANDS`: **UNSUPPORTED_BY_CURRENT_CASES**. Blanket disallow would need to classify artifact-retention/nonzero cases; not proven and loses partial distinctions.',
  '- `OWNER_DEFINED_OTHER_RULE`: **UNVERIFIED**. No third rule specified; only artifact-role and diagnostic propagation gaps identified.',
  '',
  '## Dependency impact',
  '',
  '- A1D-U05 OPEN/DEFER (three status separation supported; enum/placement not frozen).',
  '- A1D-U06 OPEN/DEFER (status/operation_status alias/rename not decided).',
  '- A1D-U07 cannot freeze per-command partial policy independently; FB-02 remains BLOCKED.',
  '- A1E-U01/U02 remain OPEN; U07 evidence informs later U01/U02 review, but none is auto-closed.',
  '',
  '## Final internal conclusion',
  '',
  '**DEFER** — no per-command partial policy freeze; no Schema/Adapter implementation; preserve all OPEN statuses and boundaries.',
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
const testsStatus = git('status --short -- tests');
const docsStatus = git('status --short -- docs');
const bu1 = readJson(path.join(REPO, 'artifacts/m6-59-bu/bu1-decision-intake-schema.json'));
const cc10 = readJson(path.join(REPO, 'artifacts/m6-59-cc/cc10-regression-freeze.json'));
const boundary = {
  phase: 'A1D-U07/BOUNDARY',
  written_only_under: 'artifacts/a1d-u07-partial-business-rules-evidence/',
  original_a1_to_a1g_unchanged: Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, v.length === 0])),
  changed_files: changed,
  src_tests_docs_clean: (srcStatus || '').trim() === '' && (testsStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_dirs_absent_empty: !fs.existsSync(path.join(REPO, 'src/input')) && !fs.existsSync(path.join(REPO, 'src/output')) && fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_tests_simulation_shadow: true,
  no_implementation: true,
  u07_open: u07.status === 'OPEN' && u07.approved === false,
  u05_open: u05.status === 'OPEN',
  u06_open: u06.status === 'OPEN',
  fb02_blocked: a1GScope.freeze_boundaries.find((b) => b.boundary_id === 'FB-02').status === 'BLOCKED_PENDING_OWNER_DECISION',
  m6_59_context: { state: 'External Handoff Pending', readiness_gates_all_closed: cc10.gates.all_closed, bu_accepted_entries: bu1.accepted_ledger_entries, production_fixes_approved: cc10.bu_ledger.production_fixes_approved }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1D-U07/VALIDATION',
  required_files_present: ['command-business-inventory.json','artifact-role-inventory.json','partial-completion-matrix.json','composite-command-propagation-audit.json','candidate-rule-comparison.json','dependency-consistency-audit.json','counterexamples-and-gaps.md','internal-engineering-assessment.md'].map((f) => ({ file: f, exists: fs.existsSync(path.join(OUT, f)) })),
  command_inventory: {
    total_49: commands.length === 49,
    audited_count: Object.keys(audited).length,
    unaudited_marked_unverified: commands.filter((c) => !c.audited).every((c) => c.evidence_status === 'UNVERIFIED'),
    no_verified_partial_business_path: commands.every((c) => c.partial_path_verified === false),
    candidate_partial_source_paths: commandInventory.summary.candidate_partial_source_path_commands
  },
  artifact_roles: {
    total_entries: artifactRoles.length,
    diagnostic_explicit: artifactRoles.filter((a) => a.role_class === 'DIAGNOSTIC').length >= 4,
    no_formally_approved_primary: artifactRoleInventory.summary.formally_approved_primary_artifact_count === 0,
    unverified_primary_candidates_marked: artifactRoles.filter((a) => a.role_class === 'UNVERIFIED').length > 0
  },
  partial_matrix: {
    cases_count: cases.length,
    verified_partial_business_path_zero: partialMatrix.summary.verified_partial_business_path_count === 0,
    candidate_partial_commands: partialMatrix.summary.candidate_partial_source_path_commands,
    failed_with_artifacts_cases: partialMatrix.summary.verified_failed_with_artifacts_cases,
    unresolved_semantic_conflict_present: partialMatrix.summary.unresolved_semantic_conflict_cases.includes('PC-03')
  },
  propagation: {
    pipeline_findings_count: propagationAudit.pipeline.propagation_findings.length,
    videoerror_loss_recorded: propagationAudit.pipeline.propagation_findings.some((p) => p.id === 'PROP-01'),
    fail_with_artifacts_recorded: propagationAudit.pipeline.propagation_findings.some((p) => p.id === 'PROP-02'),
    three_optional_error_recorded: propagationAudit.pipeline.propagation_findings.some((p) => p.id === 'PROP-03'),
    subcommand_failure_not_fully_propagated: propagationAudit.summary.subcommand_failure_propagated_completely === false
  },
  candidate_comparison: {
    three_candidates: candidateComparison.candidates.length === 3,
    per_command_partial_plausible_not_adopted: candidateComparison.candidates.find((c) => c.option === 'PER_COMMAND_PARTIAL_BUSINESS_RULES').evidence_status.includes('NOT_ADOPTED'),
    disallow_all_unsupported: candidateComparison.candidates.find((c) => c.option === 'PARTIAL_DISALLOWED_FOR_ALL_COMMANDS').evidence_status.includes('UNSUPPORTED'),
    third_unverified: candidateComparison.candidates.find((c) => c.option === 'OWNER_DEFINED_OTHER_RULE').evidence_status === 'UNVERIFIED',
    recommendation_defer: candidateComparison.summary.recommendation === 'DEFER'
  },
  dependencies: {
    both_open: dependencyAudit.consistency.both_dependencies_open === true,
    u07_open: dependencyAudit.consistency.U07_original_open === true,
    cannot_freeze_alone: dependencyAudit.consistency.can_freeze_per_command_policy_alone === false,
    u05_u06_constraints_recorded: dependencyAudit.depends_on.length === 2
  },
  boundary: {
    originals_unchanged_all: Object.values(boundary.original_a1_to_a1g_unchanged).every(Boolean),
    src_tests_docs_clean: boundary.src_tests_docs_clean,
    src_dirs_absent_empty: boundary.src_dirs_absent_empty,
    u07_open_preserved: boundary.u07_open,
    u05_u06_open_preserved: boundary.u05_open && boundary.u06_open,
    fb02_blocked_preserved: boundary.fb02_blocked,
    m6_gates_closed: boundary.m6_59_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
const bools = [];
for (const g of ['command_inventory','artifact_roles','partial_matrix','propagation','candidate_comparison','dependencies','boundary']) for (const v of Object.values(validation[g])) if (typeof v === 'boolean') bools.push(v);
validation.overall_pass = validation.required_files_present.every((x) => x.exists) && bools.every(Boolean);
writeJson('validation-summary.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1d-u07-partial-business-rules-evidence/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, command_summary: commandInventory.summary, artifact_summary: artifactRoleInventory.summary, partial_summary: partialMatrix.summary, propagation_summary: propagationAudit.summary, candidate_summary: candidateComparison.summary }, null, 2));
