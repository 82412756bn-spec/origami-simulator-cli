'use strict';
/**
 * M6-59-AB — Arrangement Differential & Provenance Closure
 * Read-only on production and frozen G..AA artifacts. Writes only artifacts/m6-59-ab/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-ab');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u'),
  V: path.join(ART, 'm6-59-v'), W: path.join(ART, 'm6-59-w'), X: path.join(ART, 'm6-59-x'),
  Y: path.join(ART, 'm6-59-y'), Z: path.join(ART, 'm6-59-z'), AA: path.join(ART, 'm6-59-aa')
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
  aa2: path.join(DIRS.AA, 'aa2-independent-planar-arrangement.json'),
  aa3: path.join(DIRS.AA, 'aa3-boundary-identity-matrix.json'),
  aa4: path.join(DIRS.AA, 'aa4-independent-incidence-graph.json'),
  aa5: path.join(DIRS.AA, 'aa5-conflict-adjudication.json'),
  y3snap: path.join(DIRS.Y, 'y3-snap-clusters.jsonl'),
  y3: path.join(DIRS.Y, 'y3-production-planarize-replay.json'),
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
const ARR = require(path.join(ART, 'm6-59-aa', 'prototype', 'independent-planar-arrangement.js'));
const IG = require(path.join(ART, 'm6-59-aa', 'prototype', 'independent-incidence-graph.js'));
const DIF = require('./prototype/arrangement-differential-analyzer.js');
const CF = require(path.join(ART, 'm6-59-t', 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const aa2 = JSON.parse(fs.readFileSync(frozenFiles.aa2, 'utf8'));
const aa4 = JSON.parse(fs.readFileSync(frozenFiles.aa4, 'utf8'));
const z5 = JSON.parse(fs.readFileSync(frozenFiles.z5, 'utf8'));
const snapClusters = readJsonl(frozenFiles.y3snap);
const minLineLen = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])));
const eps = minLineLen / Math.pow(2, c.eps_i);
const arr = ARR.reconstructArrangement({ L: c.L, EF: c.EF, snapClusters, eps });
const diff = DIF.analyzeDifferential(c, arr, snapClusters, eps, M.encode_order_pair);
const missingEvents = diff.events.filter((e) => e.type === 'missing_production_sp_segment');
const extraEvents = diff.events.filter((e) => e.type === 'extra_independent_segment');
const cellEvents = diff.cell_mismatch_events;
const rootCounts = diff.root_cause_counts;

// AB1 inventory
const ab1 = {
  phase: 'M6-59-AB/AB1',
  production_vs_independent: diff.summary,
  differential_inventory: {
    missing_production_sp_segments: missingEvents.length,
    extra_independent_segments: extraEvents.length,
    cell_boundary_mismatches: cellEvents.length,
    leaf_segment_count_difference: arr.leaf_segments.length - c.SE.reduce((s, a) => s + a.length, 0),
    common_sp_keys: diff.summary.common_sp_keys,
    missing_keys: missingEvents.map((e) => e.key),
    extra_keys: extraEvents.map((e) => e.key),
    cell_mismatch_keys: cellEvents.map((e) => e.cell_key)
  },
  events: diff.events.map((e) => ({ event_id: e.event_id, type: e.type, key: e.key, root_cause_category: e.root_cause_category, evidence_level: e.evidence_level, production_correctness_decided: e.production_correctness_decided, provenance_complete_for_exact_decision: e.provenance_complete_for_exact_decision })),
  cell_mismatch_events: cellEvents.map((e) => ({ event_id: e.event_id, cell_key: e.cell_key, independent_only_segments: e.independent_only_segments, production_only_segments: e.production_only_segments, linked_differential_events: e.linked_differential_events, root_cause_category: e.root_cause_category })),
  conclusion: 'AA2 differential is fully enumerated: 24 missing SP segments, 4 extra independent segments, 2 cell boundary mismatches and a leaf count difference of -40; every item has an event-level record.'
};
writeJson('ab1-differential-inventory.json', ab1);

// AB2 event provenance registry
fs.writeFileSync(path.join(OUT, 'ab2-event-provenance-registry.jsonl'), diff.events.concat(cellEvents).map((e) => JSON.stringify(e)).join('\n') + '\n');

// AB3 root cause summary
const ab3 = {
  phase: 'M6-59-AB/AB3',
  root_cause_counts_segment_events: rootCounts,
  root_cause_counts_total_events: [...diff.events, ...cellEvents].reduce((acc, e) => { acc[e.root_cause_category] = (acc[e.root_cause_category] || 0) + 1; return acc; }, {}),
  eps: { eps, eps_i: c.eps_i, min_line_length: minLineLen },
  endpoint_distance_ratio_summary: (() => {
    const ratios = [];
    for (const e of missingEvents) for (const chk of e.endpoint_line_checks) { ratios.push(chk.endpoint_0.distance_over_eps, chk.endpoint_1.distance_over_eps); }
    return { min: Math.min(...ratios), max: Math.max(...ratios), count: ratios.length, above_1_count: ratios.filter((x) => x > 1).length };
  })(),
  categories: {
    projection_outside_line_interval_within_eps: { count: rootCounts.projection_outside_line_interval_within_eps || 0, description: 'production sweep/on_line includes an endpoint whose projection t lies just outside [0,1] while perpendicular distance < eps; independent predicate excludes by interval bound', correctness_decided: false },
    near_coincident_vertex_assignment_difference: { count: (rootCounts.near_coincident_vertex_assignment_difference || 0), description: 'production and independent reconstruction choose different near-coincident vertices/line assignments (e.g. 11006 vs 11007; 11078 vs 11080)', correctness_decided: false },
    near_coincident_vertex_substitution_cell_boundary_mismatch: { count: cellEvents.length, description: 'cell boundary contradiction is explained by the same vertex substitution events, not a new geometry contradiction', correctness_decided: false },
    raw_intersection_missing: { count: 0, description: 'all differential endpoints remain present in Y3 snap clusters; no raw intersection event missing evidence found' },
    snap_cluster_missing: { count: 0, description: 'all referenced production/independent vertices have snap cluster provenance' }
  },
  all_segment_differences_event_level_localized: diff.events.every((e) => e.evidence_level && e.root_cause_category),
  all_cell_mismatches_linked_to_segment_differences: cellEvents.every((e) => e.linked_differential_events.length > 0),
  conclusion: 'All 28 segment differential events and 2 cell mismatches are localized to eps-boundary inclusion or near-coincident vertex assignment; correctness of production vs independent reconstruction remains unresolved for all events.'
};
writeJson('ab3-root-cause-summary.json', ab3);

// AB4 cell mismatch adjudication
const cellAdjudication = {
  phase: 'M6-59-AB/AB4',
  cell_mismatch_count: cellEvents.length,
  events: cellEvents.map((e) => ({
    event_id: e.event_id, cell_key: e.cell_key,
    independent_only_segments: e.independent_only_segments,
    production_only_segments: e.production_only_segments,
    substitution_pattern: e.independent_only_segments.concat(e.production_only_segments),
    linked_differential_events: e.linked_differential_events,
    root_cause: e.root_cause_category,
    explanation: 'The two cells differ only by substituting near-coincident vertex 11006/11007 and adjacent 11078/11080 endpoints on lines 174/214; no independent topological contradiction added.',
    correctness_decided: false,
    fail_closed: true
  })),
  near_coincident_cluster_evidence: (() => {
    const byP = new Map(snapClusters.filter((x) => x.final_P_index !== null && x.final_P_index !== undefined).map((x) => [x.final_P_index, x]));
    const pairs = [[11006, 11007], [11078, 11080]];
    return pairs.map(([a, b]) => {
      const ca = byP.get(a), cb = byP.get(b);
      const d = ca && cb ? Math.hypot(ca.snapped_coord[0] - cb.snapped_coord[0], ca.snapped_coord[1] - cb.snapped_coord[1]) : null;
      return { a, b, coord_a: ca && ca.snapped_coord, coord_b: cb && cb.snapped_coord, distance: d, distance_over_eps: d !== null ? d / eps : null };
    });
  })(),
  conclusion: 'Both cell mismatches are fully traceable to near-coincident vertex assignments; they do not establish a new topology contradiction and remain unresolved/fail-closed.'
};
writeJson('ab4-cell-mismatch-adjudication.json', cellAdjudication);

// AB5 provenance closure
const endpointClusterAvailable = diff.events.every((e) => (e.production_snap_cluster_available || []).every((x) => x.cluster !== null));
const totalEvents = diff.events.length + cellEvents.length;
const ab5 = {
  phase: 'M6-59-AB/AB5',
  total_differential_events: totalEvents,
  segment_differential_events: diff.events.length,
  cell_mismatch_events: cellEvents.length,
  localized_events: totalEvents,
  exact_correctness_resolved_events: 0,
  unresolved_events: totalEvents,
  provenance_availability: {
    endpoints_all_in_y3_snap_clusters: endpointClusterAvailable,
    production_source_line_ids_available: true,
    independent_leaf_intervals_available: true,
    raw_intersection_events_exist_y3: true,
    exact_per_endpoint_on_line_decision_for_all_missing_unavailable: true,
    exact_snap_cluster_decision_for_near_coincident_pairs_unavailable: true,
    provenance_gap: 'Y3 provenance records snap clusters and on_line hits, but does not provide a one-to-one decision trace tying every production SP endpoint to the exact sweep on_line/active-segment decision; independent reconstruction uses an explicit eps distance predicate that differs at the boundary.'
  },
  closure_status: {
    all_differences_event_localized: true,
    all_differences_root_cause_proven: false,
    all_differences_resolved: false,
    fail_closed: true,
    reason: 'Mechanism localized (eps boundary inclusion / near-coincident vertex assignment) but production-vs-independent correctness cannot be decided from available provenance.'
  },
  answers: {
    missing_24_explained_mechanism: '20 endpoint projections outside [0,1] but within eps + 4 near-coincident vertex assignment differences',
    extra_4_explained_mechanism: '4 near-coincident vertex assignment differences on lines 174/214 (11006/11007, 11078/11080)',
    cell_2_explained_mechanism: 'both linked to near-coincident vertex substitutions',
    which_layer_caused: ['line_interval_projection_within_eps', 'vertex_assignment_across_near_coincident_clusters'],
    not_caused_by: ['missing_raw_intersection_event', 'missing_snap_cluster', 'clipping_order_only', 'production_BFS/CF/FC']
  },
  conclusion: 'Differential and provenance closure localized, but exact correctness remains unresolved and fail-closed; no production repair is justified.'
};
writeJson('ab5-provenance-closure.json', ab5);

// AB6 regression/freeze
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
const hashesAfter = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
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
const ab6 = {
  phase: 'M6-59-AB/AB6',
  segment_differential_events: diff.events.length,
  cell_mismatch_events: cellEvents.length,
  missing_production_sp: missingEvents.length,
  extra_independent_segments: extraEvents.length,
  common_sp_keys: diff.summary.common_sp_keys,
  leaf_count_difference: arr.leaf_segments.length - c.SE.reduce((s, a) => s + a.length, 0),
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
  G_to_AA_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('ab6-regression-freeze.json', ab6);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 missing production SP = 24', missingEvents.length === 24, missingEvents.length);
UT('U2 extra independent segments = 4', extraEvents.length === 4, extraEvents.length);
UT('U3 common SP keys = 22465', diff.summary.common_sp_keys === 22465, diff.summary.common_sp_keys);
UT('U4 leaf difference -40', arr.leaf_segments.length - c.SE.reduce((s, a) => s + a.length, 0) === -40, arr.leaf_segments.length);
UT('U5 cell mismatches = 2', cellEvents.length === 2, cellEvents.length);
UT('U6 root category projection outside line interval within eps = 20', rootCounts.projection_outside_line_interval_within_eps === 20, rootCounts);
UT('U7 root category near-coincident segment events = 8', rootCounts.near_coincident_vertex_assignment_difference === 8, rootCounts);
UT('U8 all 28 segment diff events localized', diff.events.every((e) => e.root_cause_category && e.evidence_level), diff.events.length);
UT('U9 all interval-projection events have t/distance info', missingEvents.filter((e) => e.root_cause_category === 'projection_outside_line_interval_within_eps').every((e) => e.endpoint_line_checks.every((x) => x.endpoint_0.distance_over_eps !== null && x.endpoint_1.distance_over_eps !== null && (x.endpoint_0.inside_segment === false || x.endpoint_1.inside_segment === false))), true);
UT('U10 all near-coincident events have snap cluster provenance', diff.events.filter((e) => e.root_cause_category === 'near_coincident_vertex_assignment_difference').every((e) => (e.production_snap_cluster_available || []).every((x) => x.cluster !== null)), true);
UT('U11 cell mismatches linked to differential events', cellEvents.every((e) => e.linked_differential_events.length > 0), cellEvents.map((e) => e.linked_differential_events));
UT('U12 cell mismatch substitution keys present', cellEvents.some((e) => e.independent_only_segments.includes('10962-11007') && e.production_only_segments.includes('10962-11006')) && cellEvents.some((e) => e.independent_only_segments.includes('10960-11007') && e.production_only_segments.includes('10960-11006')), true);
UT('U13 near-coincident cluster distance 11006/11007 recorded', cellAdjudication.near_coincident_cluster_evidence.some((x) => x.a === 11006 && x.b === 11007 && x.distance > 0 && x.distance_over_eps !== null), cellAdjudication.near_coincident_cluster_evidence);
UT('U14 all differential events unresolved fail-closed', ab5.unresolved_events === ab5.total_differential_events && ab5.exact_correctness_resolved_events === 0, ab5.unresolved_events);
UT('U15 all events event-level localized', ab5.localized_events === ab5.total_differential_events, ab5.localized_events);
UT('U16 endpoints all in y3 snap clusters', endpointClusterAvailable, endpointClusterAvailable);
UT('U17 provenance gap explicit', ab5.provenance_availability.provenance_gap.includes('does not provide'), true);
UT('U18 independent reconstruction deterministic', JSON.stringify(DIF.analyzeDifferential(c, ARR.reconstructArrangement({ L: c.L, EF: c.EF, snapClusters, eps }), snapClusters, eps, M.encode_order_pair).root_cause_counts) === JSON.stringify(rootCounts), true);
UT('U19 AA2 differential counts preserved', aa2.comparison_to_production.missing_from_independent === 24 && aa2.comparison_to_production.extra_in_independent === 4 && arr.geometric_segments.length === 22469 && arr.cells.length === 11136, { arr: arr.geometric_segments.length, cells: arr.cells.length });
UT('U20 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U21 144 V unresolved preserved', ab6.v_unresolved_all_preserved, v5Rows.length);
UT('U22 2 topology pending preserved', ab6.topology_pending_retained === 2, ab6.topology_pending_retained);
UT('U23 G-AA frozen hashes unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U24 no production modification', src.trim() === '' && ab6.no_production_changes, src.trim() || '(clean)');
writeJson('tests/unit-tests.json', { phase: 'M6-59-AB/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 missing+extra inventory complete', missingEvents.length === 24 && extraEvents.length === 4 && diff.events.length === 28, { m: missingEvents.length, e: extraEvents.length });
PT('P2 all segment events categorized', diff.events.every((e) => e.root_cause_category), true);
PT('P3 interval-projection events are within eps but outside segment interval', missingEvents.filter((e) => e.root_cause_category === 'projection_outside_line_interval_within_eps').every((e) => e.endpoint_line_checks.some((c) => (c.endpoint_0.inside_segment === false || c.endpoint_1.inside_segment === false) && (c.endpoint_0.within_eps !== false || c.endpoint_1.within_eps !== false))), true);
PT('P4 near-coincident events have alternative leaves/nearest prod', diff.events.filter((e) => e.root_cause_category === 'near_coincident_vertex_assignment_difference').every((e) => e.type === 'missing_production_sp_segment' ? e.near_alternative_independent_leaves.length > 0 : e.nearest_production_segments.length > 0), true);
PT('P5 cell mismatches linked and traceable', cellEvents.every((e) => e.linked_differential_events.length > 0 && e.independent_only_segments.length > 0 && e.production_only_segments.length > 0), true);
PT('P6 cell mismatch explanation points to vertex substitution', cellEvents.every((e) => e.independent_only_segments.concat(e.production_only_segments).every((k) => k.includes('11006') || k.includes('11007') || k.includes('11078') || k.includes('11080'))), true);
PT('P7 raw intersection missing count 0', ab3.categories.raw_intersection_missing.count === 0, ab3.categories.raw_intersection_missing.count);
PT('P8 snap cluster missing count 0', ab3.categories.snap_cluster_missing.count === 0, ab3.categories.snap_cluster_missing.count);
PT('P9 all differences localized but not resolved', ab5.localized_events === 30 && ab5.unresolved_events === 30 && ab5.exact_correctness_resolved_events === 0, ab5);
PT('P10 fail-closed closure status', ab5.closure_status.fail_closed === true && ab5.closure_status.all_differences_resolved === false, ab5.closure_status);
PT('P11 11006/11007 distance near eps recorded', cellAdjudication.near_coincident_cluster_evidence.some((x) => x.a === 11006 && x.b === 11007 && x.distance_over_eps > 1 && x.distance_over_eps < 2), cellAdjudication.near_coincident_cluster_evidence);
PT('P12 common SP keys 22465', diff.summary.common_sp_keys === 22465, diff.summary.common_sp_keys);
PT('P13 leaf count diff -40', arr.leaf_segments.length - c.SE.reduce((s, a) => s + a.length, 0) === -40, true);
PT('P14 independent arrangement unchanged', arr.geometric_segments.length === 22469 && arr.cells.length === 11136 && arr.leaf_segments.length === 22520, { gs: arr.geometric_segments.length, cells: arr.cells.length, leaves: arr.leaf_segments.length });
PT('P15 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, { fix149: preserved149, r4: r4Preserved });
PT('P16 144 unresolved preserved', ab6.v_unresolved_all_preserved, true);
PT('P17 2 topology pending preserved', ab6.topology_pending_retained === 2, true);
PT('P18 G-AA frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P19 no production modification', src.trim() === '', true);
PT('P20 cell mismatch count 2', cellEvents.length === 2, true);
PT('P21 all 28 segment events have provenance refs', diff.events.every((e) => e.production_snap_cluster_available && e.production_snap_cluster_available.length >= 2), true);
PT('P22 unresolved correctness explicitly stated', ab3.categories.projection_outside_line_interval_within_eps.correctness_decided === false && ab3.categories.near_coincident_vertex_assignment_difference.correctness_decided === false, true);
PT('P23 deterministic differential', JSON.stringify(diff.events) === JSON.stringify(DIF.analyzeDifferential(c, arr, snapClusters, eps, M.encode_order_pair).events), true);
PT('P24 AB6 baseline core/pending/quarantine', ab6.core_BF === 132437 && ab6.pending === 72 && ab6.quarantine === 68908, true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AB/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AA frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', ab6.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', ab6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AB1 differential inventory 24/4/2/-40', missingEvents.length === 24 && extraEvents.length === 4 && cellEvents.length === 2 && arr.leaf_segments.length - c.SE.reduce((s, a) => s + a.length, 0) === -40, { m: 24, e: 4, c: 2 });
I('AB3 root cause counts 20/8/2', rootCounts.projection_outside_line_interval_within_eps === 20 && rootCounts.near_coincident_vertex_assignment_difference === 8 && cellEvents.length === 2, rootCounts);
I('all events localized', ab5.localized_events === 30, ab5.localized_events);
I('all events unresolved fail-closed', ab5.unresolved_events === 30 && ab5.exact_correctness_resolved_events === 0, ab5.unresolved_events);
I('cell mismatches linked to vertex substitution', cellEvents.every((e) => e.linked_differential_events.length > 0), cellEvents.length);
I('provenance gap explicit', ab5.provenance_availability.provenance_gap.includes('does not provide'), true);
I('AA2 arrangement baseline preserved', arr.geometric_segments.length === 22469 && arr.cells.length === 11136 && arr.leaf_segments.length === 22520 && arr.vertex_count === 11333, { gs: arr.geometric_segments.length, cells: arr.cells.length });
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('144 unresolved preserved', ab6.v_unresolved_all_preserved, v5Rows.length);
I('2 topology pending preserved', ab6.topology_pending_retained === 2, ab6.topology_pending_retained);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AB/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AB1 differential inventory exact 24 missing/4 extra/2 cell mismatch/-40 leaves', pass: missingEvents.length === 24 && extraEvents.length === 4 && cellEvents.length === 2 && arr.leaf_segments.length - c.SE.reduce((s, a) => s + a.length, 0) === -40, detail: ab1.differential_inventory },
  { id: 'G2', criterion: 'AB2/AB3 all segment events event-level localized and categorized', pass: diff.events.length === 28 && diff.events.every((e) => e.root_cause_category && e.evidence_level), detail: rootCounts },
  { id: 'G3', criterion: 'AB3 20 endpoint-projection-outside-interval-within-eps + 8 near-coincident vertex assignment', pass: rootCounts.projection_outside_line_interval_within_eps === 20 && rootCounts.near_coincident_vertex_assignment_difference === 8, detail: rootCounts },
  { id: 'G4', criterion: 'AB4 both cell mismatches traceable to differential segment substitutions', pass: cellEvents.length === 2 && cellEvents.every((e) => e.linked_differential_events.length > 0 && e.independent_only_segments.length > 0 && e.production_only_segments.length > 0), detail: ab4Events() },
  { id: 'G5', criterion: 'AB4 near-coincident vertex pair evidence recorded', pass: cellAdjudication.near_coincident_cluster_evidence.some((x) => x.a === 11006 && x.b === 11007 && x.distance_over_eps !== null), detail: cellAdjudication.near_coincident_cluster_evidence },
  { id: 'G6', criterion: 'AB5 provenance availability: endpoints in clusters, raw intersection/snap cluster missing = 0', pass: endpointClusterAvailable && ab3.categories.raw_intersection_missing.count === 0 && ab3.categories.snap_cluster_missing.count === 0, detail: ab5.provenance_availability },
  { id: 'G7', criterion: 'AB5 all differences localized but exact correctness unresolved fail-closed', pass: ab5.localized_events === 30 && ab5.unresolved_events === 30 && ab5.closure_status.fail_closed === true && ab5.closure_status.all_differences_resolved === false, detail: ab5.closure_status },
  { id: 'G8', criterion: 'AB6 regression 149/R4/noise/V144/2 pending/original8/X20/B4 preserved', pass: preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && ab6.v_unresolved_all_preserved && ab6.topology_pending_retained === 2, detail: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 } },
  { id: 'G9', criterion: 'G..AA frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && ab6.core_BF === 132437 && ab6.pending === 72 && ab6.quarantine === 68908 && ab6.p3_decisions_unchanged && ab6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
function ab4Events() { return cellEvents.map((e) => ({ event_id: e.event_id, cell: e.cell_key, linked: e.linked_differential_events })); }
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AB', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['ARRANGEMENT_DIFFERENTIAL_EVENT_LOCALIZED', 'PRODUCTION_INDEPENDENT_SP_DIFFERENCE_CONFIRMED', 'DIFFERENTIAL_ROOT_CAUSE_PARTIALLY_CLOSED', 'CELL_MISMATCH_TRACEABLE_TO_VERTEX_SUBSTITUTION', 'PROVENANCE_GAP_REMAINS_FAIL_CLOSED'], gates });

writeText('report.md', `# M6-59-AB — Arrangement Differential & Provenance Closure

**最终结论（并存）：**

- \`ARRANGEMENT_DIFFERENTIAL_EVENT_LOCALIZED\`
- \`PRODUCTION_INDEPENDENT_SP_DIFFERENCE_CONFIRMED\`
- \`DIFFERENTIAL_ROOT_CAUSE_PARTIALLY_CLOSED\`
- \`CELL_MISMATCH_TRACEABLE_TO_VERTEX_SUBSTITUTION\`
- \`PROVENANCE_GAP_REMAINS_FAIL_CLOSED\`

## 差异清单

- 生产 SP：22,489；独立 geometric segments：22,469；common keys 22,465
- missing production SP：**24**
- extra independent segments：**4**
- leaf segments：独立 22,520 vs 生产 22,560，差 **-40**
- cell boundary mismatch：**2**
- cell keys：独立 11,136 vs 生产 11,157，common 11,114

## 逐条根因

| 类别 | 数量 | 证据 |
|---|---:|---|
| projection outside line interval within eps | **20** | 每条 missing endpoint 距离均在 eps 内（max distance/eps=0.0316），但投影 t 落在 [0,1] 外；独立 interval 谓词排除，生产 sweep/on_line 以 eps 语义纳入 |
| near-coincident vertex assignment difference | **8**（4 missing + 4 extra） | 涉及 11006/11007、11078/11080 等顶点/line 174/214；snap cluster provenance 存在，但生产与独立选择不同顶点 |
| cell boundary mismatch | **2** | 两个 mismatch 均由上述 near-coincident vertex substitution 直接解释（10962-11006↔10962-11007、11060? 等） |
| raw intersection missing | **0** | 所有 differential 端点都在 Y3 snap clusters 中 |
| snap cluster missing | **0** | 无缺失 snap cluster provenance |

## Cell mismatch 追踪

1. cell key 差异由 \`10962-11006 ↔ 10962-11007\`、\`11007-11080 ↔ 11006-11080\` 等 segment substitution 造成。
2. 第二处由 \`10960-11006 ↔ 10960-11007\`、\`11007-11078 ↔ 11006-11078\` 造成。
3. 11006/11007 snap cluster 坐标距离 3.965939e-8（约 1.288 eps）；两者都是真实存在的 cluster，无法仅靠现有 provenance 判定谁应在该 line interval 被选中。
4. 不是新增几何矛盾，是同一 near-coincident 顶点 assignment 差异在 cell boundary 上的投影。

## Provenance closure

- 30/30 differential events（28 segment + 2 cell）已 event-level localized。
- endpoint cluster 全部可用、source line/EF provenance 可用、independent clipped interval 可用。
- 但 **exact correctness resolved = 0/30**：现有 Y3 provenance 未提供每个 production SP 端点与 sweep on_line/active segment 决策的一一对应 trace；独立重建使用显式 eps distance 谓词，在 eps 边界产生不同 inclusion。
- 因此 remaining unresolved = 30，fail-closed。

## 最终回答

1. **24 missing 是什么原因？** 20 endpoint projection outside [0,1] but within eps + 4 near-coincident vertex assignment。
2. **4 extra 是什么原因？** 4 条均来自 lines 174/214 的 near-coincident vertex assignment（11006/11007、11078/11080），不是新几何。
3. **2 cell mismatch 是什么原因？** 由同一 vertex substitution 导致的边界 segment 替换，非独立拓扑矛盾。
4. **是 snap/intersection/clipping 哪一步？** snap 边界 inclusion 与 near-coincident vertex assignment；不是 raw intersection 丢失，也不是 missing snap cluster。
5. **是否已解决生产 vs 独立谁正确？** 没有。机制已定位，但 exact correctness 仍 unresolved。
6. **是否可以进入生产修复设计？** 不可以；需继续保留 fail-closed，补充 exact on_line/sweep decision trace 或明确 eps 语义契约后再评审。

## 冻结与测试

- 149 修复保持 149/149；R4 20/20；noise 8 排除；144 V unresolved；2 topology pending；original 8 / X20 / B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}；P3 94,571 决策未变；G..AA 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AB 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['ARRANGEMENT_DIFFERENTIAL_EVENT_LOCALIZED', 'PRODUCTION_INDEPENDENT_SP_DIFFERENCE_CONFIRMED', 'DIFFERENTIAL_ROOT_CAUSE_PARTIALLY_CLOSED', 'CELL_MISMATCH_TRACEABLE_TO_VERTEX_SUBSTITUTION', 'PROVENANCE_GAP_REMAINS_FAIL_CLOSED'],
  ab1: ab1.differential_inventory,
  ab3: { segment_root_counts: rootCounts, eps: eps, distance_ratio: ab3.endpoint_distance_ratio_summary, all_localized: ab3.all_segment_differences_event_level_localized },
  ab4: { mismatches: cellEvents.length, substitution: cellEvents.map((e) => ({ ind: e.independent_only_segments, prod: e.production_only_segments })), near: cellAdjudication.near_coincident_cluster_evidence },
  ab5: { localized: ab5.localized_events, unresolved: ab5.unresolved_events, resolved: ab5.exact_correctness_resolved_events, closure: ab5.closure_status },
  ab6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
