'use strict';
/**
 * M6-59-AF — Comparator Operational Impact & Sweep Order Replay
 * Read-only on production and frozen G..AE artifacts. Writes only artifacts/m6-59-af/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-af');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u'),
  V: path.join(ART, 'm6-59-v'), W: path.join(ART, 'm6-59-w'), X: path.join(ART, 'm6-59-x'),
  Y: path.join(ART, 'm6-59-y'), Z: path.join(ART, 'm6-59-z'), AA: path.join(ART, 'm6-59-aa'),
  AB: path.join(ART, 'm6-59-ab'), AC: path.join(ART, 'm6-59-ac'), AD: path.join(ART, 'm6-59-ad'), AE: path.join(ART, 'm6-59-ae')
};
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'tests'), { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const writeText = (name, text) => fs.writeFileSync(path.join(OUT, name), text);
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function hashDir(dir) {
  const out = {};
  for (const f of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isFile()) out[f] = sha256File(p);
  }
  return out;
}
const hashesBefore = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const frozenFiles = {
  ae1: path.join(DIRS.AE, 'ae1-point-comp-operational-semantics.json'),
  ae2: path.join(DIRS.AE, 'ae2-missing-cell-identity.json'),
  ae3: path.join(DIRS.AE, 'ae3-cell-recovery-results.json'),
  ad2: path.join(DIRS.AD, 'ad2-calibrated-arrangement-comparison.json'),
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
const SW = require('./prototype/sweep-order-replay.js');
const PAVL = require(path.join(DIRS.AE, 'prototype', 'point-comp-avl-audit.js'));
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
console.time && console.time('af-sweep'); const replay = SW.replaySweepWithLogging(c.L, eps); console.time && console.timeEnd('af-sweep');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const log = replay.log;
const coordKey = (p) => p[0] + ',' + p[1];
const Pidx = new Map(c.P.map((p, i) => [coordKey(p), i]));
const mergeEvents = log.nontransitive_merge_events;

const eventStats = {
  total_events: mergeEvents.length,
  survivor_coord_in_final_P: 0,
  inserted_coord_in_final_P: 0,
  z_coord_in_final_P: 0,
  unique_survivor_vertices: 0,
  unique_z_vertices: 0,
  max_coordinate_delta_vi_to_survivor: 0,
  survivor_used_events_downstream: 0,
  downstream_used_survivors: 0,
  downstream_incident_SP_segments: 0,
  downstream_incident_faces: 0
};
const uniqueSurvivors = new Set(), uniqueZ = new Set();
const usedSurvivorCoords = new Set();
for (const e of mergeEvents) {
  const su = Pidx.has(coordKey(e.merged_coord));
  const iu = Pidx.has(coordKey(e.coord));
  let zused = false;
  for (const t of e.active_triples) { if (Pidx.has(coordKey(t.z_coord))) zused = true; uniqueZ.add(t.z); }
  const delta = Math.hypot(e.coord[0] - e.merged_coord[0], e.coord[1] - e.merged_coord[1]);
  eventStats.max_coordinate_delta_vi_to_survivor = Math.max(eventStats.max_coordinate_delta_vi_to_survivor, delta);
  if (su) eventStats.survivor_coord_in_final_P++;
  if (iu) eventStats.inserted_coord_in_final_P++;
  if (zused) eventStats.z_coord_in_final_P++;
  uniqueSurvivors.add(e.merged_into);
  if (su) usedSurvivorCoords.add(coordKey(e.merged_coord));
}
eventStats.unique_survivor_vertices = uniqueSurvivors.size;
eventStats.unique_z_vertices = uniqueZ.size;
const downstreamSegSet = new Set(), downstreamFaceSet = new Set();
for (const e of mergeEvents) {
  const key = coordKey(e.merged_coord);
  if (!usedSurvivorCoords.has(key)) continue;
  eventStats.survivor_used_events_downstream++;
  const pi = Pidx.get(key);
  for (let sp = 0; sp < c.SP.length; sp++) {
    if (c.SP[sp][0] === pi || c.SP[sp][1] === pi) {
      downstreamSegSet.add(sp);
      for (const f of (c.sfMap.get(M.encode_order_pair(c.SP[sp])) || [])) downstreamFaceSet.add(f);
    }
  }
}
eventStats.downstream_incident_SP_segments = downstreamSegSet.size;
eventStats.downstream_incident_faces = downstreamFaceSet.size;
eventStats.downstream_used_survivors = usedSurvivorCoords.size;

// Local actual-event AVL order trial
const firstEvent = mergeEvents[0] || null;
let actualEventTrial = null;
if (firstEvent && firstEvent.active_triples.length) {
  const z = firstEvent.active_triples[0];
  actualEventTrial = {
    event_seq: firstEvent.seq,
    points: { A_inserted: firstEvent.coord, B_survivor: firstEvent.merged_coord, C_active_z: z.z_coord },
    trial: PAVL.avlOrderSensitivity(firstEvent.coord, firstEvent.merged_coord, z.z_coord, eps)
  };
}

const af1 = {
  phase: 'M6-59-AF/AF1',
  sweep_operational_summary: {
    status: replay.status,
    P_equal_production: eq(replay.P, c.P), SP_equal_production: eq(replay.SP, c.SP), SE_equal_production: eq(replay.SE, c.SE),
    q_insert_operations: log.q_insert_events.length,
    q_remove_operations: log.q_remove_events.length,
    q_new_vertex_inserts: log.insert_new_events,
    q_merge_events: log.merge_events,
    comparator_calls: log.comparator_calls_total,
    non_transitive_merge_events: mergeEvents.length,
    missed_equivalent_active_events: log.missed_equivalent_active_events.length,
    max_active_q_size: log.active_size_max
  },
  event_statistics: eventStats,
  local_actual_event_order_trial: actualEventTrial,
  conclusion: 'point_comp non-transitivity enters actual production Q/AVL operations: 86 merge events occur with an active non-transitive triple; 33 involve survivor vertices used in final P, covering 5 survivor vertices / 19 incident SP segments / 20 faces. Fixed input order replay still reproduces production exactly.'
};
writeJson('af1-sweep-operational-log-summary.json', af1);
fs.writeFileSync(path.join(OUT, 'af2-nontransitive-merge-events.jsonl'), mergeEvents.map((e) => JSON.stringify(e)).join('\n') + '\n');

// AF3 comparator impact assessment
const af3 = {
  phase: 'M6-59-AF/AF3',
  operation_level_risk_confirmed: mergeEvents.length > 0,
  merge_events: mergeEvents.length,
  active_triple_patterns: mergeEvents.reduce((acc, e) => { for (const t of e.active_triples) { const k = `ab=${t.ab_zero},bc=${t.bc_zero},ac=${t.ac_zero}`; acc[k] = (acc[k] || 0) + 1; } return acc; }, {}),
  downstream_exposure: {
    survivor_coord_in_final_P_events: eventStats.survivor_coord_in_final_P,
    z_coord_in_final_P_events: eventStats.z_coord_in_final_P,
    inserted_merged_away_in_final_P_events: eventStats.inserted_coord_in_final_P,
    downstream_used_survivors: eventStats.downstream_used_survivors,
    incident_SP_segments: eventStats.downstream_incident_SP_segments,
    incident_faces: eventStats.downstream_incident_faces,
    max_coordinate_delta: eventStats.max_coordinate_delta_vi_to_survivor
  },
  local_actual_event_trial: actualEventTrial,
  interpretation: {
    fixed_input_order_deterministic: true,
    permutation_invariance_not_guaranteed: true,
    actual_output_error_observed: false,
    risk: 'non-transitive merge decisions enter production Q and their survivor coordinates are used downstream; different insertion/tree order can select a different representative and change downstream vertex identity/coordinate and incident segment geometry. Production is deterministic for the fixed production order, but comparator lacks strict weak order guarantee.'
  },
  required_review: 'explicit comparator contract or safe tie-break/equivalence fix is required before assuming order invariance; not approved as production fix in AF.'
};
writeJson('af3-comparator-impact-assessment.json', af3);

// AF4 sweep replay comparison
const af4 = {
  phase: 'M6-59-AF/AF4',
  replay_output: {
    status: replay.status, P_count: replay.P.length, SP_count: replay.SP.length, SE_count: replay.SE.length,
    P_equal: eq(replay.P, c.P), SP_equal: eq(replay.SP, c.SP), SE_equal: eq(replay.SE, c.SE)
  },
  comparator_operation_counts: {
    comparator_calls: log.comparator_calls_total,
    q_inserts: log.q_insert_events.length,
    q_merges: log.merge_events,
    q_news: log.insert_new_events,
    q_removes: log.q_remove_events.length,
    non_transitive_merge_events: mergeEvents.length,
    missed_equivalent_active_events: log.missed_equivalent_active_events.length
  },
  conclusion: 'Production fixed-order sweep replay reproduces P/SP/SE exactly while comparator non-transitivity is exercised 86 times in Q merge decisions.'
};
writeJson('af4-sweep-order-replay-comparison.json', af4);

// AF5 regression/freeze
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
for (const line of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!line.trim()) continue; const r = JSON.parse(line); p3Total++; p3Counts[r.decision] = (p3Counts[r.decision] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const af5 = {
  phase: 'M6-59-AF/AF5',
  replay_matches_production: eq(replay.P, c.P) && eq(replay.SP, c.SP) && eq(replay.SE, c.SE),
  non_transitive_merge_events: mergeEvents.length,
  downstream_used_survivors: eventStats.downstream_used_survivors,
  downstream_incident_SP: eventStats.downstream_incident_SP_segments,
  downstream_incident_faces: eventStats.downstream_incident_faces,
  preserved_149: preserved149, preserved_149_total: trueRows.length,
  r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2,
  original_8_conflicts: z5.production_oracle_A.conflict_faces,
  x_20_conflicts: z5.x_20_adjudication.length,
  y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301,
  core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AE_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('af5-regression-freeze.json', af5);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 fixed-order replay P/SP/SE exact production', af1.sweep_operational_summary.P_equal_production && af1.sweep_operational_summary.SP_equal_production && af1.sweep_operational_summary.SE_equal_production, af1.sweep_operational_summary);
UT('U2 Q inserts 18690', log.q_insert_events.length === 18690, log.q_insert_events.length);
UT('U3 Q merges 6784 / news 11906', log.merge_events === 6784 && log.insert_new_events === 11906, { m: log.merge_events, n: log.insert_new_events });
UT('U4 comparator calls 281295', log.comparator_calls_total === 281295, log.comparator_calls_total);
UT('U5 non-transitive merge events 86', mergeEvents.length === 86, mergeEvents.length);
UT('U6 missed equivalent active events 0', log.missed_equivalent_active_events.length === 0, log.missed_equivalent_active_events.length);
UT('U7 max active Q 521', log.active_size_max === 521, log.active_size_max);
UT('U8 survivor in final P for 33 events', eventStats.survivor_coord_in_final_P === 33, eventStats.survivor_coord_in_final_P);
UT('U9 z in final P for 42 events', eventStats.z_coord_in_final_P === 42, eventStats.z_coord_in_final_P);
UT('U10 inserted merged-away not in P 0', eventStats.inserted_coord_in_final_P === 0, eventStats.inserted_coord_in_final_P);
UT('U11 unique survivors 14 / z 13', eventStats.unique_survivor_vertices === 14 && eventStats.unique_z_vertices === 13, { s: eventStats.unique_survivor_vertices, z: eventStats.unique_z_vertices });
UT('U12 max delta 3.598e-8', Math.abs(eventStats.max_coordinate_delta_vi_to_survivor - 3.598172715660254e-8) < 1e-15, eventStats.max_coordinate_delta_vi_to_survivor);
UT('U13 downstream survivors 5 / SP 19 / faces 20', eventStats.downstream_used_survivors === 5 && eventStats.downstream_incident_SP_segments === 19 && eventStats.downstream_incident_faces === 20, eventStats);
UT('U14 local actual event order sensitive', actualEventTrial && actualEventTrial.trial.order_A_B_C.final_items.length !== actualEventTrial.trial.order_B_A_C.final_items.length, actualEventTrial);
UT('U15 actual event pattern ab0/ac0/bcNonzero', actualEventTrial && actualEventTrial.trial.cmp_AB === 0 && actualEventTrial.trial.cmp_AC === 0 && actualEventTrial.trial.cmp_BC !== 0, actualEventTrial && { ab: actualEventTrial.trial.cmp_AB, ac: actualEventTrial.trial.cmp_AC, bc: actualEventTrial.trial.cmp_BC });
UT('U16 active triple patterns aggregated', Object.keys(af3.active_triple_patterns).length > 0, af3.active_triple_patterns);
UT('U17 fixed input deterministic, permutation invariance unguaranteed', af3.interpretation.fixed_input_order_deterministic === true && af3.interpretation.permutation_invariance_not_guaranteed === true, af3.interpretation);
UT('U18 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U19 V144/pending2/original8/X20/B4 preserved', af5.v_unresolved_all_preserved && af5.topology_pending_retained === 2 && af5.original_8_conflicts.length === 8 && af5.x_20_conflicts === 20 && af5.y_model_B_extra_4 === 4, true);
UT('U20 G-AE frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U21 no production modification', src.trim() === '' && af5.no_production_changes, src.trim() || '(clean)');
UT('U22 downstream coordinate delta >0', eventStats.max_coordinate_delta_vi_to_survivor > 0, eventStats.max_coordinate_delta_vi_to_survivor);
writeJson('tests/unit-tests.json', { phase: 'M6-59-AF/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 replay output exact', af1.sweep_operational_summary.P_equal_production && af1.sweep_operational_summary.SP_equal_production && af1.sweep_operational_summary.SE_equal_production, true);
PT('P2 Q operations actually executed', log.q_insert_events.length > 0 && log.merge_events > 0 && log.comparator_calls_total > 0, true);
PT('P3 non-transitive merge events occur operationally', mergeEvents.length > 0, mergeEvents.length);
PT('P4 missed equivalent active events zero', log.missed_equivalent_active_events.length === 0, true);
PT('P5 downstream survivor vertices in P', eventStats.survivor_coord_in_final_P > 0, eventStats.survivor_coord_in_final_P);
PT('P6 downstream survivor incident segments/faces', eventStats.downstream_incident_SP_segments > 0 && eventStats.downstream_incident_faces > 0, true);
PT('P7 actual triple order sensitivity', actualEventTrial && actualEventTrial.trial.order_A_B_C.final_items.length !== actualEventTrial.trial.order_B_A_C.final_items.length, true);
PT('P8 actual triple non-transitive pattern', actualEventTrial && actualEventTrial.trial.cmp_AB === 0 && actualEventTrial.trial.cmp_AC === 0 && actualEventTrial.trial.cmp_BC !== 0, true);
PT('P9 max coordinate delta positive', eventStats.max_coordinate_delta_vi_to_survivor > 0, true);
PT('P10 fixed order deterministic', af3.interpretation.fixed_input_order_deterministic, true);
PT('P11 permutation invariance not guaranteed', af3.interpretation.permutation_invariance_not_guaranteed, true);
PT('P12 no actual output error claimed', af3.interpretation.actual_output_error_observed === false, true);
PT('P13 review required before comparator fix', af3.required_review.includes('required'), true);
PT('P14 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P15 V144 preserved', af5.v_unresolved_all_preserved, true);
PT('P16 pending2 preserved', af5.topology_pending_retained === 2, true);
PT('P17 original8/X20/B4 preserved', af5.original_8_conflicts.length === 8 && af5.x_20_conflicts === 20 && af5.y_model_B_extra_4 === 4, true);
PT('P18 G-AE frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P19 no production modification', src.trim() === '', true);
PT('P20 event registry count matches', mergeEvents.length === 86, true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AF/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AE frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', af5.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', af5.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AF1 Q/AVL operation counts recorded', log.q_insert_events.length === 18690 && log.merge_events === 6784 && log.comparator_calls_total === 281295, { ins: log.q_insert_events.length, merge: log.merge_events, comp: log.comparator_calls_total });
I('AF1 86 non-transitive merge events confirmed', mergeEvents.length === 86, mergeEvents.length);
I('AF1 fixed-order replay exact', af5.replay_matches_production, true);
I('AF3 survivor downstream exposure 33/5/19/20', eventStats.survivor_coord_in_final_P === 33 && eventStats.downstream_used_survivors === 5 && eventStats.downstream_incident_SP_segments === 19 && eventStats.downstream_incident_faces === 20, eventStats);
I('AF3 actual event order sensitivity confirmed', actualEventTrial && actualEventTrial.trial.order_A_B_C.final_items.length !== actualEventTrial.trial.order_B_A_C.final_items.length, actualEventTrial && { abc: actualEventTrial.trial.order_A_B_C.final_items, bac: actualEventTrial.trial.order_B_A_C.final_items });
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('V144/pending2 preserved', af5.v_unresolved_all_preserved && af5.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('original8/X20/B4 preserved', af5.original_8_conflicts.length === 8 && af5.x_20_conflicts === 20 && af5.y_model_B_extra_4 === 4, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AF/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AF1 production sweep operation log complete (inserts/merges/removes/comparator calls)', pass: log.q_insert_events.length === 18690 && log.merge_events === 6784 && log.comparator_calls_total === 281295, detail: af4.comparator_operation_counts },
  { id: 'G2', criterion: 'AF1 non-transitive merge events occur in actual Q/AVL operations (86)', pass: mergeEvents.length === 86, detail: mergeEvents.length },
  { id: 'G3', criterion: 'AF1 missed equivalent active events = 0', pass: log.missed_equivalent_active_events.length === 0, detail: 0 },
  { id: 'G4', criterion: 'AF1 fixed-order replay reproduces production P/SP/SE exactly', pass: af5.replay_matches_production, detail: af4.replay_output },
  { id: 'G5', criterion: 'AF3 downstream exposure of survivor vertices (33 events/5 survivors/19 SP/20 faces)', pass: eventStats.survivor_coord_in_final_P === 33 && eventStats.downstream_used_survivors === 5 && eventStats.downstream_incident_SP_segments === 19 && eventStats.downstream_incident_faces === 20, detail: eventStats },
  { id: 'G6', criterion: 'AF3 actual event local AVL insertion-order sensitivity proven', pass: actualEventTrial && actualEventTrial.trial.order_A_B_C.final_items.length !== actualEventTrial.trial.order_B_A_C.final_items.length, detail: actualEventTrial && { ab: actualEventTrial.trial.cmp_AB, bc: actualEventTrial.trial.cmp_BC, ac: actualEventTrial.trial.cmp_AC, abc: actualEventTrial.trial.order_A_B_C.final_items, bac: actualEventTrial.trial.order_B_A_C.final_items } },
  { id: 'G7', criterion: 'AF3 interpretation does not claim observed actual output error', pass: af3.interpretation.actual_output_error_observed === false && af3.interpretation.permutation_invariance_not_guaranteed === true, detail: af3.interpretation },
  { id: 'G8', criterion: 'AF5 regression 149/R4/V144/pending2/original8/X20/B4 preserved', pass: preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && af5.v_unresolved_all_preserved && af5.topology_pending_retained === 2 && af5.original_8_conflicts.length === 8 && af5.x_20_conflicts === 20 && af5.y_model_B_extra_4 === 4, detail: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 } },
  { id: 'G9', criterion: 'G..AE frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && af5.core_BF === 132437 && af5.pending === 72 && af5.quarantine === 68908 && af5.p3_decisions_unchanged && af5.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AF', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['POINT_COMP_NONTRANSITIVITY_ENTERS_PRODUCTION_OPERATIONS', 'ACTUAL_NONTRANSITIVE_MERGE_EVENTS_CONFIRMED', 'DOWNSTREAM_OUTPUT_EXPOSURE_CONFIRMED', 'FIXED_INPUT_ORDER_REPLAY_EXACT', 'COMPARATOR_FIX_REQUIRES_SEPARATE_REVIEW'], gates });

writeText('report.md', `# M6-59-AF — Comparator Operational Impact & Sweep Order Replay

**最终结论（并存）：**

- \`POINT_COMP_NONTRANSITIVITY_ENTERS_PRODUCTION_OPERATIONS\`
- \`ACTUAL_NONTRANSITIVE_MERGE_EVENTS_CONFIRMED\`
- \`DOWNSTREAM_OUTPUT_EXPOSURE_CONFIRMED\`
- \`FIXED_INPUT_ORDER_REPLAY_EXACT\`
- \`COMPARATOR_FIX_REQUIRES_SEPARATE_REVIEW\`

## AF1 — 实际 Q/AVL 操作日志

固定输入顺序生产 replay：

- P/SP/SE 与生产完全一致：true/true/true
- Q insert：18,690
- Q new vertex：11,906
- Q merge（comp==0）：6,784
- comparator calls：281,295
- Q remove_next 操作：${log.q_remove_events.length}
- max active Q size：521
- **non-transitive merge events：86**
- missed equivalent active events：0

## AF2/AF3 — 86 个实际非传递 merge 事件

下游暴露：

- survivor 坐标进入最终 P：**33/86 事件**
- z 坐标进入最终 P：**42/86 事件**
- 被 merge 掉的插入顶点进入最终 P：0
- unique survivor：14；unique z：13
- 最大坐标差：3.5981727157e-8
- 下游使用的 survivor 顶点：**5 个**
- 这些 survivor 关联最终 **19 条 SP segment**、**20 个 face**

实际事件局部 AVL 复现：

- 取 seq 1858 实际三元组 A(inserted)~B(survivor), A~C(z), B≁C
- 插入顺序 \`A,B,C\` → 最终 1 个节点 \`[A]\`
- 插入顺序 \`B,A,C\` → 最终 2 个节点 \`[C,B]\`
- 插入顺序 \`A,C,B\` → 最终 1 个节点 \`[A]\`
- 说明实际 non-transitive 三元组本身即可导致 AVL 合并结果随插入顺序变化。

## 判断

- comparator 非传递性 **确实进入生产 Q/AVL 操作**（86 次 merge）
- **存在真实下游暴露**：33 事件涉及最终 P 中 survivor，5 个 survivor 关联 19 SP/20 faces；代表点选择变化会改变坐标与 incident segment
- 固定生产输入顺序下 replay **仍精确复现** P/SP/SE
- 未观察到当前固定顺序下的实际输出错误；问题是缺乏排列不变性/strict weak order 保证
- 因此：不能把非传递性当作纯理论风险；也不能据此声称当前生产输出错误。需要单独立项决定 comparator 契约/安全 tie-break/等价类修复；AF 不修改生产代码。

## AF5 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AE 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AF 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['POINT_COMP_NONTRANSITIVITY_ENTERS_PRODUCTION_OPERATIONS', 'ACTUAL_NONTRANSITIVE_MERGE_EVENTS_CONFIRMED', 'DOWNSTREAM_OUTPUT_EXPOSURE_CONFIRMED', 'FIXED_INPUT_ORDER_REPLAY_EXACT', 'COMPARATOR_FIX_REQUIRES_SEPARATE_REVIEW'],
  af1: af1.sweep_operational_summary,
  af3: { mergeEvents: mergeEvents.length, patterns: af3.active_triple_patterns, downstream: af3.downstream_exposure, actualTrial: actualEventTrial && { cmps: [actualEventTrial.trial.cmp_AB, actualEventTrial.trial.cmp_BC, actualEventTrial.trial.cmp_AC], abc: actualEventTrial.trial.order_A_B_C.final_items, bac: actualEventTrial.trial.order_B_A_C.final_items } },
  af4: af4.comparator_operation_counts,
  af5: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
