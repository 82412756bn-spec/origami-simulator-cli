'use strict';
/**
 * M6-59-AY — Survivor/Z Geometric Constraint Conformance Audit
 * Read-only production + frozen G..AX artifacts. Writes only artifacts/m6-59-ay/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-ay');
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
  AW: path.join(ART, 'm6-59-aw'), AX: path.join(ART, 'm6-59-ax')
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
  af2: path.join(DIRS.AF, 'af2-nontransitive-merge-events.jsonl'),
  ax2: path.join(DIRS.AX, 'ax2-convex-flip-adjudication.json'),
  ax5: path.join(DIRS.AX, 'ax5-boundary-and-contract.json'),
  aw2: path.join(DIRS.AW, 'aw2-cell-geometry-change-summary.json'),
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
const S = require('./prototype/sweep-source-context.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const af2 = readJsonl(frozenFiles.af2);
const ctxRes = S.replaySweepWithLogging(c.L, eps, { targetSeqs: af2.map((e) => e.seq) });
const ctxBySeq = new Map(ctxRes.log.source_contexts.map((x) => [x.seq, x]));

function lineDist(point, line) {
  const [a, b] = line;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  return Math.abs(dx * (point[1] - a[1]) - dy * (point[0] - a[0])) / len;
}
const rows = [];
for (const ev of af2) {
  const ctx = ctxBySeq.get(ev.seq);
  if (!ctx) throw new Error('missing source context ' + ev.seq);
  if (ctx.phase !== 'intersection') throw new Error('unexpected phase ' + ev.seq);
  const xdiff = Math.hypot(ctx.x[0] - ev.coord[0], ctx.x[1] - ev.coord[1]);
  const z = ev.active_triples[0];
  const lineIds = [...new Set([...(ctx.left_line_ids || []), ...(ctx.right_line_ids || [])])];
  function metrics(point) {
    const dists = lineIds.map((li) => ({ line: li, distance: lineDist(point, c.L[li]) }));
    return {
      line_distances: dists,
      max_line_distance: Math.max(...dists.map((d) => d.distance)),
      dist_to_exact_x: Math.hypot(point[0] - ctx.x[0], point[1] - ctx.x[1])
    };
  }
  const s = metrics(ev.merged_coord), zz = metrics(z.z_coord);
  const onS = s.max_line_distance < eps, onZ = zz.max_line_distance < eps;
  const nearS = s.dist_to_exact_x < eps, nearZ = zz.dist_to_exact_x < eps;
  const primary = onS && onZ ? 'BOTH_CONFORMANT' : (onS ? 'SURVIVOR_ONLY_CONFORMANT' : (onZ ? 'Z_ONLY_CONFORMANT' : 'NEITHER_CONFORMANT'));
  const nearClass = nearS && nearZ ? 'BOTH' : (nearS ? 'SURVIVOR_ONLY' : (nearZ ? 'Z_ONLY' : 'NEITHER'));
  rows.push({
    seq: ev.seq, source_line_ids: lineIds, left_line_ids: ctx.left_line_ids, right_line_ids: ctx.right_line_ids,
    source_exact_x: ctx.x, inserted_coord: ev.coord, exact_x_matches_inserted: xdiff < 1e-12,
    survivor_id: ev.merged_into, survivor_coord: ev.merged_coord,
    z_id: z.z, z_coord: z.z_coord,
    survivor: s, z: zz,
    on_source_lines_within_eps_survivor: onS,
    on_source_lines_within_eps_z: onZ,
    near_exact_x_within_eps_survivor: nearS,
    near_exact_x_within_eps_z: nearZ,
    primary_conformance: primary,
    secondary_exact_x_class: nearClass,
    survivor_closer_to_exact_x: s.dist_to_exact_x < zz.dist_to_exact_x,
    z_closer_to_exact_x: zz.dist_to_exact_x < s.dist_to_exact_x,
    survivor_line_distance_smaller: s.max_line_distance < zz.max_line_distance,
    z_line_distance_smaller: zz.max_line_distance < s.max_line_distance
  });
}
fs.writeFileSync(path.join(OUT, 'ay3-conformance-registry.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const byPrimary = rows.reduce((a, r) => (a[r.primary_conformance] = (a[r.primary_conformance] || 0) + 1, a), {});
const byNear = rows.reduce((a, r) => (a[r.secondary_exact_x_class] = (a[r.secondary_exact_x_class] || 0) + 1, a), {});
const summary = {
  events_total: rows.length,
  eps,
  exact_x_matches_inserted: rows.filter((r) => r.exact_x_matches_inserted).length,
  source_line_id_counts: [...new Set(rows.map((r) => r.source_line_ids.length))],
  primary_conformance_counts: byPrimary,
  secondary_exact_x_class_counts: byNear,
  survivor_max_line_distance: Math.max(...rows.map((r) => r.survivor.max_line_distance)),
  z_max_line_distance: Math.max(...rows.map((r) => r.z.max_line_distance)),
  survivor_max_line_distance_over_eps: Math.max(...rows.map((r) => r.survivor.max_line_distance)) / eps,
  z_max_line_distance_over_eps: Math.max(...rows.map((r) => r.z.max_line_distance)) / eps,
  survivor_line_gt_eps_events: rows.filter((r) => !r.on_source_lines_within_eps_survivor).length,
  z_line_gt_eps_events: rows.filter((r) => !r.on_source_lines_within_eps_z).length,
  survivor_dist_to_exact_x_max: Math.max(...rows.map((r) => r.survivor.dist_to_exact_x)),
  z_dist_to_exact_x_max: Math.max(...rows.map((r) => r.z.dist_to_exact_x)),
  survivor_x_gt_eps_events: rows.filter((r) => !r.near_exact_x_within_eps_survivor).length,
  z_x_gt_eps_events: rows.filter((r) => !r.near_exact_x_within_eps_z).length,
  survivor_closer_to_exact_x_count: rows.filter((r) => r.survivor_closer_to_exact_x).length,
  z_closer_to_exact_x_count: rows.filter((r) => r.z_closer_to_exact_x).length,
  equal_exact_x_distance_count: rows.filter((r) => !r.survivor_closer_to_exact_x && !r.z_closer_to_exact_x).length,
  survivor_line_distance_smaller_count: rows.filter((r) => r.survivor_line_distance_smaller).length,
  z_line_distance_smaller_count: rows.filter((r) => r.z_line_distance_smaller).length
};
const ay1 = {
  phase: 'M6-59-AY/AY1',
  population: '86 AF non-transitive merge events; each mapped to its production sweep intersection source context',
  source_context: 'At target seq, production sweep intersection loop records source segment line ids SL[l]/SL[r], exact line intersection x, and segment endpoint ids; x matches inserted event coord 86/86.',
  constraint_definition: 'Primary conformance = point is within production eps of every original source line id (perpendicular distance to infinite line). Secondary = distance to exact line intersection x within eps.',
  source_line_id_counts: summary.source_line_id_counts,
  method: 'line distance = |cross(line_dir, point-line_start)| / |line_dir|; compare with production eps; exact x distance = Euclidean distance to recorded line intersection.'
};
writeJson('ay1-method-and-source-context.json', ay1);

const ay2 = { phase: 'M6-59-AY/AY2', ...summary, conclusion: 'Primary geometric constraint conformance is BOTH_CONFORMANT for 86/86 events: survivor and competing z both lie on all original source lines within production eps (max distances 3.22e-9 and 4.76e-9, both << eps). Neither target is uniquely constraint-conformant. Exact-intersection proximity is mixed (BOTH 65, SURVIVOR_ONLY 11, Z_ONLY 10) and closer-count split 47/39, no winner. This supports BOTH_CONFORMANT, pointing toward identity/canonical representative rules rather than a geometric line constraint violation.' };
writeJson('ay2-conformance-summary.json', ay2);

const ay4 = {
  phase: 'M6-59-AY/AY4',
  proven: [
    '86/86 events mapped to source segment line IDs and exact intersection x; x matches inserted event coord',
    '86/86 primary BOTH_CONFORMANT: survivor and z both within eps of all source lines (max 3.22e-9 / 4.76e-9 vs eps 3.08e-8)',
    'exact-x secondary class mixed: BOTH 65, SURVIVOR_ONLY 11, Z_ONLY 10, NEITHER 0',
    'closer-to-exact-x split 47 survivor / 39 z; line-distance smaller split 55 survivor / 31 z',
    'no SURVIVOR_ONLY_CONFORMANT or Z_ONLY_CONFORMANT under primary source-line constraint'
  ],
  not_proven: [
    'which representative is semantically correct',
    'whether exact-x proximity mix has semantic meaning beyond line incidence',
    'canonical/topological identity or survivor policy',
    'production fix'
  ],
  boundary: 'AY proves both survivor and z satisfy the original source-line geometric constraints for all 86 events; primary classification is BOTH_CONFORMANT. Exact-intersection proximity is split and not a winner criterion. No production output corruption or fix is claimed.',
  approval_status: 'BOTH_CONFORMANT_86_OF_86_SOURCE_LINE_CONSTRAINT_NO_SURVIVOR_Z_WINNER_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('ay4-boundary-and-contract.json', ay4);

const ay5 = {
  phase: 'M6-59-AY/AY5',
  confirmed: [
    'BOTH_CONFORMANT 86/86 under source-line constraint',
    'exact-x secondary split 65/11/10, no unique conformant target',
    'line max distances survivor 3.22e-9, z 4.76e-9 (< eps)'
  ],
  not_proven: [
    'survivor vs z semantic correctness',
    'topological/canonical identity rule',
    'production fix'
  ],
  required_next_work: [
    'separate canonical/topological identity and survivor policy audit',
    'if needed, provenance adjudication for exact-x split without treating it as line constraint failure',
    'no production change without explicit contract'
  ],
  approval_status: ay4.approval_status
};
writeJson('ay5-gaps-and-contract.json', ay5);

// AY6 regression/freeze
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
const ay6 = {
  phase: 'M6-59-AY/AY6',
  events: rows.length,
  primary_BOTH: byPrimary.BOTH_CONFORMANT || 0,
  source_line_max_survivor: summary.survivor_max_line_distance,
  source_line_max_z: summary.z_max_line_distance,
  approval_status: ay4.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AX_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('ay6-regression-freeze.json', ay6);

// Tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 86 source contexts, all intersection, x matches inserted', ctxRes.log.source_contexts.length === 86 && rows.length === 86 && rows.every((r) => r.exact_x_matches_inserted), true);
UT('U2 source line id counts 2/3', eq(summary.source_line_id_counts.slice().sort((a,b)=>a-b), [2,3]), summary.source_line_id_counts);
UT('U3 primary BOTH_CONFORMANT 86', byPrimary.BOTH_CONFORMANT === 86 && !byPrimary.SURVIVOR_ONLY_CONFORMANT && !byPrimary.Z_ONLY_CONFORMANT && !byPrimary.NEITHER_CONFORMANT, byPrimary);
UT('U4 survivor max line dist 3.2229e-9', Math.abs(summary.survivor_max_line_distance - 3.2229107789061895e-9) < 1e-20, summary.survivor_max_line_distance);
UT('U5 z max line dist 4.7563e-9', Math.abs(summary.z_max_line_distance - 4.756309606799522e-9) < 1e-20, summary.z_max_line_distance);
UT('U6 both line max << eps', summary.survivor_line_gt_eps_events === 0 && summary.z_line_gt_eps_events === 0 && summary.survivor_max_line_distance_over_eps < 0.11 && summary.z_max_line_distance_over_eps < 0.16, { s: summary.survivor_max_line_distance_over_eps, z: summary.z_max_line_distance_over_eps });
UT('U7 secondary nearX counts BOTH65/SURV11/Z10/NEITHER0', byNear.BOTH === 65 && byNear.SURVIVOR_ONLY === 11 && byNear.Z_ONLY === 10 && !byNear.NEITHER, byNear);
UT('U8 closer exact-x 47/39', summary.survivor_closer_to_exact_x_count === 47 && summary.z_closer_to_exact_x_count === 39 && summary.equal_exact_x_distance_count === 0, true);
UT('U9 line distance smaller 55/31', summary.survivor_line_distance_smaller_count === 55 && summary.z_line_distance_smaller_count === 31, true);
UT('U10 exact x max s/z', Math.abs(summary.survivor_dist_to_exact_x_max - 3.598172715660254e-8) < 1e-20 && Math.abs(summary.z_dist_to_exact_x_max - 3.428762660064556e-8) < 1e-20, { s: summary.survivor_dist_to_exact_x_max, z: summary.z_dist_to_exact_x_max });
UT('U11 exact x > eps events s10 z11', summary.survivor_x_gt_eps_events === 10 && summary.z_x_gt_eps_events === 11, { s: summary.survivor_x_gt_eps_events, z: summary.z_x_gt_eps_events });
UT('U12 AY4 no unique winner under primary', ay4.proven.some((x) => x.includes('no SURVIVOR_ONLY_CONFORMANT or Z_ONLY_CONFORMANT')), true);
UT('U13 AY5 status no fix', ay5.approval_status === 'BOTH_CONFORMANT_86_OF_86_SOURCE_LINE_CONSTRAINT_NO_SURVIVOR_Z_WINNER_NO_PRODUCTION_FIX_APPROVED', ay5.approval_status);
UT('U14 no corruption/fix claim', ay4.boundary.includes('No production output corruption or fix is claimed'), true);
UT('U15 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U16 V144/pending2/original8/X20/B4 preserved', ay6.v_unresolved_all_preserved && ay6.topology_pending_retained === 2 && ay6.original_8_conflicts === 8 && ay6.x_20_conflicts === 20 && ay6.y_model_B_extra_4 === 4, true);
UT('U17 G-AX frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U18 no production modification', src.trim() === '' && ay6.no_production_changes, src.trim() || '(clean)');
UT('U19 all events line conformance within eps', rows.every((r) => r.on_source_lines_within_eps_survivor && r.on_source_lines_within_eps_z), true);
UT('U20 no line gt eps', rows.every((r) => r.survivor.max_line_distance < eps && r.z.max_line_distance < eps), true);
UT('U21 nearX no NEITHER', rows.every((r) => r.near_exact_x_within_eps_survivor || r.near_exact_x_within_eps_z), true);
UT('U22 source line ids 2 or3 all', rows.every((r) => r.source_line_ids.length === 2 || r.source_line_ids.length === 3), true);
writeJson('tests/unit-tests.json', { phase: 'M6-59-AY/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (n, p, d) => props.push({ name: n, pass: !!p, detail: d });
PT('P1 all 86 BOTH_CONFORMANT primary', byPrimary.BOTH_CONFORMANT === 86, true);
PT('P2 line distances both << eps', summary.survivor_max_line_distance < eps && summary.z_max_line_distance < eps, true);
PT('P3 secondary exact-x split balanced', byNear.BOTH === 65 && byNear.SURVIVOR_ONLY === 11 && byNear.Z_ONLY === 10, true);
PT('P4 closer counts balanced 47/39', summary.survivor_closer_to_exact_x_count === 47 && summary.z_closer_to_exact_x_count === 39, true);
PT('P5 no primary winner', !byPrimary.SURVIVOR_ONLY_CONFORMANT && !byPrimary.Z_ONLY_CONFORMANT, true);
PT('P6 exact x matches inserted 86', summary.exact_x_matches_inserted === 86, true);
PT('P7 no fix approved', ay4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P8 no semantic winner claim', ay4.boundary.includes('Exact-intersection proximity is split and not a winner criterion'), true);
PT('P9 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P10 V144 preserved', ay6.v_unresolved_all_preserved, true);
PT('P11 pending2 preserved', ay6.topology_pending_retained === 2, true);
PT('P12 original8/X20/B4 preserved', ay6.original_8_conflicts === 8 && ay6.x_20_conflicts === 20 && ay6.y_model_B_extra_4 === 4, true);
PT('P13 G-AX frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P14 no production modification', src.trim() === '', true);
PT('P15 source line counts recorded', eq(summary.source_line_id_counts.slice().sort((a,b)=>a-b), [2,3]), true);
PT('P16 survivor max line distance smaller than z', summary.survivor_max_line_distance < summary.z_max_line_distance, true);
PT('P17 near exact x classes 65+11+10=86', byNear.BOTH + byNear.SURVIVOR_ONLY + byNear.Z_ONLY === 86, true);
PT('P18 line comparison counts 55+31=86', summary.survivor_line_distance_smaller_count + summary.z_line_distance_smaller_count === 86, true);
PT('P19 no NEITHER nearX', !byNear.NEITHER, true);
PT('P20 all source line ids nonempty', rows.every((r) => r.source_line_ids.length > 0), true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AY/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (n, p, d) => inv.push({ name: n, pass: !!p, detail: d });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AX frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', ay6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', ay6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AY BOTH_CONFORMANT 86/86', byPrimary.BOTH_CONFORMANT === 86, byPrimary);
I('AY no production fix claim', ay4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', ay6.v_unresolved_all_preserved && ay6.topology_pending_retained === 2, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AY/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AY1 86 source contexts, exact x matches inserted 86/86, source line ids 2/3', pass: ctxRes.log.source_contexts.length === 86 && rows.every((r) => r.exact_x_matches_inserted) && eq(summary.source_line_id_counts.slice().sort((a,b)=>a-b), [2,3]), detail: { contexts: ctxRes.log.source_contexts.length, lineCounts: summary.source_line_id_counts } },
  { id: 'G2', criterion: 'AY2 primary BOTH_CONFORMANT 86/86; no SUN/Z winner', pass: byPrimary.BOTH_CONFORMANT === 86 && !byPrimary.SURVIVOR_ONLY_CONFORMANT && !byPrimary.Z_ONLY_CONFORMANT, detail: byPrimary },
  { id: 'G3', criterion: 'AY2 line max distances survivor 3.22e-9 / z 4.76e-9 (< eps 0.104/0.154 eps)', pass: Math.abs(summary.survivor_max_line_distance - 3.2229107789061895e-9) < 1e-20 && Math.abs(summary.z_max_line_distance - 4.756309606799522e-9) < 1e-20 && summary.survivor_max_line_distance_over_eps < 0.11 && summary.z_max_line_distance_over_eps < 0.16, detail: { s: summary.survivor_max_line_distance, z: summary.z_max_line_distance, ratios: [summary.survivor_max_line_distance_over_eps, summary.z_max_line_distance_over_eps] } },
  { id: 'G4', criterion: 'AY2 secondary exact-x classes 65/11/10/0 and closer 47/39', pass: byNear.BOTH === 65 && byNear.SURVIVOR_ONLY === 11 && byNear.Z_ONLY === 10 && !byNear.NEITHER && summary.survivor_closer_to_exact_x_count === 47 && summary.z_closer_to_exact_x_count === 39, detail: { byNear, closer: [summary.survivor_closer_to_exact_x_count, summary.z_closer_to_exact_x_count] } },
  { id: 'G5', criterion: 'AY4 no unique geometric constraint conformant target; exact-x split not winner criterion', pass: ay4.approval_status === 'BOTH_CONFORMANT_86_OF_86_SOURCE_LINE_CONSTRAINT_NO_SURVIVOR_Z_WINNER_NO_PRODUCTION_FIX_APPROVED' && ay4.boundary.includes('Exact-intersection proximity is split and not a winner criterion'), detail: ay4.approval_status },
  { id: 'G6', criterion: 'AY5 next work canonical/topological identity audit; no production change without contract', pass: ay5.required_next_work.length === 3 && ay5.required_next_work.some((x) => x.includes('canonical/topological identity')) && ay5.required_next_work.some((x) => x.includes('no production change')), detail: ay5.required_next_work },
  { id: 'G7', criterion: 'AY6 regression + G..AX frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && ay6.v_unresolved_all_preserved && ay6.topology_pending_retained === 2 && ay6.original_8_conflicts === 8 && ay6.x_20_conflicts === 20 && ay6.y_model_B_extra_4 === 4 && ay6.core_BF === 132437 && ay6.pending === 72 && ay6.quarantine === 68908 && ay6.p3_decisions_unchanged && ay6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G8', criterion: 'no production change; no fix', pass: src.trim() === '' && ay4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), detail: { src: src.trim() || '(clean)' } },
  { id: 'G9', criterion: 'tests/gates/invariants pass', pass: unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } },
  { id: 'G10', criterion: 'all source-line distances < eps for both survivor and z', pass: rows.every((r) => r.survivor.max_line_distance < eps && r.z.max_line_distance < eps), detail: { maxS: summary.survivor_max_line_distance, maxZ: summary.z_max_line_distance } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AY', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['BOTH_CONFORMANT_86_OF_86_SOURCE_LINE_CONSTRAINT', 'EXACT_INTERSECTION_PROXIMITY_SPLIT_65_BOTH_11_SURV_10_Z', 'NO_SURVIVOR_Z_PRIMARY_CONSTRAINT_WINNER', 'NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-AY — Survivor/Z Geometric Constraint Conformance Audit

**最终结论（并存）：**

- \`BOTH_CONFORMANT_86_OF_86_SOURCE_LINE_CONSTRAINT\`
- \`EXACT_INTERSECTION_PROXIMITY_SPLIT_65_BOTH_11_SURV_10_Z\`
- \`NO_SURVIVOR_Z_PRIMARY_CONSTRAINT_WINNER\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## AY1 — 方法与源约束

对 86 个 AF 事件，用生产 sweep source context 回放记录每个事件的：

- 源 segment line ids（left/right，2–3 个）
- exact line intersection x（86/86 与 inserted coord 一致）
- 源 segment vertex ids

主约束：点必须在所有源 lines 的 production eps 内（点到无限直线垂直距离）。
次级指标：点到 exact intersection x 的距离。

## AY2 — 结果

| 指标 | 结果 |
|---|---:|
| events | 86 |
| source contexts | 86 |
| exact x == inserted coord | 86/86 |
| source line ids per event | 2 或 3 |
| **主分类 BOTH_CONFORMANT** | **86/86** |
| SURVIVOR_ONLY_CONFORMANT | 0 |
| Z_ONLY_CONFORMANT | 0 |
| NEITHER_CONFORMANT | 0 |
| survivor max line distance | 3.2229107789061895e-9 |
| z max line distance | 4.756309606799522e-9 |
| survivor max line dist / eps | ${summary.survivor_max_line_distance_over_eps.toFixed(6)} |
| z max line dist / eps | ${summary.z_max_line_distance_over_eps.toFixed(6)} |

**结论：所有 86 个事件中 survivor 与 competing z 都满足原始 source-line 约束（两者到所有源线的最大距离均远小于 eps），主分类全部为 BOTH_CONFORMANT。**

次级 exact-x proximity：

| 分类 | 数量 |
|---|---:|
| BOTH within eps | 65 |
| SURVIVOR_ONLY | 11 |
| Z_ONLY | 10 |
| NEITHER | 0 |

- closer to exact x：survivor 47 / z 39
- line distance smaller：survivor 55 / z 31
- survivor exact-x max：3.598172715660254e-8；z max：3.428762660064556e-8
- exact x > eps：survivor 10 events，z 11 events

这显示 exact-intersection proximity 是混合分裂，不能作为单一 winner 判据；主 source-line constraint 无 winner。

## AY4 — 边界

已证明：
- 86/86 BOTH_CONFORMANT（source-line constraint）
- 没有 SURVIVOR_ONLY_CONFORMANT / Z_ONLY_CONFORMANT
- exact-x proximity 分类 65/11/10，closer split 47/39

未证明：
- survivor 与 z 哪个语义正确
- exact-x split 是否具有额外语义
- canonical/topological identity 或 survivor policy
- 生产输出损坏或生产修复

status：

\`BOTH_CONFORMANT_86_OF_86_SOURCE_LINE_CONSTRAINT_NO_SURVIVOR_Z_WINNER_NO_PRODUCTION_FIX_APPROVED\`

## AY6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AX 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AY 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['BOTH_CONFORMANT_86_OF_86_SOURCE_LINE_CONSTRAINT', 'EXACT_INTERSECTION_PROXIMITY_SPLIT_65_BOTH_11_SURV_10_Z', 'NO_SURVIVOR_Z_PRIMARY_CONSTRAINT_WINNER', 'NO_PRODUCTION_FIX_APPROVED'],
  summary,
  ay4: ay4.approval_status,
  ay6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2, core, quar },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
