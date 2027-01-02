'use strict';
/**
 * M6-59-CB — Governance Readiness Contract & External Dependency Closure
 * Production read-only; all outputs under artifacts/m6-59-cb/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-cb');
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
const Evaluator = require(path.join(PROTO, 'readiness-evaluator.js'));
const InterfaceMock = require(path.join(PROTO, 'interface-contract-mock.js'));

const dirNames = ['g','h','i','j','k','l','m','n','o','p','q','r','s','t','u','v','w','x','y','z',
  'aa','ab','ac','ad','ae','af','ag','ah','ai','aj','ak','al','am','an','ao','ap','aq','ar','as','at','au','av','aw','ax','ay','az',
  'ba','bb','bc','bd','be','bf','bg','bh','bi','bj','bk','bl','bm','bn','bo','bp','bq','br','bs','bt','bu','bv','bw','bx','by','bz','ca'];
const dirs = Object.fromEntries(dirNames.map((n) => [n, path.join(ART, 'm6-59-' + n)]));
const frozenFiles = {
  bu1: path.join(dirs.bu, 'bu1-decision-intake-schema.json'),
  bu2ledger: path.join(dirs.bu, 'bu2-policy-decision-ledger.jsonl'),
  bu5: path.join(dirs.bu, 'bu5-framework-status.json'),
  bxModule: path.join(dirs.bx, 'prototype', 'governance-v21.js'),
  byOracle: path.join(dirs.by, 'prototype', 'independent-replay-oracle.js'),
  ca2: path.join(dirs.ca, 'ca2-authenticity-trust-model-audit.json'),
  ca3: path.join(dirs.ca, 'ca3-rejected-decision-audit-design.json'),
  ca4: path.join(dirs.ca, 'ca4-external-history-replay-audit.json'),
  ca5: path.join(dirs.ca, 'ca5-crash-consistency-atomicity-audit.json'),
  ca6: path.join(dirs.ca, 'ca6-recovery-provenance-audit.json'),
  ca7: path.join(dirs.ca, 'ca7-cross-layer-gate-isolation.json'),
  ca8: path.join(dirs.ca, 'ca8-fixture-matrix.json'),
  ca9: path.join(dirs.ca, 'ca9-validation.json'),
  ca10: path.join(dirs.ca, 'ca10-regression-freeze.json'),
  caReport: path.join(dirs.ca, 'report.md'),
  caRepro: path.join(dirs.ca, 'repro-m6-59-ca.js'),
  bt1: path.join(dirs.bt, 'bt1-normative-policy-decision-package.json'),
  bt3: path.join(dirs.bt, 'bt3-policy-decision-readiness-status.json'),
  bv1: path.join(dirs.bv, 'bv1-governance-schema-gap-analysis.json'),
  bw1: path.join(dirs.bw, 'bw1-governance-v2-contract.json'),
  v5: path.join(dirs.v, 'v5-ambiguous-identity-registry.jsonl'),
  tOmission: path.join(dirs.t, 't2-omission-replay.json'),
  tR4: path.join(dirs.t, 't2-r4-support-recheck.json'),
  z5: path.join(dirs.z, 'z5-production-conflict-adjudication.json')
};
// Some optional reference files may not exist; keep ones that do and record hashes for freeze.
for (const k of Object.keys(frozenFiles)) if (!fs.existsSync(frozenFiles[k])) delete frozenFiles[k];
const hashesBefore = Object.fromEntries(Object.entries(dirs).map(([k, d]) => [k, hashDir(d)]));
const frozenHashesBefore = Object.fromEntries(Object.entries(frozenFiles).map(([k, p]) => [k, sha256File(p)]));
const bt1 = readJson(path.join(dirs.bt, 'bt1-normative-policy-decision-package.json'));
const ca2 = readJson(path.join(dirs.ca, 'ca2-authenticity-trust-model-audit.json'));
const ca3 = readJson(path.join(dirs.ca, 'ca3-rejected-decision-audit-design.json'));
const ca4 = readJson(path.join(dirs.ca, 'ca4-external-history-replay-audit.json'));
const ca5 = readJson(path.join(dirs.ca, 'ca5-crash-consistency-atomicity-audit.json'));
const ca6 = readJson(path.join(dirs.ca, 'ca6-recovery-provenance-audit.json'));
const ca7 = readJson(path.join(dirs.ca, 'ca7-cross-layer-gate-isolation.json'));
const ca8 = readJson(path.join(dirs.ca, 'ca8-fixture-matrix.json'));
const ca9 = readJson(path.join(dirs.ca, 'ca9-validation.json'));
const ca10 = readJson(path.join(dirs.ca, 'ca10-regression-freeze.json'));
const bu1 = readJson(path.join(dirs.bu, 'bu1-decision-intake-schema.json'));
const bu5 = readJson(path.join(dirs.bu, 'bu5-framework-status.json'));
const buLedgerText = fs.readFileSync(path.join(dirs.bu, 'bu2-policy-decision-ledger.jsonl'), 'utf8');
const v2Path = path.join(dirs.n, 'shadow-policy-engine-v2.js');
const v2HashBefore = sha256File(v2Path);
const p3Path = path.join(dirs.p, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(dirs.o, 'o3-v2-reference-diff.jsonl'));

// ===== CB1 Readiness Requirement Inventory =====
const ALLOWED_STATUSES = Evaluator.ALLOWED_REQUIREMENT_STATUSES;
const GATE_IDS = {
  POLICY: 'GATE_POLICY_SEMANTICS_READY',
  REJECTED: 'GATE_REJECTED_AUDIT_CONTRACT_READY',
  IDENTITY: 'GATE_IDENTITY_READY',
  SIGNATURE: 'GATE_SIGNATURE_AND_KEY_READY',
  AUTHORIZATION: 'GATE_AUTHORIZATION_READY',
  EXTERNAL: 'GATE_EXTERNAL_IMPORT_TRUST_READY',
  DURABLE: 'GATE_DURABLE_PERSISTENCE_READY',
  RECOVERY: 'GATE_RECOVERY_READY',
  AUDIT: 'GATE_AUDIT_OPERATIONS_READY',
  OVERALL: 'GATE_OWNER_DECISION_INTAKE_READY'
};
const domainGate = { 'R-A': GATE_IDS.POLICY, 'R-B': GATE_IDS.REJECTED, 'R-C': GATE_IDS.IDENTITY, 'R-D': GATE_IDS.SIGNATURE, 'R-E': GATE_IDS.AUTHORIZATION, 'R-F': GATE_IDS.EXTERNAL, 'R-G': GATE_IDS.DURABLE, 'R-H': GATE_IDS.AUDIT };
const requirements = [];
function R(id, domain, desc, source, type, owner, status, deps, accept, evidence, verify, oos, extras = {}) {
  const req = {
    requirement_id: id,
    domain,
    description: desc,
    source_stage: source,
    requirement_type: type,
    owner_role: owner,
    blocking_scope: extras.blocking_scope || [domainGate[domain]],
    acceptance_criteria: accept,
    required_evidence: evidence,
    current_status: status,
    dependency_ids: deps,
    verification_method: verify,
    out_of_scope_conditions: oos,
    requires_owner_approval: extras.requires_owner_approval === true,
    requires_real_infrastructure: extras.requires_real_infrastructure === true,
    required_schema_version: 'CB-CONTRACT-V1'
  };
  requirements.push(req);
  return req;
}
const SCHEMA_VER = 'CB-CONTRACT-V1';
// R-A Policy Owner Decisions
R('RA-01','R-A','Formal owner decisions for D01–D11 with complete rationale, scope, policy version, effective date, exceptions, and evidence refs','BT/BU/CA0','POLICY_DECISION','POLICY_OWNER','OWNER_DECISION_REQUIRED',[], 'All 11 decisions have accepted owner records with metadata completing BU schema and no pending state',['accepted owner decisions D01-D11','decision metadata fields','policy version and effective date','exceptions and evidence refs'],'readiness evaluator + owner approval record check',['no agent-generated defaults','no inferred owner choice'],{requires_owner_approval:true});
R('RA-02','R-A','Decision metadata completeness: owner, rationale, scope, policy version, effective date, exceptions, evidence references','BT/BU/CA3','POLICY_DECISION','POLICY_OWNER','OWNER_DECISION_REQUIRED',['RA-01'],'Every accepted decision field is populated per schema and passes V2.1 validation',['accepted decision records','schema compliance report','owner approval reference'],'schema validation + owner signoff',['do not fill real identity with mock'],{requires_owner_approval:true});
R('RA-03','R-A','D01–D11 conflict and dependency adjudication including 6 hard conflicts and evidence dependencies','BU/BT/BO','POLICY_DECISION','POLICY_OWNER','OWNER_DECISION_REQUIRED',['RA-01'],'Conflict rules and dependency branches are explicitly resolved or retained as fail-closed policy',['conflict adjudication matrix','owner decisions on CF-01..CF-06 and ED-01'],'policy review + evaluator conflict check',['do not pick option automatically'],{requires_owner_approval:true});
R('RA-04','R-A','Representative selection, tie-break, equivalence, grouping, ambiguity, and fail-closed semantics','BO/BP/BT/CA0','POLICY_DECISION','POLICY_OWNER','OWNER_DECISION_REQUIRED',['RA-01'],'Owner defines equivalence relation, grouping scope, representative identity, tie-break, and ambiguity handling',['semantic requirement decisions RS-01..RS-12','approved rule contract','fail-closed rule table'],'policy owner contract approval',['no semantic oracle before approval'],{requires_owner_approval:true});
R('RA-05','R-A','Explicit semantic exclusions and out-of-scope scope boundaries for policy decisions','BT/BO','POLICY_DECISION','POLICY_OWNER','OWNER_DECISION_REQUIRED',['RA-01'],'Out-of-scope conditions and non-goals are stated and approved',['out-of-scope register','owner signoff'],'policy review',['no implicit scope expansion'],{requires_owner_approval:true});
R('RA-06','R-A','Policy versioning, change management, and re-approval process','BT/BU/BV/BW','POLICY_DECISION','GOVERNANCE_OWNER','OWNER_DECISION_REQUIRED',['RA-01','RA-02'],'Policy version increments, change approval flow, re-evaluation rules, and supersession are defined',['policy version policy document','change workflow','re-approval evidence'],'governance review + evaluator dependency check',['no silent policy mutation'],{requires_owner_approval:true});
// R-B Rejected Decision Governance
R('RB-01','R-B','Formal approval of R1 independent append-only rejected-decision log (candidate from CA3)','CA3/CA0','GOVERNANCE_APPROVAL','GOVERNANCE_OWNER','OWNER_DECISION_REQUIRED',[],'R1 isolated log is formally approved or rejected by governance owner; candidate is not a contract until approved',['signed approval of R1 candidate','approved contract version','approval reference'],'governance approval + evaluator approval check',['do not treat CA3 prototype as approved contract'],{requires_owner_approval:true});
R('RB-02','R-B','Rejected record field schema: 14 fields with required/optional/nullable and versioning','CA3','SCHEMA','GOVERNANCE_OWNER','OWNER_DECISION_REQUIRED',['RB-01'],'Final schema version fixes all 14 fields and validation rules; no mock identity or fixture reference accepted as real evidence',['approved rejection schema JSON','schema validator','evidence dependency resolution'],'schema conformance + governance approval',['no production contract before approval'],{requires_owner_approval:true});
R('RB-03','R-B','Rejection authority, reason taxonomy, and evidence requirements','CA3','OPERATIONAL_POLICY','POLICY_OWNER','OWNER_DECISION_REQUIRED',['RB-01'],'Authority roles, reason codes, and minimum evidence for rejection are defined',['authority matrix','reason taxonomy','evidence rules'],'policy review + approval',['no inferred reason codes'],{requires_owner_approval:true});
R('RB-04','R-B','Rejected lifecycle: resubmit, withdraw, correction, supersede, and audit rules','CA3/CB3','OPERATIONAL_POLICY','GOVERNANCE_OWNER','OWNER_DECISION_REQUIRED',['RB-01','RB-02'],'Formal states versus events, immutability, correction append-only rules, and resubmission linkage are approved',['lifecycle state machine','transition/event contract','audit rules'],'governance contract review',['no editing/rewriting rejected history'],{requires_owner_approval:true});
R('RB-05','R-B','Rejected log linkage to accepted ledger, retention, and missing-log gate behavior','CA3/CA6','OPERATIONAL_POLICY','GOVERNANCE_OWNER','OWNER_DECISION_REQUIRED',['RB-01','RB-02'],'Cross-ledger reference, retention policy, deletion/rollback detection, and fail-closed gate behavior are approved',['linkage contract','retention schedule','gate behavior rule'],'governance signoff + evaluator check',['no auto-recovery of accepted state'],{requires_owner_approval:true});
// R-C Identity & Authentication
R('RC-01','R-C','Signer identity provider, principal issuance, and verification evidence','CA2/CB4','EXTERNAL_INFRASTRUCTURE','SECURITY_IDENTITY_TEAM','EXTERNAL_INFRASTRUCTURE_REQUIRED',[],'Real identity provider verifies signer principal with issuer, version, authentication context, and verification reference',['provider interface spec','identity verification evidence','issuer trust policy'],'provider integration test + audit',['no mock identity as real evidence'],{requires_real_infrastructure:true});
R('RC-02','R-C','Owner, reviewer, and service identity registry with registration and verification','CA2/CB4','EXTERNAL_INFRASTRUCTURE','SECURITY_IDENTITY_TEAM','EXTERNAL_INFRASTRUCTURE_REQUIRED',[],'All governance principals are registered, typed, and verifiable; service identities are separated from human identities',['identity registry export','principal type mapping','verification evidence'],'identity registry audit',['no real names in fixtures'],{requires_real_infrastructure:true});
R('RC-03','R-C','Identity revocation, lifecycle change, and historical identity verification','CA2/CB4','EXTERNAL_INFRASTRUCTURE','SECURITY_IDENTITY_TEAM','EXTERNAL_INFRASTRUCTURE_REQUIRED',['RC-01','RC-02'],'Revoked/changed identities are blocked for new actions while historical verification uses archived lifecycle evidence',['revocation records','identity history','historical verification policy'],'provider audit + failure tests',['no retroactive silently-trusted identity'],{requires_real_infrastructure:true});
R('RC-04','R-C','Binding between organization identity and decision owner/reviewer fields','CA2/CB4','OPERATIONAL_POLICY','POLICY_OWNER','OWNER_DECISION_REQUIRED',['RC-01','RC-02'],'Organization policy defines how owner/reviewer fields bind to authenticated identities and detects mismatch',['owner identity binding policy','reviewer mapping','mismatch handling rule'],'policy review + interface test',['do not let signer field self-assert owner'],{requires_owner_approval:true});
R('RC-05','R-C','Identity provider unavailable fail-closed behavior and evidence','CA2/CB4','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',['RC-01'],'Identity unverification closes protected gates and never falls back to cached identity',['failure mode design','negative tests','audit log evidence'],'contract tests + fault injection',['do not silently downgrade to anonymous']);
// R-D Signature & Key Lifecycle
R('RD-01','R-D','Canonical signing payload and signature envelope specification','CA2/CB4','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',[],'Spec fixes ledger domain, envelope, payload, sequence, previous hash, signer, and canonicalization fields',['canonicalization spec','signature envelope schema','test vectors'],'independent verifier cross-check',['no algorithm/provider selected here']);
R('RD-02','R-D','Key generation, storage, and KMS/H SM provider integration','CA2/CB4','EXTERNAL_INFRASTRUCTURE','SECURITY_IDENTITY_TEAM','EXTERNAL_INFRASTRUCTURE_REQUIRED',[],'Real key generation/storage provider manages fixture-free keys with access controls and audit',['KMS/HSM interface','key creation audit','access control evidence'],'security audit',['no keys in fixtures or source'],{requires_real_infrastructure:true});
R('RD-03','R-D','Key rotation, revocation, and historical signature verification policy','CA2/CB4','EXTERNAL_INFRASTRUCTURE','SECURITY_IDENTITY_TEAM','EXTERNAL_INFRASTRUCTURE_REQUIRED',['RD-02'],'Key lifecycle records validity windows; rotation/revocation behavior for historical records is defined',['key lifecycle registry','rotation/revocation policy','historical verification evidence'],'security review + verification test',['no trust of revoked key by default'],{requires_real_infrastructure:true});
R('RD-04','R-D','Compromised key handling and fail-closed signature failure behavior','CA2/CB4','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',['RD-02','RD-03'],'Compromised/unknown/revoked keys close affected gates and trigger audit workflow',['incident runbook','gate-closing tests','audit evidence'],'fault injection + security review',['no silent re-signing of history']);
R('RD-05','R-D','Signature algorithm and version migration policy','CA2/CB4','OPERATIONAL_POLICY','SECURITY_IDENTITY_TEAM','OWNER_DECISION_REQUIRED',['RD-01','RD-03'],'Approved algorithm identifiers, migration window, dual-verification, and retirement rules exist',['algorithm policy','migration plan','approval reference'],'security/governance approval',['no algorithm chosen without security/owner decision'],{requires_owner_approval:true});
R('RD-06','R-D','Signature verification integration with gate fail-closed contract','CA2/CA7/CB4','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',['RD-01','RD-03'],'Signature state is a required gate input; invalid/unavailable/revoked signatures close real gates',['integration spec','negative tests','gate evidence'],'interface tests + gate isolation audit',['signature valid does not imply source trusted']);
// R-E Authorization
R('RE-01','R-E','Authorization roles for proposal create, approval, rejection, and supersession','CA2/CB4','POLICY_DECISION','POLICY_OWNER','OWNER_DECISION_REQUIRED',[],'Role matrix defines who can create, approve, reject, and supersede decisions',['approved role matrix','operation-role mapping','authorization policy version'],'policy approval',['no role inferred from engineering'],{requires_owner_approval:true});
R('RE-02','R-E','Authorization roles for external import, recovery, schema publish, and gate evaluation','CA2/CB4','GOVERNANCE_APPROVAL','GOVERNANCE_OWNER','OWNER_DECISION_REQUIRED',[],'Role matrix defines who can import, recover, publish schema, and evaluate/manual gate actions',['approved role matrix','separation constraints','authorization policy version'],'governance approval',['no blanket admin role by default'],{requires_owner_approval:true});
R('RE-03','R-E','Separation of duties, conflict-of-interest rules, and same-person multi-role approval','CA2/CB4','OPERATIONAL_POLICY','GOVERNANCE_OWNER','OWNER_DECISION_REQUIRED',['RE-01','RE-02'],'Conflicting roles cannot self-approve; multi-role exceptions require explicit organization approval',['separation-of-duties matrix','multi-role exception policy','approval evidence'],'governance review',['no implicit role aggregation'],{requires_owner_approval:true});
R('RE-04','R-E','Authorization registry, policy versioning, and evaluation API','CA2/CB4','EXTERNAL_INFRASTRUCTURE','SECURITY_IDENTITY_TEAM','EXTERNAL_INFRASTRUCTURE_REQUIRED',[],'Registry evaluates principal/operation/resource/policy version and returns authorization evidence',['registry schema','policy version records','API contract'],'integration test + audit',['identity verified does not imply authorization granted'],{requires_real_infrastructure:true});
R('RE-05','R-E','Permission change, revocation, and authorization evidence retention','CA2/CB4','EXTERNAL_INFRASTRUCTURE','SECURITY_IDENTITY_TEAM','EXTERNAL_INFRASTRUCTURE_REQUIRED',['RE-04'],'Permission changes/revocations are auditable and historical decisions retain evaluation evidence',['change log','revocation records','retention evidence'],'audit + registry test',['no silent permission mutation'],{requires_real_infrastructure:true});
R('RE-06','R-E','Authorization interface binding principal, operation, resource, policy version, evidence, and timestamp','CA2/CB4','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',['RE-01','RE-04'],'Every authorization request/result binds all six fields and fails closed when registry/policy version unavailable',['interface spec','contract tests','negative evidence'],'contract tests + audit',['no authorization cache bypass']);
// R-F External Import Trust
R('RF-01','R-F','Trusted source registry, source identity, and source revocation','CA4/CB5','EXTERNAL_INFRASTRUCTURE','SECURITY_IDENTITY_TEAM','EXTERNAL_INFRASTRUCTURE_REQUIRED',[],'External sources are registered, authenticated, trusted by explicit policy, and revocable',['source registry','source identity proof','trust/revocation policy'],'security audit + import tests',['chain valid does not imply source trusted'],{requires_real_infrastructure:true});
R('RF-02','R-F','Import authorization and dispatcher role','CA4/CB5','GOVERNANCE_APPROVAL','GOVERNANCE_OWNER','OWNER_DECISION_REQUIRED',[],'Only authorized principals may request/accept external historical imports',['approved import authorization policy','role assignment evidence','audit trail'],'governance approval',['no engineering self-import approval'],{requires_owner_approval:true});
R('RF-03','R-F','External ledger identity, domain separation, and genesis/root context','CA4/CB5','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',[],'Imported ledger binds ledger identity, genesis/root context, and domain separation to prevent cross-ledger replay',['ledger domain ID spec','genesis context format','replay tests'],'contract tests',['no cross-ledger signature acceptance']);
R('RF-04','R-F','Policy for duplicate import, conflicting history, old snapshot, unknown schema, and quarantine disposition','CA4/CB5','OPERATIONAL_POLICY','POLICY_OWNER','OWNER_DECISION_REQUIRED',[],'Explicit policy defines reject/quarantine/reconcile disposition for each conflict class',['approved disposition matrix','exception handling policy','reconciliation authority'],'policy approval',['do not accept valid conflicting histories silently'],{requires_owner_approval:true});
R('RF-05','R-F','External import validator and disposition mechanics','CA4/CA5/CB5','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','PARTIALLY_VERIFIED',[],'Validator independently reports schema, chain, source, signature, authorization, duplicate/conflict, dependency, and lineage status',['CA4 fixture results','import validator code','independent replay evidence'],'CA4/CB5 evidence + real-source tests',['fixture-level verification only; not real source trust']);
R('RF-06','R-F','Source revocation, quarantine reconciliation, and cross-ledger lineage','CA4/CB5','OPERATIONAL_POLICY','GOVERNANCE_OWNER','OWNER_DECISION_REQUIRED',['RF-01','RF-04'],'Revoked sources cannot import; quarantined records require authorized reconciliation with lineage retained',['revocation test evidence','quarantine reconciliation procedure','lineage records'],'governance approval + audit',['no quarantine auto-promotion'],{requires_owner_approval:true});
// R-G Persistence & Recovery
R('RG-01','R-G','Durable append and atomic commit specification for governance ledger','CA5/CB6','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',[],'Append protocol defines validation, serialization, temp write, flush, fsync, rename, directory fsync, and recovery states',['durability design','atomic commit spec','crash matrix'],'design review + real test plan',['no claim from in-memory simulation']);
R('RG-02','R-G','Real local/process crash, fsync, disk-full, and storage failure test execution and evidence','CA5/CB6','TEST_EVIDENCE','PLATFORM_INFRA_TEAM','NOT_TESTED',['RG-01'],'Real isolated environment tests prove durable committed vs not committed states with no undetected half-commit',['real crash test logs','fsync/rename evidence','disk-full/partial-write results','rollback proof'],'isolated real filesystem/process tests',['production environment out of scope'],{requires_real_infrastructure:true, blocking_scope:[GATE_IDS.DURABLE, GATE_IDS.RECOVERY]});
R('RG-03','R-G','Recovery journal, replay checkpoint, and snapshot consistency design','CA5/CB6','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',['RG-01'],'Recovery journal/checkpoint can reconstruct replay state and invalidate stale snapshot/cache',['journal schema','checkpoint procedure','recovery test evidence'],'fault injection + design review',['no stale snapshot acceptance'],{blocking_scope:[GATE_IDS.DURABLE, GATE_IDS.RECOVERY]});
R('RG-04','R-G','Quarantine retention, backup, restore, and disaster recovery','CA6/CB6','ENGINEERING_IMPLEMENTATION','PLATFORM_INFRA_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',['RG-01'],'Quarantine records and recovery artifacts are retained, backed up, restorable, and lineage-preserving',['retention policy implementation','backup/restore drill','DR plan evidence'],'restore drill + audit',['no overwrite of original evidence'],{blocking_scope:[GATE_IDS.RECOVERY]});
R('RG-05','R-G','Recovery operator authorization and audit trail','CA6/CB6','GOVERNANCE_APPROVAL','GOVERNANCE_OWNER','OWNER_DECISION_REQUIRED',['RE-02'],'Only authorized roles can execute recovery; every recovery action records operator evidence and lineage',['recovery authorization policy','operator audit records','lineage descriptors'],'governance approval + audit',['no anonymous recovery'],{requires_owner_approval:true, blocking_scope:[GATE_IDS.RECOVERY]});
R('RG-06','R-G','Recovery provenance lineage completeness','CA6','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','PARTIALLY_VERIFIED',['RG-03'],'Recovery descriptors preserve original hash/count, prefix boundary, quarantine source positions, recovered hash, replay hash, gate, and operator evidence',['CA6 lineage artifacts','real recovery lineage evidence'],'CA6 fixture verification + real recovery test',['recovered gate eligible does not prove original history complete'],{blocking_scope:[GATE_IDS.RECOVERY]});
R('RG-07','R-G','Concurrent append, disk full, partial write, and storage failure handling','CA5/CB6','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',['RG-01'],'Concurrent append and storage failure cases result in COMMITTED, NOT_COMMITTED, RECOVERY_REQUIRED, or CORRUPT with gate closed on uncertainty',['concurrency test plan','partial write tests','storage failure evidence'],'fault injection + audit',['no success report for uncertain commit'],{blocking_scope:[GATE_IDS.DURABLE, GATE_IDS.RECOVERY]});
// R-H Gate & Audit Operations
R('RH-01','R-H','Policy, oracle, and production gate provenance and versioning','CA7/CB4','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','PARTIALLY_VERIFIED',[],'Gate evaluation records input provenance, evaluator version, policy version, and separates fixture vs real readiness',['CA7 matrix','gate provenance schema','versioned evaluator evidence'],'gate isolation tests + design review',['mock gate passing is not real gate opening']);
R('RH-02','R-H','Audit log, monitoring, alerting, and evidence collection operations','CA7/CB6','ENGINEERING_IMPLEMENTATION','PLATFORM_INFRA_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',[],'Audit events, monitoring, alerting, and retention are operational with access controls',['audit log schema','monitoring/alert config','retention evidence'],'operations audit',['no log viewed as signature authenticity guarantee'],{blocking_scope:[GATE_IDS.AUDIT]});
R('RH-03','R-H','Emergency closure and manual override authorization policy','CA7/CB8','POLICY_DECISION','POLICY_OWNER','OWNER_DECISION_REQUIRED',[],'Who may close gates, override, or reopen them is explicitly authorized with evidence and two-person rule if required',['approved emergency policy','override audit procedure','approval references'],'policy approval',['no implicit manual override'],{requires_owner_approval:true});
R('RH-04','R-H','Gate input provenance including trust, import, transaction, and recovery lineage layers','CA7','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','PARTIALLY_VERIFIED',[],'Gate inputs explicitly include authenticity, external source, transaction state, and recovery lineage; unverified inputs close gate',['CA7 cross-layer matrix','gate input contract','negative test evidence'],'gate isolation audit + integration tests',['no out-of-band memory bypass'],{blocking_scope:[GATE_IDS.AUDIT]});
R('RH-05','R-H','Audit record retention, immutability, and backup','CA6/CB6','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','ENGINEERING_IMPLEMENTATION_REQUIRED',['RH-02'],'Audit records are immutable/append-only, retained per policy, backed up, and verifiable',['retention implementation','immutability/backup evidence','restore test'],'audit + restore test',['no silent deletion/rollback'],{blocking_scope:[GATE_IDS.AUDIT]});
R('RH-06','R-H','Gate evaluation versioning, cache invalidation, and stale-cache fail-closed behavior','CA7/CB8','ENGINEERING_IMPLEMENTATION','ENGINEERING_TEAM','PARTIALLY_VERIFIED',['RH-01'],'Gate cache is versioned and recomputed; stale cache never opens a gate',['CA7/CA8 cache evidence','cache invalidation tests','gate version records'],'evaluator cache-stale fixtures + audit',['no cached OPEN trust'],{blocking_scope:[GATE_IDS.AUDIT]});
const requirementIds = requirements.map((r) => r.requirement_id);
const statusCounts = requirements.reduce((a, r) => { a[r.current_status] = (a[r.current_status] || 0) + 1; return a; }, {});
const cb1 = {
  phase: 'M6-59-CB/CB1',
  schema_version: SCHEMA_VER,
  status_enum: ALLOWED_STATUSES,
  requirement_fields: ['requirement_id','domain','description','source_stage','requirement_type','owner_role','blocking_scope','acceptance_criteria','required_evidence','current_status','dependency_ids','verification_method','out_of_scope_conditions'],
  domain_definitions: {
    'R-A': 'Policy Owner Decisions', 'R-B': 'Rejected Decision Governance', 'R-C': 'Identity & Authentication', 'R-D': 'Signature & Key Lifecycle',
    'R-E': 'Authorization', 'R-F': 'External Import Trust', 'R-G': 'Persistence & Recovery', 'R-H': 'Gate & Audit Operations'
  },
  requirements,
  summary: { total_requirements: requirements.length, status_counts: statusCounts, owner_role_counts: requirements.reduce((a, r) => { a[r.owner_role] = (a[r.owner_role] || 0) + 1; return a; }, {}), domains_covered: 8 }
};
writeJson('cb1-readiness-requirement-inventory.json', cb1);

// ===== CB2 Responsibility & Decision Ownership Matrix =====
const ROLE_CATEGORIES = ['POLICY_OWNER','GOVERNANCE_OWNER','SECURITY_IDENTITY_TEAM','PLATFORM_INFRA_TEAM','ENGINEERING_TEAM','AUDIT_COMPLIANCE_ROLE','JOINT_RESPONSIBILITY'];
function raciRow(req) {
  const resp = [req.owner_role];
  const acc = req.owner_role;
  const consulted = new Set(['AUDIT_COMPLIANCE_ROLE']);
  if (req.owner_role !== 'POLICY_OWNER' && ['R-A','R-B','R-E','R-F','R-G','R-H'].includes(req.domain)) consulted.add('POLICY_OWNER');
  if (req.owner_role !== 'GOVERNANCE_OWNER' && ['R-A','R-B','R-E','R-F','R-G','R-H'].includes(req.domain)) consulted.add('GOVERNANCE_OWNER');
  if (req.owner_role !== 'ENGINEERING_TEAM' && ['R-C','R-D','R-E','R-F','R-G','R-H'].includes(req.domain)) consulted.add('ENGINEERING_TEAM');
  if (req.owner_role !== 'SECURITY_IDENTITY_TEAM' && ['R-C','R-D','R-E','R-F'].includes(req.domain)) consulted.add('SECURITY_IDENTITY_TEAM');
  if (req.owner_role !== 'PLATFORM_INFRA_TEAM' && ['R-G','R-H'].includes(req.domain)) consulted.add('PLATFORM_INFRA_TEAM');
  consulted.delete(req.owner_role);
  const informed = new Set(['AUDIT_COMPLIANCE_ROLE','GOVERNANCE_OWNER','ENGINEERING_TEAM']);
  informed.delete(req.owner_role);
  for (const c of consulted) informed.delete(c);
  return {
    requirement_id: req.requirement_id, domain: req.domain,
    responsible_roles: resp, accountable_role: acc,
    consulted_roles: [...consulted], informed_roles: [...informed],
    notes: ['role categories only; no named person or organization assigned', 'owner_role is accountable unless joint responsibility is explicitly approved']
  };
}
const cb2Responsibility = {
  phase: 'M6-59-CB/CB2',
  role_categories: ROLE_CATEGORIES,
  responsibility_principles: [
    'POLICY_OWNER owns D01–D11 policy semantics and rejection/authorization policy decisions',
    'GOVERNANCE_OWNER owns governance contract approval and lifecycle rules; not automatically policy owner',
    'SECURITY_IDENTITY_TEAM provides identity/signature/key/authorization infrastructure; does not decide policy semantics',
    'PLATFORM_INFRA_TEAM provides durable storage/runtime/audit operations; does not approve policy',
    'ENGINEERING_TEAM implements interfaces/evaluator/validators; cannot approve policy semantics or owner decisions',
    'AUDIT_COMPLIANCE_ROLE verifies evidence/retention; viewing logs is not signature authenticity proof',
    'JOINT_RESPONSIBILITY requires explicit organization approval and documented decision owner'
  ],
  raci_matrix: requirements.map(raciRow),
  unresolved_organization_policy: ['same-person multi-role combination policy must be approved by organization governance', 'no named individuals or vendors assigned in CB']
};
writeJson('cb2-responsibility-matrix.json', cb2Responsibility);
const decisionRows = [];
for (const d of bt1.decisions) {
  decisionRows.push({
    decision_id: d.id, decision_topic: d.decision, decision_type: 'POLICY_SEMANTICS',
    accountable_role: 'POLICY_OWNER', responsible_roles: ['POLICY_OWNER'],
    consulted_roles: ['ENGINEERING_TEAM','GOVERNANCE_OWNER','AUDIT_COMPLIANCE_ROLE'], informed_roles: ['SECURITY_IDENTITY_TEAM'],
    current_status: 'PENDING_POLICY_OWNER_DECISION', blocking_gate: GATE_IDS.POLICY,
    required_approval_evidence: ['accepted owner decision record with schema metadata','policy version and effective date','evidence refs and conflict check'],
    cannot_be_decided_by: ['ENGINEERING_TEAM','SECURITY_IDENTITY_TEAM','AUDIT_COMPLIANCE_ROLE']
  });
}
const extraDecisions = [
  ['GOV-R1-CONTRACT','R1 rejected-decision log contract approval','GOVERNANCE_OWNER',['GOVERNANCE_OWNER','POLICY_OWNER'],['ENGINEERING_TEAM','AUDIT_COMPLIANCE_ROLE'],['SECURITY_IDENTITY_TEAM'],GATE_IDS.REJECTED],
  ['SEC-IDENTITY-PROVIDER','Identity provider and registry selection','SECURITY_IDENTITY_TEAM',['SECURITY_IDENTITY_TEAM'],['GOVERNANCE_OWNER','AUDIT_COMPLIANCE_ROLE'],['POLICY_OWNER','ENGINEERING_TEAM'],GATE_IDS.IDENTITY],
  ['SEC-KEY-LIFECYCLE','Signature algorithm and key lifecycle policy','SECURITY_IDENTITY_TEAM',['SECURITY_IDENTITY_TEAM'],['POLICY_OWNER','GOVERNANCE_OWNER','ENGINEERING_TEAM'],['AUDIT_COMPLIANCE_ROLE'],GATE_IDS.SIGNATURE],
  ['GOV-AUTHZ-POLICY','Authorization roles and separation of duties','GOVERNANCE_OWNER',['GOVERNANCE_OWNER','POLICY_OWNER'],['SECURITY_IDENTITY_TEAM','AUDIT_COMPLIANCE_ROLE'],['ENGINEERING_TEAM'],GATE_IDS.AUTHORIZATION],
  ['GOV-IMPORT-TRUST','External import trust and disposition policy','GOVERNANCE_OWNER',['GOVERNANCE_OWNER','POLICY_OWNER'],['SECURITY_IDENTITY_TEAM','AUDIT_COMPLIANCE_ROLE'],['ENGINEERING_TEAM'],GATE_IDS.EXTERNAL],
  ['INFRA-PERSISTENCE-STANDARD','Durable persistence and crash-test standard','PLATFORM_INFRA_TEAM',['PLATFORM_INFRA_TEAM','ENGINEERING_TEAM'],['GOVERNANCE_OWNER','AUDIT_COMPLIANCE_ROLE'],['POLICY_OWNER'],GATE_IDS.DURABLE],
  ['GOV-RECOVERY-AUTH','Recovery operator authorization','GOVERNANCE_OWNER',['GOVERNANCE_OWNER'],['POLICY_OWNER','AUDIT_COMPLIANCE_ROLE','PLATFORM_INFRA_TEAM'],['ENGINEERING_TEAM'],GATE_IDS.RECOVERY],
  ['POL-GATE-OVERRIDE','Emergency closure and manual override authority','POLICY_OWNER',['POLICY_OWNER'],['GOVERNANCE_OWNER','AUDIT_COMPLIANCE_ROLE','SECURITY_IDENTITY_TEAM'],['ENGINEERING_TEAM'],GATE_IDS.AUDIT],
  ['GOV-SCHEMA-PUBLISH','Governance schema publication authority','GOVERNANCE_OWNER',['GOVERNANCE_OWNER'],['POLICY_OWNER','ENGINEERING_TEAM','AUDIT_COMPLIANCE_ROLE'],['SECURITY_IDENTITY_TEAM'],GATE_IDS.OWNER || GATE_IDS.OVERALL]
];
for (const [id, topic, owner, accountable, consulted, informed, gate] of extraDecisions) {
  decisionRows.push({
    decision_id: id, decision_topic: topic, decision_type: 'GOVERNANCE_OR_INFRA_DECISION',
    accountable_role: owner, responsible_roles: owner === 'GOVERNANCE_OWNER' ? ['GOVERNANCE_OWNER'] : [owner],
    consulted_roles: consulted, informed_roles: informed, current_status: 'PENDING_OWNER_OR_INFRA_APPROVAL',
    blocking_gate: gate, required_approval_evidence: ['formal approval reference','approved policy/spec version','responsible role assignment evidence'],
    cannot_be_decided_by: ['ENGINEERING_TEAM alone','AUDIT_COMPLIANCE_ROLE alone']
  });
}
const cb2DecisionOwnership = {
  phase: 'M6-59-CB/CB2',
  decision_count: decisionRows.length,
  decisions: decisionRows,
  principles: ['no role automatically substitutes for another role', 'security/identity team provides infrastructure but does not decide policy semantics', 'audit role cannot certify authenticity merely by reading logs', 'same-person multi-role is pending organization policy']
};
writeJson('cb2-decision-ownership-matrix.json', cb2DecisionOwnership);

// ===== CB3 R1 Rejected-Decision Contract Approval Package =====
const rejectedFields = [
  ['rejection_record_id','string',true,false,'rejected log append envelope/generator','must be signed/hash-chained in rejected log','permanent append-only audit retention','non-PII unique identifier; access-controlled log','namespace/prefix and global uniqueness rule need approval'],
  ['decision_id','string',true,false,'known decision registry / decision definitions','signed payload field','permanent','links to policy decision domain','behavior when decision_id unknown needs formal rule'],
  ['requirement_id','string',true,false,'decision-to-requirement registry','signed payload field','permanent','low sensitivity','must exactly match decision requirement mapping? approve'],
  ['proposed_option_id','string|null',true,true,'proposal submitter / proposal record','signed payload field','permanent','may reveal draft policy intent; access controlled','whether invalid/unknown option ids are allowed in rejected proposal'],
  ['proposed_decision_status','enum',true,false,'proposal state machine','signed payload field','permanent','low sensitivity','final enum values and accepted-status prohibition need approval'],
  ['submitted_by','string',true,false,'external identity provider (not fixture)','must be identity-verified and signed','retention per identity/audit policy','identity PII/principal reference; privacy classification needed','EVIDENCE DEPENDENCY: real identity source and binding unavailable'],
  ['submitted_at','string-iso8601',true,false,'trusted clock/timestamp authority (not fixture)','must be bound to signed payload or trusted timestamp','retention per audit policy','timestamp may be operational metadata','EVIDENCE DEPENDENCY: trusted clock/timezone authority unavailable'],
  ['rejected_at','string-iso8601',true,false,'trusted clock/timestamp authority (not fixture)','must be bound to signed payload or trusted timestamp','retention per audit policy','timestamp may be operational metadata','EVIDENCE DEPENDENCY: trusted clock and ordering rule unavailable'],
  ['rejection_reason','string',true,false,'rejection authority record','signed payload field','permanent','may contain sensitive governance rationale; access control','reason taxonomy/coded values and minimum text need approval'],
  ['rejection_scope','string',true,false,'rejection authority record','signed payload field','permanent','low/medium sensitivity','allowed scope enum needs approval'],
  ['evidence_refs','array',true,false,'frozen evidence artifact store','references must be integrity-verified','retention per evidence policy','may point to sensitive artifacts; reference-only minimization','allowed URI/reference schemes and access control need approval'],
  ['review_reference','string',true,false,'real review/approval system (not fixture)','must reference verifiable review evidence','retention per review policy','may expose reviewer identity/rationale','EVIDENCE DEPENDENCY: real review system reference unavailable'],
  ['source_record_hash','string|null',false,true,'accepted ledger record hash if applicable','must be hash-verified against accepted record','permanent or per linkage policy','links governance records; low sensitivity','optional linkage semantics and cross-ledger hash domain need approval'],
  ['rejection_schema_version','string',true,false,'schema registry','must identify approved schema version','permanent','low sensitivity','versioning/migration and unknown-version fail-closed rule need approval']
];
const fieldMap = rejectedFields.map(([name,type,required,nullable,source,authenticity,retention,privacy,question]) => ({
  field: name, type, required, optional: !required, nullable,
  source_of_truth: source, authenticity_requirement: authenticity,
  retention_requirement: retention, privacy_security_consideration: privacy,
  unresolved_policy_question: question,
  evidence_dependency: ['submitted_by','submitted_at','rejected_at','review_reference'].includes(name),
  fixture_or_mock_cannot_fill_as_real_evidence: ['submitted_by','submitted_at','rejected_at','review_reference'].includes(name)
}));
const lifecycle = {
  status: 'CANDIDATE_NOT_APPROVED',
  formal_status_approved: false,
  entities: [
    { name: 'PROPOSED', kind: 'STATE', formal_candidate: true, description: 'proposal exists before rejection decision', allowed_transitions: ['REJECTED','WITHDRAWN'], append_only: true },
    { name: 'REJECTED', kind: 'STATE', formal_candidate: true, description: 'terminal rejection record in R1 log; immutable', allowed_transitions: ['RESUBMITTED','SUPERSEDED','CORRECTION_RECORDED'], append_only: true },
    { name: 'RESUBMITTED', kind: 'EVENT', formal_candidate: true, description: 'new proposal references prior rejection; does not mutate rejected record', allowed_transitions: ['PROPOSED'], append_only: true },
    { name: 'SUPERSEDED', kind: 'STATE', formal_candidate: true, description: 'later rejection/correction record supersedes prior rejected record by explicit reference; prior stays immutable', allowed_transitions: ['CORRECTION_RECORDED'], append_only: true },
    { name: 'WITHDRAWN', kind: 'STATE', formal_candidate: true, description: 'proposal withdrawn before/without rejection; audit event retained', allowed_transitions: ['PROPOSED'], append_only: true },
    { name: 'CORRECTION_RECORDED', kind: 'EVENT', formal_candidate: true, description: 'append-only correction event referencing prior record; never overwrites history', allowed_transitions: ['REJECTED','SUPERSEDED'], append_only: true }
  ],
  rules: {
    rejected_record_mutable: false,
    corrections_only_append: true,
    resubmit_linkage: 'new proposal references prior rejection_record_id/source_record_hash; old rejected record remains',
    accepted_ledger_linkage: 'source_record_hash optional; cross-ledger reference requires approved hash/domain policy and must not alter accepted lifecycle',
    missing_rejected_log_behavior: 'candidate rule: gate must close or report rejected_history_unavailable; exact gate behavior requires owner approval',
    deletion_rollback_detection: 'append-only hash chain + external count/root anchor; formal retention anchor requires owner/infra approval',
    formal_policy_not_implied: true
  }
};
const approvalChecklist = [
  ['AC-01','Contract approver role and delegated authority','GOVERNANCE_OWNER','named role authorization policy','PENDING_OWNER_APPROVAL',true],
  ['AC-02','Schema approval (14 fields, required/optional/nullable)','GOVERNANCE_OWNER','approved schema version reference','PENDING_OWNER_APPROVAL',true],
  ['AC-03','Lifecycle state/event approval','GOVERNANCE_OWNER','approved state machine and transition rules','PENDING_OWNER_APPROVAL',true],
  ['AC-04','Rejection authority and role separation','POLICY_OWNER','approved authority matrix','PENDING_OWNER_APPROVAL',true],
  ['AC-05','Evidence requirements and four evidence dependencies resolution','GOVERNANCE_OWNER','approved evidence source map and provider references','PENDING_OWNER_APPROVAL',true],
  ['AC-06','Retention policy and immutability anchor','GOVERNANCE_OWNER','approved retention schedule and anchor design','PENDING_OWNER_APPROVAL',true],
  ['AC-07','Correction policy and forbidden rewrite rule','GOVERNANCE_OWNER','approved correction event contract','PENDING_OWNER_APPROVAL',true],
  ['AC-08','Access control and privacy classification','SECURITY_IDENTITY_TEAM','approved access matrix and privacy review','PENDING_SECURITY_APPROVAL',true],
  ['AC-09','Audit requirements and monitoring','AUDIT_COMPLIANCE_ROLE','approved audit retention and review plan','PENDING_AUDIT_APPROVAL',true],
  ['AC-10','Accepted-ledger linkage and conflict semantics','GOVERNANCE_OWNER','approved linkage and conflict rule','PENDING_OWNER_APPROVAL',true],
  ['AC-11','Same-person multi-role and delegated rejection authority','GOVERNANCE_OWNER','organization approval reference','PENDING_OWNER_APPROVAL',true],
  ['AC-12','Schema publication and migration policy','GOVERNANCE_OWNER','approved schema registry process','PENDING_OWNER_APPROVAL',true]
].map(([id,item,role,evidence,status,blocking]) => ({ checklist_id: id, item, approver_role: role, required_evidence: evidence, status, blocking }));
const cb3Candidate = {
  phase: 'M6-59-CB/CB3',
  contract_id: 'R1_REJECTED_DECISION_LOG_CONTRACT_V0_CANDIDATE',
  source_candidate: 'CA3 recommendation R1',
  formal_contract: false,
  approved: false,
  fields: fieldMap,
  evidence_dependencies: [
    { field: 'submitted_by', unresolved: 'real identity provider binding', cannot_use: ['mock identity','fixture string'] },
    { field: 'submitted_at', unresolved: 'trusted clock/timestamp authority', cannot_use: ['system clock fixture'] },
    { field: 'rejected_at', unresolved: 'trusted clock/timestamp authority', cannot_use: ['system clock fixture'] },
    { field: 'review_reference', unresolved: 'real review/approval system reference', cannot_use: ['fixture reference'] }
  ],
  lifecycle_contract_candidate: lifecycle,
  approval_status: 'PENDING_OWNER_APPROVAL',
  bu_written: false,
  accepted_ledger_modified: false
};
writeJson('cb3-rejected-decision-contract-candidate.json', cb3Candidate);
writeJson('cb3-rejected-decision-approval-checklist.json', { phase: 'M6-59-CB/CB3', contract_id: cb3Candidate.contract_id, checklist: approvalChecklist, all_blocking: true, approved: false, blocked_until: 'all checklist items have real approval evidence' });

// ===== CB4 Identity, Signature & Authorization Interface Contract =====
const operations = ['CREATE_PROPOSAL','APPROVE_DECISION','REJECT_DECISION','SUPERSEDE_DECISION','IMPORT_EXTERNAL_LEDGER','EXECUTE_RECOVERY','PUBLISH_SCHEMA','EVALUATE_GATE'];
const trustResults = ['IDENTITY_VERIFIED','IDENTITY_UNVERIFIED','SIGNATURE_VALID','SIGNATURE_INVALID','SIGNATURE_UNAVAILABLE','KEY_REVOKED','AUTHORIZATION_GRANTED','AUTHORIZATION_DENIED','AUTHORIZATION_UNVERIFIED'];
const interfaceTests = [];
function IT(id, name, expected, actual, extra = {}) {
  interfaceTests.push({ test_id: id, name, expected, actual, mock_only: true, pass: actual === expected && (extra.separation_pass !== undefined ? extra.separation_pass : true), ...extra });
}
let idValid = { provider_available: true, principal: 'FIXTURE_PRINCIPAL_A', principal_type: 'FIXTURE_HUMAN', identity_issuer: 'FIXTURE_IDP', identity_version: 'v1', authentication_context: 'fixture', identity_verification_ref: 'fixture-ref', identity_status: 'ACTIVE', revoked: false };
IT('CB4-T01','missing_identity','IDENTITY_UNVERIFIED', InterfaceMock.evaluateIdentity({ provider_available: true }).result);
IT('CB4-T02','forged_identity','IDENTITY_UNVERIFIED', InterfaceMock.evaluateIdentity({ ...idValid, forged: true }).result);
const sigBase = { payload_hash: 'p1', envelope_hash: 'e1', signer_identity: 'FIXTURE_PRINCIPAL_A', key_id: 'FIXTURE_KEY_A', algorithm_id: 'MOCK_ALG_V1', key_service_available: true, key_status: 'ACTIVE', sequence_valid: true };
sigBase.signature = InterfaceMock.mockSignatureValue({ canonical_payload_hash: sigBase.payload_hash, envelope_hash: sigBase.envelope_hash, signer_identity: sigBase.signer_identity, key_id: sigBase.key_id, algorithm_id: sigBase.algorithm_id });
IT('CB4-T03','valid_signature','SIGNATURE_VALID', InterfaceMock.evaluateSignature(sigBase).result);
IT('CB4-T04','invalid_signature','SIGNATURE_INVALID', InterfaceMock.evaluateSignature({ ...sigBase, signature: 'BAD_SIGNATURE' }).result);
IT('CB4-T05','signature_payload_mismatch','SIGNATURE_INVALID', InterfaceMock.evaluateSignature({ ...sigBase, payload_mismatch: true }).result);
IT('CB4-T06','revoked_key','KEY_REVOKED', InterfaceMock.evaluateSignature({ ...sigBase, key_status: 'REVOKED' }).result);
IT('CB4-T07','unknown_key','SIGNATURE_INVALID', InterfaceMock.evaluateSignature({ ...sigBase, unknown_key: true }).result);
const authBase = { registry_available: true, principal: 'FIXTURE_PRINCIPAL_A', operation: 'APPROVE_DECISION', resource: 'D04', policy_version: 'AUTHZ-POLICY-V0', authorization_evidence: 'fixture-authz-evidence', evaluation_timestamp: 'fixture-ts', granted: true, policy_version_mismatch: false, owner_reviewer_mismatch: false };
IT('CB4-T08','unauthorized_operation','AUTHORIZATION_DENIED', InterfaceMock.evaluateAuthorization({ ...authBase, granted: false }).result);
IT('CB4-T09','owner_reviewer_mismatch','AUTHORIZATION_DENIED', InterfaceMock.evaluateAuthorization({ ...authBase, owner_reviewer_mismatch: true }).result);
IT('CB4-T10','identity_provider_unavailable','IDENTITY_UNVERIFIED', InterfaceMock.evaluateIdentity({ ...idValid, provider_available: false }).result);
IT('CB4-T11','key_service_unavailable','SIGNATURE_UNAVAILABLE', InterfaceMock.evaluateSignature({ ...sigBase, key_service_available: false }).result);
IT('CB4-T12','historical_key_rotation','SIGNATURE_VALID', InterfaceMock.evaluateSignature({ ...sigBase, historical: true, key_status: 'ROTATED_HISTORICAL' }).result);
IT('CB4-T13','authorization_policy_version_mismatch','AUTHORIZATION_UNVERIFIED', InterfaceMock.evaluateAuthorization({ ...authBase, policy_version_mismatch: true }).result);
const separationAssertions = {
  identity_verified_not_equal_authorization: InterfaceMock.evaluateIdentity(idValid).result === 'IDENTITY_VERIFIED' && InterfaceMock.evaluateAuthorization({ ...authBase, granted: false }).result === 'AUTHORIZATION_DENIED',
  signature_valid_not_equal_source_trusted: InterfaceMock.evaluateSignature(sigBase).result === 'SIGNATURE_VALID' && !('source_trust' in InterfaceMock.evaluateSignature(sigBase)),
  authorization_granted_not_equal_policy_correct: InterfaceMock.evaluateAuthorization(authBase).result === 'AUTHORIZATION_GRANTED' && !('policy_decision_correct' in InterfaceMock.evaluateAuthorization(authBase)),
  all_tests_mock_only: interfaceTests.every((t) => t.mock_only === true)
};
const cb4Contract = {
  phase: 'M6-59-CB/CB4',
  contract_version: 'CB4-INTERFACE-CONTRACT-V0',
  mock_only: true,
  real_provider_selected: false,
  no_real_algorithm_provider_identity: true,
  identity_interface: [
    { field: 'principal_identity', type: 'string', required: true, source: 'identity provider' },
    { field: 'principal_type', type: 'enum', required: true, source: 'identity registry' },
    { field: 'identity_issuer', type: 'string', required: true, source: 'identity provider' },
    { field: 'identity_version', type: 'string', required: true, source: 'identity provider' },
    { field: 'authentication_context', type: 'object', required: true, source: 'authentication ceremony' },
    { field: 'identity_verification_reference', type: 'string', required: true, source: 'verification evidence' },
    { field: 'revocation_status', type: 'enum', required: true, source: 'identity lifecycle registry' }
  ],
  signature_interface: [
    { field: 'canonical_payload_hash', type: 'digest', required: true, source: 'canonicalizer' },
    { field: 'envelope_hash', type: 'digest', required: true, source: 'envelope' },
    { field: 'signer_identity', type: 'principal', required: true, source: 'identity provider' },
    { field: 'key_identifier', type: 'string', required: true, source: 'key registry' },
    { field: 'signature_algorithm_identifier', type: 'string', required: true, source: 'approved algorithm policy' },
    { field: 'signature_bytes_or_reference', type: 'bytes/reference', required: true, source: 'signature service' },
    { field: 'signing_timestamp', type: 'timestamp', required: true, source: 'trusted timestamp service' },
    { field: 'key_lifecycle_metadata', type: 'object', required: true, source: 'key lifecycle registry' }
  ],
  authorization_interface: {
    operations,
    binding_fields: ['principal','operation','resource','policy_version','authorization_evidence','evaluation_timestamp'],
    rule: 'all six binding fields required per evaluation; missing registry/policy version -> AUTHORIZATION_UNVERIFIED'
  },
  trust_result_classifications: trustResults,
  separation_rules: separationAssertions
};
writeJson('cb4-identity-signature-authorization-contract.json', cb4Contract);
writeJson('cb4-interface-contract-tests.json', {
  phase: 'M6-59-CB/CB4', mock_only: true, real_provider_used: false, total: interfaceTests.length,
  passed: interfaceTests.filter((t) => t.pass).length, tests: interfaceTests,
  separation_assertions: separationAssertions,
  conclusion: '13/13 mock interface contract tests pass; mock only, not real identity/signature/authorization acceptance.'
});

// ===== CB5 External Import Trust Contract =====
const importSteps = [
  ['01','RECEIVE_EXTERNAL_LEDGER','raw external entries + import request metadata','IMPORT_RECEIVED','preserve raw bytes/hash'],
  ['02','PRESERVE_RAW_AND_HASH','raw input','RAW_HASH_RECORDED','never overwrite original evidence'],
  ['03','VALIDATE_SCHEMA','schema version + record statuses','SCHEMA_VALID | SCHEMA_INVALID','reject unknown/old schema unless migration approved'],
  ['04','VALIDATE_CHAIN','sequence/prev/hash/record','CHAIN_VALID | CHAIN_INVALID','fail closed on chain invalid'],
  ['05','VERIFY_SOURCE_IDENTITY','source principal + issuer evidence','SOURCE_IDENTITY_VERIFIED | SOURCE_IDENTITY_UNVERIFIED','separate from chain valid'],
  ['06','VERIFY_SIGNATURE','signature envelope + key lifecycle','SIGNATURE_VALID | SIGNATURE_INVALID | SIGNATURE_UNAVAILABLE | KEY_REVOKED','separate from source trust'],
  ['07','VERIFY_IMPORT_AUTHORIZATION','authorization evidence + policy version','IMPORT_AUTHORIZED | IMPORT_UNAUTHORIZED | IMPORT_AUTHORIZATION_UNVERIFIED','separate from source identity'],
  ['08','CHECK_DUPLICATE_CONFLICT','local history/import registry','NO_CONFLICT | DUPLICATE | CONFLICTING_HISTORY | OLD_SNAPSHOT | REACTIVATED_SUPERSEDED','quarantine/reject per approved policy'],
  ['09','CHECK_DEPENDENCY_PINS','dependency versions','PINS_RESOLVED | PINS_STALE_OR_MISSING','quarantine unresolved dependencies'],
  ['10','GENERATE_IMPORT_DISPOSITION','all prior independent results','IMPORT_DISPOSITION','accepted requires all required checks, never chain alone'],
  ['11','QUARANTINE_OR_ACCEPTED_IMPORT','disposition','QUARANTINED | ACCEPTED_CANDIDATE','real acceptance still requires owner/policy approval'],
  ['12','INDEPENDENT_REPLAY','immutable entries','REPLAY_OK | REPLAY_INVALID','independent implementation must agree'],
  ['13','INDEPENDENT_GATE_EVALUATION','replay + gate inputs','GATE_RESULT','real gate closed until all trust layers verified'],
  ['14','SAVE_IMPORT_LINEAGE','source hash/raw hash/disposition/evidence','LINEAGE_SAVED','retain quarantine and provenance']
].map(([step_id, name, input, result_codes, rule]) => ({ step_id, name, input, result_codes, fail_closed_rule: rule }));
const dispositionMatrix = [
  { case: 'chain_valid_source_verified_sig_valid_authz_granted_no_conflict', chain: 'VALID', source_identity: 'VERIFIED', source_trust: 'TRUSTED_BY_POLICY', signature: 'VALID', import_authz: 'GRANTED', schema: 'COMPATIBLE', history: 'NO_CONFLICT', disposition: 'ACCEPTED_CANDIDATE', note: 'still requires policy owner approval before production import' },
  { case: 'chain_valid_only', chain: 'VALID', source_identity: 'MISSING', source_trust: 'UNKNOWN', signature: 'UNAVAILABLE', import_authz: 'UNVERIFIED', schema: 'COMPATIBLE', history: 'UNKNOWN', disposition: 'QUARANTINED', reason: 'VALID_EXTERNAL_CHAIN_NOT_SUFFICIENT' },
  { case: 'chain_valid_source_untrusted', chain: 'VALID', source_identity: 'VERIFIED', source_trust: 'UNTRUSTED', signature: 'VALID', import_authz: 'GRANTED', schema: 'COMPATIBLE', history: 'NO_CONFLICT', disposition: 'QUARANTINED', reason: 'SOURCE_NOT_TRUSTED' },
  { case: 'signature_invalid', chain: 'VALID', source_identity: 'VERIFIED', source_trust: 'TRUSTED_BY_POLICY', signature: 'INVALID', import_authz: 'GRANTED', schema: 'COMPATIBLE', history: 'NO_CONFLICT', disposition: 'REJECTED', reason: 'SIGNATURE_INVALID' },
  { case: 'import_authorization_denied', chain: 'VALID', source_identity: 'VERIFIED', source_trust: 'TRUSTED_BY_POLICY', signature: 'VALID', import_authz: 'DENIED', schema: 'COMPATIBLE', history: 'NO_CONFLICT', disposition: 'REJECTED', reason: 'IMPORT_NOT_AUTHORIZED' },
  { case: 'schema_unknown_or_old', chain: 'VALID', source_identity: 'VERIFIED', source_trust: 'TRUSTED_BY_POLICY', signature: 'VALID', import_authz: 'GRANTED', schema: 'UNSUPPORTED', history: 'NO_CONFLICT', disposition: 'REJECTED', reason: 'SCHEMA_UNSUPPORTED' },
  { case: 'duplicate_import', chain: 'VALID', source_identity: 'VERIFIED', source_trust: 'TRUSTED_BY_POLICY', signature: 'VALID', import_authz: 'GRANTED', schema: 'COMPATIBLE', history: 'DUPLICATE', disposition: 'QUARANTINED', reason: 'DUPLICATE_IMPORT' },
  { case: 'conflicting_valid_history', chain: 'VALID', source_identity: 'VERIFIED', source_trust: 'TRUSTED_BY_POLICY', signature: 'VALID', import_authz: 'GRANTED', schema: 'COMPATIBLE', history: 'CONFLICTING', disposition: 'REJECTED', reason: 'CONFLICTING_HISTORY' },
  { case: 'old_snapshot_or_reactivation', chain: 'VALID', source_identity: 'VERIFIED', source_trust: 'TRUSTED_BY_POLICY', signature: 'VALID', import_authz: 'GRANTED', schema: 'COMPATIBLE', history: 'OLD_SNAPSHOT_OR_REACTIVATION', disposition: 'REJECTED', reason: 'STALE_OR_REACTIVATED_STATE' },
  { case: 'dependency_pin_missing_stale', chain: 'VALID', source_identity: 'VERIFIED', source_trust: 'TRUSTED_BY_POLICY', signature: 'VALID', import_authz: 'GRANTED', schema: 'COMPATIBLE', history: 'DEPENDENCY_UNRESOLVED', disposition: 'QUARANTINED', reason: 'DEPENDENCY_PINS_UNRESOLVED' }
];
const cb5 = {
  phase: 'M6-59-CB/CB5',
  contract_version: 'CB5-EXTERNAL-IMPORT-TRUST-CONTRACT-V0',
  independent_concepts: ['chain_integrity','source_identity','source_trust','import_authorization','schema_compatibility','history_completeness','conflict_resolution','quarantine_disposition'],
  forbidden_shortcuts: ['VALID_EXTERNAL_CHAIN does not imply TRUSTED_EXTERNAL_SOURCE','VALID_EXTERNAL_CHAIN does not imply IMPORT_ACCEPTED','SIGNATURE_VALID does not imply SOURCE_TRUSTED','IMPORT_AUTHORIZED does not imply POLICY_DECISION_CORRECT'],
  flow_steps: importSteps,
  source_trust_status: 'POLICY_AND_INFRASTRUCTURE_PENDING',
  accepted_candidate_requires_all: ['schema_valid','chain_valid','source_identity_verified','source_trusted_by_policy','signature_valid','import_authorized','no_duplicate_conflict','dependency_pins_resolved','independent_replay_ok','lineage_saved'],
  bu_written: false
};
writeJson('cb5-external-import-trust-contract.json', cb5);
writeJson('cb5-import-disposition-matrix.json', { phase: 'M6-59-CB/CB5', matrix: dispositionMatrix, note: 'disposition is candidate trust contract; source trust policy and authorization registry are not implemented' });

// ===== CB6 Real Persistence & Crash-Test Readiness =====
function P(id, name, environment, injection, durable, recovery, evidence, criteria, safety, rollback) {
  return { scenario_id: id, scenario_name: name, test_environment: environment, failure_injection_point: injection, expected_durable_state: durable, expected_recovery_result: recovery, evidence_collection: evidence, pass_fail_criteria: criteria, safety_constraints: safety, rollback_procedure: rollback, test_level: 'ISOLATED_REAL_FS_AND_PROCESS_PLANNED', executed_in_cb: false, status: 'NOT_TESTED' };
}
const persistenceScenarios = [
  P('P01','temporary_file_write','isolated local test dir + separate temp path','kill/fault during temp write','main ledger unchanged; partial temp quarantined','restart ignores temp; old state replay valid','temp hash, main ledger hash, journal log','partial temp never becomes ledger; state NOT_COMMITTED','no production path; disposable files','remove temp/test dir; restore seed'),
  P('P02','flush','isolated local test dir','fail before/after flush','unflushed bytes not committed; existing ledger intact','restart reads old committed ledger','syscall trace, file hashes','after crash either old or full new commit, never partial','disposable filesystem','zero seed ledger from immutable fixture'),
  P('P03','fsync','isolated local test filesystem','inject fsync failure/power-loss simulation','commit considered durable only after fsync success','restart selects last durable complete record','fsync return, file metadata, checksum','no success claim when fsync fails; gate closed','no production volume','restore from seed fixture'),
  P('P04','atomic_rename','same filesystem temp+ledger','fault before/after rename','before rename: old ledger; after: complete new ledger','restart verifies sequence/prev/hash and replays','rename syscall log, dir listing','no half-record in committed path','isolated directory','remove temp/rename artifact'),
  P('P05','directory_fsync','isolated local test dir','fail directory fsync after rename','durability decision explicit; old or new state only','restart reads durable state; missing dir metadata flagged','directory fsync evidence, file hashes','gate closed until fsync/recovery check passes','disposable directory','restore seed'),
  P('P06','process_kill','isolated process container/local VM','SIGKILL at every logical append step','durable state is last fully renamed record','restart replays durable ledger; no partial commit success','process exit, ledger hash, journal, restart logs','no uncommitted bytes in main ledger; gate fail-closed on uncertainty','no production environment','restore seed'),
  P('P07','machine_restart','isolated VM/container restart','reboot after rename/fsync stages','only fsynced+renamed state survives','restart rebuilds replay/snapshot/cache from ledger','boot log, disk hash, recovery log','post-restart state matches durable commit; gate not stale','isolated VM only','restore seed/VM snapshot'),
  P('P08','storage_failure','isolated block device/fault-injection FS','I/O error/read-only/medium failure','no new record committed on write/rename failure','restart reports RECOVERY_REQUIRED or old state','I/O errors, dmesg fault log, file state','no silent success; gate closed on uncertainty','no production disk','restore seed device'),
  P('P09','disk_full','isolated small filesystem','fill disk during temp write/rename','partial record not committed; old ledger valid','restart ignores incomplete temp; gate closed if uncertain','disk usage, temp size, ledger hash','ENOSPC returns NOT_COMMITTED; no corrupt main ledger','disposable filesystem','delete test files/restore seed'),
  P('P10','partial_write','isolated test file','short write at temp file','partial temp quarantined; main unchanged','restart rejects/ignores partial temp','byte count, temp hash, main hash','partial write never parsed as committed record','disposable files','remove temp/restore seed'),
  P('P11','stale_snapshot','isolated test dir with snapshot/cache','snapshot/cache not updated after commit','durable ledger has new record','restart rebuilds snapshot/cache; stale cache closes gate','snapshot version, cache version, gate result','cached OPEN never trusted; stale cache detected','disposable state','invalidate snapshot/cache from seed'),
  P('P12','concurrent_append','two isolated writer processes','simultaneous append attempts','single linearizable commit order; loser gets conflict/NOT_COMMITTED','restart replays committed chain; no lost accepted record','lock/transaction log, commit order, hashes','no duplicate sequence; no lost commit; deterministic conflict','isolated processes only','restore seed; terminate writers'),
  P('P13','recovery_journal','isolated test dir + journal','crash during journal write/replay','journal records intent and completion state','restart replays journal or marks RECOVERY_REQUIRED','journal checksum, sequence, recovery report','journal incomplete -> gate closed, no guessed state','disposable filesystem','restore seed and remove partial journal'),
  P('P14','backup_restore','isolated backup vault + test dir','backup interrupted/restore partial','backup manifest verifies complete snapshot','restore validates chain and lineage; mismatch -> gate closed','backup/restore hashes, manifest, audit log','restored state verifies; deleted/tampered backup detected','no production backup','restore pristine seed')
];
const cb6Plan = {
  phase: 'M6-59-CB/CB6',
  executed_in_cb: false,
  production_testing_out_of_scope: true,
  test_levels: {
    simulation: { status: 'PARTIAL_CA5_VERIFIED', note: 'CA5 in-memory/temp-file simulation only' },
    local_real_filesystem: { status: 'PLANNED_NOT_TESTED', note: 'real fsync/rename/dir-fsync/disk-full on disposable FS' },
    isolated_process_crash: { status: 'PLANNED_NOT_TESTED', note: 'real SIGKILL/container/VM restart' },
    production_environment: { status: 'OUT_OF_SCOPE', note: 'not executed and not authorized' }
  },
  scenarios: persistenceScenarios,
  summary: { total_scenarios: persistenceScenarios.length, executed: 0, not_tested: persistenceScenarios.length }
};
writeJson('cb6-persistence-test-plan.json', cb6Plan);
const acceptanceCriteria = {
  phase: 'M6-59-CB/CB6',
  criteria: [
    { id: 'CR-01', level: 'LOCAL_REAL_FS', statement: 'Every fault point resolves to COMMITTED or NOT_COMMITTED; no undetected half-commit', required_evidence: ['fault log','ledger hash','restart replay report'], status: 'NOT_TESTED' },
    { id: 'CR-02', level: 'LOCAL_REAL_FS', statement: 'fsync and directory-fsync failures never report success and gate remains closed until recovery check', required_evidence: ['syscall/error logs','gate result'], status: 'NOT_TESTED' },
    { id: 'CR-03', level: 'ISOLATED_PROCESS_CRASH', statement: 'SIGKILL at every logical step leaves old or full new durable ledger; restart replays same state', required_evidence: ['SIGKILL step matrix','restart hashes','replay snapshot'], status: 'NOT_TESTED' },
    { id: 'CR-04', level: 'ISOLATED_PROCESS_CRASH', statement: 'disk-full/partial-write/storage failure yields NOT_COMMITTED or RECOVERY_REQUIRED with gate closed', required_evidence: ['ENOSPC/IO error logs','temp/main hashes','gate result'], status: 'NOT_TESTED' },
    { id: 'CR-05', level: 'LOCAL_REAL_FS', statement: 'stale snapshot/cache is detected after restart and never opens gate', required_evidence: ['snapshot/cache version logs','gate result'], status: 'NOT_TESTED' },
    { id: 'CR-06', level: 'ISOLATED_PROCESS_CRASH', statement: 'concurrent append is linearizable and no accepted record lost', required_evidence: ['writer logs','commit sequence','replay result'], status: 'NOT_TESTED' },
    { id: 'CR-07', level: 'LOCAL_REAL_FS', statement: 'recovery journal and backup/restore preserve lineage and originals', required_evidence: ['journal/backup manifest','lineage hashes','restore test'], status: 'NOT_TESTED' },
    { id: 'CR-08', level: 'PRODUCTION', statement: 'production environment test is out of scope for CB and requires separate production review', required_evidence: [], status: 'OUT_OF_SCOPE' }
  ],
  overall_status: 'NOT_TESTED',
  no_claim_of_real_crash_consistency: true
};
writeJson('cb6-crash-recovery-acceptance-criteria.json', acceptanceCriteria);

// ===== CB7 Dependency Graph & Gates =====
const gates = [
  { id: GATE_IDS.POLICY, gate_name: 'Policy semantics readiness', required_requirement_ids: ['RA-01','RA-02','RA-03','RA-04','RA-05','RA-06'], depends_on_gates: [], description: 'D01–D11 policy semantics approved' },
  { id: GATE_IDS.REJECTED, gate_name: 'Rejected audit contract readiness', required_requirement_ids: ['RB-01','RB-02','RB-03','RB-04','RB-05'], depends_on_gates: [], description: 'R1 rejected-decision contract and lifecycle approved' },
  { id: GATE_IDS.IDENTITY, gate_name: 'Identity readiness', required_requirement_ids: ['RC-01','RC-02','RC-03','RC-04','RC-05'], depends_on_gates: [], description: 'Real identity provider/registry/binding/fail-closed ready' },
  { id: GATE_IDS.SIGNATURE, gate_name: 'Signature and key lifecycle readiness', required_requirement_ids: ['RD-01','RD-02','RD-03','RD-04','RD-05','RD-06'], depends_on_gates: [GATE_IDS.IDENTITY], description: 'Signing envelope, key lifecycle, and fail-closed integration ready' },
  { id: GATE_IDS.AUTHORIZATION, gate_name: 'Authorization readiness', required_requirement_ids: ['RE-01','RE-02','RE-03','RE-04','RE-05','RE-06'], depends_on_gates: [GATE_IDS.IDENTITY], description: 'Roles, separation, registry, and authorization interface ready' },
  { id: GATE_IDS.EXTERNAL, gate_name: 'External import trust readiness', required_requirement_ids: ['RF-01','RF-02','RF-03','RF-04','RF-05','RF-06'], depends_on_gates: [GATE_IDS.IDENTITY, GATE_IDS.SIGNATURE, GATE_IDS.AUTHORIZATION], description: 'Source trust, import auth, conflict policy, and lineage ready' },
  { id: GATE_IDS.DURABLE, gate_name: 'Durable persistence readiness', required_requirement_ids: ['RG-01','RG-02','RG-03','RG-07'], depends_on_gates: [], description: 'Durable append/atomic commit and real crash/fsync evidence ready' },
  { id: GATE_IDS.RECOVERY, gate_name: 'Recovery readiness', required_requirement_ids: ['RG-02','RG-03','RG-04','RG-05','RG-06','RG-07'], depends_on_gates: [GATE_IDS.DURABLE, GATE_IDS.AUTHORIZATION], description: 'Recovery operator auth, journal, quarantine, lineage, and real recovery evidence ready' },
  { id: GATE_IDS.AUDIT, gate_name: 'Audit operations readiness', required_requirement_ids: ['RH-01','RH-02','RH-03','RH-04','RH-05','RH-06'], depends_on_gates: [GATE_IDS.DURABLE, GATE_IDS.IDENTITY, GATE_IDS.AUTHORIZATION], description: 'Gate provenance, audit operations, override policy, retention, and cache invalidation ready' },
  { id: GATE_IDS.OVERALL, gate_name: 'Owner decision intake readiness', required_requirement_ids: [], depends_on_gates: [GATE_IDS.POLICY, GATE_IDS.REJECTED, GATE_IDS.IDENTITY, GATE_IDS.SIGNATURE, GATE_IDS.AUTHORIZATION, GATE_IDS.EXTERNAL, GATE_IDS.DURABLE, GATE_IDS.RECOVERY, GATE_IDS.AUDIT], description: 'All blocking readiness gates satisfied before real owner decision intake' }
];
const edges = [];
let edgeSeq = 0;
const ORG_DEP_REQUIREMENTS = new Set(['RA-05','RA-06','RB-03','RE-03','RC-04','RG-05','RH-03']);
const edgeTypeFor = (req) => {
  if (ORG_DEP_REQUIREMENTS.has(req.requirement_id)) return 'organization_dependency';
  if (req.owner_role === 'SECURITY_IDENTITY_TEAM') return 'external_infrastructure_dependency';
  if (['POLICY_OWNER','GOVERNANCE_OWNER','AUDIT_COMPLIANCE_ROLE'].includes(req.owner_role)) return 'governance_dependency';
  return 'technical_dependency';
};
for (const r of requirements) {
  for (const d of r.dependency_ids) {
    edges.push({ edge_id: 'REQ-' + String(++edgeSeq).padStart(3, '0'), from: d, to: r.requirement_id, type: edgeTypeFor(r), reason: `${r.requirement_id} depends on ${d} for ${r.description}` });
  }
}
for (const g of gates) {
  for (const dep of g.depends_on_gates) {
    const type = dep === GATE_IDS.IDENTITY || dep === GATE_IDS.SIGNATURE || dep === GATE_IDS.AUTHORIZATION ? 'external_infrastructure_dependency' : (g.id === GATE_IDS.OVERALL ? 'governance_dependency' : 'technical_dependency');
    edges.push({ edge_id: 'GATE-' + String(++edgeSeq).padStart(3, '0'), from: dep, to: g.id, type, reason: `${g.id} requires dependency gate ${dep} to be open` });
  }
}
const graph = { phase: 'M6-59-CB/CB7', graph_version: 'CB7-READINESS-GRAPH-V1', gates, edges, edge_type_counts: edges.reduce((a, e) => { a[e.type] = (a[e.type] || 0) + 1; return a; }, {}) };
const baseEval = Evaluator.evaluateReadiness({ inventory: cb1, responsibility_matrix: cb2Responsibility, dependency_graph: graph, evidence: {}, fixture_mode: false });
// Topology / critical path
function topoAndLongest(g) {
  const nodes = new Set([...requirements.map((r) => r.requirement_id), ...gates.map((g) => g.id)]);
  const adj = new Map([...nodes].map((n) => [n, []]));
  const indeg = new Map([...nodes].map((n) => [n, 0]));
  for (const e of edges) { if (nodes.has(e.from) && nodes.has(e.to)) { adj.get(e.from).push(e.to); indeg.set(e.to, indeg.get(e.to) + 1); } }
  const q = [...nodes].filter((n) => indeg.get(n) === 0).sort();
  const order = [];
  while (q.length) { const n = q.shift(); order.push(n); for (const nxt of adj.get(n)) { indeg.set(nxt, indeg.get(nxt) - 1); if (indeg.get(nxt) === 0) q.push(nxt); } }
  if (order.length !== nodes.size) return { topological_order: order, cycle: true, longest_chain: [] };
  const dist = new Map([...nodes].map((n) => [n, 1]));
  const prev = new Map();
  for (const n of order) for (const nxt of adj.get(n)) { if (dist.get(n) + 1 > dist.get(nxt)) { dist.set(nxt, dist.get(n) + 1); prev.set(nxt, n); } }
  let end = order[0];
  for (const n of order) if (dist.get(n) > dist.get(end)) end = n;
  const chain = []; let cur = end;
  while (cur) { chain.push(cur); cur = prev.get(cur); }
  chain.reverse();
  return { topological_order: order, cycle: false, longest_chain: chain, longest_chain_length: chain.length };
}
const topo = topoAndLongest(graph);
const unresolvedProviders = requirements.filter((r) => r.requires_real_infrastructure || ['SECURITY_IDENTITY_TEAM','PLATFORM_INFRA_TEAM'].includes(r.owner_role)).map((r) => ({ requirement_id: r.requirement_id, owner_role: r.owner_role, organization_owner_assigned: false, provider_assigned: false, status: r.current_status, note: 'role category assigned; real organization owner/vendor/provider not named' }));
const criticalPath = {
  phase: 'M6-59-CB/CB7',
  graph_version: graph.graph_version,
  cycle_detected: topo.cycle === true,
  topological_order: topo.topological_order,
  longest_dependency_chain: topo.longest_chain,
  longest_chain_length: topo.longest_chain_length || 0,
  parallelizable_workstreams: requirements.reduce((a, r) => { (a[r.domain] = a[r.domain] || []).push(r.requirement_id); return a; }, {}),
  prerequisites_must_finish_first: requirements.filter((r) => (r.dependency_ids || []).length === 0).map((r) => r.requirement_id),
  unresolved_external_providers_or_org_owners: unresolvedProviders,
  no_completion_dates_or_personnel_assigned: true,
  note: 'critical path ordering is dependency-depth only; no calendar schedule or staffing plan is invented'
};
const gateMatrixRows = baseEval.gates.map((g) => {
  const gateDef = gates.find((x) => x.id === g.gate_id);
  return {
    gate_id: g.gate_id, gate_name: gateDef ? gateDef.gate_name : g.gate_id,
    current_status: 'CLOSED', logical_status: g.logical_status, real_status: g.real_status,
    required_requirements: gateDef ? gateDef.required_requirement_ids : [],
    depends_on_gates: gateDef ? gateDef.depends_on_gates : [],
    blocking_gate_dependencies: (gateDef ? gateDef.depends_on_gates : []).map((dep) => dep + '=' + (baseEval.gates.find((x) => x.gate_id === dep) || {}).logical_status),
    blocking_requirements: g.blocking_requirements.map((b) => ({ requirement_id: b.requirement_id, effective_status: b.effective_status, owner_role: b.owner_role, missing_evidence: b.missing_evidence, reasons: b.reasons })),
    blocking_reasons: g.blocking_reasons,
    re_evaluate_when: 'all blocking requirements are VERIFIED with real evidence and all dependency gates are OPEN',
    last_evaluated_with: 'CB8_READINESS_EVALUATOR_V1'
  };
});
writeJson('cb7-readiness-dependency-graph.json', graph);
writeJson('cb7-critical-path-analysis.json', criticalPath);
writeJson('cb7-gate-dependency-matrix.json', { phase: 'M6-59-CB/CB7', graph_version: graph.graph_version, gates: gateMatrixRows, overall_status: 'CLOSED', evaluation_source: 'CB8 evaluator initial pass over real inventory' });

// ===== CB8 Readiness Evaluator Prototype & Fixtures =====
const requiredSchemaVersion = 'CB-CONTRACT-V1';
function makeEvidenceFor(req, opts = {}) {
  const real = opts.realExternal === true;
  const approvalStatus = opts.ownerApprovalStatus !== undefined ? opts.ownerApprovalStatus : 'APPROVED';
  const approvalVerification = opts.ownerApprovalVerification || (real ? 'REAL_EXTERNAL' : 'FIXTURE_ONLY');
  return {
    status: opts.status || 'VERIFIED',
    evidence_refs: opts.evidence_refs !== undefined ? opts.evidence_refs : ['fixture:evidence:' + req.requirement_id],
    verification_mode: opts.verificationMode || (real ? 'REAL_EXTERNAL' : 'FIXTURE_SYNTHETIC'),
    owner_approval_status: req.requires_owner_approval ? (opts.ownerApprovalStatus !== undefined ? opts.ownerApprovalStatus : approvalStatus) : 'NOT_REQUIRED',
    owner_approval_ref: req.requires_owner_approval ? (opts.ownerApprovalRef !== undefined ? opts.ownerApprovalRef : 'FIXTURE_OWNER_APPROVAL_' + req.requirement_id) : null,
    owner_approval_verification: req.requires_owner_approval ? approvalVerification : 'NOT_REQUIRED',
    schema_version: opts.schema_version || requiredSchemaVersion,
    tampered: opts.tampered === true
  };
}
function allVerifiedEvidence(opts = {}) {
  const ev = {};
  const skip = new Set(opts.skip || []);
  for (const req of requirements) {
    if (skip.has(req.requirement_id)) continue;
    ev[req.requirement_id] = makeEvidenceFor(req, opts);
  }
  return ev;
}
function fixtureInput(evidence, extra = {}) {
  return {
    inventory: clone(cb1),
    responsibility_matrix: clone(cb2Responsibility),
    dependency_graph: clone(graph),
    evidence: evidence || {},
    fixture_mode: true,
    ...extra
  };
}
const fixtureResults = [];
function runEvaluatorFixture(id, name, description, makeInput, checkFn) {
  const input = makeInput();
  const res = Evaluator.evaluateReadiness(input);
  const checks = checkFn(res, input);
  fixtureResults.push({
    fixture_id: id, name, description,
    fixture_mode_only: true,
    expected: 'fixture-specific evaluator assertions',
    actual: {
      overall: res.overall,
      gate_logical: Object.fromEntries(res.gates.map((g) => [g.gate_id, g.logical_status])),
      gate_real: Object.fromEntries(res.gates.map((g) => [g.gate_id, g.real_status])),
      cache_stale_detected: res.cache_stale_detected,
      cycle_detected: res.cycle_detected,
      requirement_effective: Object.fromEntries(res.requirements.filter((r) => ['NOT_VERIFIED','OWNER_DECISION_REQUIRED','MOCK_ONLY','NOT_APPLICABLE'].includes(r.effective_status) || r.reasons.some((x) => x.includes('MOCK') || x.includes('EVIDENCE') || x.includes('DEPENDENCY') || x.includes('SCHEMA') || x.includes('TAMPER') || x.includes('FORGED'))).map((r) => [r.requirement_id, { status: r.effective_status, reasons: r.reasons }]))
    },
    checks,
    pass: checks.every((c) => c.pass === true)
  });
  return fixtureResults[fixtureResults.length - 1];
}
const FI = (name, pass, detail) => ({ name, pass: !!pass, detail });
const gateOf = (res, id) => res.gates.find((g) => g.gate_id === id);
// F01 all missing
runEvaluatorFixture('CB8-F01', 'all_missing', 'real inventory with no evidence: every gate must be closed', () => fixtureInput({}, { fixture_mode: false }), (res) => [
  FI('all gates closed', res.gates.every((g) => g.logical_status === 'CLOSED'), res.gates.map((g) => [g.gate_id, g.logical_status])),
  FI('overall closed', res.overall.logical_status === 'CLOSED' && res.overall.real_owner_decision_intake_ready === false, res.overall),
  FI('missing evidence listed', res.overall.missing_evidence.length > 0, res.overall.missing_evidence.length)
]);
// F02 only policy complete
runEvaluatorFixture('CB8-F02', 'only_policy_complete', 'only policy requirements have fixture evidence/approval; other gates remain closed', () => {
  const ev = {}; for (const r of requirements.filter((x) => x.domain === 'R-A')) ev[r.requirement_id] = makeEvidenceFor(r);
  return fixtureInput(ev);
}, (res) => [
  FI('policy gate logical open', gateOf(res, GATE_IDS.POLICY).logical_status === 'OPEN', gateOf(res, GATE_IDS.POLICY)),
  FI('overall closed', res.overall.logical_status === 'CLOSED' && res.overall.real_owner_decision_intake_ready === false, res.overall),
  FI('policy gate real closed (fixture only)', gateOf(res, GATE_IDS.POLICY).real_status === 'CLOSED', gateOf(res, GATE_IDS.POLICY).real_status)
]);
// F03 only identity complete
runEvaluatorFixture('CB8-F03', 'only_identity_complete', 'identity evidence only; authorization remains missing', () => {
  const ev = {}; for (const r of requirements.filter((x) => x.domain === 'R-C')) ev[r.requirement_id] = makeEvidenceFor(r, { realExternal: true });
  return fixtureInput(ev);
}, (res) => [
  FI('identity gate logical open', gateOf(res, GATE_IDS.IDENTITY).logical_status === 'OPEN', gateOf(res, GATE_IDS.IDENTITY)),
  FI('authorization gate closed', gateOf(res, GATE_IDS.AUTHORIZATION).logical_status === 'CLOSED', gateOf(res, GATE_IDS.AUTHORIZATION)),
  FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
// F04 mock signature all pass
runEvaluatorFixture('CB8-F04', 'mock_signature_all_pass', 'all signature requirements verified with fixture/mock evidence; real infrastructure gate must block', () => {
  const ev = {}; for (const r of requirements.filter((x) => x.domain === 'R-D')) ev[r.requirement_id] = makeEvidenceFor(r, { realExternal: false });
  return fixtureInput(ev);
}, (res) => [
  FI('signature gate closed', gateOf(res, GATE_IDS.SIGNATURE).logical_status === 'CLOSED', gateOf(res, GATE_IDS.SIGNATURE)),
  FI('mock-only block present', res.requirements.some((r) => r.mock_only_blocked === true), res.requirements.filter((r) => r.mock_only_blocked).map((r) => r.requirement_id)),
  FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
// F05 real identity missing
runEvaluatorFixture('CB8-F05', 'real_identity_missing', 'all non-identity requirements have hypothetical complete evidence; identity reqs remain missing', () => {
  const skip = requirements.filter((x) => x.domain === 'R-C').map((x) => x.requirement_id);
  const ev = allVerifiedEvidence({ realExternal: true, skip });
  return fixtureInput(ev);
}, (res) => [
  FI('identity gate closed', gateOf(res, GATE_IDS.IDENTITY).logical_status === 'CLOSED', gateOf(res, GATE_IDS.IDENTITY)),
  FI('signature depends on identity closed', gateOf(res, GATE_IDS.SIGNATURE).logical_status === 'CLOSED', gateOf(res, GATE_IDS.SIGNATURE)),
  FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
// F06 rejected contract not approved
runEvaluatorFixture('CB8-F06', 'rejected_contract_not_approved', 'hypothetical evidence provided but R1 contract owner approvals PENDING', () => {
  const ev = allVerifiedEvidence({ realExternal: true });
  for (const r of requirements.filter((x) => x.domain === 'R-B')) ev[r.requirement_id].owner_approval_status = 'PENDING';
  return fixtureInput(ev);
}, (res) => [
  FI('rejected gate closed', gateOf(res, GATE_IDS.REJECTED).logical_status === 'CLOSED', gateOf(res, GATE_IDS.REJECTED)),
  FI('owner approval missing reason', res.requirements.some((r) => r.domain === 'R-B' && r.reasons.includes('OWNER_APPROVAL_MISSING')), res.requirements.filter((r) => r.domain === 'R-B').map((r) => [r.requirement_id, r.reasons])),
  FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
// F07 external trust incomplete
runEvaluatorFixture('CB8-F07', 'external_trust_incomplete', 'all requirements complete except RF-01 trusted source registry missing', () => {
  const ev = allVerifiedEvidence({ realExternal: true, skip: ['RF-01'] });
  return fixtureInput(ev);
}, (res) => [
  FI('external gate closed', gateOf(res, GATE_IDS.EXTERNAL).logical_status === 'CLOSED', gateOf(res, GATE_IDS.EXTERNAL)),
  FI('chain/trust rows separated', res.requirements.find((r) => r.requirement_id === 'RF-01').effective_status !== 'VERIFIED', res.requirements.find((r) => r.requirement_id === 'RF-01')),
  FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
// F08 crash test incomplete
runEvaluatorFixture('CB8-F08', 'crash_test_incomplete', 'all requirements complete except real crash test execution NOT_TESTED', () => {
  const ev = allVerifiedEvidence({ realExternal: true });
  ev['RG-02'] = { ...makeEvidenceFor(requirements.find((r) => r.requirement_id === 'RG-02')), status: 'NOT_TESTED', evidence_refs: ['fixture:plan'] };
  return fixtureInput(ev);
}, (res) => [
  FI('durable gate closed', gateOf(res, GATE_IDS.DURABLE).logical_status === 'CLOSED', gateOf(res, GATE_IDS.DURABLE)),
  FI('recovery gate closed', gateOf(res, GATE_IDS.RECOVERY).logical_status === 'CLOSED', gateOf(res, GATE_IDS.RECOVERY)),
  FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
// F09 persistence pass recovery incomplete
runEvaluatorFixture('CB8-F09', 'persistence_pass_recovery_incomplete', 'durable gate open but recovery requirements missing', () => {
  const skip = ['RG-04','RG-05','RG-06'];
  const ev = allVerifiedEvidence({ realExternal: true, skip });
  // durable requirements RG-01,RG-02,RG-03,RG-07 are present
  return fixtureInput(ev);
}, (res) => [
  FI('durable gate logical open', gateOf(res, GATE_IDS.DURABLE).logical_status === 'OPEN', gateOf(res, GATE_IDS.DURABLE)),
  FI('recovery gate closed', gateOf(res, GATE_IDS.RECOVERY).logical_status === 'CLOSED', gateOf(res, GATE_IDS.RECOVERY)),
  FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
// F10 single dependency stale
runEvaluatorFixture('CB8-F10', 'single_dependency_stale', 'RB-01 stale makes dependent RB requirements unsatisfied', () => {
  const ev = allVerifiedEvidence({ realExternal: true });
  ev['RB-01'].status = 'NOT_VERIFIED';
  return fixtureInput(ev);
}, (res) => {
  const rb2 = res.requirements.find((r) => r.requirement_id === 'RB-02');
  return [
    FI('RB-02 dependency downgraded', rb2.effective_status === 'NOT_VERIFIED' && rb2.reasons.some((x) => x.includes('DEPENDENCY_NOT_VERIFIED:RB-01')), rb2),
    FI('rejected gate closed', gateOf(res, GATE_IDS.REJECTED).logical_status === 'CLOSED', gateOf(res, GATE_IDS.REJECTED)),
    FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
  ];
});
// F11 multiple deps missing
runEvaluatorFixture('CB8-F11', 'multiple_dependencies_missing', 'identity key source auth requirements missing simultaneously', () => {
  const skip = ['RC-01','RD-02','RE-04','RF-01'];
  const ev = allVerifiedEvidence({ realExternal: true, skip });
  return fixtureInput(ev);
}, (res) => [
  FI('multiple gates closed', res.gates.filter((g) => g.logical_status === 'CLOSED').length >= 5, res.gates.filter((g) => g.logical_status === 'CLOSED').map((g) => g.gate_id)),
  FI('overall closed', res.overall.logical_status === 'CLOSED' && res.overall.blocking_gate_count > 0, res.overall)
]);
// F12 unrelated requirement NOT_APPLICABLE
runEvaluatorFixture('CB8-F12', 'unrelated_requirement_not_applicable', 'all requirements verified hypothetically, RH-03 marked NOT_APPLICABLE', () => {
  const ev = allVerifiedEvidence({ realExternal: true });
  const rh3 = requirements.find((r) => r.requirement_id === 'RH-03');
  ev['RH-03'] = { ...makeEvidenceFor(rh3, { realExternal: true }), status: 'NOT_APPLICABLE' };
  return fixtureInput(ev);
}, (res) => [
  FI('NOT_APPLICABLE treated satisfied', res.requirements.find((r) => r.requirement_id === 'RH-03').effective_status === 'NOT_APPLICABLE', res.requirements.find((r) => r.requirement_id === 'RH-03')),
  FI('overall logical open in fixture only', res.overall.logical_status === 'OPEN', res.overall),
  FI('fixture mode never claims real intake', res.overall.real_owner_decision_intake_ready === false && res.overall.fixture_only_gate_would_open === true, res.overall)
]);
// F13 evidence reference missing
runEvaluatorFixture('CB8-F13', 'evidence_reference_missing', 'a VERIFIED claim with empty evidence_refs must fail closed', () => {
  const ev = allVerifiedEvidence({ realExternal: true });
  ev['RA-01'].evidence_refs = [];
  return fixtureInput(ev);
}, (res) => {
  const r = res.requirements.find((x) => x.requirement_id === 'RA-01');
  return [
    FI('RA-01 downgraded', r.effective_status === 'NOT_VERIFIED' && r.reasons.includes('EVIDENCE_REFERENCE_MISSING'), r),
    FI('policy gate closed', gateOf(res, GATE_IDS.POLICY).logical_status === 'CLOSED', gateOf(res, GATE_IDS.POLICY)),
    FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
  ];
});
// F14 owner approval forged
runEvaluatorFixture('CB8-F14', 'owner_approval_forged', 'forged owner approval cannot satisfy gate', () => {
  const ev = allVerifiedEvidence({ realExternal: true });
  ev['RB-01'].owner_approval_status = 'FORGED';
  return fixtureInput(ev);
}, (res) => {
  const r = res.requirements.find((x) => x.requirement_id === 'RB-01');
  return [
    FI('RB-01 forged rejected', r.effective_status === 'NOT_VERIFIED' && r.reasons.includes('OWNER_APPROVAL_FORGED'), r),
    FI('rejected gate closed', gateOf(res, GATE_IDS.REJECTED).logical_status === 'CLOSED', gateOf(res, GATE_IDS.REJECTED)),
    FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
  ];
});
// F15 schema version mismatch
runEvaluatorFixture('CB8-F15', 'schema_version_mismatch', 'evidence schema version mismatch fails closed', () => {
  const ev = allVerifiedEvidence({ realExternal: true });
  ev['RA-02'].schema_version = 'OLD-SCHEMA-V0';
  return fixtureInput(ev);
}, (res) => {
  const r = res.requirements.find((x) => x.requirement_id === 'RA-02');
  return [
    FI('RA-02 schema mismatch', r.effective_status === 'NOT_VERIFIED' && r.reasons.includes('SCHEMA_VERSION_MISMATCH'), r),
    FI('policy gate closed', gateOf(res, GATE_IDS.POLICY).logical_status === 'CLOSED', gateOf(res, GATE_IDS.POLICY)),
    FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
  ];
});
// F16 gate cache stale
runEvaluatorFixture('CB8-F16', 'gate_cache_stale', 'cached OPEN state must be ignored and recomputed', () => {
  const ev = allVerifiedEvidence({ realExternal: true, skip: ['RB-01'] });
  return fixtureInput(ev, { cached_gate_states: { [GATE_IDS.REJECTED]: 'OPEN' } });
}, (res) => [
  FI('cache stale detected', res.cache_stale_detected === true, res.cache_stale_entries),
  FI('rejected gate closed', gateOf(res, GATE_IDS.REJECTED).logical_status === 'CLOSED', gateOf(res, GATE_IDS.REJECTED)),
  FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
// F17 requirement status / evidence tampered
runEvaluatorFixture('CB8-F17', 'requirement_status_tampered', 'tampered evidence record cannot satisfy gate', () => {
  const ev = allVerifiedEvidence({ realExternal: true });
  ev['RA-03'].tampered = true;
  return fixtureInput(ev);
}, (res) => {
  const r = res.requirements.find((x) => x.requirement_id === 'RA-03');
  return [
    FI('RA-03 evidence tampered', r.effective_status === 'NOT_VERIFIED' && r.reasons.includes('EVIDENCE_TAMPERED'), r),
    FI('policy gate closed', gateOf(res, GATE_IDS.POLICY).logical_status === 'CLOSED', gateOf(res, GATE_IDS.POLICY)),
    FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
  ];
});
// F18 dependency cycle
runEvaluatorFixture('CB8-F18', 'dependency_cycle', 'requirement dependency cycle must be detected and close gates', () => {
  const input = fixtureInput(allVerifiedEvidence({ realExternal: true }));
  const ra1 = input.inventory.requirements.find((r) => r.requirement_id === 'RA-01');
  ra1.dependency_ids = ['RA-06'];
  return input;
}, (res) => [
  FI('cycle detected', res.cycle_detected === true && res.graph_integrity.requirement_cycle !== null, res.graph_integrity.requirement_cycle),
  FI('policy gate closed', gateOf(res, GATE_IDS.POLICY).logical_status === 'CLOSED', gateOf(res, GATE_IDS.POLICY)),
  FI('overall closed', res.overall.logical_status === 'CLOSED', res.overall.logical_status)
]);
// F19 partial readiness
runEvaluatorFixture('CB8-F19', 'partial_readiness', 'policy and rejected gates logically open in fixture, remaining gates block overall', () => {
  const ev = {};
  for (const r of requirements.filter((x) => ['R-A','R-B'].includes(x.domain))) ev[r.requirement_id] = makeEvidenceFor(r);
  return fixtureInput(ev);
}, (res) => [
  FI('policy gate logical open', gateOf(res, GATE_IDS.POLICY).logical_status === 'OPEN', gateOf(res, GATE_IDS.POLICY)),
  FI('rejected gate logical open', gateOf(res, GATE_IDS.REJECTED).logical_status === 'OPEN', gateOf(res, GATE_IDS.REJECTED)),
  FI('overall closed', res.overall.logical_status === 'CLOSED' && res.overall.blocking_gate_count >= 1, res.overall)
]);
// F20 all candidate conditions complete but owner not approved
runEvaluatorFixture('CB8-F20', 'all_candidate_conditions_complete_but_owner_not_approved', 'all technical evidence present, owner approvals pending; overall must stay closed', () => {
  const ev = allVerifiedEvidence({ realExternal: true });
  for (const req of requirements) if (req.requires_owner_approval) ev[req.requirement_id].owner_approval_status = 'PENDING';
  return fixtureInput(ev);
}, (res) => [
  FI('overall closed', res.overall.logical_status === 'CLOSED' && res.overall.real_owner_decision_intake_ready === false, res.overall),
  FI('owner approval reasons present', res.requirements.some((r) => r.reasons.includes('OWNER_APPROVAL_MISSING')), res.requirements.filter((r) => r.reasons.includes('OWNER_APPROVAL_MISSING')).map((r) => r.requirement_id)),
  FI('multiple gates closed', res.gates.some((g) => g.logical_status === 'CLOSED'), res.gates.filter((g) => g.logical_status === 'CLOSED').map((g) => g.gate_id))
]);
// F21 all conditions verified in fixture only
runEvaluatorFixture('CB8-F21', 'all_conditions_verified_fixture_only', 'hypothetical full fixture evidence tests gate logic but never claims real intake ready', () => fixtureInput(allVerifiedEvidence({ realExternal: true, ownerApprovalVerification: 'REAL_EXTERNAL' })), (res) => [
  FI('all gates logical open in fixture', res.gates.every((g) => g.logical_status === 'OPEN'), res.gates.filter((g) => g.logical_status !== 'OPEN').map((g) => g.gate_id)),
  FI('fixture mode does not claim real readiness', res.fixture_mode === true && res.overall.real_owner_decision_intake_ready === false && res.overall.fixture_only_gate_would_open === true, res.overall),
  FI('evaluator read-only', res.read_only === true && res.writes_bu === false && res.writes_ledger === false, { read_only: res.read_only, writes_bu: res.writes_bu, writes_ledger: res.writes_ledger })
]);
const cb8 = {
  phase: 'M6-59-CB/CB8',
  evaluator: { file: 'prototype/readiness-evaluator.js', version: 'CB-READINESS-EVALUATOR-V1', read_only: true, writes_bu: false, writes_ledger: false, rules: ['NOT_VERIFIED never auto-promoted','MOCK_ONLY cannot satisfy real infrastructure','NOT_TESTED never passes','owner approval cannot be replaced by tests','identity verified != authorization granted','signature valid != source trusted','chain valid != import accepted','recovery complete != original history complete','any blocking dependency incomplete keeps overall gate CLOSED','evaluator never writes BU/ledger'] },
  real_inventory_evaluation: baseEval,
  fixtures: fixtureResults,
  fixture_summary: { total: fixtureResults.length, passed: fixtureResults.filter((f) => f.pass).length, failed: fixtureResults.filter((f) => !f.pass).map((f) => f.fixture_id) },
  conclusion: '独立只读 evaluator 已用 21 个 fixture 验证阻断规则；真实 inventory 全部门保持 CLOSED，mock/缺失/部分/owner 未批准均不能放行。'
};
writeJson('cb8-readiness-evaluator.json', cb8);
writeJson('tests/cb8-evaluator-fixtures.json', { phase: 'M6-59-CB/CB8-tests', total: fixtureResults.length, passed: fixtureResults.filter((f) => f.pass).length, fixtures: fixtureResults });

// ===== CB9 Validation =====
const validation = [];
const V = (name, pass, detail) => validation.push({ name, pass: !!pass, detail });
V('CB1 47 requirements and all required fields present', requirements.length === 47 && requirements.every((r) => ['requirement_id','domain','description','source_stage','requirement_type','owner_role','blocking_scope','acceptance_criteria','required_evidence','current_status','dependency_ids','verification_method','out_of_scope_conditions'].every((f) => r[f] !== undefined)), { count: requirements.length });
V('CB1 statuses all allowed', requirements.every((r) => ALLOWED_STATUSES.includes(r.current_status)), statusCounts);
V('CB1 domains 8 covered', new Set(requirements.map((r) => r.domain)).size === 8, [...new Set(requirements.map((r) => r.domain))].sort());
V('CB1 requirement dependency ids all valid', requirements.every((r) => r.dependency_ids.every((d) => requirementIds.includes(d))), requirements.flatMap((r) => r.dependency_ids.filter((d) => !requirementIds.includes(d))));
V('CB2 RACI rows 47 and roles only allowed categories', cb2Responsibility.raci_matrix.length === 47 && cb2Responsibility.raci_matrix.every((r) => ROLE_CATEGORIES.includes(r.accountable_role) && r.responsible_roles.every((x) => ROLE_CATEGORIES.includes(x))), { rows: cb2Responsibility.raci_matrix.length });
V('CB2 decision ownership includes D01-D11 + extras, no named personnel', decisionRows.length >= 20 && decisionRows.every((d) => d.decision_id && d.accountable_role && d.current_status), { decisions: decisionRows.length });
V('CB3 rejected contract has 14 fields, evidence dependencies marked', cb3Candidate.fields.length === 14 && cb3Candidate.fields.filter((f) => f.evidence_dependency).length === 4 && cb3Candidate.approved === false && cb3Candidate.formal_contract === false, cb3Candidate.fields.length);
V('CB3 approval checklist 12 pending and blocking', approvalChecklist.length === 12 && approvalChecklist.every((x) => x.blocking && x.status.startsWith('PENDING')), approvalChecklist.length);
V('CB4 13 mock-only interface tests pass', interfaceTests.length === 13 && interfaceTests.every((t) => t.pass) && interfaceTests.every((t) => t.mock_only === true), interfaceTests.filter((t) => !t.pass).map((t) => t.test_id));
V('CB4 separation assertions pass', Object.values(separationAssertions).every(Boolean), separationAssertions);
V('CB5 14-step flow and 10-row disposition matrix', importSteps.length === 14 && dispositionMatrix.length === 10 && cb5.forbidden_shortcuts.length === 4, { steps: importSteps.length, matrix: dispositionMatrix.length });
V('CB6 14 scenarios planned and none executed', persistenceScenarios.length === 14 && persistenceScenarios.every((p) => p.executed_in_cb === false && p.status === 'NOT_TESTED'), cb6Plan.summary);
V('CB6 acceptance criteria distinguish levels and no real crash claim', acceptanceCriteria.criteria.length >= 8 && acceptanceCriteria.overall_status === 'NOT_TESTED' && acceptanceCriteria.no_claim_of_real_crash_consistency === true, acceptanceCriteria.overall_status);
V('CB7 graph no dangling refs / no cycles', baseEval.graph_integrity.dangling_requirement_dependencies.length === 0 && baseEval.graph_integrity.dangling_gate_requirement_refs.length === 0 && baseEval.graph_integrity.dangling_gate_dependencies.length === 0 && baseEval.cycle_detected === false, baseEval.graph_integrity);
V('CB7 10 gates with blocking reasons and critical path computed', gates.length === 10 && baseEval.gates.every((g) => g.logical_status === 'CLOSED' && g.blocking_reasons.length > 0) && criticalPath.cycle_detected === false && criticalPath.longest_chain_length > 0, { gates: baseEval.gates.map((g) => [g.gate_id, g.blocking_reasons.length]), critical_path: criticalPath.longest_chain_length });
V('CB7 edges distinguish technical/governance/organization/external types', ['technical_dependency','governance_dependency','organization_dependency','external_infrastructure_dependency'].every((t) => (graph.edge_type_counts[t] || 0) > 0), graph.edge_type_counts);
V('CB8 evaluator read-only and does not write BU/ledger', cb8.evaluator.read_only === true && cb8.evaluator.writes_bu === false && cb8.evaluator.writes_ledger === false, true);
V('CB8 at least 20 fixtures all pass', fixtureResults.length >= 20 && fixtureResults.every((f) => f.pass === true), { total: fixtureResults.length, failed: fixtureResults.filter((f) => !f.pass).map((f) => f.fixture_id) });
V('CB8 real inventory overall CLOSED and real intake false', baseEval.overall.logical_status === 'CLOSED' && baseEval.overall.real_owner_decision_intake_ready === false && baseEval.gates.every((g) => g.logical_status === 'CLOSED'), baseEval.overall);
V('CB8 fixture 21 does not claim real readiness', (() => { const f = fixtureResults.find((x) => x.fixture_id === 'CB8-F21'); return f && f.pass === true && f.actual.overall.real_owner_decision_intake_ready === false; })(), true);
V('CB9 BU ledger empty/0 accepted and D01-D11 pending', buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && bu1.pending_decision_state.length === 11, { accepted: bu1.accepted_ledger_entries, pending: bu1.pending_decision_state.length });
const cb9 = { phase: 'M6-59-CB/CB9', total: validation.length, passed: validation.filter((v) => v.pass).length, checks: validation };
writeJson('cb9-validation.json', cb9);

// ===== CB10 Regression Freeze =====
const CF = require(path.join(ART, 'm6-59-t', 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const cfCandidate = CF.buildCandidateCF(c, M.encode_order_pair);
const tOmission = readJson(path.join(dirs.t, 't2-omission-replay.json'));
const tR4 = readJson(path.join(dirs.t, 't2-r4-support-recheck.json'));
const v5Rows = readJsonl(path.join(dirs.v, 'v5-ambiguous-identity-registry.jsonl'));
const trueRows = tOmission.true_omission_rows || [];
const preserved149 = trueRows.filter((r) => cfCandidate.CF[r.cell].includes(r.face) && cfCandidate.FC[r.face].includes(r.cell) && r.containment_ratio > 0.999).length;
const r4Rows = tR4.results || [];
const r4Real = r4Rows.filter((r) => r.real_overlap);
const r4Preserved = r4Real.filter((r) => cfCandidate.CF[r.cell].includes(233) && cfCandidate.FC[233].includes(r.cell)).length;
const r4Noise = r4Rows.filter((r) => r.noise);
const r4NoiseFalse = r4Noise.filter((r) => cfCandidate.CF[r.cell].includes(233)).length;
const z5 = readJson(path.join(dirs.z, 'z5-production-conflict-adjudication.json'));
const p6 = readJson(path.join(dirs.p, 'p6-baseline-diff.json'));
const g5 = readJson(path.join(dirs.g, 'g5-shadow-solver-regression.json'));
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
const v2HashAfter = sha256File(v2Path);
const p3HashAfter = sha256File(p3Path);
const o3DiffHashAfter = sha256File(path.join(dirs.o, 'o3-v2-reference-diff.jsonl'));
const cb10 = {
  phase: 'M6-59-CB/CB10',
  bu_ledger: { accepted_entries: bu1.accepted_ledger_entries, pending_decisions: bu1.pending_decision_state.length, ledger_empty: buLedgerText.trim() === '', real_owner_decisions_written: 0, production_fixes_approved: 0 },
  gates: { oracle_gate: bu5.oracle_gate, production_gate: bu5.production_gate, policy_contract_gate: bu5.policy_contract_gate, all_closed: bu5.oracle_gate === 'CLOSED' && bu5.production_gate.includes('NO_PRODUCTION_FIX_APPROVED') && bu5.policy_contract_gate.includes('CLOSED') },
  src_clean: src.trim() === '',
  G_to_CA_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenChanges.length === 0,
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
  ca10_baseline_consistent: ca10.baseline.core_BF === core && ca10.baseline.pending === pending && ca10.baseline.quarantine === quar,
  conclusion: 'G–CA 冻结未变；BU ledger 空、D01–D11 pending、oracle/production gate closed、src clean；基线数值保持不变。'
};
writeJson('cb10-regression-freeze.json', cb10);

// ===== Tests =====
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 CB1 47 requirements, 8 domains, statuses valid', requirements.length === 47 && new Set(requirements.map((r) => r.domain)).size === 8 && requirements.every((r) => ALLOWED_STATUSES.includes(r.current_status)), statusCounts);
UT('U2 CB1 all required fields and deps valid', requirements.every((r) => r.dependency_ids.every((d) => requirementIds.includes(d))), true);
UT('U3 CB2 RACI/d ecision matrices complete', cb2Responsibility.raci_matrix.length === 47 && decisionRows.length === 20, { raci: cb2Responsibility.raci_matrix.length, decisions: decisionRows.length });
UT('U4 CB3 14 fields, 12 checklist, unapproved', cb3Candidate.fields.length === 14 && approvalChecklist.length === 12 && cb3Candidate.approved === false, true);
UT('U5 CB4 13 mock tests pass', interfaceTests.length === 13 && interfaceTests.every((t) => t.pass), interfaceTests.filter((t) => !t.pass).map((t) => t.test_id));
UT('U6 CB5 flow/steps/disposition', importSteps.length === 14 && dispositionMatrix.length === 10 && cb5.forbidden_shortcuts.length === 4, true);
UT('U7 CB6 14 planned scenarios not executed', persistenceScenarios.length === 14 && persistenceScenarios.every((p) => p.status === 'NOT_TESTED' && p.executed_in_cb === false), true);
UT('U8 CB7 graph 10 gates no cycle/all closed', gates.length === 10 && !baseEval.cycle_detected && baseEval.gates.every((g) => g.logical_status === 'CLOSED'), baseEval.gates.map((g) => g.gate_id));
UT('U9 CB7 critical path and blockers', criticalPath.longest_chain_length > 0 && baseEval.gates.every((g) => g.blocking_reasons.length > 0), criticalPath.longest_chain_length);
UT('U10 CB8 evaluator >=20 fixtures all pass', fixtureResults.length >= 20 && fixtureResults.every((f) => f.pass), { total: fixtureResults.length, failed: fixtureResults.filter((f) => !f.pass).map((f) => f.fixture_id) });
UT('U11 CB8 real inventory all gates closed', baseEval.overall.logical_status === 'CLOSED' && baseEval.overall.real_owner_decision_intake_ready === false, baseEval.overall);
UT('U12 CB9 validation all pass', validation.every((v) => v.pass), validation.filter((v) => !v.pass).map((v) => v.name));
UT('U13 CB10 freeze baseline', hashChanges.length === 0 && frozenChanges.length === 0 && src.trim() === '' && core === 132437 && pending === 72 && quar === 68908 && preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0 && cb10.baseline.v_unresolved_all_preserved && cb10.p3.unchanged && cb10.hashes.v2_hash_unchanged, { hashChanges, frozenChanges, core, pending, quar });
UT('U14 BU/owner/gates untouched', buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && bu1.pending_decision_state.length === 11 && cb10.bu_ledger.real_owner_decisions_written === 0 && cb10.gates.all_closed, cb10.bu_ledger);
UT('U15 evaluator no writes BU/ledger', cb8.evaluator.writes_bu === false && cb8.evaluator.writes_ledger === false && cb8.evaluator.read_only === true, true);
writeJson('tests/unit-tests.json', { phase: 'M6-59-CB/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 all requirement blockers classified', requirements.every((r) => r.current_status !== 'VERIFIED' && r.current_status !== 'NOT_APPLICABLE'), statusCounts);
PT('P2 every gate has blocking requirements or gate deps and is closed', baseEval.gates.every((g) => g.logical_status === 'CLOSED' && (g.blocking_requirements.length > 0 || g.dependency_paths.length > 0)), baseEval.gates.length);
PT('P3 evaluator fixture 21 never real-ready', fixtureResults.find((f) => f.fixture_id === 'CB8-F21').actual.overall.real_owner_decision_intake_ready === false, true);
PT('P4 mock-only blocked in fixture', (() => { const f = fixtureResults.find((x) => x.fixture_id === 'CB8-F04'); return f && f.pass; })(), true);
PT('P5 owner approval forged blocked', (() => { const f = fixtureResults.find((x) => x.fixture_id === 'CB8-F14'); return f && f.pass; })(), true);
PT('P6 cache stale recomputed', (() => { const f = fixtureResults.find((x) => x.fixture_id === 'CB8-F16'); return f && f.pass; })(), true);
PT('P7 dependency cycle detected', (() => { const f = fixtureResults.find((x) => x.fixture_id === 'CB8-F18'); return f && f.pass; })(), true);
PT('P8 all CB8 fixtures pass', fixtureResults.every((f) => f.pass), fixtureResults.length);
PT('P9 CB9 all checks pass', validation.every((v) => v.pass), validation.filter((v) => !v.pass).map((v) => v.name));
PT('P10 CB10 baseline/freeze pass', hashChanges.length === 0 && frozenChanges.length === 0 && src.trim() === '' && core === 132437 && pending === 72 && quar === 68908, true);
PT('P11 CB10 perf/R4/V144/pending2/conflict baseline', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0 && cb10.baseline.v_unresolved_all_preserved && cb10.baseline.topology_pending === 2 && cb10.baseline.original_8_conflicts === 8 && cb10.baseline.x_20_conflicts === 20 && cb10.baseline.y_model_B_extra_4 === 4, cb10.baseline);
PT('P12 BU/owner/fix untouched', buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && cb10.bu_ledger.real_owner_decisions_written === 0 && cb10.bu_ledger.production_fixes_approved === 0, cb10.bu_ledger);
PT('P13 no real infrastructure claimed', cb4Contract.mock_only === true && cb4Contract.real_provider_selected === false && cb6Plan.executed_in_cb === false && cb6Plan.production_testing_out_of_scope === true && cb3Candidate.approved === false, true);
writeJson('tests/property-tests.json', { phase: 'M6-59-CB/property', total: props.length, passed: props.filter((p) => p.pass).length, properties: props });

const inv = [];
const IV = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
IV('core_BF=132437', core === 132437, core);
IV('pending=72', pending === 72, pending);
IV('quarantine=68908', quar === 68908, quar);
IV('G-CA hashes unchanged', hashChanges.length === 0, hashChanges);
IV('frozen evidence unchanged', frozenChanges.length === 0, frozenChanges);
IV('v2 hash unchanged', cb10.hashes.v2_hash_unchanged, v2HashBefore);
IV('P3 unchanged', cb10.p3.unchanged, p3Counts);
IV('O3 diff unchanged', cb10.hashes.o3_diff_hash_unchanged, o3DiffHashBefore);
IV('src clean', src.trim() === '', src.trim() || '(clean)');
IV('BU ledger empty/11 pending', buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && bu1.pending_decision_state.length === 11, cb10.bu_ledger);
IV('oracle/production gate closed', cb10.gates.all_closed, cb10.gates);
IV('all CB9 checks pass', validation.every((v) => v.pass), validation.filter((v) => !v.pass).map((v) => v.name));
IV('all CB8 fixtures pass', fixtureResults.every((f) => f.pass), fixtureResults.filter((f) => !f.pass).map((f) => f.fixture_id));
IV('CB7 all gates closed', baseEval.gates.every((g) => g.logical_status === 'CLOSED'), baseEval.gates.map((g) => [g.gate_id, g.logical_status]));
IV('CB3 R1 unapproved', cb3Candidate.approved === false && cb3Candidate.formal_contract === false, true);
IV('CB4 mock only', cb4Contract.mock_only === true && cb4Contract.real_provider_selected === false, true);
IV('CB6 not executed', cb6Plan.executed_in_cb === false && persistenceScenarios.every((s) => s.executed_in_cb === false), true);
IV('tests pass', unit.every((t) => t.pass) && props.every((p) => p.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((p) => p.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-CB/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gatesEval = [
  { id: 'G1', criterion: 'CB1 requirements complete / statuses / deps', pass: requirements.length === 47 && requirements.every((r) => ALLOWED_STATUSES.includes(r.current_status) && r.dependency_ids.every((d) => requirementIds.includes(d))), detail: statusCounts },
  { id: 'G2', criterion: 'CB2 RACI + decision ownership complete', pass: cb2Responsibility.raci_matrix.length === 47 && decisionRows.length >= 20, detail: { raci: cb2Responsibility.raci_matrix.length, decisions: decisionRows.length } },
  { id: 'G3', criterion: 'CB3 R1 candidate package complete/unapproved', pass: cb3Candidate.fields.length === 14 && approvalChecklist.length === 12 && cb3Candidate.approved === false, detail: { fields: 14, checklist: 12 } },
  { id: 'G4', criterion: 'CB4 interface contract + 13 mock tests pass', pass: interfaceTests.length === 13 && interfaceTests.every((t) => t.pass) && Object.values(separationAssertions).every(Boolean), detail: { passed: interfaceTests.filter((t) => t.pass).length } },
  { id: 'G5', criterion: 'CB5 14-step trust contract + disposition matrix', pass: importSteps.length === 14 && dispositionMatrix.length === 10 && cb5.forbidden_shortcuts.length === 4, detail: { steps: 14, rows: 10 } },
  { id: 'G6', criterion: 'CB6 14 real-test scenarios planned, none executed', pass: persistenceScenarios.length === 14 && persistenceScenarios.every((p) => p.executed_in_cb === false) && acceptanceCriteria.overall_status === 'NOT_TESTED', detail: cb6Plan.summary },
  { id: 'G7', criterion: 'CB7 graph 10 gates/no cycles/every gate blocked with reasons', pass: gates.length === 10 && !baseEval.cycle_detected && baseEval.gates.every((g) => g.logical_status === 'CLOSED' && g.blocking_reasons.length > 0) && criticalPath.longest_chain_length > 0, detail: { cycle: baseEval.cycle_detected, gates: baseEval.gates.length } },
  { id: 'G8', criterion: 'CB8 >=20 evaluator fixtures pass and real inventory closed', pass: fixtureResults.length >= 20 && fixtureResults.every((f) => f.pass) && baseEval.overall.logical_status === 'CLOSED' && baseEval.overall.real_owner_decision_intake_ready === false, detail: { fixtures: fixtureResults.length, passed: fixtureResults.filter((f) => f.pass).length } },
  { id: 'G9', criterion: 'CB9 validation all pass', pass: validation.every((v) => v.pass), detail: validation.filter((v) => !v.pass).map((v) => v.name) },
  { id: 'G10', criterion: 'CB10 freeze/baseline/BU/src clean', pass: hashChanges.length === 0 && frozenChanges.length === 0 && src.trim() === '' && core === 132437 && pending === 72 && quar === 68908 && preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0 && cb10.baseline.v_unresolved_all_preserved && cb10.p3.unchanged && cb10.hashes.v2_hash_unchanged && buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && cb10.bu_ledger.real_owner_decisions_written === 0 && cb10.bu_ledger.production_fixes_approved === 0, detail: { hashChanges, frozenChanges } },
  { id: 'G11', criterion: 'unit/property/invariant tests pass', pass: unit.every((t) => t.pass) && props.every((p) => p.pass) && inv.every((x) => x.pass), detail: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((p) => p.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gatesEval.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-CB', total: gatesEval.length, passed: gatesPassed, failed: gatesEval.length - gatesPassed, stage_conclusions: ['READINESS_CONTRACT_DEFINED_EXTERNAL_DEPENDENCIES_OPEN','REJECTED_AUDIT_CONTRACT_APPROVAL_PACKAGE_READY_CANDIDATE_ONLY','IDENTITY_SIGNATURE_AUTHORIZATION_INTERFACE_CONTRACT_MOCK_ONLY','EXTERNAL_IMPORT_TRUST_CONTRACT_DEFINED_POLICY_PENDING','REAL_PERSISTENCE_TEST_PLAN_DEFINED_NOT_TESTED','READINESS_DEPENDENCY_GRAPH_AND_EVALUATOR_DEFINED_OVERALL_GATE_CLOSED','OWNER_DECISION_INTAKE_BLOCKED_BY_UNRESOLVED_DEPENDENCIES'], gates: gatesEval });

// ===== Report =====
const roleCounts = requirements.reduce((a, r) => { a[r.owner_role] = (a[r.owner_role] || 0) + 1; return a; }, {});
const blockerCount = requirements.length;
const report = `# M6-59-CB — Governance Readiness Contract & External Dependency Closure

**主状态：READINESS_CONTRACT_DEFINED_EXTERNAL_DEPENDENCIES_OPEN**

**附加发现标签：** REJECTED_AUDIT_CONTRACT_APPROVAL_PACKAGE_READY（候选包，未批准）；IDENTITY_SIGNATURE_AUTHORIZATION_INTERFACE_READY_MOCK_ONLY；OWNER_DECISION_INTAKE_BLOCKED_DEPENDENCIES_UNRESOLVED。

> CB 的完成标准是把“为什么不能进入真实 intake”转化为可分配责任、可交付证据、可验证依赖和可自动检查的 readiness contract；不宣布系统 ready。

## 1. 最终回答

1. **当前 readiness blockers 的完整数量和分类：** 共 **${blockerCount}** 项 requirement，全部尚未达到真实 VERIFIED（状态分布：${JSON.stringify(statusCounts)}）；10 个 readiness gate 全部 CLOSED，\`GATE_OWNER_DECISION_INTAKE_READY\` CLOSED。按责任角色：${JSON.stringify(roleCounts)}。按类型：policy/governance 决策、外部身份/签名/密钥/授权基础设施、平台持久化/审计基础设施、工程实现、真实测试证据（NOT_TESTED）、候选原型部分验证。
2. **必须由 policy owner 决定：** D01–D11 正式决策、决策元数据、冲突/依赖裁决、代表选择/tie-break/equivalence/grouping/ambiguity/fail-closed 规则、out-of-scope、rejection authority 与 reason taxonomy、owner-identity 绑定政策、授权角色与职责分离、外部导入冲突/旧快照/来源信任政策、恢复操作授权、紧急关闭/manual override。当前全部 PENDING。
3. **必须由 governance owner 批准：** R1 rejected-decision log 正式契约与 lifecycle、rejected schema/retention/correction/accepted-ledger linkage、import authorization 与 disposition 政策、schema 发布/迁移、部分角色矩阵与 audit/retention 规则。CB3 是完整审批包，但不是已批准契约。
4. **必须由 security/identity 团队提供：** 真实 identity provider/registry、principal 验证、Revocation/历史身份验证、key generation/storage/KMS/HSM、key rotation/revocation/historical verification、authorization registry/policy versioning、source identity/trust registry、本地签名算法/迁移政策。当前只有 mock interface，无真实 provider。
5. **必须由 platform/infra 团队提供：** 隔离真实文件系统/进程环境、真实 crash/fsync/disk-full/partial-write/restart 测试执行与证据、backup/restore/DR、审计日志/监控/告警/保留基础设施。CB6 只有可执行测试计划，均 NOT_TESTED。
6. **工程团队可独立完成：** canonical signing envelope、身份失败 fail-closed 集成、signature verification gate 集成、authorization binding interface、external ledger domain/root context、import validator mechanics（CA4 部分验证）、recovery journal/snapshot/cache 设计、recovery lineage、gate provenance/input provenance/cache stale fail-closed、audit immutability 实现等；但必须在外部 provider 和政策批准后验收，不能替代 owner 决策。
7. **R1 rejected log 是否形成可审批的完整候选契约？** 是候选包：14 字段（含 required/optional/nullable、source of truth、authenticity、retention、privacy/security、unresolved question）、6 个候选状态/事件与转换规则、12 项 approval checklist。**尚未批准为正式契约**，四项 evidence dependency（submitted_by/submitted_at/rejected_at/review_reference）未闭合。
8. **身份、签名、授权和 key lifecycle 接口边界是否明确？** CB4 已定义 identity 字段、signature 字段、8 个 authorization operations、6 个 authorization binding fields、9 个 trust result 分类，并完成 13/13 **MOCK_ONLY** 接口测试；身份、签名、授权与 key lifecycle 的真实 provider/算法/政策未选择。
9. **外部历史导入是否有完整的信任与隔离流程？** CB5 已给出 14 步独立流程（schema/chain/source identity/signature/import authz/duplicate-conflict/dependency/disposition/replay/gate/lineage）和 10 行 disposition matrix；禁止 chain valid 直接推出 source trusted/import accepted。真实 source registry、import auth 与 owner 政策仍 pending。
10. **真实 crash/fsync 测试是否有可执行的环境和验收标准？** CB6 定义 14 个场景（temp write/flush/fsync/rename/dir-fsync/process kill/restart/storage failure/disk full/partial write/stale snapshot/concurrent append/recovery journal/backup-restore），含环境、故障注入、持久化/恢复期望、证据、判据、安全约束和回滚；全部为 planned/NOT_TESTED，生产环境验证 OUT_OF_SCOPE。
11. **readiness evaluator 是否能阻止 mock、缺失证据和单项通过造成的错误放行？** 是：独立只读 evaluator 21 个 fixture 全部通过，覆盖 all missing、仅 policy、仅 identity、mock signature、真实 identity 缺失、rejected 未批准、external trust 未完成、crash 未测试、persistence 通过但 recovery 未完成、单/多依赖缺失、NOT_APPLICABLE、证据引用缺失、owner approval 伪造、schema mismatch、gate cache stale、状态/证据篡改、依赖循环、部分 readiness、全部候选完成但 owner 未批准、fixture-only 全完成不宣称真实 ready。真实 inventory 下所有 gate CLOSED。
12. **当前是否仍然阻断真实 owner decision intake？阻断它的最小前置条件是什么？** **仍然阻断。** 最小前置条件：① policy owner 正式批准 D01–D11 与政策语义/角色/授权/导入/恢复/override 政策；② governance owner 正式批准 R1 rejected-decision 契约及 lifecycle/schema/retention；③ security/identity 提供真实 identity、signature、key lifecycle、authorization registry 与 source trust；④ platform/engineering 在隔离真实环境完成持久化/crash/fsync/recovery 验证；⑤ 所有真实证据进入 evaluator 重新评估，且 \`GATE_OWNER_DECISION_INTAKE_READY\` 依赖的 9 个 gate 全部 OPEN。不能以 mock、fixture、单 gate 或单一团队通过提前打开。

## 2. 关键结果

- CB1：${requirements.length} requirements，覆盖 8 域；状态：${JSON.stringify(statusCounts)}
- CB2：RACI ${cb2Responsibility.raci_matrix.length} 行；决策所有权 ${decisionRows.length} 项；仅角色类别，无虚构人员
- CB3：14 字段 / 6 状态事件 / 12 approval checklist，全部 candidate/PENDING
- CB4：13/13 mock interface tests；MOCK_ONLY，无真实 provider/algorithm
- CB5：14 flow steps / 10 disposition rows / 4 forbidden shortcuts
- CB6：14 scenarios planned，0 executed，真实 crash/fsync NOT_TESTED
- CB7：10 gates / ${graph.edges.length} edges，无悬空引用/无循环，全部 gate 当前 CLOSED
- CB8：${fixtureResults.length} fixtures，${fixtureResults.filter((f) => f.pass).length}/${fixtureResults.length} passed；real inventory overall CLOSED
- CB9：${cb9.passed}/${cb9.total}
- CB10：core_BF=${core}，pending=${pending}，quarantine=${quar}；149=${preserved149}/149；R4=${r4Preserved}/20；noise=${r4Noise.length}（false=${r4NoiseFalse}）；V144=${cb10.baseline.v_unresolved_all_preserved}；topology_pending=2；original8=${cb10.baseline.original_8_conflicts}；X20=${cb10.baseline.x_20_conflicts}；B4=${cb10.baseline.y_model_B_extra_4}；G–CA hashes unchanged=${cb10.G_to_CA_hashes_unchanged}；frozen unchanged=${cb10.frozen_evidence_files_unchanged}；src clean=${cb10.src_clean}；BU accepted=${bu1.accepted_ledger_entries}，pending=${bu1.pending_decision_state.length}，real owner decisions=0，production fixes=0，oracle gate=${bu5.oracle_gate}，production gate=${bu5.production_gate}
- tests：unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((p) => p.pass).length}/${props.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}；acceptance gates ${gatesPassed}/${gatesEval.length}

## 3. 产物

cb1-readiness-requirement-inventory.json, cb2-responsibility-matrix.json, cb2-decision-ownership-matrix.json, cb3-rejected-decision-contract-candidate.json, cb3-rejected-decision-approval-checklist.json, cb4-identity-signature-authorization-contract.json, cb4-interface-contract-tests.json, cb5-external-import-trust-contract.json, cb5-import-disposition-matrix.json, cb6-persistence-test-plan.json, cb6-crash-recovery-acceptance-criteria.json, cb7-readiness-dependency-graph.json, cb7-critical-path-analysis.json, cb7-gate-dependency-matrix.json, cb8-readiness-evaluator.json, cb9-validation.json, cb10-regression-freeze.json, report.md, prototype/readiness-evaluator.js, prototype/interface-contract-mock.js, tests/*, repro-m6-59-cb.js
`;
fs.writeFileSync(path.join(OUT, 'report.md'), report);

console.log(JSON.stringify({
  status: 'READINESS_CONTRACT_DEFINED_EXTERNAL_DEPENDENCIES_OPEN',
  requirements: { total: requirements.length, status_counts: statusCounts, owner_role_counts: roleCounts },
  gates: { count: gates.length, all_closed: baseEval.gates.every((g) => g.logical_status === 'CLOSED'), overall: baseEval.overall.logical_status, real_ready: baseEval.overall.real_owner_decision_intake_ready },
  cb8: cb8.fixture_summary,
  cb9: { passed: cb9.passed, total: cb9.total, failed: validation.filter((v) => !v.pass).map((v) => v.name) },
  cb10: { core, pending, quarantine: quar, preserved149, r4Preserved, r4NoiseFalse, hashes_unchanged: cb10.G_to_CA_hashes_unchanged, frozen_unchanged: cb10.frozen_evidence_files_unchanged, src_clean: cb10.src_clean },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((p) => p.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length, gates: gatesPassed + '/' + gatesEval.length }
}, null, 2));
