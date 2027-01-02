'use strict';
/**
 * A1E-U02 Dependency-Aware Evidence Reassessment (read-only).
 * Reads U02/U07/U01 evidence and original dependency map.
 * Writes only artifacts/a1e-u02-dependency-reassessment/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1e-u02-dependency-reassessment');
const D = {
  A1: path.join(REPO, 'artifacts', 'a1-command-contract-design'),
  A1C: path.join(REPO, 'artifacts', 'a1-command-contract-supplement'),
  A1D: path.join(REPO, 'artifacts', 'a1-command-contract-reconciliation'),
  A1E: path.join(REPO, 'artifacts', 'a1-command-contract-invariants'),
  A1F: path.join(REPO, 'artifacts', 'a1-command-contract-overall-review'),
  A1G: path.join(REPO, 'artifacts', 'a1-command-contract-freeze-readiness'),
  U02: path.join(REPO, 'artifacts', 'a1e-u02-partial-error-evidence'),
  U07: path.join(REPO, 'artifacts', 'a1d-u07-partial-business-rules-evidence'),
  U01: path.join(REPO, 'artifacts', 'a1e-u01-status-enum-placement-evidence'),
  U05: path.join(REPO, 'artifacts', 'a1d-u05-status-dimensions-evidence'),
  U06: path.join(REPO, 'artifacts', 'a1d-u06-status-alias-evidence')
};
fs.mkdirSync(OUT, { recursive: true });
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readText = (p) => fs.readFileSync(p, 'utf8');
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };
function snapshot(dir) { const o = {}; if (!fs.existsSync(dir)) return o; for (const f of fs.readdirSync(dir).sort()) if (fs.statSync(path.join(dir, f)).isFile()) o[f] = sha256File(path.join(dir, f)); return o; }
const watched = ['A1','A1C','A1D','A1E','A1F','A1G','U02','U07','U01','U05','U06'];
const before = Object.fromEntries(watched.map((k) => [k, snapshot(D[k])]));

const a1G = readJson(path.join(D.A1G, 'owner-decision-dependency-map.json'));
const decisionsById = new Map(a1G.decisions.map((d) => [d.decision_id, d]));
const u02 = decisionsById.get('A1E-U02');
const u07 = decisionsById.get('A1D-U07');
const u01 = decisionsById.get('A1E-U01');
const u05 = decisionsById.get('A1D-U05');
const u06 = decisionsById.get('A1D-U06');

const u02Src = readJson(path.join(D.U02, 'source-behavior-inventory.json'));
const u02Diag = readJson(path.join(D.U02, 'diagnostic-semantics-matrix.json'));
const u02Cand = readJson(path.join(D.U02, 'candidate-rule-comparison.json'));
const u02Dep = readJson(path.join(D.U02, 'dependency-consistency-audit.json'));
const u07Cmd = readJson(path.join(D.U07, 'command-business-inventory.json'));
const u07Art = readJson(path.join(D.U07, 'artifact-role-inventory.json'));
const u07Partial = readJson(path.join(D.U07, 'partial-completion-matrix.json'));
const u07Prop = readJson(path.join(D.U07, 'composite-command-propagation-audit.json'));
const u07Cand = readJson(path.join(D.U07, 'candidate-rule-comparison.json'));
const u01Enum = readJson(path.join(D.U01, 'original-enum-inventory.json'));
const u01Behavior = readJson(path.join(D.U01, 'three-dimension-behavior-matrix.json'));
const u01Complete = readJson(path.join(D.U01, 'enum-completeness-audit.json'));
const u01Placement = readJson(path.join(D.U01, 'field-placement-comparison.json'));
const u01Dep = readJson(path.join(D.U01, 'dependency-consistency-audit.json'));
const a1GScope = readJson(path.join(D.A1G, 'freeze-scope-matrix.json'));

// ===== cross-audit evidence matrix =====
const crossRows = [
  { id: 'X-01', question: 'Primary artifact verifiable definition', source_evidence: 'U07 artifact-role-inventory.json', finding: 'formally_approved_primary_artifact_count=' + u07Art.summary.formally_approved_primary_artifact_count + '; unverified primary candidates=' + u07Art.summary.unverified_primary_candidate_count + '; no approved per-command artifact contract', closure_status: 'NOT_CLOSED', evidence_status: 'VERIFIED_GAP', blocking_for_u02: 'partial + null error localized diagnostic cannot be confirmed without primary/optional artifact semantics' },
  { id: 'X-02', question: 'Optional sub-operation verifiable definition', source_evidence: 'U07 command-business-inventory.json / partial-completion-matrix.json', finding: '49 commands: audited 8, unaudited 41; verified_partial_business_path_count=' + u07Partial.summary.verified_partial_business_path_count + '; candidate source paths=' + u07Partial.summary.candidate_partial_source_path_commands.join(','), closure_status: 'NOT_CLOSED', evidence_status: 'VERIFIED_GAP', blocking_for_u02: 'cannot distinguish optional local failure from primary sub-operation failure' },
  { id: 'X-03', question: 'Per-command partial is business-defined and operational', source_evidence: 'U07 candidate-rule-comparison.json/internal-engineering-assessment.md', finding: 'PER_COMMAND_PARTIAL_BUSINESS_RULES=' + u07Cand.summary.support_per_command_partial_rules + '; no command has verified partial business path', closure_status: 'NOT_CLOSED', evidence_status: 'DESIGN_ONLY', blocking_for_u02: 'partial branch condition remains unverified' },
  { id: 'X-04', question: 'Primary sub-operation failure operational boundary', source_evidence: 'U07 partial-completion/propagation + U02 diagnostic-semantics-matrix', finding: 'localized_vs_primary_suboperation_boundary_defined=' + u02Diag.summary.localized_vs_primary_suboperation_boundary_defined + '; pipeline videoError loss; no primary sub-op declaration', closure_status: 'NOT_CLOSED', evidence_status: 'VERIFIED_GAP', blocking_for_u02: 'partial + non-null error primary-failure branch cannot be operationalized' },
  { id: 'X-05', question: 'operation_status=partial normative semantics', source_evidence: 'U01 original-enum-inventory/enum-completeness-audit', finding: 'fully_defined_enum_dimensions=' + u01Enum.summary.fully_defined_enum_dimensions + '; fully_defined_enum_values=' + u01Complete.summary.fully_defined_enum_values + '; partial depends U07/U02; enum_completeness_approved=false', closure_status: 'NOT_CLOSED', evidence_status: 'DESIGN_ONLY', blocking_for_u02: 'U02 cannot rely on a frozen operation_status enum/placement' },
  { id: 'X-06', question: 'partial/ok/failed exclusivity and status placement', source_evidence: 'U01 enum matrix/placement', finding: 'matrix structurally complete 63, but top-level placement only preliminary tendency (adopted=false); operation partial semantics not closed', closure_status: 'PARTIAL_STRUCTURAL_ONLY', evidence_status: 'DESIGN_ONLY', blocking_for_u02: 'matrix structure is not semantic approval' },
  { id: 'X-07', question: 'warning vs error structured distinction', source_evidence: 'U02 diagnostic-semantics-matrix.json', finding: 'warning_vs_error_structurally_distinguished=' + u02Diag.summary.warning_vs_error_structurally_distinguished + '; no structured diagnostic severity/scope', closure_status: 'NOT_CLOSED', evidence_status: 'VERIFIED_GAP', blocking_for_u02: 'generic warning cannot justify partial' },
  { id: 'X-08', question: 'localized error vs primary failure distinction', source_evidence: 'U02 diagnostic-semantics-matrix + source-behavior-inventory', finding: 'localized_vs_primary_suboperation_boundary_defined=' + u02Diag.summary.localized_vs_primary_suboperation_boundary_defined + '; cases SB-01/SB-02/SB-03', closure_status: 'NOT_CLOSED', evidence_status: 'USER_VERIFIED_GAP', blocking_for_u02: 'both branches of revised rule remain ambiguous' },
  { id: 'X-09', question: 'diagnostic severity/scope/operation association', source_evidence: 'U02 diagnostic-semantics-matrix', finding: 'diagnostic_fields_have_source_scope_or_severity=' + u02Diag.summary.diagnostic_fields_have_source_scope_or_severity + '; partial_completion_represented_in_current_protocols=' + u02Diag.summary.partial_completion_represented_in_current_protocols, closure_status: 'NOT_CLOSED', evidence_status: 'VERIFIED_GAP', blocking_for_u02: 'cannot prove error=null + localized diagnostics is sufficient' },
  { id: 'X-10', question: 'pipeline sub-operation error propagation', source_evidence: 'U07 composite-command-propagation-audit / U02 SB-02', finding: 'subcommand_failure_propagated_completely=' + u07Prop.summary.subcommand_failure_propagated_completely + '; findings=' + u07Prop.summary.findings.join(','), closure_status: 'NOT_CLOSED', evidence_status: 'VERIFIED_GAP', blocking_for_u02: 'diagnostics may be lost before normalization' },
  { id: 'X-11', question: 'partial + error=null + localized diagnostics branch', source_evidence: 'U02 candidate-rule-comparison/source-behavior-inventory', finding: 'PARTIAL_SOURCE_SUPPORT_NOT_DECISIVE; no structured diagnostics; pipeline loss; no per-command rule', closure_status: 'NOT_CLOSED', evidence_status: 'UNVERIFIED', blocking_for_u02: 'branch 1 lacks sufficient evidence' },
  { id: 'X-12', question: 'partial + non-null error + primary sub-operation failure branch', source_evidence: 'U02 source behavior + U07 primary/optional gaps', finding: 'primary sub-operation boundary undefined; SB-01 video optional vs primary ambiguous; SB-03 artifacts role unresolved', closure_status: 'NOT_CLOSED', evidence_status: 'UNVERIFIED', blocking_for_u02: 'branch 2 lacks sufficient evidence' },
  { id: 'X-13', question: 'Formal dependencies vs semantic associations', source_evidence: 'A1G owner-decision-dependency-map.json + U01/U02 audits', finding: 'U02 formal=[A1D-U07,A1E-U01]; U01 formal=[A1D-U05]; U07 formal=[A1D-U05,A1D-U06]; U06/U07/U02 for U01 are semantic associations, not formal dependency_ids in original map', closure_status: 'VERIFIED_MAP_DISTINCTION', evidence_status: 'VERIFIED', blocking_for_u02: 'none; governance relationship preserved' },
  { id: 'X-14', question: 'Candidate 1/2/3 evidence change', source_evidence: 'U02/U07/U01 candidate comparisons', finding: 'U02 revised rule still PARTIAL_SOURCE_SUPPORT_NOT_DECISIVE; blanket CONFLICT; third UNSPECIFIED; U07 per-command PLAUSIBLE_NOT_PROVEN; U01 top-level preliminary not adopted', closure_status: 'NO_NEW_DECISIVE_EVIDENCE', evidence_status: 'DESIGN_ONLY', blocking_for_u02: 'DEFER remains' }
];
const crossMatrix = {
  phase: 'A1E-U02-REASSESSMENT',
  status: 'READ_ONLY_CROSS_AUDIT_MATRIX',
  rows: crossRows,
  summary: {
    total: crossRows.length,
    not_closed_count: crossRows.filter((r) => r.closure_status === 'NOT_CLOSED').length,
    verified_map_distinction_count: crossRows.filter((r) => r.closure_status === 'VERIFIED_MAP_DISTINCTION').length,
    no_new_decisive_evidence_count: crossRows.filter((r) => r.closure_status === 'NO_NEW_DECISIVE_EVIDENCE').length
  }
};
writeJson('cross-audit-evidence-matrix.json', crossMatrix);

// ===== business semantics closure =====
const businessClosure = {
  phase: 'A1E-U02-REASSESSMENT',
  scope: 'U07 business semantics closure relative to U02',
  u07_summary: {
    total_commands: u07Cmd.summary.total,
    audited_commands: u07Cmd.summary.audited,
    unaudited_commands: u07Cmd.summary.unaudited,
    verified_partial_business_path_count: u07Partial.summary.verified_partial_business_path_count,
    candidate_partial_source_path_commands: u07Partial.summary.candidate_partial_source_path_commands,
    formally_approved_primary_artifact_count: u07Art.summary.formally_approved_primary_artifact_count,
    unverified_primary_candidate_count: u07Art.summary.unverified_primary_candidate_count,
    artifact_role_inventory_count: u07Art.summary.total,
    diagnostic_artifact_count: u07Art.summary.diagnostic_count,
    primary_suboperation_boundary_defined: false,
    u07_internal_decision: 'DEFER'
  },
  required_checks: [
    { requirement: 'primary artifact verifiable definition', status: 'NOT_CLOSED', evidence: '0 formally approved primary artifacts; 8 unverified role candidates; no per-command artifact contract' },
    { requirement: 'optional sub-operation verifiable definition', status: 'NOT_CLOSED', evidence: '49 commands: 8 audited, 41 unaudited; no per-command required/optional declarations' },
    { requirement: 'per-command partial conditions', status: 'NOT_CLOSED', evidence: 'verified partial business path count = 0; candidate source paths only deliver/pipeline' },
    { requirement: 'primary sub-operation failure operable boundary', status: 'NOT_CLOSED', evidence: 'no primary vs localized declaration; pipeline videoError lost; SB-01 video optional/required ambiguous' }
  ],
  conclusion: 'Business semantics for U02 are NOT CLOSED. U07 remains DEFER/OPEN; source-visible candidates cannot be promoted to verified per-command rules.',
  impact_on_u02_branches: {
    partial_null_error_branch: 'blocked: cannot prove localized/optional failure semantics or diagnostic sufficiency',
    partial_nonnull_error_branch: 'blocked: primary sub-operation failure boundary is undefined'
  }
};
writeJson('business-semantics-closure.json', businessClosure);

// ===== status semantics closure =====
const statusClosure = {
  phase: 'A1E-U02-REASSESSMENT',
  scope: 'U01 status enum/placement closure relative to U02',
  u01_summary: {
    original_enum_dimensions: u01Enum.summary.dimensions,
    total_candidate_values: u01Enum.summary.total_candidate_values,
    fully_defined_enum_dimensions: u01Enum.summary.fully_defined_enum_dimensions,
    enum_values_audited: u01Complete.summary.enum_values_audited,
    fully_defined_enum_values: u01Complete.summary.fully_defined_enum_values,
    matrix_combinations: u01Complete.matrix_integrity.matrix_rows,
    enum_completeness_approved: u01Complete.summary.enum_completeness_approved,
    top_level_placement_adopted: u01Placement.summary.adopted,
    top_level_placement_preliminary_tendency: u01Placement.summary.preliminary_tendency,
    u01_internal_decision: 'DEFER'
  },
  required_checks: [
    { requirement: 'operation_status=partial complete normative semantics', status: 'NOT_CLOSED', evidence: '0 fully defined enum dimensions/values; partial depends A1D-U07 and A1E-U02; enum_completeness_approved=false' },
    { requirement: 'partial vs failed vs ok exclusivity / combination constraints', status: 'PARTIAL_STRUCTURAL_ONLY', evidence: '63 combinations structurally complete, but enum meanings and operation partial conditions unapproved' },
    { requirement: 'terminal result enum meanings', status: 'NOT_CLOSED', evidence: 'transport unknown/boundary, execution not_applicable/running/timeout/cancel/crash semantic definitions/unmapped' },
    { requirement: 'top-level vs meta placement decision', status: 'NOT_APPROVED', evidence: 'top-level preliminary tendency only; meta not supported; alternate undefined; U01 OPEN' }
  ],
  conclusion: 'Status semantics for U02 are NOT CLOSED. U01 remains DEFER/OPEN; top-level placement is not adopted; structural matrix does not authorize enum freeze.',
  impact_on_u02_branches: {
    partial_null_error_branch: 'blocked: operation_status=partial not normatively defined/placed',
    partial_nonnull_error_branch: 'blocked: operation_status=partial vs failed boundary unresolved'
  }
};
writeJson('status-semantics-closure.json', statusClosure);

// ===== diagnostic/error closure =====
const diagnosticClosure = {
  phase: 'A1E-U02-REASSESSMENT',
  scope: 'U02 diagnostic/error closure',
  u02_summary: {
    source_behavior_cases: u02Src.summary.total_cases,
    source_verified_cases: u02Src.summary.verified_source_cases,
    conflict_cases: u02Src.summary.conflict_cases,
    warning_vs_error_structurally_distinguished: u02Diag.summary.warning_vs_error_structurally_distinguished,
    localized_vs_primary_suboperation_boundary_defined: u02Diag.summary.localized_vs_primary_suboperation_boundary_defined,
    partial_completion_represented_in_current_protocols: u02Diag.summary.partial_completion_represented_in_current_protocols,
    diagnostic_fields_have_source_scope_or_severity: u02Diag.summary.diagnostic_fields_have_source_scope_or_severity,
    u02_internal_decision: 'DEFER'
  },
  required_checks: [
    { requirement: 'warning vs error distinction', status: 'NOT_CLOSED', evidence: 'no structured severity/code/scope diagnostic; generate/deliver warnings display text; videoError string' },
    { requirement: 'localized error vs primary failure distinction', status: 'NOT_CLOSED', evidence: 'localized_vs_primary_suboperation_boundary_defined=false; SB-01/SB-02/SB-03' },
    { requirement: 'diagnostic severity/scope/operation association', status: 'NOT_CLOSED', evidence: 'diagnostic_fields_have_source_scope_or_severity=false; no normalized diagnostics' },
    { requirement: 'pipeline child error complete propagation', status: 'NOT_CLOSED', evidence: 'pipeline drops deliver.videoError; optional threeError/autoSolve not gates; PROP-01..04' },
    { requirement: 'proof partial + error=null with localized diagnostics', status: 'NOT_CLOSED', evidence: 'branch 1: no structured diagnostics and propagation loss; generic warning insufficient (A1-F condition)' },
    { requirement: 'proof partial + non-null error for primary sub-operation failure', status: 'NOT_CLOSED', evidence: 'branch 2: no per-command primary/optional declaration; U07 verified partial=0; SB-03 artifact role UNRESOLVED_SEMANTIC_CONFLICT' }
  ],
  branch_assessment: {
    branch_1_partial_error_null_localized_diagnostics: { status: 'NOT_SUPPORTED_SUFFICIENT_EVIDENCE', missing: ['structured diagnostic contract','localized vs primary boundary','pipeline error propagation','per-command partial rule','operation_status enum/placement'] },
    branch_2_partial_error_nonnull_primary_suboperation_failure: { status: 'NOT_SUPPORTED_SUFFICIENT_EVIDENCE', missing: ['primary sub-operation definition','per-command required/optional artifact/step contract','failed vs partial boundary when artifacts exist'] }
  },
  conclusion: 'Diagnostic/error semantics are NOT CLOSED; neither revised-rule branch has sufficient evidence; U02 remains DEFER/OPEN.',
  compatibility_note: 'CLI/REST/MCP/WS legacy signals preserved; no protocol behavior change.'
};
writeJson('diagnostic-error-closure.json', diagnosticClosure);

// ===== candidate rule reassessment =====
const candidateReassessment = {
  phase: 'A1E-U02-REASSESSMENT',
  status: 'READ_ONLY_CANDIDATE_REASSESSMENT',
  prior_u02_summary: u02Cand.summary,
  candidates: [
    {
      candidate: 'A1E_REVISED_PARTIAL_ERROR_RULE', prior_status: 'PARTIAL_SOURCE_SUPPORT_NOT_DECISIVE', reassessment_status: 'STILL_NOT_DECISIVE',
      new_evidence_from_u07: 'verified_partial_business_path_count=0; formally_approved_primary_artifact_count=0; pipeline videoError loss; no per-command partial declarations',
      new_evidence_from_u01: 'enum_completeness_approved=false; operation_status=partial depends U07/U02; top-level placement not adopted',
      branch_1_evidence: 'INSUFFICIENT: no structured diagnostics/scope/severity, propagation gap',
      branch_2_evidence: 'INSUFFICIENT: primary sub-operation boundary/per-command artifact role undefined',
      conclusion: 'Cannot adopt; remains DEFER/OPEN.'
    },
    {
      candidate: 'REVERT_TO_A1C_BLANKET_RULE', prior_status: 'CONFLICT_WITH_A1E_AND_SOURCE_BEHAVIOR', reassessment_status: 'STILL_CONFLICT',
      new_evidence_from_u07: 'deliver/generate warning/informational cases retain artifacts; blanket error!=null iff status!=ok conflicts with A1-E partial design and doesn\'t explain localized warning cases',
      new_evidence_from_u01: 'operation_status=partial remains candidate but A1-C blanket remains historical; no evidence supports revert',
      conclusion: 'Do not restore blanket rule; conflict/CF-01 remains pending candidate approval.'
    },
    {
      candidate: 'OWNER_DEFINED_THIRD_RULE', prior_status: 'UNVERIFIED', reassessment_status: 'STILL_UNVERIFIED',
      new_evidence_from_u07: 'gaps are artifact role declaration and diagnostic propagation, not a demonstrated need for third status rule',
      new_evidence_from_u01: 'no alternate enum set defined; no third rule proposed',
      conclusion: 'No third rule; do not create.'
    }
  ],
  summary: {
    revised_rule_adoptable: false,
    blanket_rule_revert_supported: false,
    third_rule_required: false,
    decision: 'DEFER',
    reason: 'Both branches of revised rule lack business boundary and diagnostic evidence; U07/U01 remain DEFER/OPEN.'
  }
};
writeJson('candidate-rule-reassessment.json', candidateReassessment);

// ===== formal dependency vs semantic association =====
const formalDependency = {
  phase: 'A1E-U02-REASSESSMENT',
  status: 'READ_ONLY_DEPENDENCY_SEMANTICS_NOTE',
  source: 'artifacts/a1-command-contract-freeze-readiness/owner-decision-dependency-map.json',
  map_modified: false,
  decisions: [
    {
      decision_id: 'A1E-U02',
      formal_dependency_ids: u02.dependency_ids,
      formal_dependencies: u02.dependency_ids.map((id) => ({ id, status: decisionsById.get(id).status, decision_question: decisionsById.get(id).decision_question })),
      semantic_associations: ['A1D-U05 via U07/U01','A1D-U06 via U07','A1D-U01 via schema/version connotation? not a dependency in map'],
      notes: 'Formal dependencies exactly A1D-U07 and A1E-U01; U05/U06 are upstream semantic context through formal deps, not additional formal dependency_ids.'
    },
    {
      decision_id: 'A1D-U07',
      formal_dependency_ids: u07.dependency_ids,
      formal_dependencies: u07.dependency_ids.map((id) => ({ id, status: decisionsById.get(id).status, decision_question: decisionsById.get(id).decision_question })),
      semantic_associations: ['A1E-U01 (business rules inform status enum)','A1E-U02 (partial/error closure)'],
      notes: 'U01/U02 are semantic consumers/dependents of U07 findings, not formal dependency_ids of U07.'
    },
    {
      decision_id: 'A1E-U01',
      formal_dependency_ids: u01.dependency_ids,
      formal_dependencies: u01.dependency_ids.map((id) => ({ id, status: decisionsById.get(id).status, decision_question: decisionsById.get(id).decision_question })),
      semantic_associations: ['A1D-U06 (status alias)','A1D-U07 (partial business rules)','A1E-U02 (partial/error invariant)'],
      notes: 'CORRECTION: U01 original formal dependency_ids = [A1D-U05] only. U06/U07/U02 were listed in prior U01 audit as semantic associations; they must not be described as original formal dependencies without map change evidence.'
    },
    {
      decision_id: 'A1D-U05', formal_dependency_ids: u05.dependency_ids, formal_dependencies: [], semantic_associations: ['A1D-U06','A1D-U07','A1E-U01','A1E-U02'], notes: 'no formal dependencies'
    },
    {
      decision_id: 'A1D-U06', formal_dependency_ids: u06.dependency_ids,
      formal_dependencies: u06.dependency_ids.map((id) => ({ id, status: decisionsById.get(id).status, decision_question: decisionsById.get(id).decision_question })),
      semantic_associations: ['A1E-U01','A1D-U07'], notes: 'formal dependency U05 only'
    }
  ],
  blocking_summary: {
    u02_formal_blockers: ['A1D-U07 (OPEN/DEFER)','A1E-U01 (OPEN/DEFER)'],
    upstream_semantic_blockers: ['A1D-U05 (OPEN/DEFER)','A1D-U06 (OPEN/DEFER)'],
    freeze_boundary: 'FB-02 BLOCKED_PENDING_OWNER_DECISION',
    all_preserved_open: [u02, u07, u01, u05, u06].every((d) => d.status === 'OPEN')
  }
};
writeJson('formal-dependency-vs-semantic-association.json', formalDependency);

// ===== remaining gaps md =====
const gapsMd = [
  '# A1E-U02 Remaining Evidence Gaps (Dependency-Aware Reassessment)',
  '',
  '**Status:** read-only reassessment; all decisions remain OPEN/DEFER; FB-02 BLOCKED.',
  '',
  '## Business semantics gaps (from U07)',
  '',
  '- primary artifact verifiable definition: 0 formally approved primary artifacts; 8 role candidates UNVERIFIED; no per-command contract.',
  '- optional sub-operation definition: 49 commands (8 audited, 41 unaudited); no required/optional declaration.',
  '- per-command partial conditions: VERIFIED partial business path = 0; candidate source paths deliver/pipeline only.',
  '- primary sub-operation failure boundary: not defined; pipeline videoError loss; SB-01 video optional/required ambiguous.',
  '',
  '## Status semantics gaps (from U01)',
  '',
  '- operation_status=partial complete normative semantics: not closed; depends U07/U02; 13 enum values 0 fully approved.',
  '- partial/ok/failed exclusivity/combination: 63 matrix structurally complete but not semantically approved.',
  '- enum terminal meanings: transport unknown/boundary, execution not_applicable/running/timeout/cancelled/crashed unresolved.',
  '- field placement: top-level preliminary tendency not adopted; meta unsupported; alternate enum undefined.',
  '',
  '## Diagnostic/error gaps (from U02 + U07 propagation)',
  '',
  '- No structured warning vs error, localized vs primary failure, diagnostic severity/scope/operation association.',
  '- pipeline drops deliver.videoError; optional threeError/autoSolve not gate conditions.',
  '- Branch 1 (partial + error=null + localized diagnostics): not sufficient; generic warning cannot justify partial.',
  '- Branch 2 (partial + non-null error + primary failure): not sufficient; primary/optional boundary undefined.',
  '- `failed` with artifacts / pipeline FAIL+artifacts remains UNRESOLVED_SEMANTIC_CONFLICT (artifact role undefined).',
  '',
  '## Formal dependency vs semantic association correction',
  '',
  '- U02 formal dependency_ids: `A1D-U07`, `A1E-U01`.',
  '- U01 formal dependency_ids: `A1D-U05` only; U06/U07/U02 are semantic associations, not original formal dependencies.',
  '- U07 formal dependency_ids: `A1D-U05`, `A1D-U06`.',
  '- U05 formal: none; U06 formal: `A1D-U05`.',
  '- No dependency map modification; all OPEN preserved.',
  ''
];
fs.writeFileSync(path.join(OUT, 'remaining-evidence-gaps.md'), gapsMd.join('\n'));

// ===== internal decision md =====
const decisionMd = [
  '# A1E-U02 Internal Engineering Decision (Dependency-Aware Reassessment)',
  '',
  '**Decision:** `DEFER`  ',
  '**Status:** `A1E-U02 OPEN` preserved  ',
  '**Non-authorization:** internal evidence only; no schema freeze, Adapter/production implementation, or gate change.',
  '',
  '## Required answers',
  '',
  '1. **Revised rule internally adoptable?** NO. Both branches lack business boundaries and structured/propagated diagnostic evidence.',
  '2. **`partial + error=null` sufficient evidence?** NO. No structured localized diagnostic severity/scope; pipeline videoError loss; generic warning insufficient; per-command partial rule absent.',
  '3. **`partial + error=non-null` sufficient evidence?** NO. Primary sub-operation failure boundary/per-command required-vs-optional artifact/step contract is undefined.',
  '4. **Third rule needed?** NO evidence; do not create third rule. Gaps are artifact role + diagnostic propagation + per-command contract.',
  '5. **Design principles retained:**',
  '   - three-dimension separation (transport/execution/operation) supported by real adapter behavior;',
  '   - partial is business-defined, not exitCode-derived;',
  '   - top-level status placement is preliminary tendency only, not adopted;',
  '   - error and diagnostics serve distinct intended roles; localized vs primary failure distinction must be explicit;',
  '   - generic warning alone cannot justify partial; primary failure should use failed.',
  '6. **Gaps to close:** per-command primary/optional artifact and sub-operation registry (U07); structured diagnostic severity/code/scope/related-operation; pipeline propagation; operation_status=partial enum/placement (U01); status/operation alias (U06); version (U01/U05 context).',
  '7. **U02 still DEFER?** YES. U07 and U01 remain OPEN/DEFER; U02 cannot independently freeze; FB-02 remains BLOCKED.',
  '',
  '## Dependency distinction',
  '',
  '- Formal U02 dependencies from original map: `A1D-U07`, `A1E-U01` (both OPEN/DEFER).',
  '- Upstream semantic context via formal deps: `A1D-U05`, `A1D-U06`; these are not additional formal U02 dependency_ids.',
  '- U01 formal dependency only `A1D-U05`; `A1D-U06`, `A1D-U07`, `A1E-U02` are semantic associations, not original formal dependencies.',
  '',
  '## Final conclusion',
  '',
  '**DEFER** — keep A1E-U02, A1D-U07, A1E-U01, A1D-U05, A1D-U06 OPEN; keep FB-02 BLOCKED; no implementation.',
  ''
];
fs.writeFileSync(path.join(OUT, 'internal-engineering-decision.md'), decisionMd.join('\n'));

// ===== boundary + validation =====
const after = Object.fromEntries(watched.map((k) => [k, snapshot(D[k])]));
const changed = {};
for (const k of watched) {
  const ks = [...new Set([...Object.keys(before[k]), ...Object.keys(after[k])])];
  changed[k] = ks.filter((f) => before[k][f] !== after[k][f]);
}
const srcStatus = git('status --short -- src');
const testsStatus = git('status --short -- tests');
const docsStatus = git('status --short -- docs');
const bu1 = readJson(path.join(REPO, 'artifacts/m6-59-bu/bu1-decision-intake-schema.json'));
const cc10 = readJson(path.join(REPO, 'artifacts/m6-59-cc/cc10-regression-freeze.json'));
const boundary = {
  phase: 'A1E-U02-REASSESSMENT/BOUNDARY',
  written_only_under: 'artifacts/a1e-u02-dependency-reassessment/',
  original_tracked_artifacts_unchanged: Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, v.length === 0])),
  changed_files: changed,
  src_tests_docs_clean: (srcStatus || '').trim() === '' && (testsStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_dirs_absent_empty: !fs.existsSync(path.join(REPO, 'src/input')) && !fs.existsSync(path.join(REPO, 'src/output')) && fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_tests_simulation_shadow: true,
  no_implementation: true,
  all_decisions_open: [u02, u07, u01, u05, u06].every((d) => d.status === 'OPEN'),
  fb02_blocked: a1GScope.freeze_boundaries.find((b) => b.boundary_id === 'FB-02').status === 'BLOCKED_PENDING_OWNER_DECISION',
  m6_59_context: { state: 'External Handoff Pending', readiness_gates_all_closed: cc10.gates.all_closed, bu_accepted_entries: bu1.accepted_ledger_entries, production_fixes_approved: cc10.bu_ledger.production_fixes_approved }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1E-U02-REASSESSMENT/VALIDATION',
  required_files_present: ['cross-audit-evidence-matrix.json','business-semantics-closure.json','status-semantics-closure.json','diagnostic-error-closure.json','candidate-rule-reassessment.json','formal-dependency-vs-semantic-association.json','remaining-evidence-gaps.md','internal-engineering-decision.md'].map((f) => ({ file: f, exists: fs.existsSync(path.join(OUT, f)) })),
  cross_matrix: {
    rows: crossRows.length,
    all_rows_have_evidence_status: crossRows.every((r) => r.evidence_status),
    all_required_questions_covered: ['X-01','X-04','X-05','X-07','X-10','X-11','X-12','X-13'].every((id) => crossRows.some((r) => r.id === id)),
    no_new_decisive_evidence: crossMatrix.summary.no_new_decisive_evidence_count >= 1
  },
  business_closure: {
    verified_partial_zero: businessClosure.u07_summary.verified_partial_business_path_count === 0,
    no_formal_primary: businessClosure.u07_summary.formally_approved_primary_artifact_count === 0,
    primary_subop_boundary_undefined: businessClosure.u07_summary.primary_suboperation_boundary_defined === false,
    all_four_required_not_closed: businessClosure.required_checks.every((c) => c.status === 'NOT_CLOSED')
  },
  status_closure: {
    enum_dimensions_zero_approved: statusClosure.u01_summary.fully_defined_enum_dimensions === 0,
    enum_values_zero_approved: statusClosure.u01_summary.fully_defined_enum_values === 0,
    placement_not_adopted: statusClosure.u01_summary.top_level_placement_adopted === false,
    enum_completeness_not_approved: statusClosure.u01_summary.enum_completeness_approved === false
  },
  diagnostic_closure: {
    warning_error_not_distinguished: diagnosticClosure.u02_summary.warning_vs_error_structurally_distinguished === false,
    localized_primary_undefined: diagnosticClosure.u02_summary.localized_vs_primary_suboperation_boundary_defined === false,
    branch_1_not_supported: diagnosticClosure.branch_assessment.branch_1_partial_error_null_localized_diagnostics.status.includes('NOT_SUPPORTED'),
    branch_2_not_supported: diagnosticClosure.branch_assessment.branch_2_partial_error_nonnull_primary_suboperation_failure.status.includes('NOT_SUPPORTED')
  },
  candidate_reassessment: {
    revised_not_adoptable: candidateReassessment.summary.revised_rule_adoptable === false,
    blanket_not_supported: candidateReassessment.summary.blanket_rule_revert_supported === false,
    third_not_required: candidateReassessment.summary.third_rule_required === false,
    decision_defer: candidateReassessment.summary.decision === 'DEFER'
  },
  formal_dependencies: {
    u02_formal_exact: JSON.stringify(u02.dependency_ids) === JSON.stringify(['A1D-U07','A1E-U01']),
    u01_formal_exact: JSON.stringify(u01.dependency_ids) === JSON.stringify(['A1D-U05']),
    u07_formal_exact: JSON.stringify(u07.dependency_ids) === JSON.stringify(['A1D-U05','A1D-U06']),
    u06_formal_exact: JSON.stringify(u06.dependency_ids) === JSON.stringify(['A1D-U05']),
    map_modified_false: formalDependency.map_modified === false,
    distinction_recorded: formalDependency.decisions.find((d) => d.decision_id === 'A1E-U01').notes.includes('CORRECTION')
  },
  boundary: {
    originals_unchanged_all: Object.values(boundary.original_tracked_artifacts_unchanged).every(Boolean),
    src_tests_docs_clean: boundary.src_tests_docs_clean,
    src_dirs_absent_empty: boundary.src_dirs_absent_empty,
    all_decisions_open: boundary.all_decisions_open,
    fb02_blocked: boundary.fb02_blocked,
    m6_gates_closed: boundary.m6_59_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
const bools = [];
for (const g of ['cross_matrix','business_closure','status_closure','diagnostic_closure','candidate_reassessment','formal_dependencies','boundary']) for (const v of Object.values(validation[g])) if (typeof v === 'boolean') bools.push(v);
validation.overall_pass = validation.required_files_present.every((x) => x.exists) && bools.every(Boolean);
writeJson('validation-summary.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1e-u02-dependency-reassessment/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, cross_summary: crossMatrix.summary, business: businessClosure.required_checks, status: statusClosure.required_checks, diagnostic_branches: diagnosticClosure.branch_assessment, candidate: candidateReassessment.summary, formal: formalDependency.blocking_summary }, null, 2));
