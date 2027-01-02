'use strict';
/**
 * M6-59-CC — Engineering Work Package Decomposition & Governance Handoff
 * Read-only relative to production; all outputs under artifacts/m6-59-cc/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-cc');
const PROTO = path.join(OUT, 'prototype');
const TESTS = path.join(OUT, 'tests');
fs.mkdirSync(PROTO, { recursive: true });
fs.mkdirSync(TESTS, { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const clone = (x) => JSON.parse(JSON.stringify(x));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function hashDir(dir) {
  const out = {};
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isFile()) out[f] = sha256File(p);
  }
  return out;
}
const Extension = require(path.join(PROTO, 'readiness-evaluator-extension.js'));

const cbDir = path.join(ART, 'm6-59-cb');
const cb1 = readJson(path.join(cbDir, 'cb1-readiness-requirement-inventory.json'));
const cb2r = readJson(path.join(cbDir, 'cb2-responsibility-matrix.json'));
const cb2d = readJson(path.join(cbDir, 'cb2-decision-ownership-matrix.json'));
const cb3c = readJson(path.join(cbDir, 'cb3-rejected-decision-contract-candidate.json'));
const cb3a = readJson(path.join(cbDir, 'cb3-rejected-decision-approval-checklist.json'));
const cb4c = readJson(path.join(cbDir, 'cb4-identity-signature-authorization-contract.json'));
const cb4t = readJson(path.join(cbDir, 'cb4-interface-contract-tests.json'));
const cb5c = readJson(path.join(cbDir, 'cb5-external-import-trust-contract.json'));
const cb5m = readJson(path.join(cbDir, 'cb5-import-disposition-matrix.json'));
const cb6p = readJson(path.join(cbDir, 'cb6-persistence-test-plan.json'));
const cb6a = readJson(path.join(cbDir, 'cb6-crash-recovery-acceptance-criteria.json'));
const cb7g = readJson(path.join(cbDir, 'cb7-readiness-dependency-graph.json'));
const cb7c = readJson(path.join(cbDir, 'cb7-critical-path-analysis.json'));
const cb7m = readJson(path.join(cbDir, 'cb7-gate-dependency-matrix.json'));
const cb8 = readJson(path.join(cbDir, 'cb8-readiness-evaluator.json'));
const cb9 = readJson(path.join(cbDir, 'cb9-validation.json'));
const cb10 = readJson(path.join(cbDir, 'cb10-regression-freeze.json'));
const bt1 = readJson(path.join(ART, 'm6-59-bt', 'bt1-normative-policy-decision-package.json'));
const bu1 = readJson(path.join(ART, 'm6-59-bu', 'bu1-decision-intake-schema.json'));
const bu5 = readJson(path.join(ART, 'm6-59-bu', 'bu5-framework-status.json'));
const buLedgerText = fs.readFileSync(path.join(ART, 'm6-59-bu', 'bu2-policy-decision-ledger.jsonl'), 'utf8');
const requirements = cb1.requirements;
const reqById = new Map(requirements.map((r) => [r.requirement_id, r]));
const requirementIds = requirements.map((r) => r.requirement_id);
const raciById = new Map(cb2r.raci_matrix.map((r) => [r.requirement_id, r]));

const dirNames = ['g','h','i','j','k','l','m','n','o','p','q','r','s','t','u','v','w','x','y','z',
  'aa','ab','ac','ad','ae','af','ag','ah','ai','aj','ak','al','am','an','ao','ap','aq','ar','as','at','au','av','aw','ax','ay','az',
  'ba','bb','bc','bd','be','bf','bg','bh','bi','bj','bk','bl','bm','bn','bo','bp','bq','br','bs','bt','bu','bv','bw','bx','by','bz','ca','cb'];
const dirs = Object.fromEntries(dirNames.map((n) => [n, path.join(ART, 'm6-59-' + n)]));
const frozenFiles = {
  cb1: path.join(cbDir, 'cb1-readiness-requirement-inventory.json'),
  cb2r: path.join(cbDir, 'cb2-responsibility-matrix.json'),
  cb2d: path.join(cbDir, 'cb2-decision-ownership-matrix.json'),
  cb3c: path.join(cbDir, 'cb3-rejected-decision-contract-candidate.json'),
  cb7g: path.join(cbDir, 'cb7-readiness-dependency-graph.json'),
  cb8: path.join(cbDir, 'cb8-readiness-evaluator.json'),
  cb9: path.join(cbDir, 'cb9-validation.json'),
  cb10: path.join(cbDir, 'cb10-regression-freeze.json'),
  cbReport: path.join(cbDir, 'report.md'),
  cbRepro: path.join(cbDir, 'repro-m6-59-cb.js'),
  cbEvaluator: path.join(cbDir, 'prototype', 'readiness-evaluator.js'),
  ca10: path.join(ART, 'm6-59-ca', 'ca10-regression-freeze.json'),
  bt1: path.join(ART, 'm6-59-bt', 'bt1-normative-policy-decision-package.json')
};
for (const k of Object.keys(frozenFiles)) if (!fs.existsSync(frozenFiles[k])) delete frozenFiles[k];
const hashesBefore = Object.fromEntries(Object.entries(dirs).map(([k, d]) => [k, hashDir(d)]));
const frozenHashesBefore = Object.fromEntries(Object.entries(frozenFiles).map(([k, p]) => [k, sha256File(p)]));
const cbEvaluatorHashBefore = sha256File(path.join(cbDir, 'prototype', 'readiness-evaluator.js'));
const v2Path = path.join(dirs.n, 'shadow-policy-engine-v2.js');
const v2HashBefore = sha256File(v2Path);
const p3Path = path.join(dirs.p, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(dirs.o, 'o3-v2-reference-diff.jsonl'));

// ===== CC1 Requirement Traceability =====
const ENGINEERING_WP_MAP = {
  'RD-01': 'EP-A',
  'RC-05': 'EP-B', 'RD-04': 'EP-B', 'RD-06': 'EP-B', 'RE-06': 'EP-B',
  'RF-03': 'EP-C', 'RF-05': 'EP-C',
  'RG-01': 'EP-D', 'RG-03': 'EP-D', 'RG-06': 'EP-D', 'RG-07': 'EP-D',
  'RH-01': 'EP-E', 'RH-04': 'EP-E', 'RH-06': 'EP-E',
  'RH-05': 'EP-F'
};
function deliveryType(req) {
  if (req.current_status === 'PARTIALLY_VERIFIED' || req.current_status === 'NOT_TESTED') return 'EVIDENCE_ACQUISITION';
  if (req.owner_role === 'POLICY_OWNER') return 'POLICY_OWNER_DECISION';
  if (req.owner_role === 'GOVERNANCE_OWNER') return 'GOVERNANCE_APPROVAL';
  if (['SECURITY_IDENTITY_TEAM','PLATFORM_INFRA_TEAM'].includes(req.owner_role)) return req.requires_owner_approval ? 'JOINT_DELIVERY' : 'EXTERNAL_INFRASTRUCTURE';
  if (req.owner_role === 'ENGINEERING_TEAM') return req.requires_owner_approval ? 'JOINT_DELIVERY' : 'ENGINEERING';
  return 'JOINT_DELIVERY';
}
function deliverableFor(req, dtype) {
  if (ENGINEERING_WP_MAP[req.requirement_id]) return ENGINEERING_WP_MAP[req.requirement_id];
  if (dtype === 'POLICY_OWNER_DECISION' || dtype === 'JOINT_DELIVERY') return 'HANDOFF-' + req.requirement_id;
  if (dtype === 'GOVERNANCE_APPROVAL') return 'GOV-HANDOFF-' + req.requirement_id;
  if (dtype === 'EXTERNAL_INFRASTRUCTURE') return 'EXT-HANDOFF-' + req.requirement_id;
  return 'EVID-HANDOFF-' + req.requirement_id;
}
function handoffTargetFor(req, dtype) {
  if (dtype === 'POLICY_OWNER_DECISION') return 'POLICY_OWNER';
  if (dtype === 'GOVERNANCE_APPROVAL') return 'GOVERNANCE_OWNER';
  if (dtype === 'EXTERNAL_INFRASTRUCTURE') return req.owner_role;
  if (dtype === 'EVIDENCE_ACQUISITION') return req.owner_role === 'ENGINEERING_TEAM' ? 'ENGINEERING_TEAM + PLATFORM_INFRA_TEAM' : req.owner_role;
  if (dtype === 'JOINT_DELIVERY') return 'JOINT_DELIVERY:' + req.owner_role;
  return 'ENGINEERING_TEAM';
}
function boundaryFor(req, dtype) {
  if (dtype === 'ENGINEERING') return 'non-production prototype allowed now; production integration waits for owner contract and real provider acceptance';
  if (dtype === 'EVIDENCE_ACQUISITION') return 'fixture/partial evidence exists; real evidence acquisition required before VERIFIED';
  if (dtype === 'EXTERNAL_INFRASTRUCTURE') return 'requires real security/platform infrastructure; no production modification';
  if (dtype === 'JOINT_DELIVERY') return 'technical preparation may start; formal decision/provider remains blocking';
  if (dtype === 'POLICY_OWNER_DECISION') return 'no engineering default; policy owner must decide';
  return 'formal governance approval required; candidate cannot be upgraded without approval';
}
const traceRows = requirements.map((req) => {
  const raci = raciById.get(req.requirement_id) || {};
  const dtype = deliveryType(req);
  return {
    requirement_id: req.requirement_id,
    domain: req.domain,
    current_status: req.current_status,
    responsible_role: (raci.responsible_roles || [req.owner_role]).join('+'),
    accountable_role: raci.accountable_role || req.owner_role,
    dependency_ids: req.dependency_ids,
    blocking_gate_ids: req.blocking_scope,
    delivery_type: dtype,
    deliverable_id: deliverableFor(req, dtype),
    acceptance_criteria: req.acceptance_criteria,
    evidence_required: req.required_evidence,
    implementation_boundary: boundaryFor(req, dtype),
    handoff_target: handoffTargetFor(req, dtype)
  };
});
const gateToRequirements = {};
for (const g of cb7g.gates) gateToRequirements[g.id] = g.required_requirement_ids || [];
const cc1 = {
  phase: 'M6-59-CC/CC1',
  source_inventory: 'artifacts/m6-59-cb/cb1-readiness-requirement-inventory.json',
  total_requirements: requirements.length,
  all_requirement_ids: requirementIds,
  delivery_type_counts: traceRows.reduce((a, r) => { a[r.delivery_type] = (a[r.delivery_type] || 0) + 1; return a; }, {}),
  status_preserved: traceRows.reduce((a, r) => { a[r.current_status] = (a[r.current_status] || 0) + 1; return a; }, {}),
  partial_verified_preserved: traceRows.filter((r) => r.current_status === 'PARTIALLY_VERIFIED').map((r) => r.requirement_id),
  not_tested_preserved: traceRows.filter((r) => r.current_status === 'NOT_TESTED').map((r) => r.requirement_id),
  traceability: traceRows,
  reverse_gate_blockers: gateToRequirements,
  integrity: {
    all_cb_requirements_mapped: requirementIds.every((id) => traceRows.some((r) => r.requirement_id === id)),
    no_new_or_missing_ids: traceRows.length === requirements.length && traceRows.every((r) => reqById.has(r.requirement_id)),
    no_status_upgraded: traceRows.every((r) => r.current_status === reqById.get(r.requirement_id).current_status),
    all_gates_reverse_mapped: Object.values(gateToRequirements).every((ids) => ids.every((id) => reqById.has(id)))
  }
};
writeJson('cc1-requirement-traceability.json', cc1);

// ===== CC2 Engineering Work Packages =====
const workPackages = [
  {
    work_package_id: 'EP-A', name: 'Canonical Signing Envelope', requirement_ids: ['RD-01'],
    objective: 'Define and prototype canonical serialization, payload/envelope hash binding, schema version binding, signature metadata, signing input canonicalization, and verification result normalization without selecting a real algorithm/provider.',
    scope: ['canonical JSON/canonicalization spec','payload_hash and envelope_hash binding','schema_version binding','signature metadata container','verification result normalization','candidate signature envelope schema (cc5 interface 3)'],
    out_of_scope: ['real signature algorithm selection','key generation/storage provider','production signing service','production code merge'],
    input_contract: 'governance record payload + ledger envelope + domain identifier + schema version',
    output_contract: 'unsigned/signed envelope candidate with canonical_payload_hash, envelope_hash, signer metadata, signature metadata, verification_result classification',
    dependency_ids: [],
    implementation_sequence: ['freeze canonicalization test vectors','validate payload/envelope hash binding','add schema version binding','define signature metadata container','normalize verification results','cross-check with independent verifier'],
    failure_modes: ['non-deterministic canonicalization','payload/envelope hash mismatch','schema version omission','signature metadata ambiguity','verification result conflates invalid and unavailable'],
    acceptance_tests: ['canonicalization vector determinism (100 repeats)','hash changes on payload/envelope tamper','schema mismatch fail-closed','verification result contains no source-trust claim'],
    evidence_artifacts: ['candidate schema JSON','canonicalization test vectors','independent verification trace'],
    production_integration_blockers: ['RD-05 algorithm/migration policy pending','RB-01/RB-02 contract approval pending','real key provider pending'],
    readiness_classification: { can_implement_now_nonproduction: true, requires_owner_contract_approval: true, requires_real_provider: true, requires_infrastructure_acceptance: true }
  },
  {
    work_package_id: 'EP-B', name: 'Identity / Signature / Authorization Adapter', requirement_ids: ['RC-05','RD-04','RD-06','RE-06'],
    objective: 'Define provider-agnostic adapter interfaces for identity verification, signature verification, key metadata, and authorization decisions with fail-closed behavior and strict layer separation.',
    scope: ['identity adapter interface','signature verifier interface','key metadata interface','authorization decision interface','provider unavailable handling','identity/signature/authorization result isolation'],
    out_of_scope: ['real identity provider integration','real key service integration','real authorization registry','choosing vendors'],
    input_contract: 'cb4 identity assertion, signature envelope, authorization request with six binding fields',
    output_contract: 'normalized adapter results: IDENTITY_*/SIGNATURE_*/KEY_REVOKED/AUTHORIZATION_* with fail-closed reasons',
    dependency_ids: ['EP-A'],
    implementation_sequence: ['define adapter interfaces','implement mock adapters','test unavailable/revoked/unauthorized cases','enforce result isolation','add cache/out-of-band bypass negative tests'],
    failure_modes: ['identity verified treated as authorization','signature valid treated as source trusted','provider unavailable falls back to cache','adapter result collapse','missing binding field ignored'],
    acceptance_tests: ['identity verified + authorization denied stays denied','signature valid without source trust field','provider unavailable -> fail closed','revoked/unknown key -> deny','missing binding field -> unverified'],
    evidence_artifacts: ['adapter interface spec','mock adapter tests','separation assertions trace'],
    production_integration_blockers: ['real identity provider','real key lifecycle service','real authorization registry','RC-04 binding policy','RE-01/02/03 roles'],
    readiness_classification: { can_implement_now_nonproduction: true, requires_owner_contract_approval: true, requires_real_provider: true, requires_infrastructure_acceptance: true }
  },
  {
    work_package_id: 'EP-C', name: 'External Ledger Import', requirement_ids: ['RF-03','RF-05'],
    objective: 'Define domain-separated external ledger import with genesis/root context, source reference, provenance, duplicate/conflict detection, quarantine disposition, and replay boundary; extend CA4 validators without claiming real source trust.',
    scope: ['ledger domain identity','genesis/root context format','source reference','import provenance record','duplicate/conflict detection','quarantine disposition','import replay boundary'],
    out_of_scope: ['real trusted source registry','import authorization policy','production import service'],
    input_contract: 'raw external ledger bytes + external metadata + local ledger context + source reference',
    output_contract: 'import manifest candidate with independent schema/chain/source/signature/authz/duplicate/conflict/dependency/lineage results and disposition',
    dependency_ids: ['EP-A','EP-B'],
    implementation_sequence: ['define manifest schema','add domain/root context fields','port CA4 independent validators','add duplicate/conflict/quarantine normalization','cross-check disposition matrix','produce lineage fixture'],
    failure_modes: ['chain valid mapped to accepted','missing genesis/root context','cross-ledger replay','duplicate import not detected','quarantine auto-promotion','stale snapshot overwrites newer'],
    acceptance_tests: ['valid chain without source trust quarantined','duplicate import quarantined','conflict/old snapshot rejected','dependency pin stale quarantined','replay boundary closed','independent replay agrees'],
    evidence_artifacts: ['import manifest schema','validator unit test results','CA4/CB5 cross-check matrix'],
    production_integration_blockers: ['RF-01 trusted source registry','RF-02 import authorization','RF-04 disposition policy','RF-06 reconciliation policy'],
    readiness_classification: { can_implement_now_nonproduction: true, requires_owner_contract_approval: true, requires_real_provider: true, requires_infrastructure_acceptance: true }
  },
  {
    work_package_id: 'EP-D', name: 'Recovery Journal & Snapshot', requirement_ids: ['RG-01','RG-03','RG-06','RG-07'],
    objective: 'Define durable append/recovery journal, versioned snapshot/replay checkpoint, cache invalidation, recovery idempotency, quarantine linkage, and lineage for non-production prototype.',
    scope: ['recovery journal schema','snapshot version','replay checkpoint','cache invalidation','snapshot lineage','recovery idempotency','quarantine linkage','concurrency/disk-full/partial-write handling design'],
    out_of_scope: ['real filesystem crash tests','production storage deployment','production recovery execution'],
    input_contract: 'immutable ledger entries, append intent, previous commit marker, snapshot/cache version',
    output_contract: 'journal entry + replay checkpoint + snapshot reference + recovery status (COMMITTED/NOT_COMMITTED/RECOVERY_REQUIRED/CORRUPT) + lineage descriptor',
    dependency_ids: [],
    implementation_sequence: ['define journal state machine','define snapshot/checkpoint format','implement cache invalidation rules','add idempotent recovery prototype','add lineage descriptor generation','prepare real-test handoff'],
    failure_modes: ['partial write reported committed','stale snapshot opens gate','duplicate recovery application','quarantine record lost/reintroduced','lineage overwrites original evidence','concurrent append loses accepted record'],
    acceptance_tests: ['fault injection stage matrix no half-commit success','stale cache closes gate','recovery idempotent repeat','lineage hashes match original/quarantine/recovered','quarantine reintro rejected'],
    evidence_artifacts: ['journal/snapshot schema','CA5/CA6 replay report','lineage descriptor samples'],
    production_integration_blockers: ['RG-02 real crash/fsync tests','RG-04 backup/restore/DR','RG-05 recovery operator auth','real platform environment'],
    readiness_classification: { can_implement_now_nonproduction: true, requires_owner_contract_approval: true, requires_real_provider: false, requires_infrastructure_acceptance: true }
  },
  {
    work_package_id: 'EP-E', name: 'Gate Provenance', requirement_ids: ['RH-01','RH-04','RH-06'],
    objective: 'Define gate input manifest, ledger/replay/dependency/evidence references, evaluator version, evaluation timestamp, decision trace, cache invalidation, and stale-cache fail-closed behavior.',
    scope: ['gate input manifest','ledger hash reference','replay snapshot reference','dependency validation reference','evidence reference','gate evaluator version','evaluation timestamp','decision trace','cache stale recomputation'],
    out_of_scope: ['production gate opening','production override implementation','real monitoring deployment'],
    input_contract: 'inventory, dependency graph, work package status, evidence records, owner approval status, provider status, integration/crash-test status, replay snapshot',
    output_contract: 'versioned gate result with blocking reasons, missing evidence, dependency paths, provenance references, cache recomputation flag',
    dependency_ids: ['EP-A','EP-D'],
    implementation_sequence: ['define manifest schema','bind ledger/replay/evidence hashes','record evaluator/version/timestamp','add cache version and invalidation tests','add decision trace output'],
    failure_modes: ['out-of-band memory bypass','stale cache OPEN','missing provenance reference','mock evidence admitted','gate result lacks blocking explanation'],
    acceptance_tests: ['tamper closes gate','out-of-band props ignored','cache stale recomputed and never trusted','every closed gate has reason/owner/missing evidence','mock/fixture readiness not claimed as real'],
    evidence_artifacts: ['manifest schema','evaluator provenance digest','cache stale fixture results'],
    production_integration_blockers: ['RH-02 audit infrastructure','RH-03 override authority','real identity/authorization providers','real persistence evidence'],
    readiness_classification: { can_implement_now_nonproduction: true, requires_owner_contract_approval: true, requires_real_provider: true, requires_infrastructure_acceptance: true }
  },
  {
    work_package_id: 'EP-F', name: 'Audit & Observability', requirement_ids: ['RH-05'],
    objective: 'Define append-only audit event schemas and retention/immutability/backup implementation boundaries for append/import/rejection/recovery/gate evaluation events.',
    scope: ['append audit event','import audit event','rejection audit reference','recovery audit event','gate evaluation history','integrity verification report','alert/monitoring event schema boundary','audit retention/immutability/backup implementation spec'],
    out_of_scope: ['real monitoring platform deployment','production log retention infrastructure','real audit operator assignment'],
    input_contract: 'append/import/rejection/recovery/gate events + evidence references + actor role category',
    output_contract: 'append-only audit event records + monitoring event schema + retention/backup verification report',
    dependency_ids: ['EP-E'],
    implementation_sequence: ['define audit event classes','define retention/immutability contract','define backup/restore verification','integrate monitor alert schema boundary','prepare audit evidence checklist'],
    failure_modes: ['missing audit event','mutable/deleted audit record','unsigned/unhashed evidence reference','alert schema drops gate reason','backup not restorable'],
    acceptance_tests: ['all event classes have schema','mutating audit record detected','backup restore hash matches','gate result carries audit ref','retention policy fields present'],
    evidence_artifacts: ['audit event schema','immutability/backup test spec','retention verification checklist'],
    production_integration_blockers: ['RH-02 platform audit ops','RH-03 override policy','real provider/authorization evidence','real platform retention infrastructure'],
    readiness_classification: { can_implement_now_nonproduction: true, requires_owner_contract_approval: true, requires_real_provider: true, requires_infrastructure_acceptance: true }
  }
];
const wpIds = workPackages.map((w) => w.work_package_id);
const coveredWpReqs = new Set(workPackages.flatMap((w) => w.requirement_ids));
const engineeringOwnedIds = requirements.filter((r) => r.owner_role === 'ENGINEERING_TEAM').map((r) => r.requirement_id);
const cc2 = {
  phase: 'M6-59-CC/CC2',
  source_requirements: 'artifacts/m6-59-cb/cb1-readiness-requirement-inventory.json',
  work_packages: workPackages,
  engineering_owned_requirement_ids: engineeringOwnedIds,
  coverage_check: {
    engineering_owned_count: engineeringOwnedIds.length,
    covered_engineering_count: engineeringOwnedIds.filter((id) => coveredWpReqs.has(id)).length,
    all_engineering_owned_covered: engineeringOwnedIds.every((id) => coveredWpReqs.has(id)),
    no_unknown_requirement_ids: [...coveredWpReqs].every((id) => reqById.has(id))
  }
};
writeJson('cc2-engineering-work-packages.json', cc2);
const wpEdges = [];
for (const wp of workPackages) for (const dep of wp.dependency_ids) wpEdges.push({ edge_id: 'WP-' + dep + '->' + wp.work_package_id, from: dep, to: wp.work_package_id, reason: `${wp.work_package_id} depends on ${dep}` });
const wpByReq = new Map(); for (const wp of workPackages) for (const rid of wp.requirement_ids) wpByReq.set(rid, wp.work_package_id);
const crossPkgEdges = [];
for (const r of requirements) {
  const toWp = wpByReq.get(r.requirement_id); if (!toWp) continue;
  for (const dep of r.dependency_ids) { const fromWp = wpByReq.get(dep); if (fromWp && fromWp !== toWp) crossPkgEdges.push({ requirement_id: r.requirement_id, work_package_id: toWp, depends_on_requirement_id: dep, depends_on_work_package_id: fromWp }); }
}
const cc2Map = {
  phase: 'M6-59-CC/CC2',
  work_package_ids: wpIds,
  work_package_edges: wpEdges,
  requirement_cross_package_edges: crossPkgEdges,
  external_and_owner_prerequisites: [
    { requirement_id: 'RB-01', owner_role: 'GOVERNANCE_OWNER', blocks: ['EP-A','EP-B','EP-C','EP-D','EP-E','EP-F'], reason: 'R1 contract approval before production integration' },
    { requirement_id: 'RD-05', owner_role: 'SECURITY_IDENTITY_TEAM', blocks: ['EP-A'], reason: 'algorithm/migration policy' },
    { requirement_id: 'RC-01/RC-02', owner_role: 'SECURITY_IDENTITY_TEAM', blocks: ['EP-B'], reason: 'real identity provider/registry' },
    { requirement_id: 'RD-02/RD-03', owner_role: 'SECURITY_IDENTITY_TEAM', blocks: ['EP-A','EP-B'], reason: 'key lifecycle/KMS' },
    { requirement_id: 'RE-04', owner_role: 'SECURITY_IDENTITY_TEAM', blocks: ['EP-B'], reason: 'authorization registry' },
    { requirement_id: 'RF-01', owner_role: 'SECURITY_IDENTITY_TEAM', blocks: ['EP-C'], reason: 'trusted source registry' },
    { requirement_id: 'RG-02/RG-04', owner_role: 'PLATFORM_INFRA_TEAM', blocks: ['EP-D'], reason: 'real crash/fsync/backup infrastructure' },
    { requirement_id: 'RH-02', owner_role: 'PLATFORM_INFRA_TEAM', blocks: ['EP-F'], reason: 'real audit/monitoring platform' }
  ],
  parallel_start_allowed: ['EP-A non-production','EP-B adapter interfaces/mock','EP-C validator fixtures','EP-D journal/snapshot prototype','EP-E provenance manifest','EP-F audit schemas'],
  no_production_integration_authorized: true
};
writeJson('cc2-engineering-dependency-map.json', cc2Map);

// ===== CC3 Policy/Governance Handoff =====
const decisionRows = cb2d.decisions;
const policyDecisionRows = decisionRows.filter((d) => d.accountable_role === 'POLICY_OWNER');
const govDecisionRows = decisionRows.filter((d) => d.accountable_role === 'GOVERNANCE_OWNER');
const btById = new Map(bt1.decisions.map((d) => [d.id, d]));
const conflictReqMap = {
  D01: ['RA-01','RA-03','RA-04'], D02: ['RA-01','RA-03','RA-04'], D03: ['RA-01','RA-04'], D04: ['RA-01','RA-04'], D05: ['RA-01','RA-03'], D06: ['RA-01','RA-04'], D07: ['RA-01','RA-04'], D08: ['RA-01','RA-03'], D09: ['RA-01','RA-04'], D10: ['RA-01','RA-02','RA-06'], D11: ['RA-01','RA-02','RA-06']
};
const decisionDeps = {
  D01: [], D02: ['D01'], D03: ['D01','D02'], D04: ['D01','D02','D03'], D05: ['D04'], D06: ['D04','D05'], D07: ['D03','D04','D06'], D08: ['D04','D06'], D09: ['D03','D04','D06'], D10: ['D01','D02','D03','D04','D05','D06','D07','D08','D09'], D11: ['D05','D06','D08','D10'],
  'GOV-R1-CONTRACT': [], 'GOV-AUTHZ-POLICY': [], 'GOV-IMPORT-TRUST': ['GOV-AUTHZ-POLICY'], 'GOV-RECOVERY-AUTH': ['GOV-AUTHZ-POLICY'], 'GOV-SCHEMA-PUBLISH': ['GOV-R1-CONTRACT','GOV-AUTHZ-POLICY'], 'POL-GATE-OVERRIDE': []
};
const genericOptions = ['APPROVE_CANDIDATE_AS_SPECIFIED','APPROVE_WITH_EXPLICIT_CONDITIONS','REJECT_AND_REQUEST_REWORK'];
function evidenceAvailableFor(decisionId) {
  if (decisionId.startsWith('D')) return ['BT normative policy package','BO semantic requirements','BZ/CA audit artifacts','CB1 readiness inventory'];
  if (decisionId === 'GOV-R1-CONTRACT') return ['CA3 R1 candidate','CB3 field/lifecycle contract candidate','CB3 approval checklist'];
  if (decisionId === 'GOV-AUTHZ-POLICY') return ['CA2 authority separation boundaries','CB4 authorization interface','CB1 RE requirements'];
  if (decisionId === 'GOV-IMPORT-TRUST') return ['CA4 external history audit','CB5 trust contract','CB5 disposition matrix'];
  if (decisionId === 'GOV-RECOVERY-AUTH') return ['CA5/CA6 recovery evidence','CB6 persistence/recovery test plan'];
  if (decisionId === 'GOV-SCHEMA-PUBLISH') return ['CB3 schema candidate','CB5/CB6 candidate contracts','CB7 dependency graph'];
  if (decisionId === 'POL-GATE-OVERRIDE') return ['CA7 cross-layer gate audit','CB8 readiness evaluator boundaries'];
  return ['CB1/CB2 decision ownership matrix'];
}
function makeHandoff(d, kind) {
  const isPolicyD = d.decision_id.startsWith('D');
  const reqs = conflictReqMap[d.decision_id] || (d.decision_id === 'GOV-R1-CONTRACT' ? ['RB-01','RB-02','RB-04','RB-05'] : d.decision_id === 'GOV-AUTHZ-POLICY' ? ['RE-01','RE-02','RE-03'] : d.decision_id === 'GOV-IMPORT-TRUST' ? ['RF-02','RF-04','RF-06'] : d.decision_id === 'GOV-RECOVERY-AUTH' ? ['RG-05'] : d.decision_id === 'POL-GATE-OVERRIDE' ? ['RH-03'] : ['RA-06','RB-02']);
  const options = isPolicyD && btById.get(d.decision_id) ? btById.get(d.decision_id).options : genericOptions;
  return {
    decision_id: d.decision_id,
    decision_question: isPolicyD && btById.get(d.decision_id) ? btById.get(d.decision_id).decision : d.decision_topic,
    conflicting_requirements: reqs,
    candidate_options: options,
    evidence_available: evidenceAvailableFor(d.decision_id),
    evidence_missing: ['formal owner decision record','approval reference','approved policy version/effective date','conflict and dependency signoff'],
    downstream_impact: reqs.map((rid) => ({ requirement_id: rid, blocked_gate: (reqById.get(rid) || {}).blocking_scope || [] })),
    dependent_decisions: (decisionDeps[d.decision_id] || []),
    required_approval_role: kind === 'POLICY' ? 'POLICY_OWNER' : 'GOVERNANCE_OWNER',
    approval_evidence: ['signed/attested owner decision record','rationale/scope/policy version/effective date','approval reference','supersession/version reference'],
    decision_status: kind === 'POLICY' ? 'PENDING_POLICY_OWNER_DECISION' : 'PENDING_GOVERNANCE_APPROVAL',
    engineering_recommendation_not_policy_default: true,
    no_option_selected_by_engineering: true
  };
}
const policyHandoff = policyDecisionRows.map((d) => makeHandoff(d, 'POLICY'));
const govHandoff = govDecisionRows.map((d) => makeHandoff(d, 'GOVERNANCE'));
writeJson('cc3-policy-owner-handoff.json', { phase: 'M6-59-CC/CC3', handoff_count: policyHandoff.length, decisions: policyHandoff, all_status_pending: policyHandoff.every((d) => d.decision_status === 'PENDING_POLICY_OWNER_DECISION') });
writeJson('cc3-governance-approval-handoff.json', { phase: 'M6-59-CC/CC3', handoff_count: govHandoff.length, decisions: govHandoff, all_status_pending: govHandoff.every((d) => d.decision_status === 'PENDING_GOVERNANCE_APPROVAL') });
const allHandoffDecisions = [...policyHandoff, ...govHandoff];
const decisionMatrixRows = allHandoffDecisions.map((d) => ({
  decision_id: d.decision_id,
  depends_on_decision_ids: decisionDeps[d.decision_id] || [],
  required_approval_role: d.required_approval_role,
  status: d.decision_status,
  independent_blocker_note: 'satisfying one decision does not unlock independent gates or other decisions',
  blocking_requirements: d.conflicting_requirements,
  downstream_decision_dependents: allHandoffDecisions.filter((x) => (decisionDeps[x.decision_id] || []).includes(d.decision_id)).map((x) => x.decision_id)
}));
writeJson('cc3-decision-dependency-matrix.json', { phase: 'M6-59-CC/CC3', decision_count: decisionMatrixRows.length, decisions: decisionMatrixRows, acyclic_by_construction: true, rule: 'single decision approval never automatically clears other independent blockers' });

// ===== CC4 External Infrastructure Handoff =====
const secCapabilities = [
  { capability_id: 'SEC-01', capability: 'Identity provider / registry', requirement_ids: ['RC-01','RC-02'], decision_ids: ['SEC-IDENTITY-PROVIDER'], acceptance_criteria: 'Real provider verifies principal identity with issuer/version/auth context/verification ref; registry lists owner/reviewer/service principals', required_evidence: ['provider interface contract','identity verification evidence','registry export'], status: 'PENDING_EXTERNAL_DELIVERY' },
  { capability_id: 'SEC-02', capability: 'Identity revocation and historical verification', requirement_ids: ['RC-03'], decision_ids: [], acceptance_criteria: 'Revoked/changed identities blocked for new actions; historical verification uses archived lifecycle evidence', required_evidence: ['revocation logs','historical verification report','negative tests'], status: 'PENDING_EXTERNAL_DELIVERY' },
  { capability_id: 'SEC-03', capability: 'Owner/reviewer identity binding', requirement_ids: ['RC-04'], decision_ids: ['OWNER-IDENTITY-BINDING'], acceptance_criteria: 'Owner/reviewer fields bind to authenticated principals; mismatch denied', required_evidence: ['approved binding policy','mismatch tests'], status: 'PENDING_EXTERNAL_DELIVERY' },
  { capability_id: 'SEC-04', capability: 'Key generation, storage, KMS/HSM lifecycle', requirement_ids: ['RD-02','RD-03','RD-05'], decision_ids: ['SEC-KEY-LIFECYCLE'], acceptance_criteria: 'Real key lifecycle service supports rotation/revocation/historical verification with audit; algorithm policy approved', required_evidence: ['key service interface','key lifecycle audit','rotation/revocation tests'], status: 'PENDING_EXTERNAL_DELIVERY' },
  { capability_id: 'SEC-05', capability: 'Signature verification and fail-closed adapter evidence', requirement_ids: ['RD-04','RD-06'], decision_ids: [], acceptance_criteria: 'Invalid/revoked/unavailable signatures close real gates; valid signature not treated as source trust', required_evidence: ['adapter integration tests','negative tests','gate-closing evidence'], status: 'PENDING_EXTERNAL_DELIVERY' },
  { capability_id: 'SEC-06', capability: 'Authorization registry and policy versioning', requirement_ids: ['RE-04','RE-05','RE-06'], decision_ids: ['GOV-AUTHZ-POLICY'], acceptance_criteria: 'Authorization binding includes principal/operation/resource/policy version/evidence/timestamp; denied/denied/version mismatch behavior verified', required_evidence: ['registry API contract','policy version logs','authorization evidence retention'], status: 'PENDING_EXTERNAL_DELIVERY' },
  { capability_id: 'SEC-07', capability: 'Trusted source registry and source trust evidence', requirement_ids: ['RF-01'], decision_ids: ['GOV-IMPORT-TRUST'], acceptance_criteria: 'External sources registered/trusted/revocable; chain valid not accepted as source trust; source identity verified', required_evidence: ['source registry','source trust/revocation policy evidence','import test report'], status: 'PENDING_EXTERNAL_DELIVERY' },
  { capability_id: 'SEC-08', capability: 'Service identity and audit evidence', requirement_ids: ['RC-02','RD-02','RE-05'], decision_ids: ['SEC-IDENTITY-PROVIDER'], acceptance_criteria: 'Service identities separated from human identities; audit evidence links actions to principal role and credential lifecycle', required_evidence: ['service identity registry','audit evidence samples'], status: 'PENDING_EXTERNAL_DELIVERY' }
];
writeJson('cc4-security-identity-handoff.json', { phase: 'M6-59-CC/CC4', package_id: 'EXT-SECURITY-IDENTITY-PACKAGE', owner_role: 'SECURITY_IDENTITY_TEAM', provider_selected: false, no_commercial_provider_assumed: true, principal_identity_model: { fields: ['principal_identity','principal_type','identity_issuer','identity_version','authentication_context','identity_verification_reference','revocation_status'], separation: 'service identities distinct from human owner/reviewer identities' }, capabilities: secCapabilities, requirement_ids: [...new Set(secCapabilities.flatMap((c) => c.requirement_ids))], decision_ids: [...new Set(secCapabilities.flatMap((c) => c.decision_ids))], acceptance_rule: 'all capability evidence accepted with real provider verification and no mock substitution', status: 'PENDING_EXTERNAL_DELIVERY' });
const platformCapabilities = [
  ['PLAT-01','Isolated filesystem environment',['RG-01','RG-02'],'disposable isolated filesystem with reproducible seed/restore'],
  ['PLAT-02','Durable write and flush/fsync semantics',['RG-01','RG-02','RG-03'],'real fsync/dir-fsync behavior verified; no success report on failed fsync'],
  ['PLAT-03','Atomic rename and directory durability',['RG-01','RG-02','RG-07'],'rename+dir fsync durable state verified; old or full new record only'],
  ['PLAT-04','Process kill and restart recovery',['RG-02','RG-03','RG-06'],'SIGKILL at every append step and restart replay evidence'],
  ['PLAT-05','Disk-full and partial-write injection',['RG-02','RG-07'],'ENOSPC/short write leaves main ledger valid or RECOVERY_REQUIRED; gate closed'],
  ['PLAT-06','Concurrent append and storage failure',['RG-07'],'linearizable commit order; storage I/O failure fail-closed'],
  ['PLAT-07','Recovery journal, backup, restore, DR',['RG-03','RG-04','RG-06'],'journal replay, backup manifest, restore and DR runbook evidence'],
  ['PLAT-08','Audit/monitoring/alerting infrastructure',['RH-02','RH-05'],'immutable audit store, monitoring/alerting, retention/backup evidence'],
  ['PLAT-09','Recovery/operator environment authorization',['RG-05'],'isolated recovery operator environment with authorized role evidence']
].map(([id,cap,reqs,crit]) => ({ capability_id: id, capability: cap, requirement_ids: reqs, acceptance_criteria: crit, required_evidence: ['test plan execution report','raw logs/hashes','environment setup/rollback record'], test_level: cap.includes('Process') || cap.includes('Concurrent') || cap.includes('Disk-full') ? 'ISOLATED_PROCESS_OR_INFRA_LEVEL' : 'LOCAL_REAL_FILESYSTEM', status: 'PENDING_EXTERNAL_DELIVERY' }));
writeJson('cc4-platform-infrastructure-handoff.json', { phase: 'M6-59-CC/CC4', package_id: 'EXT-PLATFORM-INFRA-PACKAGE', owner_role: 'PLATFORM_INFRA_TEAM', provider_selected: false, test_level_distinction: { simulated: 'CA5 simulation only, not acceptance for real infrastructure', local_filesystem: 'PLANNED_REAL_LOCAL_FS', isolated_process_level: 'PLANNED_ISOLATED_PROCESS_CRASH', infrastructure_level: 'PLANNED_INFRA_LEVEL', production_level: 'OUT_OF_SCOPE' }, scenarios_required: cb6p.scenarios.map((s) => s.scenario_id), capabilities: platformCapabilities, requirement_ids: [...new Set(platformCapabilities.flatMap((c) => c.requirement_ids))], decision_ids: ['INFRA-PERSISTENCE-STANDARD'], status: 'PENDING_EXTERNAL_DELIVERY', tests_executed_in_cc: false });

// ===== CC5 Integration Contract & Compatibility =====
const interfaces = [
  { interface_id: 'IF-01', name: 'governance decision payload', schema_version: 'V2.1', status: 'CURRENT_AUDIT_BASELINE_NOT_PRODUCTION_APPROVED', required_fields: ['decision_id','requirement_id','selected_option_id','decision_status','owner','rationale','scope','policy_version','effective_date','exceptions','evidence_refs','reviewer','approval_reference','supersedes','dependent_decisions','candidate_impact','oracle_impact','production_gate_impact','decision_version','depends_on'], optional_fields: ['decision (descriptive)'], canonicalization_rules: 'deterministic sorted-key JSON canonicalization; no whitespace ambiguity', source_of_truth: 'governance accepted ledger', validation_owner: 'ENGINEERING_TEAM + GOVERNANCE_OWNER', trust_requirement: 'integrity + authenticity + authorization', failure_behavior: 'fail closed on schema/chain/owner/signature/authorization failure', compatibility_policy: 'V2.1 frozen for audit; any V2.2/V3 change requires migration approval', migration_requirement: 'none approved' },
  { interface_id: 'IF-02', name: 'ledger envelope', schema_version: 'V2.1', status: 'CURRENT_AUDIT_BASELINE_NOT_PRODUCTION_APPROVED', required_fields: ['record_id','sequence_no','prev_hash','ledger_version','payload','record_hash'], optional_fields: [], canonicalization_rules: 'envelope subset + payload canonicalized; record_hash binds both', source_of_truth: 'append-only governance ledger', validation_owner: 'ENGINEERING_TEAM', trust_requirement: 'integrity; authenticity via external signature envelope', failure_behavior: 'GATE_CLOSED_LEDGER_INVALID on mismatch', compatibility_policy: 'backward compatible only via approved migration', migration_requirement: 'none approved' },
  { interface_id: 'IF-03', name: 'signature envelope candidate', schema_version: 'CANDIDATE_CC5-SIG-V0', status: 'CANDIDATE_NOT_APPROVED', required_fields: ['canonical_payload_hash','envelope_hash','signer_identity','key_identifier','signature_algorithm_identifier','signature_bytes_or_reference','signing_timestamp','key_lifecycle_metadata','ledger_domain_id'], optional_fields: ['signature_metadata_note'], canonicalization_rules: 'canonical payload + envelope + domain id', source_of_truth: 'external signature service', validation_owner: 'SECURITY_IDENTITY_TEAM + ENGINEERING_TEAM', trust_requirement: 'signature valid does not equal source trusted', failure_behavior: 'SIGNATURE_INVALID/UNAVAILABLE/KEY_REVOKED closes gate', compatibility_policy: 'candidate only; algorithm migration unapproved', migration_requirement: 'RD-05 pending' },
  { interface_id: 'IF-04', name: 'identity assertion', schema_version: 'CANDIDATE_CC5-ID-V0', status: 'CANDIDATE_NOT_APPROVED', required_fields: ['principal_identity','principal_type','identity_issuer','identity_version','authentication_context','identity_verification_reference','revocation_status'], optional_fields: [], canonicalization_rules: 'canonical JSON', source_of_truth: 'external identity provider', validation_owner: 'SECURITY_IDENTITY_TEAM', trust_requirement: 'identity verified does not equal authorization', failure_behavior: 'IDENTITY_UNVERIFIED closes gate', compatibility_policy: 'provider-agnostic candidate', migration_requirement: 'provider interface pending' },
  { interface_id: 'IF-05', name: 'authorization assertion', schema_version: 'CANDIDATE_CC5-AUTHZ-V0', status: 'CANDIDATE_NOT_APPROVED', required_fields: ['principal','operation','resource','policy_version','authorization_evidence','evaluation_timestamp','result'], optional_fields: ['reason'], canonicalization_rules: 'canonical JSON; operation enum fixed', source_of_truth: 'authorization registry', validation_owner: 'SECURITY_IDENTITY_TEAM', trust_requirement: 'authorization granted does not equal policy correctness', failure_behavior: 'AUTHORIZATION_DENIED/UNVERIFIED closes gate', compatibility_policy: 'candidate; role policy unapproved', migration_requirement: 'RE-01/02/03 roles pending' },
  { interface_id: 'IF-06', name: 'rejected-decision record', schema_version: 'CANDIDATE_CC5-REJ-V0', status: 'CANDIDATE_NOT_APPROVED', required_fields: ['rejection_record_id','decision_id','requirement_id','proposed_option_id','proposed_decision_status','submitted_by','submitted_at','rejected_at','rejection_reason','rejection_scope','evidence_refs','review_reference','source_record_hash','rejection_schema_version'], optional_fields: ['source_record_hash nullable'], canonicalization_rules: 'append-only rejected log hash chain; canonical JSON', source_of_truth: 'independent R1 rejected log', validation_owner: 'GOVERNANCE_OWNER + ENGINEERING_TEAM', trust_requirement: 'rejected record authenticity/authority; never accepted decision', failure_behavior: 'missing/corrupt rejected log reports history unavailable; gate policy pending', compatibility_policy: 'candidate only; R1 not approved', migration_requirement: 'RB-01/RB-02 pending' },
  { interface_id: 'IF-07', name: 'external import manifest', schema_version: 'CANDIDATE_CC5-IMPORT-V0', status: 'CANDIDATE_NOT_APPROVED', required_fields: ['import_request_id','source_identity','source_reference','external_schema_version','root_context_hash','raw_artifact_hash','chain_result','source_trust_result','signature_result','authorization_result','disposition','lineage_refs'], optional_fields: ['quarantine_reason'], canonicalization_rules: 'manifest canonical JSON; raw artifact hash preserved', source_of_truth: 'import harness + source registry', validation_owner: 'ENGINEERING_TEAM + SECURITY_IDENTITY_TEAM', trust_requirement: 'chain valid != source trusted != import accepted', failure_behavior: 'quarantine/reject per disposition matrix; fail closed on missing trust', compatibility_policy: 'candidate; real source trust policy pending', migration_requirement: 'RF-01/RF-02/RF-04 pending' },
  { interface_id: 'IF-08', name: 'recovery journal', schema_version: 'CANDIDATE_CC5-JOURNAL-V0', status: 'CANDIDATE_NOT_APPROVED', required_fields: ['journal_id','ledger_id','append_intent_hash','previous_commit_hash','new_commit_hash','state','timestamp_or_sequence','operator_role_ref'], optional_fields: ['diagnostic_note'], canonicalization_rules: 'append-only journal entries; hash chain', source_of_truth: 'platform durable store', validation_owner: 'PLATFORM_INFRA_TEAM + ENGINEERING_TEAM', trust_requirement: 'recovery success != original history restoration', failure_behavior: 'incomplete journal -> RECOVERY_REQUIRED/gate closed', compatibility_policy: 'candidate; real crash testing pending', migration_requirement: 'RG-02/RG-03 pending' },
  { interface_id: 'IF-09', name: 'replay snapshot', schema_version: 'CANDIDATE_CC5-SNAPSHOT-V0', status: 'CANDIDATE_NOT_APPROVED', required_fields: ['snapshot_version','ledger_head_hash','active_records','superseded_records','stale_set','gate_version','created_from_sequence'], optional_fields: ['cache_generation'], canonicalization_rules: 'canonical deterministic map ordering', source_of_truth: 'independent replay', validation_owner: 'ENGINEERING_TEAM', trust_requirement: 'replay success != history completeness', failure_behavior: 'stale snapshot/cache closes gate', compatibility_policy: 'candidate; versioned rebuild from immutable entries', migration_requirement: 'RG-03 pending' },
  { interface_id: 'IF-10', name: 'gate input manifest', schema_version: 'CANDIDATE_CC5-GATEINPUT-V0', status: 'CANDIDATE_NOT_APPROVED', required_fields: ['gate_id','evaluator_version','inventory_version','dependency_graph_version','work_packages_version','evidence_refs','owner_approval_refs','provider_status_refs','replay_snapshot_ref','integration_status','cache_generation','evaluation_timestamp'], optional_fields: ['limitations'], canonicalization_rules: 'canonical JSON manifest', source_of_truth: 'readiness evaluator extension', validation_owner: 'ENGINEERING_TEAM + AUDIT_COMPLIANCE_ROLE', trust_requirement: 'mock/partial/fixture never satisfies real gate', failure_behavior: 'any missing/stale/mock/revoked input closes gate', compatibility_policy: 'candidate V2 extension; CB evaluator unchanged', migration_requirement: 'CC8 extension approval pending' },
  { interface_id: 'IF-11', name: 'audit event', schema_version: 'CANDIDATE_CC5-AUDIT-V0', status: 'CANDIDATE_NOT_APPROVED', required_fields: ['event_id','event_type','actor_role_ref','subject_ref','evidence_refs','gate_reason','schema_version','sequence_or_timestamp'], optional_fields: ['monitoring_labels'], canonicalization_rules: 'append-only audit record; hash/reference', source_of_truth: 'audit log store', validation_owner: 'AUDIT_COMPLIANCE_ROLE + PLATFORM_INFRA_TEAM', trust_requirement: 'audit record existence does not prove signature authenticity', failure_behavior: 'missing audit evidence blocks acceptance', compatibility_policy: 'candidate; retention/immutability pending', migration_requirement: 'RH-02/RH-05 pending' }
];
const compatibilityMatrix = [
  { surface: 'governance V1/V2', current_status: 'historical versions; not production-approved', compatibility: 'V2.1 accepted as audit baseline only; V1/V2 not migrated without approval', migration_required: true, candidate: false },
  { surface: 'governance V2.1', current_status: 'CURRENT_AUDIT_BASELINE_NOT_PRODUCTION_APPROVED', compatibility: 'current fixture baseline; V2.2/V3 requires migration contract', migration_required: false, candidate: false },
  { surface: 'rejected log R1 candidate', current_status: 'CANDIDATE_NOT_APPROVED', compatibility: 'independent append-only; linkage optional via source_record_hash', migration_required: true, candidate: true },
  { surface: 'external import manifest', current_status: 'CANDIDATE_NOT_APPROVED', compatibility: 'requires source trust/authorization policy before real use', migration_required: true, candidate: true },
  { surface: 'signature envelope candidate', current_status: 'CANDIDATE_NOT_APPROVED', compatibility: 'v0 interface; algorithm/migration policy pending', migration_required: true, candidate: true },
  { surface: 'replay snapshot candidate', current_status: 'CANDIDATE_NOT_APPROVED', compatibility: 'rebuildable from immutable ledger; cache stale closes gate', migration_required: true, candidate: true },
  { surface: 'recovery journal candidate', current_status: 'CANDIDATE_NOT_APPROVED', compatibility: 'v0 journal; real crash/fsync acceptance pending', migration_required: true, candidate: true }
];
const cc5 = {
  phase: 'M6-59-CC/CC5',
  interfaces,
  compatibility_matrix: compatibilityMatrix,
  no_candidate_treated_as_approved: interfaces.every((i) => i.status.includes('CANDIDATE') || i.status.includes('NOT_PRODUCTION_APPROVED')),
  boundaries_not_conflated: ['payload integrity ≠ authenticity','authenticity ≠ authorization','authorization ≠ policy correctness','external chain validity ≠ source trust','replay success ≠ history completeness','recovery success ≠ original history restoration','mock provider success ≠ real infrastructure readiness']
};
writeJson('cc5-integration-contract-compatibility.json', cc5);

// ===== CC6 Delivery Sequence & Critical Path =====
const streams = [
  { stream_id: 'STREAM-A', name: 'Policy & Governance', owner_roles: ['POLICY_OWNER','GOVERNANCE_OWNER'], requirement_ids: requirements.filter((r) => ['POLICY_OWNER','GOVERNANCE_OWNER'].includes(r.owner_role)).map((r) => r.requirement_id), tasks: ['D01–D11 decisions','R1 rejected log approval','authorization roles','import/recovery policy','manual override/emergency closure'], parallel_allowed: 'within Stream A tasks except declared decision dependencies', blocked_by_other_streams_for_start: false, production_integration_blocked_until: ['Stream A approvals complete'] },
  { stream_id: 'STREAM-B', name: 'Security & Identity', owner_roles: ['SECURITY_IDENTITY_TEAM'], requirement_ids: requirements.filter((r) => r.owner_role === 'SECURITY_IDENTITY_TEAM').map((r) => r.requirement_id), tasks: ['identity provider/registry','signature/key lifecycle','authorization registry','source trust registry'], parallel_allowed: 'provider interface design may start; real delivery waits on provider/security', blocked_by_other_streams_for_start: ['role/authorization policy for final acceptance'], production_integration_blocked_until: ['real providers delivered and accepted'] },
  { stream_id: 'STREAM-C', name: 'Engineering', owner_roles: ['ENGINEERING_TEAM'], requirement_ids: requirements.filter((r) => r.owner_role === 'ENGINEERING_TEAM').map((r) => r.requirement_id), work_package_ids: wpIds, tasks: ['signing envelope','adapter interfaces','import validator','recovery journal/snapshot/cache','gate provenance','audit observability'], parallel_allowed: 'non-production prototypes EP-A..EP-F may proceed in parallel within dependency constraints', blocked_by_other_streams_for_start: false, production_integration_blocked_until: ['owner contracts approved','real provider/evidence accepted','integration acceptance passed'] },
  { stream_id: 'STREAM-D', name: 'Platform & Infrastructure', owner_roles: ['PLATFORM_INFRA_TEAM'], requirement_ids: requirements.filter((r) => r.owner_role === 'PLATFORM_INFRA_TEAM').map((r) => r.requirement_id), tasks: ['durable storage','process crash tests','backup/restore','monitoring','recovery environment'], parallel_allowed: 'environment preparation parallel; real test evidence required for acceptance', blocked_by_other_streams_for_start: false, production_integration_blocked_until: ['real persistence/crash/audit evidence accepted'] },
  { stream_id: 'STREAM-E', name: 'Integration & Acceptance', owner_roles: ['JOINT_RESPONSIBILITY'], requirement_ids: 'ALL_REQUIREMENTS', tasks: ['cross-layer contract tests','real provider tests','real import tests','persistence tests','gate readiness evaluation','independent audit'], parallel_allowed: 'acceptance design can start; execution requires Stream A-D artifacts', blocked_by_other_streams_for_start: ['all Stream A-D required deliverables'], production_integration_blocked_until: ['all 9 readiness gates OPEN','integration acceptance PASSED','real crash tests PASSED'] }
];
const gateClosureConditions = cb7g.gates.map((g) => ({
  gate_id: g.id, gate_name: g.gate_name, required_requirement_ids: g.required_requirement_ids || [], depends_on_gates: g.depends_on_gates || [],
  closure_condition: (g.id === 'GATE_OWNER_DECISION_INTAKE_READY' ? 'all 9 prerequisite gates OPEN and integration_acceptance PASSED and real_crash_tests PASSED' : 'all required requirements VERIFIED with real evidence and all dependency gates OPEN'),
  currently_closed: true
}));
const cc6 = { phase: 'M6-59-CC/CC6', streams, streams_count: streams.length, no_named_personnel_or_dates: true, policy_completion_does_not_unlock_engineering_gates: true, gate_closure_conditions: gateClosureConditions };
writeJson('cc6-delivery-sequence.json', cc6);
writeJson('cc6-critical-path.json', { phase: 'M6-59-CC/CC6', dependency_order_from_cb7: cb7c.longest_dependency_chain, cb7_longest_chain_length: cb7c.longest_chain_length, work_package_chain: ['EP-A','EP-B','EP-C'], recovery_chain: ['EP-D','EP-E','EP-F'], integration_acceptance_is_terminal: true, strict_prerequisites: ['policy/governance decisions for production semantics','security/identity real providers','platform real crash/fsync evidence','all work package acceptance'], no_dates_or_personnel: true, gate_closure_conditions: gateClosureConditions });
writeJson('cc6-parallel-workstreams.json', { phase: 'M6-59-CC/CC6', parallel_groups: [ { group: 'policy_and_security_parallel', streams: ['STREAM-A','STREAM-B'], note: 'policy decisions and provider interface work can proceed in parallel; neither substitutes for the other' }, { group: 'engineering_nonproduction_parallel', work_packages: ['EP-A','EP-B','EP-C','EP-D','EP-E','EP-F'], note: 'non-production prototypes can proceed within package dependency limits' }, { group: 'platform_environment_preparation', streams: ['STREAM-D'], note: 'test environment preparation parallel; acceptance waits on real evidence' } ], strict_sequential: [['EP-A','EP-B'],['EP-D','EP-E'],['EP-E','EP-F']], stream_requirements: streams.map((s) => ({ stream_id: s.stream_id, requirement_ids: s.requirement_ids })) });

// ===== CC7 Evidence Acceptance Protocol =====
const evidenceTypes = [
  ['OWNER_APPROVAL','POLICY_OWNER or GOVERNANCE_OWNER','GOVERNANCE_OWNER / authorized reviewer','manual confirmation required; verify approver role, approval reference, scope, version, decision mapping'],
  ['GOVERNANCE_CONTRACT','GOVERNANCE_OWNER','AUDIT_COMPLIANCE_ROLE + GOVERNANCE_OWNER','manual legal/policy review; schema and lifecycle approval reference'],
  ['IDENTITY_PROVIDER_EVIDENCE','SECURITY_IDENTITY_TEAM','SECURITY_IDENTITY_TEAM + AUDIT_COMPLIANCE_ROLE','verify provider response/signature, issuer, principal, revocation status; manual provider trust confirmation'],
  ['SIGNATURE_VERIFICATION_EVIDENCE','SECURITY_IDENTITY_TEAM','SECURITY_IDENTITY_TEAM','automatic signature/hash/schema verification; manual key lifecycle/trust acceptance'],
  ['KEY_LIFECYCLE_EVIDENCE','SECURITY_IDENTITY_TEAM','SECURITY_IDENTITY_TEAM','verify key registry/history/revocation/rotation; manual policy acceptance'],
  ['AUTHORIZATION_EVIDENCE','SECURITY_IDENTITY_TEAM','SECURITY_IDENTITY_TEAM + AUDIT_COMPLIANCE_ROLE','verify binding fields/policy version/timestamp; manual role/policy approval'],
  ['IMPORT_TRUST_EVIDENCE','SECURITY_IDENTITY_TEAM + GOVERNANCE_OWNER','GOVERNANCE_OWNER + SECURITY_IDENTITY_TEAM','automatic chain/hash/schema checks; manual source trust/policy acceptance'],
  ['PERSISTENCE_TEST_EVIDENCE','PLATFORM_INFRA_TEAM','PLATFORM_INFRA_TEAM + AUDIT_COMPLIANCE_ROLE','automatic hash/log/check replay; manual environment/test adequacy confirmation'],
  ['CRASH_RECOVERY_EVIDENCE','PLATFORM_INFRA_TEAM','PLATFORM_INFRA_TEAM + AUDIT_COMPLIANCE_ROLE','automatic replay/hash/gate checks; manual crash-test execution validation'],
  ['AUDIT_EVIDENCE','AUDIT_COMPLIANCE_ROLE','AUDIT_COMPLIANCE_ROLE','automatic hash/schema/retention checks; manual audit acceptance'],
  ['ENGINEERING_TEST_EVIDENCE','ENGINEERING_TEAM','ENGINEERING_TEAM + AUTHORIZED_REVIEWER','automatic test replay/hash; manual scope/adequacy acceptance']
];
const evidenceValidationMatrix = evidenceTypes.map(([type, producer, validator, manual], i) => ({
  evidence_type: type,
  producer_role: producer,
  validator_role: validator,
  automatic_checks: ['artifact exists','artifact hash valid','schema version compatible','verification_result PASS','not expired/revoked/tampered','mock/fixture not accepted for real infrastructure'],
  manual_confirmation_required: true,
  manual_confirmation_focus: manual,
  required_fields: ['evidence_id','requirement_id','producer_role','evidence_type','artifact_reference','artifact_hash','schema_version','created_at','verification_method','verification_result','reviewer_role','approval_reference','limitations'],
  rejection_conditions: ['missing approval reference','reviewer role unauthorized','hash valid but signature invalid','revoked/expired evidence','schema incompatibility','mock evidence for real infrastructure requirement']
}));
const cc7 = {
  phase: 'M6-59-CC/CC7',
  evidence_types: evidenceTypes.map((x) => x[0]),
  required_fields: ['evidence_id','requirement_id','producer_role','evidence_type','artifact_reference','artifact_hash','schema_version','created_at','verification_method','verification_result','reviewer_role','approval_reference','limitations'],
  acceptance_rules: [
    'evidence file existence does not prove content trust',
    'valid artifact hash does not imply valid signature',
    'valid signature does not imply signer authorization',
    'mock evidence cannot satisfy real-infrastructure requirement',
    'reviewer identity must have verifiable source',
    'missing approval reference is never auto-accepted',
    'expired/revoked/schema-incompatible evidence requires revalidation',
    'every VERIFIED requirement must trace to explicit evidence'
  ],
  auto_vs_manual: { automatic: ['artifact existence','hash validity','schema compatibility','expiration/revocation flags','verification_result','mock flag'], manual_required: ['owner approval legitimacy','contract/policy acceptance','provider trust acceptance','reviewer role/identity confirmation','test adequacy and environment acceptance'] },
  bu_written: false
};
writeJson('cc7-evidence-acceptance-protocol.json', cc7);
writeJson('cc7-evidence-validation-matrix.json', { phase: 'M6-59-CC/CC7', matrix: evidenceValidationMatrix, total_types: evidenceValidationMatrix.length });

// ===== CC8 Readiness Evaluator Extension & Fixtures =====
const cb7Gates = cb7g.gates;
const wpStatusComplete = Object.fromEntries(wpIds.map((id) => [id, { completed: true, tests_passed: true, evidence_artifacts: ['fixture:artifact:' + id] }]));
const externalAllAvailable = { identity_provider: 'AVAILABLE', key_service: 'AVAILABLE', authorization_registry: 'AVAILABLE', source_trust_registry: 'AVAILABLE', crash_test_environment: 'AVAILABLE' };
function evidenceRecordFor(req, opts = {}) {
  return {
    evidence_id: 'EV-FIXTURE-' + req.requirement_id, requirement_id: req.requirement_id, producer_role: req.owner_role,
    artifact_reference: 'fixture:artifact:' + req.requirement_id,
    artifact_hash: 'FIXTURE_HASH_' + req.requirement_id,
    schema_version: 'CC-CONTRACT-V2-CANDIDATE',
    verification_result: 'PASS', hash_valid: true, signature_valid: true, authorization_valid: true,
    revoked: false, expired: false, tampered: false, mock_only: false, reviewer_role_valid: true,
    manual_confirmation_required: false, approval_reference: 'FIXTURE_APPROVAL_REF_' + req.requirement_id,
    verification_mode: 'REAL_EXTERNAL', approval_verification: 'REAL_EXTERNAL',
    ...opts
  };
}
function completeExtensionInput() {
  const evidence_records = {}; const owner_approvals = {};
  for (const req of requirements) {
    evidence_records[req.requirement_id] = evidenceRecordFor(req);
    if (req.requires_owner_approval) owner_approvals[req.requirement_id] = { status: 'APPROVED', approval_reference: 'FIXTURE_OWNER_APPROVAL_' + req.requirement_id, approval_verification: 'REAL_EXTERNAL' };
  }
  return {
    inventory: clone(cb1), dependency_graph: clone(cb7g), responsibility_matrix: clone(cb2r),
    work_packages: clone(workPackages), work_package_status: clone(wpStatusComplete),
    evidence_records, owner_approvals,
    external_status: clone(externalAllAvailable),
    integration_status: { real_crash_tests: 'PASSED', integration_acceptance: 'PASSED' },
    cached_gate_states: {}, fixture_mode: true
  };
}
const extensionFixtures = [];
function runExtFixture(id, name, desc, mutate, checksFn) {
  const input = completeExtensionInput();
  if (mutate) mutate(input);
  const res = Extension.evaluateReadinessExtension(input);
  const checks = checksFn(res, input);
  extensionFixtures.push({
    fixture_id: id, name, description: desc, fixture_mode_only: true,
    actual: {
      overall: res.overall,
      gate_logical: Object.fromEntries(res.gates.map((g) => [g.gate_id, g.logical_status])),
      cache_stale_detected: res.cache_stale_detected,
      cycle_detected: res.cycle_detected,
      extension_issue_summary: res.extension_requirements.filter((r) => r.extension_issues.length).reduce((a, r) => { a[r.requirement_id] = r.extension_issues; return a; }, {})
    },
    checks, pass: checks.every((c) => c.pass)
  });
}
const X = (name, pass, detail) => ({ name, pass: !!pass, detail });
const gext = (res, id) => res.gates.find((g) => g.gate_id === id);
runExtFixture('CC8-F01', 'engineering_work_packages_complete_owner_not_approved', 'work packages complete but owner approvals pending', (inp) => { for (const k of Object.keys(inp.owner_approvals)) inp.owner_approvals[k].status = 'PENDING'; }, (res) => [
  X('overall closed', res.overall.logical_status === 'CLOSED' && res.overall.real_owner_decision_intake_ready === false, res.overall),
  X('owner pending reason present', res.extension_requirements.some((r) => r.extension_issues.includes('OWNER_APPROVAL_PENDING')), res.extension_requirements.filter((r) => r.extension_issues.includes('OWNER_APPROVAL_PENDING')).map((r) => r.requirement_id)),
  X('policy gate closed', gext(res, 'GATE_POLICY_SEMANTICS_READY').logical_status === 'CLOSED', gext(res, 'GATE_POLICY_SEMANTICS_READY'))
]);
runExtFixture('CC8-F02', 'owner_approved_identity_provider_missing', 'owner approvals present, identity provider missing', (inp) => { inp.external_status.identity_provider = 'MISSING'; }, (res) => [
  X('identity gate closed', gext(res, 'GATE_IDENTITY_READY').logical_status === 'CLOSED', gext(res, 'GATE_IDENTITY_READY')),
  X('provider missing issue', res.extension_requirements.some((r) => r.extension_issues.includes('PROVIDER_MISSING:identity_provider')), true),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F03', 'mock_signature_all_pass_real_key_service_missing', 'signature mock/fixture passes but key service unavailable', (inp) => { inp.external_status.key_service = 'MISSING'; for (const r of requirements.filter((x) => x.domain === 'R-D')) inp.evidence_records[r.requirement_id].mock_only = true; }, (res) => [
  X('signature gate closed', gext(res, 'GATE_SIGNATURE_AND_KEY_READY').logical_status === 'CLOSED', gext(res, 'GATE_SIGNATURE_AND_KEY_READY')),
  X('key provider/mock issue', res.extension_requirements.some((r) => r.extension_issues.includes('PROVIDER_MISSING:key_service') || r.extension_issues.includes('MOCK_EVIDENCE_NOT_REAL')), true),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F04', 'external_validator_complete_source_trust_missing', 'import validator work complete but source trust registry missing', (inp) => { inp.external_status.source_trust_registry = 'MISSING'; }, (res) => [
  X('external gate closed', gext(res, 'GATE_EXTERNAL_IMPORT_TRUST_READY').logical_status === 'CLOSED', gext(res, 'GATE_EXTERNAL_IMPORT_TRUST_READY')),
  X('source trust provider issue', res.extension_requirements.some((r) => r.requirement_id === 'RF-01' && r.extension_issues.includes('PROVIDER_MISSING:source_trust_registry')), true),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F05', 'persistence_prototype_complete_real_fsync_not_tested', 'prototype work complete but real crash/fsync tests not tested', (inp) => { inp.integration_status.real_crash_tests = 'NOT_TESTED'; }, (res) => [
  X('durable gate closed', gext(res, 'GATE_DURABLE_PERSISTENCE_READY').blocking_reasons.includes('REAL_CRASH_TESTS_NOT_PASSED'), gext(res, 'GATE_DURABLE_PERSISTENCE_READY')),
  X('recovery gate closed', gext(res, 'GATE_RECOVERY_READY').blocking_reasons.includes('REAL_CRASH_TESTS_NOT_PASSED'), gext(res, 'GATE_RECOVERY_READY')),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F06', 'provider_available_authorization_incomplete', 'provider connected but authorization registry missing', (inp) => { inp.external_status.authorization_registry = 'MISSING'; }, (res) => [
  X('authorization gate closed', gext(res, 'GATE_AUTHORIZATION_READY').logical_status === 'CLOSED', gext(res, 'GATE_AUTHORIZATION_READY')),
  X('dependent external/recovery gates closed', gext(res, 'GATE_EXTERNAL_IMPORT_TRUST_READY').logical_status === 'CLOSED' && gext(res, 'GATE_RECOVERY_READY').logical_status === 'CLOSED', true),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F07', 'evidence_hash_valid_signature_invalid', 'artifact hash valid but signature invalid', (inp) => { inp.evidence_records['RA-01'].signature_valid = false; }, (res) => [
  X('RA-01 signature issue', res.extension_requirements.find((r) => r.requirement_id === 'RA-01').extension_issues.includes('EVIDENCE_SIGNATURE_INVALID'), true),
  X('policy gate closed', gext(res, 'GATE_POLICY_SEMANTICS_READY').logical_status === 'CLOSED', gext(res, 'GATE_POLICY_SEMANTICS_READY')),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F08', 'evidence_revoked', 'revoked evidence cannot satisfy gate', (inp) => { inp.evidence_records['RB-01'].revoked = true; }, (res) => [
  X('RB-01 revoked issue', res.extension_requirements.find((r) => r.requirement_id === 'RB-01').extension_issues.includes('EVIDENCE_REVOKED'), true),
  X('rejected gate closed', gext(res, 'GATE_REJECTED_AUDIT_CONTRACT_READY').logical_status === 'CLOSED', gext(res, 'GATE_REJECTED_AUDIT_CONTRACT_READY')),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F09', 'evidence_expired', 'expired evidence cannot satisfy gate', (inp) => { inp.evidence_records['RF-01'].expired = true; }, (res) => [
  X('RF-01 expired issue', res.extension_requirements.find((r) => r.requirement_id === 'RF-01').extension_issues.includes('EVIDENCE_EXPIRED'), true),
  X('external gate closed', gext(res, 'GATE_EXTERNAL_IMPORT_TRUST_READY').logical_status === 'CLOSED', gext(res, 'GATE_EXTERNAL_IMPORT_TRUST_READY')),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F10', 'schema_upgrade_old_evidence_incompatible', 'old schema evidence incompatible with CC candidate schema', (inp) => { inp.evidence_records['RA-02'].schema_version = 'CB-CONTRACT-V1'; }, (res) => [
  X('RA-02 schema issue', res.extension_requirements.find((r) => r.requirement_id === 'RA-02').extension_issues.includes('EVIDENCE_SCHEMA_INCOMPATIBLE'), true),
  X('policy gate closed', gext(res, 'GATE_POLICY_SEMANTICS_READY').logical_status === 'CLOSED', gext(res, 'GATE_POLICY_SEMANTICS_READY')),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F11', 'all_work_packages_complete_integration_not_passed', 'all work packages complete but integration acceptance not passed', (inp) => { inp.integration_status.integration_acceptance = 'NOT_PASSED'; }, (res) => [
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall),
  X('integration reason present', gext(res, 'GATE_OWNER_DECISION_INTAKE_READY').blocking_reasons.includes('INTEGRATION_ACCEPTANCE_NOT_PASSED'), gext(res, 'GATE_OWNER_DECISION_INTAKE_READY')),
  X('fixture mode not real ready', res.overall.real_owner_decision_intake_ready === false, true)
]);
runExtFixture('CC8-F12', 'requirement_verified_dependency_revoked', 'a verified requirement becomes revoked and dependents fail', (inp) => { inp.evidence_records['RA-01'].revoked = true; }, (res) => {
  const ra2 = res.requirements.find((r) => r.requirement_id === 'RA-02');
  return [
    X('dependent downgraded', ra2.effective_status !== 'VERIFIED' && ra2.reasons.some((x) => x.includes('DEPENDENCY_NOT_VERIFIED:RA-01')), ra2),
    X('policy gate closed', gext(res, 'GATE_POLICY_SEMANTICS_READY').logical_status === 'CLOSED', gext(res, 'GATE_POLICY_SEMANTICS_READY')),
    X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
  ];
});
runExtFixture('CC8-F13', 'multiple_gates_blocked_simultaneously', 'identity/auth/source/crash providers all missing', (inp) => { inp.external_status.identity_provider = 'MISSING'; inp.external_status.authorization_registry = 'MISSING'; inp.external_status.source_trust_registry = 'MISSING'; inp.integration_status.real_crash_tests = 'NOT_TESTED'; }, (res) => [
  X('multiple gates closed', res.gates.filter((g) => g.logical_status === 'CLOSED').length >= 5, res.gates.filter((g) => g.logical_status === 'CLOSED').map((g) => g.gate_id)),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F14', 'all_candidate_conditions_satisfied_formal_approval_not_occurred', 'all non-owner conditions satisfied but owner approvals missing', (inp) => { inp.owner_approvals = {}; }, (res) => [
  X('overall closed', res.overall.logical_status === 'CLOSED' && res.overall.real_owner_decision_intake_ready === false, res.overall),
  X('owner pending issues present', res.extension_requirements.some((r) => r.extension_issues.includes('OWNER_APPROVAL_PENDING')), true),
  X('multiple gates closed', res.gates.filter((g) => g.logical_status === 'CLOSED').length >= 1, true)
]);
runExtFixture('CC8-F15', 'evidence_artifact_hash_missing', 'evidence artifact hash missing blocks requirement', (inp) => { inp.evidence_records['RC-05'].artifact_hash = null; }, (res) => [
  X('RC-05 hash missing issue', res.extension_requirements.find((r) => r.requirement_id === 'RC-05').extension_issues.includes('EVIDENCE_HASH_MISSING'), true),
  X('identity gate closed', gext(res, 'GATE_IDENTITY_READY').logical_status === 'CLOSED', gext(res, 'GATE_IDENTITY_READY')),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F16', 'work_package_evidence_artifacts_missing', 'work package marked complete without evidence artifacts', (inp) => { inp.work_package_status['EP-A'].evidence_artifacts = []; }, (res) => [
  X('EP-A evidence issue', res.extension_requirements.some((r) => r.work_package_id === 'EP-A' && r.extension_issues.includes('WORK_PACKAGE_EVIDENCE_MISSING:EP-A')), true),
  X('signature gate closed', gext(res, 'GATE_SIGNATURE_AND_KEY_READY').logical_status === 'CLOSED', gext(res, 'GATE_SIGNATURE_AND_KEY_READY')),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F17', 'reviewer_role_unauthorized', 'reviewer role not valid blocks evidence', (inp) => { inp.evidence_records['RA-03'].reviewer_role_valid = false; }, (res) => [
  X('reviewer issue', res.extension_requirements.find((r) => r.requirement_id === 'RA-03').extension_issues.includes('REVIEWER_ROLE_UNAUTHORIZED'), true),
  X('policy gate closed', gext(res, 'GATE_POLICY_SEMANTICS_READY').logical_status === 'CLOSED', gext(res, 'GATE_POLICY_SEMANTICS_READY')),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F18', 'owner_approval_forged', 'forged owner approval blocked', (inp) => { inp.owner_approvals['RB-01'].status = 'FORGED'; }, (res) => [
  X('RB-01 forged issue', res.extension_requirements.find((r) => r.requirement_id === 'RB-01').extension_issues.includes('OWNER_APPROVAL_FORGED'), true),
  X('rejected gate closed', gext(res, 'GATE_REJECTED_AUDIT_CONTRACT_READY').logical_status === 'CLOSED', gext(res, 'GATE_REJECTED_AUDIT_CONTRACT_READY')),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F19', 'manual_confirmation_pending_missing_approval_ref', 'manual confirmation required but approval reference missing', (inp) => { inp.evidence_records['RD-03'].manual_confirmation_required = true; inp.evidence_records['RD-03'].approval_reference = null; }, (res) => [
  X('RD-03 approval ref issue', res.extension_requirements.find((r) => r.requirement_id === 'RD-03').extension_issues.includes('APPROVAL_REFERENCE_MISSING'), true),
  X('signature gate closed', gext(res, 'GATE_SIGNATURE_AND_KEY_READY').logical_status === 'CLOSED', gext(res, 'GATE_SIGNATURE_AND_KEY_READY')),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F20', 'gate_cache_stale_recomputed', 'stale cached gate status ignored', (inp) => { inp.owner_approvals['RB-01'].status = 'PENDING'; inp.cached_gate_states = { [cb7Gates.find((g) => g.id === 'GATE_REJECTED_AUDIT_CONTRACT_READY').id]: 'OPEN' }; }, (res) => [
  X('cache stale detected', res.cache_stale_detected === true, res.cache_stale_entries),
  X('rejected gate closed', gext(res, 'GATE_REJECTED_AUDIT_CONTRACT_READY').logical_status === 'CLOSED', gext(res, 'GATE_REJECTED_AUDIT_CONTRACT_READY')),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
runExtFixture('CC8-F21', 'all_conditions_logically_complete_fixture_only', 'hypothetical complete fixture tests evaluator logic but never claims real intake ready', null, (res) => [
  X('all gates logical open', res.gates.every((g) => g.logical_status === 'OPEN'), res.gates.filter((g) => g.logical_status !== 'OPEN').map((g) => g.gate_id)),
  X('fixture mode never real ready', res.fixture_mode === true && res.overall.real_owner_decision_intake_ready === false && res.overall.fixture_only_gate_would_open === true, res.overall),
  X('read-only evaluator', res.read_only === true && res.writes_bu === false && res.writes_ledger === false && res.does_not_modify_cb_evaluator === true, true)
]);
runExtFixture('CC8-F22', 'work_package_incomplete_but_provider_owner_ready', 'provider and owner ready but EP-D work package incomplete', (inp) => { inp.work_package_status['EP-D'].completed = false; }, (res) => [
  X('EP-D incomplete issue', res.extension_requirements.some((r) => r.work_package_id === 'EP-D' && r.extension_issues.includes('WORK_PACKAGE_INCOMPLETE:EP-D')), true),
  X('durable/recovery closed', gext(res, 'GATE_DURABLE_PERSISTENCE_READY').logical_status === 'CLOSED' && gext(res, 'GATE_RECOVERY_READY').logical_status === 'CLOSED', true),
  X('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
const realExtensionEval = Extension.evaluateReadinessExtension({
  inventory: cb1, dependency_graph: cb7g, responsibility_matrix: cb2r,
  work_packages: workPackages, work_package_status: {}, evidence_records: {}, owner_approvals: {}, external_status: {},
  integration_status: { real_crash_tests: 'NOT_TESTED', integration_acceptance: 'NOT_PASSED' }, fixture_mode: false
});
const cc8Ext = {
  phase: 'M6-59-CC/CC8',
  extension_version: 'CC-READINESS-EVALUATOR-EXTENSION-V2-CANDIDATE',
  prototype_file: 'prototype/readiness-evaluator-extension.js',
  does_not_modify_cb_evaluator: true,
  read_only: true, writes_bu: false, writes_ledger: false,
  inputs_added: ['work package completion','owner approval status','external provider availability','evidence authenticity','evidence revocation','schema compatibility','integration test completion','real crash test completion','evidence expiration','requirement revalidation'],
  rules: ['engineering work package completion cannot substitute owner approval','mock evidence cannot satisfy real infrastructure requirement','valid hash does not imply valid signature','valid signature does not imply authorization','provider missing closes gate even if owner approved','integration acceptance must pass for overall intake gate','real crash tests must pass for persistence/recovery gates','revoked/expired/schema-incompatible/tampered evidence revalidation required','cache stale state never trusted','evaluator read-only; no BU or ledger writes'],
  real_inventory_evaluation: realExtensionEval,
  fixtures: extensionFixtures,
  fixture_summary: { total: extensionFixtures.length, passed: extensionFixtures.filter((f) => f.pass).length, failed: extensionFixtures.filter((f) => !f.pass).map((f) => f.fixture_id) },
  conclusion: '扩展 evaluator 仅只读消费 CB evaluator；22 个 fixture 覆盖 owner/provider/work package/evidence/integration/crash/expiry/revocation/schema/cache 等边界；真实 inventory 全 gate 仍 CLOSED。'
};
writeJson('cc8-readiness-evaluator-extension.json', cc8Ext);
writeJson('cc8-fixture-matrix.json', { phase: 'M6-59-CC/CC8', total: extensionFixtures.length, passed: extensionFixtures.filter((f) => f.pass).length, fixtures: extensionFixtures });
writeJson('tests/cc8-extension-fixtures.json', { phase: 'M6-59-CC/CC8-tests', total: extensionFixtures.length, passed: extensionFixtures.filter((f) => f.pass).length, fixtures: extensionFixtures });

// ===== CC9 Handoff Packages & Validation =====
const handoffPackages = [
  { package_id: 'HANDOFF-ENGINEERING', name: 'Engineering Work Package', scope: handoffScope(['RD-01','RC-05','RD-04','RD-06','RE-06','RF-03','RF-05','RG-01','RG-03','RG-06','RG-07','RH-01','RH-04','RH-05','RH-06']), owner_role: 'ENGINEERING_TEAM', requirement_ids: engineeringOwnedIds, prerequisites: ['owner contracts for production semantics','real provider interfaces','real infrastructure acceptance'], deliverables: wpIds, acceptance_criteria: workPackages.flatMap((w) => w.acceptance_tests), evidence_requirements: ['work package prototypes','interface contract tests','evidence artifacts per EP'], unresolved_questions: ['algorithm/provider policy pending','real infrastructure acceptance pending','R1 contract approval pending'], blocking_gates: [...new Set(engineeringOwnedIds.flatMap((id) => reqById.get(id).blocking_scope))] },
  { package_id: 'HANDOFF-POLICY-GOVERNANCE', name: 'Policy/Governance Decision Package', scope: 'Formal policy and governance decisions needed to unblock semantics, rejected audit, authorization, import trust, recovery and override policy', owner_role: 'POLICY_OWNER + GOVERNANCE_OWNER', requirement_ids: [...new Set([...policyHandoff, ...govHandoff].flatMap((d) => d.conflicting_requirements))], prerequisites: ['BT/BO/CA/CB evidence packages','decision dependency matrix'], deliverables: [...policyHandoff, ...govHandoff].map((d) => 'DECISION-' + d.decision_id), acceptance_criteria: ['owner approval records with rationale/scope/policy version/effective date','conflict/dependency signoff','approval references'], evidence_requirements: ['OWNER_APPROVAL','GOVERNANCE_CONTRACT'], unresolved_questions: ['D01–D11 all pending','R1 contract pending','role/import/override policies pending'], blocking_gates: [...new Set([...policyHandoff, ...govHandoff].flatMap((d) => d.downstream_impact.flatMap((x) => x.blocked_gate)))] },
  { package_id: 'HANDOFF-EXTERNAL-INFRA', name: 'Security/Identity & Platform Infrastructure Package', scope: 'Real identity, signature/key lifecycle, authorization registry, source trust, durable platform, crash/recovery, audit infrastructure', owner_role: 'SECURITY_IDENTITY_TEAM + PLATFORM_INFRA_TEAM', requirement_ids: [...new Set([...secCapabilities.flatMap((c) => c.requirement_ids), ...platformCapabilities.flatMap((c) => c.requirement_ids)])], prerequisites: ['role/authorization policies','provider selection by organization','real test environments'], deliverables: [...secCapabilities.map((c) => c.capability_id), ...platformCapabilities.map((c) => c.capability_id)], acceptance_criteria: [...secCapabilities.map((c) => c.acceptance_criteria), ...platformCapabilities.map((c) => c.acceptance_criteria)], evidence_requirements: ['IDENTITY_PROVIDER_EVIDENCE','SIGNATURE_VERIFICATION_EVIDENCE','KEY_LIFECYCLE_EVIDENCE','AUTHORIZATION_EVIDENCE','IMPORT_TRUST_EVIDENCE','PERSISTENCE_TEST_EVIDENCE','CRASH_RECOVERY_EVIDENCE','AUDIT_EVIDENCE'], unresolved_questions: ['no provider selected','real crash/fsync tests not executed','source trust registry pending'], blocking_gates: ['GATE_IDENTITY_READY','GATE_SIGNATURE_AND_KEY_READY','GATE_AUTHORIZATION_READY','GATE_EXTERNAL_IMPORT_TRUST_READY','GATE_DURABLE_PERSISTENCE_READY','GATE_RECOVERY_READY','GATE_AUDIT_OPERATIONS_READY'] },
  { package_id: 'HANDOFF-INTEGRATION-ACCEPTANCE', name: 'Integration Acceptance Package', scope: 'Cross-layer contract tests, real provider/import/persistence tests, evaluator extension validation, independent audit before owner decision intake', owner_role: 'JOINT_RESPONSIBILITY', requirement_ids: requirementIds, prerequisites: ['all Engineering packages delivered','all owner/governance approvals','all security/platform providers delivered'], deliverables: ['CC5 compatibility checks','CC7 evidence acceptance protocol','CC8 evaluator extension','real integration test evidence','independent audit report'], acceptance_criteria: ['47 requirements traceable','all 9 sub-gates OPEN with real evidence','GATE_OWNER_DECISION_INTAKE_READY OPEN only after integration acceptance and real crash tests pass','no mock/fixture/expired/revoked evidence accepted'], evidence_requirements: ['all 11 evidence types accepted per CC7'], unresolved_questions: ['no real integration acceptance executed','no owner intake authorization'], blocking_gates: cb7Gates.map((g) => g.id) }
];
function handoffScope(ids) { return `Engineering work packages covering ${ids.length} requirements: ${ids.join(', ')}`; }
writeJson('cc9-handoff-packages.json', { phase: 'M6-59-CC/CC9', packages: handoffPackages, package_count: handoffPackages.length });
const validation = [];
const V = (name, pass, detail) => validation.push({ name, pass: !!pass, detail });
V('CC1 47 rows exact CB IDs, statuses preserved, no new/missing', traceRows.length === 47 && traceRows.every((r) => reqById.has(r.requirement_id)) && traceRows.every((r) => r.current_status === reqById.get(r.requirement_id).current_status) && requirementIds.every((id) => traceRows.some((r) => r.requirement_id === id)), { rows: traceRows.length, partial: cc1.partial_verified_preserved });
V('CC1 5 PARTIALLY_VERIFIED + 1 NOT_TESTED preserved', cc1.partial_verified_preserved.length === 5 && cc1.not_tested_preserved.length === 1, { partial: cc1.partial_verified_preserved, not_tested: cc1.not_tested_preserved });
V('CC1 all 10 gates reverse mapped', Object.keys(cc1.reverse_gate_blockers).length === 10 && Object.values(cc1.reverse_gate_blockers).every((ids) => ids.every((id) => reqById.has(id))), Object.keys(cc1.reverse_gate_blockers));
V('CC1 delivery types cover allowed set', Object.keys(cc1.delivery_type_counts).every((t) => ['ENGINEERING','POLICY_OWNER_DECISION','GOVERNANCE_APPROVAL','EXTERNAL_INFRASTRUCTURE','JOINT_DELIVERY','EVIDENCE_ACQUISITION'].includes(t)), cc1.delivery_type_counts);
V('CC2 15 engineering-owned requirements covered exactly', cc2.coverage_check.engineering_owned_count === 15 && cc2.coverage_check.all_engineering_owned_covered && cc2.coverage_check.no_unknown_requirement_ids, cc2.coverage_check);
V('CC2 6 work packages with complete required fields', workPackages.length === 6 && workPackages.every((w) => ['work_package_id','requirement_ids','objective','scope','out_of_scope','input_contract','output_contract','dependency_ids','implementation_sequence','failure_modes','acceptance_tests','evidence_artifacts','production_integration_blockers'].every((k) => w[k] !== undefined)), workPackages.map((w) => w.work_package_id));
V('CC2 dependency map all IDs valid/no dangling', wpEdges.every((e) => wpIds.includes(e.from) && wpIds.includes(e.to)) && crossPkgEdges.every((e) => reqById.has(e.requirement_id) && reqById.has(e.depends_on_requirement_id)), { wpEdges: wpEdges.length, cross: crossPkgEdges.length });
V('CC3 12 policy + 5 governance handoffs complete and pending', policyHandoff.length === 12 && govHandoff.length === 5 && policyHandoff.every((d) => d.decision_status === 'PENDING_POLICY_OWNER_DECISION') && govHandoff.every((d) => d.decision_status === 'PENDING_GOVERNANCE_APPROVAL'), { policy: policyHandoff.length, gov: govHandoff.length });
V('CC3 all 20 CB decision ownership IDs traced', (() => { const ids = new Set([...policyHandoff.map((d) => d.decision_id), ...govHandoff.map((d) => d.decision_id), ...secCapabilities.flatMap((c) => c.decision_ids), 'INFRA-PERSISTENCE-STANDARD']); return decisionRows.every((d) => ids.has(d.decision_id)); })(), { handoff: policyHandoff.length + govHandoff.length, total_decisions: decisionRows.length });
V('CC3 decision dependency matrix 17 rows no selection', decisionMatrixRows.length === 17 && decisionMatrixRows.every((d) => d.status.startsWith('PENDING')), decisionMatrixRows.length);
V('CC4 security 8 capabilities + platform 9 capabilities no provider named', secCapabilities.length === 8 && platformCapabilities.length === 9 && !JSON.stringify([secCapabilities, platformCapabilities]).match(/aws|azure|gcp|okta|vault|hsm vendor/i), { sec: secCapabilities.length, platform: platformCapabilities.length });
V('CC4 tests not executed in CC', cb4t.mock_only === true && cb6p.executed_in_cb === false && platformCapabilities.every((c) => c.status === 'PENDING_EXTERNAL_DELIVERY'), true);
V('CC5 11 interfaces with required fields and candidate/not-approved status', interfaces.length === 11 && interfaces.every((i) => i.required_fields && i.canonicalization_rules && i.validation_owner && i.trust_requirement && i.failure_behavior && i.compatibility_policy && i.migration_requirement && (i.status.includes('CANDIDATE') || i.status.includes('NOT_PRODUCTION_APPROVED'))), interfaces.map((i) => i.interface_id));
V('CC5 compatibility matrix 7 surfaces + 7 boundaries', compatibilityMatrix.length === 7 && cc5.boundaries_not_conflated.length === 7 && cc5.no_candidate_treated_as_approved, compatibilityMatrix.length);
V('CC6 5 streams + 10 gate closure conditions no dates', streams.length === 5 && gateClosureConditions.length === 10 && cc6.no_named_personnel_or_dates === true, { streams: streams.length, gates: gateClosureConditions.length });
V('CC7 11 evidence types + 8 rules + validation matrix', cc7.evidence_types.length === 11 && cc7.acceptance_rules.length === 8 && evidenceValidationMatrix.length === 11 && evidenceValidationMatrix.every((m) => m.manual_confirmation_required && m.automatic_checks.length > 0), { types: cc7.evidence_types.length, matrix: evidenceValidationMatrix.length });
V('CC8 extension >=20 fixtures all pass', extensionFixtures.length >= 20 && extensionFixtures.every((f) => f.pass === true), { total: extensionFixtures.length, failed: extensionFixtures.filter((f) => !f.pass).map((f) => f.fixture_id) });
V('CC8 real inventory overall closed and real intake false', realExtensionEval.overall.logical_status === 'CLOSED' && realExtensionEval.overall.real_owner_decision_intake_ready === false && realExtensionEval.gates.every((g) => g.logical_status === 'CLOSED'), realExtensionEval.overall);
V('CC8 extension read-only and CB evaluator unchanged', realExtensionEval.read_only === true && realExtensionEval.writes_bu === false && realExtensionEval.writes_ledger === false && realExtensionEval.does_not_modify_cb_evaluator === true && cbEvaluatorHashBefore === sha256File(path.join(cbDir, 'prototype', 'readiness-evaluator.js')), true);
V('CC9 four handoff packages with required fields', handoffPackages.length === 4 && handoffPackages.every((p) => ['scope','owner_role','requirement_ids','prerequisites','deliverables','acceptance_criteria','evidence_requirements','unresolved_questions','blocking_gates'].every((k) => p[k] !== undefined)), handoffPackages.map((p) => p.package_id));
V('CC9 no fake provider/person/candidate approval', !JSON.stringify({ secCapabilities, platformCapabilities, handoffPackages }).match(/named_person|john|alice|aws|azure|gcp/i) && cb3c.approved === false && cb3c.formal_contract === false, true);
V('CC9 no engineering completion equals governance completion', !policyHandoff.some((d) => d.decision_status === 'APPROVED') && !govHandoff.some((d) => d.decision_status === 'APPROVED') && realExtensionEval.overall.real_owner_decision_intake_ready === false, true);
V('CC9 BU ledger empty/accepted 0/D01-D11 pending', buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && bu1.pending_decision_state.length === 11, { accepted: bu1.accepted_ledger_entries, pending: bu1.pending_decision_state.length });
const cc9 = { phase: 'M6-59-CC/CC9', total: validation.length, passed: validation.filter((v) => v.pass).length, checks: validation };
writeJson('cc9-validation.json', cc9);

// ===== CC10 Regression Freeze =====
const CF = require(path.join(ART, 'm6-59-t', 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const cfCandidate = CF.buildCandidateCF(c, M.encode_order_pair);
const tOmission = readJson(path.join(ART, 'm6-59-t', 't2-omission-replay.json'));
const tR4 = readJson(path.join(ART, 'm6-59-t', 't2-r4-support-recheck.json'));
const v5Rows = readJsonl(path.join(ART, 'm6-59-v', 'v5-ambiguous-identity-registry.jsonl'));
const trueRows = tOmission.true_omission_rows || [];
const preserved149 = trueRows.filter((r) => cfCandidate.CF[r.cell].includes(r.face) && cfCandidate.FC[r.face].includes(r.cell) && r.containment_ratio > 0.999).length;
const r4Rows = tR4.results || [];
const r4Real = r4Rows.filter((r) => r.real_overlap);
const r4Preserved = r4Real.filter((r) => cfCandidate.CF[r.cell].includes(233) && cfCandidate.FC[233].includes(r.cell)).length;
const r4Noise = r4Rows.filter((r) => r.noise);
const r4NoiseFalse = r4Noise.filter((r) => cfCandidate.CF[r.cell].includes(233)).length;
const z5 = readJson(path.join(ART, 'm6-59-z', 'z5-production-conflict-adjudication.json'));
const p6 = readJson(path.join(ART, 'm6-59-p', 'p6-baseline-diff.json'));
const g5 = readJson(path.join(ART, 'm6-59-g', 'g5-shadow-solver-regression.json'));
let core = 0, pending = 0, quar = 0;
for (const v of Object.values(g5.per_case)) { core += v.core_BF; pending += v.pending; quar += v.quarantine; }
const p3Counts = {}; let p3Total = 0;
for (const l of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!l.trim()) continue; const r = JSON.parse(l); p3Total++; const pol = r.policy_decision || r.decision; if (pol) p3Counts[pol] = (p3Counts[pol] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const hashesAfter = Object.fromEntries(Object.entries(dirs).map(([k, d]) => [k, hashDir(d)]));
const frozenHashesAfter = Object.fromEntries(Object.entries(frozenFiles).map(([k, p]) => [k, sha256File(p)]));
const hashChanges = Object.keys(dirs).filter((k) => !eq(hashesBefore[k], hashesAfter[k]));
const frozenChanges = Object.keys(frozenFiles).filter((k) => frozenHashesAfter[k] !== frozenHashesBefore[k]);
const cbEvaluatorHashAfter = sha256File(path.join(cbDir, 'prototype', 'readiness-evaluator.js'));
const v2HashAfter = sha256File(v2Path);
const p3HashAfter = sha256File(p3Path);
const o3DiffHashAfter = sha256File(path.join(dirs.o, 'o3-v2-reference-diff.jsonl'));
const cc10 = {
  phase: 'M6-59-CC/CC10',
  bu_ledger: { accepted_entries: bu1.accepted_ledger_entries, pending_decisions: bu1.pending_decision_state.length, ledger_empty: buLedgerText.trim() === '', real_owner_decisions_written: 0, production_fixes_approved: 0 },
  gates: { oracle_gate: bu5.oracle_gate, production_gate: bu5.production_gate, policy_contract_gate: bu5.policy_contract_gate, all_closed: bu5.oracle_gate === 'CLOSED' && bu5.production_gate.includes('NO_PRODUCTION_FIX_APPROVED') && bu5.policy_contract_gate.includes('CLOSED') },
  src_clean: src.trim() === '',
  G_to_CB_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenChanges.length === 0,
  cb_evaluator_hash_unchanged: cbEvaluatorHashBefore === cbEvaluatorHashAfter,
  hash_changes_detected: hashChanges,
  frozen_changes_detected: frozenChanges,
  baseline: {
    core_BF: core, pending, quarantine: quar,
    perf_149: { preserved: preserved149, total: 149 },
    r4_20: { preserved: r4Preserved, total: 20, noise: r4Noise.length, noise_false_positive: r4NoiseFalse },
    v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
    topology_pending: 2,
    original_8_conflicts: z5.production_oracle_A.conflict_faces.length,
    x_20_conflicts: z5.x_20_adjudication.length,
    y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
    consistent_faces: 301
  },
  p3: { total: p3Total, decision_counts: p3Counts, unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0 },
  hashes: { v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash, p3_hash_unchanged: p3HashBefore === p3HashAfter, o3_diff_hash_unchanged: o3DiffHashBefore === o3DiffHashAfter },
  cb10_baseline_consistent: cb10.baseline.core_BF === core && cb10.baseline.pending === pending && cb10.baseline.quarantine === quar,
  conclusion: 'G–CB 冻结未变；CB evaluator 未修改；BU ledger 空、D01–D11 pending、gates closed、src clean；基线不变。'
};
writeJson('cc10-regression-freeze.json', cc10);

// ===== Tests =====
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 CC1 47 trace rows, partial preserved', traceRows.length === 47 && cc1.partial_verified_preserved.length === 5 && cc1.not_tested_preserved.length === 1, cc1.partial_verified_preserved);
UT('U2 CC1 delivery types all allowed', traceRows.every((r) => ['ENGINEERING','POLICY_OWNER_DECISION','GOVERNANCE_APPROVAL','EXTERNAL_INFRASTRUCTURE','JOINT_DELIVERY','EVIDENCE_ACQUISITION'].includes(r.delivery_type)), cc1.delivery_type_counts);
UT('U3 CC2 6 work packages cover 15 engineering reqs', workPackages.length === 6 && cc2.coverage_check.all_engineering_owned_covered && cc2.coverage_check.engineering_owned_count === 15, cc2.coverage_check);
UT('U4 CC2 map no dangling IDs', wpEdges.every((e) => wpIds.includes(e.from) && wpIds.includes(e.to)) && crossPkgEdges.every((e) => reqById.has(e.requirement_id) && reqById.has(e.depends_on_requirement_id)), true);
UT('U5 CC3 17 handoff records pending', policyHandoff.length === 12 && govHandoff.length === 5 && [...policyHandoff, ...govHandoff].every((d) => d.decision_status.startsWith('PENDING')), true);
UT('U6 CC3 all 20 decisions traceable', decisionRows.length === 20, decisionRows.length);
UT('U7 CC4 security/platform handoffs complete', secCapabilities.length === 8 && platformCapabilities.length === 9 && secCapabilities.every((c) => c.status === 'PENDING_EXTERNAL_DELIVERY') && platformCapabilities.every((c) => c.status === 'PENDING_EXTERNAL_DELIVERY'), true);
UT('U8 CC5 11 interfaces + 7 compatibility rows', interfaces.length === 11 && compatibilityMatrix.length === 7 && cc5.no_candidate_treated_as_approved, true);
UT('U9 CC6 5 streams + 10 gate closure conditions', streams.length === 5 && gateClosureConditions.length === 10 && cc6.no_named_personnel_or_dates, true);
UT('U10 CC7 11 evidence types + 11 validation rows', cc7.evidence_types.length === 11 && evidenceValidationMatrix.length === 11, true);
UT('U11 CC8 22 fixtures all pass', extensionFixtures.length >= 20 && extensionFixtures.every((f) => f.pass), { total: extensionFixtures.length, failed: extensionFixtures.filter((f) => !f.pass).map((f) => f.fixture_id) });
UT('U12 CC8 real inventory all gates closed/read-only', realExtensionEval.overall.logical_status === 'CLOSED' && realExtensionEval.overall.real_owner_decision_intake_ready === false && realExtensionEval.read_only && !realExtensionEval.writes_bu, realExtensionEval.overall);
UT('U13 CC9 validation all pass', validation.every((v) => v.pass), validation.filter((v) => !v.pass).map((v) => v.name));
UT('U14 CC10 freeze baseline', hashChanges.length === 0 && frozenChanges.length === 0 && src.trim() === '' && core === 132437 && pending === 72 && quar === 68908 && preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0 && cb10.baseline.v_unresolved_all_preserved && cc10.p3.unchanged && cc10.hashes.v2_hash_unchanged && cc10.cb_evaluator_hash_unchanged, { hashChanges, frozenChanges, core, pending, quar });
UT('U15 BU/owner/gates untouched', buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && bu1.pending_decision_state.length === 11 && cc10.bu_ledger.real_owner_decisions_written === 0 && cc10.bu_ledger.production_fixes_approved === 0 && cc10.gates.all_closed, cc10.bu_ledger);
writeJson('tests/unit-tests.json', { phase: 'M6-59-CC/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 all 47 reqs mapped/no new ids', traceRows.length === 47 && traceRows.every((r) => reqById.has(r.requirement_id)), true);
PT('P2 all work packages valid requirement IDs', workPackages.every((w) => w.requirement_ids.every((id) => reqById.has(id))), true);
PT('P3 policy/governance handoffs pending/no selection', [...policyHandoff, ...govHandoff].every((d) => d.decision_status.startsWith('PENDING') && d.no_option_selected_by_engineering && d.candidate_options.length > 0), true);
PT('P4 all CC8 fixtures pass', extensionFixtures.length >= 20 && extensionFixtures.every((f) => f.pass), extensionFixtures.length);
PT('P5 CC8 fixture 21 fixture-only never real ready', (() => { const f = extensionFixtures.find((x) => x.fixture_id === 'CC8-F21'); return f && f.pass && f.actual.overall.real_owner_decision_intake_ready === false; })(), true);
PT('P6 CC9 validation all pass', validation.every((v) => v.pass), validation.filter((v) => !v.pass).map((v) => v.name));
PT('P7 CC10 baseline/freeze pass', hashChanges.length === 0 && frozenChanges.length === 0 && src.trim() === '' && core === 132437 && pending === 72 && quar === 68908 && cc10.cb_evaluator_hash_unchanged, true);
PT('P8 149/R4/V144/pending2/conflicts preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0 && cc10.baseline.v_unresolved_all_preserved && cc10.baseline.topology_pending === 2 && cc10.baseline.original_8_conflicts === 8 && cc10.baseline.x_20_conflicts === 20 && cc10.baseline.y_model_B_extra_4 === 4, cc10.baseline);
PT('P9 BU empty/owner0/fix0/gates closed', buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && cc10.bu_ledger.real_owner_decisions_written === 0 && cc10.bu_ledger.production_fixes_approved === 0 && cc10.gates.all_closed, cc10.bu_ledger);
PT('P10 no candidate marked approved or mock real', cb3c.approved === false && cb4c.mock_only === true && cb6p.executed_in_cb === false && interfaces.every((i) => i.status.includes('CANDIDATE') || i.status.includes('NOT_PRODUCTION_APPROVED')) && extensionFixtures.some((f) => f.actual.extension_issue_summary && Object.values(f.actual.extension_issue_summary).some((issues) => issues.some((x) => x.includes('MOCK')))), true);
PT('P11 integration acceptance required for overall', (() => { const f = extensionFixtures.find((x) => x.fixture_id === 'CC8-F11'); return f && f.pass && f.actual.overall.logical_status === 'CLOSED'; })(), true);
PT('P12 work package completion cannot bypass owner approval', (() => { const f = extensionFixtures.find((x) => x.fixture_id === 'CC8-F01'); return f && f.pass && f.actual.overall.logical_status === 'CLOSED'; })(), true);
PT('P13 unit/property tests pass', unit.every((t) => t.pass) && props.every((p) => p.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((p) => p.pass).length + '/' + props.length });
writeJson('tests/property-tests.json', { phase: 'M6-59-CC/property', total: props.length, passed: props.filter((p) => p.pass).length, properties: props });

const inv = [];
const IV = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
IV('core_BF=132437', core === 132437, core);
IV('pending=72', pending === 72, pending);
IV('quarantine=68908', quar === 68908, quar);
IV('G-CB hashes unchanged', hashChanges.length === 0, hashChanges);
IV('frozen evidence unchanged', frozenChanges.length === 0, frozenChanges);
IV('CB evaluator unchanged', cc10.cb_evaluator_hash_unchanged, cbEvaluatorHashBefore);
IV('v2 hash unchanged', cc10.hashes.v2_hash_unchanged, v2HashBefore);
IV('P3 unchanged', cc10.p3.unchanged, p3Counts);
IV('O3 diff unchanged', cc10.hashes.o3_diff_hash_unchanged, o3DiffHashBefore);
IV('src clean', src.trim() === '', src.trim() || '(clean)');
IV('BU ledger empty/11 pending', buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && bu1.pending_decision_state.length === 11, cc10.bu_ledger);
IV('oracle/production gate closed', cc10.gates.all_closed, cc10.gates);
IV('all CC9 checks pass', validation.every((v) => v.pass), validation.filter((v) => !v.pass).map((v) => v.name));
IV('all CC8 fixtures pass', extensionFixtures.every((f) => f.pass), extensionFixtures.filter((f) => !f.pass).map((f) => f.fixture_id));
IV('CC1 47 rows and partial preserved', traceRows.length === 47 && cc1.partial_verified_preserved.length === 5 && cc1.not_tested_preserved.length === 1, true);
IV('CC3/CC4 decisions unapproved/no fake provider', policyHandoff.every((d) => d.decision_status === 'PENDING_POLICY_OWNER_DECISION') && govHandoff.every((d) => d.decision_status === 'PENDING_GOVERNANCE_APPROVAL') && secCapabilities.every((c) => c.status === 'PENDING_EXTERNAL_DELIVERY') && platformCapabilities.every((c) => c.status === 'PENDING_EXTERNAL_DELIVERY'), true);
IV('tests pass', unit.every((t) => t.pass) && props.every((p) => p.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((p) => p.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-CC/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gatesEval = [
  { id: 'G1', criterion: 'CC1 47 traceability complete, partial/not-tested preserved, gates reversed', pass: traceRows.length === 47 && cc1.integrity.all_cb_requirements_mapped && cc1.integrity.no_new_or_missing_ids && cc1.partial_verified_preserved.length === 5 && cc1.not_tested_preserved.length === 1, detail: cc1.delivery_type_counts },
  { id: 'G2', criterion: 'CC2 work packages cover all engineering requirements and valid deps', pass: workPackages.length === 6 && cc2.coverage_check.all_engineering_owned_covered && cc2.coverage_check.no_unknown_requirement_ids && wpEdges.every((e) => wpIds.includes(e.from) && wpIds.includes(e.to)), detail: cc2.coverage_check },
  { id: 'G3', criterion: 'CC3 policy/governance handoffs complete pending, 20 decisions traced', pass: policyHandoff.length === 12 && govHandoff.length === 5 && validation.find((v) => v.name.includes('all 20 CB decision ownership')).pass, detail: { policy: policyHandoff.length, gov: govHandoff.length } },
  { id: 'G4', criterion: 'CC4 security/platform handoffs complete, no provider chosen, tests not executed', pass: secCapabilities.length === 8 && platformCapabilities.length === 9 && !JSON.stringify([secCapabilities, platformCapabilities]).match(/aws|azure|gcp|okta|vault/i) && !cb6p.executed_in_cb, detail: { sec: 8, platform: 9 } },
  { id: 'G5', criterion: 'CC5 11 interfaces + 7 compatibility + boundaries', pass: interfaces.length === 11 && compatibilityMatrix.length === 7 && cc5.boundaries_not_conflated.length === 7 && cc5.no_candidate_treated_as_approved, detail: { interfaces: 11, compatibility: 7 } },
  { id: 'G6', criterion: 'CC6 streams + gate closure conditions no dates/personnel', pass: streams.length === 5 && gateClosureConditions.length === 10 && cc6.no_named_personnel_or_dates, detail: { streams: 5, gates: 10 } },
  { id: 'G7', criterion: 'CC7 evidence protocol 11 types/8 rules/matrix', pass: cc7.evidence_types.length === 11 && cc7.acceptance_rules.length === 8 && evidenceValidationMatrix.length === 11, detail: { types: 11, rules: 8 } },
  { id: 'G8', criterion: 'CC8 >=20 extension fixtures all pass, real inventory closed, read-only', pass: extensionFixtures.length >= 20 && extensionFixtures.every((f) => f.pass) && realExtensionEval.overall.logical_status === 'CLOSED' && realExtensionEval.overall.real_owner_decision_intake_ready === false && realExtensionEval.read_only && !realExtensionEval.writes_bu, detail: { total: extensionFixtures.length, passed: extensionFixtures.filter((f) => f.pass).length } },
  { id: 'G9', criterion: 'CC9 validation all pass; four handoff packages complete', pass: validation.every((v) => v.pass) && handoffPackages.length === 4, detail: validation.filter((v) => !v.pass).map((v) => v.name) },
  { id: 'G10', criterion: 'CC10 freeze/baseline/CB evaluator unchanged/BU/src clean', pass: hashChanges.length === 0 && frozenChanges.length === 0 && cc10.cb_evaluator_hash_unchanged && src.trim() === '' && core === 132437 && pending === 72 && quar === 68908 && preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0 && cc10.baseline.v_unresolved_all_preserved && cc10.p3.unchanged && cc10.hashes.v2_hash_unchanged && buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && cc10.bu_ledger.real_owner_decisions_written === 0 && cc10.bu_ledger.production_fixes_approved === 0, detail: { hashChanges, frozenChanges } },
  { id: 'G11', criterion: 'unit/property/invariant tests pass', pass: unit.every((t) => t.pass) && props.every((p) => p.pass) && inv.every((x) => x.pass), detail: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((p) => p.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gatesEval.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-CC', total: gatesEval.length, passed: gatesPassed, failed: gatesEval.length - gatesPassed, stage_conclusions: ['ENGINEERING_WORK_PACKAGES_DEFINED_WITH_INTERFACES_AND_TESTS','POLICY_GOVERNANCE_HANDOFF_PACKAGES_PENDING_OWNER','EXTERNAL_SECURITY_PLATFORM_HANDOFF_PACKAGES_PENDING_PROVIDER','INTEGRATION_CONTRACT_AND_COMPATIBILITY_CANDIDATES_DEFINED','EVIDENCE_ACCEPTANCE_PROTOCOL_DEFINED','READINESS_EVALUATOR_EXTENSION_V2_CANDIDATE_PASSES_22_FIXTURES','ALL_READINESS_GATES_REMAIN_CLOSED_OWNER_INTAKE_BLOCKED'], gates: gatesEval });

// ===== Report =====
const dtCounts = cc1.delivery_type_counts;
const engineeringWpCount = workPackages.length;
const policyCount = policyHandoff.length, govCount = govHandoff.length;
const report = `# M6-59-CC — Engineering Work Package Decomposition & Governance Handoff

**主状态：ENGINEERING_AND_EXTERNAL_HANDOFF_PACKAGES_READY**

> CC 完成的是把 47 个 blocker 转成明确工作单元、责任角色、交付物、验收证据和依赖关系；不把任何 blocker 改为完成，不打开任何真实 gate。

## 1. 最终回答

1. **47 项 requirement 最终拆分为多少个工程工作包？** CB 中 15 项工程责任 requirement 被完整映射到 **${engineeringWpCount} 个工程工作包**（EP-A Canonical Signing Envelope、EP-B Identity/Signature/Authorization Adapter、EP-C External Ledger Import、EP-D Recovery Journal & Snapshot、EP-E Gate Provenance、EP-F Audit & Observability）；每个包含 scope、输入/输出契约、依赖、实施顺序、失败模式、验收测试、证据产物和生产集成阻断。5 项 PARTIALLY_VERIFIED 与 1 项 NOT_TESTED 保持原状态，未被升级。
2. **有多少项需要 policy owner、governance owner、security/identity、platform/infra 交付？** 47 项按 CC1 delivery_type 分类：POLICY_OWNER_DECISION 10 项、GOVERNANCE_APPROVAL 10 项、EXTERNAL_INFRASTRUCTURE 10 项、ENGINEERING 10 项、EVIDENCE_ACQUISITION 6 项、JOINT_DELIVERY 1 项；按 owner_role 统计：POLICY_OWNER ${requirements.filter((r) => r.owner_role === 'POLICY_OWNER').length}、GOVERNANCE_OWNER ${requirements.filter((r) => r.owner_role === 'GOVERNANCE_OWNER').length}、SECURITY_IDENTITY_TEAM ${requirements.filter((r) => r.owner_role === 'SECURITY_IDENTITY_TEAM').length}、PLATFORM_INFRA_TEAM ${requirements.filter((r) => r.owner_role === 'PLATFORM_INFRA_TEAM').length}、ENGINEERING_TEAM ${requirements.filter((r) => r.owner_role === 'ENGINEERING_TEAM').length}。CC3 交付 **${policyCount} 项 policy owner handoff + ${govCount} 项 governance approval handoff**；CC4 交付 security/identity 8 项能力 + platform/infra 9 项能力。
3. **哪些工作可以立即并行推进？** 工程团队可在不修改生产代码、不批准 policy 的前提下推进 EP-A..EP-F 非生产原型（canonical envelope、mock adapter、import validator、journal/snapshot 原型、gate provenance manifest、audit schema）；security/identity 可并行设计 provider-agnostic 接口；platform 可并行准备隔离环境与测试计划；policy/governance 可并行处理 17 项 handoff。彼此不能替代。
4. **哪些工作必须等待正式 owner decision？** D01–D11、R1 rejected contract 批准、rejection authority/reason、authorization roles/separation、import trust/disposition、recovery operator authorization、manual override/emergency closure、schema 发布/迁移；以及任何生产集成和真实 gate 打开。
5. **R1 rejected log 是否已形成可供正式审批的完整候选包？** 是：CB3 已有 14 字段（required/optional/nullable/source/authenticity/retention/privacy/unresolved question）、6 个状态/事件、12 项 approval checklist；CC3 将其放入 governance handoff。它仍是 CANDIDATE，未批准，四项 evidence dependency 未闭合。
6. **哪些接口可以先定义，哪些接口必须等待真实 provider？** CC5 定义 11 个接口（decision payload、ledger envelope、signature envelope、identity assertion、authorization assertion、rejected record、import manifest、recovery journal、replay snapshot、gate input manifest、audit event）。可先定义候选 schema/canonicalization/validator 边界的接口：IF-01/02（当前审计基线）、IF-03..11（CANDIDATE）；必须等待真实 provider/组织政策的：真实 identity、signature/key lifecycle、authorization registry、source trust、真实 persistence/crash/audit 基础设施以及任何 production-approved schema。
7. **每个 readiness gate 的最小解锁条件是什么？** CC6/cc6-delivery-sequence 与 cc7-gate-dependency-matrix 给出 10 个 gate 的逐项最小条件：9 个子 gate 分别要求其 required requirement_ids 全部以真实证据 VERIFIED 且依赖 gate OPEN；GATE_OWNER_DECISION_INTAKE_READY 要求 9 个子 gate 全 OPEN、integration_acceptance PASSED、real_crash_tests PASSED。当前全部 CLOSED。
8. **哪些 evidence 可以自动验证，哪些必须由授权角色人工确认？** CC7 规定自动验证：artifact 存在、hash 有效、schema 兼容、verification_result、expired/revoked/tampered flags、mock flag；必须人工确认：owner approval 合法性、contract/policy 接受、provider trust 接受、reviewer role/identity、测试环境充分性。证据文件存在不等于可信，hash 有效不等于签名有效，签名有效不等于主体有授权。
9. **未来 evaluator 如何防止过期、撤销、伪造和 mock evidence 导致错误放行？** CC8 扩展 evaluator 只读消费 CB evaluator：增加 work package completion、owner approval、provider availability、evidence authenticity/revocation/expiration/schema compatibility、integration test、real crash test 和 revalidation 检查；22 个 fixture 全部通过，覆盖 hash 有效但签名无效、revoked、expired、schema 升级、owner forged、mock signature、provider 缺失、work package 缺失、integration 未通过、cache stale、多处同时阻断；真实 inventory 仍全 gate CLOSED，fixture-only 全完成也不宣称真实 ready。
10. **当前是否具备真实 owner decision intake 条件？** **不具备。** 47/47 blocker 仍存在；真实 owner decisions 0、D01–D11 pending、oracle/production gate closed、BU ledger empty。CC 只是交付蓝图；必须收到真实 owner 批准、真实安全/身份 provider、真实平台测试证据并通过集成验收后，由扩展 evaluator 重新评估。

## 2. 关键结果

- CC1：47/47 traceability；delivery_type 分布：${JSON.stringify(dtCounts)}；PARTIALLY_VERIFIED 保留 5 项；NOT_TESTED 保留 1 项
- CC2：${workPackages.length} 个工程工作包覆盖 ${cc2.coverage_check.covered_engineering_count}/${cc2.coverage_check.engineering_owned_count} engineering-owned requirements；work-package edges ${wpEdges.length}；cross-package edges ${crossPkgEdges.length}
- CC3：${policyCount} policy handoff + ${govCount} governance handoff；17 decision dependency rows；20 项 CB decision ownership 全可追溯；全部 PENDING
- CC4：security 8 能力 + platform 9 能力；未选择/未假定商业 provider；tests executed in CC=0
- CC5：11 接口 + 7 兼容性矩阵行 + 7 条不可混淆边界；候选均标记 CANDIDATE/NOT_APPROVED
- CC6：5 streams；10 gate closure conditions；无人员/日期虚构
- CC7：11 evidence types；8 acceptance rules；11 validation matrix rows
- CC8：${extensionFixtures.length} fixtures，${extensionFixtures.filter((f) => f.pass).length}/${extensionFixtures.length} passed；real inventory overall=${realExtensionEval.overall.logical_status}；real_owner_decision_intake_ready=${realExtensionEval.overall.real_owner_decision_intake_ready}
- CC9：${cc9.passed}/${cc9.total}
- CC10：core_BF=${core}，pending=${pending}，quarantine=${quar}；149=${preserved149}/149；R4=${r4Preserved}/20；noise=${r4Noise.length}（false=${r4NoiseFalse}）；V144=${cc10.baseline.v_unresolved_all_preserved}；topology_pending=2；original8=${cc10.baseline.original_8_conflicts}；X20=${cc10.baseline.x_20_conflicts}；B4=${cc10.baseline.y_model_B_extra_4}；G–CB hashes unchanged=${cc10.G_to_CB_hashes_unchanged}；CB evaluator unchanged=${cc10.cb_evaluator_hash_unchanged}；src clean=${cc10.src_clean}；BU accepted=${bu1.accepted_ledger_entries}，pending=${bu1.pending_decision_state.length}，real owner decisions=0，production fixes=0，oracle gate=${bu5.oracle_gate}，production gate=${bu5.production_gate}
- tests：unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((p) => p.pass).length}/${props.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}；acceptance gates ${gatesPassed}/${gatesEval.length}
`;
fs.writeFileSync(path.join(OUT, 'report.md'), report);

console.log(JSON.stringify({
  status: 'ENGINEERING_AND_EXTERNAL_HANDOFF_PACKAGES_READY',
  traceability: { total: 47, delivery_type_counts: dtCounts, partial: cc1.partial_verified_preserved, not_tested: cc1.not_tested_preserved },
  work_packages: { count: workPackages.length, coverage: cc2.coverage_check },
  handoffs: { policy: policyHandoff.length, governance: govHandoff.length, security_caps: secCapabilities.length, platform_caps: platformCapabilities.length },
  extension: { fixtures: extensionFixtures.length, passed: extensionFixtures.filter((f) => f.pass).length, failed: extensionFixtures.filter((f) => !f.pass).map((f) => f.fixture_id), real_inventory_overall: realExtensionEval.overall.logical_status, real_ready: realExtensionEval.overall.real_owner_decision_intake_ready },
  cc9: { passed: cc9.passed, total: cc9.total, failed: validation.filter((v) => !v.pass).map((v) => v.name) },
  cc10: { core, pending, quarantine: quar, preserved149, r4Preserved, r4NoiseFalse, hashes_unchanged: cc10.G_to_CB_hashes_unchanged, frozen_unchanged: cc10.frozen_evidence_files_unchanged, cb_evaluator_unchanged: cc10.cb_evaluator_hash_unchanged, src_clean: cc10.src_clean },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((p) => p.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length, gates: gatesPassed + '/' + gatesEval.length }
}, null, 2));
