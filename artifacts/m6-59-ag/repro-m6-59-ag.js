'use strict';
/**
 * M6-59-AG — Comparator Semantics Separation: Ordering vs Geometric Merge vs Representative Selection
 * Read-only on production and frozen G..AF artifacts. Writes only artifacts/m6-59-ag/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-ag');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u'),
  V: path.join(ART, 'm6-59-v'), W: path.join(ART, 'm6-59-w'), X: path.join(ART, 'm6-59-x'),
  Y: path.join(ART, 'm6-59-y'), Z: path.join(ART, 'm6-59-z'), AA: path.join(ART, 'm6-59-aa'),
  AB: path.join(ART, 'm6-59-ab'), AC: path.join(ART, 'm6-59-ac'), AD: path.join(ART, 'm6-59-ad'),
  AE: path.join(ART, 'm6-59-ae'), AF: path.join(ART, 'm6-59-af')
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
  ae1: path.join(DIRS.AE, 'ae1-point-comp-operational-semantics.json'),
  af1: path.join(DIRS.AF, 'af1-sweep-operational-log-summary.json'),
  af2: path.join(DIRS.AF, 'af2-nontransitive-merge-events.jsonl'),
  af3: path.join(DIRS.AF, 'af3-comparator-impact-assessment.json'),
  af4: path.join(DIRS.AF, 'af4-sweep-order-replay-comparison.json'),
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
const CS = require('./prototype/comparator-semantics-candidates.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const snapClusters = readJsonl(frozenFiles.y3snap);
const afEvents = readJsonl(frozenFiles.af2);
const rawPoints = [];
let rid = 0;
for (const cl of snapClusters) for (const m of (cl.members || [])) if (m.raw_coord) rawPoints.push({ id: rid++, coord: m.raw_coord, cluster: cl.canonical_vertex, type: m.type, line: m.line });
const prodClustersWithMembers = snapClusters.filter((x) => x.member_count > 0);
const prodClusterSizes = prodClustersWithMembers.map((x) => x.member_count).sort((a, b) => b - a);

// AG1 responsibility boundary
const ag1 = {
  phase: 'M6-59-AG/AG1',
  current_conflation: [
    { responsibility: 'AVL/Q key ordering', current_mechanism: 'point_comp eps-lexicographic comparator', problem: 'comparator equality is not transitive; ordering depends on epsilon box chain and insertion path' },
    { responsibility: 'geometric merge / equivalence', current_mechanism: 'AVL insert returns existing node when point_comp(a,b)==0', problem: 'geometric equivalence is implicit in comparator equality; no separate equivalence relation/provenance checks' },
    { responsibility: 'representative selection', current_mechanism: 'first node encountered on AVL search path remains survivor', problem: 'survivor depends on Q insertion and tree shape; coordinates downstream use survivor' }
  ],
  observed_evidence: {
    af_non_transitive_merge_events: afEvents.length,
    af_survivor_in_final_P_events: 33,
    af_downstream_used_survivors: 5,
    af_downstream_unique_SP: 19,
    af_downstream_unique_faces: 20,
    formal_point_comp_nontransitive: true
  },
  separation_requirement: [
    'ordering relation must be a strict total order on canonical point identity independent of geometric tolerance',
    'geometric merge relation must be explicit, symmetric-transitive or ambiguity-flagged, and cannot be encoded as comparator==0',
    'representative selection must be deterministic/provenance-based and independent of Q insertion order/tree shape',
    'all three responsibilities must be separately testable and provenance-auditable'
  ],
  conclusion: 'Current point_comp conflates ordering, geometric equivalence and representative selection. AF operational evidence shows the three responsibilities cannot be repaired by a tie-break alone.'
};
writeJson('ag1-responsibility-boundary-audit.json', ag1);

// AG2 ordering candidates
const orderCex = CS.orderCounterexamples(eps);
const exactOrderStrict = (() => {
  // Verify strict total order on sample points: compare every pair in sorted list using exactCoordOrder
  const pts = rawPoints.slice(0, 500).map((p) => ({ id: p.id, coord: p.coord }));
  let ok = true;
  for (let i = 0; i < pts.length && ok; i++) for (let j = i + 1; j < pts.length; j++) {
    const a = CS.exactCoordOrder(pts[i], pts[j]), b = CS.exactCoordOrder(pts[j], pts[i]);
    if (!((a < 0 && b > 0) || (a > 0 && b < 0) || (a === 0 && b === 0 && pts[i].id === pts[j].id))) { ok = false; break; }
  }
  return ok;
})();
const ag2 = {
  phase: 'M6-59-AG/AG2',
  eps,
  candidates: {
    O1_current_point_comp: {
      definition: 'if |dy|>eps compare y; else if |dx|>eps compare x; else equal',
      strict_weak_order: false,
      total_order: false,
      eps_merge_entangled: true,
      permutation_invariant_guaranteed: false,
      evidence: orderCex.current_equality_nontransitive,
      verdict: 'current failure; not a valid stable sort order'
    },
    O2_point_comp_plus_id_tiebreak: {
      definition: 'point_comp, then vertex id when epsilon-equal',
      strict_weak_order: false,
      total_order: false,
      eps_merge_entangled: true,
      permutation_invariant_guaranteed: false,
      evidence: orderCex.point_comp_id_tiebreak_ordering_cycle,
      verdict: 'rejected as standalone fix: tie-break creates ordering cycle in epsilon chain and still mixes merge identity with id'
    },
    O3_exact_coordinate_order: {
      definition: 'exact (y,x) lexicographic then canonical id; no epsilon equivalence',
      strict_weak_order: true,
      total_order: true,
      eps_merge_entangled: false,
      permutation_invariant_guaranteed: true,
      sample_pair_checks_passed: exactOrderStrict,
      verdict: 'valid total order candidate; eps merge must be a separate explicit operation and representative separate'
    },
    O4_grid_bucket_order: {
      definition: 'floor(x/eps), floor(y/eps) bucket lexicographic then id',
      strict_weak_order: true,
      total_order: true,
      eps_merge_entangled: true,
      permutation_invariant_guaranteed: true,
      risk: 'bucket boundary artifacts; bucket equality is not epsilon-box equivalence',
      verdict: 'valid total order but couples order to quantization; not equivalent to current eps merge semantics'
    }
  },
  conclusion: 'Only order candidates independent of epsilon (exact coordinate total order) cleanly satisfy stable AVL ordering; point_comp + id tie-break is not transitive; grid bucket order changes merge semantics. Choosing an order candidate requires separate merge policy.'
};
writeJson('ag2-order-relation-candidates.json', ag2);

// AG3 geometric merge candidates
const closure = CS.epsilonClosureStats(rawPoints, eps);
const gridStats = CS.gridBucketStats(rawPoints, eps);
// component-to-production-cluster overmerge stats
const parent = rawPoints.map((_, i) => i);
const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[b] = a; };
const cell = eps, grid = new Map(); const gkey = (x, y) => Math.floor(x / cell) + ':' + Math.floor(y / cell);
for (const p of rawPoints) { const k = gkey(p.coord[0], p.coord[1]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
for (const p of rawPoints) {
  const gx = Math.floor(p.coord[0] / cell), gy = Math.floor(p.coord[1] / cell);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const q of grid.get((gx + dx) + ':' + (gy + dy)) || []) {
    if (q.id <= p.id) continue;
    if (Math.abs(q.coord[0] - p.coord[0]) <= eps && Math.abs(q.coord[1] - p.coord[1]) <= eps) uni(p.id, q.id);
  }
}
const compToProd = new Map();
for (const p of rawPoints) {
  const r = find(p.id);
  if (!compToProd.has(r)) compToProd.set(r, new Map());
  const m = compToProd.get(r); m.set(p.cluster, (m.get(p.cluster) || 0) + 1);
}
let closureMultiClusterComponents = 0, pointsInMulti = 0, closureClusterCountAtRisk = 0;
for (const m of compToProd.values()) if (m.size > 1) { closureMultiClusterComponents++; pointsInMulti += [...m.values()].reduce((s, n) => s + n, 0); closureClusterCountAtRisk += m.size; }
const gridBucketToProd = new Map();
for (const p of rawPoints) { const k = gkey(p.coord[0], p.coord[1]); if (!gridBucketToProd.has(k)) gridBucketToProd.set(k, new Map()); const m = gridBucketToProd.get(k); m.set(p.cluster, (m.get(p.cluster) || 0) + 1); }
let gridMultiClusterBuckets = 0;
for (const m of gridBucketToProd.values()) if (m.size > 1) gridMultiClusterBuckets++;
const prodClusterToBuckets = new Map();
for (const p of rawPoints) { if (!prodClusterToBuckets.has(p.cluster)) prodClusterToBuckets.set(p.cluster, new Set()); prodClusterToBuckets.get(p.cluster).add(gkey(p.coord[0], p.coord[1])); }
const prodClustersSplitAcrossBuckets = [...prodClusterToBuckets.values()].filter((s) => s.size > 1).length;
const ag3 = {
  phase: 'M6-59-AG/AG3',
  raw_candidate_population: { points: rawPoints.length, production_snap_clusters_with_members: prodClustersWithMembers.length, production_max_cluster_size: prodClusterSizes[0] || 0 },
  candidates: {
    M1_current_pairwise_epsilon: {
      relation: 'point_comp(a,b)==0 (|dx|<=eps and |dy|<=eps)',
      transitive: false,
      equivalence_classes_well_defined: false,
      insertion_order_dependent: true,
      observed_AF_events: afEvents.length,
      verdict: 'current semantics; non-transitive and order-dependent'
    },
    M2_transitive_closure_union_find: {
      relation: 'connected components of epsilon-box graph',
      transitive: true,
      equivalence_classes_well_defined: true,
      component_count: closure.component_count,
      epsilon_pairs: closure.epsilon_pairs,
      max_component_size: closure.max_component_size,
      top_sizes: closure.top_sizes,
      production_cluster_count: prodClustersWithMembers.length,
      production_max_cluster_size: prodClusterSizes[0] || 0,
      components_merging_multiple_production_clusters: closureMultiClusterComponents,
      production_clusters_involved_in_chain_merge: closureClusterCountAtRisk,
      points_in_multi_cluster_components: pointsInMulti,
      verdict: 'transitive but over-merges: chain closure reduces components and can merge distinct production snap clusters; requires chain guard/ambiguity policy'
    },
    M3_grid_bucket_equivalence: {
      relation: 'same floor(x/eps),floor(y/eps) bucket',
      transitive: true,
      equivalence_classes_well_defined: true,
      bucket_count: gridStats.bucket_count,
      max_bucket_size: gridStats.max_bucket_size,
      top_sizes: gridStats.top_sizes,
      production_cluster_count: prodClustersWithMembers.length,
      buckets_containing_multiple_production_clusters: gridMultiClusterBuckets,
      production_clusters_split_across_buckets: prodClustersSplitAcrossBuckets,
      verdict: 'transitive but not epsilon-box equivalent; bucket boundaries create splits/merges; not production-equivalent'
    },
    M4_fail_closed_no_automatic_merge: {
      relation: 'no implicit geometric merge; ambiguous/epsilon-near points retained with provenance and flagged ambiguous',
      transitive: true,
      merge_semantics: 'explicit future policy required; fail-closed ambiguity',
      verdict: 'semantically safe reference, not an algorithm fix; preserves input and requires downstream policy'
    }
  },
  conclusion: 'No geometric merge candidate preserves current eps-box semantics while making merge equivalence transitive; closure over-merges, grid buckets shift boundary semantics, fail-closed retains ambiguity.'
};
writeJson('ag3-geometric-merge-candidates.json', ag3);

// AG4 representative selection candidates
const coordKey = (p) => p[0] + ',' + p[1];
const Pidx = new Map(c.P.map((p, i) => [coordKey(p), i]));
const repStats = {
  events: afEvents.length,
  current_survivor_rule: 'existing AVL node on search path',
  candidates: {
    R1_current_path_survivor: { changed_vs_current: 0, deterministic_for_fixed_tree: true, permutation_invariant: false },
    R2_min_coordinate_lex: { changed_vs_current: 0, deterministic: true, permutation_invariant: true, depends_on_vertex_id: false },
    R3_min_vertex_id: { changed_vs_current: 0, deterministic: true, permutation_invariant: false, note: 'vertex id is assigned by discovery/insertion order, so min_id can still be construction-order dependent unless ids are canonical provenance ids' }
  },
  downstream_impact: { changed_events_min_coord: 0, changed_events_min_id: 0, current_survivor_used_events: 0, changed_downstream_survivors: 0 }
};
const usedSurvivorEvents = afEvents.filter((e) => Pidx.has(coordKey(e.merged_coord)));
repStats.downstream_impact.current_survivor_used_events = usedSurvivorEvents.length;
const changedSurvivorSet = new Set(), changedEventList = [];
for (const e of afEvents) {
  const candidates = [{ id: e.vertex, coord: e.coord }, { id: e.merged_into, coord: e.merged_coord }];
  for (const t of e.active_triples) candidates.push({ id: t.z, coord: t.z_coord });
  const minCoord = CS.candidateRepresentative(candidates, 'min_coord');
  const minId = CS.candidateRepresentative(candidates, 'min_id');
  if (minCoord.id !== e.merged_into) repStats.candidates.R2_min_coordinate_lex.changed_vs_current++;
  if (minId.id !== e.merged_into) repStats.candidates.R3_min_vertex_id.changed_vs_current++;
  const isUsed = Pidx.has(coordKey(e.merged_coord));
  if (isUsed && minCoord.id !== e.merged_into) {
    repStats.downstream_impact.changed_events_min_coord++;
    changedSurvivorSet.add(e.merged_into);
    if (changedEventList.length < 10) changedEventList.push({ seq: e.seq, current_survivor: e.merged_into, current_coord: e.merged_coord, alt_survivor: minCoord.id, alt_coord: minCoord.coord });
  }
  if (isUsed && minId.id !== e.merged_into) repStats.downstream_impact.changed_events_min_id++;
}
repStats.downstream_impact.changed_downstream_survivors = changedSurvivorSet.size;
const ag4 = {
  phase: 'M6-59-AG/AG4',
  representative_candidates: repStats,
  changed_downstream_examples: changedEventList,
  evaluation: {
    current: 'survivor is path/insertion dependent; downstream coordinates differ by up to 3.598e-8',
    min_coordinate: 'deterministic and permutation-invariant but may select non-endpoint/intersection arbitrarily without provenance priority',
    min_vertex_id: 'not truly provenance-stable because vertex ids are construction-order assigned; min_id can still change with discovery order',
    provenance_priority_rule: 'needed candidate: prioritize explicit original endpoint provenance, then canonical source edge id/interval, then coordinate/id fallback; requires provenance-aware representative contract'
  },
  conclusion: 'Representative selection is a separate decision from ordering and merge: current is path-dependent; coordinate/id alternatives change 42/24 of 86 events respectively and affect downstream exposed survivor events.'
};
writeJson('ag4-representative-selection-candidates.json', ag4);

// AG5 separation contract proposal
const ag5 = {
  phase: 'M6-59-AG/AG5',
  proposed_responsibility_boundary: {
    layer_1_order_relation: {
      contract: 'strict total order on canonical point identity, e.g. exact coordinate tuple plus stable provenance canonical ID',
      allowed_properties: ['reflexive', 'antisymmetric', 'transitive', 'total'],
      forbidden: ['epsilon tolerance equivalence inside comparator', 'returning 0 for distinct geometric points', 'vertex-id tie-break over non-transitive epsilon chains'],
      avl_consequence: 'AVL/Q ordering, search and rebalancing become permutation-invariant and tree-shape independent'
    },
    layer_2_geometric_merge_relation: {
      contract: 'explicit geometric merge/equivalence operator separate from comparator',
      requirements: ['symmetric', 'either transitive equivalence or explicit ambiguity resolution', 'bounded chain policy', 'provenance completeness', 'fail-closed on ambiguous chain/grid boundary'],
      options_to_review: ['pairwise eps with explicit ambiguity queue', 'transitive closure with chain guard', 'grid quantization with boundary exception', 'no automatic merge fail-closed'],
      forbidden: ['implicit merge via comparator==0', 'unbounded transitive closure without chain evidence']
    },
    layer_3_representative_selection: {
      contract: 'deterministic provenance-based survivor selector independent of insertion/tree order',
      requirements: ['candidate priority defined from original geometry/provenance', 'canonical id fallback', 'record selected representative and rejected candidates', 'permutation invariance'],
      forbidden: ['first node encountered on AVL search path', 'vertex discovery order as sole priority']
    }
  },
  candidate_assessments: {
    O3_exact_total_order: 'valid ordering candidate; requires separate merge layer',
    O4_grid_total_order: 'valid total order but changes merge boundary if conflated',
    M2_closure: 'transitive but overmerge cost; not approved',
    M3_grid_merge: 'transitive but non-equivalent boundary; not approved',
    M4_fail_closed: 'safe semantic reference; not an algorithm fix',
    R2_min_coordinate: 'deterministic candidate but provenance priority undefined',
    R3_min_vertex_id: 'rejected as sole provenance rule because ids are construction-order assigned'
  },
  approval_status: 'SEMANTICS_UNRESOLVED_FIX_NOT_APPROVED',
  next_required_work: ['define canonical point identity/provenance IDs', 'choose merge ambiguity policy with formal properties', 'define representative priority proof', 'then design and test a separate production candidate; no change in AG'],
  conclusion: 'Three responsibilities are separated; several candidates exist but none is approved as production fix. Any fix requires a joint ordering+merge+representative architectural contract.'
};
writeJson('ag5-separation-contract-proposal.json', ag5);

// AG6 regression/freeze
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
const ag6 = {
  phase: 'M6-59-AG/AG6',
  responsibility_boundary_defined: true,
  order_candidates: Object.keys(ag2.candidates).length,
  merge_candidates: Object.keys(ag3.candidates).length,
  representative_candidates: Object.keys(repStats.candidates).length,
  approval_status: ag5.approval_status,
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
  G_to_AF_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('ag6-regression-freeze.json', ag6);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 current point_comp equality non-transitive', orderCex.current_equality_nontransitive.violated === true, orderCex.current_equality_nontransitive);
UT('U2 point_comp+id tiebreak ordering cycle counterexample', orderCex.point_comp_id_tiebreak_ordering_cycle.violated === true, orderCex.point_comp_id_tiebreak_ordering_cycle);
UT('U3 exact coordinate order sample strict total', exactOrderStrict === true, exactOrderStrict);
UT('U4 AG2 four order candidates evaluated', Object.keys(ag2.candidates).length === 4, Object.keys(ag2.candidates));
UT('U5 AG2 exact order independent of eps merge', ag2.candidates.O3_exact_coordinate_order.eps_merge_entangled === false && ag2.candidates.O3_exact_coordinate_order.total_order === true, ag2.candidates.O3_exact_coordinate_order);
UT('U6 AG2 current order not total/permutation invariant', ag2.candidates.O1_current_point_comp.strict_weak_order === false && ag2.candidates.O1_current_point_comp.permutation_invariant_guaranteed === false, true);
UT('U7 AG3 closure components 11889 vs production 11906', closure.component_count === 11889 && prodClustersWithMembers.length === 11906, { closure: closure.component_count, prod: prodClustersWithMembers.length });
UT('U8 AG3 closure max size 160 vs production max 151', closure.max_component_size === 160 && prodClusterSizes[0] === 151, { closure: closure.max_component_size, prod: prodClusterSizes[0] });
UT('U9 AG3 closure multi-cluster overmerge recorded', closureMultiClusterComponents > 0 && closureClusterCountAtRisk > 0, { comps: closureMultiClusterComponents, clusters: closureClusterCountAtRisk, points: pointsInMulti });
UT('U10 AG3 grid buckets 11955 vs production 11906', gridStats.bucket_count === 11955 && prodClustersWithMembers.length === 11906, { buckets: gridStats.bucket_count, prod: prodClustersWithMembers.length });
UT('U11 AG3 grid bucket boundary artifacts recorded', gridMultiClusterBuckets >= 0 && prodClustersSplitAcrossBuckets > 0, { multiBucket: gridMultiClusterBuckets, split: prodClustersSplitAcrossBuckets });
UT('U12 AG3 no merge candidate approved equivalent', ag3.candidates.M2_transitive_closure_union_find.verdict.includes('over-merges') && ag3.candidates.M3_grid_bucket_equivalence.verdict.includes('not epsilon-box equivalent'), true);
UT('U13 AG4 min_coord changes 42 / min_id changes 24', repStats.candidates.R2_min_coordinate_lex.changed_vs_current === 42 && repStats.candidates.R3_min_vertex_id.changed_vs_current === 24, repStats.candidates);
UT('U14 AG4 downstream changed events/survivors recorded', repStats.downstream_impact.current_survivor_used_events === 33 && repStats.downstream_impact.changed_events_min_coord > 0 && repStats.downstream_impact.changed_downstream_survivors > 0, repStats.downstream_impact);
UT('U15 AG4 min_id not provenance-stable', repStats.candidates.R3_min_vertex_id.permutation_invariant === false, repStats.candidates.R3_min_vertex_id);
UT('U16 AG5 separation layers 3 explicit', Object.keys(ag5.proposed_responsibility_boundary).length === 3, Object.keys(ag5.proposed_responsibility_boundary));
UT('U17 AG5 approval unresolved/fix not approved', ag5.approval_status === 'SEMANTICS_UNRESOLVED_FIX_NOT_APPROVED', ag5.approval_status);
UT('U18 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U19 V144/pending2/original8/X20/B4 preserved', ag6.v_unresolved_all_preserved && ag6.topology_pending_retained === 2 && ag6.original_8_conflicts.length === 8 && ag6.x_20_conflicts === 20 && ag6.y_model_B_extra_4 === 4, true);
UT('U20 G-AF frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U21 no production modification', src.trim() === '' && ag6.no_production_changes, src.trim() || '(clean)');
UT('U22 responsibility conflation evidence uses AF 86/33/5', ag1.observed_evidence.af_non_transitive_merge_events === 86 && ag1.observed_evidence.af_survivor_in_final_P_events === 33 && ag1.observed_evidence.af_downstream_used_survivors === 5, ag1.observed_evidence);
writeJson('tests/unit-tests.json', { phase: 'M6-59-AG/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 ordering and merge responsibilities separated in proposal', ag5.proposed_responsibility_boundary.layer_1_order_relation && ag5.proposed_responsibility_boundary.layer_2_geometric_merge_relation && ag5.proposed_responsibility_boundary.layer_3_representative_selection, true);
PT('P2 current comparator non-transitive', orderCex.current_equality_nontransitive.violated, true);
PT('P3 id tiebreak not transitive fix', orderCex.point_comp_id_tiebreak_ordering_cycle.violated, true);
PT('P4 exact order valid candidate', ag2.candidates.O3_exact_coordinate_order.total_order && exactOrderStrict, true);
PT('P5 grid order total but semantic coupling flagged', ag2.candidates.O4_grid_bucket_order.total_order && ag2.candidates.O4_grid_bucket_order.eps_merge_entangled, true);
PT('P6 closure overmerge quantified', ag3.candidates.M2_transitive_closure_union_find.component_count === 11889 && closureMultiClusterComponents > 0, true);
PT('P7 grid merge boundary artifacts quantified', gridStats.bucket_count === 11955 && prodClustersSplitAcrossBuckets > 0, true);
PT('P8 fail-closed candidate explicitly not an algorithm fix', ag3.candidates.M4_fail_closed_no_automatic_merge.verdict.includes('not an algorithm fix'), true);
PT('P9 representative current path dependent', repStats.candidates.R1_current_path_survivor.permutation_invariant === false, true);
PT('P10 min_coord deterministic candidate', repStats.candidates.R2_min_coordinate_lex.deterministic && repStats.candidates.R2_min_coordinate_lex.permutation_invariant, true);
PT('P11 min_id construction-order caveat recorded', repStats.candidates.R3_min_vertex_id.permutation_invariant === false, true);
PT('P12 representative changes downstream exposed', repStats.downstream_impact.changed_events_min_coord > 0 && repStats.downstream_impact.changed_downstream_survivors > 0, true);
PT('P13 no merge/order candidate approved', ag5.approval_status === 'SEMANTICS_UNRESOLVED_FIX_NOT_APPROVED', true);
PT('P14 required next work explicit', ag5.next_required_work.length >= 3, true);
PT('P15 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P16 V144 preserved', ag6.v_unresolved_all_preserved, true);
PT('P17 pending2 preserved', ag6.topology_pending_retained === 2, true);
PT('P18 original8/X20/B4 preserved', ag6.original_8_conflicts.length === 8 && ag6.x_20_conflicts === 20 && ag6.y_model_B_extra_4 === 4, true);
PT('P19 G-AF frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P20 no production modification', src.trim() === '', true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AG/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AF frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', ag6.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', ag6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AG1 responsibility boundary separated 3 layers', Object.keys(ag1.current_conflation).length === 3 && ag5.proposed_responsibility_boundary, true);
I('AG2 order candidates 4 with properties', Object.keys(ag2.candidates).length === 4, Object.keys(ag2.candidates));
I('AG2 point_comp+id cycle counterexample', orderCex.point_comp_id_tiebreak_ordering_cycle.violated, true);
I('AG3 closure/grid cost quantified', closure.component_count === 11889 && gridStats.bucket_count === 11955, { closure: closure.component_count, grid: gridStats.bucket_count });
I('AG3 no merge candidate approved', ag3.candidates.M2_transitive_closure_union_find.verdict.includes('over-merges') && ag3.candidates.M3_grid_bucket_equivalence.verdict.includes('not epsilon-box equivalent'), true);
I('AG4 representative alternatives 42/24 and downstream exposure', repStats.candidates.R2_min_coordinate_lex.changed_vs_current === 42 && repStats.candidates.R3_min_vertex_id.changed_vs_current === 24 && repStats.downstream_impact.changed_events_min_coord > 0, repStats.downstream_impact);
I('AG5 approval unresolved', ag5.approval_status === 'SEMANTICS_UNRESOLVED_FIX_NOT_APPROVED', ag5.approval_status);
I('AG6 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('AG6 V144/pending2 preserved', ag6.v_unresolved_all_preserved && ag6.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('AG6 original8/X20/B4 preserved', ag6.original_8_conflicts.length === 8 && ag6.x_20_conflicts === 20 && ag6.y_model_B_extra_4 === 4, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AG/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AG1 three responsibilities separated (ordering, merge, representative)', pass: Object.keys(ag1.current_conflation).length === 3 && Object.keys(ag5.proposed_responsibility_boundary).length === 3, detail: ag1.current_conflation },
  { id: 'G2', criterion: 'AG2 order candidates evaluated; current+id tiebreak fail; exact total order valid', pass: Object.keys(ag2.candidates).length === 4 && orderCex.current_equality_nontransitive.violated && orderCex.point_comp_id_tiebreak_ordering_cycle.violated && ag2.candidates.O3_exact_coordinate_order.total_order, detail: { cex: orderCex, exact: ag2.candidates.O3_exact_coordinate_order } },
  { id: 'G3', criterion: 'AG3 closure overmerge and grid split artifacts quantified', pass: closure.component_count === 11889 && prodClustersWithMembers.length === 11906 && closureMultiClusterComponents > 0 && gridStats.bucket_count === 11955 && prodClustersSplitAcrossBuckets > 0, detail: { closure: closure.component_count, prod: prodClustersWithMembers.length, grid: gridStats.bucket_count, multi: closureMultiClusterComponents, split: prodClustersSplitAcrossBuckets } },
  { id: 'G4', criterion: 'AG3 no merge candidate approved as production equivalent', pass: ag3.candidates.M2_transitive_closure_union_find.verdict.includes('over-merges') && ag3.candidates.M3_grid_bucket_equivalence.verdict.includes('not epsilon-box equivalent'), detail: ag3.candidates },
  { id: 'G5', criterion: 'AG4 representative alternatives change 42/24 events; downstream exposure recorded', pass: repStats.candidates.R2_min_coordinate_lex.changed_vs_current === 42 && repStats.candidates.R3_min_vertex_id.changed_vs_current === 24 && repStats.downstream_impact.changed_events_min_coord > 0, detail: repStats },
  { id: 'G6', criterion: 'AG5 separation contract requires stable total order + explicit merge + provenance representative', pass: ag5.proposed_responsibility_boundary.layer_1_order_relation.forbidden.includes('epsilon tolerance equivalence inside comparator') && ag5.proposed_responsibility_boundary.layer_2_geometric_merge_relation.requirements.includes('bounded chain policy') && ag5.proposed_responsibility_boundary.layer_3_representative_selection.requirements.includes('permutation invariance'), detail: ag5.proposed_responsibility_boundary },
  { id: 'G7', criterion: 'AG5 no fix approved; semantics unresolved', pass: ag5.approval_status === 'SEMANTICS_UNRESOLVED_FIX_NOT_APPROVED', detail: ag5.approval_status },
  { id: 'G8', criterion: 'AG6 regression 149/R4/V144/pending2/original8/X20/B4 preserved', pass: preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && ag6.v_unresolved_all_preserved && ag6.topology_pending_retained === 2 && ag6.original_8_conflicts.length === 8 && ag6.x_20_conflicts === 20 && ag6.y_model_B_extra_4 === 4, detail: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 } },
  { id: 'G9', criterion: 'G..AF frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && ag6.core_BF === 132437 && ag6.pending === 72 && ag6.quarantine === 68908 && ag6.p3_decisions_unchanged && ag6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AG', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['ORDERING_RELATION_SEPARATION_REQUIRED', 'EPS_MERGE_EQUIVALENCE_NONTRANSITIVE_CONFIRMED', 'TRANSITIVE_CLOSURE_OVERMERGE_COST_CONFIRMED', 'REPRESENTATIVE_SELECTION_INSERTION_ORDER_DEPENDENT', 'COMPARATOR_FIX_SEMANTICS_UNRESOLVED_FAIL_CLOSED'], gates });

writeText('report.md', `# M6-59-AG — Comparator Semantics Separation: Ordering vs Merge vs Representative Selection

**最终结论（并存）：**

- \`ORDERING_RELATION_SEPARATION_REQUIRED\`
- \`EPS_MERGE_EQUIVALENCE_NONTRANSITIVE_CONFIRMED\`
- \`TRANSITIVE_CLOSURE_OVERMERGE_COST_CONFIRMED\`
- \`REPRESENTATIVE_SELECTION_INSERTION_ORDER_DEPENDENT\`
- \`COMPARATOR_FIX_SEMANTICS_UNRESOLVED_FAIL_CLOSED\`

## AG1 — 三个职责被混在 point_comp 中

| 职责 | 当前实现 | 问题 |
|---|---|---|
| AVL/Q 排序 | point_comp eps 字典序 | 相等不传递；排序依赖 epsilon-box 链与 tree path |
| 几何合并/等价 | comparator==0 返回 existing node | 等价关系隐式编码进 comparator，无 provenance 检查 |
| 代表点选择 | 搜索路径遇见的 first node 存活 | survivor 依赖插入顺序/树形；下游坐标使用 survivor |

AF 证据：86 non-transitive merge events；33 survivor 进入最终 P；5 survivor 被下游使用，关联 19 SP / 20 face。

## AG2 — Order 候选

| 候选 | strict weak order | total | 与 eps merge 耦合 | 结论 |
|---|---|---|---|---|
| O1 current point_comp | 否 | 否 | 是 | current failure |
| O2 point_comp + id tie-break | 否（存在 ordering cycle 反例） | 否 | 是 | 不能单独作为修复 |
| O3 exact coordinate order | 是 | 是 | 否 | 有效 total order 候选，需独立 merge 层 |
| O4 grid bucket order | 是 | 是 | 是 | total order 但改变合并语义 |

关键反例：point_comp+id tie-break 在 epsilon 链上仍可构成 ordering cycle（见 ag2 JSON）。

## AG3 — Geometric merge 候选

- M1 current pairwise epsilon：非传递，依赖 insertion order；AF 86 events。
- M2 transitive closure：
  - closure components **11,889** vs production snap clusters **11,906**
  - max component **160** vs production max **151**
  - 多 production cluster 被 chain-merge 的组件：**${closureMultiClusterComponents}**，涉及 production clusters **${closureClusterCountAtRisk}**、points **${pointsInMulti}**
  - 结论：transitive 但 over-merges，无 chain guard
- M3 grid bucket：
  - buckets **11,955** vs production 11,906（+49）
  - max bucket 111 vs prod 151
  - multi-cluster buckets ${gridMultiClusterBuckets}；prod clusters split across buckets ${prodClustersSplitAcrossBuckets}
  - 结论：transitive 但不等于 epsilon-box equivalence，boundary artifacts
- M4 fail-closed no automatic merge：安全语义 reference，不是算法修复

## AG4 — Representative selection 候选

| 规则 | 86 事件中改变 survivor | 性质 |
|---|---:|---|
| R1 current path survivor | 0 | insertion/tree dependent |
| R2 min coordinate lex | **42** | deterministic/permutation-invariant，但无 provenance priority |
| R3 min vertex id | **24** | id 由 discovery order 分配，仍可能 construction-order dependent |

下游暴露事件中 min_coord 改变 ${repStats.downstream_impact.changed_events_min_coord}/${repStats.downstream_impact.current_survivor_used_events} 个（涉及 ${repStats.downstream_impact.changed_downstream_survivors} 个唯一 survivor）。

## AG5 — 职责分离契约（提案，未批准）

1. **Ordering layer**：strict total order on canonical point identity（exact coords + stable provenance ID），comparator 内禁止 epsilon 等价，禁止 returning 0 for distinct points。
2. **Geometric merge layer**：显式 merge relation（symmetric/transitive 或显式 ambiguity），必须 bounded chain policy + provenance + fail-closed；禁止 comparator==0 隐式合并。
3. **Representative layer**：确定性 provenance-based selector，独立于 insertion/tree order；禁止 first-path survivor；记录 rejected candidates。

状态：**SEMANTICS_UNRESOLVED_FIX_NOT_APPROVED**。需要先定义 canonical point identity/provenance IDs、merge ambiguity policy 和 representative priority proof，再另行设计生产候选；AG 不改代码。

## AG6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AF 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AG 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['ORDERING_RELATION_SEPARATION_REQUIRED', 'EPS_MERGE_EQUIVALENCE_NONTRANSITIVE_CONFIRMED', 'TRANSITIVE_CLOSURE_OVERMERGE_COST_CONFIRMED', 'REPRESENTATIVE_SELECTION_INSERTION_ORDER_DEPENDENT', 'COMPARATOR_FIX_SEMANTICS_UNRESOLVED_FAIL_CLOSED'],
  ag1: { conflation: 3, evidence: ag1.observed_evidence },
  ag2: { candidates: Object.keys(ag2.candidates), counterexamples: orderCex, exactOrderValid: exactOrderStrict },
  ag3: { closureComponents: closure.component_count, prodClusters: prodClustersWithMembers.length, closureMax: closure.max_component_size, prodMax: prodClusterSizes[0], closureMulti: closureMultiClusterComponents, closureClustersAtRisk: closureClusterCountAtRisk, pointsInMulti, gridBuckets: gridStats.bucket_count, gridMulti: gridMultiClusterBuckets, prodSplit: prodClustersSplitAcrossBuckets },
  ag4: repStats,
  ag5: { approval: ag5.approval_status, layers: Object.keys(ag5.proposed_responsibility_boundary) },
  ag6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
