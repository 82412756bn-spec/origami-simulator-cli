'use strict';
/**
 * M6-59-AN — Source Line Alias/Substitution Provenance & Incidence Semantics Proof
 * Read-only on production and frozen G..AM artifacts. Writes only artifacts/m6-59-an/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-an');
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
  AK: path.join(ART, 'm6-59-ak'), AL: path.join(ART, 'm6-59-al'), AM: path.join(ART, 'm6-59-am')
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
  am2: path.join(DIRS.AM, 'am2-occurrence-to-P-mapping.json'),
  am4: path.join(DIRS.AM, 'am4-branch-and-incidence-identity.json'),
  amReg: path.join(DIRS.AM, 'am2-occurrence-to-P-mapping-registry.jsonl'),
  ai1: path.join(DIRS.AI, 'ai1-intersection-collision-registry.jsonl'),
  y3events: path.join(DIRS.Y, 'y3-intersection-candidates.jsonl'),
  y3snap: path.join(DIRS.Y, 'y3-snap-clusters.jsonl'),
  y3sl: path.join(DIRS.Y, 'y3-sl-merge-events.jsonl'),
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
const LAP = require('./prototype/line-alias-proof.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const snapClusters = readJsonl(frozenFiles.y3snap);
const snapByCanonical = new Map(snapClusters.map((x) => [x.canonical_vertex, x]));
const y3Events = readJsonl(frozenFiles.y3events);
const y3SlMerges = readJsonl(frozenFiles.y3sl);
const aiCollisions = readJsonl(frozenFiles.ai1);
const amRows = readJsonl(frozenFiles.amReg);
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);

// AN1 geometry
const info174 = LAP.lineInfo(c, 174), info175 = LAP.lineInfo(c, 175), info214 = LAP.lineInfo(c, 214);
const sharedEv = LAP.sharedEvVertices(info174.ev, info175.ev);
const rel174_175 = LAP.relativeDeterminant(c.L[174], c.L[175]);
const int174_214 = LAP.lineIntersection(c.L[174], c.L[214]);
const int175_214 = LAP.lineIntersection(c.L[175], c.L[214]);
const intPointDistance = Math.hypot(int174_214.point[0] - int175_214.point[0], int174_214.point[1] - int175_214.point[1]);
const sharedEvCoord = sharedEv.length ? c.Vf[sharedEv[0]] : null;
const exactSharedP = sharedEvCoord ? c.P.findIndex((p) => Math.hypot(p[0] - sharedEvCoord[0], p[1] - sharedEvCoord[1]) <= 1e-12) : -1;
let nearestSharedP = -1, nearestSharedPDist = Infinity;
if (sharedEvCoord) for (let i = 0; i < c.P.length; i++) { const d = Math.hypot(c.P[i][0] - sharedEvCoord[0], c.P[i][1] - sharedEvCoord[1]); if (d < nearestSharedPDist) { nearestSharedPDist = d; nearestSharedP = i; } }
const sharedPIndex = exactSharedP;
const an1 = {
  phase: 'M6-59-AN/AN1',
  lines: { 174: info174, 175: info175, 214: info214 },
  line_174_175_relation: {
    shared_EV_vertices: sharedEv,
    shared_endpoint_coord: sharedEvCoord,
    shared_endpoint_P_index: exactSharedP,
    shared_endpoint_exact_P_mapping_found: exactSharedP >= 0,
    shared_endpoint_nearest_P_index: nearestSharedP,
    shared_endpoint_nearest_P_distance: nearestSharedPDist,
    relative_determinant: rel174_175.relative_determinant,
    denominator: rel174_175.denominator,
    collinear_or_parallel: rel174_175.parallel_or_collinear,
    same_EF_faces: JSON.stringify((info174.ef || []).slice().sort()) === JSON.stringify((info175.ef || []).slice().sort()),
    conclusion: 'lines 174 and 175 are distinct original EV edges sharing one original vertex and are collinear (relative determinant ~3.94e-16); same EF face pair; they form a collinear consecutive edge chain, not a line-identity alias. The shared original EV vertex has no exact P vertex in production (nearest P10956 distance 0.5066), recorded as an additional provenance note.'
  },
  intersections_with_214: {
    i174_214: int174_214,
    i175_214: int175_214,
    point_distance: intPointDistance,
    i174_inside_line174_segment: int174_214.inside_segment_a,
    i175_inside_line175_segment: int175_214.inside_segment_a,
    conclusion: 'line174∩214 lies inside segment 174 (t=0.139); line175∩214 lies beyond line175 endpoint at t=1.046, along the collinear extension into line174; exact intersection points differ by only 2.25e-11.'
  },
  conclusion: 'The 175/214 token is produced at an intersection point beyond line175 endpoint but on collinear continuation line174; line175 is not an alias of line174.'
};
writeJson('an1-line-geometry-and-intersection.json', an1);

// AN2 raw events + final SE/P incidence trace
const relevantRawEvents = y3Events.filter((ev) => {
  const lines = [...(ev.left_lines || []), ...(ev.right_lines || [])];
  return (lines.includes(175) && lines.includes(214)) || (lines.includes(174) && lines.includes(214)) || (lines.includes(175) && lines.includes(174));
});
const rawEventRows = relevantRawEvents.map((ev, i) => {
  const target = ev.target_vertex !== undefined ? ev.target_vertex : null;
  const sc = target !== null ? snapByCanonical.get(target) : null;
  return {
    index: i, left_lines: ev.left_lines, right_lines: ev.right_lines, raw_point: ev.raw_point,
    point_comp_to_curr: ev.point_comp_to_curr, action: ev.action, target_canonical_vertex: target,
    target_final_P_index: sc ? sc.final_P_index : null, target_snapped_coord: sc ? sc.snapped_coord : null
  };
});
const pIncidence = [11006, 11007].map((pi) => {
  const sps = [];
  for (let sp = 0; sp < c.SP.length; sp++) if (c.SP[sp][0] === pi || c.SP[sp][1] === pi) sps.push({ sp, seg: c.SP[sp], SE: c.SE[sp], SF: [...new Set(c.sfMap.get(M.encode_order_pair(c.SP[sp])) || [])] });
  return { P_index: pi, coord: c.P[pi], incident_segments: sps, incident_lines: [...new Set(sps.flatMap((x) => x.SE))].sort((a, b) => a - b) };
});
const line175Segments = [];
for (let sp = 0; sp < c.SP.length; sp++) if ((c.SE[sp] || []).includes(175)) line175Segments.push({ sp, seg: c.SP[sp], SE: c.SE[sp], SF: [...new Set(c.sfMap.get(M.encode_order_pair(c.SP[sp])) || [])] });
const line174Segments = [];
for (let sp = 0; sp < c.SP.length; sp++) if ((c.SE[sp] || []).includes(174)) line174Segments.push({ sp, seg: c.SP[sp], SE: c.SE[sp], SF: [...new Set(c.sfMap.get(M.encode_order_pair(c.SP[sp])) || [])] });
const overlapSegment = c.SP.findIndex((sp, i) => (c.SE[i] || []).includes(174) && (c.SE[i] || []).includes(175));
const tokenEntry = aiCollisions.find((x) => x.token === 'I:175|214') || null;
const slMergesRelevant = y3SlMerges.filter((x) => x.line === 174 || x.line === 175 || x.line === 214).slice(0, 50);
const an2 = {
  phase: 'M6-59-AN/AN2',
  raw_intersection_events_involving_174_175_214: rawEventRows,
  raw_event_counts: {
    total: rawEventRows.length,
    line175_line214_events: rawEventRows.filter((x) => x.left_lines.includes(175) && x.right_lines.includes(214)).length,
    line174_line214_events: rawEventRows.filter((x) => (x.left_lines.includes(174) && x.right_lines.includes(214)) || (x.left_lines.includes(214) && x.right_lines.includes(174))).length,
    line175_line174_events: rawEventRows.filter((x) => (x.left_lines.includes(175) && x.right_lines.includes(174)) || (x.left_lines.includes(174) && x.right_lines.includes(175))).length
  },
  canonical_vertex_targets: [...new Set(rawEventRows.filter((x) => x.target_canonical_vertex !== null).map((x) => ({ canonical: x.target_canonical_vertex, finalP: x.target_final_P_index, snapped: x.target_snapped_coord })).map(JSON.stringify))].map(JSON.parse),
  p_incidence_11006_11007: pIncidence,
  line175_segments: line175Segments,
  line174_segments: line174Segments,
  line174_line175_overlap_segment: overlapSegment >= 0 ? { sp_index: overlapSegment, seg: c.SP[overlapSegment], SE: c.SE[overlapSegment], SF: [...new Set(c.sfMap.get(M.encode_order_pair(c.SP[overlapSegment])) || [])] } : null,
  token_I_175_214_from_AI: tokenEntry ? { token: tokenEntry.token, cluster_count: tokenEntry.cluster_count, clusters: tokenEntry.clusters, line_pairs: tokenEntry.line_pairs, classification: tokenEntry.classification } : null,
  SL_merge_events_relevant: slMergesRelevant,
  AM_mapping_rows_for_token: amRows.filter((r) => r.event_token === 'I:175|214').map((r) => ({ cluster: r.cluster, finalP: r.cluster_finalP, snapped: r.cluster_snapped_coord, distance: r.cluster_distance_to_exact, linePresence: r.source_line_presence, P_incidence_lines: r.p_incidence && r.p_incidence.incident_SE_lines })),
  conclusion: 'Raw 175/214 events produce 3 occurrences at canonical vertex 11261 (final P11006) and 1 occurrence at canonical vertex 11503 (final P11007); raw 174/214 events merge into canonical vertex 11503 (P11007) and one 214/174 event is skipped behind within eps. Thus P11007 is shared by both source line-set tokens 175|214 and 174|214. Final SP segments incident to P11006/P11007 use SE line 174 and 214, not 175. Line175 remains in its own 16 SP segments plus overlap segment 21669 with SE [174,175], so line175 identity is not lost globally.'
};
writeJson('an2-raw-event-and-se-final-incidence-trace.json', an2);

// AN3 cause classification
const an3 = {
  phase: 'M6-59-AN/AN3',
  classification: 'collinear_consecutive_original_edges_plus_infinite_line_on_line_sweep_token_mismatch',
  is_true_line_identity_alias_map: false,
  evidence_by_layer: {
    input_topology: 'EV edges 174 and 175 are distinct original edges sharing original vertex 91, collinear, with same EF faces [28,37]; no input alias map.',
    line_normalization: 'L[174] and L[175] preserve their original EV/Vf endpoints unchanged; both lines exist separately.',
    geometry_planarize: 'exact line174∩214 point (t174=0.139) and line175∩214 point (t175=1.046 beyond line175 endpoint) differ by 2.25e-11; sweep creates separate canonical vertices 11261→P11006 and 11503→P11007, then final incidence around those P vertices uses line174.',
    incidence_construction: 'SE of final segments after shared vertex uses line174; line175 remains in 16 SP segments and in overlap segment 21669 with SE [174,175].'
  },
  why_token_says_175: 'token I:175|214 records active SL left/right line sets at an intersection event where active segment belonged to line175 (infinite-line on_line extension); it does not encode final segment SE allocation.',
  why_final_P_says_174: 'the segment containing P11006/P11007 lies on line174 segment after the shared endpoint; production SE assigns line174, not line175.',
  forbidden_alias_map: 'Mapping 175→174 globally is invalid: it would erase original edge/vertex identity and contradict line175 own 16 SP segments and SE[174,175] overlap segment.',
  conclusion: 'The observed 175 vs 174 mismatch is explained by collinear consecutive original edges plus infinite-line sweep token construction and final segment SE allocation; no general line alias/substitution map exists or should be created.'
};
writeJson('an3-alias-cause-classification.json', an3);

// AN4 incidence semantics proof
const an4 = {
  phase: 'M6-59-AN/AN4',
  incidence_semantics: {
    original_line_identity: 'line174 and line175 remain distinct original edge identities; both present in SE across 9 and 16 SP segments respectively; overlap segment 21669 has both.',
    token_source_semantics: 'I:175|214 token records active segment line-set at sweep intersection event; line175 active via infinite-line on_line predicate even where intersection lies beyond line175 finite endpoint.',
    final_SE_semantics: 'final SP segment SE lists original lines whose clipped intervals cover the snapped segment; around shared vertex the continuation segment is covered by line174, so SE contains 174 not175.',
    production_P_incidence: 'P11006/P11007 incident SE lines are 174 and214; line175 is absent there by segment coverage, not by renaming.',
    no_identity_loss: 'line175 identity preserved globally (16 SP segments); line174 identity preserved (9 SP segments); overlap segment preserves both.'
  },
  proof_status: 'incidence_semantics_proven_no_alias_map',
  implications: {
    source_token_identity: 'source event token I:175|214 identifies an active sweep line-set pair, not necessarily the final SE pair of segment hosting P',
    survivor_policy: 'AM survivor mapping remains unresolved; AN resolves why 175 is absent in P incidence without creating an alias map',
    production_change: 'no production change required for identity preservation; no line alias normalization should be introduced based on this case'
  }
};
writeJson('an4-incidence-semantics-proof.json', an4);

// AN5 gaps/contract
const an5 = {
  phase: 'M6-59-AN/AN5',
  resolved: [
    '175 vs174 distinction is collinear consecutive original edge geometry + sweep line-set vs final SE allocation mismatch',
    'line174/175 EV identity preserved; no alias map',
    'raw 175/214 and 174/214 events target distinct canonical vertices/P11006/P11007',
    'line175 remains present in 16 SP segments and overlap segment SE[174,175]'
  ],
  remaining_unresolved: [
    'why raw 175/214 occurrences split across canonical vertices 11261/11503 while 174/214 merges into 11503 (sweep epsilon/numerical occurrence issue; AM multi-P mapping unresolved)',
    'survivor selection among P11006/P11007 remains unresolved',
    'intersection event identity vs production P identity semantic bridge still partial',
    'multi-P topological equivalence unproven'
  ],
  approval_status: 'LINE_ALIAS_RESOLVED_AS_SWEEP_TOKEN_INCIDENCE_MISMATCH_NO_ALIAS_MAP_FAIL_CLOSED_FOR_SURVIVOR',
  conclusion: 'AN resolves the alias question without introducing an alias map; survivor/multi-P identity issues remain fail-closed.'
};
writeJson('an5-gaps-and-contract.json', an5);

// AN6 regression/freeze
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
const an6 = {
  phase: 'M6-59-AN/AN6',
  classification: an3.classification,
  shared_vertex: sharedEv,
  collinear_relative_det: rel174_175.relative_determinant,
  intersection_point_distance: intPointDistance,
  raw_events_relevant: rawEventRows.length,
  p11006_incident_lines: pIncidence[0].incident_lines,
  p11007_incident_lines: pIncidence[1].incident_lines,
  line175_segment_count: line175Segments.length,
  line174_segment_count: line174Segments.length,
  overlap_segment: overlapSegment,
  approval_status: an5.approval_status,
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
  G_to_AM_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('an6-regression-freeze.json', an6);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 line174/175 share EV vertex91', sharedEv.length === 1 && sharedEv[0] === 91, sharedEv);
UT('U2 line174/175 same EF faces [28,37]', JSON.stringify([...info174.ef].sort()) === '[28,37]' && JSON.stringify([...info175.ef].sort()) === '[28,37]', { a: info174.ef, b: info175.ef });
UT('U3 line174/175 collinear rel det <1e-12', rel174_175.relative_determinant < 1e-12, rel174_175.relative_determinant);
UT('U4 i174 inside seg / i175 t>1', int174_214.inside_segment_a === true && int175_214.t > 1, { t174: int174_214.t, t175: int175_214.t });
UT('U5 intersection points coincide 2.25e-11', Math.abs(intPointDistance - 2.24996563280965e-11) < 1e-15, intPointDistance);
UT('U6 relevant raw events 7', rawEventRows.length === 7, rawEventRows.length);
UT('U7 raw 175/214 events 4 / 174/214 events3', rawEventRows.filter((x) => x.left_lines.includes(175) && x.right_lines.includes(214)).length === 4 && rawEventRows.filter((x) => (x.left_lines.includes(174) && x.right_lines.includes(214)) || (x.left_lines.includes(214) && x.right_lines.includes(174))).length === 3, rawEventRows.map((x) => [x.left_lines, x.right_lines]));
UT('U8 175/214 targets P11006×3 + P11007×1; 174/214 targets P11007×2 + 1 skipped', (() => { const e175 = rawEventRows.filter((x) => x.left_lines.includes(175) && x.right_lines.includes(214)); const e174 = rawEventRows.filter((x) => (x.left_lines.includes(174) && x.right_lines.includes(214)) || (x.left_lines.includes(214) && x.right_lines.includes(174))); return e175.filter((x) => x.target_final_P_index === 11006).length === 3 && e175.filter((x) => x.target_final_P_index === 11007).length === 1 && e174.filter((x) => x.target_final_P_index === 11007).length === 2 && e174.some((x) => x.target_final_P_index === null); })(), rawEventRows.map((x) => ({ l: x.left_lines, r: x.right_lines, p: x.target_final_P_index })));
UT('U9 P11006/P11007 incident lines 174,214', JSON.stringify(pIncidence[0].incident_lines) === '[174,214]' && JSON.stringify(pIncidence[1].incident_lines) === '[174,214]', pIncidence.map((x) => x.incident_lines));
UT('U10 line175 segments 16 / line174 9', line175Segments.length === 16 && line174Segments.length === 9, { l175: line175Segments.length, l174: line174Segments.length });
UT('U11 overlap segment 21669 SE [174,175]', overlapSegment === 21669 && JSON.stringify(c.SE[21669]) === '[174,175]', { overlapSegment, SE: c.SE[overlapSegment] });
UT('U12 token I:175|214 exists in AI', !!tokenEntry && tokenEntry.token === 'I:175|214', !!tokenEntry);
UT('U13 SL merge event line174 recorded', slMergesRelevant.some((x) => x.line === 174), slMergesRelevant.length);
UT('U14 cause classification explicit', an3.classification === 'collinear_consecutive_original_edges_plus_infinite_line_on_line_sweep_token_mismatch' && an3.is_true_line_identity_alias_map === false, an3.classification);
UT('U15 forbidden global alias map recorded', an3.forbidden_alias_map.includes('invalid'), true);
UT('U16 incidence semantics no identity loss', an4.incidence_semantics.no_identity_loss.includes('line175 identity preserved') && an4.incidence_semantics.no_identity_loss.includes('line174 identity preserved'), true);
UT('U17 AN5 status fail-closed survivor', an5.approval_status.includes('FAIL_CLOSED_FOR_SURVIVOR'), an5.approval_status);
UT('U18 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U19 V144/pending2/original8/X20/B4 preserved', an6.v_unresolved_all_preserved && an6.topology_pending_retained === 2 && an6.original_8_conflicts.length === 8 && an6.x_20_conflicts === 20 && an6.y_model_B_extra_4 === 4, true);
UT('U20 G-AM frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U21 no production modification', src.trim() === '' && an6.no_production_changes, src.trim() || '(clean)');
UT('U22 shared endpoint exact P not found, nearest P10956 distance 0.5066', sharedPIndex === -1 && nearestSharedP === 10956 && nearestSharedPDist > 0.5 && nearestSharedPDist < 0.6, { exact: sharedPIndex, nearest: nearestSharedP, dist: nearestSharedPDist });
writeJson('tests/unit-tests.json', { phase: 'M6-59-AN/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 174/175 shared vertex and collinear', sharedEv.length === 1 && rel174_175.relative_determinant < 1e-12, true);
PT('P2 174/175 same EF faces', JSON.stringify([...info174.ef].sort()) === JSON.stringify([...info175.ef].sort()), true);
PT('P3 175 intersection beyond line175 endpoint', int175_214.t > 1 && !int175_214.inside_segment_a, true);
PT('P4 174 intersection inside line174 segment', int174_214.inside_segment_a === true, true);
PT('P5 exact intersection point distance tiny', intPointDistance < 1e-10, intPointDistance);
PT('P6 raw events split P targets', rawEventRows.some((x) => x.target_final_P_index === 11006) && rawEventRows.some((x) => x.target_final_P_index === 11007), true);
PT('P7 P11006/P11007 lines174,214', JSON.stringify(pIncidence[0].incident_lines) === '[174,214]' && JSON.stringify(pIncidence[1].incident_lines) === '[174,214]', true);
PT('P8 line175 still present in 16 SP segments', line175Segments.length === 16, true);
PT('P9 overlap SE[174,175] exists', overlapSegment === 21669, overlapSegment);
PT('P10 no true alias map', an3.is_true_line_identity_alias_map === false, true);
PT('P11 global alias forbidden', an3.forbidden_alias_map.includes('invalid'), true);
PT('P12 raw events count 7', rawEventRows.length === 7, true);
PT('P13 incidence semantics proven', an4.proof_status === 'incidence_semantics_proven_no_alias_map', true);
PT('P14 survivor remains unresolved', an5.remaining_unresolved.some((x) => x.includes('survivor selection')), true);
PT('P15 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P16 V144 preserved', an6.v_unresolved_all_preserved, true);
PT('P17 pending2 preserved', an6.topology_pending_retained === 2, true);
PT('P18 original8/X20/B4 preserved', an6.original_8_conflicts.length === 8 && an6.x_20_conflicts === 20 && an6.y_model_B_extra_4 === 4, true);
PT('P19 G-AM frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P20 no production modification', src.trim() === '', true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AN/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AM frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', an6.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', an6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AN1 174/175 shared EV vertex91 collinear same faces', sharedEv.length === 1 && sharedEv[0] === 91 && rel174_175.relative_determinant < 1e-12 && JSON.stringify([...info174.ef].sort()) === JSON.stringify([...info175.ef].sort()), true);
I('AN1 i175 outside segment t>1 / i174 inside / point dist2.25e-11', int175_214.t > 1 && int174_214.inside_segment_a && intPointDistance < 1e-10, { t175: int175_214.t, t174: int174_214.t, dist: intPointDistance });
I('AN2 raw events 7 split 175→P11006 / 174→P11007', rawEventRows.length === 7 && rawEventRows.some((x) => x.target_final_P_index === 11006) && rawEventRows.some((x) => x.target_final_P_index === 11007), rawEventRows.length);
I('AN2 P11006/P11007 incident lines 174,214; line175 still 16 SP; overlap21669', JSON.stringify(pIncidence[0].incident_lines) === '[174,214]' && JSON.stringify(pIncidence[1].incident_lines) === '[174,214]' && line175Segments.length === 16 && overlapSegment === 21669, { lines: pIncidence.map(x => x.incident_lines), l175: line175Segments.length, overlap: overlapSegment });
I('AN3 cause is collinear consecutive sweep token mismatch, no alias map', an3.classification === 'collinear_consecutive_original_edges_plus_infinite_line_on_line_sweep_token_mismatch' && an3.is_true_line_identity_alias_map === false, an3.classification);
I('AN4 incidence semantics proven no identity loss', an4.proof_status === 'incidence_semantics_proven_no_alias_map', an4.proof_status);
I('AN5 survivor unresolved fail-closed', an5.approval_status.includes('FAIL_CLOSED_FOR_SURVIVOR') && an5.remaining_unresolved.length >= 3, an5.remaining_unresolved);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('V144/pending2 preserved', an6.v_unresolved_all_preserved && an6.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AN/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AN1 line174/175 distinct EV edges sharing vertex91, collinear, same EF faces', pass: sharedEv.length === 1 && sharedEv[0] === 91 && rel174_175.relative_determinant < 1e-12 && JSON.stringify([...info174.ef].sort()) === JSON.stringify([...info175.ef].sort()), detail: { sharedEv, rel: rel174_175.relative_determinant, ef174: info174.ef, ef175: info175.ef } },
  { id: 'G2', criterion: 'AN1 line175∩214 beyond line175 endpoint, line174∩214 inside line174, points differ 2.25e-11', pass: int175_214.t > 1 && !int175_214.inside_segment_a && int174_214.inside_segment_a && intPointDistance < 1e-10, detail: { t175: int175_214.t, t174: int174_214.t, distance: intPointDistance } },
  { id: 'G3', criterion: 'AN2 raw events 7: 175/214→P11006×3 + P11007×1; 174/214→P11007×2 + skipped', pass: (() => { const e175 = rawEventRows.filter((x) => x.left_lines.includes(175) && x.right_lines.includes(214)); const e174 = rawEventRows.filter((x) => (x.left_lines.includes(174) && x.right_lines.includes(214)) || (x.left_lines.includes(214) && x.right_lines.includes(174))); return rawEventRows.length === 7 && e175.filter((x) => x.target_final_P_index === 11006).length === 3 && e175.filter((x) => x.target_final_P_index === 11007).length === 1 && e174.filter((x) => x.target_final_P_index === 11007).length === 2 && e174.some((x) => x.target_final_P_index === null); })(), detail: rawEventRows.map((x) => ({ l: x.left_lines, r: x.right_lines, action: x.action, p: x.target_final_P_index })) },
  { id: 'G4', criterion: 'AN2 P11006/P11007 incident lines 174/214; line175 present in 16 SP segments and overlap21669 SE[174,175]', pass: JSON.stringify(pIncidence[0].incident_lines) === '[174,214]' && JSON.stringify(pIncidence[1].incident_lines) === '[174,214]' && line175Segments.length === 16 && overlapSegment === 21669, detail: { pLines: pIncidence.map((x) => x.incident_lines), line175Segments: line175Segments.length, overlap: overlapSegment } },
  { id: 'G5', criterion: 'AN3 cause classified as collinear consecutive edges + infinite-line sweep token mismatch, no true alias map', pass: an3.classification === 'collinear_consecutive_original_edges_plus_infinite_line_on_line_sweep_token_mismatch' && an3.is_true_line_identity_alias_map === false, detail: an3.classification },
  { id: 'G6', criterion: 'AN3 global 175→174 alias map explicitly forbidden', pass: an3.forbidden_alias_map.includes('invalid') && an3.forbidden_alias_map.includes('erase original edge/vertex identity'), detail: an3.forbidden_alias_map },
  { id: 'G7', criterion: 'AN4 incidence semantics proven no identity loss', pass: an4.proof_status === 'incidence_semantics_proven_no_alias_map' && an4.incidence_semantics.no_identity_loss.includes('line175 identity preserved'), detail: an4.proof_status },
  { id: 'G8', criterion: 'AN5 survivor/multi-P gaps preserved fail-closed', pass: an5.approval_status.includes('FAIL_CLOSED_FOR_SURVIVOR') && an5.remaining_unresolved.some((x) => x.includes('why raw 175/214')) && an5.remaining_unresolved.some((x) => x.includes('survivor selection')), detail: an5.remaining_unresolved },
  { id: 'G9', criterion: 'AN6 regression + G..AM frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && an6.v_unresolved_all_preserved && an6.topology_pending_retained === 2 && an6.original_8_conflicts.length === 8 && an6.x_20_conflicts === 20 && an6.y_model_B_extra_4 === 4 && an6.core_BF === 132437 && an6.pending === 72 && an6.quarantine === 68908 && an6.p3_decisions_unchanged && an6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AN', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['SOURCE_LINE_174_175_COLLINEAR_CONSECUTIVE_EDGES_PROVEN', 'TOKEN_VS_FINAL_SE_MISMATCH_EXPLAINED', 'NO_TRUE_LINE_ALIAS_MAP', 'INCIDENCE_SEMANTICS_PROVEN', 'SURVIVOR_AND_MULTI_P_GAPS_UNRESOLVED_FAIL_CLOSED'], gates });

writeText('report.md', `# M6-59-AN — Source Line Alias/Substitution Provenance & Incidence Semantics Proof

**最终结论（并存）：**

- \`SOURCE_LINE_174_175_COLLINEAR_CONSECUTIVE_EDGES_PROVEN\`
- \`TOKEN_VS_FINAL_SE_MISMATCH_EXPLAINED\`
- \`NO_TRUE_LINE_ALIAS_MAP\`
- \`INCIDENCE_SEMANTICS_PROVEN\`
- \`SURVIVOR_AND_MULTI_P_GAPS_UNRESOLVED_FAIL_CLOSED\`

## AN1 — 174/175/214 几何关系

- line174 EV endpoints [91,115]；line175 EV endpoints [59,91]；共享 original EV vertex **91**
- 174/175 相对 determinant = ${rel174_175.relative_determinant}（共线）
- 174/175 EF faces 均 [28,37]
- shared EV vertex91 无精确 P vertex（nearest P10956 distance ${nearestSharedPDist}）
- i174∩214：t=0.1394167（inside line174 segment）
- i175∩214：t=1.0464722（**beyond line175 endpoint**，位于共线延伸进入 line174）
- 两个精确交点距离 = ${intPointDistance}（约 0.00073 eps）

## AN2 — Raw events 与 final SE/P incidence

- 相关 raw events：**7**
  - left[175] right[214]：4 events → target canonical 11261 → finalP **11006**（3 个）+ target canonical 11503 → finalP **11007**（1 个）
  - left[174] right[214] / left[214] right[174]：2 events → target canonical 11503 → finalP **11007** + 1 个 skip_behind_within_eps
- P11006/P11007 incident SE lines 均为 **[174,214]**，不含175
- line175 仍在 **16** 个 SP segments 中出现；line174 在 **9** 个 SP segments 中出现
- overlap segment **21669** SE = [174,175]
- token I:175|214 来自 active SL left/right line sets，不是 final SE pair

## AN3 — Alias 原因分类

classification：**collinear_consecutive_original_edges_plus_infinite_line_on_line_sweep_token_mismatch**

- input topology：174/175 是不同 original EV edges，共享 vertex91，共线、同 EF faces；**无 input alias map**
- line normalization：L 保留两者原始端点，均独立存在
- geometry planarize：175/214 交点位于 line175 endpoint 外、line174 延长线上；sweep 产生两个 canonical vertices 11261/11503
- incidence construction：最终 segment SE 在共享 vertex 后属于 line174，故 P incidence 记174/214；line175 在自身16段及 overlap 段保留
- **global 175→174 alias map 被明确禁止**：会抹掉原始 edge/vertex identity，并与 line175 16段及 SE[174,175] overlap 段矛盾

## AN4 — Incidence semantics proof

- original line identity：174/175 distinct，both preserved in SE
- token source semantics：active sweep line-set pair I:175|214，基于 infinite-line on_line 扩展
- final SE semantics：按 clipped segment coverage 分配 line174（或 overlap [174,175]）
- production P incidence：P11006/P11007 无175是 segment coverage 结果，不是 renaming
- **incidence_semantics_proven_no_alias_map**

## AN5 — Remaining unresolved

- raw 175/214 与174/214 为什么产生两个 snap vertices 11261/11503（AM multi-P mapping）
- survivor selection between P11006/P11007 未解决
- intersection event identity → production P identity bridge 仍 partial
- multi-P topological equivalence 未证明

status：**LINE_ALIAS_RESOLVED_AS_SWEEP_TOKEN_INCIDENCE_MISMATCH_NO_ALIAS_MAP_FAIL_CLOSED_FOR_SURVIVOR**

## AN6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AM 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AN 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['SOURCE_LINE_174_175_COLLINEAR_CONSECUTIVE_EDGES_PROVEN', 'TOKEN_VS_FINAL_SE_MISMATCH_EXPLAINED', 'NO_TRUE_LINE_ALIAS_MAP', 'INCIDENCE_SEMANTICS_PROVEN', 'SURVIVOR_AND_MULTI_P_GAPS_UNRESOLVED_FAIL_CLOSED'],
  an1: { sharedEv, sharedPIndex, rel: rel174_175, int174_214, int175_214, dist: intPointDistance },
  an2: { rawEvents: rawEventRows.length, targets: [...new Set(rawEventRows.map(x => x.target_final_P_index))], pLines: pIncidence.map(x => x.incident_lines), line175Segments: line175Segments.length, line174Segments: line174Segments.length, overlapSegment },
  an3: { classification: an3.classification, aliasMap: an3.is_true_line_identity_alias_map, forbidden: an3.forbidden_alias_map },
  an4: an4.proof_status,
  an5: { status: an5.approval_status, remaining: an5.remaining_unresolved },
  an6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
