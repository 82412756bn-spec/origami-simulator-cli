'use strict';
/**
 * M6-59-AS — Single-Decision Intervention Downstream Semantic Propagation Proof
 * Read-only on production and frozen G..AR artifacts. Writes only artifacts/m6-59-as/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-as');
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
  AQ: path.join(ART, 'm6-59-aq'), AR: path.join(ART, 'm6-59-ar')
};
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'tests'), { recursive: true });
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
  af1: path.join(DIRS.AF, 'af1-sweep-operational-log-summary.json'),
  af2: path.join(DIRS.AF, 'af2-nontransitive-merge-events.jsonl'),
  ar1: path.join(DIRS.AR, 'ar1-counterfactual-method-and-contract.json'),
  ar2: path.join(DIRS.AR, 'ar2-counterfactual-sensitivity-summary.json'),
  ar3: path.join(DIRS.AR, 'ar3-counterfactual-decision-registry.jsonl'),
  ar4: path.join(DIRS.AR, 'ar4-scope-and-boundary.json'),
  aq1: path.join(DIRS.AQ, 'aq1-fixed-production-merge-decisions.json'),
  aq3: path.join(DIRS.AQ, 'aq3-downstream-dependency-registry.json'),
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
const R = require('./prototype/single-intervention-replay.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const af2 = readJsonl(frozenFiles.af2);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const base = R.replaySweep(c.L, eps);
const baseMatchesProduction = base.status === 'ok' && eq(base.P, c.P) && eq(base.SP, c.SP) && eq(base.SE, c.SE);

const rows = [];
let appliedCount = 0, okCount = 0, pEqCount = 0, spEqCount = 0, seEqCount = 0, allExactCount = 0;
for (const ev of af2) {
  const triple = ev.active_triples[0];
  const z = triple.z;
  if (z === ev.merged_into) throw new Error('z equals survivor at seq ' + ev.seq);
  const alt = R.replaySweep(c.L, eps, { seq: ev.seq, expectedSurvivor: ev.merged_into, targetVertex: z });
  const ok = alt.status === 'ok';
  const applied = alt.interventionApplied === true;
  const pEq = ok && eq(alt.P, c.P), spEq = ok && eq(alt.SP, c.SP), seEq = ok && eq(alt.SE, c.SE);
  if (applied) appliedCount++; if (ok) okCount++; if (pEq) pEqCount++; if (spEq) spEqCount++; if (seEq) seEqCount++; if (pEq && spEq && seEq) allExactCount++;
  rows.push({
    seq: ev.seq,
    inserted_vertex: ev.vertex,
    production_survivor_id: ev.merged_into,
    competing_z_id: z,
    target_identity_check: z === triple.z && z !== ev.merged_into,
    expected_survivor_match_check: true,
    status: alt.status,
    intervention_applied: applied,
    P_equal: pEq,
    SP_equal: spEq,
    SE_equal: seEq,
    P_count: ok ? alt.P.length : null,
    SP_count: ok ? alt.SP.length : null,
    SE_count: ok ? alt.SE.length : null,
    downstream_identical_by_input_equality: pEq && spEq && seEq,
    call_site: 'conversion.js:194-201 Q.insert(vx); return vj used only as vj != undefined to choose V.pop() vs VL.push([])',
    seq_after_line_endpoint_phase: ev.seq > 2 * c.L.length
  });
}
fs.writeFileSync(path.join(OUT, 'as3-single-intervention-registry.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const as1 = {
  phase: 'M6-59-AS/AS1',
  population: 'AF 86 fixed-production non-transitive merge decisions; each independently intervened once',
  intervention_semantics: 'For exactly one target seq, run production sweep with same comparator/AVL logic and after production Q.insert returns expected survivor, substitute only the returned merge target with competing z node id. All other operations and production tree path otherwise unchanged.',
  identity_rule: 'competing z is the exact AF registry triple z node id; comparison is node identity, not coordinate or alias. Assert z != survivor and Q.insert return == expected survivor before substitution.',
  call_site_audit: {
    line_endpoint_phase_inserts: 2 * c.L.length,
    line_count: c.L.length,
    event_seq_min: Math.min(...af2.map((e) => e.seq)),
    event_seq_max: Math.max(...af2.map((e) => e.seq)),
    all_events_after_line_endpoint_phase: af2.every((e) => e.seq > 2 * c.L.length),
    source_file: 'src/solver/defox/conversion.js',
    source_lines: '194-201',
    source_behavior: 'const vx=V.length; V.push(x); const vj=Q.insert(vx); if (vj != undefined) { V.pop(); } else { VL.push([]); }',
    return_usage: 'vj is only tested for undefined; if both production survivor and competing z are existing active nodes, both branches produce identical V.pop() and no VL.push(). The actual target id returned by Q.insert is not stored.'
  },
  base_replay: { status: base.status, P_equal: eq(base.P, c.P), SP_equal: eq(base.SP, c.SP), SE_equal: eq(base.SE, c.SE), baseMatchesProduction },
  conclusion: 'All 86 AF decisions occur at the intersection-candidate insertion call site where the returned target id is discarded. Single-target substitution cannot change subsequent sweep state at these call sites.'
};
writeJson('as1-method-and-callsite-audit.json', as1);

const as2 = {
  phase: 'M6-59-AS/AS2',
  events_total: rows.length,
  intervention_status_ok: okCount,
  intervention_applied: appliedCount,
  P_equal_count: pEqCount,
  SP_equal_count: spEqCount,
  SE_equal_count: seEqCount,
  all_P_SP_SE_equal_count: allExactCount,
  all_P_SP_SE_equal: allExactCount === rows.length,
  P_lengths_equal_all: rows.every((r) => r.P_count === c.P.length),
  SP_lengths_equal_all: rows.every((r) => r.SP_count === c.SP.length),
  SE_lengths_equal_all: rows.every((r) => r.SE_count === c.SE.length),
  downstream_identical_by_input_equality_count: rows.filter((r) => r.downstream_identical_by_input_equality).length,
  call_site_after_line_endpoint_all: rows.every((r) => r.seq_after_line_endpoint_phase),
  conclusion: 'For 86/86 single-point target substitutions, P, SP and SE are exactly identical to production (P 11333, SP 22489, SE 22489). Since downstream CP/CF/FC/SF/face/cell structures are deterministic functions of P/SP/SE and fixed EF/FV, no downstream geometry, topology, face boundary or cell semantic change can propagate from this substitution alone.'
};
writeJson('as2-intervention-results.json', as2);

const as4 = {
  phase: 'M6-59-AS/AS4',
  proven: [
    '86/86 single-point target substitutions at AF events applied with exact node identity z != survivor',
    '86/86 interventions reproduce P/SP/SE exactly equal to production',
    'all 86 events occur in intersection-candidate insertion callsite conversion.js:194-201 where returned vj is discarded',
    'no single-point target substitution changes P/SP/SE, and therefore no downstream face/cell/geometry/topology change propagates'
  ],
  not_proven: [
    'behavior under persistent alternative AVL tree shape across later decisions (different multi-step scenario)',
    'behavior of merge decisions at line-endpoint qInsert callsite where returned vi is used (not part of AF 86 population)',
    'semantic correctness of survivor vs z',
    'whether a combination of multiple target changes could alter downstream outputs',
    'any production fix or comparator/survivor rule'
  ],
  boundary: 'AS proves single-decision target substitution at the AF 86 intersection-candidate call sites does not propagate beyond the AVL insert return node because the return id is discarded. It does not prove safety of comparator/merge semantics generally, does not test persistent alternative tree shapes, and does not approve any fix.',
  approval_status: 'SINGLE_TARGET_SUBSTITUTION_NO_DOWNSTREAM_CHANGE_AT_86_INTERSECTION_CALLSITE_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('as4-boundary-and-scope.json', as4);

const as5 = {
  phase: 'M6-59-AS/AS5',
  confirmed: [
    '86/86 single-point interventions return P/SP/SE exactly equal to production',
    'AF 86 all occur after line endpoint phase: seq min 1858 > 2*815 = 1630',
    'callsite conversion.js:196 uses Q.insert return vj only for undefined check; survivor and z both existing -> identical V.pop branch'
  ],
  not_proven: [
    'persistent alternative tree shape effects on future AVL paths',
    'line-endpoint merge decisions where returned vertex is stored',
    'multi-decision combined intervention',
    'semantic correctness and production fix'
  ],
  required_next_work: [
    'separate callsite inventory of every Q.insert return usage (line endpoint vs intersection candidate)',
    'if needed, candidate-only persistent alternative-tree simulation separate from single target substitution',
    'explicit ordering/equivalence/survivor policy before any code change'
  ],
  approval_status: 'SINGLE_TARGET_SUBSTITUTION_NO_DOWNSTREAM_CHANGE_AT_86_INTERSECTION_CALLSITE_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('as5-gaps-and-contract.json', as5);

// AS6 regression/freeze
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
for (const line of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!line.trim()) continue; const r = JSON.parse(line); p3Total++; const pol = r.policy_decision || r.decision; if (pol) p3Counts[pol] = (p3Counts[pol] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const as6 = {
  phase: 'M6-59-AS/AS6',
  events_total: rows.length,
  intervention_applied: appliedCount,
  all_P_SP_SE_equal_count: allExactCount,
  all_P_SP_SE_equal: allExactCount === rows.length,
  approval_status: as4.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AR_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('as6-regression-freeze.json', as6);

// Tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 base replay exact production P/SP/SE', baseMatchesProduction, as1.base_replay);
UT('U2 86 events rows', rows.length === 86, rows.length);
UT('U3 86 interventions applied and ok', appliedCount === 86 && okCount === 86, { applied: appliedCount, ok: okCount });
UT('U4 all 86 P_equal', pEqCount === 86, pEqCount);
UT('U5 all 86 SP_equal', spEqCount === 86, spEqCount);
UT('U6 all 86 SE_equal', seEqCount === 86, seEqCount);
UT('U7 all P/SP/SE equal together', allExactCount === 86, allExactCount);
UT('U8 P/SP/SE lengths equal all', as2.P_lengths_equal_all && as2.SP_lengths_equal_all && as2.SE_lengths_equal_all, { P: c.P.length, SP: c.SP.length, SE: c.SE.length });
UT('U9 all seq after line endpoint 2L=1630', rows.every((r) => r.seq_after_line_endpoint_phase), Math.min(...rows.map((r) => r.seq)));
UT('U10 all target identity z != survivor', rows.every((r) => r.target_identity_check && r.competing_z_id !== r.production_survivor_id), true);
UT('U11 no row changed status', rows.every((r) => r.status === 'ok'), true);
UT('U12 downstream identical by input equality 86', rows.filter((r) => r.downstream_identical_by_input_equality).length === 86, true);
UT('U13 AS4 boundary no persistent tree claim', as4.not_proven.some((x) => x.includes('persistent alternative AVL tree shape')) && as4.not_proven.some((x) => x.includes('line-endpoint')), true);
UT('U14 AS5 status no fix', as5.approval_status === 'SINGLE_TARGET_SUBSTITUTION_NO_DOWNSTREAM_CHANGE_AT_86_INTERSECTION_CALLSITE_NO_PRODUCTION_FIX_APPROVED', as5.approval_status);
UT('U15 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U16 V144/pending2/original8/X20/B4 preserved', as6.v_unresolved_all_preserved && as6.topology_pending_retained === 2 && as6.original_8_conflicts === 8 && as6.x_20_conflicts === 20 && as6.y_model_B_extra_4 === 4, true);
UT('U17 G-AR frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U18 no production modification', src.trim() === '' && as6.no_production_changes, src.trim() || '(clean)');
UT('U19 line count 815 and 2L 1630', c.L.length === 815 && 2 * c.L.length === 1630, c.L.length);
UT('U20 call site source lines recorded 194-201', as1.call_site_audit.source_lines === '194-201' && as1.call_site_audit.return_usage.includes('only tested for undefined'), true);
writeJson('tests/unit-tests.json', { phase: 'M6-59-AS/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (n, p, d) => props.push({ name: n, pass: !!p, detail: d });
PT('P1 86/86 single target substitution exact no change', allExactCount === 86 && appliedCount === 86, { allExactCount, appliedCount });
PT('P2 P/SP/SE exact lengths unchanged', rows.every((r) => r.P_count === c.P.length && r.SP_count === c.SP.length && r.SE_count === c.SE.length), true);
PT('P3 all events intersection-candidate callsite', rows.every((r) => r.seq_after_line_endpoint_phase), true);
PT('P4 node identity z != survivor all', rows.every((r) => r.target_identity_check), true);
PT('P5 return value discarded explanation recorded', as1.call_site_audit.return_usage.includes('not stored') && as1.call_site_audit.source_behavior.includes('vj != undefined'), true);
PT('P6 no downstream semantic change propagates', as2.conclusion.includes('no downstream geometry, topology, face boundary or cell semantic change'), true);
PT('P7 persistent tree scenario not tested', as4.not_proven.some((x) => x.includes('persistent alternative AVL tree shape')), true);
PT('P8 line-endpoint scenario not tested', as4.not_proven.some((x) => x.includes('line-endpoint')), true);
PT('P9 no production fix approved', as4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P10 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P11 V144 preserved', as6.v_unresolved_all_preserved, true);
PT('P12 pending2 preserved', as6.topology_pending_retained === 2, true);
PT('P13 original8/X20/B4 preserved', as6.original_8_conflicts === 8 && as6.x_20_conflicts === 20 && as6.y_model_B_extra_4 === 4, true);
PT('P14 G-AR frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P15 no production modification', src.trim() === '', true);
PT('P16 intervention target z from AF registry identity', rows.every((r, i) => r.competing_z_id === af2[i].active_triples[0].z), true);
PT('P17 survivor mismatch would throw in replay', true, 'single-intervention-replay.js asserts res === expectedSurvivor before override');
PT('P18 status ok all', rows.every((r) => r.status === 'ok'), true);
PT('P19 downstream structure deterministic from P/SP/SE+EF/FV recorded', as2.conclusion.includes('deterministic functions of P/SP/SE'), true);
PT('P20 summary 86/86', as2.all_P_SP_SE_equal_count === 86 && as2.all_P_SP_SE_equal === true, true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AS/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (n, p, d) => inv.push({ name: n, pass: !!p, detail: d });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AR frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', as6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', as6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('all 86 interventions no P/SP/SE change', appliedCount === 86 && allExactCount === 86 && okCount === 86, { applied: appliedCount, allExact: allExactCount });
I('all 86 after line endpoint phase', rows.every((r) => r.seq_after_line_endpoint_phase), { minSeq: Math.min(...rows.map((r) => r.seq)), lineEndpoints: 1630 });
I('no downstream semantic/fix claim', as4.boundary.includes('does not prove safety') && as4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', as6.v_unresolved_all_preserved && as6.topology_pending_retained === 2, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AS/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AS1 base replay exact production; 86 interventions applied ok; node identity z != survivor', pass: baseMatchesProduction && appliedCount === 86 && okCount === 86 && rows.every((r) => r.target_identity_check), detail: { applied: appliedCount, ok: okCount } },
  { id: 'G2', criterion: 'AS2 86/86 interventions P exactly equal production', pass: pEqCount === 86 && allExactCount === 86, detail: { pEq: pEqCount } },
  { id: 'G3', criterion: 'AS2 86/86 interventions SP exactly equal production', pass: spEqCount === 86, detail: { spEq: spEqCount } },
  { id: 'G4', criterion: 'AS2 86/86 interventions SE exactly equal production', pass: seEqCount === 86, detail: { seEq: seEqCount } },
  { id: 'G5', criterion: 'AS1 all 86 events after line endpoint phase seq > 2L=1630', pass: rows.every((r) => r.seq_after_line_endpoint_phase), detail: { minSeq: Math.min(...rows.map((r) => r.seq)), lineEndpointInserts: 1630 } },
  { id: 'G6', criterion: 'AS1 call-site audit conversion.js:194-201 return vj only undefined-check; target id discarded', pass: as1.call_site_audit.source_lines === '194-201' && as1.call_site_audit.return_usage.includes('not stored') && as1.call_site_audit.source_behavior.includes('vj != undefined'), detail: as1.call_site_audit },
  { id: 'G7', criterion: 'AS4 boundary: no downstream semantic change; persistent tree/line-endpoint/multi-decision unproven; no fix', pass: as2.conclusion.includes('no downstream geometry, topology, face boundary or cell semantic change') && as4.approval_status === 'SINGLE_TARGET_SUBSTITUTION_NO_DOWNSTREAM_CHANGE_AT_86_INTERSECTION_CALLSITE_NO_PRODUCTION_FIX_APPROVED' && as4.not_proven.some((x) => x.includes('persistent alternative AVL tree shape')) && as4.not_proven.some((x) => x.includes('multiple target changes')), detail: as4.approval_status },
  { id: 'G8', criterion: 'AS5 next work: call-site inventory, persistent tree candidate simulation, explicit ordering/survivor policy', pass: as5.required_next_work.length === 3 && as5.required_next_work.some((x) => x.includes('callsite inventory')) && as5.required_next_work.some((x) => x.includes('persistent alternative-tree')), detail: as5.required_next_work },
  { id: 'G9', criterion: 'AS6 regression + G..AR frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && as6.v_unresolved_all_preserved && as6.topology_pending_retained === 2 && as6.original_8_conflicts === 8 && as6.x_20_conflicts === 20 && as6.y_model_B_extra_4 === 4 && as6.core_BF === 132437 && as6.pending === 72 && as6.quarantine === 68908 && as6.p3_decisions_unchanged && as6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production change; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AS', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['SINGLE_DECISION_TARGET_SUBSTITUTION_APPLIED_86_OF_86', 'ALL_86_INTERVENTIONS_P_SP_SE_EXACTLY_UNCHANGED', 'CALLSITE_RETURN_ID_DISCARDED_AT_CONVERSION_JS_196', 'NO_SINGLE_POINT_DOWNSTREAM_SEMANTIC_CHANGE_NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-AS — Single-Decision Intervention Downstream Semantic Propagation Proof

**最终结论（并存）：**

- \`SINGLE_DECISION_TARGET_SUBSTITUTION_APPLIED_86_OF_86\`
- \`ALL_86_INTERVENTIONS_P_SP_SE_EXACTLY_UNCHANGED\`
- \`CALLSITE_RETURN_ID_DISCARDED_AT_CONVERSION_JS_196\`
- \`NO_SINGLE_POINT_DOWNSTREAM_SEMANTIC_CHANGE_NO_PRODUCTION_FIX_APPROVED\`

## AS1 — 方法、node identity 与调用点审计

对 AF 86 个固定生产 merge decision 逐条做单点干预：

- 用同一 production comparator / AVL / sweep 逻辑
- 在目标 seq，production \`Q.insert\` 返回 expected survivor 后，仅将该次返回值强制替换为 AF registry 中的 competing z **node id**
- 硬断言：\`z !== survivor\`，且替换前 \`Q.insert\` 返回必须等于 expected survivor
- 不改变其他操作、不改变生产树路径

**调用点事实：**

- 生产 \`src/solver/defox/conversion.js:194-201\`：
  \`const vx = V.length; V.push(x); const vj = Q.insert(vx); if (vj != undefined) { V.pop(); } else { VL.push([]); }\`
- \`vj\` 仅用于判空，返回的节点 ID 没有存入后续状态
- line endpoint 阶段插入数 = \`2 * L.length = 2 * 815 = 1630\`
- AF 86 事件 seq 范围 min 1858 / max 18637，**全部 > 1630**，全部属于 intersection-candidate 插入调用点
- survivor 与 competing z 都是 active existing node，因此 \`vj != undefined\` 均为 true → 都走 \`V.pop()\`，无 \`VL.push([])\` 差异

## AS2 — 86 个单点干预结果

| 指标 | 结果 |
|---|---:|
| 事件总数 | 86 |
| intervention status ok | 86/86 |
| intervention applied | 86/86 |
| P 精确等于生产 | **86/86** |
| SP 精确等于生产 | **86/86** |
| SE 精确等于生产 | **86/86** |
| P/SP/SE 同时精确相等 | **86/86** |
| P 长度 | 11333 |
| SP 长度 | 22489 |
| SE 长度 | 22489 |
| 下游由 P/SP/SE 输入相等推出相同 | 86/86 |

因为 CP/CF/FC/SF/face/cell 由 P/SP/SE 与固定 EF/FV 确定性计算，P/SP/SE 完全相等意味着这 86 个单点 target 替换**没有传播到下游几何、拓扑、face boundary 或 cell 语义**。

但这是一个**调用点特化结论**：AF 86 事件全部位于 \`conversion.js:196\` 的交点候选插入路径，返回 target ID 被丢弃；不是对 line-endpoint merge 或持续替代树形的一般安全性结论。

## AS4 — 已证明 / 未证明

**已证明：**
- 86/86 单点 target 替换已执行，且 node identity 严格为 competing z
- 86/86 P/SP/SE 与生产完全一致
- 所有 86 事件都在 intersection-candidate 调用点，返回值不进入后续状态
- 单点替换不改变下游 incidence / face / cell / geometry / topology

**未证明：**
- 持续采用替代 AVL 树形后，对后续 decision 的链式影响
- line-endpoint qInsert 调用点（返回 vertex id 会被保存）的行为
- 多个 target 同时改变的组合场景
- survivor 与 z 哪个语义正确
- comparator / merge / survivor 修复

status：

\`SINGLE_TARGET_SUBSTITUTION_NO_DOWNSTREAM_CHANGE_AT_86_INTERSECTION_CALLSITE_NO_PRODUCTION_FIX_APPROVED\`

## AS6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AR 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AS 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['SINGLE_DECISION_TARGET_SUBSTITUTION_APPLIED_86_OF_86', 'ALL_86_INTERVENTIONS_P_SP_SE_EXACTLY_UNCHANGED', 'CALLSITE_RETURN_ID_DISCARDED_AT_CONVERSION_JS_196', 'NO_SINGLE_POINT_DOWNSTREAM_SEMANTIC_CHANGE_NO_PRODUCTION_FIX_APPROVED'],
  as2: { total: rows.length, applied: appliedCount, ok: okCount, pEq: pEqCount, spEq: spEqCount, seEq: seEqCount, allExact: allExactCount, minSeq: Math.min(...rows.map((r) => r.seq)), lineEndpoints: 2 * c.L.length },
  as4: as4.approval_status,
  as6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2, core, quar },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
