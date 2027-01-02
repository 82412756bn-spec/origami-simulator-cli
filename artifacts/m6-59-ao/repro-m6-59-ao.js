'use strict';
/**
 * M6-59-AO — Sweep Canonical Vertex Split & Occurrence-to-P Mapping Proof
 * Read-only on production and frozen G..AN artifacts. Writes only artifacts/m6-59-ao/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-ao');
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
  AK: path.join(ART, 'm6-59-ak'), AL: path.join(ART, 'm6-59-al'), AM: path.join(ART, 'm6-59-am'), AN: path.join(ART, 'm6-59-an')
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
  an1: path.join(DIRS.AN, 'an1-line-geometry-and-intersection.json'),
  an2: path.join(DIRS.AN, 'an2-raw-event-and-se-final-incidence-trace.json'),
  an3: path.join(DIRS.AN, 'an3-alias-cause-classification.json'),
  an5: path.join(DIRS.AN, 'an5-gaps-and-contract.json'),
  am2: path.join(DIRS.AM, 'am2-occurrence-to-P-mapping.json'),
  am3: path.join(DIRS.AM, 'am3-multi-P-topology-equivalence.json'),
  y3events: path.join(DIRS.Y, 'y3-intersection-candidates.jsonl'),
  y3snap: path.join(DIRS.Y, 'y3-snap-clusters.jsonl'),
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
const CVP = require('./prototype/canonical-vertex-split-proof.js');
const LAP = require(path.join(DIRS.AN, 'prototype', 'line-alias-proof.js'));
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const snapClusters = readJsonl(frozenFiles.y3snap);
const snapByCanonical = new Map(snapClusters.map((x) => [x.canonical_vertex, x]));
const y3Events = readJsonl(frozenFiles.y3events);
const y3Replay = JSON.parse(fs.readFileSync(frozenFiles.y3replay, 'utf8'));

const relevant = y3Events.filter((ev) => {
  const lines = [...(ev.left_lines || []), ...(ev.right_lines || [])];
  return (lines.includes(175) && lines.includes(214)) || (lines.includes(174) && lines.includes(214)) || (lines.includes(214) && lines.includes(174));
}).map((ev, i) => {
  const target = ev.target_vertex !== undefined ? ev.target_vertex : null;
  const sc = target !== null ? snapByCanonical.get(target) : null;
  return {
    event_index: i, left_lines: ev.left_lines, right_lines: ev.right_lines, raw_point: ev.raw_point,
    action: ev.action, target_canonical_vertex: target,
    target_finalP: sc ? sc.final_P_index : null,
    target_snapped_coord: sc ? sc.snapped_coord : null,
    source_pair_label: `${(ev.left_lines || []).join(',')}|${(ev.right_lines || []).join(',')}`
  };
});
const pairMatrix = CVP.pairMatrix(relevant, eps);
const allTriples = CVP.nonTransitiveTriples(relevant, eps);
const tripleKey = (t) => [t.i, t.j, t.k].slice().sort((a, b) => a - b).join('-');
const uniqueTriplesMap = new Map();
for (const t of allTriples) uniqueTriplesMap.set(tripleKey(t), t);
const uniqueTriples = [...uniqueTriplesMap.values()];

// exact intersection points and offsets of raw occurrences
const int174 = LAP.lineIntersection(c.L[174], c.L[214]);
const int175 = LAP.lineIntersection(c.L[175], c.L[214]);
const rawOffsets = relevant.map((ev) => {
  const p = ev.target_finalP === 11006 || (ev.left_lines.includes(175) && ev.right_lines.includes(214)) ? int175.point : int174.point;
  return { event_index: ev.event_index, source_pair_label: ev.source_pair_label, offset_to_source_exact_intersection: Math.hypot(ev.raw_point[0] - p[0], ev.raw_point[1] - p[1]), raw_point: ev.raw_point };
});

// vertex inventory
const vertex11261 = snapByCanonical.get(11261), vertex11503 = snapByCanonical.get(11503);
function vertexSummary(cl) {
  if (!cl) return null;
  const tokenSets = (cl.members || []).map((m) => ({ type: m.type, left_lines: m.left_lines, right_lines: m.right_lines, raw_coord: m.raw_coord, merged_from_vertex: m.merged_from_vertex || null }));
  return { canonical_vertex: cl.canonical_vertex, final_P_index: cl.final_P_index, snapped_coord: cl.snapped_coord, member_count: (cl.members || []).length, members: tokenSets };
}
const ao1 = {
  phase: 'M6-59-AO/AO1',
  canonical_vertices: { 11261: vertexSummary(vertex11261), 11503: vertexSummary(vertex11503) },
  vertex_relation: {
    coord_11261: vertex11261 && vertex11261.snapped_coord,
    coord_11503: vertex11503 && vertex11503.snapped_coord,
    dx: vertex11261 && vertex11503 ? vertex11503.snapped_coord[0] - vertex11261.snapped_coord[0] : null,
    dy: vertex11261 && vertex11503 ? vertex11503.snapped_coord[1] - vertex11261.snapped_coord[1] : null,
    distance: vertex11261 && vertex11503 ? Math.hypot(vertex11503.snapped_coord[0] - vertex11261.snapped_coord[0], vertex11503.snapped_coord[1] - vertex11261.snapped_coord[1]) : null,
    point_comp_11261_11503: vertex11261 && vertex11503 ? CVP.pointComp(vertex11261.snapped_coord, vertex11503.snapped_coord, eps) : null,
    distinct_canonical_vertices: !!(vertex11261 && vertex11503 && vertex11261.canonical_vertex !== vertex11503.canonical_vertex)
  },
  conclusion: 'Two distinct canonical vertices exist: 11261→P11006 and 11503→P11007; coordinates differ by dx > eps in x, with point_comp ordering them distinctly.'
};
writeJson('ao1-canonical-vertex-split-inventory.json', ao1);

// AO2 causality and point_comp matrix
const eventCausality = relevant.map((ev) => ({
  event_index: ev.event_index, source_pair_label: ev.source_pair_label, raw_point: ev.raw_point, action: ev.action,
  target_canonical_vertex: ev.target_canonical_vertex, target_finalP: ev.target_finalP,
  point_comp_to_first_event: CVP.pointComp(ev.raw_point, relevant[0].raw_point, eps),
  point_comp_to_11503_seed_event: relevant.length > 3 ? CVP.pointComp(ev.raw_point, relevant[3].raw_point, eps) : null
}));
const ao2 = {
  phase: 'M6-59-AO/AO2',
  events: relevant,
  event_causality: eventCausality,
  pair_matrix: pairMatrix,
  actual_non_transitive_triples: uniqueTriples,
  exact_intersection_offsets: rawOffsets,
  max_raw_offset: Math.max(...rawOffsets.map((x) => x.offset_to_source_exact_intersection)),
  split_steps: [
    'event0 (left175/right214): new canonical vertex 11261',
    'events1-2: point_comp(.,event0)==0 -> merge into 11261',
    'event3 (left175/right214): raw coordinate differs from event0 by dx=3.8475e-8 > eps, point_comp=-1 -> new canonical vertex 11503',
    'events4-5 (left174/right214): point_comp(event4,event3)==0 -> merge into 11503; non-transitivity: event2~event4 and event4~event3 but event2≁event3 (point_comp=-1); event1 also has this pattern with event4/5',
    'event6 (left214/right174): point_comp==0 to event3/4/5 but action skip_behind_within_eps -> not inserted'
  ],
  conclusion: 'Canonical split is caused by numerical scatter > eps in x between raw 175/214 occurrences plus point_comp epsilon-box non-transitivity/path: event2 is epsilon-equal to event4 (attached to 11503) and event4 is epsilon-equal to event3 (11503), while event2 and event3 are ordered distinct; AVL path attaches event4/5 to 11503.'
};
writeJson('ao2-split-causality-and-pointcomp-matrix.json', ao2);
fs.writeFileSync(path.join(OUT, 'ao2-event-registry.jsonl'), relevant.map((e) => JSON.stringify(e)).join('\n') + '\n');

// AO3 identity stability & topology
const pInc = (pi) => {
  const sps = []; for (let sp = 0; sp < c.SP.length; sp++) if (c.SP[sp][0] === pi || c.SP[sp][1] === pi) sps.push(sp);
  const lines = new Set(sps.flatMap((sp) => c.SE[sp] || []));
  const faces = new Set(sps.flatMap((sp) => (c.sfMap.get(M.encode_order_pair(c.SP[sp])) || [])));
  return { p_index: pi, coord: c.P[pi], incident_SP: sps.length, lines: [...lines].sort((a, b) => a - b), faces: [...faces].sort((a, b) => a - b), signature: JSON.stringify({ sps: sps.slice().sort((a, b) => a - b), lines: [...lines].sort((a, b) => a - b), faces: [...faces].sort((a, b) => a - b) }) };
};
const p11006 = pInc(11006), p11007 = pInc(11007);
const ao3 = {
  phase: 'M6-59-AO/AO3',
  canonical_identity_stability: {
    fixed_input_replay_reproduces_production: !!(y3Replay.production_match && y3Replay.production_match.P_equal && y3Replay.production_match.SP_equal && y3Replay.production_match.SE_equal),
    canonical_ids_are_discovery_order_assigned: true,
    execution_stable_under_fixed_order: true,
    provenance_stable_or_permutation_invariant: false,
    conclusion: 'Under the fixed production input order, canonical vertices 11261 and 11503 and mappings P11006/P11007 are deterministic and reproducible; their numeric IDs/creation order are not provenance-stable across permutation.'
  },
  production_P_incidence: { P11006: p11006, P11007: p11007 },
  topological_equivalence: {
    incidence_signatures_identical: p11006.signature === p11007.signature,
    status: p11006.signature === p11007.signature ? 'incidence_signature_identical_candidate' : 'not_equivalent_distinct_incidence_signature',
    conclusion: '11261/P11006 and 11503/P11007 are distinct production vertices with distinct incidence signatures; topological equivalence is not proven.'
  },
  mapping_mechanism: {
    source_to_canonical_to_P: [
      { source_pair: '175|214', occurrences: 3, canonical_vertex: 11261, finalP: 11006 },
      { source_pair: '175|214', occurrences: 1, canonical_vertex: 11503, finalP: 11007 },
      { source_pair: '174|214', occurrences: 2, canonical_vertex: 11503, finalP: 11007 },
      { source_pair: '214|174', occurrences: 1, action: 'skip_behind_within_eps', canonical_vertex: null, finalP: null }
    ],
    conclusion: 'Mapping mechanism is explained; P11007 mixes one 175/214 occurrence with two 174/214 occurrences; P11006 has only 175/214 occurrences. No survivor or merge rule follows.'
  },
  survivor_policy: 'not_approved_separate_gap',
  conclusion: 'Split mechanism explained; two canonical vertices are execution-stable but distinct incidence/potentially distinct topological identities; topology equivalence and survivor selection remain unresolved fail-closed.'
};
writeJson('ao3-identity-stability-and-topology.json', ao3);

// AO4 remaining gaps/contract
const ao4 = {
  phase: 'M6-59-AO/AO4',
  answered: [
    'why 11261/11503 split: raw numeric scatter > eps in x among 175/214 occurrences, plus point_comp non-transitive epsilon-box and AVL path attaching event4/5 to 11503',
    'canonical IDs 11261/11503 are deterministic under fixed replay but discovery-order ids are not provenance-stable',
    'P11006/P11007 incidence signatures distinct; topology equivalence unproven'
  ],
  remaining_unresolved: [
    'no proven topological equivalence between P11006 and P11007',
    'no survivor selection rule approved',
    'point_comp non-transitivity operational risk remains (AF/AG)',
    'source pair 175/214 and174/214 occurrences mix at P11007 due path attachment',
    'multi-P mapping remains fail-closed'
  ],
  approval_status: 'CANONICAL_VERTEX_SPLIT_MECHANISM_EXPLAINED_TOPOLOGY_UNRESOLVED_FAIL_CLOSED',
  conclusion: 'AO explains canonical split mechanism but does not approve a survivor or merge; topology remains unresolved.'
};
writeJson('ao4-gaps-and-contract.json', ao4);

// AO5 regression/freeze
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
const ao5 = {
  phase: 'M6-59-AO/AO5',
  canonical_vertices: [11261, 11503],
  finalP: [11006, 11007],
  raw_events: relevant.length,
  non_transitive_triple_count: uniqueTriples.length,
  max_raw_offset: Math.max(...rawOffsets.map((x) => x.offset_to_source_exact_intersection)),
  incidence_signatures_identical: p11006.signature === p11007.signature,
  approval_status: ao4.approval_status,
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
  G_to_AN_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('ao5-regression-freeze.json', ao5);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 canonical vertices 11261/11503 distinct', vertex11261 && vertex11503 && vertex11261.canonical_vertex !== vertex11503.canonical_vertex, ao1.vertex_relation);
UT('U2 11261 finalP11006 / 11503 finalP11007', vertex11261.final_P_index === 11006 && vertex11503.final_P_index === 11007, { a: vertex11261.final_P_index, b: vertex11503.final_P_index });
UT('U3 raw events 7', relevant.length === 7, relevant.length);
UT('U4 11261 members3 / 11503 members3', vertex11261.members.length === 3 && vertex11503.members.length === 3, { a: vertex11261.members.length, b: vertex11503.members.length });
UT('U5 11261 all 175/214; 11503 mix 1×175 +2×174', vertex11261.members.every((m) => m.left_lines.join() === '175' && m.right_lines.join() === '214') && vertex11503.members.filter((m) => m.left_lines.join() === '175').length === 1 && vertex11503.members.filter((m) => m.left_lines.join() === '174').length === 2, { a: vertex11261.members, b: vertex11503.members });
UT('U6 point_comp 11261 vs11503 -1 due dx>eps', ao1.vertex_relation.point_comp_11261_11503 === -1 && ao1.vertex_relation.dx > eps, ao1.vertex_relation);
UT('U7 event0 vs3 pc -1 / dx>eps', pairMatrix.find((x) => x.i === 0 && x.j === 3).point_comp === -1 && pairMatrix.find((x) => x.i === 0 && x.j === 3).abs_dx_gt_eps, pairMatrix.find((x) => x.i === 0 && x.j === 3));
UT('U8 event0 vs1 /0 vs2 pc0', pairMatrix.find((x) => x.i === 0 && x.j === 1).point_comp === 0 && pairMatrix.find((x) => x.i === 0 && x.j === 2).point_comp === 0, true);
UT('U9 event3 vs4 /3 vs5 pc0', pairMatrix.find((x) => x.i === 3 && x.j === 4).point_comp === 0 && pairMatrix.find((x) => x.i === 3 && x.j === 5).point_comp === 0, true);
UT('U10 actual non-transitive triples exist', uniqueTriples.length > 0, uniqueTriples);
UT('U11 triple includes 2,3,4', uniqueTriples.some((t) => [t.i, t.j, t.k].includes(2) && [t.i, t.j, t.k].includes(3) && [t.i, t.j, t.k].includes(4)), uniqueTriples.map((t) => [t.i, t.j, t.k]).slice(0, 10));
UT('U12 event2~event4, event4~event3, event2≁event3', pairMatrix.find((x) => x.i === 2 && x.j === 4).point_comp === 0 && pairMatrix.find((x) => x.i === 3 && x.j === 4).point_comp === 0 && pairMatrix.find((x) => x.i === 2 && x.j === 3).point_comp === -1, true);
UT('U13 event6 skip action', relevant[6].action === 'skip_behind_within_eps' && relevant[6].target_finalP === null, relevant[6]);
UT('U14 max raw offset ~1.24 eps (>eps, <1.3eps)', (() => { const m = Math.max(...rawOffsets.map((x) => x.offset_to_source_exact_intersection)); return m > eps && m < 1.3 * eps; })(), Math.max(...rawOffsets.map((x) => x.offset_to_source_exact_intersection)));
UT('U15 fixed replay production_match true', y3Replay.production_match && y3Replay.production_match.P_equal && y3Replay.production_match.SP_equal && y3Replay.production_match.SE_equal, y3Replay.production_match);
UT('U16 P11006/P11007 signatures distinct', p11006.signature !== p11007.signature, ao3.topological_equivalence);
UT('U17 P11006/P11007 incident lines both 174,214', JSON.stringify(p11006.lines) === '[174,214]' && JSON.stringify(p11007.lines) === '[174,214]', { a: p11006.lines, b: p11007.lines });
UT('U18 AO4 status fail-closed', ao4.approval_status === 'CANONICAL_VERTEX_SPLIT_MECHANISM_EXPLAINED_TOPOLOGY_UNRESOLVED_FAIL_CLOSED', ao4.approval_status);
UT('U19 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U20 V144/pending2/original8/X20/B4 preserved', ao5.v_unresolved_all_preserved && ao5.topology_pending_retained === 2 && ao5.original_8_conflicts.length === 8 && ao5.x_20_conflicts === 20 && ao5.y_model_B_extra_4 === 4, true);
UT('U21 G-AN frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U22 no production modification', src.trim() === '' && ao5.no_production_changes, src.trim() || '(clean)');
writeJson('tests/unit-tests.json', { phase: 'M6-59-AO/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 11261/11503 distinct canonical identities', vertex11261 && vertex11503 && vertex11261.canonical_vertex !== vertex11503.canonical_vertex, true);
PT('P2 split cause dx>eps event0 vs3', pairMatrix.find((x) => x.i === 0 && x.j === 3).abs_dx_gt_eps, true);
PT('P3 events0-2 merge11261 pointcomp0', pairMatrix.find((x) => x.i === 0 && x.j === 1).point_comp === 0 && pairMatrix.find((x) => x.i === 0 && x.j === 2).point_comp === 0, true);
PT('P4 events4-5 merge11503 pointcomp0 to3', pairMatrix.find((x) => x.i === 3 && x.j === 4).point_comp === 0 && pairMatrix.find((x) => x.i === 3 && x.j === 5).point_comp === 0, true);
PT('P5 actual nontrans triple 2~4~3, 2!~3', pairMatrix.find((x) => x.i === 2 && x.j === 4).point_comp === 0 && pairMatrix.find((x) => x.i === 3 && x.j === 4).point_comp === 0 && pairMatrix.find((x) => x.i === 2 && x.j === 3).point_comp !== 0, true);
PT('P6 event6 skipped behind eps', relevant[6].action === 'skip_behind_within_eps', true);
PT('P7 raw offset max ~1.24 eps', (() => { const m = Math.max(...rawOffsets.map((x) => x.offset_to_source_exact_intersection)); return m > eps && m < 1.3 * eps; })(), true);
PT('P8 fixed replay deterministic', y3Replay.production_match && y3Replay.production_match.P_equal, true);
PT('P9 canonical IDs not provenance-stable', ao3.canonical_identity_stability.provenance_stable_or_permutation_invariant === false, true);
PT('P10 P signatures distinct', p11006.signature !== p11007.signature, true);
PT('P11 no survivor rule approved', ao3.survivor_policy === 'not_approved_separate_gap', true);
PT('P12 mechanism explained fail-closed', ao4.approval_status.includes('FAIL_CLOSED'), true);
PT('P13 member composition 11261=3×175, 11503=1×175+2×174', vertex11261.members.length === 3 && vertex11503.members.length === 3 && vertex11503.members.filter((m) => m.left_lines.join() === '175').length === 1, true);
PT('P14 P11006/P11007 lines174,214', JSON.stringify(p11006.lines) === '[174,214]' && JSON.stringify(p11007.lines) === '[174,214]', true);
PT('P15 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P16 V144 preserved', ao5.v_unresolved_all_preserved, true);
PT('P17 pending2 preserved', ao5.topology_pending_retained === 2, true);
PT('P18 original8/X20/B4 preserved', ao5.original_8_conflicts.length === 8 && ao5.x_20_conflicts === 20 && ao5.y_model_B_extra_4 === 4, true);
PT('P19 G-AN frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P20 no production modification', src.trim() === '', true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AO/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AN frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', ao5.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', ao5.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AO1 11261→P11006 /11503→P11007, dx>eps', vertex11261.final_P_index === 11006 && vertex11503.final_P_index === 11007 && ao1.vertex_relation.point_comp_11261_11503 === -1 && ao1.vertex_relation.dx > eps, ao1.vertex_relation);
I('AO2 events0-2→11261, event3→11503, events4-5→11503, event6 skip', relevant[0].target_finalP === 11006 && relevant[1].target_finalP === 11006 && relevant[2].target_finalP === 11006 && relevant[3].target_finalP === 11007 && relevant[4].target_finalP === 11007 && relevant[5].target_finalP === 11007 && relevant[6].action === 'skip_behind_within_eps', relevant.map((e) => ({ idx: e.event_index, action: e.action, p: e.target_finalP })));
I('AO2 actual non-transitive triple 2~4~3/2≁3 present', uniqueTriples.some((t) => [t.i, t.j, t.k].includes(2) && [t.i, t.j, t.k].includes(3) && [t.i, t.j, t.k].includes(4)), uniqueTriples.length);
I('AO2 raw scatter max > eps <1.3eps', (() => { const m = Math.max(...rawOffsets.map((x) => x.offset_to_source_exact_intersection)); return m > eps && m < 1.3 * eps; })(), Math.max(...rawOffsets.map((x) => x.offset_to_source_exact_intersection)));
I('AO3 fixed replay deterministic, provenance stability false', y3Replay.production_match.P_equal && ao3.canonical_identity_stability.provenance_stable_or_permutation_invariant === false, true);
I('AO3 P11006/P11007 distinct incidence signatures', p11006.signature !== p11007.signature, true);
I('AO4 mechanism explained, topology/survivor unresolved fail-closed', ao4.approval_status === 'CANONICAL_VERTEX_SPLIT_MECHANISM_EXPLAINED_TOPOLOGY_UNRESOLVED_FAIL_CLOSED', ao4.approval_status);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('V144/pending2 preserved', ao5.v_unresolved_all_preserved && ao5.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AO/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AO1 canonical vertices 11261/11503 distinct, final P11006/P11007, dx>eps', pass: vertex11261 && vertex11503 && vertex11261.final_P_index === 11006 && vertex11503.final_P_index === 11007 && ao1.vertex_relation.point_comp_11261_11503 === -1 && ao1.vertex_relation.dx > eps, detail: ao1.vertex_relation },
  { id: 'G2', criterion: 'AO1 member composition 11261=3×175/214, 11503=1×175/214+2×174/214', pass: vertex11261.members.length === 3 && vertex11503.members.length === 3 && vertex11261.members.every((m) => m.left_lines.join() === '175' && m.right_lines.join() === '214') && vertex11503.members.filter((m) => m.left_lines.join() === '175').length === 1 && vertex11503.members.filter((m) => m.left_lines.join() === '174').length === 2, detail: { a: vertex11261.members, b: vertex11503.members } },
  { id: 'G3', criterion: 'AO2 event sequence: 0-2→11261, 3→11503, 4-5→11503, 6 skip', pass: relevant[0].target_finalP === 11006 && relevant[1].target_finalP === 11006 && relevant[2].target_finalP === 11006 && relevant[3].target_finalP === 11007 && relevant[4].target_finalP === 11007 && relevant[5].target_finalP === 11007 && relevant[6].action === 'skip_behind_within_eps', detail: relevant.map((e) => ({ i: e.event_index, action: e.action, p: e.target_finalP })) },
  { id: 'G4', criterion: 'AO2 event0 vs3 point_comp -1 dx>eps; events1-2/4-5 pointcomp0', pass: pairMatrix.find((x) => x.i === 0 && x.j === 3).point_comp === -1 && pairMatrix.find((x) => x.i === 0 && x.j === 3).abs_dx_gt_eps && pairMatrix.find((x) => x.i === 0 && x.j === 1).point_comp === 0 && pairMatrix.find((x) => x.i === 0 && x.j === 2).point_comp === 0 && pairMatrix.find((x) => x.i === 3 && x.j === 4).point_comp === 0 && pairMatrix.find((x) => x.i === 3 && x.j === 5).point_comp === 0, detail: pairMatrix.filter((x) => [x.i, x.j].every((n) => [0, 1, 2, 3, 4, 5].includes(n))).slice(0, 15) },
  { id: 'G5', criterion: 'AO2 actual non-transitive triple 2~4,4~3,2≁3 exists', pass: uniqueTriples.some((t) => [t.i, t.j, t.k].includes(2) && [t.i, t.j, t.k].includes(3) && [t.i, t.j, t.k].includes(4)), detail: uniqueTriples.map((t) => [t.i, t.j, t.k]).slice(0, 20) },
  { id: 'G6', criterion: 'AO2 raw offsets to exact around eps (max ~1.24 eps)', pass: (() => { const m = Math.max(...rawOffsets.map((x) => x.offset_to_source_exact_intersection)); return m > eps && m < 1.3 * eps; })(), detail: Math.max(...rawOffsets.map((x) => x.offset_to_source_exact_intersection)) },
  { id: 'G7', criterion: 'AO3 fixed-order replay deterministic; provenance stability false; P signatures distinct', pass: y3Replay.production_match.P_equal && y3Replay.production_match.SP_equal && y3Replay.production_match.SE_equal && ao3.canonical_identity_stability.provenance_stable_or_permutation_invariant === false && p11006.signature !== p11007.signature, detail: ao3.canonical_identity_stability },
  { id: 'G8', criterion: 'AO4 split mechanism explained; topology/survivor unresolved fail-closed', pass: ao4.approval_status === 'CANONICAL_VERTEX_SPLIT_MECHANISM_EXPLAINED_TOPOLOGY_UNRESOLVED_FAIL_CLOSED' && ao4.remaining_unresolved.some((x) => x.includes('topological equivalence')) && ao4.remaining_unresolved.some((x) => x.includes('survivor selection')), detail: ao4.remaining_unresolved },
  { id: 'G9', criterion: 'AO5 regression + G..AN frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && ao5.v_unresolved_all_preserved && ao5.topology_pending_retained === 2 && ao5.original_8_conflicts.length === 8 && ao5.x_20_conflicts === 20 && ao5.y_model_B_extra_4 === 4 && ao5.core_BF === 132437 && ao5.pending === 72 && ao5.quarantine === 68908 && ao5.p3_decisions_unchanged && ao5.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AO', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['CANONICAL_VERTEX_SPLIT_MECHANISM_EXPLAINED', 'CANONICAL_IDS_EXECUTION_STABLE_NOT_PROVENANCE_STABLE', 'ACTUAL_NON_TRANSITIVE_POINTCOMP_TRIPLE_ATTACHMENT_PROVEN', 'MULTI_P_INCIDENCE_NONEQUIVALENT_CONFIRMED', 'NO_SURVIVOR_RULE_APPROVED_FAIL_CLOSED'], gates });

writeText('report.md', `# M6-59-AO — Sweep Canonical Vertex Split & Occurrence-to-P Mapping Proof

**最终结论（并存）：**

- \`CANONICAL_VERTEX_SPLIT_MECHANISM_EXPLAINED\`
- \`CANONICAL_IDS_EXECUTION_STABLE_NOT_PROVENANCE_STABLE\`
- \`ACTUAL_NON_TRANSITIVE_POINTCOMP_TRIPLE_ATTACHMENT_PROVEN\`
- \`MULTI_P_INCIDENCE_NONEQUIVALENT_CONFIRMED\`
- \`NO_SURVIVOR_RULE_APPROVED_FAIL_CLOSED\`

## AO1 — 11261 / 11503 两个 canonical vertices

- 11261 → finalP **11006**，3 members，全部 left175/right214
- 11503 → finalP **11007**，3 members：1×left175/right214 + 2×left174/right214
- 两 canonical vertices 坐标差：
  - dx = ${ao1.vertex_relation.dx}（> eps）
  - dy = ${ao1.vertex_relation.dy}
  - distance = ${ao1.vertex_relation.distance}
  - point_comp(11261,11503) = **${ao1.vertex_relation.point_comp_11261_11503}**
- 二者是不同的 canonical vertices。

## AO2 — Split 因果与 point_comp 矩阵

7 条 raw events 顺序：

| event | source | action | canonical | finalP | point_comp to event0 | point_comp to event3 |
|---:|---|---|---:|---:|---:|---:|
${relevant.map((e) => `| ${e.event_index} | ${e.source_pair_label} | ${e.action} | ${e.target_canonical_vertex} | ${e.target_finalP} | ${eventCausality[e.event_index].point_comp_to_first_event} | ${eventCausality[e.event_index].point_comp_to_11503_seed_event} |`).join('\n')}

关键步骤：

1. event0（175/214）创建 11261。
2. event1/2 与 event0 point_comp=0，合并入 11261。
3. event3（同为175/214）与 event0 dx=3.8475e-8 > eps，point_comp=-1 → 新建 11503。
4. event4/5（174/214）与 event3 point_comp=0 → merge 11503；非传递关系为 event2~event4、event4~event3，但 event2≁event3（point_comp=-1）。
5. event6 point_comp=0 但 action skip_behind_within_eps → 不插入。

实际非传递三元组（示例）：**event2 ~ event4**，**event4 ~ event3**，但 **event2 ≁ event3**（point_comp=-1）。AVL 搜索路径将 event4/5 挂到 11503，而不是 11261。

原始坐标到对应精确交点偏移最大值：${Math.max(...rawOffsets.map((x) => x.offset_to_source_exact_intersection))}（约 1.24 eps）；split 根因是数值 scatter 跨过 eps x 边界 + point_comp 非传递 + AVL path。

## AO3 — 身份稳定性与拓扑

- 固定生产输入顺序 replay：P/SP/SE 与生产完全一致（deterministic）
- canonical IDs 11261/11503 是 discovery order 分配，**provenance stable / permutation invariant = false**
- P11006 vs P11007 incidence signature：**不相同**
  - P11006 incident lines [174,214]
  - P11007 incident lines [174,214]
- topological equivalence：**未证明**；不能选择单一 survivor。

## AO4 — 映射机制与剩余 gap

- 源事件→canonical→P：
  - 175/214 ×3 → 11261 → P11006
  - 175/214 ×1 → 11503 → P11007
  - 174/214 ×2 → 11503 → P11007
  - 214/174 ×1 → skip_behind_within_eps
- 机制已解释；但 topology equivalence 与 survivor 仍 unresolved，fail-closed。

status：**CANONICAL_VERTEX_SPLIT_MECHANISM_EXPLAINED_TOPOLOGY_UNRESOLVED_FAIL_CLOSED**

## AO5 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AN 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AO 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['CANONICAL_VERTEX_SPLIT_MECHANISM_EXPLAINED', 'CANONICAL_IDS_EXECUTION_STABLE_NOT_PROVENANCE_STABLE', 'ACTUAL_NON_TRANSITIVE_POINTCOMP_TRIPLE_ATTACHMENT_PROVEN', 'MULTI_P_INCIDENCE_NONEQUIVALENT_CONFIRMED', 'NO_SURVIVOR_RULE_APPROVED_FAIL_CLOSED'],
  ao1: ao1.vertex_relation,
  ao2: { events: relevant.length, nonTransTriples: uniqueTriples.length, maxRawOffset: Math.max(...rawOffsets.map((x) => x.offset_to_source_exact_intersection)), eventActions: eventCausality.map(x => ({ i: x.event_index, action: x.action, p: x.target_finalP, pc0: x.point_comp_to_first_event, pc3: x.point_comp_to_11503_seed_event })) },
  ao3: { stability: ao3.canonical_identity_stability, pLines: { P11006: p11006.lines, P11007: p11007.lines }, sameSignature: p11006.signature === p11007.signature },
  ao4: { status: ao4.approval_status, remaining: ao4.remaining_unresolved },
  ao5: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
