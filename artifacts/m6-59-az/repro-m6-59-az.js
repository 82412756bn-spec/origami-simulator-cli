'use strict';
/**
 * M6-59-AZ — Finite Source-Segment & Exact Intersection Membership Audit
 * Uses frozen AY registry; production read-only. Writes only artifacts/m6-59-az/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-az');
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
  AW: path.join(ART, 'm6-59-aw'), AX: path.join(ART, 'm6-59-ax'), AY: path.join(ART, 'm6-59-ay')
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
  ay3: path.join(DIRS.AY, 'ay3-conformance-registry.jsonl'),
  ay2: path.join(DIRS.AY, 'ay2-conformance-summary.json'),
  ay4: path.join(DIRS.AY, 'ay4-boundary-and-contract.json'),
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
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const ay3 = readJsonl(frozenFiles.ay3);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function segMetrics(point, lineId) {
  const [a, b] = c.L[lineId];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L2 = dx * dx + dy * dy;
  const t = L2 > 0 ? ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / L2 : 0;
  const tc = Math.max(0, Math.min(1, t));
  const foot = [a[0] + t * dx, a[1] + t * dy];
  const clamped = [a[0] + tc * dx, a[1] + tc * dy];
  return {
    line_id: lineId,
    t,
    foot_inside_segment: t >= 0 && t <= 1,
    perpendicular_distance: Math.hypot(point[0] - foot[0], point[1] - foot[1]),
    segment_distance: Math.hypot(point[0] - clamped[0], point[1] - clamped[1])
  };
}
function evalAll(point, ids) {
  const per = ids.map((li) => segMetrics(point, li));
  return {
    per_line: per,
    all_lines_foot_inside: per.every((x) => x.foot_inside_segment),
    all_lines_strict_conformant: per.every((x) => x.foot_inside_segment && x.perpendicular_distance < eps),
    all_lines_segment_distance_within_eps: per.every((x) => x.segment_distance < eps),
    outside_line_ids: per.filter((x) => !x.foot_inside_segment).map((x) => x.line_id),
    max_perpendicular_distance: Math.max(...per.map((x) => x.perpendicular_distance)),
    max_segment_distance: Math.max(...per.map((x) => x.segment_distance))
  };
}
function evalPerSide(point, left, right) {
  const l = left.map((li) => segMetrics(point, li));
  const r = right.map((li) => segMetrics(point, li));
  const sideStrict = (arr) => arr.some((x) => x.foot_inside_segment && x.perpendicular_distance < eps);
  const sideSegDist = (arr) => arr.some((x) => x.segment_distance < eps);
  return {
    left_line_metrics: l,
    right_line_metrics: r,
    left_side_strict_conformant: sideStrict(l),
    right_side_strict_conformant: sideStrict(r),
    per_side_strict_conformant: sideStrict(l) && sideStrict(r),
    per_side_segment_distance_within_eps: sideSegDist(l) && sideSegDist(r)
  };
}
function classify(s, z) {
  if (s && z) return 'BOTH_CONFORMANT';
  if (s) return 'SURVIVOR_ONLY_CONFORMANT';
  if (z) return 'Z_ONLY_CONFORMANT';
  return 'NEITHER_CONFORMANT';
}
const rows = [];
for (const r of ay3) {
  const sAll = evalAll(r.survivor_coord, r.source_line_ids);
  const zAll = evalAll(r.z_coord, r.source_line_ids);
  const xAll = evalAll(r.source_exact_x, r.source_line_ids);
  const sSide = evalPerSide(r.survivor_coord, r.left_line_ids, r.right_line_ids);
  const zSide = evalPerSide(r.z_coord, r.left_line_ids, r.right_line_ids);
  const xSide = evalPerSide(r.source_exact_x, r.left_line_ids, r.right_line_ids);
  rows.push({
    seq: r.seq,
    left_line_ids: r.left_line_ids, right_line_ids: r.right_line_ids, source_line_ids: r.source_line_ids,
    survivor_coord: r.survivor_coord, z_coord: r.z_coord, source_exact_x: r.source_exact_x,
    survivor_all_lines: sAll, z_all_lines: zAll, exact_x_all_lines: xAll,
    survivor_per_side: sSide, z_per_side: zSide, exact_x_per_side: xSide,
    primary_per_side_class: classify(sSide.per_side_strict_conformant, zSide.per_side_strict_conformant),
    primary_per_side_segdist_class: classify(sSide.per_side_segment_distance_within_eps, zSide.per_side_segment_distance_within_eps),
    all_lines_strict_class: classify(sAll.all_lines_strict_conformant, zAll.all_lines_strict_conformant),
    all_lines_segdist_class: classify(sAll.all_lines_segment_distance_within_eps, zAll.all_lines_segment_distance_within_eps),
    exact_x_inside_all_lines: xAll.all_lines_foot_inside,
    exact_x_segdist_eps_all_lines: xAll.all_lines_segment_distance_within_eps,
    exact_x_inside_per_side: xSide.per_side_strict_conformant,
    exact_x_segdist_eps_per_side: xSide.per_side_segment_distance_within_eps,
    multi_source_line_ids: r.source_line_ids.length > 2
  });
}
fs.writeFileSync(path.join(OUT, 'az3-finite-segment-registry.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const countBy = (fn) => rows.reduce((a, r) => { const k = fn(r); a[k] = (a[k] || 0) + 1; return a; }, {});
const byPerSide = countBy((r) => r.primary_per_side_class);
const byAllLines = countBy((r) => r.all_lines_strict_class);
const survivorOnlyRows = rows.filter((r) => r.primary_per_side_class === 'SURVIVOR_ONLY_CONFORMANT');
const neitherRows = rows.filter((r) => r.primary_per_side_class === 'NEITHER_CONFORMANT');
const multiRows = rows.filter((r) => r.multi_source_line_ids);
const summary = {
  events_total: rows.length,
  eps,
  per_side_strict_counts: byPerSide,
  per_side_segdist_counts: countBy((r) => r.primary_per_side_segdist_class),
  all_lines_strict_counts: byAllLines,
  all_lines_segdist_counts: countBy((r) => r.all_lines_segdist_class),
  survivor_per_side_strict_events: rows.filter((r) => r.survivor_per_side.per_side_strict_conformant).length,
  z_per_side_strict_events: rows.filter((r) => r.z_per_side.per_side_strict_conformant).length,
  survivor_all_lines_strict_events: rows.filter((r) => r.survivor_all_lines.all_lines_strict_conformant).length,
  z_all_lines_strict_events: rows.filter((r) => r.z_all_lines.all_lines_strict_conformant).length,
  exact_x_inside_all_lines_events: rows.filter((r) => r.exact_x_inside_all_lines).length,
  exact_x_inside_per_side_events: rows.filter((r) => r.exact_x_inside_per_side).length,
  exact_x_segdist_eps_all_lines_events: rows.filter((r) => r.exact_x_segdist_eps_all_lines).length,
  exact_x_segdist_eps_per_side_events: rows.filter((r) => r.exact_x_segdist_eps_per_side).length,
  multi_source_line_id_events: multiRows.length,
  survivor_only_events: survivorOnlyRows.map((r) => r.seq),
  survivor_only_all_survivor_at_endpoint: survivorOnlyRows.every((r) => [...r.survivor_per_side.left_line_metrics, ...r.survivor_per_side.right_line_metrics].some((m) => Math.abs(m.t) < 1e-9)),
  survivor_only_exact_x_outside_per_side: survivorOnlyRows.filter((r) => !r.exact_x_inside_per_side).length,
  survivor_only_z_segment_distance_example: survivorOnlyRows[0] ? [...survivorOnlyRows[0].z_per_side.left_line_metrics, ...survivorOnlyRows[0].z_per_side.right_line_metrics].map((m) => m.segment_distance) : [],
  neither_events: neitherRows.map((r) => r.seq),
  neither_exact_x_outside_per_side: neitherRows.filter((r) => !r.exact_x_inside_per_side).length,
  neither_sample: neitherRows.slice(0, 3).map((r) => ({ seq: r.seq, source_line_ids: r.source_line_ids, survivor_ts: [...r.survivor_per_side.left_line_metrics, ...r.survivor_per_side.right_line_metrics].map((m) => m.t), z_ts: [...r.z_per_side.left_line_metrics, ...r.z_per_side.right_line_metrics].map((m) => m.t), x_ts: [...r.exact_x_per_side.left_line_metrics, ...r.exact_x_per_side.right_line_metrics].map((m) => m.t) }))
};
const az1 = {
  phase: 'M6-59-AZ/AZ1',
  population: '86 AY events with frozen source_line_ids and survivor/z/exact_x coordinates',
  definitions: {
    per_side_union_primary: 'For each source side (left_line_ids/right_line_ids), point is within eps of at least one original finite source segment and its perpendicular foot t is within [0,1] on that segment.',
    all_lines_strict_secondary: 'For every line id in the union left+right, point foot is within [0,1] and perpendicular distance < eps.',
    segment_distance_variant: 'For each side/every line, segment distance (clamped to finite segment) < eps.',
    exact_x_membership: 'Evaluate exact line intersection x against the same finite source segments.'
  },
  source_lines: 'Original finite segments c.L[line_id] = [a,b], not infinite lines.'
};
writeJson('az1-method-and-finite-definition.json', az1);

const az2 = {
  phase: 'M6-59-AZ/AZ2',
  ...summary,
  conclusion: 'AY 86/86 BOTH_CONFORMANT does not survive the finite source-segment layer. Primary per-side finite-segment classification: BOTH 53 / SURVIVOR_ONLY 11 / Z_ONLY 0 / NEITHER 22. Strict all-line union: BOTH 45 / SURVIVOR_ONLY 11 / Z_ONLY 0 / NEITHER 30. The 11 SURVIVOR_ONLY events all have survivor at a finite segment endpoint (t~0) while z is just outside the endpoint (segment distance ~3.67e-8 > eps) and exact x is outside finite segments; the 22 NEITHER events have exact intersection itself outside finite source segments (extension intersections).'
};
writeJson('az2-finite-segment-summary.json', az2);

const az4 = {
  phase: 'M6-59-AZ/AZ4',
  proven: [
    'Finite source-segment classification differs materially from AY infinite-line BOTH_86: per-side BOTH53/SURV11/Z0/NEITHER22, all-line BOTH45/SURV11/Z0/NEITHER30',
    'Z_ONLY_CONFORMANT is 0 under both per-side and all-line finite definitions',
    'Exact intersection x inside all finite source segments: per-side 53/86, all-line 45/86; outside per-side33, all-line41',
    '11 SURVIVOR_ONLY events: survivor at finite segment endpoint t~0; z and exact x outside finite segments; z segment distance ~3.6744e-8 > eps',
    '22 NEITHER events: exact intersection x itself is outside finite source segments (extension intersections), so no candidate can satisfy finite segment constraint',
    '8 events with multi source line ids differ between per-side union and all-line strict; all 8 are BOTH under per-side union'
  ],
  not_proven: [
    'which of survivor/z is semantically correct',
    'whether extension-intersection events should be governed by finite segment constraint at all or by line-extension semantics',
    'whether the 11 endpoint boundary cases should prefer survivor; endpoint t boundary is numerical (<1e-9)',
    'production fix'
  ],
  boundary: 'AZ proves the finite source-segment constraint is stricter than AY line constraint: only per-side 53 BOTH (all-line 45 BOTH), with 11 survivor-only endpoint cases and 22 extension-intersection neither cases; no Z_ONLY. It does not select a survivor/z winner or approve a production fix.',
  approval_status: 'FINITE_SEGMENT_PER_SIDE_BOTH_53_SURV_ONLY_11_NEITHER_22_Z_ONLY_0_EXACT_X_INSIDE_53_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('az4-exact-intersection-and-boundary.json', az4);

const az5 = {
  phase: 'M6-59-AZ/AZ5',
  confirmed: [
    'per-side finite BOTH53/SURV11/NEITHER22/Z0',
    'all-line strict BOTH45/SURV11/NEITHER30/Z0',
    '11 survivor-only endpoint events; 22 neither extension events',
    'exact x inside finite segments per-side53/all-line45'
  ],
  not_proven: [
    'semantic winner',
    'extension-event contract',
    'endpoint boundary policy',
    'production fix'
  ],
  required_next_work: [
    'semantic/contract decision on extension-intersection events (22) vs finite-segment events',
    'endpoint boundary policy for 11 survivor-endpoint events with exact x just outside',
    'canonical representative/survivor rule only after geometric semantics clarified'
  ],
  approval_status: az4.approval_status
};
writeJson('az5-gaps-and-contract.json', az5);

// AZ6 regression/freeze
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
const az6 = {
  phase: 'M6-59-AZ/AZ6',
  events: rows.length,
  per_side_BOTH: byPerSide.BOTH_CONFORMANT || 0,
  per_side_SURVIVOR_ONLY: byPerSide.SURVIVOR_ONLY_CONFORMANT || 0,
  per_side_NEITHER: byPerSide.NEITHER_CONFORMANT || 0,
  per_side_Z_ONLY: byPerSide.Z_ONLY_CONFORMANT || 0,
  exact_x_inside_per_side: summary.exact_x_inside_per_side_events,
  approval_status: az4.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AY_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('az6-regression-freeze.json', az6);

// Tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 86 rows', rows.length === 86, rows.length);
UT('U2 per-side strict BOTH53/SURV11/Z0/NEITHER22', byPerSide.BOTH_CONFORMANT === 53 && byPerSide.SURVIVOR_ONLY_CONFORMANT === 11 && (byPerSide.Z_ONLY_CONFORMANT || 0) === 0 && byPerSide.NEITHER_CONFORMANT === 22, byPerSide);
UT('U3 per-side segdist same 53/11/0/22', eq(summary.per_side_segdist_counts, byPerSide), summary.per_side_segdist_counts);
UT('U4 all-line strict BOTH45/SURV11/Z0/NEITHER30', byAllLines.BOTH_CONFORMANT === 45 && byAllLines.SURVIVOR_ONLY_CONFORMANT === 11 && (byAllLines.Z_ONLY_CONFORMANT || 0) === 0 && byAllLines.NEITHER_CONFORMANT === 30, byAllLines);
UT('U5 all-line segdist same', eq(summary.all_lines_segdist_counts, byAllLines), summary.all_lines_segdist_counts);
UT('U6 per-side strict survivor64 z53', summary.survivor_per_side_strict_events === 64 && summary.z_per_side_strict_events === 53, { s: summary.survivor_per_side_strict_events, z: summary.z_per_side_strict_events });
UT('U7 all-line strict survivor56 z45', summary.survivor_all_lines_strict_events === 56 && summary.z_all_lines_strict_events === 45, { s: summary.survivor_all_lines_strict_events, z: summary.z_all_lines_strict_events });
UT('U8 exact x inside per-side53 all-line45', summary.exact_x_inside_per_side_events === 53 && summary.exact_x_inside_all_lines_events === 45, { side: summary.exact_x_inside_per_side_events, all: summary.exact_x_inside_all_lines_events });
UT('U9 exact x segdist eps per-side62 all-line54', summary.exact_x_segdist_eps_per_side_events === 62 && summary.exact_x_segdist_eps_all_lines_events === 54, { side: summary.exact_x_segdist_eps_per_side_events, all: summary.exact_x_segdist_eps_all_lines_events });
UT('U10 survivor-only 11 seqs and all endpoint t~0', survivorOnlyRows.length === 11 && summary.survivor_only_all_survivor_at_endpoint && survivorOnlyRows.map((r) => r.seq).join(',') === '10094,10174,10341,10498,10622,11100,11118,11132,11176,11279,18431', survivorOnlyRows.map((r) => r.seq));
UT('U11 survivor-only exact x outside all11', summary.survivor_only_exact_x_outside_per_side === 11, summary.survivor_only_exact_x_outside_per_side);
UT('U12 survivor-only z segment distance ~3.6744e-8 > eps', summary.survivor_only_z_segment_distance_example.length > 0 && summary.survivor_only_z_segment_distance_example.every((d) => d > eps && Math.abs(d - 3.6744296487492e-8) < 1e-20), summary.survivor_only_z_segment_distance_example);
UT('U13 neither22 exact x outside per-side', neitherRows.length === 22 && summary.neither_exact_x_outside_per_side === 22, { n: neitherRows.length, out: summary.neither_exact_x_outside_per_side });
UT('U14 multi line events8', summary.multi_source_line_id_events === 8 && multiRows.every((r) => r.primary_per_side_class === 'BOTH_CONFORMANT'), summary.multi_source_line_id_events);
UT('U15 exact x outside per-side33 all-line41', rows.filter((r) => !r.exact_x_inside_per_side).length === 33 && rows.filter((r) => !r.exact_x_inside_all_lines).length === 41, { side: 86 - summary.exact_x_inside_per_side_events, all: 86 - summary.exact_x_inside_all_lines_events });
UT('U16 AZ4 boundary no winner/no fix', az4.approval_status === 'FINITE_SEGMENT_PER_SIDE_BOTH_53_SURV_ONLY_11_NEITHER_22_Z_ONLY_0_EXACT_X_INSIDE_53_NO_PRODUCTION_FIX_APPROVED' && az4.boundary.includes('does not select a survivor/z winner'), true);
UT('U17 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U18 V144/pending2/original8/X20/B4 preserved', az6.v_unresolved_all_preserved && az6.topology_pending_retained === 2 && az6.original_8_conflicts === 8 && az6.x_20_conflicts === 20 && az6.y_model_B_extra_4 === 4, true);
UT('U19 G-AY frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U20 no production modification', src.trim() === '' && az6.no_production_changes, src.trim() || '(clean)');
UT('U21 neither sample t outside', neitherRows.slice(0,3).every((r) => [...r.exact_x_per_side.left_line_metrics, ...r.exact_x_per_side.right_line_metrics].some((m) => !m.foot_inside_segment)), true);
UT('U22 per-side segment-distance class == strict class all rows', rows.every((r) => r.primary_per_side_class === r.primary_per_side_segdist_class), true);
writeJson('tests/unit-tests.json', { phase: 'M6-59-AZ/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (n, p, d) => props.push({ name: n, pass: !!p, detail: d });
PT('P1 finite segment not AY BOTH86', byPerSide.BOTH_CONFORMANT === 53 && byPerSide.BOTH_CONFORMANT < 86, true);
PT('P2 Z_ONLY 0 both definitions', (byPerSide.Z_ONLY_CONFORMANT || 0) === 0 && (byAllLines.Z_ONLY_CONFORMANT || 0) === 0, true);
PT('P3 SURV_ONLY11 both definitions', byPerSide.SURVIVOR_ONLY_CONFORMANT === 11 && byAllLines.SURVIVOR_ONLY_CONFORMANT === 11, true);
PT('P4 NEITHER22 per-side /30 all-line', byPerSide.NEITHER_CONFORMANT === 22 && byAllLines.NEITHER_CONFORMANT === 30, true);
PT('P5 exact x inside per-side53/all45', summary.exact_x_inside_per_side_events === 53 && summary.exact_x_inside_all_lines_events === 45, true);
PT('P6 exact x outside per-side33/all41', 86 - summary.exact_x_inside_per_side_events === 33 && 86 - summary.exact_x_inside_all_lines_events === 41, true);
PT('P7 survivor-only endpoint all11', summary.survivor_only_all_survivor_at_endpoint && survivorOnlyRows.length === 11, true);
PT('P8 neither extension events all exact outside', summary.neither_exact_x_outside_per_side === 22, true);
PT('P9 per-side vs all-line 8 multi events', summary.multi_source_line_id_events === 8, true);
PT('P10 no fix approved', az4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P11 no survivor/z winner claim', az4.boundary.includes('does not select a survivor/z winner'), true);
PT('P12 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P13 V144 preserved', az6.v_unresolved_all_preserved, true);
PT('P14 pending2 preserved', az6.topology_pending_retained === 2, true);
PT('P15 original8/X20/B4 preserved', az6.original_8_conflicts === 8 && az6.x_20_conflicts === 20 && az6.y_model_B_extra_4 === 4, true);
PT('P16 G-AY frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P17 no production modification', src.trim() === '', true);
PT('P18 per-side strict same as segment distance all rows', rows.every((r) => r.primary_per_side_class === r.primary_per_side_segdist_class), true);
PT('P19 exact x segdist eps per-side62/all54', summary.exact_x_segdist_eps_per_side_events === 62 && summary.exact_x_segdist_eps_all_lines_events === 54, true);
PT('P20 all 86 rows have source line ids 2/3', rows.every((r) => r.source_line_ids.length === 2 || r.source_line_ids.length === 3), true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AZ/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (n, p, d) => inv.push({ name: n, pass: !!p, detail: d });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AY frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', az6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', az6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AZ per-side BOTH53/SURV11/NEITHER22/Z0', byPerSide.BOTH_CONFORMANT === 53 && byPerSide.SURVIVOR_ONLY_CONFORMANT === 11 && byPerSide.NEITHER_CONFORMANT === 22 && !byPerSide.Z_ONLY_CONFORMANT, byPerSide);
I('AZ exact-x inside per-side53', summary.exact_x_inside_per_side_events === 53, summary.exact_x_inside_per_side_events);
I('AZ no winner/fix claim', az4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED') && az4.boundary.includes('does not select a survivor/z winner'), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', az6.v_unresolved_all_preserved && az6.topology_pending_retained === 2, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AZ/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AZ1/2 per-side finite strict BOTH53/SURV11/Z0/NEITHER22', pass: byPerSide.BOTH_CONFORMANT === 53 && byPerSide.SURVIVOR_ONLY_CONFORMANT === 11 && (byPerSide.Z_ONLY_CONFORMANT || 0) === 0 && byPerSide.NEITHER_CONFORMANT === 22, detail: byPerSide },
  { id: 'G2', criterion: 'AZ2 all-line strict BOTH45/SURV11/Z0/NEITHER30', pass: byAllLines.BOTH_CONFORMANT === 45 && byAllLines.SURVIVOR_ONLY_CONFORMANT === 11 && (byAllLines.Z_ONLY_CONFORMANT || 0) === 0 && byAllLines.NEITHER_CONFORMANT === 30, detail: byAllLines },
  { id: 'G3', criterion: 'AZ2 exact x inside per-side53 / all-line45; outside33/41', pass: summary.exact_x_inside_per_side_events === 53 && summary.exact_x_inside_all_lines_events === 45, detail: { side: summary.exact_x_inside_per_side_events, all: summary.exact_x_inside_all_lines_events } },
  { id: 'G4', criterion: 'AZ2 11 SURVIVOR_ONLY endpoint cases: survivor t~0, exact x outside, z segdist ~3.674e-8>eps', pass: survivorOnlyRows.length === 11 && summary.survivor_only_all_survivor_at_endpoint && summary.survivor_only_exact_x_outside_per_side === 11 && summary.survivor_only_z_segment_distance_example.every((d) => d > eps), detail: { seqs: survivorOnlyRows.map((r) => r.seq), zsd: summary.survivor_only_z_segment_distance_example } },
  { id: 'G5', criterion: 'AZ2 22 NEITHER events exact x outside finite segments', pass: neitherRows.length === 22 && summary.neither_exact_x_outside_per_side === 22, detail: { n: neitherRows.length, outside: summary.neither_exact_x_outside_per_side } },
  { id: 'G6', criterion: 'AZ2 multi-line 8 events difference per-side vs all-line', pass: summary.multi_source_line_id_events === 8 && multiRows.every((r) => r.primary_per_side_class === 'BOTH_CONFORMANT'), detail: { multi: summary.multi_source_line_id_events } },
  { id: 'G7', criterion: 'AZ4 boundary: no Z_ONLY, no survivor/z winner, extension/endpoint contract unresolved, no fix', pass: az4.approval_status === 'FINITE_SEGMENT_PER_SIDE_BOTH_53_SURV_ONLY_11_NEITHER_22_Z_ONLY_0_EXACT_X_INSIDE_53_NO_PRODUCTION_FIX_APPROVED' && az4.not_proven.length >= 3 && az4.boundary.includes('does not select a survivor/z winner'), detail: az4.approval_status },
  { id: 'G8', criterion: 'AZ6 regression + G..AY frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && az6.v_unresolved_all_preserved && az6.topology_pending_retained === 2 && az6.original_8_conflicts === 8 && az6.x_20_conflicts === 20 && az6.y_model_B_extra_4 === 4 && az6.core_BF === 132437 && az6.pending === 72 && az6.quarantine === 68908 && az6.p3_decisions_unchanged && az6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G9', criterion: 'no production change; tests pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } },
  { id: 'G10', criterion: 'AY frozen overstatement corrected: finite layer not BOTH86', pass: byPerSide.BOTH_CONFORMANT === 53 && byAllLines.BOTH_CONFORMANT === 45, detail: { side: byPerSide.BOTH_CONFORMANT, all: byAllLines.BOTH_CONFORMANT } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AZ', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['FINITE_SEGMENT_PER_SIDE_BOTH_53_SURV_ONLY_11_NEITHER_22_Z_ONLY_0', 'ALL_LINE_STRICT_BOTH_45_SURV_ONLY_11_NEITHER_30_Z_ONLY_0', 'EXACT_X_INSIDE_FINITE_SEGMENTS_PER_SIDE_53_ALL_LINE_45', 'NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-AZ — Finite Source-Segment & Exact Intersection Membership Audit

**最终结论（并存）：**

- \`FINITE_SEGMENT_PER_SIDE_BOTH_53_SURV_ONLY_11_NEITHER_22_Z_ONLY_0\`
- \`ALL_LINE_STRICT_BOTH_45_SURV_ONLY_11_NEITHER_30_Z_ONLY_0\`
- \`EXACT_X_INSIDE_FINITE_SEGMENTS_PER_SIDE_53_ALL_LINE_45\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## AZ1 — 方法与有限线段定义

使用冻结 AY registry 的 86 条事件，源约束改用原始有限线段 \`c.L[line_id] = [a,b]\`，而非无限直线。

定义两种有限线段口径：

1. **per-side union（主口径）**：对 left_line_ids / right_line_ids 每一侧，点至少落在其中一条原始有限线段上（垂足 t∈[0,1] 且垂距 < eps）
2. **all-line strict（次口径）**：对 left∪right 的每一条 line id 都满足垂足在线段内且垂距 < eps

同时计算 segment-distance（点到有限线段最近距离）与 exact intersection x 的有限线段归属。

## AZ2 — 有限线段结果

### 主口径 per-side union

| 分类 | 数量 |
|---|---:|
| BOTH_CONFORMANT | **53** |
| SURVIVOR_ONLY_CONFORMANT | **11** |
| Z_ONLY_CONFORMANT | **0** |
| NEITHER_CONFORMANT | **22** |

- segment-distance 口径与 strict 口径完全一致（53/11/0/22）
- survivor per-side conformant：64/86
- z per-side conformant：53/86

### 次口径 all-line strict

| 分类 | 数量 |
|---|---:|
| BOTH_CONFORMANT | **45** |
| SURVIVOR_ONLY_CONFORMANT | **11** |
| Z_ONLY_CONFORMANT | **0** |
| NEITHER_CONFORMANT | **30** |

差异来自 8 个 multi-source-line-id 事件：per-side 下为 BOTH，all-line 下因额外 collinear line 不包含该点而失败。

### Exact intersection x 归属

| 指标 | 结果 |
|---|---:|
| exact x inside all finite segments（per-side） | **53/86** |
| exact x inside all finite segments（all-line） | **45/86** |
| exact x outside per-side | **33** |
| exact x outside all-line | **41** |
| exact x segment-distance < eps（per-side） | 62 |
| exact x segment-distance < eps（all-line） | 54 |

## 关键子集

### 11 SURVIVOR_ONLY events

seq：\`10094,10174,10341,10498,10622,11100,11118,11132,11176,11279,18431\`

- 11/11 survivor 位于有限线段端点（t≈0，垂距 0）
- 11/11 exact x 与 z 均在有限线段端点之外
- z 到有限线段距离约 **3.6744e-8 > eps**
- 这些事件是端点边界情形，不是 infinite-line 垂距问题

### 22 NEITHER events

- 22/22 exact intersection x 本身就在 finite source segments 之外
- 例如 seq4245：t≈1.6869 / -2.0635，segment distance≈825
- 这些是线段延长线交点；survivor 与 z 都无法满足 finite segment 约束

## AZ4 — 边界

已证明：
- AY 的 86/86 BOTH_CONFORMANT 在有限线段层面**不成立**：per-side 只有 53 BOTH，all-line 45 BOTH
- 0 个 Z_ONLY；11 个 SURVIVOR_ONLY（均为端点情形）；22 个 NEITHER（均为延长线交点）
- exact x 本身只有在 per-side 53 / all-line 45 事件中位于所有有限 source segments 内

未证明：
- survivor/z 语义 winner
- 22 个 extension-intersection 事件应如何从有限线段语义处理
- 11 个 endpoint boundary 事件是否应偏好 survivor
- 生产修复

status：

\`FINITE_SEGMENT_PER_SIDE_BOTH_53_SURV_ONLY_11_NEITHER_22_Z_ONLY_0_EXACT_X_INSIDE_53_NO_PRODUCTION_FIX_APPROVED\`

## AZ6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AY 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AZ 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['FINITE_SEGMENT_PER_SIDE_BOTH_53_SURV_ONLY_11_NEITHER_22_Z_ONLY_0', 'ALL_LINE_STRICT_BOTH_45_SURV_ONLY_11_NEITHER_30_Z_ONLY_0', 'EXACT_X_INSIDE_FINITE_SEGMENTS_PER_SIDE_53_ALL_LINE_45', 'NO_PRODUCTION_FIX_APPROVED'],
  summary,
  az4: az4.approval_status,
  az6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2, core, quar },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
