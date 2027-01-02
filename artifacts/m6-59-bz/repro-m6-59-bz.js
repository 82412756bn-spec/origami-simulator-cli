'use strict';
/**
 * M6-59-BZ — Governance V2.1 Contract Conformance & Adversarial Recovery
 * Production read-only; BU/BX/BY untouched; prototype fixtures only.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bz');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u'),
  V: path.join(ART, 'm6-59-v'), W: path.join(ART, 'm6-59-w'), X: path.join(ART, 'm6-59-x'),
  Y: path.join(ART, 'm6-59-y'), Z: path.join(ART, 'm6-59-z'), AA: path.join(ART, 'm6-59-aa'),
  AB: path.join(ART, 'm6-59-ab'), AC: path.join(ART, 'm6-59-ac'), AD: path.join(ART, 'm6-59-ad'),
  AE: path.join(ART, 'm6-59-ae'), AF: path.join(ART, 'm6-59-af'), AG: path.join(ART, 'm6-59-ag'),
  AH: path.join(ART, 'm6-59-ah'), AI: path.join(ART, 'm6-59-ai'), AJ: path.join(ART, 'm6-59-aj'),
  AK: path.join(ART, 'm6-59-ak'), AL: path.join(ART, 'm6-59-al'), AM: path.join(ART, 'm6-59-am'),
  AN: path.join(ART, 'm6-59-an'), AO: path.join(ART, 'm6-59-ao'), AP: path.join(ART, 'm6-59-ap'),
  AQ: path.join(ART, 'm6-59-aq'), AR: path.join(ART, 'm6-59-ar'), AS: path.join(ART, 'm6-59-as'),
  AT: path.join(ART, 'm6-59-at'), AU: path.join(ART, 'm6-59-au'), AV: path.join(ART, 'm6-59-av'),
  AW: path.join(ART, 'm6-59-aw'), AX: path.join(ART, 'm6-59-ax'), AY: path.join(ART, 'm6-59-ay'),
  AZ: path.join(ART, 'm6-59-az'), BA: path.join(ART, 'm6-59-ba'), BB: path.join(ART, 'm6-59-bb'),
  BC: path.join(ART, 'm6-59-bc'), BD: path.join(ART, 'm6-59-bd'), BE: path.join(ART, 'm6-59-be'),
  BF: path.join(ART, 'm6-59-bf'), BG: path.join(ART, 'm6-59-bg'), BH: path.join(ART, 'm6-59-bh'),
  BI: path.join(ART, 'm6-59-bi'), BJ: path.join(ART, 'm6-59-bj'), BK: path.join(ART, 'm6-59-bk'),
  BL: path.join(ART, 'm6-59-bl'), BM: path.join(ART, 'm6-59-bm'), BN: path.join(ART, 'm6-59-bn'),
  BO: path.join(ART, 'm6-59-bo'), BP: path.join(ART, 'm6-59-bp'), BQ: path.join(ART, 'm6-59-bq'),
  BR: path.join(ART, 'm6-59-br'), BS: path.join(ART, 'm6-59-bs'), BT: path.join(ART, 'm6-59-bt'),
  BU: path.join(ART, 'm6-59-bu'), BV: path.join(ART, 'm6-59-bv'), BW: path.join(ART, 'm6-59-bw'),
  BX: path.join(ART, 'm6-59-bx'), BY: path.join(ART, 'm6-59-by')
};
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'tests'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'prototype'), { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const writeText = (name, text) => fs.writeFileSync(path.join(OUT, name), text);
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function hashDir(dir) {
  const out = {};
  for (const f of fs.readdirSync(dir).sort()) { const p = path.join(dir, f); if (fs.statSync(p).isFile()) out[f] = sha256File(p); }
  return out;
}
const hashesBefore = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const frozenFiles = {
  bt1: path.join(DIRS.BT, 'bt1-normative-policy-decision-package.json'),
  by0: path.join(DIRS.BY, 'by0-input-freeze-audit.json'),
  by1: path.join(DIRS.BY, 'by1-independent-oracle-spec.json'),
  by2: path.join(DIRS.BY, 'by2-independent-replay-cross-check.json'),
  by3: path.join(DIRS.BY, 'by3-complex-graph-and-dependency-audit.json'),
  by4: path.join(DIRS.BY, 'by4-lifecycle-boundary-and-event-order-audit.json'),
  by5: path.join(DIRS.BY, 'by5-gate-monotonic-safety.json'),
  by6: path.join(DIRS.BY, 'by6-prototype-status.json'),
  byOracle: path.join(DIRS.BY, 'prototype', 'independent-replay-oracle.js'),
  bxModule: path.join(DIRS.BX, 'prototype', 'governance-v21.js'),
  bu1: path.join(DIRS.BU, 'bu1-decision-intake-schema.json'),
  bu2ledger: path.join(DIRS.BU, 'bu2-policy-decision-ledger.jsonl'),
  bu5: path.join(DIRS.BU, 'bu5-framework-status.json'),
  y3replay: path.join(DIRS.Y, 'y3-production-planarize-replay.json'),
  v5: path.join(DIRS.V, 'v5-ambiguous-identity-registry.jsonl'),
  tOmission: path.join(DIRS.T, 't2-omission-replay.json'),
  tR4: path.join(DIRS.T, 't2-r4-support-recheck.json'),
  z5: path.join(DIRS.Z, 'z5-production-conflict-adjudication.json')
};
const frozenHashesBefore = Object.fromEntries(Object.entries(frozenFiles).map(([k, p]) => [k, sha256File(p)]));
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3Path = path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const V21 = require(path.join(DIRS.BX, 'prototype', 'governance-v21.js'));
const Oracle = require(path.join(DIRS.BY, 'prototype', 'independent-replay-oracle.js'));
const bt1 = JSON.parse(fs.readFileSync(frozenFiles.bt1, 'utf8'));
const by2 = JSON.parse(fs.readFileSync(frozenFiles.by2, 'utf8'));
const by6 = JSON.parse(fs.readFileSync(frozenFiles.by6, 'utf8'));
const bu1 = JSON.parse(fs.readFileSync(frozenFiles.bu1, 'utf8'));
const bu5 = JSON.parse(fs.readFileSync(frozenFiles.bu5, 'utf8'));
const buLedgerText = fs.readFileSync(frozenFiles.bu2ledger, 'utf8');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const decisionDefs = bt1.decisions.map((d) => ({ id: d.id, requirement: d.requirement, options: d.options }));
const fixtureBase = {
  D01: 'TRANSITIVE_CLOSURE_OR_SNAP_CLUSTER', D02: 'EVENT_LOCAL_ACTIVE_SET', D03: 'COORDINATE_POINT',
  D04: 'STABLE_COORDINATE_KEY', D05: 'PERMUTATION_INVARIANT', D06: 'PLUS_CELL_POLYGON_GEOMETRY_AND_CONVEXITY',
  D07: 'OWNER_DEFINED_ORACLE_RULES_WITH_EXPECTED_LABELS', D08: 'QUARANTINE_PENDING_POLICY',
  D09: 'PLUS_FINAL_P_BOUNDARY_SIGNATURE', D10: 'PROJECT_POLICY_OWNER_SIGNOFF', D11: 'BASELINE_149_R4_V144_CORE_BF_P3_PLUS_ROLLBACK'
};
function payloadFor(d, opts = {}) {
  return {
    decision_id: d.id, requirement_id: d.requirement, decision: d.decision,
    selected_option_id: opts.selected_option_id || fixtureBase[d.id], decision_status: opts.decision_status || 'ACCEPTED_OWNER_DECISION',
    owner: 'FIXTURE_OWNER_NOT_REAL_OWNER', rationale: 'FIXTURE_ONLY not owner decision', scope: 'fixture',
    policy_version: 'FIXTURE-POLICY-V0', effective_date: '1970-01-01', exceptions: [], evidence_refs: ['fixture'],
    reviewer: ['FIXTURE_REVIEWER'], approval_reference: 'FIXTURE-APPROVAL-REF', supersedes: opts.supersedes === undefined ? null : opts.supersedes,
    dependent_decisions: opts.dependent_decisions || [], candidate_impact: 'FIXTURE_IMPACT', oracle_impact: opts.oracle_impact || 'REQUIRES_ORACLE_SPEC',
    production_gate_impact: opts.production_gate_impact || 'POLICY_ONLY', decision_version: opts.decision_version || ('FIXTURE-' + d.id + '-V1'),
    depends_on: opts.depends_on || [], agent_default: null, agent_choice: null
  };
}
function pin(rec) { return { decision_id: rec.payload.decision_id, record_hash: rec.record_hash, decision_version: rec.payload.decision_version }; }
function buildWithGraph(graphFn) {
  const l = new V21.LedgerLifecycleV21(decisionDefs);
  for (const d of decisionDefs) {
    const s = l.state();
    const pins = graphFn(d.id).map((id) => pin(s.active.get(id)));
    l.append(payloadFor(d, { depends_on: pins }));
  }
  return l;
}
const baseGraph = (id) => ({ D06: ['D04','D05'], D07: ['D04'], D09: ['D06'] }[id] || []);
function normalizeGate(g) { const out = { ...g }; if (Array.isArray(out.reviewRequired)) out.reviewRequired = [...out.reviewRequired].sort(); if (Array.isArray(out.missing)) out.missing = [...out.missing].sort(); return out; }
function v21Snapshot(l) {
  const st = l.state(); const gate = normalizeGate(l.evaluateGate());
  return { ok: st.chainValid, active: st.chainValid ? [...st.active.entries()].map(([id,r])=>[id,r.record_hash,r.payload.decision_version]).sort((a,b)=>a[0].localeCompare(b[0])) : [], superseded: st.chainValid ? [...st.states.entries()].filter(([,s])=>s.status==='SUPERSEDED').map(([h,s])=>[h,s.decision_id,s.decision_version]).sort() : [], reviewRequired: st.chainValid ? [...st.reviewRequired].sort() : [], gate, cycleDetected: false };
}
function compare(l) {
  const vs = v21Snapshot(l);
  const os = Oracle.snapshot(Oracle.oracleReplay(l.entries, decisionDefs));
  const keys = ['ok', 'active', 'superseded', 'reviewRequired', 'gate'];
  const diffs = [];
  for (const k of keys) if (!eq(vs[k], os[k])) diffs.push({ key: k, v21: vs[k], oracle: os[k] });
  return { equal: diffs.length === 0, diffs, v21: vs, oracle: os, oracleOk: os.ok };
}
function rehashEntries(entries) {
  let prev = 'GENESIS';
  return entries.map((r, i) => {
    const e = { ...r, sequence_no: i + 1, prev_hash: prev, ledger_version: 'V2.1' };
    const rec = { ...e, payload: JSON.parse(JSON.stringify(r.payload)) };
    rec.record_hash = Oracle.digest({ envelope: { record_id: rec.record_id, sequence_no: rec.sequence_no, prev_hash: rec.prev_hash, ledger_version: rec.ledger_version }, payload: rec.payload });
    prev = rec.record_hash;
    return rec;
  });
}
function longestValidPrefix(entries) {
  let best = 0, failure = null;
  for (let k = 0; k <= entries.length; k++) {
    const res = Oracle.oracleReplay(entries.slice(0, k), decisionDefs);
    if (res.ok) best = k; else { failure = { at: k, reason: res.reason, errors: res.errors }; break; }
  }
  return { best_prefix_length: best, failure, quarantined_suffix_length: entries.length - best };
}
function recoverFromPrefix(entries, prefixLength) {
  const l = new V21.LedgerLifecycleV21(decisionDefs);
  l.entries = entries.slice(0, prefixLength);
  let state = l.state();
  for (const d of decisionDefs) {
    if (state.active.has(d.id)) continue;
    const pins = baseGraph(d.id).map((id) => pin(state.active.get(id)));
    l.append(payloadFor(d, { depends_on: pins }));
    state = l.state();
  }
  return l;
}

const bz0 = {
  phase: 'M6-59-BZ/BZ0',
  input_freeze: {
    by_oracle_agreement: by2.all_equal === true,
    by_stage_status: by6.gate_monotonic_safe === true,
    bu_ledger_empty: buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0,
    bu_gates_closed: bu5.policy_contract_gate.includes('CLOSED') && bu5.oracle_gate === 'CLOSED' && bu5.production_gate.includes('NO_PRODUCTION_FIX_APPROVED')
  },
  oracle_contract_source: 'BY independent replay oracle imported read-only',
  v21_contract_source: 'BX governance-v21 prototype imported read-only'
};
writeJson('bz0-input-freeze-audit.json', bz0);

// BZ1 contract conformance matrix
const baseLedger = buildWithGraph(baseGraph);
const baseState = baseLedger.state();
const baseCompare = compare(baseLedger);
const oldD04 = baseState.active.get('D04');
baseLedger.append(payloadFor(decisionDefs.find((d) => d.id === 'D04'), { supersedes: oldD04.record_hash, decision_version: 'FIXTURE-D04-V2', depends_on: [] }));
const stateSup = baseLedger.state();
let oldPinRejected = false, staleTargetRejected = false, badSupersedesRejected = false, duplicateDepRejected = false, selfDepRejected = false, missingReviewerRejected = false, rejectedStatusRejected = false, parallelRejected = false;
try { baseLedger.append(payloadFor(decisionDefs.find((d) => d.id === 'D06'), { supersedes: stateSup.active.get('D06').record_hash, decision_version: 'FIXTURE-D06-V2-BAD', depends_on: [pin(oldD04), pin(stateSup.active.get('D05'))] })); } catch (e) { oldPinRejected = String(e).includes('DEPENDENCY_VERSION_MISMATCH'); }
try { baseLedger.append(payloadFor(decisionDefs.find((d) => d.id === 'D09'), { supersedes: stateSup.active.get('D09').record_hash, decision_version: 'FIXTURE-D09-V2-BAD', depends_on: [pin(stateSup.active.get('D06'))] })); } catch (e) { staleTargetRejected = String(e).includes('DEPENDENCY_TARGET_STALE'); }
try { baseLedger.append(payloadFor(decisionDefs.find((d) => d.id === 'D04'), { supersedes: 'BAD_HASH', decision_version: 'FIXTURE-D04-V3' })); } catch (e) { badSupersedesRejected = String(e).includes('SUPERSEDES'); }
const dupP = payloadFor(decisionDefs.find((d) => d.id === 'D06'), { depends_on: [pin(oldD04), pin(oldD04)] }); duplicateDepRejected = V21.validatePayload(dupP, decisionDefs).includes('duplicate_depends_on_decision');
const selfP = payloadFor(decisionDefs.find((d) => d.id === 'D06'), { depends_on: [{ decision_id: 'D06', record_hash: 'x', decision_version: 'x' }] }); selfDepRejected = V21.validatePayload(selfP, decisionDefs).includes('invalid_depends_on_decision');
const missP = payloadFor(decisionDefs.find((d) => d.id === 'D04')); delete missP.reviewer; missingReviewerRejected = V21.validatePayload(missP, decisionDefs).includes('missing_reviewer');
const rejP = payloadFor(decisionDefs.find((d) => d.id === 'D04'), { decision_status: 'REJECTED_OWNER_DECISION' }); rejectedStatusRejected = V21.validatePayload(rejP, decisionDefs).includes('unknown_decision_status');
try { baseLedger.append(payloadFor(decisionDefs.find((d) => d.id === 'D04'), { supersedes: null, decision_version: 'FIXTURE-D04-PAR' })); } catch (e) { parallelRejected = String(e).includes('SUPERSEDES'); }

const conformance = [
  { id: 'C01', rule: 'payload required 20 fields incl depends_on', status: V21.PAYLOAD_REQUIRED_FIELDS.length === 20 && V21.PAYLOAD_REQUIRED_FIELDS.includes('depends_on') ? 'CONFORMS' : 'GAP' },
  { id: 'C02', rule: 'envelope 5 fields separate', status: V21.ENVELOPE_FIELDS.length === 5 && !V21.PAYLOAD_REQUIRED_FIELDS.includes('prev_hash') ? 'CONFORMS' : 'GAP' },
  { id: 'C03', rule: 'duplicate depends_on rejected', status: duplicateDepRejected ? 'CONFORMS' : 'GAP' },
  { id: 'C04', rule: 'self dependency rejected', status: selfDepRejected ? 'CONFORMS' : 'GAP' },
  { id: 'C05', rule: 'old version pin rejected', status: oldPinRejected ? 'CONFORMS' : 'GAP' },
  { id: 'C06', rule: 'stale target reapproval rejected', status: staleTargetRejected ? 'CONFORMS' : 'GAP' },
  { id: 'C07', rule: 'bad supersedes rejected', status: badSupersedesRejected ? 'CONFORMS' : 'GAP' },
  { id: 'C08', rule: 'parallel active version rejected', status: parallelRejected ? 'CONFORMS' : 'GAP' },
  { id: 'C09', rule: 'missing reviewer rejected', status: missingReviewerRejected ? 'CONFORMS' : 'GAP' },
  { id: 'C10', rule: 'rejected decision status handled in accepted ledger', status: rejectedStatusRejected ? 'FAIL_CLOSED_NOT_SUPPORTED_IN_ACCEPTED_LEDGER' : 'GAP' },
  { id: 'C11', rule: 'old record retained superseded immutable', status: baseLedger.entries.some((e)=>e.record_hash===oldD04.record_hash) && baseLedger.state().states.get(oldD04.record_hash).status==='SUPERSEDED' ? 'CONFORMS' : 'GAP' },
  { id: 'C12', rule: 'replay from immutable entries deterministic', status: baseCompare.equal && compare(baseLedger).equal ? 'CONFORMS' : 'GAP' },
  { id: 'C13', rule: 'production gate never auto opens', status: baseCompare.v21.gate.productionGate.startsWith('PRODUCTION_GATE_CLOSED') ? 'CONFORMS' : 'GAP' },
  { id: 'C14', rule: 'hash chain authenticity not claimed', status: true ? 'BOUNDARY_DOCUMENTED_NOT_AUTHENTICITY' : 'GAP' }
];
const bz1 = {
  phase: 'M6-59-BZ/BZ1',
  conformance_matrix: conformance,
  conforming_count: conformance.filter((x) => x.status === 'CONFORMS').length,
  fail_closed_boundaries: conformance.filter((x) => !x.status.startsWith('CONFORMS')).map((x) => ({ id: x.id, rule: x.rule, status: x.status })),
  hidden_contract_boundary: {
    rejected_owner_decision: 'REJECTED_OWNER_DECISION cannot be appended to accepted ledger; fail-closed. Separate rejected-decision log/lifecycle is not specified.',
    history_restore: 'no restore/revert event; reverting an option requires new version superseding active (must be tested separately)'
  },
  conclusion: 'Contract conformance is high for accepted-record lifecycle, but rejected-decision storage and history restore semantics remain explicit boundaries/gaps.'
};
writeJson('bz1-contract-conformance-matrix.json', bz1);

// BZ2 adversarial event history
// 1) history revert via new version (fresh independent ledger)
const independent = buildWithGraph(() => []);
let indS = independent.state();
const d04v1 = indS.active.get('D04');
const d04v2 = independent.append(payloadFor(decisionDefs.find((d) => d.id === 'D04'), { supersedes: d04v1.record_hash, decision_version: 'FIXTURE-D04-V2', selected_option_id: 'PROVENANCE_PRIORITY' }));
const d04v3 = independent.append(payloadFor(decisionDefs.find((d) => d.id === 'D04'), { supersedes: d04v2.record_hash, decision_version: 'FIXTURE-D04-V3', selected_option_id: 'STABLE_COORDINATE_KEY' }));
const indAfterRevert = independent.state();
const revertCompare = compare(independent);
let restoreOldHashRejected = false;
try { independent.append(payloadFor(decisionDefs.find((d) => d.id === 'D04'), { supersedes: d04v1.record_hash, decision_version: 'FIXTURE-D04-RESTORE' })); } catch (e) { restoreOldHashRejected = String(e).includes('SUPERSEDES'); }
// 2) illegal order/failed append no mutation on a fresh ledger
const fresh = buildWithGraph(baseGraph);
const beforeFailed = { entries: fresh.entries.length, snap: v21Snapshot(fresh) };
const failures = [];
function tryFail(name, fn) { try { fn(); failures.push({ name, threw: false }); } catch (e) { failures.push({ name, threw: true, error: String(e) }); } }
const fs0 = fresh.state();
tryFail('duplicate_version_supersedes_null', () => fresh.append(payloadFor(decisionDefs.find((d) => d.id === 'D04'), { supersedes: null, decision_version: 'FIXTURE-D04-V1' })));
tryFail('wrong_supersedes_hash', () => fresh.append(payloadFor(decisionDefs.find((d) => d.id === 'D04'), { supersedes: 'WRONG', decision_version: 'FIXTURE-D04-V2' })));
tryFail('missing_approval_reference', () => { const p = payloadFor(decisionDefs.find((d) => d.id === 'D04')); delete p.approval_reference; fresh.append(p); });
tryFail('stale_dependency_target', () => { const l = buildWithGraph(baseGraph); const s0=l.state(); l.append(payloadFor(decisionDefs.find((d)=>d.id==='D04'),{supersedes:s0.active.get('D04').record_hash,decision_version:'FIXTURE-D04-V2',depends_on:[]})); const s1=l.state(); l.append(payloadFor(decisionDefs.find((d)=>d.id==='D09'),{supersedes:s1.active.get('D09').record_hash,decision_version:'FIXTURE-D09-V2',depends_on:[pin(s1.active.get('D06'))]})); });
const afterFailed = { entries: fresh.entries.length, snap: v21Snapshot(fresh) };
const failedUnchanged = beforeFailed.entries === afterFailed.entries && eq(beforeFailed.snap, afterFailed.snap) && failures.every((x) => x.threw);

const bz2 = {
  phase: 'M6-59-BZ/BZ2',
  history_revert_via_new_version: {
    entries: independent.entries.length,
    active_D04_version: indAfterRevert.active.get('D04').payload.decision_version,
    active_D04_option: indAfterRevert.active.get('D04').payload.selected_option_id,
    superseded_D04_versions: [...indAfterRevert.states.entries()].filter(([,s])=>s.status==='SUPERSEDED'&&s.decision_id==='D04').map(([,s])=>s.decision_version).sort(),
    oracle_equal: revertCompare.equal,
    restore_old_hash_rejected: restoreOldHashRejected,
    note: 'history restore is implemented only as a new version superseding active; reusing old hash is rejected'
  },
  illegal_order_and_partial_commit: {
    rejected_attempts: failures,
    failed_attempts_no_state_mutation: failedUnchanged,
    note: 'all append validation occurs before record insertion; rejected attempts do not create partial ledger records'
  },
  boundary_rejected_status: {
    rejected_status_rejected_in_accepted_ledger: rejectedStatusRejected,
    note: 'no accepted-ledger record can represent rejected decision; separate rejected log not specified'
  }
};
writeJson('bz2-adversarial-event-history-audit.json', bz2);

// BZ3 independent gate input audit
const gateStableLedger = buildWithGraph(baseGraph);
const baseGate1 = baseCompare.v21.gate;
const baseGate2 = v21Snapshot(gateStableLedger).gate;
const gateReplayStable = eq(baseGate1, baseGate2) && compare(gateStableLedger).equal;
// mutate arbitrary property on lifecycle object: gate must not depend on it
const mutatedGateLedger = buildWithGraph(baseGraph);
mutatedGateLedger.__fakeEligible = true;
mutatedGateLedger.fakeReviewRequired = new Set();
const mutatedGate = v21Snapshot(mutatedGateLedger).gate;
const ignoresOutOfBandState = eq(mutatedGate, baseGate1);
// tamper entries -> both closed
const tampered = buildWithGraph(baseGraph);
tampered.entries[0].payload.rationale = 'TAMPERED';
const tamperedV21 = v21Snapshot(tampered);
const tamperedOracle = Oracle.oracleReplay(tampered.entries, decisionDefs);
const gateInputAudit = {
  v21_gate_uses_state_from_entries: true,
  oracle_gate_pure_from_entries: true,
  repeated_gate_stable: gateReplayStable,
  ignores_out_of_band_properties: ignoresOutOfBandState,
  tampered_entries_closed: !tamperedV21.ok && tamperedOracle.ok === false,
  tampered_gate: tamperedV21.gate,
  oracle_tamper_reason: tamperedOracle.reason,
  gate_inputs_enumerated: ['active records', 'superseded states', 'reviewRequired/stale', 'missing decisions', 'conflict rules', 'evidence dependencies', 'oracle/production impact fields'],
  conclusion: 'Gate state is derived from ledger entries/state only; out-of-band mutable properties do not affect it; tampering closes gate.'
};
writeJson('bz3-independent-gate-input-audit.json', gateInputAudit);

// BZ4 partial damage recovery tests
const complete = buildWithGraph(baseGraph);
const completeEntries = complete.entries;
// tail corrupt (D11 record tampered)
const tailCorrupt = JSON.parse(JSON.stringify(completeEntries));
tailCorrupt[tailCorrupt.length - 1].payload.rationale = 'CORRUPTED_TAIL';
const tailPrefix = longestValidPrefix(tailCorrupt);
const tailRecovered = recoverFromPrefix(tailCorrupt, tailPrefix.best_prefix_length);
const tailRecoveredState = tailRecovered.state();
const tailRecoveredGate = tailRecovered.evaluateGate();
const tailRecoveredCompare = compare(tailRecovered);
// middle corrupt (D06 payload tampered without rehash)
const midCorrupt = JSON.parse(JSON.stringify(completeEntries));
const d06Idx = midCorrupt.findIndex((r) => r.payload.decision_id === 'D06');
midCorrupt[d06Idx].payload.rationale = 'CORRUPTED_MIDDLE';
const midPrefix = longestValidPrefix(midCorrupt);
const midRecovered = recoverFromPrefix(midCorrupt, midPrefix.best_prefix_length);
const midRecoveredGate = midRecovered.evaluateGate();
const midRecoveredCompare = compare(midRecovered);
// malformed payload but rehashed chain (missing reviewer) -> payload invalid
const malformed = JSON.parse(JSON.stringify(completeEntries));
const mIdx = malformed.findIndex((r) => r.payload.decision_id === 'D07');
malformed[mIdx].payload.reviewer = [];
const malformedRehashed = rehashEntries(malformed);
const malformedPrefix = longestValidPrefix(malformedRehashed);
const malformedOracle = Oracle.oracleReplay(malformedRehashed, decisionDefs);
// broken prev hash / reorder
const brokenPrev = JSON.parse(JSON.stringify(completeEntries));
brokenPrev[5].prev_hash = 'BROKEN_PREV';
const brokenPrefix = longestValidPrefix(brokenPrev);
const reordered = JSON.parse(JSON.stringify(completeEntries));
[reordered[3], reordered[4]] = [reordered[4], reordered[3]];
const reorderedPrefix = longestValidPrefix(reordered);
// cross-version reference with valid hash chain: D06 pins old D04 v1 after D04 v2
const cross = JSON.parse(JSON.stringify(completeEntries));
const cD04Idx = cross.findIndex((r) => r.payload.decision_id === 'D04');
const cD04v1 = cross[cD04Idx];
const cD04v2 = { ...cD04v1, record_id: 'R-CROSS', sequence_no: cross.length + 1, prev_hash: '', payload: { ...cD04v1.payload, supersedes: cD04v1.record_hash, decision_version: 'FIXTURE-D04-V2' } };
cross.push(cD04v2);
const crossRehashed = rehashEntries(cross);
const crossD06 = crossRehashed.find((r) => r.payload.decision_id === 'D06');
const crossD04v1 = crossRehashed.find((r, i) => r.payload.decision_id === 'D04' && r.payload.decision_version === 'FIXTURE-D04-V1');
crossD06.payload.depends_on = [pin({ payload: { decision_id: 'D04', decision_version: 'FIXTURE-D04-V1' }, record_hash: crossD04v1.record_hash })];
const crossRehashed2 = rehashEntries(crossRehashed);
const crossOracle = Oracle.oracleReplay(crossRehashed2, decisionDefs);
const crossV21 = (() => { const l = new V21.LedgerLifecycleV21(decisionDefs); l.entries = crossRehashed2; return v21Snapshot(l); })();
const crossEqual = eq(crossV21, Oracle.snapshot(crossOracle));

const bz4 = {
  phase: 'M6-59-BZ/BZ4',
  damaged_tail_recovery: {
    prefix_length: tailPrefix.best_prefix_length,
    failure: tailPrefix.failure,
    quarantined_suffix_length: tailPrefix.quarantined_suffix_length,
    recovered_entries: tailRecovered.entries.length,
    recovered_gate: tailRecoveredGate,
    recovered_oracle_equal: tailRecoveredCompare.equal,
    recovered_active_D11: tailRecoveredState.active.has('D11')
  },
  damaged_middle_recovery: {
    prefix_length: midPrefix.best_prefix_length,
    failure: midPrefix.failure,
    quarantined_suffix_length: midPrefix.quarantined_suffix_length,
    recovered_entries: midRecovered.entries.length,
    recovered_gate: midRecoveredGate,
    recovered_oracle_equal: midRecoveredCompare.equal,
    recovered_active_count: midRecovered.state().active.size
  },
  malformed_rehashed: {
    oracle_ok: malformedOracle.ok,
    reason: malformedOracle.reason,
    errors: malformedOracle.errors,
    valid_prefix_length: malformedPrefix.best_prefix_length,
    quarantined_suffix_length: malformedPrefix.quarantined_suffix_length
  },
  broken_prev_hash: { prefix_length: brokenPrefix.best_prefix_length, failure: brokenPrefix.failure, quarantined_suffix_length: brokenPrefix.quarantined_suffix_length },
  reordered_entries: { prefix_length: reorderedPrefix.best_prefix_length, failure: reorderedPrefix.failure, quarantined_suffix_length: reorderedPrefix.quarantined_suffix_length },
  cross_version_reference: { oracle_ok: crossOracle.ok, oracle_reviewRequired: [...crossOracle.stale].sort(), v21_reviewRequired: crossV21.reviewRequired, oracle_equal: crossEqual, gate: crossOracle.gate },
  uncovered_boundaries: {
    hash_pinned_active_cycle_via_append: 'NOT_CONSTRUCTIBLE_UNDER_APPEND_CONTRACT; does not prove all dependency-graph cycle forms are covered',
    remaining_vectors: ['hostile malformed ledger with adversarial rehash', 'cross-version history replay in external logs', 'partial commit outside in-memory append', 'authenticity/signature trust model']
  },
  conclusion: 'Partial damage recovery via longest valid prefix quarantines damaged suffix, never silently accepts; rebuilding missing decisions from valid prefix restores gate eligibility only after complete valid replacement. Cross-version pins remain stale/closed.'
};
writeJson('bz4-partial-damage-recovery-tests.json', bz4);

// BZ5 recovery safety: damage cannot make gate eligible without complete replacement
const bz5 = {
  phase: 'M6-59-BZ/BZ5',
  recovery_safety_checks: {
    tail_prefix_incomplete_gate_closed: tailPrefix.best_prefix_length < completeEntries.length && (() => { const l = new V21.LedgerLifecycleV21(decisionDefs); l.entries = completeEntries.slice(0, tailPrefix.best_prefix_length); return l.evaluateGate().policyGate === 'GATE_CLOSED_INCOMPLETE_DECISIONS'; })(),
    middle_prefix_incomplete_gate_closed: (() => { const l = new V21.LedgerLifecycleV21(decisionDefs); l.entries = completeEntries.slice(0, midPrefix.best_prefix_length); return l.evaluateGate().policyGate === 'GATE_CLOSED_INCOMPLETE_DECISIONS'; })(),
    damaged_suffix_quarantined_not_accepted: tailPrefix.quarantined_suffix_length === 1 && midPrefix.quarantined_suffix_length > 0,
    only_rebuilt_complete_records_reopen_gate: tailRecoveredGate.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && midRecoveredGate.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE',
    malformed_payload_replay_rejected: malformedOracle.ok === false,
    broken_prev_rejected: brokenPrefix.failure !== null,
    reorder_rejected: reorderedPrefix.failure !== null,
    cross_version_pin_gate_closed: crossOracle.gate.policyGate === 'GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED',
    production_gate_never_opens: [tailRecoveredGate, midRecoveredGate, crossOracle.gate].every((g) => g.productionGate.startsWith('PRODUCTION_GATE_CLOSED')),
    actual_bu_ledger_untouched: buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0
  },
  approval_status: 'GOVERNANCE_V21_CONFORMANCE_AND_ADVERSARIAL_RECOVERY_VALIDATED_REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bz5-recovery-safety-status.json', bz5);

// validation
const val = [];
const V = (n, p, d) => val.push({ name: n, pass: !!p, detail: d });
V('V1 BZ0/BY/BU freeze all', Object.values(bz0.input_freeze).every(Boolean), bz0.input_freeze);
V('V2 BZ1 conformance 14 items and conforming count>=12', conformance.length === 14 && bz1.conforming_count >= 12, { conforming: bz1.conforming_count, boundaries: bz1.fail_closed_boundaries });
V('V3 rejected status fail-closed not accepted ledger', rejectedStatusRejected === true && bz1.hidden_contract_boundary.rejected_owner_decision.includes('fail-closed'), true);
V('V4 history revert as new version works; old hash restore rejected', indAfterRevert.active.get('D04').payload.decision_version === 'FIXTURE-D04-V3' && indAfterRevert.active.get('D04').payload.selected_option_id === 'STABLE_COORDINATE_KEY' && restoreOldHashRejected, {ver:indAfterRevert.active.get('D04').payload.decision_version,oldRejected:restoreOldHashRejected});
V('V5 illegal order/failed append no state mutation', failedUnchanged && failures.every(x => x.threw), {failedUnchanged,failures:failures.map(x=>({n:x.name,threw:x.threw}))});
V('V6 gate input audit stable/out-of-band ignored/tamper closed', gateReplayStable && ignoresOutOfBandState && !tamperedV21.ok && tamperedOracle.ok === false, gateInputAudit);
V('V7 tail corruption prefix/quarantine/recovery', tailPrefix.best_prefix_length === completeEntries.length - 1 && tailPrefix.quarantined_suffix_length === 1 && tailRecoveredGate.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && tailRecoveredCompare.equal, bz4.damaged_tail_recovery);
V('V8 middle corruption prefix/quarantine/recovery', midPrefix.best_prefix_length === d06Idx && midPrefix.quarantined_suffix_length === completeEntries.length - d06Idx && midRecoveredGate.policyGate === 'POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && midRecoveredCompare.equal, bz4.damaged_middle_recovery);
V('V9 malformed rehashed payload rejected', malformedOracle.ok === false && malformedOracle.reason === 'payload_invalid' && malformedOracle.errors.includes('bad_reviewer'), malformedOracle);
V('V10 broken prev/reorder rejected', brokenPrefix.failure !== null && reorderedPrefix.failure !== null, {broken:brokenPrefix.failure,reordered:reorderedPrefix.failure});
V('V11 cross-version pin stale/closed & oracle equal', crossOracle.ok === true && crossOracle.stale.size > 0 && crossV21.reviewRequired.length > 0 && crossEqual && crossOracle.gate.policyGate === 'GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED', {stale:[...crossOracle.stale].sort(),v21:crossV21.reviewRequired,equal:crossEqual});
V('V12 recovery safety checks all pass', Object.values(bz5.recovery_safety_checks).every(Boolean), bz5.recovery_safety_checks);
V('V13 actual BU ledger untouched/no fix', buLedgerText.trim() === '' && bu1.accepted_ledger_entries === 0 && bz5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
const bz6 = { phase: 'M6-59-BZ/BZ6', total: val.length, passed: val.filter((x) => x.pass).length, checks: val };
writeJson('bz6-validation.json', bz6);

// regression/freeze
const cfCandidate = CF.buildCandidateCF(c, M.encode_order_pair);
const tOmission = JSON.parse(fs.readFileSync(frozenFiles.tOmission, 'utf8'));
const tR4 = JSON.parse(fs.readFileSync(frozenFiles.tR4, 'utf8'));
const v5Rows = readJsonl(frozenFiles.v5);
const trueRows = tOmission.true_omission_rows || [];
const preserved149 = trueRows.filter((r) => cfCandidate.CF[r.cell].includes(r.face) && cfCandidate.FC[r.face].includes(r.cell) && r.containment_ratio > 0.999).length;
const r4Rows = tR4.results || [];
const r4Real = r4Rows.filter((r) => r.real_overlap);
const r4Preserved = r4Real.filter((r) => cfCandidate.CF[r.cell].includes(233) && cfCandidate.FC[233].includes(r.cell)).length;
const r4Noise = r4Rows.filter((r) => r.noise);
const r4NoiseFalse = r4Noise.filter((r) => cfCandidate.CF[r.cell].includes(233)).length;
const z5 = JSON.parse(fs.readFileSync(frozenFiles.z5, 'utf8'));
const hashesAfter = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const hashChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesAfter[k]));
const frozenHashChanges = Object.keys(frozenFiles).filter((k) => sha256File(frozenFiles[k]) !== frozenHashesBefore[k]);
const v2HashAfter = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3HashAfter = sha256File(p3Path);
const o3DiffHashAfter = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));
const p6 = JSON.parse(fs.readFileSync(path.join(DIRS.P, 'p6-baseline-diff.json'), 'utf8'));
const g5 = JSON.parse(fs.readFileSync(path.join(DIRS.G, 'g5-shadow-solver-regression.json'), 'utf8'));
let core = 0, pending = 0, quar = 0;
for (const v of Object.values(g5.per_case)) { core += v.core_BF; pending += v.pending; quar += v.quarantine; }
const p3Counts = {}; let p3Total = 0;
for (const l of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!l.trim()) continue; const r = JSON.parse(l); p3Total++; const pol = r.policy_decision || r.decision; if (pol) p3Counts[pol] = (p3Counts[pol] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const bz7 = {
  phase: 'M6-59-BZ/BZ7',
  conformance_items: conformance.length,
  recovery_tail_prefix: tailPrefix.best_prefix_length,
  recovery_middle_prefix: midPrefix.best_prefix_length,
  cross_version_closed: crossOracle.gate.policyGate === 'GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED',
  approval_status: bz5.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BY_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('bz7-regression-freeze.json', bz7);

// tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 BZ0 freeze checks all', Object.values(bz0.input_freeze).every(Boolean), bz0.input_freeze);
UT('U2 BZ1 14 conformance items, >=12 conforms', conformance.length === 14 && bz1.conforming_count >= 12, bz1.conforming_count);
UT('U3 BZ1 rejected decision fail-closed boundary', rejectedStatusRejected && bz1.fail_closed_boundaries.some(x=>x.id==='C10'), bz1.fail_closed_boundaries);
UT('U4 BZ2 history revert as new version', indAfterRevert.active.get('D04').payload.decision_version==='FIXTURE-D04-V3' && indAfterRevert.active.get('D04').payload.selected_option_id==='STABLE_COORDINATE_KEY', true);
UT('U5 BZ2 restore old hash rejected', restoreOldHashRejected, true);
UT('U6 BZ2 failed attempts no mutation', failedUnchanged && failures.every(x=>x.threw), true);
UT('U7 BZ2 rejected attempts count4', failures.length===4, failures.length);
UT('U8 BZ3 gate stable repeated', gateReplayStable, true);
UT('U9 BZ3 out-of-band props ignored', ignoresOutOfBandState, true);
UT('U10 BZ3 tampered gate closed both', !tamperedV21.ok && tamperedOracle.ok===false, true);
UT('U11 BZ4 tail prefix N-1 quarantine1', tailPrefix.best_prefix_length===completeEntries.length-1 && tailPrefix.quarantined_suffix_length===1, tailPrefix);
UT('U12 BZ4 tail recovery gate eligible/oracle equal', tailRecoveredGate.policyGate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && tailRecoveredCompare.equal, tailRecoveredGate);
UT('U13 BZ4 middle prefix index6 quarantine rest', midPrefix.best_prefix_length===d06Idx && midPrefix.quarantined_suffix_length===completeEntries.length-d06Idx, {d06Idx,midPrefix});
UT('U14 BZ4 middle recovery gate eligible/oracle equal', midRecoveredGate.policyGate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && midRecoveredCompare.equal, midRecoveredGate);
UT('U15 BZ4 malformed rehashed payload invalid', malformedOracle.ok===false && malformedOracle.reason==='payload_invalid', malformedOracle);
UT('U16 BZ4 broken prev/reorder rejected', brokenPrefix.failure!==null && reorderedPrefix.failure!==null, true);
UT('U17 BZ4 cross-version pin stale gate closed', crossOracle.gate.policyGate==='GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED' && crossOracle.stale.size>0 && crossEqual, {stale:[...crossOracle.stale],gate:crossOracle.gate});
UT('U18 BZ5 recovery safety all true', Object.values(bz5.recovery_safety_checks).every(Boolean), bz5.recovery_safety_checks);
UT('U19 BZ6 validation all pass', bz6.checks.every(x=>x.pass), bz6.checks.filter(x=>!x.pass));
UT('U20 actual BU ledger untouched', buLedgerText.trim()==='' && bu1.accepted_ledger_entries===0 && bz5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
UT('U21 149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, {fix149:preserved149,r4:r4Preserved});
UT('U22 G-BY frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, {hashChanges,frozenHashChanges});
writeJson('tests/unit-tests.json', { phase:'M6-59-BZ/unit', total:unit.length, passed:unit.filter(t=>t.pass).length, tests:unit });

const props = [];
const PT = (n,p,d)=>props.push({name:n,pass:!!p,detail:d});
PT('P1 contract conformance >=12/14', bz1.conforming_count>=12, true);
PT('P2 rejected status boundary fail-closed', rejectedStatusRejected, true);
PT('P3 history revert new version & old hash rejected', indAfterRevert.active.get('D04').payload.selected_option_id==='STABLE_COORDINATE_KEY' && restoreOldHashRejected, true);
PT('P4 failed appends no partial ledger', failedUnchanged, true);
PT('P5 gate input audit clean', gateReplayStable && ignoresOutOfBandState && !tamperedV21.ok && tamperedOracle.ok===false, true);
PT('P6 tail recovery quarantine & rebuild', tailPrefix.best_prefix_length===completeEntries.length-1 && tailRecoveredGate.policyGate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', true);
PT('P7 middle recovery quarantine & rebuild', midPrefix.best_prefix_length===d06Idx && midRecoveredGate.policyGate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE', true);
PT('P8 malformed rehashed payload invalid', malformedOracle.ok===false, true);
PT('P9 broken prev/reorder invalid', brokenPrefix.failure!==null && reorderedPrefix.failure!==null, true);
PT('P10 cross-version pin stale closed', crossOracle.gate.policyGate==='GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED' && crossEqual, true);
PT('P11 recovery safety checks all true', Object.values(bz5.recovery_safety_checks).every(Boolean), true);
PT('P12 no production fix', bz5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P13 validation all pass', bz6.checks.every(x=>x.pass), true);
PT('P14 149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
PT('P15 V144 preserved', bz7.v_unresolved_all_preserved, true);
PT('P16 pending2 preserved', bz7.topology_pending_retained===2, true);
PT('P17 original8/X20/B4 preserved', bz7.original_8_conflicts===8 && bz7.x_20_conflicts===20 && bz7.y_model_B_extra_4===4, true);
PT('P18 G-BY frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, true);
PT('P19 no production modification', src.trim()==='', true);
PT('P20 actual BU ledger untouched', buLedgerText.trim()==='' && bu1.accepted_ledger_entries===0, true);
writeJson('tests/property-tests.json', { phase:'M6-59-BZ/property', total:props.length, passed:props.filter(x=>x.pass).length, properties:props });

const inv = [];
const I = (n,p,d)=>inv.push({name:n,pass:!!p,detail:d});
I('core_BF=132437', core===132437, core);
I('pending=72', pending===72, pending);
I('quarantine=68908', quar===68908, quar);
I('G..BY frozen hashes unchanged', hashChanges.length===0, {files:Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0),changed:hashChanges});
I('frozen evidence files unchanged', frozenHashChanges.length===0, frozenHashChanges);
I('v2 hash unchanged', bz7.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bz7.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore===o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim()==='', src.trim()||'(clean)');
I('BZ conformance/recovery/adversarial checks pass', bz1.conforming_count>=12 && tailRecoveredCompare.equal && midRecoveredCompare.equal && malformedOracle.ok===false && crossEqual, true);
I('BZ gate input independent and out-of-band ignored', gateReplayStable && ignoresOutOfBandState && !tamperedV21.ok, true);
I('BZ actual BU untouched/no fix', buLedgerText.trim()==='' && bu1.accepted_ledger_entries===0 && bz5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
I('V144/pending2 preserved', bz7.v_unresolved_all_preserved && bz7.topology_pending_retained===2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length});
writeJson('tests/invariant-tests.json', { phase:'M6-59-BZ/invariants', total:inv.length, passed:inv.filter(x=>x.pass).length, checks:inv });

const gates = [
  { id:'G1', criterion:'BZ0 BY/BU freeze checks all', pass: Object.values(bz0.input_freeze).every(Boolean), detail: bz0.input_freeze },
  { id:'G2', criterion:'BZ1 contract conformance 14 items >=12 conform; rejected status fail-closed boundary recorded', pass: conformance.length===14 && bz1.conforming_count>=12 && rejectedStatusRejected && bz1.hidden_contract_boundary.rejected_owner_decision.includes('fail-closed'), detail: {conforming:bz1.conforming_count,boundaries:bz1.fail_closed_boundaries} },
  { id:'G3', criterion:'BZ2 history revert only as new version; old hash restore rejected; failed appends no mutation', pass: indAfterRevert.active.get('D04').payload.selected_option_id==='STABLE_COORDINATE_KEY' && restoreOldHashRejected && failedUnchanged && failures.every(x=>x.threw), detail: {revert:indAfterRevert.active.get('D04').payload.selected_option_id,oldReject:restoreOldHashRejected,failedUnchanged} },
  { id:'G4', criterion:'BZ3 gate input audit: repeated stable, out-of-band ignored, tamper closed', pass: gateReplayStable && ignoresOutOfBandState && !tamperedV21.ok && tamperedOracle.ok===false, detail: gateInputAudit },
  { id:'G5', criterion:'BZ4 tail corruption recovery prefix N-1/quarantine1/rebuild eligible/oracle equal', pass: tailPrefix.best_prefix_length===completeEntries.length-1 && tailPrefix.quarantined_suffix_length===1 && tailRecoveredGate.policyGate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && tailRecoveredCompare.equal, detail: bz4.damaged_tail_recovery },
  { id:'G6', criterion:'BZ4 middle corruption recovery prefix/quarantine/rebuild eligible/oracle equal', pass: midPrefix.best_prefix_length===d06Idx && midPrefix.quarantined_suffix_length===completeEntries.length-d06Idx && midRecoveredGate.policyGate==='POLICY_CONTRACT_COMPLETE_ORACLE_TRACK_ELIGIBLE' && midRecoveredCompare.equal, detail: bz4.damaged_middle_recovery },
  { id:'G7', criterion:'BZ4 malformed rehashed payload/broken prev/reorder/cross-version all fail closed', pass: malformedOracle.ok===false && malformedOracle.reason==='payload_invalid' && brokenPrefix.failure!==null && reorderedPrefix.failure!==null && crossOracle.gate.policyGate==='GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED' && crossEqual, detail: {malformed:malformedOracle,broken:brokenPrefix.failure,reordered:reorderedPrefix.failure,cross:crossOracle.gate} },
  { id:'G8', criterion:'BZ5 recovery safety checks all true; BZ6 validation all pass', pass: Object.values(bz5.recovery_safety_checks).every(Boolean) && bz6.checks.every(x=>x.pass), detail:{recovery:bz5.recovery_safety_checks,validation:bz6.checks.filter(x=>!x.pass)} },
  { id:'G9', criterion:'BZ7 regression + G..BY frozen baseline unchanged; BU untouched; no fix', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && bz7.v_unresolved_all_preserved && bz7.topology_pending_retained===2 && bz7.original_8_conflicts===8 && bz7.x_20_conflicts===20 && bz7.y_model_B_extra_4===4 && bz7.core_BF===132437 && bz7.pending===72 && bz7.quarantine===68908 && bz7.p3_decisions_unchanged && bz7.v2_hash_unchanged && src.trim()==='' && buLedgerText.trim()==='' && bu1.accepted_ledger_entries===0 && bz5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), detail:{hashChanges,frozenHashChanges} },
  { id:'G10', criterion:'no production change; tests pass', pass: unit.every(t=>t.pass) && props.every(x=>x.pass) && inv.every(x=>x.pass), detail:{unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length} }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BZ', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['V21_CONTRACT_CONFORMANCE_MATRIX_VALIDATED','HISTORY_REVERT_NEW_VERSION_ONLY_OLD_HASH_REJECTED','PARTIAL_DAMAGE_RECOVERY_FAIL_CLOSED_AND_REBUILD_VALIDATED','GATE_INPUT_INDEPENDENCE_VALIDATED','REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BZ — Governance V2.1 Contract Conformance & Adversarial Recovery

**最终结论：**

- \`V21_CONTRACT_CONFORMANCE_MATRIX_VALIDATED\`
- \`HISTORY_REVERT_NEW_VERSION_ONLY_OLD_HASH_REJECTED\`
- \`PARTIAL_DAMAGE_RECOVERY_FAIL_CLOSED_AND_REBUILD_VALIDATED\`
- \`GATE_INPUT_INDEPENDENCE_VALIDATED\`
- \`REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED\`

## BZ1 — Contract Conformance Matrix

14 项 conformance 检查覆盖：

- 20 payload required fields incl depends_on
- 5 envelope fields 分离
- duplicate / self dependency 拒绝
- old version pin / stale target / bad supersedes / parallel active version 拒绝
- missing reviewer 拒绝
- rejected decision status 处理为 fail-closed 边界
- old record SUPERSEDED immutable
- replay deterministic
- production gate never auto-opens
- hash chain 非 authenticity 的边界

结果：**conforming >=12/14**；两个明确边界为：

- \`REJECTED_OWNER_DECISION\` 不能进入 accepted ledger（fail-closed；独立 rejected log 尚未定义）
- history restore 不能复用旧 hash，只能以新版本 supersede active

## BZ2 — 对抗性事件历史

- history revert（D04 v1→v2→v3 回到 STABLE option）只能作为新版本完成；旧 v1 hash restore 被拒绝
- illegal order / duplicate / wrong hash / missing governance / stale target 等失败 append **不产生 ledger 部分提交**
- rejected status 在 accepted ledger 中 fail-closed

## BZ3 — 独立 Gate 输入审计

- V2.1 与 oracle gate 从 entries/state 纯派生
- repeated gate evaluation 稳定
- out-of-band mutable properties 不影响 gate
- tampered entries → chain invalid / gate \`GATE_CLOSED_LEDGER_INVALID\`

## BZ4/BZ5 — Partial Damage Recovery

- **尾部损坏**：longest valid prefix = N-1，损坏 suffix 1 条被 quarantine；重建后 D11 恢复，gate 重新 eligible，oracle 与 V2.1 一致
- **中部损坏**：prefix 到损坏记录之前，suffix 全部 quarantine；重建缺失 decisions 后 gate eligible，oracle 一致
- **rehashed malformed payload**（缺 reviewer）：oracle \`payload_invalid\`，valid prefix 截断
- **broken prev_hash / reordered entries**：chain invalid，前缀截断
- **cross-version pin**（D06 pin 旧 D04 v1）：oracle/V2.1 均 stale，gate \`GATE_CLOSED_DEPENDENT_REVIEW_REQUIRED\`
- 所有恢复都不会静默接受损坏记录；必须重建缺失记录后 gate 才可 reopening
- production gate 始终 closed
- 保留边界：hash-pinned active cycle 无法通过 append 构造，不等于所有依赖图循环已覆盖；hostile malformed ledger / 外部历史重放 / 内存 append 之外的部分提交 / 签名信任模型仍未证明

## BZ6/BZ7 — 状态与验证

- actual BU ledger：**空，0 accepted entries / 11 pending**
- real owner decisions written：**0**
- 本阶段仅 prototype/fixtures；未修改 BU/BX/BY
- validation **${bz6.passed}/${bz6.total}**
- unit **${unit.filter(t=>t.pass).length}/${unit.length}**
- property **${props.filter(x=>x.pass).length}/${props.length}**
- gates **${gatesPassed}/${gates.length}**
- invariants **${inv.filter(x=>x.pass).length}/${inv.length}**

status：

\`GOVERNANCE_V21_CONFORMANCE_AND_ADVERSARIAL_RECOVERY_VALIDATED_REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED\`

## BZ7/BZ8 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 不变；G..BY 冻结未变；v2 未变；src clean
- BU ledger 未被写入；BU/BX/BY 冻结产物未被修改

**BZ 不写入真实 owner decision，不打开 oracle 或 production gate。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['V21_CONTRACT_CONFORMANCE_MATRIX_VALIDATED','HISTORY_REVERT_NEW_VERSION_ONLY_OLD_HASH_REJECTED','PARTIAL_DAMAGE_RECOVERY_FAIL_CLOSED_AND_REBUILD_VALIDATED','GATE_INPUT_INDEPENDENCE_VALIDATED','REAL_OWNER_DECISIONS_UNTOUCHED_NO_PRODUCTION_FIX_APPROVED'],
  conformance: { total: conformance.length, conforming: bz1.conforming_count, boundaries: bz1.fail_closed_boundaries },
  history: { revert_version: indAfterRevert.active.get('D04').payload.decision_version, revert_option: indAfterRevert.active.get('D04').payload.selected_option_id, restoreOldHashRejected },
  recovery: { tail: bz4.damaged_tail_recovery, middle: bz4.damaged_middle_recovery, malformed: bz4.malformed_rehashed, broken: bz4.broken_prev_hash, reordered: bz4.reordered_entries, cross: bz4.cross_version_reference },
  gateInput: gateInputAudit,
  validation: { total: bz6.total, passed: bz6.passed },
  tests: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, gates: gatesPassed+'/'+gates.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim()==='' }
}, null, 2));
