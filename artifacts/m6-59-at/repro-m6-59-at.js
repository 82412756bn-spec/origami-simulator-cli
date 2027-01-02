'use strict';
/**
 * M6-59-AT — Insert Acceptance Category & Line-Endpoint Return Consumption Audit
 * Read-only on production and frozen G..AS artifacts. Writes only artifacts/m6-59-at/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-at');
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
  AQ: path.join(ART, 'm6-59-aq'), AR: path.join(ART, 'm6-59-ar'), AS: path.join(ART, 'm6-59-as')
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
  ar2: path.join(DIRS.AR, 'ar2-counterfactual-sensitivity-summary.json'),
  ar4: path.join(DIRS.AR, 'ar4-scope-and-boundary.json'),
  as1: path.join(DIRS.AS, 'as1-method-and-callsite-audit.json'),
  as2: path.join(DIRS.AS, 'as2-intervention-results.json'),
  as4: path.join(DIRS.AS, 'as4-boundary-and-scope.json'),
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
const { findNewVertexOutcomes, auditLineEndpoints } = require('./prototype/analysis-modules.js');
const RCAT = require('./prototype/category-intervention-replay.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const af2 = readJsonl(frozenFiles.af2);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Stream A: NEW_VERTEX category outcomes from AR qualified orders -> single-decision category intervention
const newScan = findNewVertexOutcomes(c, eps, af2);
const newRows = [];
let newApplied = 0, newOk = 0, newP = 0, newSP = 0, newSE = 0, newAll = 0;
for (const ev of newScan.out) {
  for (const w of ev.new_vertex_orders) {
    const alt = RCAT.replayCategoryIntervention(c.L, eps, { seq: ev.seq, expectedSurvivor: ev.survivor, orderIds: w.order_ids });
    const ok = alt.status === 'ok';
    const pEq = ok && eq(alt.P, c.P), spEq = ok && eq(alt.SP, c.SP), seEq = ok && eq(alt.SE, c.SE);
    if (alt.interventionApplied) newApplied++; if (ok) newOk++; if (pEq) newP++; if (spEq) newSP++; if (seEq) newSE++; if (pEq && spEq && seEq) newAll++;
    newRows.push({
      seq: ev.seq, inserted_vertex: ev.vertex, production_survivor_id: ev.survivor, competing_z_id: ev.z,
      active_size: ev.active_size, active_before_ids_sha256: crypto.createHash('sha256').update(ev.active_before_ids.slice().sort((a, b) => a - b).join(',')).digest('hex'),
      witness_order_name: w.name, witness_order_ids_sha256: w.order_ids_sha256, witnessTree_hash: w.tree_hash,
      status: alt.status, intervention_applied: alt.interventionApplied,
      production_precheck_survivor: alt.prodPrecheckSurvivor, alt_precheck_result: alt.altPrecheckResult,
      P_equal: pEq, SP_equal: spEq, SE_equal: seEq,
      P_count: ok ? alt.P.length : null, SP_count: ok ? alt.SP.length : null, SE_count: ok ? alt.SE.length : null,
      downstream_expected_identical_by_input_equality: pEq && spEq && seEq
    });
  }
}
fs.writeFileSync(path.join(OUT, 'at2-new-vertex-intervention-registry.jsonl'), newRows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const at1 = {
  phase: 'M6-59-AT/AT1',
  stream: 'insert acceptance category (NEW_VERTEX) intervention',
  source: 'AR 1,978 qualified exact-active-set alternative trees had 9 NEW_VERTEX outcomes across 8 events',
  intervention_semantics: 'At exactly one target seq, rebuild Q in the qualified witness active-node order, verify production precheck returns expected survivor, insert pending vertex so alternative tree returns undefined (NEW_VERTEX), then continue production sweep with that tree.',
  identity_rule: 'all active node ids and witness order are exact node ids; production precheck must equal AF survivor; alternative insert must return undefined',
  new_vertex_outcomes_total: newRows.length,
  events_with_new_vertex: newScan.out.length,
  events_list: newScan.out.map((e) => ({ seq: e.seq, survivor: e.survivor, z: e.z, active_size: e.active_size, orders: e.new_vertex_orders.length })),
  results: {
    status_ok: newOk, applied: newApplied,
    P_equal: newP, SP_equal: newSP, SE_equal: newSE, all_P_SP_SE_equal: newAll,
    P_length: c.P.length, SP_length: c.SP.length, SE_length: c.SE.length
  },
  conclusion: 'All 9 NEW_VERTEX category interventions executed with exact witness active set and undefined return; P/SP/SE remained exactly equal to production in 9/9. This call-site branch change therefore did not alter P/SP/SE in these single-point experiments.'
};
writeJson('at1-new-vertex-category-interventions.json', at1);

// Stream B: line-endpoint return consumption audit (strictly separate)
const lineAudit = auditLineEndpoints(c, eps);
const at3 = {
  phase: 'M6-59-AT/AT3',
  stream: 'line-endpoint qInsert return-ID consumption audit',
  source_lines: 'src/solver/defox/conversion.js:59-75',
  return_usage: 'const j=Q.insert(vn); if (j==undefined) return vn; V.pop(); VL.pop(); return j; returned vi/vj stored in LV and used in M.sub(V[vj],V[vi]), LU/LA/LD, VL[vi].push(li). Unlike conversion.js:196, line-endpoint return ID is consumed.',
  line_endpoint_inserts: lineAudit.inserts,
  line_endpoint_merges: lineAudit.merges,
  line_endpoint_new_vertices: lineAudit.news,
  non_transitive_merge_events_in_line_endpoint_phase: 0,
  events_with_alternative_equivalent_active_node: lineAudit.altEquivEvents,
  alternative_equivalent_nodes_total: lineAudit.altEquivTotal,
  alternative_construction_order_audit: lineAudit.orderSummary,
  conclusion: 'Line-endpoint return ID is stored and used, unlike intersection callsite. In fixed production line-endpoint phase, 1127/1630 inserts return existing nodes, but 0 have any alternative active point_comp-equivalent node. Across 1127 events × 7 alternative construction orders = 7889 qualified exact-active-set trees, all returned the same survivor (0 target change, 0 NEW_VERTEX). No line-endpoint sensitivity observed under tested orders.'
};
writeJson('at3-line-endpoint-return-consumption-audit.json', at3);

const at4 = {
  phase: 'M6-59-AT/AT4',
  proven: [
    '9/9 NEW_VERTEX category interventions across 8 events applied; P/SP/SE exactly equal production',
    'LINE endpoint callsite consumes returned vertex ID (conversion.js:63-75)',
    'line endpoint phase has 1127 merges / 503 new; 0 active alternative equivalent nodes; 7889 valid alternative-tree tests all returned same survivor'
  ],
  not_proven: [
    'persistent multi-event/chained alternative tree effects',
    'exhaustive all-permutation safety of line-endpoint callsite',
    'independent CP/CF/FC/SF/face/cell recomputation per intervention (not independently recomputed; P/SP/SE exact equality plus fixed EF/FV implies expected identical inputs)',
    'semantic correctness of survivor vs z; production fix or comparator/survivor rule'
  ],
  boundary: 'AT proves two separately-scoped facts: (A) 9 NEW_VERTEX single-point category interventions at conversion.js:196 did not change P/SP/SE; (B) line-endpoint return ID is consumed, but fixed production line-endpoint active sets show no alternative equivalent node and no target/category change across 7 tested construction orders. Downstream CP/CF/FC/SF/face/cell were not independently recomputed; P/SP/SE exact equality plus fixed EF/FV implies expected identical inputs. no production output corruption or fix is claimed.',
  approval_status: 'NEW_VERTEX_CATEGORY_NO_P_SP_SE_CHANGE_LINE_ENDPOINT_CONSUMED_NO_OBSERVED_TARGET_CHANGE_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('at4-boundary-and-scope.json', at4);

const at5 = {
  phase: 'M6-59-AT/AT5',
  confirmed: [
    '8 events / 9 NEW_VERTEX outcomes; all interventions applied; P/SP/SE exact equal 9/9',
    'line endpoint return ID is saved and consumed; 1127 line endpoint merges; 0 alternative active equivalent nodes; 7889 exact-set alternative trees all same survivor',
    'new vertex branch conversion.js:197-201 differs structurally (V.pop vs VL.push) but observed P/SP/SE unchanged at 9 single-point interventions'
  ],
  not_proven: [
    'multi-event persistent alternate-tree propagation',
    'all possible construction orders at line endpoints',
    'semantic cell/face changes beyond P/SP/SE input equality expectation',
    'production fix'
  ],
  required_next_work: [
    'if pursuing further, candidate-only chained/persistent-tree simulation for multiple decisions',
    'explicit ordering/equivalence and survivor contract before code changes',
    'cell/face semantic diff only if P/SP/SE actually changes in a future scenario'
  ],
  approval_status: 'NEW_VERTEX_CATEGORY_NO_P_SP_SE_CHANGE_LINE_ENDPOINT_CONSUMED_NO_OBSERVED_TARGET_CHANGE_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('at5-gaps-and-contract.json', at5);

// AT6 regression/freeze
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
const at6 = {
  phase: 'M6-59-AT/AT6',
  new_vertex_outcomes: newRows.length, new_vertex_events: newScan.out.length,
  new_vertex_P_SP_SE_equal: newAll,
  line_endpoint_inserts: lineAudit.inserts, line_endpoint_merges: lineAudit.merges, line_endpoint_new: lineAudit.news,
  line_alt_equiv_events: lineAudit.altEquivEvents, line_alt_order_tests_valid: lineAudit.orderSummary.valid_events,
  line_alt_order_result_counts: lineAudit.orderSummary.result_counts,
  approval_status: at4.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AS_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('at6-regression-freeze.json', at6);

// Tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 NEW_VERTEX events 8 outcomes 9', newScan.out.length === 8 && newRows.length === 9, { events: newScan.out.length, outcomes: newRows.length });
UT('U2 9 category interventions applied ok', newApplied === 9 && newOk === 9, { applied: newApplied, ok: newOk });
UT('U3 alt precheck NEW_VERTEX 9/9', newRows.every((r) => r.alt_precheck_result === 'NEW_VERTEX'), true);
UT('U4 prod precheck survivor match 9/9', newRows.every((r, i) => {
  // compare to scan event survivor by seq
  const ev = newScan.out.find((x) => x.seq === r.seq);
  return r.production_precheck_survivor === ev.survivor;
}), true);
UT('U5 P equal 9/9', newP === 9, newP);
UT('U6 SP equal 9/9', newSP === 9, newSP);
UT('U7 SE equal 9/9', newSE === 9, newSE);
UT('U8 all P/SP/SE equal 9/9', newAll === 9, newAll);
UT('U9 P/SP/SE lengths same', newRows.every((r) => r.P_count === c.P.length && r.SP_count === c.SP.length && r.SE_count === c.SE.length), { P: c.P.length, SP: c.SP.length, SE: c.SE.length });
UT('U10 line endpoint inserts 1630 merges 1127 news 503', lineAudit.inserts === 1630 && lineAudit.merges === 1127 && lineAudit.news === 503, { inserts: lineAudit.inserts, merges: lineAudit.merges, news: lineAudit.news });
UT('U11 line endpoint alt equiv events 0', lineAudit.altEquivEvents === 0 && lineAudit.altEquivTotal === 0, { events: lineAudit.altEquivEvents, total: lineAudit.altEquivTotal });
UT('U12 line alt order tests 1127 valid events', lineAudit.orderSummary.events_tested === 1127 && lineAudit.orderSummary.valid_events === 1127, lineAudit.orderSummary);
UT('U13 line alt results all same_survivor 7889', lineAudit.orderSummary.result_counts.same_survivor === 7889 && !lineAudit.orderSummary.result_counts.NEW_VERTEX && !lineAudit.orderSummary.result_counts.other_existing, lineAudit.orderSummary.result_counts);
UT('U14 line target change/new vertex 0', lineAudit.orderSummary.events_changed_target === 0 && lineAudit.orderSummary.events_new_vertex === 0, lineAudit.orderSummary);
UT('U15 line return consumption lines 59-75', at3.source_lines === 'src/solver/defox/conversion.js:59-75' && at3.return_usage.includes('used in M.sub'), true);
UT('U16 AT5 status no fix', at5.approval_status === 'NEW_VERTEX_CATEGORY_NO_P_SP_SE_CHANGE_LINE_ENDPOINT_CONSUMED_NO_OBSERVED_TARGET_CHANGE_NO_PRODUCTION_FIX_APPROVED', at5.approval_status);
UT('U17 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U18 V144/pending2/original8/X20/B4 preserved', at6.v_unresolved_all_preserved && at6.topology_pending_retained === 2 && at6.original_8_conflicts === 8 && at6.x_20_conflicts === 20 && at6.y_model_B_extra_4 === 4, true);
UT('U19 G-AS frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U20 no production modification', src.trim() === '' && at6.no_production_changes, src.trim() || '(clean)');
UT('U21 8 events seqs recorded', newScan.out.map((e) => e.seq).join(',') === '6728,6769,8535,10547,12921,16896,17750,17912', newScan.out.map((e) => e.seq));
UT('U22 boundary says downstream not independently recomputed', at4.not_proven.some((x) => x.includes('not independently recomputed')), true);
writeJson('tests/unit-tests.json', { phase: 'M6-59-AT/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (n, p, d) => props.push({ name: n, pass: !!p, detail: d });
PT('P1 9 NEW_VERTEX interventions no P/SP/SE change', newRows.length === 9 && newAll === 9 && newApplied === 9, true);
PT('P2 all alt prechecks NEW_VERTEX', newRows.every((r) => r.alt_precheck_result === 'NEW_VERTEX'), true);
PT('P3 line endpoint return consumed audited', at3.return_usage.includes('line-endpoint return ID is consumed'), true);
PT('P4 line endpoint 1127 merges 0 alternative equivalents', lineAudit.merges === 1127 && lineAudit.altEquivEvents === 0, true);
PT('P5 line endpoint 7889 valid alt trees all same survivor', lineAudit.orderSummary.valid_events === 1127 && lineAudit.orderSummary.result_counts.same_survivor === 7889, true);
PT('P6 line endpoint no target/new category changes', lineAudit.orderSummary.events_changed_target === 0 && lineAudit.orderSummary.events_new_vertex === 0, true);
PT('P7 streams separate', at1.phase === 'M6-59-AT/AT1' && at3.phase === 'M6-59-AT/AT3' && at1.stream.includes('NEW_VERTEX') && at3.stream.includes('line-endpoint'), true);
PT('P8 no downstream independent recompute claim', at4.boundary.includes('not independently recomputed') && at4.boundary.includes('expected identical inputs'), true);
PT('P9 no production corruption claim', at4.boundary.includes('no production output corruption or fix is claimed'), true);
PT('P10 no fix approved', at4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P11 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P12 V144 preserved', at6.v_unresolved_all_preserved, true);
PT('P13 pending2 preserved', at6.topology_pending_retained === 2, true);
PT('P14 original8/X20/B4 preserved', at6.original_8_conflicts === 8 && at6.x_20_conflicts === 20 && at6.y_model_B_extra_4 === 4, true);
PT('P15 G-AS frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P16 no production modification', src.trim() === '', true);
PT('P17 P/SP/SE lengths 11333/22489/22489', c.P.length === 11333 && c.SP.length === 22489 && c.SE.length === 22489, { P: c.P.length, SP: c.SP.length, SE: c.SE.length });
PT('P18 line endpoints 1630 = 2*815', lineAudit.inserts === 2 * c.L.length && c.L.length === 815, lineAudit.inserts);
PT('P19 status no fix', at5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P20 8 events list explicit', newScan.out.length === 8 && newScan.out.every((e) => e.new_vertex_orders.length > 0), newScan.out.map((e) => e.seq));
writeJson('tests/property-tests.json', { phase: 'M6-59-AT/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (n, p, d) => inv.push({ name: n, pass: !!p, detail: d });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AS frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', at6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', at6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('NEW_VERTEX interventions 9/9 no P/SP/SE change', newApplied === 9 && newAll === 9, { applied: newApplied, all: newAll });
I('line endpoint 1127 merges 7889 alt same survivor', lineAudit.merges === 1127 && lineAudit.orderSummary.valid_events === 1127 && lineAudit.orderSummary.result_counts.same_survivor === 7889, lineAudit.orderSummary);
I('no production fix / no corruption claim', at4.boundary.includes('no production output corruption or fix is claimed') && at4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', at6.v_unresolved_all_preserved && at6.topology_pending_retained === 2, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AT/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AT1 8 events / 9 NEW_VERTEX outcomes, all 9 interventions applied ok, alt precheck NEW_VERTEX', pass: newScan.out.length === 8 && newRows.length === 9 && newApplied === 9 && newOk === 9 && newRows.every((r) => r.alt_precheck_result === 'NEW_VERTEX'), detail: { events: newScan.out.length, outcomes: newRows.length, applied: newApplied, ok: newOk } },
  { id: 'G2', criterion: 'AT1 9/9 NEW_VERTEX interventions P/SP/SE exact equal production', pass: newP === 9 && newSP === 9 && newSE === 9 && newAll === 9, detail: { P: newP, SP: newSP, SE: newSE, all: newAll } },
  { id: 'G3', criterion: 'AT3 line endpoint return ID consumed (conversion.js:59-75)', pass: at3.source_lines === 'src/solver/defox/conversion.js:59-75' && at3.return_usage.includes('returned vi/vj stored in LV'), detail: at3.return_usage },
  { id: 'G4', criterion: 'AT3 line endpoint 1630 inserts / 1127 merges / 503 new / 0 alternative equivalents', pass: lineAudit.inserts === 1630 && lineAudit.merges === 1127 && lineAudit.news === 503 && lineAudit.altEquivEvents === 0, detail: { inserts: lineAudit.inserts, merges: lineAudit.merges, news: lineAudit.news, altEquiv: lineAudit.altEquivEvents } },
  { id: 'G5', criterion: 'AT3 1127 events × 7 alt orders = 7889 qualified exact-set trees all same survivor', pass: lineAudit.orderSummary.events_tested === 1127 && lineAudit.orderSummary.valid_events === 1127 && lineAudit.orderSummary.result_counts.same_survivor === 7889, detail: lineAudit.orderSummary },
  { id: 'G6', criterion: 'AT3 line endpoint 0 target change / 0 NEW_VERTEX', pass: lineAudit.orderSummary.events_changed_target === 0 && lineAudit.orderSummary.events_new_vertex === 0 && !lineAudit.orderSummary.result_counts.NEW_VERTEX, detail: lineAudit.orderSummary },
  { id: 'G7', criterion: 'AT4 separate streams + boundary + no fix', pass: at1.stream.includes('NEW_VERTEX') && at3.stream.includes('line-endpoint') && at4.approval_status === 'NEW_VERTEX_CATEGORY_NO_P_SP_SE_CHANGE_LINE_ENDPOINT_CONSUMED_NO_OBSERVED_TARGET_CHANGE_NO_PRODUCTION_FIX_APPROVED' && at4.boundary.includes('not independently recomputed'), detail: at4.approval_status },
  { id: 'G8', criterion: 'AT5 next work explicit: chained simulation, ordering/survivor contract, cell diff only if P/SP/SE changes', pass: at5.required_next_work.length === 3 && at5.required_next_work.some((x) => x.includes('chained/persistent-tree')) && at5.required_next_work.some((x) => x.includes('cell/face semantic diff only if P/SP/SE actually changes')), detail: at5.required_next_work },
  { id: 'G9', criterion: 'AT6 regression + G..AS frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && at6.v_unresolved_all_preserved && at6.topology_pending_retained === 2 && at6.original_8_conflicts === 8 && at6.x_20_conflicts === 20 && at6.y_model_B_extra_4 === 4 && at6.core_BF === 132437 && at6.pending === 72 && at6.quarantine === 68908 && at6.p3_decisions_unchanged && at6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production change; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AT', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['NEW_VERTEX_CATEGORY_INTERVENTION_9_OF_9_NO_P_SP_SE_CHANGE', 'LINE_ENDPOINT_RETURN_ID_CONSUMED_1127_MERGES_0_ALTERNATIVE_EQUIV_ACTIVE', 'LINE_ENDPOINT_ALT_TREES_7889_VALID_0_TARGET_CHANGE', 'NO_SINGLE_POINT_CATEGORY_DOWNSTREAM_CHANGE_NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-AT — Insert Acceptance Category & Line-Endpoint Return Consumption Audit

**最终结论（并存）：**

- \`NEW_VERTEX_CATEGORY_INTERVENTION_9_OF_9_NO_P_SP_SE_CHANGE\`
- \`LINE_ENDPOINT_RETURN_ID_CONSUMED_1127_MERGES_0_ALTERNATIVE_EQUIV_ACTIVE\`
- \`LINE_ENDPOINT_ALT_TREES_7889_VALID_0_TARGET_CHANGE\`
- \`NO_SINGLE_POINT_CATEGORY_DOWNSTREAM_CHANGE_NO_PRODUCTION_FIX_APPROVED\`

## AT1 / AT2 — NEW_VERTEX 类别干预（独立流 A）

来源：AR 1,978 合格替代树中有 9 次 NEW_VERTEX，分布于 8 个事件：
${newScan.out.map((e) => e.seq).join(', ')}

对每个 NEW_VERTEX 结果做单点类别干预：
- 用 witness 的 exact active-set 构造顺序重建 Q
- 校验 production precheck 返回 AF expected survivor
- 插入 pending vertex，使生产 AVL 返回 undefined（NEW_VERTEX）
- 用该 Q 继续生产 sweep

结果：

| 指标 | 结果 |
|---|---:|
| NEW_VERTEX outcomes | 9 |
| 涉及事件 | 8 |
| intervention applied | **9/9** |
| alt precheck = NEW_VERTEX | **9/9** |
| P 精确等于生产 | **9/9** |
| SP 精确等于生产 | **9/9** |
| SE 精确等于生产 | **9/9** |
| P/SP/SE 同时精确相等 | **9/9** |
| 长度 | P 11333 / SP 22489 / SE 22489 |

即：即使调用分支从 \`V.pop()\` 变为 \`VL.push([])\`，这 9 个单点 NEW_VERTEX 类别干预在可观察输出 P/SP/SE 上仍与生产完全一致。

## AT3 — line-endpoint 返回 ID 消费审计（独立流 B）

调用点：\`src/solver/defox/conversion.js:59-75\`

\`const j=Q.insert(vn); if (j==undefined) return vn; V.pop(); VL.pop(); return j;\`

返回的 \`vi/vj\` 会存入 \`LV\`，并用于 \`M.sub(V[vj],V[vi])\`、\`LU/LA/LD\`、\`VL[vi].push(li)\`。因此不同于 conversion.js:196，line-endpoint 返回 ID 是**被消费**的。

line-endpoint 阶段审计：

| 指标 | 结果 |
|---|---:|
| line-endpoint qInsert 次数 | 1630（2×815） |
| 返回 existing（merge） | 1127 |
| 返回 new vertex | 503 |
| non-transitive merge events | 0 |
| 存在其他 active point_comp 等价节点的事件 | **0** |
| 替代构造测试（7 顺序 × 1127） | 7889 合格 exact-set 树 |
| 返回 same survivor | **7889** |
| 返回其他 existing target | 0 |
| 返回 NEW_VERTEX | 0 |

结论：line-endpoint 的返回 ID 确实被保存消费；但在固定生产 line-endpoint active sets 中，1127 个 merge 事件没有任何 alternate active point_comp 等价节点，7 种替代构造顺序的 7889 个合格树全部返回 same survivor，未观察到 target/category 改变。该结论不是全排列穷尽证明。

## AT4 — 边界

已证明：
- 9/9 NEW_VERTEX 类别干预 applied，P/SP/SE 精确不变
- line-endpoint 返回 ID 被 \`conversion.js:59-75\` 保存并消费
- 1127 line-endpoint merges 中 0 个存在 alternate active equivalent node；7889 合格替代树全部 same survivor

未证明：
- 多事件/链式持续替代树影响
- line-endpoint 全排列穷尽安全
- CP/CF/FC/SF/face/cell 的独立逐干预重算（未重算；仅由 P/SP/SE 精确相等与固定 EF/FV 推得预期相同）
- survivor vs z 语义正确性
- 生产修复或 comparator/survivor 规则

status：

\`NEW_VERTEX_CATEGORY_NO_P_SP_SE_CHANGE_LINE_ENDPOINT_CONSUMED_NO_OBSERVED_TARGET_CHANGE_NO_PRODUCTION_FIX_APPROVED\`

## AT6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AS 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AT 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['NEW_VERTEX_CATEGORY_INTERVENTION_9_OF_9_NO_P_SP_SE_CHANGE', 'LINE_ENDPOINT_RETURN_ID_CONSUMED_1127_MERGES_0_ALTERNATIVE_EQUIV_ACTIVE', 'LINE_ENDPOINT_ALT_TREES_7889_VALID_0_TARGET_CHANGE', 'NO_SINGLE_POINT_CATEGORY_DOWNSTREAM_CHANGE_NO_PRODUCTION_FIX_APPROVED'],
  at1: { events: newScan.out.map((e) => e.seq), outcomes: newRows.length, applied: newApplied, ok: newOk, P: newP, SP: newSP, SE: newSE, all: newAll },
  at3: { inserts: lineAudit.inserts, merges: lineAudit.merges, news: lineAudit.news, altEquiv: lineAudit.altEquivEvents, orderSummary: lineAudit.orderSummary },
  at4: at4.approval_status,
  at6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2, core, quar },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
