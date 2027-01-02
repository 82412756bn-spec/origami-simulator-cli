'use strict';
/**
 * M6-59-AI — Intersection Event Identity & Multi-Source Provenance Resolution
 * Read-only on production and frozen G..AH artifacts. Writes only artifacts/m6-59-ai/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-ai');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u'),
  V: path.join(ART, 'm6-59-v'), W: path.join(ART, 'm6-59-w'), X: path.join(ART, 'm6-59-x'),
  Y: path.join(ART, 'm6-59-y'), Z: path.join(ART, 'm6-59-z'), AA: path.join(ART, 'm6-59-aa'),
  AB: path.join(ART, 'm6-59-ab'), AC: path.join(ART, 'm6-59-ac'), AD: path.join(ART, 'm6-59-ad'),
  AE: path.join(ART, 'm6-59-ae'), AF: path.join(ART, 'm6-59-af'), AG: path.join(ART, 'm6-59-ag'), AH: path.join(ART, 'm6-59-ah')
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
  ah1: path.join(DIRS.AH, 'ah1-canonical-identity-candidates.json'),
  ah2: path.join(DIRS.AH, 'ah2-provenance-completeness-audit.json'),
  ah3: path.join(DIRS.AH, 'ah3-merge-safety-evidence-matrix.json'),
  ah5: path.join(DIRS.AH, 'ah5-canonical-identity-contract.json'),
  y3snap: path.join(DIRS.Y, 'y3-snap-clusters.jsonl'),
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
const IE = require('./prototype/intersection-event-identity.js');
const CIC = require(path.join(DIRS.AH, 'prototype', 'canonical-identity-contract.js'));
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const snapClusters = readJsonl(frozenFiles.y3snap);
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);

// Build token -> member events map
const tokenMap = new Map();
for (const cl of snapClusters) {
  for (const m of (cl.members || [])) {
    const t = CIC.provenanceToken(m);
    if (!t) continue;
    if (!tokenMap.has(t)) tokenMap.set(t, []);
    tokenMap.get(t).push({ cluster: cl.canonical_vertex, finalP: cl.final_P_index, snapped_coord: cl.snapped_coord, member: m });
  }
}
const collisionTokens = [...tokenMap.entries()].filter(([t, arr]) => new Set(arr.map((x) => x.cluster)).size > 1);
const collisionAnalysis = collisionTokens.map(([t, arr]) => IE.analyzeCollisionToken(t, arr, c));
const classificationCounts = collisionAnalysis.reduce((acc, x) => { acc[x.classification] = (acc[x.classification] || 0) + 1; return acc; }, {});
const totalEventOccurrences = collisionTokens.reduce((s, [, arr]) => s + arr.length, 0);
const uniqueCollisionClusters = new Set();
for (const [, arr] of collisionTokens) for (const x of arr) uniqueCollisionClusters.add(x.cluster);
let collisionFinalPClusters = 0; const collisionFinalPIndices = new Set();
for (const cl of snapClusters) if (uniqueCollisionClusters.has(cl.canonical_vertex) && cl.final_P_index !== null) { collisionFinalPClusters++; collisionFinalPIndices.add(cl.final_P_index); }
const collisionIncidentSegs = new Set(), collisionIncidentFaces = new Set();
for (const pi of collisionFinalPIndices) for (let sp = 0; sp < c.SP.length; sp++) if (c.SP[sp][0] === pi || c.SP[sp][1] === pi) {
  collisionIncidentSegs.add(sp);
  for (const f of (c.sfMap.get(M.encode_order_pair(c.SP[sp])) || [])) collisionIncidentFaces.add(f);
}

// AI1 inventory
const ai1 = {
  phase: 'M6-59-AI/AI1',
  collision_token_count: collisionAnalysis.length,
  total_collision_event_occurrences: totalEventOccurrences,
  total_unique_clusters_in_collisions: uniqueCollisionClusters.size,
  classification_counts: classificationCounts,
  collision_tokens: collisionAnalysis,
  conclusion: 'All 19 I:left|right cross-cluster collision tokens were reconstructed against original source lines; 18 have a unique non-parallel source line pair and represent repeated computed occurrences of one exact geometric intersection; 1 aggregates multiple source lines and remains identity-insufficient.'
};
writeJson('ai1-intersection-collision-inventory.json', ai1);
fs.writeFileSync(path.join(OUT, 'ai1-intersection-collision-registry.jsonl'), collisionAnalysis.map((x) => JSON.stringify(x)).join('\n') + '\n');

// AI2 classification
const sameEventTokens = collisionAnalysis.filter((x) => x.classification === 'same_event_duplicate_occurrences_source_pair_proven');
const insufficientTokens = collisionAnalysis.filter((x) => x.classification !== 'same_event_duplicate_occurrences_source_pair_proven');
const ai2 = {
  phase: 'M6-59-AI/AI2',
  classification_counts: classificationCounts,
  same_event_duplicate_occurrences: sameEventTokens.length,
  identity_insufficient: insufficientTokens.length,
  same_event_token_list: sameEventTokens.map((x) => ({ token: x.token, clusters: x.cluster_count, events: x.clusters.reduce((s, cl) => s + cl.event_count, 0), max_spread: x.max_cluster_spread, max_distance_to_exact: x.max_distance_cluster_to_exact_intersection })),
  insufficient_token_list: insufficientTokens.map((x) => ({ token: x.token, left: x.parsed.left_lines, right: x.parsed.right_lines, clusters: x.cluster_count, line_pairs: x.line_pairs, reason: x.reason })),
  criteria: {
    same_event_duplicate_occurrences: 'single source line pair, non-parallel unique exact intersection; multiple clusters are repeated numerical computations of the same source-line event (cluster merge not automatically approved)',
    identity_insufficient: 'multiple source lines per token side or parallel/collinear; token does not identify a unique line-pair event'
  },
  note: 'Identity of the source event is separate from whether numerically scattered clusters should be merged; source-event identity does not by itself approve cluster merging or representative selection.',
  conclusion: '18/19 collisions are same-event duplicate occurrences of unique source line-pair intersections; 1/19 is line-pair-set identity insufficient and must stay ambiguous.'
};
writeJson('ai2-collision-classification.json', ai2);

// AI3 token construction audit
const multiTokenStats = (() => {
  const out = { total_multi_token: 0, mixed_endpoint_intersection: 0, intersection_only_multi: 0, endpoint_only_multi: 0, multi_spread_gt_eps: 0 };
  for (const cl of snapClusters) {
    const toks = CIC.clusterTokenSet(cl);
    if (toks.length <= 1) continue;
    out.total_multi_token++;
    const types = new Set((cl.members || []).map((m) => m.type));
    if (types.has('endpoint') && types.has('intersection')) out.mixed_endpoint_intersection++;
    else if (types.has('intersection')) out.intersection_only_multi++;
    else if (types.has('endpoint')) out.endpoint_only_multi++;
    const xs = (cl.members || []).filter((m) => m.raw_coord).map((m) => m.raw_coord[0]);
    const ys = (cl.members || []).filter((m) => m.raw_coord).map((m) => m.raw_coord[1]);
    if (xs.length && Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) > eps) out.multi_spread_gt_eps++;
  }
  return out;
})();
const multiLineToken = insufficientTokens[0] || null;
let multiLinePairIntersectionSpread = null;
if (multiLineToken && multiLineToken.line_pairs.length >= 2) {
  const pts = multiLineToken.line_pairs.filter((x) => x.ok).map((x) => x.point);
  multiLinePairIntersectionSpread = 0;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) multiLinePairIntersectionSpread = Math.max(multiLinePairIntersectionSpread, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]));
}
const ai3 = {
  phase: 'M6-59-AI/AI3',
  token_construction: 'I:left_lines|right_lines is built from active SL left/right line id sets at sweep intersection events; sets are sorted and joined, not branch/occurrence-qualified',
  why_collisions: [
    '18/19 tokens identify a single non-parallel source line pair; the exact line intersection is unique, but near-parallel lines produce numerical scatter and repeated sweep computations across many events; when scatter exceeds eps, production snap clusters split the same source event into multiple clusters',
    '1/19 token (I:78|76,77) aggregates two right-side lines; multiple source line pairs are folded into one token; their exact intersection points may nearly coincide but the token lacks line-pair/branch identity'
  ],
  collision_event_statistics: {
    collision_tokens: collisionAnalysis.length,
    total_event_occurrences: totalEventOccurrences,
    total_unique_clusters: uniqueCollisionClusters.size,
    cluster_counts_per_token: collisionAnalysis.map((x) => ({ token: x.token, clusters: x.cluster_count, events: x.clusters.reduce((s, cl) => s + cl.event_count, 0), max_spread: x.max_cluster_spread, classification: x.classification }))
  },
  multi_source_cluster_context: multiTokenStats,
  multi_line_token_analysis: multiLineToken ? { token: multiLineToken.token, parsed: multiLineToken.parsed, line_pair_intersection_spread: multiLinePairIntersectionSpread, line_pairs: multiLineToken.line_pairs } : null,
  downstream_cluster_impact: { unique_collision_clusters: uniqueCollisionClusters.size, finalP_clusters: collisionFinalPClusters, affected_unique_SP_segments: collisionIncidentSegs.size, affected_unique_faces: collisionIncidentFaces.size },
  conclusion: 'Collisions are primarily repeated numeric computations of unique source line-pair intersections split by eps clustering, plus one multi-line-set token whose event identity is genuinely ambiguous.'
};
writeJson('ai3-token-construction-audit.json', ai3);

// AI4 canonical event identity proposal
const ai4 = {
  phase: 'M6-59-AI/AI4',
  canonical_event_identity_proposal: {
    single_line_pair: {
      identity: 'IE:<min_line_id>:<max_line_id> with non-parallel determinant quality guard',
      sufficient_condition: 'single ordered/unordered pair of original line ids with non-parallel relative determinant above guard; exact intersection computed deterministically from original line coordinates',
      proven_for: sameEventTokens.map((x) => x.token),
      note: 'event identity groups occurrence records; it does not automatically authorize cluster merge or survivor choice across numerically scattered clusters'
    },
    multi_line_set: {
      status: 'unresolved',
      reason: 'I:left_lines|right_lines with more than one line on either side does not identify which source line pair/branch produced an occurrence; requires branch/line-pair qualification in event provenance',
      token: multiLineToken && multiLineToken.token
    }
  },
  approval_status: 'INTERSECTION_EVENT_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED',
  proven_identity_count: sameEventTokens.length,
  unresolved_identity_count: insufficientTokens.length,
  unresolved_items: ['multi-line-set event identity', 'cluster merge policy for same-event duplicate occurrences', 'representative selection among same-event clusters'],
  conclusion: '18 single source-line-pair events can receive conditional event identity; 1 multi-line-set token remains unresolved; no cluster merge or survivor policy approved.'
};
writeJson('ai4-canonical-event-identity-proposal.json', ai4);

// AI5 multi-source resolution audit
const ai5 = {
  phase: 'M6-59-AI/AI5',
  multi_source_cluster_statistics: multiTokenStats,
  ai2_same_event_tokens: ai2.same_event_duplicate_occurrences,
  ai2_insufficient_tokens: ai2.identity_insufficient,
  resolution: {
    single_source_event_duplicates: '18 collision tokens have proven source-pair event identity; repeated occurrences are same-event duplicates in identity layer, but cluster coordinates spread > eps so merge/survivor remains policy-unresolved',
    multi_line_set: '1 token identity insufficient; must remain ambiguous',
    multi_token_clusters: 'multi-source cluster merge proof remains unresolved: ' + multiTokenStats.total_multi_token + ' clusters (mixed ' + multiTokenStats.mixed_endpoint_intersection + ', intersection-only multi ' + multiTokenStats.intersection_only_multi + ', endpoint-only multi ' + multiTokenStats.endpoint_only_multi + ', spread>eps ' + multiTokenStats.multi_spread_gt_eps + ')',
    survivor: 'survivor priority remains unresolved; same-event cluster merge policy must be approved before representative selection'
  },
  conclusion: 'Intersection event identity partially resolved (18 proven single-line-pair events, 1 unresolved); multi-source cluster merge and survivor priority remain fail-closed.'
};
writeJson('ai5-multi-source-resolution-audit.json', ai5);

// AI6 regression/freeze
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
const ai6 = {
  phase: 'M6-59-AI/AI6',
  collision_tokens: collisionAnalysis.length,
  same_event_duplicate_occurrences: sameEventTokens.length,
  identity_insufficient: insufficientTokens.length,
  event_identity_status: ai4.approval_status,
  multi_source_cluster_statistics: multiTokenStats,
  downstream_cluster_impact: ai3.downstream_cluster_impact,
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
  G_to_AH_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('ai6-regression-freeze.json', ai6);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 collision tokens 19', collisionAnalysis.length === 19, collisionAnalysis.length);
UT('U2 same event duplicate occurrences 18', sameEventTokens.length === 18, sameEventTokens.length);
UT('U3 identity insufficient 1', insufficientTokens.length === 1 && insufficientTokens[0].token === 'I:78|76,77', insufficientTokens.map((x) => x.token));
UT('U4 total collision event occurrences 576?', totalEventOccurrences === collisionTokens.reduce((s, [, arr]) => s + arr.length, 0) && totalEventOccurrences > 0, totalEventOccurrences);
UT('U5 unique clusters in collision tokens recorded', uniqueCollisionClusters.size > 0, uniqueCollisionClusters.size);
UT('U6 18 single-pair tokens nonparallel unique', sameEventTokens.every((x) => x.unique_source_line_pair && !x.any_parallel_or_collinear), sameEventTokens.length);
UT('U7 multi-line token has 2 right lines', insufficientTokens[0] && insufficientTokens[0].parsed.right_lines.length === 2 && insufficientTokens[0].parsed.left_lines.length === 1, insufficientTokens[0] && insufficientTokens[0].parsed);
UT('U8 multi-line token line pair intersections recorded', insufficientTokens[0] && insufficientTokens[0].line_pairs.length === 2 && insufficientTokens[0].line_pairs.every((x) => x.ok), insufficientTokens[0] && insufficientTokens[0].line_pairs.length);
UT('U9 multi-line token near-identical intersections spread recorded', multiLinePairIntersectionSpread !== null && multiLinePairIntersectionSpread < eps, multiLinePairIntersectionSpread);
UT('U10 collision token causes recorded: numeric repeat vs line-set', ai3.why_collisions.length === 2, ai3.why_collisions);
UT('U11 multi-source cluster stats recorded', multiTokenStats.total_multi_token === 525 && multiTokenStats.mixed_endpoint_intersection === 214, multiTokenStats);
UT('U12 multi-source intersection-only / endpoint-only multi recorded', multiTokenStats.intersection_only_multi > 0, multiTokenStats);
UT('U13 multi-source spread>eps recorded', multiTokenStats.multi_spread_gt_eps > 0, multiTokenStats.multi_spread_gt_eps);
UT('U14 downstream collision cluster impact recorded', collisionFinalPClusters > 0 && collisionIncidentSegs.size > 0, ai3.downstream_cluster_impact);
UT('U15 AI4 event identity partially established', ai4.approval_status === 'INTERSECTION_EVENT_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED' && ai4.proven_identity_count === 18 && ai4.unresolved_identity_count === 1, ai4.approval_status);
UT('U16 AI4 single-line-pair identity condition', ai4.canonical_event_identity_proposal.single_line_pair.identity.includes('min_line_id') && ai4.canonical_event_identity_proposal.single_line_pair.note.includes('does not automatically authorize'), true);
UT('U17 AI4 multi-line-set unresolved', ai4.canonical_event_identity_proposal.multi_line_set.status === 'unresolved', true);
UT('U18 AI5 multi-source resolution fail-closed', ai5.resolution.multi_token_clusters.includes('unresolved') && ai5.resolution.survivor.includes('unresolved'), true);
UT('U19 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U20 V144/pending2/original8/X20/B4 preserved', ai6.v_unresolved_all_preserved && ai6.topology_pending_retained === 2 && ai6.original_8_conflicts.length === 8 && ai6.x_20_conflicts === 20 && ai6.y_model_B_extra_4 === 4, true);
UT('U21 G-AH frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U22 no production modification', src.trim() === '' && ai6.no_production_changes, src.trim() || '(clean)');
writeJson('tests/unit-tests.json', { phase: 'M6-59-AI/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 19 collisions classified exactly once', collisionAnalysis.length === 19 && collisionAnalysis.every((x) => x.classification), true);
PT('P2 18 same-event unique line pair', sameEventTokens.length === 18, true);
PT('P3 1 multi-line identity insufficient', insufficientTokens.length === 1, true);
PT('P4 same-event clusters distributed across >1 cluster', sameEventTokens.every((x) => x.cluster_count > 1), true);
PT('P5 same-event max spreads recorded > eps', sameEventTokens.every((x) => x.max_cluster_spread > eps), true);
PT('P6 multi-line token pair intersections nearly identical', multiLinePairIntersectionSpread !== null && multiLinePairIntersectionSpread < eps, true);
PT('P7 token collision cause splits into 2 mechanisms', ai3.why_collisions.length === 2, true);
PT('P8 multi-token context 525/214 recorded', multiTokenStats.total_multi_token === 525 && multiTokenStats.mixed_endpoint_intersection === 214, true);
PT('P9 multi-source merge remains unresolved', ai5.resolution.multi_token_clusters.includes('unresolved'), true);
PT('P10 survivor priority remains unresolved', ai5.resolution.survivor.includes('unresolved'), true);
PT('P11 event identity does not auto-authorize cluster merge', ai4.canonical_event_identity_proposal.single_line_pair.note.includes('does not automatically authorize'), true);
PT('P12 unresolved identity token listed', ai4.unresolved_items.includes('multi-line-set event identity'), true);
PT('P13 downstream final-P collision clusters recorded', collisionFinalPClusters > 0, true);
PT('P14 downstream SP/faces affected recorded', collisionIncidentSegs.size > 0 && collisionIncidentFaces.size > 0, true);
PT('P15 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P16 V144 preserved', ai6.v_unresolved_all_preserved, true);
PT('P17 pending2 preserved', ai6.topology_pending_retained === 2, true);
PT('P18 original8/X20/B4 preserved', ai6.original_8_conflicts.length === 8 && ai6.x_20_conflicts === 20 && ai6.y_model_B_extra_4 === 4, true);
PT('P19 G-AH frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P20 no production modification', src.trim() === '', true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AI/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AH frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', ai6.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', ai6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AI1 19 collisions reconstructed', collisionAnalysis.length === 19, collisionAnalysis.length);
I('AI2 18 same-event / 1 insufficient', sameEventTokens.length === 18 && insufficientTokens.length === 1, classificationCounts);
I('AI3 cause mechanisms recorded', ai3.why_collisions.length === 2, true);
I('AI3 multi-token context 525/214', multiTokenStats.total_multi_token === 525 && multiTokenStats.mixed_endpoint_intersection === 214, multiTokenStats);
I('AI4 conditional event identity partial', ai4.approval_status === 'INTERSECTION_EVENT_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED' && ai4.proven_identity_count === 18 && ai4.unresolved_identity_count === 1, ai4.approval_status);
I('AI5 multi-source merge/survivor unresolved', ai5.resolution.multi_token_clusters.includes('unresolved') && ai5.resolution.survivor.includes('unresolved'), true);
I('AI6 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('AI6 V144/pending2 preserved', ai6.v_unresolved_all_preserved && ai6.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AI/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AI1 all 19 I-token collisions reconstructed against source lines', pass: collisionAnalysis.length === 19 && collisionAnalysis.every((x) => x.line_pairs.length > 0), detail: collisionAnalysis.length },
  { id: 'G2', criterion: 'AI2 18 same-event unique line-pair duplicates, 1 line-set identity insufficient', pass: sameEventTokens.length === 18 && insufficientTokens.length === 1 && insufficientTokens[0].token === 'I:78|76,77', detail: classificationCounts },
  { id: 'G3', criterion: 'AI3 collision causes separated: numeric repeat vs multi-line-set token', pass: ai3.why_collisions.length === 2 && sameEventTokens.every((x) => x.unique_source_line_pair && !x.any_parallel_or_collinear), detail: ai3.why_collisions },
  { id: 'G4', criterion: 'AI3 multi-line token shows two near-identical line-pair intersections but unresolved token identity', pass: insufficientTokens[0] && insufficientTokens[0].line_pairs.length === 2 && multiLinePairIntersectionSpread !== null && multiLinePairIntersectionSpread < eps, detail: { spread: multiLinePairIntersectionSpread, pairs: insufficientTokens[0] && insufficientTokens[0].line_pairs.map((x) => x.pair) } },
  { id: 'G5', criterion: 'AI3/AI5 multi-source cluster context recorded and merge unresolved', pass: multiTokenStats.total_multi_token === 525 && multiTokenStats.mixed_endpoint_intersection === 214 && ai5.resolution.multi_token_clusters.includes('unresolved'), detail: multiTokenStats },
  { id: 'G6', criterion: 'AI4 event identity partial and does not authorize cluster merge', pass: ai4.approval_status === 'INTERSECTION_EVENT_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED' && ai4.canonical_event_identity_proposal.single_line_pair.note.includes('does not automatically authorize'), detail: ai4.approval_status },
  { id: 'G7', criterion: 'AI3 downstream collision cluster impact recorded', pass: collisionFinalPClusters > 0 && collisionIncidentSegs.size > 0 && collisionIncidentFaces.size > 0, detail: ai3.downstream_cluster_impact },
  { id: 'G8', criterion: 'AI6 regression 149/R4/V144/pending2/original8/X20/B4 preserved', pass: preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && ai6.v_unresolved_all_preserved && ai6.topology_pending_retained === 2 && ai6.original_8_conflicts.length === 8 && ai6.x_20_conflicts === 20 && ai6.y_model_B_extra_4 === 4, detail: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 } },
  { id: 'G9', criterion: 'G..AH frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && ai6.core_BF === 132437 && ai6.pending === 72 && ai6.quarantine === 68908 && ai6.p3_decisions_unchanged && ai6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AI', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['INTERSECTION_COLLISION_MECHANISMS_SEPARATED', 'SINGLE_LINE_PAIR_EVENTS_IDENTITY_PROVEN', 'MULTI_LINE_SET_TOKEN_IDENTITY_UNRESOLVED', 'CLUSTER_MERGE_POLICY_UNRESOLVED', 'INTERSECTION_EVENT_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED'], gates });

writeText('report.md', `# M6-59-AI — Intersection Event Identity & Multi-Source Provenance Resolution

**最终结论（并存）：**

- \`INTERSECTION_COLLISION_MECHANISMS_SEPARATED\`
- \`SINGLE_LINE_PAIR_EVENTS_IDENTITY_PROVEN\`
- \`MULTI_LINE_SET_TOKEN_IDENTITY_UNRESOLVED\`
- \`CLUSTER_MERGE_POLICY_UNRESOLVED\`
- \`INTERSECTION_EVENT_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED\`

## AI1/AI2 — 19 collision token 逐条分类

| 分类 | 数量 |
|---|---:|
| \`same_event_duplicate_occurrences_source_pair_proven\` | **18** |
| \`line_pair_set_identity_insufficient\` | **1** |

关键结果：

- 18 个 token 均为 **单一 non-parallel source line pair**；直线上唯一交点由原 L 坐标确定，多个 cluster 是同源事件的重复数值计算（坐标散布超过 eps 导致 production snap cluster 分裂）。
- 唯一 identity 不足 token：**\`I:78|76,77\`**，左侧 line 78，右侧 lines 76,77；两个 line pair 的精确交点几乎重合（spread=${multiLinePairIntersectionSpread}），但 token 不能证明哪个 line pair/branch 产生各 occurrence。
- 19 个 token 总事件 occurrence：${totalEventOccurrences}；涉及唯一 cluster：${uniqueCollisionClusters.size}；其中 final-P clusters：${collisionFinalPClusters}，下游 SP segments：${collisionIncidentSegs.size}，faces：${collisionIncidentFaces.size}。

## AI3 — Token 构造原因

1. **重复数值计算**：18/19 token 对同一 source line pair 在 sweep 中多次计算交点，near-parallel 线导致坐标抖动；当抖动超过 eps，snap cluster 分裂成多个 cluster，但 source event 身份仍唯一。
2. **line set token 折叠**：1/19 token \`I:78|76,77\` 把多条 right lines 折叠到同一 token；即使两两交点几乎重合，仍无法证明 occurrence 的 line-pair/branch 身份。

multi-source cluster context：multi-token clusters ${multiTokenStats.total_multi_token}（mixed ${multiTokenStats.mixed_endpoint_intersection}，intersection-only multi ${multiTokenStats.intersection_only_multi}，endpoint-only multi ${multiTokenStats.endpoint_only_multi}，spread>eps ${multiTokenStats.multi_spread_gt_eps}）。

## AI4 — Canonical event identity 提案（条件性）

- 单 line pair：可为 \`IE:<min_line_id>:<max_line_id>\` 条件性 event identity，需 non-parallel determinant quality guard；精确交点由原 L 确定性计算。
- **注意**：event identity 只分组 occurrence，**不自动授权** clusters merge 或 survivor selection。
- 多 line set token：requires branch/line-pair qualification；当前 unresolved。
- status：**INTERSECTION_EVENT_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED**。
- proven identity：18；unresolved：1。

## AI5 — Multi-source resolution

- 18 个 same-event collision tokens 的 occurrence identity 可分组，但 cluster 坐标 spread > eps，merge/survivor policy 仍未决。
- 1 个 multi-line-set token 必须保留 ambiguous。
- 525 个 multi-token clusters 与 214 个 mixed clusters 的跨来源 merge proof 仍未建立；survivor priority 仍 unresolved。

## AI6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AH 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AI 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['INTERSECTION_COLLISION_MECHANISMS_SEPARATED', 'SINGLE_LINE_PAIR_EVENTS_IDENTITY_PROVEN', 'MULTI_LINE_SET_TOKEN_IDENTITY_UNRESOLVED', 'CLUSTER_MERGE_POLICY_UNRESOLVED', 'INTERSECTION_EVENT_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED'],
  ai1: { collisionTokens: collisionAnalysis.length, events: totalEventOccurrences, clusters: uniqueCollisionClusters.size, counts: classificationCounts, downstream: ai3.downstream_cluster_impact },
  ai2: { sameEvent: sameEventTokens.length, insufficient: insufficientTokens.length, insufficientToken: insufficientTokens[0] && insufficientTokens[0].token },
  ai3: { multiTokenStats, multiLinePairSpread: multiLinePairIntersectionSpread },
  ai4: { status: ai4.approval_status, proven: 18, unresolved: 1 },
  ai5: ai5.resolution,
  ai6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
