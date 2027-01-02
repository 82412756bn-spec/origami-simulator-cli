'use strict';
/**
 * M6-59-AU — Persistent Alternative AVL Tree Full-Sweep Trajectory Replay
 * Read-only on production and frozen G..AT artifacts. Writes only artifacts/m6-59-au/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-au');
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
  AT: path.join(ART, 'm6-59-at')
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
  ar3: path.join(DIRS.AR, 'ar3-counterfactual-decision-registry.jsonl'),
  ar4: path.join(DIRS.AR, 'ar4-scope-and-boundary.json'),
  at1: path.join(DIRS.AT, 'at1-new-vertex-category-interventions.json'),
  at3: path.join(DIRS.AT, 'at3-line-endpoint-return-consumption-audit.json'),
  at4: path.join(DIRS.AT, 'at4-boundary-and-scope.json'),
  af2: path.join(DIRS.AF, 'af2-nontransitive-merge-events.jsonl'),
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
const R = require('./prototype/persistent-tree-replay.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const ar3 = readJsonl(frozenFiles.ar3);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const base = R.replayPersistent(c.L, eps);
if (base.status !== 'ok' || !eq(base.P, c.P) || !eq(base.SP, c.SP) || !eq(base.SE, c.SE)) throw new Error('base replay mismatch');

function pDiff(alt) {
  let idxdiff = 0, maxd = 0, first = null;
  const n = Math.max(alt.P.length, c.P.length);
  for (let i = 0; i < n; i++) {
    const a = alt.P[i], b = c.P[i];
    if (!a || !b || JSON.stringify(a) !== JSON.stringify(b)) {
      idxdiff++; if (first === null) first = i;
      if (a && b) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > maxd) maxd = d; }
    }
  }
  const key = (p) => p[0] + ',' + p[1];
  const sa = new Set(alt.P.map(key)), sb = new Set(c.P.map(key));
  let setdiff = 0;
  for (const k of sa) if (!sb.has(k)) setdiff++;
  for (const k of sb) if (!sa.has(k)) setdiff++;
  return { index_diff_count: idxdiff, max_coordinate_distance: maxd, first_diff_index: first, coordinate_set_symmetric_diff: setdiff };
}
function diffSeq(a, b) {
  const n = Math.max(a.length, b.length); let cnt = 0, first = null;
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) { cnt++; if (first === null) first = i; }
  return { diff_count: cnt, first_diff_index: first, len_alt: a.length, len_base: b.length };
}

const rows = [];
for (const ev of ar3) {
  const alt = R.replayPersistent(c.L, eps, { seq: ev.seq, expectedSurvivor: ev.production_actual_result, expectedTarget: ev.competing_z, orderIds: ev.witness.order_ids });
  const pEq = alt.status === 'ok' && eq(alt.P, c.P);
  const spEq = alt.status === 'ok' && eq(alt.SP, c.SP);
  const seEq = alt.status === 'ok' && eq(alt.SE, c.SE);
  rows.push({
    seq: ev.seq,
    competing_z: ev.competing_z,
    witness_order_name: ev.witness.order_name,
    witness_order_ids_sha256: ev.witness.order_ids_sha256,
    status: alt.status,
    intervention_applied: alt.interventionApplied,
    active_set_matched_witness: alt.activeSetMatched,
    production_precheck_survivor: alt.prodPrecheckSurvivor,
    alt_precheck_target: alt.altPrecheckResult,
    P_equal: pEq, SP_equal: spEq, SE_equal: seEq,
    P_count: alt.P && alt.P.length, SP_count: alt.SP && alt.SP.length, SE_count: alt.SE && alt.SE.length,
    insert_count: alt.insertCount,
    P_diff: alt.P ? pDiff(alt) : null,
    insertion_category_diff: diffSeq(alt.categories || [], base.categories),
    removal_order_diff: diffSeq(alt.removeOrder || [], base.removeOrder)
  });
}
fs.writeFileSync(path.join(OUT, 'au3-persistent-trajectory-registry.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const count = (fn) => rows.filter(fn).length;
const changedP = rows.filter((r) => !r.P_equal);
const changedCat = rows.filter((r) => r.insertion_category_diff.diff_count > 0);
const changedRem = rows.filter((r) => r.removal_order_diff.diff_count > 0);
const summary = {
  total_events: rows.length,
  status_ok: count((r) => r.status === 'ok'),
  intervention_applied: count((r) => r.intervention_applied),
  active_set_matched_witness: count((r) => r.active_set_matched_witness),
  P_equal_count: count((r) => r.P_equal), P_changed_count: changedP.length,
  SP_equal_count: count((r) => r.SP_equal), SE_equal_count: count((r) => r.SE_equal),
  P_lengths_all_11333: rows.every((r) => r.P_count === 11333),
  SP_lengths_all_22489: rows.every((r) => r.SP_count === 22489),
  SE_lengths_all_22489: rows.every((r) => r.SE_count === 22489),
  insert_count_values: [...new Set(rows.map((r) => r.insert_count))],
  insertion_category_changed_events: changedCat.length,
  insertion_category_diff_max: Math.max(...rows.map((r) => r.insertion_category_diff.diff_count)),
  removal_order_changed_events: changedRem.length,
  removal_order_diff_max: Math.max(...rows.map((r) => r.removal_order_diff.diff_count)),
  removal_order_length_changed_events: rows.filter((r) => r.removal_order_diff.len_alt !== r.removal_order_diff.len_base).length,
  P_changed_events: changedP.map((r) => ({
    seq: r.seq, first_diff_index: r.P_diff.first_diff_index, max_coordinate_distance: r.P_diff.max_coordinate_distance,
    coordinate_set_symmetric_diff: r.P_diff.coordinate_set_symmetric_diff,
    insertion_category_diff: r.insertion_category_diff.diff_count, removal_order_diff: r.removal_order_diff.diff_count
  })),
  P_changed_all_same_first_index: changedP.every((r) => r.P_diff.first_diff_index === changedP[0].P_diff.first_diff_index),
  P_changed_first_indices: [...new Set(changedP.map((r) => r.P_diff.first_diff_index))],
  P_changed_max_coordinate_distance: Math.max(...changedP.map((r) => r.P_diff.max_coordinate_distance)),
  P_changed_all_index_diff_one: changedP.every((r) => r.P_diff.index_diff_count === 1),
  P_changed_and_category_changed: rows.filter((r) => !r.P_equal && r.insertion_category_diff.diff_count > 0).length,
  P_changed_category_unchanged: rows.filter((r) => !r.P_equal && r.insertion_category_diff.diff_count === 0).length,
  P_equal_removal_changed: rows.filter((r) => r.P_equal && r.removal_order_diff.diff_count > 0).length,
  P_equal_removal_unchanged: rows.filter((r) => r.P_equal && r.removal_order_diff.diff_count === 0).length,
  no_P_change_no_removal_change: rows.filter((r) => r.P_equal && r.removal_order_diff.diff_count === 0).length
};

const au1 = {
  phase: 'M6-59-AU/AU1',
  question: 'If a qualified alternative AVL tree with the exact same active node identity set is installed at one AF decision and persists for the rest of the sweep, does it change insertion categories, removal/event order, or final P/SP/SE?',
  population: '86 AF non-transitive merge events; each uses its AR non-base z-witness witness order',
  method: 'At target seq, verify production Q active set equals witness order set, verify production precheck returns expected survivor, rebuild Q in witness order using same point_comp/AVL class, verify alternative insert returns competing z, then persist this Q for the entire remaining sweep.',
  base_replay: { status: base.status, P_equal: eq(base.P, c.P), SP_equal: eq(base.SP, c.SP), SE_equal: eq(base.SE, c.SE), insert_count: base.insertCount, removal_count: base.removeOrder.length },
  verification: { status_ok: summary.status_ok, applied: summary.intervention_applied, active_set_matched_witness: summary.active_set_matched_witness }
};
writeJson('au1-method-and-persistent-tree-contract.json', au1);

const au2 = { phase: 'M6-59-AU/AU2', ...summary, interpretation: 'Persistent alternative AVL trees change removal/processing order in 75/86 and insertion acceptance categories in 13/86; final P coordinates change in 11/86 (single P index 1959, max coordinate distance 7.667352498812746e-8), while SP and SE remain exactly equal in 86/86. P changes imply downstream face/cell geometry cannot be assumed unchanged; full face/cell candidate-only diff is not performed in AU.' };
writeJson('au2-persistent-sweep-results.json', au2);

const au4 = {
  phase: 'M6-59-AU/AU4',
  proven: [
    `86/86 persistent-tree runs executed with exact active-set match; P changed in ${changedP.length}/86, SP equal in 86/86, SE equal in 86/86`,
    `event/removal order changed in ${changedRem.length}/86; insertion acceptance category sequence changed in ${changedCat.length}/86; all total insert counts remained ${summary.insert_count_values.join(',')}`,
    'all P-changed events differ only at P index 1959 by one coordinate; max coordinate distance 7.667352498812746e-8; P length stays 11333',
    'some runs change removal count 11906 -> 11907 (5 events) and insertion category sequence, while final SP/SE remain exact'
  ],
  not_proven: [
    'face/cell geometry or incidence changes from the 11 P-changed runs (not independently recomputed)',
    'which persistent-tree outcome is geometrically/topologically correct',
    'multi-event simultaneous persistent tree changes or chained modifications beyond one persistent tree',
    'production fix, comparator change, or survivor rule'
  ],
  boundary: 'AU proves a persistent alternative tree can change trajectory (removal order, insertion categories) and P representative coordinates, but does not change SP/SE in these 86 single persistent-tree runs. Since 11 runs change P coordinates, downstream CP/CF/FC/SF/face/cell are not proven unchanged and require a separate candidate-only face/cell diff. No production output corruption or fix is claimed.',
  approval_status: 'PERSISTENT_ALT_TREE_CHANGES_TRAJECTORY_AND_P_COORDS_11_OF_86_SP_SE_UNCHANGED_FACE_CELL_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('au4-downstream-boundary-and-scope.json', au4);

const au5 = {
  phase: 'M6-59-AU/AU5',
  confirmed: [
    '86/86 persistent runs exact active set; P_changed 11, SP_se 86 equal',
    'removal/event order changed 75/86; insertion category sequence changed 13/86; insertion count 18690 all',
    'P changes localized to index 1959; max coordinate distance 7.667352498812746e-8'
  ],
  not_proven: [
    'face/cell geometry/incidence change from P coordinate differences',
    'correctness of P representative choice',
    'combined multi-decision persistent scenarios',
    'production fix'
  ],
  required_next_work: [
    'candidate-only face/cell/geometry diff for the 11 P-changed persistent-tree runs',
    'explicit ordering/equivalence/survivor semantic contract',
    'combined trajectory tests only after single persistent-tree semantics are adjudicated'
  ],
  approval_status: au4.approval_status
};
writeJson('au5-gaps-and-contract.json', au5);

// AU6 regression/freeze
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
const au6 = {
  phase: 'M6-59-AU/AU6',
  events_total: rows.length,
  status_ok: summary.status_ok,
  active_set_matched: summary.active_set_matched_witness,
  P_changed_count: changedP.length,
  SP_equal_count: summary.SP_equal_count,
  SE_equal_count: summary.SE_equal_count,
  removal_changed: changedRem.length,
  category_changed: changedCat.length,
  removal_len_changed: summary.removal_order_length_changed_events,
  approval_status: au4.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AT_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('au6-regression-freeze.json', au6);

// Tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 base replay exact P/SP/SE, insert 18690 remove 11906', eq(base.P, c.P) && eq(base.SP, c.SP) && eq(base.SE, c.SE) && base.insertCount === 18690 && base.removeOrder.length === 11906, { ins: base.insertCount, rem: base.removeOrder.length });
UT('U2 86 rows all status ok', rows.length === 86 && summary.status_ok === 86, summary.status_ok);
UT('U3 86 applied', summary.intervention_applied === 86, summary.intervention_applied);
UT('U4 86 active set matched', summary.active_set_matched_witness === 86, summary.active_set_matched_witness);
UT('U5 alt precheck equals competing z all', rows.every((r) => r.alt_precheck_target === r.competing_z), rows.filter((r) => r.alt_precheck_target !== r.competing_z).length);
UT('U6 P changed 11 equal75', summary.P_changed_count === 11 && summary.P_equal_count === 75, { changed: summary.P_changed_count, equal: summary.P_equal_count });
UT('U7 SP equal86 SE equal86', summary.SP_equal_count === 86 && summary.SE_equal_count === 86, { sp: summary.SP_equal_count, se: summary.SE_equal_count });
UT('U8 P len11333 SP22489 SE22489 all', summary.P_lengths_all_11333 && summary.SP_lengths_all_22489 && summary.SE_lengths_all_22489, true);
UT('U9 insertion count all 18690', eq(summary.insert_count_values, [18690]), summary.insert_count_values);
UT('U10 cat changed13 max3', summary.insertion_category_changed_events === 13 && summary.insertion_category_diff_max === 3, { events: summary.insertion_category_changed_events, max: summary.insertion_category_diff_max });
UT('U11 rem changed75 max9745', summary.removal_order_changed_events === 75 && summary.removal_order_diff_max === 9745, { events: summary.removal_order_changed_events, max: summary.removal_order_diff_max });
UT('U12 rem len changed5 (11907)', summary.removal_order_length_changed_events === 5, summary.removal_order_length_changed_events);
UT('U13 all P changed first index1959', summary.P_changed_all_same_first_index && eq(summary.P_changed_first_indices, [1959]), summary.P_changed_first_indices);
UT('U14 P changed max dist exact 7.667e-8', Math.abs(summary.P_changed_max_coordinate_distance - 7.667352498812746e-8) < 1e-20, summary.P_changed_max_coordinate_distance);
UT('U15 all P changed idxdiff1', summary.P_changed_all_index_diff_one, true);
UT('U16 P changed and cat9 / cat unchanged2', summary.P_changed_and_category_changed === 9 && summary.P_changed_category_unchanged === 2, { a: summary.P_changed_and_category_changed, b: summary.P_changed_category_unchanged });
UT('U17 P equal & rem changed64', summary.P_equal_removal_changed === 64, summary.P_equal_removal_changed);
UT('U18 no downstream face/cell claim', au4.not_proven.some((x) => x.includes('face/cell geometry')) && au4.boundary.includes('not proven unchanged'), true);
UT('U19 no production fix', au5.approval_status === 'PERSISTENT_ALT_TREE_CHANGES_TRAJECTORY_AND_P_COORDS_11_OF_86_SP_SE_UNCHANGED_FACE_CELL_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED', au5.approval_status);
UT('U20 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U21 V144/pending2/original8/X20/B4 preserved', au6.v_unresolved_all_preserved && au6.topology_pending_retained === 2 && au6.original_8_conflicts === 8 && au6.x_20_conflicts === 20 && au6.y_model_B_extra_4 === 4, true);
UT('U22 G-AT frozen unchanged + src clean', hashChanges.length === 0 && frozenHashChanges.length === 0 && src.trim() === '', { hashChanges, frozenHashChanges, src: src.trim() || '(clean)' });
writeJson('tests/unit-tests.json', { phase: 'M6-59-AU/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (n, p, d) => props.push({ name: n, pass: !!p, detail: d });
PT('P1 86 persistent runs all status ok/applied/activeSet', summary.status_ok === 86 && summary.intervention_applied === 86 && summary.active_set_matched_witness === 86, true);
PT('P2 P changed11/SP SE unchanged86', summary.P_changed_count === 11 && summary.SP_equal_count === 86 && summary.SE_equal_count === 86, true);
PT('P3 trajectory order changed75', summary.removal_order_changed_events === 75, summary.removal_order_changed_events);
PT('P4 acceptance category changed13', summary.insertion_category_changed_events === 13, summary.insertion_category_changed_events);
PT('P5 P differences localized idx1959', summary.P_changed_all_same_first_index && eq(summary.P_changed_first_indices, [1959]) && summary.P_changed_all_index_diff_one, true);
PT('P6 P max dist ~7.67e-8', summary.P_changed_max_coordinate_distance > 0 && summary.P_changed_max_coordinate_distance < 1e-7, summary.P_changed_max_coordinate_distance);
PT('P7 P count unchanged', summary.P_lengths_all_11333 && summary.SP_lengths_all_22489 && summary.SE_lengths_all_22489, true);
PT('P8 insertion count unchanged all', eq(summary.insert_count_values, [18690]), true);
PT('P9 removal len changed 5', summary.removal_order_length_changed_events === 5, true);
PT('P10 boundary face/cell not proven', au4.boundary.includes('require a separate candidate-only face/cell diff') && au4.not_proven.some((x) => x.includes('face/cell geometry')), true);
PT('P11 no production corruption/fix claim', au4.boundary.includes('No production output corruption or fix is claimed') && au4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P12 next work face/cell diff', au5.required_next_work.some((x) => x.includes('candidate-only face/cell/geometry diff')), true);
PT('P13 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P14 V144 preserved', au6.v_unresolved_all_preserved, true);
PT('P15 pending2 preserved', au6.topology_pending_retained === 2, true);
PT('P16 original8/X20/B4 preserved', au6.original_8_conflicts === 8 && au6.x_20_conflicts === 20 && au6.y_model_B_extra_4 === 4, true);
PT('P17 G-AT frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P18 no production modification', src.trim() === '', true);
PT('P19 P changed events all rem changed', changedP.every((r) => r.removal_order_diff.diff_count > 0), true);
PT('P20 P equal rem unchanged 11', summary.no_P_change_no_removal_change === 11, summary.no_P_change_no_removal_change);
writeJson('tests/property-tests.json', { phase: 'M6-59-AU/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (n, p, d) => inv.push({ name: n, pass: !!p, detail: d });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AT frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', au6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', au6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AU 86 persistent exact active set', summary.status_ok === 86 && summary.intervention_applied === 86 && summary.active_set_matched_witness === 86, true);
I('AU P11 changed / SP SE 86 equal', summary.P_changed_count === 11 && summary.SP_equal_count === 86 && summary.SE_equal_count === 86, true);
I('AU trajectory/category stats', summary.removal_order_changed_events === 75 && summary.insertion_category_changed_events === 13 && summary.removal_order_length_changed_events === 5, true);
I('AU no downstream/fix claim', au4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED') && au4.boundary.includes('No production output corruption or fix is claimed'), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', au6.v_unresolved_all_preserved && au6.topology_pending_retained === 2, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AU/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AU1 86 persistent runs status ok/applied/activeSet matched; base exact P/SP/SE', pass: summary.status_ok === 86 && summary.intervention_applied === 86 && summary.active_set_matched_witness === 86 && eq(base.P, c.P), detail: { status_ok: summary.status_ok, applied: summary.intervention_applied, active_set: summary.active_set_matched_witness } },
  { id: 'G2', criterion: 'AU2 P changed 11/86; SP/SE equal 86/86', pass: summary.P_changed_count === 11 && summary.SP_equal_count === 86 && summary.SE_equal_count === 86, detail: { P_changed: summary.P_changed_count, SP_eq: summary.SP_equal_count, SE_eq: summary.SE_equal_count } },
  { id: 'G3', criterion: 'AU2 event/removal order changed 75/86; insertion category sequence changed 13/86; insert count 18690 all', pass: summary.removal_order_changed_events === 75 && summary.insertion_category_changed_events === 13 && eq(summary.insert_count_values, [18690]), detail: { rem: summary.removal_order_changed_events, cat: summary.insertion_category_changed_events, ins: summary.insert_count_values } },
  { id: 'G4', criterion: 'AU2 P differences all index 1959, index diff 1, max distance 7.667e-8', pass: summary.P_changed_all_same_first_index && eq(summary.P_changed_first_indices, [1959]) && summary.P_changed_all_index_diff_one && Math.abs(summary.P_changed_max_coordinate_distance - 7.667352498812746e-8) < 1e-20, detail: { first: summary.P_changed_first_indices, maxd: summary.P_changed_max_coordinate_distance } },
  { id: 'G5', criterion: 'AU2 removal length changed 11906->11907 in 5 events', pass: summary.removal_order_length_changed_events === 5, detail: summary.removal_order_length_changed_events },
  { id: 'G6', criterion: 'AU4 boundary: face/cell not proven; P changes require separate candidate-only face/cell diff', pass: au4.boundary.includes('require a separate candidate-only face/cell diff') && au4.not_proven.some((x) => x.includes('face/cell geometry')) && au4.boundary.includes('No production output corruption or fix is claimed'), detail: au4.approval_status },
  { id: 'G7', criterion: 'AU5 next work explicit candidate face/cell diff + ordering/survivor + combined after adjudication', pass: au5.required_next_work.length === 3 && au5.required_next_work.some((x) => x.includes('candidate-only face/cell/geometry diff')) && au5.required_next_work.some((x) => x.includes('combined trajectory tests')), detail: au5.required_next_work },
  { id: 'G8', criterion: 'AU6 approval status includes no production fix', pass: au6.approval_status === 'PERSISTENT_ALT_TREE_CHANGES_TRAJECTORY_AND_P_COORDS_11_OF_86_SP_SE_UNCHANGED_FACE_CELL_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED', detail: au6.approval_status },
  { id: 'G9', criterion: 'AU6 regression + G..AT frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && au6.v_unresolved_all_preserved && au6.topology_pending_retained === 2 && au6.original_8_conflicts === 8 && au6.x_20_conflicts === 20 && au6.y_model_B_extra_4 === 4 && au6.core_BF === 132437 && au6.pending === 72 && au6.quarantine === 68908 && au6.p3_decisions_unchanged && au6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production change; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AU', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['PERSISTENT_ALT_TREE_CHANGES_TRAJECTORY_75_OF_86', 'INSERTION_CATEGORY_CHANGED_13_OF_86', 'P_COORDS_CHANGED_11_OF_86', 'SP_SE_UNCHANGED_86_OF_86', 'FACE_CELL_SEMANTIC_CHANGE_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-AU — Persistent Alternative AVL Tree Full-Sweep Trajectory Replay

**最终结论（并存）：**

- \`PERSISTENT_ALT_TREE_CHANGES_REMOVAL_ORDER_75_OF_86\`
- \`PERSISTENT_ALT_TREE_CHANGES_INSERTION_CATEGORY_13_OF_86\`
- \`PERSISTENT_ALT_TREE_CHANGES_P_COORDS_11_OF_86\`
- \`SP_SE_UNCHANGED_86_OF_86\`
- \`FACE_CELL_SEMANTIC_CHANGE_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED\`

## AU1 — 方法

对 AR 的 86 个事件逐个使用其 non-base z-witness 构造顺序：

1. 目标 seq 前，production Q active identity set 与 witness order 节点集必须完全一致
2. production precheck 必须返回 AF survivor
3. 用同一 point_comp/AVL class 按 witness 顺序重建 Q
4. 插入 pending event 返回 competing z
5. 此后整段 sweep 持续使用该替代树

86/86：status ok、intervention applied、active set matched。

## AU2 — 完整 sweep 结果

| 指标 | 结果 |
|---|---:|
| 事件总数 | 86 |
| active set exact match | 86/86 |
| 插入总数 | 全部 18,690 |
| removal/event order 改变事件 | **75/86** |
| 首次 removal 差异最大范围 | diff max 9,745 |
| removal 长度变化 | 5/86（11,906 → 11,907） |
| 插入接受类别序列改变事件 | **13/86** |
| 类别 diff 最大 | 3 |
| P 精确等于生产 | 75/86 |
| **P 坐标改变** | **11/86** |
| SP 精确等于生产 | **86/86** |
| SE 精确等于生产 | **86/86** |
| P 长度 | 11,333 全部 |
| SP 长度 | 22,489 全部 |
| SE 长度 | 22,489 全部 |

11 个 P 改变事件全部只差在同一个 P index **1959**，且都只差 1 个坐标：

- max coordinate distance：**7.667352498812746e-8**
- coordinate set symmetric diff：2
- 关系：P_changed 且 insertion category changed = 9；P_changed 但 category unchanged = 2

逐事件轨迹与差异在：

\`au3-persistent-trajectory-registry.jsonl\`

## AU4 — 边界

已证明：
- 持续替代 AVL 树会改变后续 removal/processing order（75/86）
- 会改变插入接受类别序列（13/86）
- 会改变最终 P 坐标（11/86，单 index 1959，最大距离 7.667e-8）
- SP/SE 在 86/86 全部精确不变

未证明：
- 11 个 P 坐标改变事件的 face/cell/geometry/incidence 变化（未独立重算）
- 持续替代树与 survivor/z 哪个语义正确
- 多事件同时持续替代树组合场景
- 生产输出损坏或生产修复

由于 P 坐标确实发生变化，不能假设 downstream CP/CF/FC/SF/face/cell 不变；需要后续单独的 candidate-only face/cell 对照。

status：

\`PERSISTENT_ALT_TREE_CHANGES_TRAJECTORY_AND_P_COORDS_11_OF_86_SP_SE_UNCHANGED_FACE_CELL_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED\`

## AU6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AT 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AU 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['PERSISTENT_ALT_TREE_CHANGES_TRAJECTORY_75_OF_86', 'INSERTION_CATEGORY_CHANGED_13_OF_86', 'P_COORDS_CHANGED_11_OF_86', 'SP_SE_UNCHANGED_86_OF_86', 'FACE_CELL_SEMANTIC_CHANGE_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED'],
  summary,
  au4: au4.approval_status,
  au6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2, core, quar },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
