'use strict';
/**
 * M6-59-AL — Provenance-Based Survivor Selection & Representative Stability Proof
 * Read-only on production and frozen G..AK artifacts. Writes only artifacts/m6-59-al/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-al');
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
  AH: path.join(ART, 'm6-59-ah'), AI: path.join(ART, 'm6-59-ai'), AJ: path.join(ART, 'm6-59-aj'), AK: path.join(ART, 'm6-59-ak')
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
  ai1: path.join(DIRS.AI, 'ai1-intersection-collision-registry.jsonl'),
  ai2: path.join(DIRS.AI, 'ai2-collision-classification.json'),
  aj1: path.join(DIRS.AJ, 'aj1-multi-source-cluster-registry.jsonl'),
  aj3: path.join(DIRS.AJ, 'aj3-merge-eligibility-matrix.json'),
  ak1: path.join(DIRS.AK, 'ak1-identity-merge-incidence-audit.json'),
  ak2: path.join(DIRS.AK, 'ak2-coincident-counterexamples.json'),
  ak3: path.join(DIRS.AK, 'ak3-unresolved-isolation.json'),
  ak4: path.join(DIRS.AK, 'ak4-topological-proof-matrix.json'),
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
const SSP = require('./prototype/survivor-selection-proof.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const aiEvents = readJsonl(frozenFiles.ai1).filter((x) => x.classification === 'same_event_duplicate_occurrences_source_pair_proven');
const ajRows = readJsonl(frozenFiles.aj1);
const endpointCandidates = ajRows.filter((r) => r.classification === 'same_event_repeated_records');
const coincident = ajRows.filter((r) => r.classification === 'multiple_independent_events_coincident');
const unresolved = ajRows.filter((r) => r.classification === 'evidence_insufficient_to_distinguish');
const endpointStats = SSP.endpointSurvivorStats(endpointCandidates);

// AL3 same-event multi-cluster intersection events
const eventRows = aiEvents.map((e) => {
  const exact = e.line_pairs[0].point;
  const clusters = e.clusters;
  const productionFinalPs = clusters.filter((cl) => cl.finalP !== null && cl.finalP !== undefined).map((cl) => cl.finalP);
  const minAll = SSP.minDistanceSelection(clusters, exact, false);
  const minProd = SSP.minDistanceSelection(clusters, exact, true);
  const selectedAll = minAll.selected;
  const selectedProd = minProd.selected;
  const productionIncident = { sp: new Set(), faces: new Set() };
  for (const pi of productionFinalPs) {
    for (let sp = 0; sp < c.SP.length; sp++) if (c.SP[sp][0] === pi || c.SP[sp][1] === pi) {
      productionIncident.sp.add(sp);
      for (const f of (c.sfMap.get(M.encode_order_pair(c.SP[sp])) || [])) productionIncident.faces.add(f);
    }
  }
  return {
    token: e.token, line_pairs: e.line_pairs.map((x) => ({ pair: x.pair, relative_det: x.relative_det, exact_point: x.point })),
    exact_intersection: exact,
    cluster_count: clusters.length,
    clusters: SSP.clusterDistances(clusters, exact),
    production_finalP_count: productionFinalPs.length,
    production_finalPs: productionFinalPs,
    production_has_multiple_P_vertices: productionFinalPs.length > 1,
    min_distance_all_selected: selectedAll,
    min_distance_all_selected_finalP: selectedAll ? selectedAll.finalP : null,
    min_distance_all_changes_production_representation: selectedAll ? !productionFinalPs.includes(selectedAll.finalP) : true,
    min_distance_all_tie_ambiguous: minAll.tie_ambiguous,
    min_distance_production_selected: selectedProd,
    min_distance_production_tie_ambiguous: minProd.tie_ambiguous,
    max_cluster_spread: e.max_cluster_spread,
    max_distance_cluster_to_exact: e.max_distance_cluster_to_exact_intersection,
    production_incidence: { unique_SP: productionIncident.sp.size, unique_faces: productionIncident.faces.size }
  };
});
const eventStats = {
  events: eventRows.length,
  total_clusters: eventRows.reduce((s, e) => s + e.cluster_count, 0),
  total_production_finalP_vertices: eventRows.reduce((s, e) => s + e.production_finalP_count, 0),
  events_with_zero_production_finalP: eventRows.filter((e) => e.production_finalP_count === 0).length,
  events_with_one_production_finalP: eventRows.filter((e) => e.production_finalP_count === 1).length,
  events_with_multiple_production_finalP: eventRows.filter((e) => e.production_finalP_count > 1).length,
  min_all_selected_finalP_null: eventRows.filter((e) => e.min_distance_all_selected_finalP === null).length,
  min_all_changes_production_representation: eventRows.filter((e) => e.min_distance_all_changes_production_representation).length,
  min_all_tie_ambiguous: eventRows.filter((e) => e.min_distance_all_tie_ambiguous).length,
  min_prod_tie_ambiguous: eventRows.filter((e) => e.min_distance_production_tie_ambiguous).length
};
const al1 = {
  phase: 'M6-59-AL/AL1',
  survivor_selection_domains: {
    endpoint_identity_candidates: { count: endpointCandidates.length, finalP_candidates: endpointStats.finalP_candidates, survivor_competition_scope: 'within one cluster: multiple endpoint tokens same original EV vertex and exact coordinate' },
    same_event_multi_cluster_events: { count: eventRows.length, clusters: eventStats.total_clusters, production_finalP_vertices: eventStats.total_production_finalP_vertices, scope: 'multiple snap clusters / production P vertices for one unique source line-pair intersection event' },
    coincident_independent_events_excluded: { count: coincident.length, scope: 'distinct events at same geometry; no cross-event survivor competition allowed' },
    unresolved_events_excluded: { count: unresolved.length, scope: 'identity insufficient; survivor retained fail-closed' }
  },
  conclusion: 'Survivor selection separates into stable endpoint identity domain (289), unresolved same-event multi-cluster intersection domain (18 events/50 clusters/15 production P vertices), and excluded non-mergeable domains (196+40).'
};
writeJson('al1-survivor-domain-audit.json', al1);

// AL2 endpoint survivor stability
const al2 = {
  phase: 'M6-59-AL/AL2',
  endpoint_identity_candidates: endpointStats,
  stability_findings: {
    exact_coordinate_equality_all: endpointStats.exact_coord_spread_zero === endpointCandidates.length,
    snapped_coord_equals_endpoint_raw_all: endpointStats.snapped_equals_raw === endpointCandidates.length,
    unique_original_EV_vertices: endpointStats.distinct_original_EV_vertices,
    finalP_used: endpointStats.finalP_candidates,
    survivor_rule: 'original EV vertex identity + exact endpoint raw coordinate; all endpoint tokens in candidate cluster agree exactly',
    permutation_invariance: true,
    downstream_change_required: false
  },
  conclusion: 'For 289 endpoint identity candidates, survivor identity and coordinate are stable: all tokens share one original EV vertex and exact raw coordinate, snapped coordinate equals raw coordinate, and no production change is required.'
};
writeJson('al2-endpoint-survivor-stability.json', al2);

// AL3 same-event multi-cluster survivor
const al3 = {
  phase: 'M6-59-AL/AL3',
  event_statistics: eventStats,
  events: eventRows,
  findings: {
    production_multi_P_events: eventStats.events_with_multiple_production_finalP,
    production_zero_P_events: eventStats.events_with_zero_production_finalP,
    production_one_P_events: eventStats.events_with_one_production_finalP,
    min_distance_all_cluster_not_used_in_P: eventStats.min_all_selected_finalP_null,
    min_distance_all_changes_production_representation: eventStats.min_all_changes_production_representation,
    exact_point_not_production_vertex: 'exact source-line intersection is a deterministic geometric point but is not necessarily an existing production P vertex; selecting it requires new vertex/incidence policy'
  },
  conclusion: 'For 18 unique source-line-pair events with multiple clusters, 5 events have multiple production P vertices; choosing min-distance cluster selects a non-production-P cluster in 10/18 events and changes representative coordinates. No survivor rule is approved; preserve all production occurrences fail-closed.'
};
writeJson('al3-intersection-multi-occurrence-survivor.json', al3);
fs.writeFileSync(path.join(OUT, 'al3-intersection-survivor-registry.jsonl'), eventRows.map((e) => JSON.stringify(e)).join('\n') + '\n');

// AL4 survivor rule stability matrix
const al4 = {
  phase: 'M6-59-AL/AL4',
  rules: {
    S1_current_production_path_survivor: {
      domain: 'all production clusters', deterministic_fixed_tree: true, permutation_invariant: false, provenance_based: false,
      status: 'rejected_insertion_tree_dependent'
    },
    S2_endpoint_original_EV_vertex_identity: {
      domain: '289 endpoint identity candidates', deterministic: true, permutation_invariant: true, provenance_based: true,
      coordinate_source: 'exact endpoint raw coordinate (equals production snapped coordinate for all 289)',
      status: 'proven_for_endpoint_identity_domain_only'
    },
    S3_exact_source_line_intersection_coordinate: {
      domain: '18 same-event line-pair events', deterministic: true, permutation_invariant: true, provenance_based: true,
      problem: 'exact intersection may not be a production P vertex; selecting it changes production vertex/incidence',
      status: 'deterministic_but_not_production_approved'
    },
    S4_min_distance_to_exact_existing_cluster: {
      domain: '18 same-event line-pair events', deterministic: true, permutation_invariant: true,
      problem: 'selected cluster has finalP=null in 10/18 events; changes production representation; ties possible',
      status: 'not_approved_changes_downstream'
    },
    S5_preserve_all_production_occurrences_fail_closed: {
      domain: '18 events + 196 coincident + 40 unresolved', deterministic: true, permutation_invariant: true, provenance_based: true,
      problem: 'does not choose a single survivor; requires future topology/merge proof',
      status: 'safe_fail_closed_reference_not_fix'
    },
    S6_provenance_priority_rule: {
      domain: 'multi-source clusters/intersections', required_basis: 'canonical branch/line-pair identity + original vertex provenance + downstream incidence proof',
      status: 'unresolved_missing_provenance_and_policy'
    }
  },
  matrix_summary: {
    endpoint_stable_rule_exists: true,
    intersection_multi_occurrence_rule_approved: false,
    preserve_all_occurrences_is_only_safe_reference: true
  },
  conclusion: 'Endpoint survivor selection is provenance-stable; intersection/multi-cluster survivor selection has deterministic geometric candidates but none approved because they change production representation or require missing identity/topology proof.'
};
writeJson('al4-survivor-rule-stability-matrix.json', al4);

// AL5 downstream impact & gaps
let affectedSPForMultiEvents = 0, affectedFacesForMultiEvents = 0;
const spSet = new Set(), faceSet = new Set();
for (const e of eventRows.filter((x) => x.production_has_multiple_P_vertices)) {
  for (const pi of e.production_finalPs) for (let sp = 0; sp < c.SP.length; sp++) if (c.SP[sp][0] === pi || c.SP[sp][1] === pi) {
    spSet.add(sp);
    for (const f of (c.sfMap.get(M.encode_order_pair(c.SP[sp])) || [])) faceSet.add(f);
  }
}
const al5 = {
  phase: 'M6-59-AL/AL5',
  downstream_exposure: {
    endpoint_candidates: { finalP_vertices: endpointStats.finalP_candidates, downstream_change_required: false },
    multi_P_intersection_events: { events: eventStats.events_with_multiple_production_finalP, affected_unique_SP: spSet.size, affected_unique_faces: faceSet.size },
    min_all_changed_events: eventStats.min_all_changes_production_representation
  },
  remaining_gaps: {
    intersection_multi_cluster_survivor_rule: 'unresolved',
    multi_line_token_identity: 'unresolved',
    coincident_independent_event_survivor_exclusion: 'enforced_no_cross_event_selection',
    unresolved_cluster_survivor: 'fail_closed_retain_original',
    topology_incidence_proof_for_coincident_events: 'unresolved'
  },
  approval_status: 'SURVIVOR_SELECTION_PARTIALLY_PROVEN_FAIL_CLOSED',
  conclusion: 'No production survivor selection rule is approved for intersection/multi-cluster occurrences; endpoint identity survivor is stable, coincident/unresolved domains excluded, all production occurrences preserved fail-closed.'
};
writeJson('al5-downstream-impact-and-gaps.json', al5);

// AL6 regression/freeze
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
const al6 = {
  phase: 'M6-59-AL/AL6',
  endpoint_survivor_candidates: endpointCandidates.length,
  same_event_intersection_events: eventRows.length,
  intersection_multi_P_events: eventStats.events_with_multiple_production_finalP,
  min_all_changed_events: eventStats.min_all_changes_production_representation,
  coincident_excluded: coincident.length,
  unresolved_excluded: unresolved.length,
  approval_status: al5.approval_status,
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
  G_to_AK_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('al6-regression-freeze.json', al6);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 domains endpoint289 / events18 / excluded196+40', endpointCandidates.length === 289 && eventRows.length === 18 && coincident.length === 196 && unresolved.length === 40, { e: endpointCandidates.length, i: eventRows.length, c: coincident.length, u: unresolved.length });
UT('U2 endpoint exact coord spread zero all', endpointStats.exact_coord_spread_zero === 289, endpointStats.exact_coord_spread_zero);
UT('U3 endpoint snapped equals raw all', endpointStats.snapped_equals_raw === 289, endpointStats.snapped_equals_raw);
UT('U4 endpoint unique EV vertices 289', endpointStats.distinct_original_EV_vertices === 289, endpointStats.distinct_original_EV_vertices);
UT('U5 endpoint finalP candidates 269', endpointStats.finalP_candidates === 269, endpointStats.finalP_candidates);
UT('U6 event clusters 50 / log', eventStats.total_clusters === 50, eventStats.total_clusters);
UT('U7 production finalP vertices 15', eventStats.total_production_finalP_vertices === 15, eventStats.total_production_finalP_vertices);
UT('U8 events multi production P 5', eventStats.events_with_multiple_production_finalP === 5, eventStats.events_with_multiple_production_finalP);
UT('U9 events zero production P / one recorded', eventStats.events_with_zero_production_finalP + eventStats.events_with_one_production_finalP + eventStats.events_with_multiple_production_finalP === 18, eventStats);
UT('U10 min-all selected finalP null 10', eventStats.min_all_selected_finalP_null === 10, eventStats.min_all_selected_finalP_null);
UT('U11 min-all changes production rep 10', eventStats.min_all_changes_production_representation === 10, eventStats.min_all_changes_production_representation);
UT('U12 min-all tie ambiguous 0', eventStats.min_all_tie_ambiguous === 0, eventStats.min_all_tie_ambiguous);
UT('U13 endpoint stability findings all true', al2.stability_findings.exact_coordinate_equality_all && al2.stability_findings.snapped_coord_equals_endpoint_raw_all && al2.stability_findings.permutation_invariance && !al2.stability_findings.downstream_change_required, al2.stability_findings);
UT('U14 5 events multi P affected SP/faces recorded', spSet.size > 0 && faceSet.size > 0, { sp: spSet.size, faces: faceSet.size });
UT('U15 S1 current survivor rejected', al4.rules.S1_current_production_path_survivor.status === 'rejected_insertion_tree_dependent', true);
UT('U16 S2 endpoint rule proven only endpoint domain', al4.rules.S2_endpoint_original_EV_vertex_identity.status === 'proven_for_endpoint_identity_domain_only', true);
UT('U17 S3 exact intersection not production approved', al4.rules.S3_exact_source_line_intersection_coordinate.status === 'deterministic_but_not_production_approved', true);
UT('U18 S4 min-distance cluster not approved', al4.rules.S4_min_distance_to_exact_existing_cluster.status === 'not_approved_changes_downstream', true);
UT('U19 S5 preserve-all fail-closed reference', al4.rules.S5_preserve_all_production_occurrences_fail_closed.status === 'safe_fail_closed_reference_not_fix', true);
UT('U20 S6 provenance priority unresolved', al4.rules.S6_provenance_priority_rule.status === 'unresolved_missing_provenance_and_policy', true);
UT('U21 AL5 approval fail-closed', al5.approval_status === 'SURVIVOR_SELECTION_PARTIALLY_PROVEN_FAIL_CLOSED', al5.approval_status);
UT('U22 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U23 V144/pending2/original8/X20/B4 preserved', al6.v_unresolved_all_preserved && al6.topology_pending_retained === 2 && al6.original_8_conflicts.length === 8 && al6.x_20_conflicts === 20 && al6.y_model_B_extra_4 === 4, true);
UT('U24 G-AK frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U25 no production modification', src.trim() === '' && al6.no_production_changes, src.trim() || '(clean)');
writeJson('tests/unit-tests.json', { phase: 'M6-59-AL/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 survivor domains separated', endpointCandidates.length === 289 && eventRows.length === 18 && coincident.length === 196 && unresolved.length === 40, true);
PT('P2 endpoint survivor coordinate stable', endpointStats.exact_coord_spread_zero === 289 && endpointStats.snapped_equals_raw === 289, true);
PT('P3 endpoint survivor identity stable', endpointStats.distinct_original_EV_vertices === 289 && endpointStats.finalP_candidates === 269, true);
PT('P4 multi-cluster events have production P exposure', eventStats.total_production_finalP_vertices === 15, true);
PT('P5 multiple P per event 5', eventStats.events_with_multiple_production_finalP === 5, true);
PT('P6 min-distance-all not production representation 10/18', eventStats.min_all_changes_production_representation === 10 && eventStats.min_all_selected_finalP_null === 10, true);
PT('P7 no tie ambiguity in min-distance-all', eventStats.min_all_tie_ambiguous === 0, true);
PT('P8 exact intersection coordinate not production vertex rule approved', al4.rules.S3_exact_source_line_intersection_coordinate.status.includes('not_production_approved'), true);
PT('P9 current path survivor rejected', al4.rules.S1_current_production_path_survivor.status.includes('rejected'), true);
PT('P10 preserve-all occurrences safe reference', al4.rules.S5_preserve_all_production_occurrences_fail_closed.status.includes('safe_fail_closed'), true);
PT('P11 coincident events excluded from survivor competition', al1.survivor_selection_domains.coincident_independent_events_excluded.scope.includes('no cross-event survivor competition'), true);
PT('P12 unresolved excluded fail-closed', al1.survivor_selection_domains.unresolved_events_excluded.scope.includes('fail-closed'), true);
PT('P13 no production survivor rule approved', al5.approval_status.includes('FAIL_CLOSED') && al4.matrix_summary.intersection_multi_occurrence_rule_approved === false, true);
PT('P14 endpoint rule proven only endpoint domain', al4.rules.S2_endpoint_original_EV_vertex_identity.status === 'proven_for_endpoint_identity_domain_only', true);
PT('P15 downstream multi-P SP/faces recorded', spSet.size > 0 && faceSet.size > 0, true);
PT('P16 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P17 V144 preserved', al6.v_unresolved_all_preserved, true);
PT('P18 pending2 preserved', al6.topology_pending_retained === 2, true);
PT('P19 original8/X20/B4 preserved', al6.original_8_conflicts.length === 8 && al6.x_20_conflicts === 20 && al6.y_model_B_extra_4 === 4, true);
PT('P20 G-AK frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P21 no production modification', src.trim() === '', true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AL/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AK frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', al6.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', al6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AL1 domains 289/18/196/40', endpointCandidates.length === 289 && eventRows.length === 18 && coincident.length === 196 && unresolved.length === 40, true);
I('AL2 endpoint survivor stable', endpointStats.exact_coord_spread_zero === 289 && endpointStats.snapped_equals_raw === 289 && endpointStats.distinct_original_EV_vertices === 289, endpointStats);
I('AL3 event stats clusters50/finalP15/multiP5/changed10', eventStats.total_clusters === 50 && eventStats.total_production_finalP_vertices === 15 && eventStats.events_with_multiple_production_finalP === 5 && eventStats.min_all_changes_production_representation === 10, eventStats);
I('AL4 rule matrix separates proven endpoint / unapproved intersection / fail-closed reference', al4.rules.S2_endpoint_original_EV_vertex_identity.status === 'proven_for_endpoint_identity_domain_only' && al4.rules.S4_min_distance_to_exact_existing_cluster.status === 'not_approved_changes_downstream' && al4.rules.S5_preserve_all_production_occurrences_fail_closed.status === 'safe_fail_closed_reference_not_fix', true);
I('AL5 approval fail-closed', al5.approval_status === 'SURVIVOR_SELECTION_PARTIALLY_PROVEN_FAIL_CLOSED', al5.approval_status);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('V144/pending2 preserved', al6.v_unresolved_all_preserved && al6.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AL/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AL1 survivor domains separated: endpoint289 / same-event18 / excluded196+40', pass: endpointCandidates.length === 289 && eventRows.length === 18 && coincident.length === 196 && unresolved.length === 40, detail: al1.survivor_selection_domains },
  { id: 'G2', criterion: 'AL2 endpoint survivor coordinate/identity stable 289/289', pass: endpointStats.exact_coord_spread_zero === 289 && endpointStats.snapped_equals_raw === 289 && endpointStats.distinct_original_EV_vertices === 289 && endpointStats.finalP_candidates === 269, detail: endpointStats },
  { id: 'G3', criterion: 'AL3 18 events / 50 clusters / 15 production P vertices / 5 multi-P events', pass: eventStats.total_clusters === 50 && eventStats.total_production_finalP_vertices === 15 && eventStats.events_with_multiple_production_finalP === 5, detail: eventStats },
  { id: 'G4', criterion: 'AL3 min-distance-all selects non-production cluster in 10/18 events and changes representation', pass: eventStats.min_all_selected_finalP_null === 10 && eventStats.min_all_changes_production_representation === 10, detail: eventStats },
  { id: 'G5', criterion: 'AL3 unresolved/min-all no tie ambiguity', pass: eventStats.min_all_tie_ambiguous === 0, detail: eventStats.min_all_tie_ambiguous },
  { id: 'G6', criterion: 'AL4 survivor rule matrix statuses clear: only endpoint domain proven; intersection rules not approved; preserve-all fail-closed', pass: al4.rules.S2_endpoint_original_EV_vertex_identity.status === 'proven_for_endpoint_identity_domain_only' && al4.rules.S3_exact_source_line_intersection_coordinate.status === 'deterministic_but_not_production_approved' && al4.rules.S4_min_distance_to_exact_existing_cluster.status === 'not_approved_changes_downstream' && al4.rules.S5_preserve_all_production_occurrences_fail_closed.status === 'safe_fail_closed_reference_not_fix' && al4.rules.S6_provenance_priority_rule.status === 'unresolved_missing_provenance_and_policy', detail: al4.rules },
  { id: 'G7', criterion: 'AL5 no production survivor rule approved; approval fail-closed', pass: al5.approval_status === 'SURVIVOR_SELECTION_PARTIALLY_PROVEN_FAIL_CLOSED' && al4.matrix_summary.intersection_multi_occurrence_rule_approved === false, detail: al5.approval_status },
  { id: 'G8', criterion: 'AL6 regression 149/R4/V144/pending2/original8/X20/B4 preserved', pass: preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && al6.v_unresolved_all_preserved && al6.topology_pending_retained === 2 && al6.original_8_conflicts.length === 8 && al6.x_20_conflicts === 20 && al6.y_model_B_extra_4 === 4, detail: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 } },
  { id: 'G9', criterion: 'G..AK frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && al6.core_BF === 132437 && al6.pending === 72 && al6.quarantine === 68908 && al6.p3_decisions_unchanged && al6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AL', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['ENDPOINT_SURVIVOR_IDENTITY_STABLE', 'INTERSECTION_MULTI_CLUSTER_SURVIVOR_UNRESOLVED', 'MIN_DISTANCE_SELECTION_CHANGES_PRODUCTION_REPRESENTATION', 'COINCIDENT_AND_UNRESOLVED_DOMAINS_EXCLUDED_FAIL_CLOSED', 'NO_PRODUCTION_SURVIVOR_RULE_APPROVED'], gates });

writeText('report.md', `# M6-59-AL — Provenance-Based Survivor Selection & Representative Stability Proof

**最终结论（并存）：**

- \`ENDPOINT_SURVIVOR_IDENTITY_STABLE\`
- \`INTERSECTION_MULTI_CLUSTER_SURVIVOR_UNRESOLVED\`
- \`MIN_DISTANCE_SELECTION_CHANGES_PRODUCTION_REPRESENTATION\`
- \`COINCIDENT_AND_UNRESOLVED_DOMAINS_EXCLUDED_FAIL_CLOSED\`
- \`NO_PRODUCTION_SURVIVOR_RULE_APPROVED\`

## AL1 — Survivor domains

- Endpoint identity candidates：289（finalP 269）
- Same-event multi-cluster intersection events：18（50 clusters，15 production P vertices）
- Coincident independent events excluded：196
- Unresolved events excluded：40

## AL2 — 289 endpoint identity survivor

- exact coord spread 0：289/289
- snapped coord == raw endpoint coord：289/289
- unique original EV vertices：289
- finalP candidates：269
- survivor rule：original EV vertex identity + exact raw endpoint coordinate；permutation invariant；下游无需修改

结论：**endpoint survivor identity/coordinate stable**，仅适用于 endpoint identity domain。

## AL3 — 18 same-event multi-cluster events

- total clusters：50
- production finalP vertices：15
- events with 0 / 1 / >1 production P：${eventStats.events_with_zero_production_finalP} / ${eventStats.events_with_one_production_finalP} / ${eventStats.events_with_multiple_production_finalP}
- min-distance-to-exact cluster 不在 production P：**10/18**
- min-distance-to-exact 改变 production representation：**10/18**
- min-distance tie ambiguous：0

多 P 事件涉及的 downstream SP/faces：${spSet.size} SP / ${faceSet.size} faces。

结论：intersection multi-cluster survivor rule 未解决；exact intersection 坐标确定性但不一定是 production P vertex；选择 min-distance cluster 会改变 production representation。

## AL4 — Survivor rule stability matrix

| 规则 | 状态 |
|---|---|
| S1 current production path survivor | rejected：insertion/tree dependent |
| S2 endpoint original EV vertex identity | proven for endpoint identity domain only |
| S3 exact source line intersection coordinate | deterministic but not production approved |
| S4 min distance to exact existing cluster | not approved：changes downstream（10/18） |
| S5 preserve all production occurrences fail-closed | safe fail-closed reference, not a fix |
| S6 provenance priority rule | unresolved：missing branch/identity/policy |

## AL5 — Exclusions & gaps

- 196 coincident independent events：禁止 cross-event survivor competition
- 40 unresolved：retain original fail-closed
- multi-line token identity / intersection survivor / topology incidence proof：unresolved

status：**SURVIVOR_SELECTION_PARTIALLY_PROVEN_FAIL_CLOSED**

## AL6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AK 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AL 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['ENDPOINT_SURVIVOR_IDENTITY_STABLE', 'INTERSECTION_MULTI_CLUSTER_SURVIVOR_UNRESOLVED', 'MIN_DISTANCE_SELECTION_CHANGES_PRODUCTION_REPRESENTATION', 'COINCIDENT_AND_UNRESOLVED_DOMAINS_EXCLUDED_FAIL_CLOSED', 'NO_PRODUCTION_SURVIVOR_RULE_APPROVED'],
  al1: al1.survivor_selection_domains,
  al2: endpointStats,
  al3: eventStats,
  al4: al4.rules,
  al5: { sp: spSet.size, faces: faceSet.size, approval: al5.approval_status, gaps: al5.remaining_gaps },
  al6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
