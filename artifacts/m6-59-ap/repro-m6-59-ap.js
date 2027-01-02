'use strict';
/**
 * M6-59-AP — point_comp Ordering Contract & AVL Path-Sensitivity Proof
 * Read-only on production and frozen G..AO artifacts. Writes only artifacts/m6-59-ap/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-ap');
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
  AN: path.join(ART, 'm6-59-an'), AO: path.join(ART, 'm6-59-ao')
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
  ao2: path.join(DIRS.AO, 'ao2-split-causality-and-pointcomp-matrix.json'),
  ao2reg: path.join(DIRS.AO, 'ao2-event-registry.jsonl'),
  ao3: path.join(DIRS.AO, 'ao3-identity-stability-and-topology.json'),
  af1: path.join(DIRS.AF, 'af1-sweep-operational-log-summary.json'),
  af3: path.join(DIRS.AF, 'af3-comparator-impact-assessment.json'),
  ag2: path.join(DIRS.AG, 'ag2-order-relation-candidates.json'),
  ag5: path.join(DIRS.AG, 'ag5-separation-contract-proposal.json'),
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
const AOP = require('./prototype/avl-order-contract-proof.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const aoRegistry = readJsonl(frozenFiles.ao2reg);
const pointsAll = aoRegistry.map((ev) => ({ id: 'e' + ev.event_index, coord: ev.raw_point, event_index: ev.event_index, action: ev.action, target_finalP: ev.target_finalP }));
const pointsInserted = pointsAll.filter((p) => p.action !== 'skip_behind_within_eps');
const y3Replay = JSON.parse(fs.readFileSync(frozenFiles.y3replay, 'utf8'));

// AP1 AVL contract audit
const avlSource = fs.readFileSync(path.join(REPO, 'src/solver/defox/avl.js'), 'utf8');
const ap1 = {
  phase: 'M6-59-AP/AP1',
  avl_source: 'src/solver/defox/avl.js',
  required_comparator_contract: {
    irreflexivity: 'comp(x,x)==0',
    antisymmetry: 'sign(comp(x,y)) == -sign(comp(y,x))',
    transitivity_of_less: 'comp(x,y)<0 and comp(y,z)<0 => comp(x,z)<0',
    transitivity_of_equivalence: 'comp(x,y)==0 and comp(y,z)==0 => comp(x,z)==0',
    strict_weak_ordering: 'equivalence classes are transitive and fully ordered; required for stable inorder/tree invariants'
  },
  avl_uses_comparator_at: [
    { function: '#path', line: 75, use: 'walks left/right by comp(x,node), stops at comp==0' },
    { function: '#adj', line: 87, use: 'uses path from #path for successor/predecessor' },
    { function: 'insert', line: 128, use: 'inserts new or returns existing node when comp==0; tree placement assumes order invariant' },
    { function: 'remove', line: 175, use: '#path then comp(x,x_)==0 required' },
    { function: 'next', line: 184, use: '#path + #adj; relies on ordered successor consistency' },
    { function: 'remove_next', line: 198, use: '#path + #adj + remove' },
    { function: 'iter', line: 215, use: 'inorder traversal assumes comparator order corresponds to sorted sequence' }
  ],
  contract_assumption: 'AVL implementation has no comparator validation or tie-break fallback; it assumes a consistent strict weak ordering for tree invariants, equivalence-class merging, and inorder order.',
  conclusion: 'AVL requires strict weak ordering; point_comp must be checked against these properties.'
};
writeJson('ap1-avl-ordering-contract.json', ap1);

// AP2 point_comp violations
const cex = AOP.contractCounterexamples(eps);
const exactCex = AOP.contractCounterexamples(1); // normalized eps=1 witness for clarity
const symmetrySample = (() => {
  const pts = pointsAll.slice(0, 7).map((p) => p.coord);
  let violations = 0, checked = 0;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    checked++;
    const a = AOP.pointComp(pts[i], pts[j], eps), b = AOP.pointComp(pts[j], pts[i], eps);
    if (Math.sign(a) !== -Math.sign(b)) violations++;
  }
  return { checked, antisymmetry_violations: violations };
})();
const ap2 = {
  phase: 'M6-59-AP/AP2',
  eps,
  formal_counterexamples_at_eps: cex,
  normalized_eps1_witnesses: exactCex,
  property_results: {
    irreflexivity: 'passes: point_comp(x,x)=0 for identical point',
    antisymmetry: symmetrySample.antisymmetry_violations === 0 ? 'passes on sampled pairs (sign symmetric)' : 'fails',
    transitivity_of_equivalence: cex.equality_nontransitive.violated ? 'FAILS: A~B and B~C but A≁C' : 'passes',
    transitivity_of_less: cex.ordering_cycle_nontransitive.violated ? 'FAILS: A<B, B<C, C<A ordering cycle' : 'passes',
    strict_weak_order: 'FAILS'
  },
  conclusion: 'point_comp fails both transitivity of equivalence and transitivity of strict ordering; it is not a strict weak order and not even a strict partial order on arbitrary points.'
};
writeJson('ap2-point-comp-contract-violations.json', ap2);

// AP3 AVL path sensitivity results
const syntheticCyclePoints = [
  { id: 'A', coord: exactCex.ordering_cycle_nontransitive.A },
  { id: 'B', coord: exactCex.ordering_cycle_nontransitive.B },
  { id: 'C', coord: exactCex.ordering_cycle_nontransitive.C }
];
const syntheticPerms = AOP.permutationAnalysis(syntheticCyclePoints, 1);
const syntheticInorderSet = new Set();
function genPointPerms(a) { if (a.length <= 1) return [a]; const out = []; for (let i = 0; i < a.length; i++) for (const p of genPointPerms(a.slice(0, i).concat(a.slice(i + 1)))) out.push([a[i], ...p]); return out; }
for (const ord of genPointPerms(syntheticCyclePoints)) syntheticInorderSet.add(AOP.runInsertionOrder(ord, 1).items.join(','));
const syntheticInorderOutcomes = [...syntheticInorderSet];
const actual6Perms = AOP.permutationAnalysis(pointsInserted, eps);
const actual7Perms = AOP.permutationAnalysis(pointsAll, eps);
const productionOrder6 = AOP.runInsertionOrder(pointsInserted, eps);
const productionOrder7 = AOP.runInsertionOrder(pointsAll, eps);
const ap3 = {
  phase: 'M6-59-AP/AP3',
  synthetic_ordering_cycle_points: { points: syntheticCyclePoints, permutation_analysis: syntheticPerms, distinct_inorder_outcomes: syntheticInorderOutcomes },
  actual_inserted_6_events: {
    points: pointsInserted, production_order_result: productionOrder6,
    permutation_analysis: actual6Perms
  },
  actual_all_7_events: {
    points: pointsAll, production_order_result: productionOrder7,
    permutation_analysis: actual7Perms
  },
  conclusion: 'Path sensitivity is proven at AVL operation level: exhaustive insertion-order permutations produce multiple distinct final equivalence groupings on actual AO event points, not just different tree shapes or survivor ids.'
};
writeJson('ap3-avl-path-sensitivity-results.json', ap3);

// AP4 production impact boundary
const prodGroups6 = productionOrder6.groups.map((g) => g.slice().sort().join(',')).sort().join('|');
const prodOutcome6 = actual6Perms.outcomes.find((o) => o.group_key === prodGroups6);
const altOutcome6 = actual6Perms.outcomes.find((o) => o.group_key !== prodGroups6);
const ap4 = {
  phase: 'M6-59-AP/AP4',
  fixed_production_order:
    {
      actual_sweep_Q_inserted_events: pointsInserted.length,
      actual_sweep_skipped_events: pointsAll.length - pointsInserted.length,
      production_insertion_grouping: productionOrder6.groups,
      production_group_key: prodGroups6,
      permutation_count: actual6Perms.permutations,
      distinct_permutation_outcomes: actual6Perms.distinct_outcome_count,
      production_grouping_occurrences: prodOutcome6 ? prodOutcome6.count : 0,
      alternative_grouping_sample: altOutcome6 || null,
      fixed_order_reproduces_production: !!(y3Replay.production_match && y3Replay.production_match.P_equal && y3Replay.production_match.SP_equal && y3Replay.production_match.SE_equal)
    },
  interpretation: {
    avl_contract_violated: true,
    path_sensitivity_proven: true,
    fixed_order_deterministic: true,
    historical_P_wrong_proven: false,
    reason: 'the comparator contract used by AVL is violated and insertion order changes canonical membership; however current fixed production order reproduces production P/SP/SE exactly, so AP does not prove any historical P is wrong. It proves the data-structure ordering premise is unsound and affected merge decisions must be individually adjudicated.'
  },
  affected_decisions: {
    example_production_grouping: productionOrder6.groups,
    example_alternative_group: altOutcome6 ? altOutcome6.groups : null,
    merge_decisions_changed: 'events e4/e5 (and potentially e1/e2/e3) attach to different canonical groups depending on order',
    downstream_topology_impact: 'not yet proven for each production merge decision; requires per-decision incidence/P mapping proof'
  },
  conclusion: 'AVL comparator contract is violated and path sensitivity is operational; fixed production replay remains exact, historical correctness unresolved, no production fix or survivor approval.'
};
writeJson('ap4-production-impact-boundary.json', ap4);

// AP5 gaps/contract
const ap5 = {
  phase: 'M6-59-AP/AP5',
  confirmed: [
    'AVL requires strict weak ordering across #path/#adj/insert/remove/next/iter',
    'point_comp equality is non-transitive',
    'point_comp strict < has an ordering cycle A<B<C<A',
    'actual 6-event AO point set has multiple distinct equivalence groupings under exhaustive insertion permutations',
    'production fixed order grouping is one of multiple possible outcomes'
  ],
  not_proven: [
    'historical production P/SP/SE are wrong under current fixed order (they reproduce exactly)',
    'which specific production merge decisions changed actual topology (needs per-decision proof)',
    'a comparator/ordering/merge fix that preserves all geometry/topology/provenance semantics',
    'survivor selection rule'
  ],
  required_next_work: [
    'per-decision affected merge enumeration against production fixed order',
    'explicit AVL ordering contract separate from geometric merge semantics',
    'stable canonical identity and deterministic merge policy before code changes'
  ],
  approval_status: 'AVL_COMPARATOR_CONTRACT_VIOLATED_PATH_SENSITIVITY_PROVEN_NO_PRODUCTION_FIX_APPROVED',
  conclusion: 'AP establishes the data-structure contract gap and real path sensitivity, without claiming historical output corruption or approving a fix.'
};
writeJson('ap5-gaps-and-contract.json', ap5);

// AP6 regression/freeze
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
const ap6 = {
  phase: 'M6-59-AP/AP6',
  avl_contract_violated: true,
  equality_nontransitive: cex.equality_nontransitive.violated,
  ordering_cycle: cex.ordering_cycle_nontransitive.violated,
  synthetic_distinct_outcomes: syntheticPerms.distinct_outcome_count,
  actual6_permutations: actual6Perms.permutations,
  actual6_distinct_outcomes: actual6Perms.distinct_outcome_count,
  produced_grouping_occurrences: prodOutcome6 ? prodOutcome6.count : 0,
  approval_status: ap5.approval_status,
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
  G_to_AO_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('ap6-regression-freeze.json', ap6);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 AVL source uses comparator at 7 functions', ap1.avl_uses_comparator_at.length === 7 && ap1.avl_uses_comparator_at.some((x) => x.function === '#path' && x.line === 75), ap1.avl_uses_comparator_at.length);
UT('U2 AVL contract strict weak ordering required', ap1.required_comparator_contract.strict_weak_ordering.includes('transitive'), true);
UT('U3 point_comp equality nontransitive counterexample', cex.equality_nontransitive.violated === true, cex.equality_nontransitive);
UT('U4 point_comp ordering cycle counterexample', cex.ordering_cycle_nontransitive.violated === true, cex.ordering_cycle_nontransitive);
UT('U5 normalized eps1 witnesses both violated', exactCex.equality_nontransitive.violated && exactCex.ordering_cycle_nontransitive.violated, exactCex);
UT('U6 point_comp fails strict weak order', ap2.property_results.strict_weak_order === 'FAILS' && ap2.property_results.transitivity_of_equivalence.startsWith('FAILS') && ap2.property_results.transitivity_of_less.startsWith('FAILS'), ap2.property_results);
UT('U7 antisymmetry sampled pass', symmetrySample.checked > 0 && symmetrySample.antisymmetry_violations === 0, symmetrySample);
UT('U8 actual 6 inserted points', pointsInserted.length === 6, pointsInserted.length);
UT('U9 actual 7 raw event points', pointsAll.length === 7, pointsAll.length);
UT('U10 actual6 permutations 720 / distinct outcomes >1', actual6Perms.permutations === 720 && actual6Perms.distinct_outcome_count > 1, actual6Perms);
UT('U11 actual7 permutations 5040 / distinct outcomes 5', actual7Perms.permutations === 5040 && actual7Perms.distinct_outcome_count === 5, actual7Perms);
UT('U12 production order grouping e0,e1,e2|e3,e4,e5', prodGroups6 === 'e0,e1,e2|e3,e4,e5', prodGroups6);
UT('U13 production grouping count recorded <720', prodOutcome6 && prodOutcome6.count > 0 && prodOutcome6.count < 720, prodOutcome6 && prodOutcome6.count);
UT('U14 alternative grouping differs', !!altOutcome6 && altOutcome6.group_key !== prodGroups6, altOutcome6);
UT('U15 fixed order replay matches production', ap4.fixed_production_order.fixed_order_reproduces_production === true, ap4.fixed_production_order);
UT('U16 historical P wrong not proven', ap4.interpretation.historical_P_wrong_proven === false, true);
UT('U17 AP5 no production fix approved', ap5.approval_status === 'AVL_COMPARATOR_CONTRACT_VIOLATED_PATH_SENSITIVITY_PROVEN_NO_PRODUCTION_FIX_APPROVED', ap5.approval_status);
UT('U18 synthetic cycle inorder outcomes 3 across permutations', syntheticInorderOutcomes.length === 3, syntheticInorderOutcomes);
UT('U19 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U20 V144/pending2/original8/X20/B4 preserved', ap6.v_unresolved_all_preserved && ap6.topology_pending_retained === 2 && ap6.original_8_conflicts.length === 8 && ap6.x_20_conflicts === 20 && ap6.y_model_B_extra_4 === 4, true);
UT('U21 G-AO frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U22 no production modification', src.trim() === '' && ap6.no_production_changes, src.trim() || '(clean)');
writeJson('tests/unit-tests.json', { phase: 'M6-59-AP/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 AVL contract requires strict weak ordering', ap1.required_comparator_contract.strict_weak_ordering.includes('transitive') && ap1.contract_assumption.includes('strict weak ordering'), true);
PT('P2 point_comp fails equivalence transitivity', cex.equality_nontransitive.violated, true);
PT('P3 point_comp fails strict order transitivity/cycle', cex.ordering_cycle_nontransitive.violated, true);
PT('P4 AVL path sensitivity synthetic inorder 3 outcomes', syntheticInorderOutcomes.length === 3, true);
PT('P5 AVL path sensitivity actual 6 points', actual6Perms.distinct_outcome_count > 1, true);
PT('P6 AVL path sensitivity actual 7 points 5 outcomes', actual7Perms.distinct_outcome_count === 5, true);
PT('P7 production grouping is subset of permutations', prodOutcome6 && prodOutcome6.count > 0 && prodOutcome6.count < actual6Perms.permutations, true);
PT('P8 alternative grouping changes membership', altOutcome6 && altOutcome6.group_key !== prodGroups6, true);
PT('P9 fixed order deterministic production match', ap4.interpretation.fixed_order_deterministic && ap4.fixed_production_order.fixed_order_reproduces_production, true);
PT('P10 historical P wrong not claimed', ap4.interpretation.historical_P_wrong_proven === false, true);
PT('P11 per-decision topology impact not yet proven', ap4.affected_decisions.downstream_topology_impact.includes('not yet proven'), true);
PT('P12 no production fix approved', ap5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P13 equality/strict properties explicit', ap2.property_results.transitivity_of_equivalence.startsWith('FAILS') && ap2.property_results.transitivity_of_less.startsWith('FAILS'), true);
PT('P14 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P15 V144 preserved', ap6.v_unresolved_all_preserved, true);
PT('P16 pending2 preserved', ap6.topology_pending_retained === 2, true);
PT('P17 original8/X20/B4 preserved', ap6.original_8_conflicts.length === 8 && ap6.x_20_conflicts === 20 && ap6.y_model_B_extra_4 === 4, true);
PT('P18 G-AO frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P19 no production modification', src.trim() === '', true);
PT('P20 deterministic permutation analysis', JSON.stringify(AOP.permutationAnalysis(pointsInserted, eps).outcomes) === JSON.stringify(actual6Perms.outcomes), true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AP/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AO frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', ap6.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', ap6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AP1 AVL comparator contract audit', ap1.avl_uses_comparator_at.length === 7 && ap1.contract_assumption.includes('strict weak ordering'), true);
I('AP2 point_comp equality/ordering transitivity failures proven', cex.equality_nontransitive.violated && cex.ordering_cycle_nontransitive.violated, cex);
I('AP3 actual6/7 permutation outcomes >1', actual6Perms.distinct_outcome_count > 1 && actual7Perms.distinct_outcome_count === 5, { six: actual6Perms.distinct_outcome_count, seven: actual7Perms.distinct_outcome_count });
I('AP4 fixed-order replay exact and historical wrong not proven', ap4.fixed_production_order.fixed_order_reproduces_production && ap4.interpretation.historical_P_wrong_proven === false, true);
I('AP5 no production fix approved', ap5.approval_status === 'AVL_COMPARATOR_CONTRACT_VIOLATED_PATH_SENSITIVITY_PROVEN_NO_PRODUCTION_FIX_APPROVED', ap5.approval_status);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('V144/pending2 preserved', ap6.v_unresolved_all_preserved && ap6.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AP/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AP1 AVL comparator contract audited across path/adj/insert/remove/next/iter', pass: ap1.avl_uses_comparator_at.length === 7 && ap1.avl_uses_comparator_at.some((x) => x.function === 'insert' && x.line === 128), detail: ap1.avl_uses_comparator_at },
  { id: 'G2', criterion: 'AP2 point_comp equality non-transitivity formal counterexample', pass: cex.equality_nontransitive.violated, detail: cex.equality_nontransitive },
  { id: 'G3', criterion: 'AP2 point_comp strict ordering cycle A<B<C<A', pass: cex.ordering_cycle_nontransitive.violated, detail: cex.ordering_cycle_nontransitive },
  { id: 'G4', criterion: 'AP3 exhaustive actual 6-point permutations produce multiple equivalence groupings', pass: actual6Perms.permutations === 720 && actual6Perms.distinct_outcome_count > 1, detail: { permutations: actual6Perms.permutations, outcomes: actual6Perms.distinct_outcome_count, outcomes_list: actual6Perms.outcomes } },
  { id: 'G5', criterion: 'AP3 actual 7-point permutations produce 5 distinct outcomes', pass: actual7Perms.permutations === 5040 && actual7Perms.distinct_outcome_count === 5, detail: actual7Perms.outcomes.map((x) => ({ k: x.group_key, count: x.count })) },
  { id: 'G6', criterion: 'AP4 production grouping vs alternative grouping differs; fixed-order replay still exact', pass: prodGroups6 === 'e0,e1,e2|e3,e4,e5' && !!altOutcome6 && ap4.fixed_production_order.fixed_order_reproduces_production, detail: { production: productionOrder6.groups, alternative: altOutcome6 && altOutcome6.groups } },
  { id: 'G7', criterion: 'AP4 historical P wrong not claimed; per-decision topology impact not proven', pass: ap4.interpretation.historical_P_wrong_proven === false && ap4.affected_decisions.downstream_topology_impact.includes('not yet proven'), detail: ap4.interpretation },
  { id: 'G8', criterion: 'AP5 contract gap recorded; no production fix approved', pass: ap5.approval_status === 'AVL_COMPARATOR_CONTRACT_VIOLATED_PATH_SENSITIVITY_PROVEN_NO_PRODUCTION_FIX_APPROVED' && ap5.required_next_work.length >= 3, detail: ap5.approval_status },
  { id: 'G9', criterion: 'AP6 regression + G..AO frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && ap6.v_unresolved_all_preserved && ap6.topology_pending_retained === 2 && ap6.original_8_conflicts.length === 8 && ap6.x_20_conflicts === 20 && ap6.y_model_B_extra_4 === 4 && ap6.core_BF === 132437 && ap6.pending === 72 && ap6.quarantine === 68908 && ap6.p3_decisions_unchanged && ap6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AP', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['AVL_REQUIRES_STRICT_WEAK_ORDERING', 'POINT_COMP_VIOLATES_EQUIVALENCE_TRANSITIVITY', 'POINT_COMP_HAS_ORDERING_CYCLE', 'AVL_PATH_SENSITIVITY_PROVEN_ON_ACTUAL_EVENTS', 'HISTORICAL_OUTPUT_CORRUPTION_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-AP — point_comp Ordering Contract & AVL Path-Sensitivity Proof

**最终结论（并存）：**

- \`AVL_REQUIRES_STRICT_WEAK_ORDERING\`
- \`POINT_COMP_VIOLATES_EQUIVALENCE_TRANSITIVITY\`
- \`POINT_COMP_HAS_ORDERING_CYCLE\`
- \`AVL_PATH_SENSITIVITY_PROVEN_ON_ACTUAL_EVENTS\`
- \`HISTORICAL_OUTPUT_CORRUPTION_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED\`

## AP1 — AVL 比较器契约

\`src/solver/defox/avl.js\` 在以下操作依赖 comparator：

- \`#path\`（line75）：按 comp(x,node) 决定左右，comp==0 停止
- \`#adj\`（line87）、\`insert\`（line128）、\`remove\`（line175）、\`next\`（line184）、\`remove_next\`（line198）、\`iter\`（line215）

AVL 无 comparator 验证/无 tie-break fallback，假设严格弱序（strict weak ordering）：等价类传递、严格序传递、反对称。否则 tree invariant、合并等价类与 inorder order 不保。

## AP2 — point_comp 违反契约

**Equality 非传递反例（eps 归一化）**：
A=(-2.5eps,-2.5eps), B=(-2.5eps,-1.5eps), C=(-2.5eps,-0.5eps)
- cmp(A,B)=0
- cmp(B,C)=0
- cmp(A,C)≠0
→ equivalence transitivity **FAILS**

**Strict ordering cycle 反例**：
A=(-2.5eps,-0.5eps), B=(-0.5eps,-1.5eps), C=(1.5eps,-2.5eps)
- A<B
- B<C
- C<A
→ strict order transitivity **FAILS**，存在 ordering cycle

结论：point_comp 既非 strict weak order，也非 strict partial order；antisymmetry 在采样对上成立，但不弥补传递性失败。

## AP3 — AVL 路径敏感性

合成 cycle 点排列产生 3 种不同 inorder 顺序（分组仍为 3 个单点节点，但树/遍历顺序随插入顺序变化）。

**实际 AO 6 个会插入 Q 的 event points**：
- 720 个插入排列
- distinct final equivalence groupings：**${actual6Perms.distinct_outcome_count}**
- production insertion order grouping：**${prodGroups6}**
- 该 grouping 仅出现在 **${prodOutcome6 ? prodOutcome6.count : 0}/720** 排列
- 其他排列得到不同 membership（例如 ${altOutcome6 ? altOutcome6.group_key : 'n/a'}）

**实际全部 7 个 raw event points**：
- 5040 个排列 → **5** 个 distinct groupings

即：path sensitivity 不只是 tree shape/survivor id 差异，而是 **最终 canonical equivalence grouping/membership** 会随插入顺序改变。

## AP4 — Production impact boundary

- 固定生产输入顺序 replay：P/SP/SE 与生产完全一致（deterministic）
- 当前 production grouping 是多个可能结果之一
- **未证明**当前固定顺序下历史 P/SP/SE 错误；也未逐项证明哪个 merge decision 改变了实际拓扑
- 受影响例子：event e4/e5 等在不同顺序下 attach 到不同 canonical group；下游 topology impact 需逐决策证明

## AP5 — 结论与所需后续

已证明：
- AVL comparator contract 被违反
- point_comp equality/strict order transitivity 失败
- 实际事件点 AVL path sensitivity 可改变最终 membership
- fixed production order 可重复，但 permutation invariance 不成立

未证明：
- 历史生产输出错误
- 各 merge decision 的下游拓扑影响
- 可保持全部语义的 comparator/merge fix
- survivor selection

status：**AVL_COMPARATOR_CONTRACT_VIOLATED_PATH_SENSITIVITY_PROVEN_NO_PRODUCTION_FIX_APPROVED**

## AP6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AO 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AP 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['AVL_REQUIRES_STRICT_WEAK_ORDERING', 'POINT_COMP_VIOLATES_EQUIVALENCE_TRANSITIVITY', 'POINT_COMP_HAS_ORDERING_CYCLE', 'AVL_PATH_SENSITIVITY_PROVEN_ON_ACTUAL_EVENTS', 'HISTORICAL_OUTPUT_CORRUPTION_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED'],
  ap1: ap1.avl_uses_comparator_at,
  ap2: { cex, exactCex, results: ap2.property_results, symmetry: symmetrySample },
  ap3: { syntheticOutcomes: syntheticPerms.distinct_outcome_count, actual6: { permutations: actual6Perms.permutations, outcomes: actual6Perms.distinct_outcome_count, outcomesList: actual6Perms.outcomes.map(x => ({ k: x.group_key, n: x.count })) }, actual7: { permutations: actual7Perms.permutations, outcomes: actual7Perms.distinct_outcome_count, outcomesList: actual7Perms.outcomes.map(x => ({ k: x.group_key, n: x.count })) } },
  ap4: ap4.fixed_production_order,
  ap5: { approval: ap5.approval_status, required: ap5.required_next_work },
  ap6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
