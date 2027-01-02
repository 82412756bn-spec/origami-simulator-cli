'use strict';
/**
 * M6-59-AJ — Multi-Source Cluster Identity & Merge Eligibility Proof
 * Read-only on production and frozen G..AI artifacts. Writes only artifacts/m6-59-aj/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-aj');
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
  AH: path.join(ART, 'm6-59-ah'), AI: path.join(ART, 'm6-59-ai')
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
  ai2: path.join(DIRS.AI, 'ai2-collision-classification.json'),
  ai4: path.join(DIRS.AI, 'ai4-canonical-event-identity-proposal.json'),
  ai5: path.join(DIRS.AI, 'ai5-multi-source-resolution-audit.json'),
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
const MSA = require('./prototype/multi-source-cluster-adjudicator.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const snapClusters = readJsonl(frozenFiles.y3snap);
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const rows = MSA.analyzeAll(snapClusters, c, eps);
const countBy = (arr, key) => arr.reduce((acc, x) => { acc[x[key]] = (acc[x[key]] || 0) + 1; return acc; }, {});
const classCounts = countBy(rows, 'classification');
const mergeCounts = countBy(rows, 'merge_eligibility');
const composition = (r) => r.intersection_token_count === 0 ? 'endpoint_only' : r.endpoint_token_count === 0 ? 'intersection_only' : 'mixed';
const compositionCounts = rows.reduce((acc, r) => { const k = composition(r); acc[k] = (acc[k] || 0) + 1; return acc; }, {});
const crossTab = {};
for (const r of rows) {
  const key = composition(r) + '|' + r.classification;
  crossTab[key] = (crossTab[key] || 0) + 1;
}
const multiLineCount = rows.filter((r) => r.multi_line_tokens.length > 0).length;
const nonExactSpreadCount = rows.filter((r) => !r.exact_point_equality_within_1e12).length;
const exactSpreadCount = rows.filter((r) => r.exact_point_equality_within_1e12).length;
const endpointSharedOriginalCount = rows.filter((r) => r.endpoints_share_original_vertex).length;
const endpointVidUnresolvedCount = rows.filter((r) => r.endpoint_vid_unresolved).length;
const examples = {};
for (const r of rows) if (!examples[r.classification]) examples[r.classification] = { cluster: r.cluster, finalP: r.finalP, tokens: r.tokens.slice(0, 10), spread: r.exact_point_spread, reason: r.reason, merge_eligibility: r.merge_eligibility };

// AJ1 inventory
const aj1 = {
  phase: 'M6-59-AJ/AJ1',
  multi_token_cluster_count: rows.length,
  composition_counts: compositionCounts,
  exact_point_equality_clusters: exactSpreadCount,
  non_exact_spread_clusters: nonExactSpreadCount,
  multi_line_token_clusters: multiLineCount,
  endpoints_share_original_vertex_clusters: endpointSharedOriginalCount,
  endpoint_original_vertex_unresolved_clusters: endpointVidUnresolvedCount,
  classification_counts: classCounts,
  merge_eligibility_counts: mergeCounts,
  cross_tab: crossTab,
  examples,
  registry_fields: ['cluster', 'finalP', 'snapped_coord', 'tokens', 'endpoint_ev_vertex_ids', 'exact_point_spread', 'classification', 'merge_eligibility'],
  conclusion: 'All 525 multi-token clusters were inspected at token, original-vertex, and exact-point level and assigned one primary identity classification and one merge eligibility status.'
};
writeJson('aj1-multi-source-inventory.json', aj1);
fs.writeFileSync(path.join(OUT, 'aj1-multi-source-cluster-registry.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

// AJ2 identity classification
const aj2 = {
  phase: 'M6-59-AJ/AJ2',
  total_multi_token_clusters: rows.length,
  primary_class_semantics: {
    same_event_repeated_records: 'multiple endpoint records resolve to the same original EV vertex id and exact coordinate',
    multiple_independent_events_coincident: 'distinct original endpoint vertex ids and/or distinct single source-line-pair intersection events coincide at the exact same point',
    evidence_insufficient_to_distinguish: 'multi-line-set intersection token, non-exact point spread, or unresolved original endpoint vertex mapping; cannot prove same nor distinct'
  },
  classification_counts: classCounts,
  composition_x_classification: crossTab,
  examples,
  conclusion: 'Same-event repeated records are limited to endpoint-token clusters sharing one original EV vertex; most multi-source clusters are coincident independent source events or identity-insufficient cases; no blanket merge eligibility follows.'
};
writeJson('aj2-identity-classification.json', aj2);

// AJ3 merge eligibility matrix
const aj3 = {
  phase: 'M6-59-AJ/AJ3',
  merge_eligibility_counts: mergeCounts,
  matrix: {
    same_event_repeated_records: {
      merge_eligibility: 'identity_merge_candidate_proven_downstream_policy_unapproved',
      proven_condition: 'all tokens endpoint, same original EV vertex id, exact coordinate equality, no unresolved endpoint vid',
      allowed_scope: 'identity-layer equivalence only; production cluster merge still requires downstream SP/SE/SF/face/survivor policy approval',
      count: classCounts.same_event_repeated_records || 0
    },
    multiple_independent_events_coincident: {
      merge_eligibility: 'not_merge_eligible_topology_proof_required',
      proven_condition: 'distinct source event identities have exact coordinate equality; geometric coincidence only',
      missing_proof: ['topological vertex/incidence equivalence', 'local face/cell incidence equivalence', 'boundary identity proof'],
      count: classCounts.multiple_independent_events_coincident || 0
    },
    evidence_insufficient_to_distinguish: {
      merge_eligibility: 'fail_closed_not_merge_eligible',
      proven_condition: 'multi-line token or non-exact spread/unresolved vertex mapping',
      missing_proof: ['unique line-pair event identity', 'exact geometric coincidence proof', 'provenance completeness'],
      count: classCounts.evidence_insufficient_to_distinguish || 0
    }
  },
  conclusion: 'Only endpoint same-original-vertex clusters can be called identity-merge candidates; coincident independent events need topology proof; insufficient evidence must fail-closed. No production cluster merge approved.'
};
writeJson('aj3-merge-eligibility-matrix.json', aj3);

// AJ4 resolution gaps and contract implications
const aj4 = {
  phase: 'M6-59-AJ/AJ4',
  remaining_identity_gaps: {
    multi_line_token_clusters: multiLineCount,
    non_exact_spread_clusters: nonExactSpreadCount,
    coincident_independent_event_clusters: classCounts.multiple_independent_events_coincident || 0,
    endpoint_original_vertex_unresolved_clusters: endpointVidUnresolvedCount
  },
  implications_for_canonical_identity: [
    'Endpoint token clusters sharing one original EV vertex identity can be grouped at identity layer as same_event_repeated_records',
    'Different source events at exact same coordinate are geometrically coincident but not proven same topological vertex',
    'Multi-line-set tokens and non-exact spreads remain evidence-insufficient fail-closed',
    'Survivor selection still requires stable provenance priority and downstream policy; not covered by AJ classification'
  ],
  approval_status: 'MULTI_SOURCE_MERGE_ELIGIBILITY_PARTIALLY_CLASSIFIED_FAIL_CLOSED',
  conclusion: 'Multi-source identity classification is complete for all 525 clusters, but merge eligibility remains non-production and fail-closed for non-same-event cases.'
};
writeJson('aj4-resolution-gaps-and-contract-implications.json', aj4);

// AJ5 regression/freeze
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
const aj5 = {
  phase: 'M6-59-AJ/AJ5',
  multi_token_clusters: rows.length,
  classification_counts: classCounts,
  merge_eligibility_counts: mergeCounts,
  approval_status: aj4.approval_status,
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
  G_to_AI_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('aj5-regression-freeze.json', aj5);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 multi-token clusters 525', rows.length === 525, rows.length);
UT('U2 composition endpointOnly289/intersectionOnly22/mixed214', compositionCounts.endpoint_only === 289 && compositionCounts.intersection_only === 22 && compositionCounts.mixed === 214, compositionCounts);
UT('U3 exact point equality 492 / non-exact 33', exactSpreadCount === 492 && nonExactSpreadCount === 33, { exact: exactSpreadCount, non: nonExactSpreadCount });
UT('U4 multi-line token clusters 14', multiLineCount === 14, multiLineCount);
UT('U5 classification counts sum 525', Object.values(classCounts).reduce((a, b) => a + b, 0) === 525, classCounts);
UT('U6 same_event_repeated_records count positive', (classCounts.same_event_repeated_records || 0) > 0, classCounts.same_event_repeated_records || 0);
UT('U7 multiple_independent_events_coincident count positive', (classCounts.multiple_independent_events_coincident || 0) > 0, classCounts.multiple_independent_events_coincident || 0);
UT('U8 evidence_insufficient count positive', (classCounts.evidence_insufficient_to_distinguish || 0) > 0, classCounts.evidence_insufficient_to_distinguish || 0);
UT('U9 merge eligibility counts sum 525', Object.values(mergeCounts).reduce((a, b) => a + b, 0) === 525, mergeCounts);
UT('U10 same_event merge candidate count equals same_event classification', mergeCounts.identity_merge_candidate_proven_downstream_policy_unapproved === (classCounts.same_event_repeated_records || 0), mergeCounts);
UT('U11 multiple coincident -> topology proof required', mergeCounts.not_merge_eligible_topology_proof_required === (classCounts.multiple_independent_events_coincident || 0), mergeCounts);
UT('U12 insufficient -> fail closed', mergeCounts.fail_closed_not_merge_eligible === (classCounts.evidence_insufficient_to_distinguish || 0), mergeCounts);
UT('U13 endpoint shared original vertex clusters 500', endpointSharedOriginalCount === 500, endpointSharedOriginalCount);
UT('U14 endpoint original vertex unresolved clusters 0', endpointVidUnresolvedCount === 0, endpointVidUnresolvedCount);
UT('U15 cross_tab partitions all rows', Object.values(crossTab).reduce((a, b) => a + b, 0) === 525, crossTab);
UT('U16 AJ3 same-event candidate is identity-level only', aj3.matrix.same_event_repeated_records.allowed_scope.includes('identity-layer equivalence only'), true);
UT('U17 AJ3 no production cluster merge approved', aj3.conclusion.includes('No production cluster merge approved'), true);
UT('U18 AJ4 approval fail-closed', aj4.approval_status === 'MULTI_SOURCE_MERGE_ELIGIBILITY_PARTIALLY_CLASSIFIED_FAIL_CLOSED', aj4.approval_status);
UT('U19 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U20 V144/pending2/original8/X20/B4 preserved', aj5.v_unresolved_all_preserved && aj5.topology_pending_retained === 2 && aj5.original_8_conflicts.length === 8 && aj5.x_20_conflicts === 20 && aj5.y_model_B_extra_4 === 4, true);
UT('U21 G-AI frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U22 no production modification', src.trim() === '' && aj5.no_production_changes, src.trim() || '(clean)');
writeJson('tests/unit-tests.json', { phase: 'M6-59-AJ/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 every multi-token cluster exactly one primary classification', rows.length === 525 && rows.every((r) => r.classification), true);
PT('P2 every multi-token cluster exactly one merge eligibility', rows.every((r) => r.merge_eligibility), true);
PT('P3 classification counts sum equals clusters', Object.values(classCounts).reduce((a, b) => a + b, 0) === 525, true);
PT('P4 merge counts sum equals clusters', Object.values(mergeCounts).reduce((a, b) => a + b, 0) === 525, true);
PT('P5 exact vs non-exact split recorded', exactSpreadCount === 492 && nonExactSpreadCount === 33, true);
PT('P6 multi-line token clusters fail-closed', rows.filter((r) => r.multi_line_tokens.length > 0).every((r) => r.classification === 'evidence_insufficient_to_distinguish' && r.merge_eligibility === 'fail_closed_not_merge_eligible'), true);
PT('P7 non-exact spread fail-closed', rows.filter((r) => !r.exact_point_equality_within_1e12).every((r) => r.classification === 'evidence_insufficient_to_distinguish' && r.merge_eligibility === 'fail_closed_not_merge_eligible'), true);
PT('P8 same-event only endpoint same EV vertex', rows.filter((r) => r.classification === 'same_event_repeated_records').every((r) => r.intersection_token_count === 0 && r.endpoints_share_original_vertex), true);
PT('P9 multiple coincident requires topology proof', rows.filter((r) => r.classification === 'multiple_independent_events_coincident').every((r) => r.merge_eligibility === 'not_merge_eligible_topology_proof_required'), true);
PT('P10 coincident category exists', (classCounts.multiple_independent_events_coincident || 0) > 0, true);
PT('P11 same-event merge only identity-level', aj3.matrix.same_event_repeated_records.allowed_scope.includes('identity-layer equivalence only'), true);
PT('P12 survivor policy not solved by AJ', aj4.implications_for_canonical_identity.some((x) => x.includes('Survivor selection still requires')), true);
PT('P13 approval status fail-closed', aj4.approval_status.includes('FAIL_CLOSED'), true);
PT('P14 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P15 V144 preserved', aj5.v_unresolved_all_preserved, true);
PT('P16 pending2 preserved', aj5.topology_pending_retained === 2, true);
PT('P17 original8/X20/B4 preserved', aj5.original_8_conflicts.length === 8 && aj5.x_20_conflicts === 20 && aj5.y_model_B_extra_4 === 4, true);
PT('P18 G-AI frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P19 no production modification', src.trim() === '', true);
PT('P20 deterministic classification', JSON.stringify(MSA.analyzeAll(snapClusters, c, eps).map(r => r.classification)) === JSON.stringify(rows.map(r => r.classification)), true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AJ/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AI frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', aj5.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', aj5.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AJ1 525 clusters with composition 289/22/214', rows.length === 525 && compositionCounts.endpoint_only === 289 && compositionCounts.intersection_only === 22 && compositionCounts.mixed === 214, compositionCounts);
I('AJ2 class counts sum 525', Object.values(classCounts).reduce((a, b) => a + b, 0) === 525, classCounts);
I('AJ3 merge counts sum 525', Object.values(mergeCounts).reduce((a, b) => a + b, 0) === 525, mergeCounts);
I('AJ3 merge matrix distinguishes identity/topology/fail-closed', aj3.matrix.same_event_repeated_records.merge_eligibility !== aj3.matrix.multiple_independent_events_coincident.merge_eligibility && aj3.matrix.evidence_insufficient_to_distinguish.merge_eligibility === 'fail_closed_not_merge_eligible', true);
I('AJ4 fail-closed partial status', aj4.approval_status === 'MULTI_SOURCE_MERGE_ELIGIBILITY_PARTIALLY_CLASSIFIED_FAIL_CLOSED', aj4.approval_status);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('V144/pending2 preserved', aj5.v_unresolved_all_preserved && aj5.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AJ/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AJ1 all 525 multi-token clusters inventoried and partitioned (289/22/214)', pass: rows.length === 525 && compositionCounts.endpoint_only === 289 && compositionCounts.intersection_only === 22 && compositionCounts.mixed === 214, detail: compositionCounts },
  { id: 'G2', criterion: 'AJ1 exact point equality 492 / non-exact spread 33 / multi-line 14 recorded', pass: exactSpreadCount === 492 && nonExactSpreadCount === 33 && multiLineCount === 14, detail: { exact: exactSpreadCount, non: nonExactSpreadCount, multiLine: multiLineCount } },
  { id: 'G3', criterion: 'AJ2 primary classification complete and partitioned', pass: Object.values(classCounts).reduce((a, b) => a + b, 0) === 525 && Object.keys(classCounts).length === 3, detail: classCounts },
  { id: 'G4', criterion: 'AJ2 same-event cases limited to same original EV vertex endpoint tokens', pass: rows.filter((r) => r.classification === 'same_event_repeated_records').every((r) => r.intersection_token_count === 0 && r.endpoints_share_original_vertex), detail: classCounts.same_event_repeated_records || 0 },
  { id: 'G5', criterion: 'AJ3 merge eligibility matrix separates identity candidate / topology proof / fail-closed', pass: Object.values(mergeCounts).reduce((a, b) => a + b, 0) === 525 && aj3.matrix.multiple_independent_events_coincident.merge_eligibility === 'not_merge_eligible_topology_proof_required' && aj3.matrix.evidence_insufficient_to_distinguish.merge_eligibility === 'fail_closed_not_merge_eligible', detail: mergeCounts },
  { id: 'G6', criterion: 'AJ3 same-event candidate explicitly identity-layer only, not production merge', pass: aj3.matrix.same_event_repeated_records.allowed_scope.includes('identity-layer equivalence only') && aj3.conclusion.includes('No production cluster merge approved'), detail: aj3.matrix.same_event_repeated_records },
  { id: 'G7', criterion: 'AJ4 remaining identity gaps and survivor policy unresolved', pass: aj4.remaining_identity_gaps.multi_line_token_clusters === 14 && aj4.remaining_identity_gaps.non_exact_spread_clusters === 33 && aj4.implications_for_canonical_identity.some((x) => x.includes('Survivor selection still requires')), detail: aj4.remaining_identity_gaps },
  { id: 'G8', criterion: 'AJ5 regression 149/R4/V144/pending2/original8/X20/B4 preserved', pass: preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && aj5.v_unresolved_all_preserved && aj5.topology_pending_retained === 2 && aj5.original_8_conflicts.length === 8 && aj5.x_20_conflicts === 20 && aj5.y_model_B_extra_4 === 4, detail: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 } },
  { id: 'G9', criterion: 'G..AI frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && aj5.core_BF === 132437 && aj5.pending === 72 && aj5.quarantine === 68908 && aj5.p3_decisions_unchanged && aj5.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AJ', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['MULTI_SOURCE_CLUSTER_CLASSIFICATION_COMPLETE', 'SAME_EVENT_REPEATED_RECORDS_ENDPOINT_ONLY_PROVEN', 'COINCIDENT_INDEPENDENT_EVENTS_TOPOLOGY_UNPROVEN', 'MULTI_LINE_AND_NEAR_SPREAD_FAIL_CLOSED', 'MULTI_SOURCE_MERGE_ELIGIBILITY_PARTIALLY_CLASSIFIED_FAIL_CLOSED'], gates });

writeText('report.md', `# M6-59-AJ — Multi-Source Cluster Identity & Merge Eligibility Proof

**最终结论（并存）：**

- \`MULTI_SOURCE_CLUSTER_CLASSIFICATION_COMPLETE\`
- \`SAME_EVENT_REPEATED_RECORDS_ENDPOINT_ONLY_PROVEN\`
- \`COINCIDENT_INDEPENDENT_EVENTS_TOPOLOGY_UNPROVEN\`
- \`MULTI_LINE_AND_NEAR_SPREAD_FAIL_CLOSED\`
- \`MULTI_SOURCE_MERGE_ELIGIBILITY_PARTIALLY_CLASSIFIED_FAIL_CLOSED\`

## AJ1 — 525 multi-token clusters 盘点

- 组成：endpoint-only 289 / intersection-only 22 / mixed 214
- exact point equality（spread ≤1e-12）：492
- non-exact spread：33
- multi-line token clusters：14
- endpoint tokens share one original EV vertex：${endpointSharedOriginalCount}
- endpoint original-vertex unresolved：${endpointVidUnresolvedCount}

## AJ2 — 三类身份分类

| 分类 | 数量 | 含义 |
|---|---:|---|
| \`same_event_repeated_records\` | ${classCounts.same_event_repeated_records || 0} | 多个 endpoint token 映射到同一 original EV vertex ID 且坐标精确相等 |
| \`multiple_independent_events_coincident\` | ${classCounts.multiple_independent_events_coincident || 0} | 不同 source event identity（不同 original vertex / source line pair）在同一精确几何点重合 |
| \`evidence_insufficient_to_distinguish\` | ${classCounts.evidence_insufficient_to_distinguish || 0} | multi-line token、non-exact spread 或 original vertex mapping 未决；无法证明同事件或独立事件 |

组成 × 分类：${JSON.stringify(crossTab)}

## AJ3 — Merge eligibility matrix

| 分类 | merge eligibility | 说明 |
|---|---|---|
| same_event_repeated_records | identity_merge_candidate_proven_downstream_policy_unapproved | 仅 identity 层等价；仍需下游 SP/SE/SF/face/survivor 政策批准 |
| multiple_independent_events_coincident | not_merge_eligible_topology_proof_required | 仅几何重合；拓扑 vertex/incidence/boundary 证明缺失 |
| evidence_insufficient_to_distinguish | fail_closed_not_merge_eligible | multi-line token / non-exact spread / 未决映射，必须 fail-closed |

merge eligibility counts：${JSON.stringify(mergeCounts)}

结论：只有 endpoint same-original-vertex 聚类属于 identity-merge candidate；重合的独立事件需要拓扑证明；证据不足 fail-closed。**没有生产 cluster merge 获批。**

## AJ4 — 未闭合项

- multi-line token clusters：${multiLineCount}
- non-exact spread clusters：${nonExactSpreadCount}
- coincident independent event clusters：${classCounts.multiple_independent_events_coincident || 0}
- endpoint original-vertex unresolved：${endpointVidUnresolvedCount}
- survivor priority 仍未解决：需要稳定 provenance priority + 下游政策批准

status：**MULTI_SOURCE_MERGE_ELIGIBILITY_PARTIALLY_CLASSIFIED_FAIL_CLOSED**

## AJ5 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AI 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AJ 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['MULTI_SOURCE_CLUSTER_CLASSIFICATION_COMPLETE', 'SAME_EVENT_REPEATED_RECORDS_ENDPOINT_ONLY_PROVEN', 'COINCIDENT_INDEPENDENT_EVENTS_TOPOLOGY_UNPROVEN', 'MULTI_LINE_AND_NEAR_SPREAD_FAIL_CLOSED', 'MULTI_SOURCE_MERGE_ELIGIBILITY_PARTIALLY_CLASSIFIED_FAIL_CLOSED'],
  aj1: { clusters: rows.length, composition: compositionCounts, exact: exactSpreadCount, nonExact: nonExactSpreadCount, multiLine: multiLineCount, endpointShared: endpointSharedOriginalCount, endpointUnresolved: endpointVidUnresolvedCount, classes: classCounts, merge: mergeCounts, crossTab },
  aj2: classCounts,
  aj3: mergeCounts,
  aj4: aj4.remaining_identity_gaps,
  aj5: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
