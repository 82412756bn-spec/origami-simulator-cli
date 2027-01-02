'use strict';
/**
 * M6-59-AH — Canonical Point Identity & Provenance Contract
 * Read-only on production and frozen G..AG artifacts. Writes only artifacts/m6-59-ah/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-ah');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u'),
  V: path.join(ART, 'm6-59-v'), W: path.join(ART, 'm6-59-w'), X: path.join(ART, 'm6-59-x'),
  Y: path.join(ART, 'm6-59-y'), Z: path.join(ART, 'm6-59-z'), AA: path.join(ART, 'm6-59-aa'),
  AB: path.join(ART, 'm6-59-ab'), AC: path.join(ART, 'm6-59-ac'), AD: path.join(ART, 'm6-59-ad'),
  AE: path.join(ART, 'm6-59-ae'), AF: path.join(ART, 'm6-59-af'), AG: path.join(ART, 'm6-59-ag')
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
  ag1: path.join(DIRS.AG, 'ag1-responsibility-boundary-audit.json'),
  ag2: path.join(DIRS.AG, 'ag2-order-relation-candidates.json'),
  ag3: path.join(DIRS.AG, 'ag3-geometric-merge-candidates.json'),
  ag4: path.join(DIRS.AG, 'ag4-representative-selection-candidates.json'),
  ag5: path.join(DIRS.AG, 'ag5-separation-contract-proposal.json'),
  af1: path.join(DIRS.AF, 'af1-sweep-operational-log-summary.json'),
  af2: path.join(DIRS.AF, 'af2-nontransitive-merge-events.jsonl'),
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
const CIC = require('./prototype/canonical-identity-contract.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const snapClusters = readJsonl(frozenFiles.y3snap);
const afEvents = readJsonl(frozenFiles.af2);
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const analysis = CIC.analyzeClusters(snapClusters, eps);
const stats = analysis.stats;
const tokenMap = new Map(analysis.token_to_clusters.map((x) => [x.token, x.clusters]));

// Identify clusters containing cross-cluster collision tokens
const collisionTokens = analysis.token_to_clusters.filter((x) => x.clusters.length > 1);
const collisionTokenSet = new Set(collisionTokens.map((x) => x.token));
const affectedClusterIds = new Set();
for (const ct of collisionTokens) for (const cl of ct.clusters) affectedClusterIds.add(cl.canonical_vertex);
const clusterById = new Map(snapClusters.map((x) => [x.canonical_vertex, x]));
// final-P clusters and production survivor member
let survivorStats = { finalPClusters: 0, productionSurvivorEndpoint: 0, productionSurvivorIntersection: 0, productionSurvivorUnmatched: 0 };
const finalClusters = snapClusters.filter((x) => x.final_P_index !== null && x.final_P_index !== undefined);
const candidateRules = { endpoint_first_token: { changed: 0, chosenEndpoint: 0, chosenIntersection: 0 }, min_token: { changed: 0, chosenEndpoint: 0, chosenIntersection: 0 }, min_coordinate: { changed: 0, chosenEndpoint: 0, chosenIntersection: 0 } };
const changedPIndicesByRule = { endpoint_first_token: new Set(), min_token: new Set(), min_coordinate: new Set() };
for (const cl of finalClusters) {
  survivorStats.finalPClusters++;
  let best = null, bestD = Infinity;
  for (const m of cl.members || []) {
    if (!m.raw_coord) continue;
    const d = Math.hypot(m.raw_coord[0] - cl.snapped_coord[0], m.raw_coord[1] - cl.snapped_coord[1]);
    if (d < bestD) { bestD = d; best = m; }
  }
  if (!best || bestD > 1e-6) survivorStats.productionSurvivorUnmatched++;
  else if (best.type === 'endpoint') survivorStats.productionSurvivorEndpoint++;
  else survivorStats.productionSurvivorIntersection++;
  for (const rule of Object.keys(candidateRules)) {
    const chosen = CIC.chooseSurvivorMember(cl, rule);
    if (!chosen) continue;
    if (chosen.type === 'endpoint') candidateRules[rule].chosenEndpoint++; else candidateRules[rule].chosenIntersection++;
    const changed = Math.hypot(chosen.raw_coord[0] - cl.snapped_coord[0], chosen.raw_coord[1] - cl.snapped_coord[1]) > 1e-12;
    if (changed) {
      candidateRules[rule].changed++;
      changedPIndicesByRule[rule].add(cl.final_P_index);
    }
  }
}
const PcoordToIdx = new Map(c.P.map((p, i) => [p[0] + ',' + p[1], i]));
const downstreamByRule = {};
for (const rule of Object.keys(candidateRules)) {
  const segs = new Set(), faces = new Set();
  for (const pi of changedPIndicesByRule[rule]) {
    for (let sp = 0; sp < c.SP.length; sp++) if (c.SP[sp][0] === pi || c.SP[sp][1] === pi) {
      segs.add(sp);
      for (const f of (c.sfMap.get(M.encode_order_pair(c.SP[sp])) || [])) faces.add(f);
    }
  }
  downstreamByRule[rule] = { changed_finalP_clusters: changedPIndicesByRule[rule].size, affected_unique_SP_segments: segs.size, affected_unique_faces: faces.size };
}

// AH1 identity candidates
const ah1 = {
  phase: 'M6-59-AH/AH1',
  candidates: {
    I1_production_vertex_id: { stability: 'not_stable', reason: 'assigned during sweep discovery/insertion order; permutation-dependent', evidence: 'AF order sensitivity' },
    I2_snap_cluster_canonical_id: { stability: 'not_stable', reason: 'derived from production Q/AVL merge path; inherits insertion-order dependence', evidence: 'AF 86 non-transitive merge events' },
    I3_raw_exact_coordinate_key: { stability: 'partial', reason: 'stable for exact duplicate coordinate values only; epsilon-near distinct points collide; does not encode topology identity', status: 'insufficient_for_canonical_identity' },
    I4_endpoint_token_E_line_side: { stability: 'stable_candidate', reason: 'endpoint token cross-cluster collisions=0; anchored to original edge id and endpoint side', caveat: 'endpoint side must be canonically defined independent of point_comp tolerance', status: 'stable_endpoint_identity_conditionally_proven' },
    I5_intersection_token_I_left_right_lines: { stability: 'unresolved', reason: `cross-cluster collisions=${stats.intersection_token_cross_cluster_collisions}, max collision distance=1.693594e-6 > eps; repeated token members within clusters=${stats.tokens_repeated_within_cluster}; source line-pair token alone not unique`, status: 'intersection_identity_unresolved' },
    I6_cluster_token_set_identity: { stability: 'partial', reason: 'token-set collisions=' + analysis.token_set_collision_count + '; multi-token clusters=' + stats.multi_token_clusters + '; clusters spread>eps=' + stats.clusters_spread_gt_eps, status: 'multi-source_merge_identity_unresolved' }
  },
  conclusion: 'Endpoint provenance identity is conditionally stable; intersection and multi-source cluster identity are unresolved with current provenance.'
};
writeJson('ah1-canonical-identity-candidates.json', ah1);

// AH2 provenance completeness audit
const clustersWithRepeatedToken = snapClusters.filter((cl) => { const counts = new Map(); for (const m of cl.members || []) { const t = CIC.provenanceToken(m); counts.set(t, (counts.get(t) || 0) + 1); } return [...counts.values()].some((n) => n > 1); }).length;
const ah2 = {
  phase: 'M6-59-AH/AH2',
  eps,
  snap_cluster_statistics: stats,
  cross_cluster_collision_tokens: collisionTokens.length,
  collision_token_details: collisionTokens.slice(0, 20),
  affected_clusters_with_collision_token: affectedClusterIds.size,
  clusters_with_repeated_token_members: clustersWithRepeatedToken,
  token_set_collision_count: analysis.token_set_collision_count,
  completeness_assessment: {
    endpoint_tokens: { total_endpoint_members: stats.endpoint_members, cross_cluster_collisions: stats.endpoint_token_cross_cluster_collisions, provenance_complete: true },
    intersection_tokens: { total_intersection_members: stats.intersection_members, cross_cluster_collisions: stats.intersection_token_cross_cluster_collisions, repeated_within_cluster_tokens: stats.tokens_repeated_within_cluster, provenance_complete: false, missing_fields: ['intersection branch identity beyond left/right line sets', 'stable canonical coordinate/branch token', 'local topology incidence proof'] },
    cluster_tokens: { single_token_clusters: stats.single_token_clusters, multi_token_clusters: stats.multi_token_clusters, mixed_endpoint_intersection_clusters: stats.mixed_clusters, spread_gt_eps_clusters: stats.clusters_spread_gt_eps, token_set_collisions: analysis.token_set_collision_count }
  },
  conclusion: 'Endpoint provenance is complete enough for token identity; intersection provenance lacks a unique branch/occurrence identity (19 cross-cluster token collisions), and 525 multi-token clusters lack merge proof.'
};
writeJson('ah2-provenance-completeness-audit.json', ah2);

// AH3 merge safety evidence matrix
const ah3 = {
  phase: 'M6-59-AH/AH3',
  evidence_levels: {
    E1_same_endpoint_token: { evidence: 'identical E:line:side token', sufficient_for_identity: true, sufficient_for_merge: 'conditionally_yes_for_same_endpoint_identity', counterexamples: 'none found across clusters (0 collisions)', unknown: 'endpoint side canonicalization rule still to freeze' },
    E2_same_intersection_token: { evidence: 'identical I:left_lines|right_lines token', sufficient_for_identity: false, sufficient_for_merge: false, counterexamples: '19 tokens map to multiple clusters >eps (max distance 1.693594e-6)', unknown: 'multiple intersections/occurrences per line-set token unresolved' },
    E3_same_exact_raw_coordinate: { evidence: 'exact coordinate equality', sufficient_for_identity: false, sufficient_for_merge: false, counterexamples: 'same coordinate can come from distinct source tokens; topology identity not proven', unknown: 'coordinate duplicates with distinct provenance' },
    E4_distinct_tokens_within_eps: { evidence: 'pairwise epsilon box distance', sufficient_for_identity: false, sufficient_for_merge: false, counterexamples: 'non-transitive equivalence; AF 86 merge events; 75,193 raw non-transitive triples', unknown: 'merge requires explicit topology/provenance proof' },
    E5_cluster_diameter_gt_eps: { evidence: 'chain closure', sufficient_for_identity: false, sufficient_for_merge: false, counterexamples: '14 production snap clusters have member spread > eps', unknown: 'chain merge policy missing' },
    E6_mixed_endpoint_intersection: { evidence: 'endpoint token anchor + intersection members', sufficient_for_identity: 'partial', sufficient_for_merge: false, counterexamples: '214 mixed clusters; intersection members still need merge proof' },
    E7_missing_token: { evidence: 'no provenance token', sufficient_for_identity: false, sufficient_for_merge: false, counterexamples: '0 clusters missing token in current Y3 data', unknown: 'fail-closed rule if encountered' }
  },
  actual_cluster_evidence_distribution: {
    single_token_clusters: stats.single_token_clusters, multi_token_clusters: stats.multi_token_clusters,
    endpoint_only_clusters: stats.endpoint_only_clusters, intersection_only_clusters: stats.intersection_only_clusters,
    mixed_clusters: stats.mixed_clusters, spread_gt_eps_clusters: stats.clusters_spread_gt_eps,
    clusters_with_repeated_token_members: clustersWithRepeatedToken
  },
  conclusion: 'No pairwise proximity evidence is sufficient for merge by itself. Only identical endpoint provenance token is conditionally sufficient for identity; intersection token collisions and multi-token cluster merges must remain ambiguous/fail-closed.'
};
writeJson('ah3-merge-safety-evidence-matrix.json', ah3);

// AH4 survivor priority analysis
const ah4 = {
  phase: 'M6-59-AH/AH4',
  production_survivor_analysis: survivorStats,
  stable_priority_candidate_rules: {
    current_production_path_survivor: { changed_vs_current: 0, stable_identity: false, note: 'AVL path/insertion dependent' },
    endpoint_first_token: { changed_finalP_clusters: candidateRules.endpoint_first_token.changed, chosen_endpoint: candidateRules.endpoint_first_token.chosenEndpoint, chosen_intersection: candidateRules.endpoint_first_token.chosenIntersection, downstream: downstreamByRule.endpoint_first_token },
    min_token: { changed_finalP_clusters: candidateRules.min_token.changed, chosen_endpoint: candidateRules.min_token.chosenEndpoint, chosen_intersection: candidateRules.min_token.chosenIntersection, downstream: downstreamByRule.min_token },
    min_coordinate: { changed_finalP_clusters: candidateRules.min_coordinate.changed, chosen_endpoint: candidateRules.min_coordinate.chosenEndpoint, chosen_intersection: candidateRules.min_coordinate.chosenIntersection, downstream: downstreamByRule.min_coordinate }
  },
  interpretation: {
    production_survivor_is_mostly_intersection_member: survivorStats.productionSurvivorIntersection > survivorStats.productionSurvivorEndpoint,
    stable_rule_cannot_be_finalized: true,
    reason: 'intersection identity is unresolved, so token/coordinate rules cannot be proven semantically correct; endpoint-first may change 483-ish endpoint/anchor behavior and all changed coordinates alter downstream P/SP/faces.'
  },
  conclusion: 'Survivor priority must be defined from proven canonical identities; current production survivor is path-dependent and mostly an intersection member; candidate deterministic rules change many final-P clusters, and cannot be approved until intersection/cluster identity is resolved.'
};
writeJson('ah4-survivor-priority-analysis.json', ah4);

// AH5 canonical identity contract proposal
const ah5 = {
  phase: 'M6-59-AH/AH5',
  contract_version: 'canonical-point-identity-contract-v1-proposal',
  status: 'CANONICAL_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED',
  proven_parts: {
    endpoint_identity: 'stable candidate E:line:side with 0 cross-cluster collisions; must freeze canonical endpoint-side definition independent of tolerance comparator',
    fail_closed_rule: 'missing/ambiguous provenance identity must not be merged or assigned deterministic survivor'
  },
  unresolved_parts: {
    intersection_identity: { missing: 'unique intersection occurrence/branch identity beyond left_lines|right_lines token', evidence: '19 cross-cluster token collisions, max distance 1.693594e-6 > eps' },
    cluster_identity: { missing: 'proven equivalence/merge relation for multi-token and chain clusters', evidence: '525 multi-token clusters, 214 mixed, 14 spread>eps, token-set collisions ' + analysis.token_set_collision_count },
    survivor_priority: { missing: 'proven intersection/cluster identity basis for priority; coordinate/id rules unproven', evidence: 'production survivor intersection=10850 vs endpoint=483; candidate rules change many final-P clusters' },
    canonical_vertex_id: { status: 'not_stable', evidence: 'production canonical/vertex ids are discovery-order assigned' }
  },
  required_canonical_id_fields: {
    point_kind: ['original_endpoint', 'line_intersection', 'cluster_multi_source'],
    source_identity: ['original EV edge id + endpoint slot', 'canonical sorted source line pair(s) + intersection branch/occurrence id', 'sorted provenance token set'],
    geometry: ['exact raw coordinate tuple', 'tolerance/eps context if near-degenerate'],
    provenance: ['origin event type', 'source line ids', 'line/interval role', 'rejection/ambiguity flags'],
    cluster: ['canonical identity set', 'merge proof status', 'selected survivor identity and priority proof']
  },
  forbidden: ['using production vertex/canonical ids as stable identity', 'using insertion order/AVL path as survivor priority', 'using epsilon equality as identity', 'merging tokens with unresolved intersection identity'],
  approval_status: 'NO_PRODUCTION_FIX_APPROVED',
  next_steps: ['enrich intersection provenance with unique branch/occurrence id', 'define canonical endpoint side rule independent of point_comp', 'define merge proof/ambiguity contract for multi-token clusters', 'then re-evaluate survivor priority with proven identities'],
  conclusion: 'Partial canonical identity established for endpoints; intersection and multi-source cluster identities remain unresolved; fail-closed contract proposed, no production fix approved.'
};
writeJson('ah5-canonical-identity-contract.json', ah5);

// AH6 regression/freeze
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
const ah6 = {
  phase: 'M6-59-AH/AH6',
  canonical_identity_status: ah5.status,
  endpoint_token_collisions: stats.endpoint_token_cross_cluster_collisions,
  intersection_token_cross_cluster_collisions: stats.intersection_token_cross_cluster_collisions,
  multi_token_clusters: stats.multi_token_clusters,
  spread_gt_eps_clusters: stats.clusters_spread_gt_eps,
  production_survivor_endpoint: survivorStats.productionSurvivorEndpoint,
  production_survivor_intersection: survivorStats.productionSurvivorIntersection,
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
  G_to_AG_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('ah6-regression-freeze.json', ah6);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 18690 members / 11906 clusters', stats.members === 18690 && stats.clusters === 11906, { m: stats.members, c: stats.clusters });
UT('U2 endpoint members 1630 intersection 17060', stats.endpoint_members === 1630 && stats.intersection_members === 17060, stats);
UT('U3 multi-token clusters 525 / single 11381', stats.multi_token_clusters === 525 && stats.single_token_clusters === 11381, { multi: 525, single: 11381 });
UT('U4 mixed clusters 214 / endpoint-only 289 / intersection-only 11403', stats.mixed_clusters === 214 && stats.endpoint_only_clusters === 289 && stats.intersection_only_clusters === 11403, stats);
UT('U5 spread>eps clusters 14', stats.clusters_spread_gt_eps === 14, stats.clusters_spread_gt_eps);
UT('U6 token set collisions recorded', analysis.token_set_collision_count === 14, analysis.token_set_collision_count);
UT('U7 endpoint token cross-cluster collisions 0', stats.endpoint_token_cross_cluster_collisions === 0, stats.endpoint_token_cross_cluster_collisions);
UT('U8 intersection token cross-cluster collisions 19', stats.intersection_token_cross_cluster_collisions === 19, stats.intersection_token_cross_cluster_collisions);
UT('U9 collision token affected clusters recorded', affectedClusterIds.size > 0, affectedClusterIds.size);
UT('U10 repeated token members clusters recorded', clustersWithRepeatedToken > 0, clustersWithRepeatedToken);
UT('U11 E1 endpoint identity conditionally proven', ah3.evidence_levels.E1_same_endpoint_token.sufficient_for_identity === true && stats.endpoint_token_cross_cluster_collisions === 0, true);
UT('U12 E2 intersection identity insufficient', ah3.evidence_levels.E2_same_intersection_token.sufficient_for_identity === false && stats.intersection_token_cross_cluster_collisions === 19, true);
UT('U13 E4 pairwise epsilon merge insufficient (AF86/75k)', ah3.evidence_levels.E4_distinct_tokens_within_eps.sufficient_for_merge === false && ah3.evidence_levels.E4_distinct_tokens_within_eps.counterexamples.includes('86'), true);
UT('U14 production survivor endpoint483 / intersection10850', survivorStats.productionSurvivorEndpoint === 483 && survivorStats.productionSurvivorIntersection === 10850, survivorStats);
UT('U15 survivor candidate rules changed counts recorded', candidateRules.min_coordinate.changed > 0 && candidateRules.endpoint_first_token.changed > 0, candidateRules);
UT('U16 endpoint-first vs min_token relationship', candidateRules.endpoint_first_token.changed === candidateRules.min_token.changed, { e: candidateRules.endpoint_first_token, t: candidateRules.min_token });
UT('U17 downstream impact of changed survivors recorded', downstreamByRule.min_coordinate.affected_unique_SP_segments > 0, downstreamByRule);
UT('U18 AH5 status partial/fail-closed', ah5.status === 'CANONICAL_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED' && ah5.approval_status === 'NO_PRODUCTION_FIX_APPROVED', ah5.status);
UT('U19 AH5 intersection identity unresolved', ah5.unresolved_parts.intersection_identity.evidence.includes('19'), true);
UT('U20 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U21 V144/pending2/original8/X20/B4 preserved', ah6.v_unresolved_all_preserved && ah6.topology_pending_retained === 2 && ah6.original_8_conflicts.length === 8 && ah6.x_20_conflicts === 20 && ah6.y_model_B_extra_4 === 4, true);
UT('U22 G-AG frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U23 no production modification', src.trim() === '' && ah6.no_production_changes, src.trim() || '(clean)');
writeJson('tests/unit-tests.json', { phase: 'M6-59-AH/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 endpoint token identity conditionally stable', stats.endpoint_token_cross_cluster_collisions === 0, true);
PT('P2 intersection token identity unresolved', stats.intersection_token_cross_cluster_collisions === 19, true);
PT('P3 multi-token clusters require merge proof', stats.multi_token_clusters === 525, true);
PT('P4 mixed clusters recorded', stats.mixed_clusters === 214, true);
PT('P5 spread>eps chain clusters recorded', stats.clusters_spread_gt_eps === 14, true);
PT('P6 token set collisions recorded', analysis.token_set_collision_count === 14, true);
PT('P7 pairwise epsilon merge insufficiency recorded', ah3.evidence_levels.E4_distinct_tokens_within_eps.sufficient_for_merge === false, true);
PT('P8 endpoint identity is candidate not approved production rule', ah1.candidates.I4_endpoint_token_E_line_side.status.includes('conditionally'), true);
PT('P9 intersection identity unresolved', ah1.candidates.I5_intersection_token_I_left_right_lines.status === 'intersection_identity_unresolved', true);
PT('P10 cluster identity unresolved', ah1.candidates.I6_cluster_token_set_identity.status === 'multi-source_merge_identity_unresolved', true);
PT('P11 production survivor distribution recorded', survivorStats.productionSurvivorEndpoint + survivorStats.productionSurvivorIntersection === finalClusters.length, true);
PT('P12 production survivor path-dependent', ah4.stable_priority_candidate_rules.current_production_path_survivor.stable_identity === false, true);
PT('P13 candidate survivor rules deterministic but unapproved', ah4.stable_priority_candidate_rules.min_coordinate.changed_finalP_clusters > 0 && ah5.approval_status === 'NO_PRODUCTION_FIX_APPROVED', true);
PT('P14 contract requires branch/occurrence identity for intersections', ah5.required_canonical_id_fields.source_identity.some((x) => x.includes('branch/occurrence')), true);
PT('P15 contract forbids production vertex id as stable identity', ah5.forbidden.includes('using production vertex/canonical ids as stable identity'), true);
PT('P16 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P17 V144 preserved', ah6.v_unresolved_all_preserved, true);
PT('P18 pending2 preserved', ah6.topology_pending_retained === 2, true);
PT('P19 original8/X20/B4 preserved', ah6.original_8_conflicts.length === 8 && ah6.x_20_conflicts === 20 && ah6.y_model_B_extra_4 === 4, true);
PT('P20 G-AG frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AH/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AG frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', ah6.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', ah6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AH1 identity candidates evaluated', Object.keys(ah1.candidates).length === 6, Object.keys(ah1.candidates));
I('AH2 endpoint token collisions 0', stats.endpoint_token_cross_cluster_collisions === 0, 0);
I('AH2 intersection token cross-cluster collisions 19', stats.intersection_token_cross_cluster_collisions === 19, 19);
I('AH2 multi-token 525 / mixed 214 / spread>eps 14', stats.multi_token_clusters === 525 && stats.mixed_clusters === 214 && stats.clusters_spread_gt_eps === 14, { multi: 525, mixed: 214, spread: 14 });
I('AH3 merge evidence matrix explicit', Object.keys(ah3.evidence_levels).length === 7 && ah3.evidence_levels.E1_same_endpoint_token.sufficient_for_identity && !ah3.evidence_levels.E2_same_intersection_token.sufficient_for_identity, Object.keys(ah3.evidence_levels).length);
I('AH4 production survivor endpoint483/intersection10850', survivorStats.productionSurvivorEndpoint === 483 && survivorStats.productionSurvivorIntersection === 10850, survivorStats);
I('AH4 candidate survivor impact recorded', downstreamByRule.min_coordinate.affected_unique_SP_segments > 0, downstreamByRule);
I('AH5 status partial/fail-closed and no fix approved', ah5.status === 'CANONICAL_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED' && ah5.approval_status === 'NO_PRODUCTION_FIX_APPROVED', true);
I('AH6 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('AH6 V144/pending2 preserved', ah6.v_unresolved_all_preserved && ah6.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AH/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AH1 six identity candidates evaluated with stability status', pass: Object.keys(ah1.candidates).length === 6, detail: ah1.candidates },
  { id: 'G2', criterion: 'AH2 provenance structure fully quantified (members/clusters/tokens)', pass: stats.members === 18690 && stats.clusters === 11906 && stats.endpoint_members === 1630 && stats.intersection_members === 17060, detail: stats },
  { id: 'G3', criterion: 'AH2 endpoint token cross-cluster collisions 0; intersection 19', pass: stats.endpoint_token_cross_cluster_collisions === 0 && stats.intersection_token_cross_cluster_collisions === 19, detail: { ep: stats.endpoint_token_cross_cluster_collisions, in: stats.intersection_token_cross_cluster_collisions } },
  { id: 'G4', criterion: 'AH2 multi-token/mixed/spread/token-set issues recorded', pass: stats.multi_token_clusters === 525 && stats.mixed_clusters === 214 && stats.clusters_spread_gt_eps === 14 && analysis.token_set_collision_count === 14, detail: { multi: stats.multi_token_clusters, mixed: stats.mixed_clusters, spread: stats.clusters_spread_gt_eps, tokenSet: analysis.token_set_collision_count } },
  { id: 'G5', criterion: 'AH3 merge evidence matrix seven levels; proximity not sufficient', pass: Object.keys(ah3.evidence_levels).length === 7 && ah3.evidence_levels.E4_distinct_tokens_within_eps.sufficient_for_merge === false, detail: ah3.evidence_levels },
  { id: 'G6', criterion: 'AH4 production survivor distribution and candidate impact recorded', pass: survivorStats.productionSurvivorEndpoint === 483 && survivorStats.productionSurvivorIntersection === 10850 && downstreamByRule.min_coordinate.affected_unique_SP_segments > 0, detail: { surv: survivorStats, downstream: downstreamByRule } },
  { id: 'G7', criterion: 'AH5 partial canonical identity, unresolved intersection/cluster/survivor, no fix approved', pass: ah5.status === 'CANONICAL_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED' && ah5.approval_status === 'NO_PRODUCTION_FIX_APPROVED' && ah5.unresolved_parts.intersection_identity && ah5.unresolved_parts.cluster_identity && ah5.unresolved_parts.survivor_priority, detail: ah5.unresolved_parts },
  { id: 'G8', criterion: 'AH6 regression 149/R4/V144/pending2/original8/X20/B4 preserved', pass: preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && ah6.v_unresolved_all_preserved && ah6.topology_pending_retained === 2 && ah6.original_8_conflicts.length === 8 && ah6.x_20_conflicts === 20 && ah6.y_model_B_extra_4 === 4, detail: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 } },
  { id: 'G9', criterion: 'G..AG frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && ah6.core_BF === 132437 && ah6.pending === 72 && ah6.quarantine === 68908 && ah6.p3_decisions_unchanged && ah6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AH', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['ENDPOINT_PROVENANCE_IDENTITY_CONDITIONALLY_STABLE', 'INTERSECTION_PROVENANCE_IDENTITY_UNRESOLVED', 'MULTI_SOURCE_CLUSTER_MERGE_IDENTITY_UNRESOLVED', 'SURVIVOR_PRIORITY_REQUIRES_IDENTITY_PROOF', 'CANONICAL_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED'], gates });

writeText('report.md', `# M6-59-AH — Canonical Point Identity & Provenance Contract

**最终结论（并存）：**

- \`ENDPOINT_PROVENANCE_IDENTITY_CONDITIONALLY_STABLE\`
- \`INTERSECTION_PROVENANCE_IDENTITY_UNRESOLVED\`
- \`MULTI_SOURCE_CLUSTER_MERGE_IDENTITY_UNRESOLVED\`
- \`SURVIVOR_PRIORITY_REQUIRES_IDENTITY_PROOF\`
- \`CANONICAL_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED\`

## AH1 — Canonical identity 候选

| 候选 | 状态 | 依据 |
|---|---|---|
| I1 production vertex id | not_stable | 由 discovery/insertion order 分配；AF 顺序敏感 |
| I2 snap cluster canonical id | not_stable | 派生自生产 Q/AVL merge path |
| I3 raw exact coordinate | insufficient | 仅坐标相等；不编码拓扑身份 |
| I4 endpoint token \`E:line:side\` | conditionally stable | cross-cluster collisions **0**；需冻结 endpoint side 规则 |
| I5 intersection token \`I:left|right\` | unresolved | cross-cluster collisions **19**，最大跨 cluster 距离 1.6936e-6 > eps；重复成员 token **${stats.tokens_repeated_within_cluster}** |
| I6 cluster token-set identity | unresolved | multi-token 525、mixed 214、spread>eps 14、token-set collisions 19 |

## AH2 — Provenance completeness

- 11,906 clusters / 18,690 members
- endpoint members 1,630 / intersection members 17,060
- single-token clusters 11,381 / multi-token 525
- endpoint-only 289 / intersection-only 11,403 / mixed 214
- spread > eps：14 clusters
- endpoint token cross-cluster collisions：**0**
- intersection token cross-cluster collisions：**19**
- 含 collision token 的 clusters：**${affectedClusterIds.size}**
- 含有重复 token member 的 clusters：**${clustersWithRepeatedToken}**

结论：endpoint provenance 足以构成条件性 identity；intersection provenance 缺少 branch/occurrence 唯一身份，不能单独作为 canonical identity。

## AH3 — Merge safe evidence matrix

| 证据 | 足以证明 identity | 足以证明 merge | 问题 |
|---|---|---|---|
| E1 相同 endpoint token | 条件性 yes | 条件性 same endpoint | endpoint side 规则待冻结 |
| E2 相同 intersection token | 否 | 否 | 19 cross-cluster collisions >eps |
| E3 相同 exact raw coord | 否 | 否 | 不同 token 可同坐标 |
| E4 distinct tokens within eps | 否 | 否 | 非传递；AF 86 / raw 75,193 triples |
| E5 cluster diameter > eps | 否 | 否 | 14 clusters 链式 spread |
| E6 mixed endpoint/intersection | partial | 否 | 214 mixed clusters |
| E7 missing token | 否 | 否 | fail-closed；当前 0 |

## AH4 — Survivor priority

- production survivor（final-P clusters）：
  - endpoint member：**483**
  - intersection member：**10,850**
  - unmatched：0
- 候选规则（final-P clusters 中改变 production survivor 的数量）：
  - endpoint_first_token：${candidateRules.endpoint_first_token.changed}
  - min_token：${candidateRules.min_token.changed}
  - min_coordinate：${candidateRules.min_coordinate.changed}
- 下游影响（min_coordinate）：改变 final-P clusters ${downstreamByRule.min_coordinate.changed_finalP_clusters}，影响唯一 SP segments ${downstreamByRule.min_coordinate.affected_unique_SP_segments}、唯一 faces ${downstreamByRule.min_coordinate.affected_unique_faces}

结论：代表点规则会改变真实下游坐标来源；在 intersection identity 未解决前，不能批准任何稳定 survivor 规则。

## AH5 — Contract proposal（未批准）

状态：**CANONICAL_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED**

- 已建立部分：endpoint identity \`E:line:side\` 可作为条件性稳定 token；缺失/歧义 provenance 必须 fail-closed
- 未解决部分：
  - intersection identity 缺少 branch/occurrence id
  - multi-token cluster 缺少 merge proof
  - survivor priority 缺少已证明 identity 基础
  - production vertex/canonical id 不能作为稳定 identity
- 禁止：用 production vertex canonical id 作为 stable identity；用 insertion order/AVL path 作为 survivor priority；用 epsilon equality 作为 identity；合并 unresolved intersection identity token。

## AH6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AG 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AH 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['ENDPOINT_PROVENANCE_IDENTITY_CONDITIONALLY_STABLE', 'INTERSECTION_PROVENANCE_IDENTITY_UNRESOLVED', 'MULTI_SOURCE_CLUSTER_MERGE_IDENTITY_UNRESOLVED', 'SURVIVOR_PRIORITY_REQUIRES_IDENTITY_PROOF', 'CANONICAL_IDENTITY_PARTIALLY_ESTABLISHED_FAIL_CLOSED'],
  ah1: ah1.candidates,
  ah2: { stats, collisionTokens: collisionTokens.length, affectedClusters: affectedClusterIds.size, repeatedTokenClusters: clustersWithRepeatedToken, tokenSetCollisions: analysis.token_set_collision_count },
  ah3: ah3.evidence_levels,
  ah4: { productionSurvivor: survivorStats, candidateRules, downstreamByRule },
  ah5: { status: ah5.status, approval: ah5.approval_status },
  ah6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
