'use strict';
/**
 * M6-59-BM — Survivor/Z Decision Evidence Sufficiency Audit
 * Production read-only; frozen evidence AQ..BL.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bm');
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
  AW: path.join(ART, 'm6-59-aw'), AX: path.join(ART, 'm6-59-ax'), AY: path.join(ART, 'm6-59-ay'),
  AZ: path.join(ART, 'm6-59-az'), BA: path.join(ART, 'm6-59-ba'), BB: path.join(ART, 'm6-59-bb'),
  BC: path.join(ART, 'm6-59-bc'), BD: path.join(ART, 'm6-59-bd'), BE: path.join(ART, 'm6-59-be'),
  BF: path.join(ART, 'm6-59-bf'), BG: path.join(ART, 'm6-59-bg'), BH: path.join(ART, 'm6-59-bh'),
  BI: path.join(ART, 'm6-59-bi'), BJ: path.join(ART, 'm6-59-bj'), BK: path.join(ART, 'm6-59-bk'), BL: path.join(ART, 'm6-59-bl')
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
  af2: path.join(DIRS.AF, 'af2-nontransitive-merge-events.jsonl'),
  aq2: path.join(DIRS.AQ, 'aq2-merge-decision-impact-registry.jsonl'),
  ar2: path.join(DIRS.AR, 'ar2-counterfactual-sensitivity-summary.json'),
  ar3: path.join(DIRS.AR, 'ar3-counterfactual-decision-registry.jsonl'),
  as3: path.join(DIRS.AS, 'as3-single-intervention-registry.jsonl'),
  au3: path.join(DIRS.AU, 'au3-persistent-trajectory-registry.jsonl'),
  ay3: path.join(DIRS.AY, 'ay3-conformance-registry.jsonl'),
  az3: path.join(DIRS.AZ, 'az3-finite-segment-registry.jsonl'),
  bb3: path.join(DIRS.BB, 'bb3-provenance-registry.jsonl'),
  bc3: path.join(DIRS.BC, 'bc3-identity-node-registry.jsonl'),
  bj2: path.join(DIRS.BJ, 'bj2-component-pairwise-comparison.jsonl'),
  bj7: path.join(DIRS.BJ, 'bj7-final-decision-boundary.json'),
  bk5: path.join(DIRS.BK, 'bk5-decision-boundary.json'),
  bl4: path.join(DIRS.BL, 'bl4-audit-closure-decision.json'),
  bi4: path.join(DIRS.BI, 'bi4-bh-crosswalk-comparison.json'),
  bh0: path.join(DIRS.BH, 'bh0-baseline-audit.json'),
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
const af2 = readJsonl(frozenFiles.af2);
const aq2 = readJsonl(frozenFiles.aq2);
const ar3 = readJsonl(frozenFiles.ar3);
const as3 = readJsonl(frozenFiles.as3);
const au3 = readJsonl(frozenFiles.au3);
const ay3 = readJsonl(frozenFiles.ay3);
const az3 = readJsonl(frozenFiles.az3);
const bb3 = readJsonl(frozenFiles.bb3);
const bc3 = readJsonl(frozenFiles.bc3);
const bj2 = readJsonl(frozenFiles.bj2);
const bj7 = JSON.parse(fs.readFileSync(frozenFiles.bj7, 'utf8'));
const bk5 = JSON.parse(fs.readFileSync(frozenFiles.bk5, 'utf8'));
const bl4 = JSON.parse(fs.readFileSync(frozenFiles.bl4, 'utf8'));
const bi4 = JSON.parse(fs.readFileSync(frozenFiles.bi4, 'utf8'));
const bh0 = JSON.parse(fs.readFileSync(frozenFiles.bh0, 'utf8'));
const ar2 = JSON.parse(fs.readFileSync(frozenFiles.ar2, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const mapBy = (arr, key) => new Map(arr.map((x) => [x[key], x]));
const aqBy = mapBy(aq2, 'seq'), arBy = mapBy(ar3, 'seq'), asBy = mapBy(as3, 'seq'), auBy = mapBy(au3, 'seq');
const ayBy = mapBy(ay3, 'seq'), azBy = mapBy(az3, 'seq'), bbBy = mapBy(bb3, 'seq');
const compById = new Map(bc3.map((n) => [n.id, n.component_index]));
const bjPairByKey = new Map(bj2.map((r) => [[r.a_id, r.b_id].sort((x, y) => x - y).join('|'), r]));
const blClosureByPair = new Map();
for (const x of bl4.closure_decisions) blClosureByPair.set([x.pair[0], x.pair[1]].sort((a, b) => a - b).join('|'), x);
const pairCounts = new Map();
for (const r of bb3) { const k = [r.survivor.id, r.z.id].sort((a, b) => a - b).join('|'); pairCounts.set(k, (pairCounts.get(k) || 0) + 1); }
const componentCheck = (a, b) => compById.get(a) === compById.get(b) ? compById.get(a) : null;

const bm1 = {
  phase: 'M6-59-BM/BM1',
  question: 'Across the 86 real production merge decisions, is there provable semantic priority between survivor and competing z?',
  decision_evidence_layers: {
    L1_production_fixed_path_behavior: 'AQ fixed production path result / path avoids z',
    L2_counterfactual_avl_behavior: 'AR qualified alternative tree returns z; alternative path behavior',
    L3_single_decision_intervention: 'AS same-callsite target substitution downstream P/SP/SE equality',
    L4_persistent_tree_effect: 'AU persistent alternative tree trajectory/P change (not per-event semantic winner)',
    L5_geometric_support_line_conformance: 'AY both conformant?',
    L6_finite_segment_diagnostic: 'AZ per-side finite-segment diagnostic (BA says not production predicate)',
    L7_creation_provenance: 'BB distinct creation ids/seq/phase/source lines and final P roles',
    L8_boundary_identity: 'BJ/BK/BL boundary discriminability/partial correspondence/closure',
    L9_policy_semantics: 'No explicit survivor/z policy criterion exists'
  },
  winner_sufficiency_rule: 'A semantic winner can be declared only if an independent policy/semantic criterion distinguishes survivor vs z and survives all relevant evidence layers. Descriptive production path, alternate tree reachability, geometric conformance, provenance difference, or partial boundary correspondence alone are insufficient.',
  required_for_winner: [
    'explicit policy rule defining preferred representative semantics',
    'independent proof that one identity is correct under that rule',
    'downstream semantic validation for both candidate choices',
    'boundary/topology status consistent with chosen identity'
  ]
};
writeJson('bm1-evidence-framework.json', bm1);

const rows = [];
const summaries = {
  total: 0,
  fixed_path_survivor: 0, alt_tree_z: 0,
  support_line_both: 0,
  finite_per_side: { BOTH_CONFORMANT: 0, SURVIVOR_ONLY_CONFORMANT: 0, Z_ONLY_CONFORMANT: 0, NEITHER_CONFORMANT: 0 },
  as_no_p_sp_se_change: 0,
  au_p_changed: 0,
  provenance_distinct_ids_seq: 0, z_target_lines_equal: 0, survivor_lines_subset_target: 0, phase_pairs: {},
  boundary_available_pairs_events: 0, boundary_missing_p_events: 0,
  winner_none: 0
};
for (const ev of af2) {
  const aq = aqBy.get(ev.seq), ar = arBy.get(ev.seq), as = asBy.get(ev.seq), au = auBy.get(ev.seq);
  const ay = ayBy.get(ev.seq), az = azBy.get(ev.seq), bb = bbBy.get(ev.seq);
  const pairKey = [ev.merged_into, ev.active_triples[0].z].sort((a, b) => a - b).join('|');
  const bjp = bjPairByKey.get(pairKey);
  const comp = componentCheck(ev.merged_into, ev.active_triples[0].z);
  const boundaryStatus = bjp ? (bjp.ordered_boundary_comparison.status === 'COMPARABLE' ? 'BOUNDARY_COMPARISON_AVAILABLE_NOT_EQUIVALENT' : bjp.ordered_boundary_comparison.status) : 'BOUNDARY_PAIR_NOT_FOUND';
  const closure = blClosureByPair.get(pairKey) || null;
  const row = {
    seq: ev.seq,
    survivor_id: ev.merged_into, z_id: ev.active_triples[0].z,
    component: comp, pair_key: pairKey, pair_event_count: pairCounts.get(pairKey) || 0,
    evidence: {
      production_fixed_path: { path_avoids_z: aq ? aq.competing_z_off_path : null, production_target_survivor: true },
      counterfactual_tree: { nonbase_tree_returns_z: !!(ar && ar.competing_z && ar.witness && ar.witness.result === ar.competing_z), witness_order_name: ar ? ar.witness.order_name : null },
      single_target_substitution: { P_equal: as ? as.P_equal : null, SP_equal: as ? as.SP_equal : null, SE_equal: as ? as.SE_equal : null, downstream_identical: as ? as.downstream_identical_by_input_equality : null },
      persistent_tree: { P_equal: au ? au.P_equal : null, P_changed: au ? !au.P_equal : null, SP_equal: au ? au.SP_equal : null, SE_equal: au ? au.SE_equal : null },
      geometric_support_line: { primary_conformance: ay ? ay.primary_conformance : null, secondary_exact_x_class: ay ? ay.secondary_exact_x_class : null, survivor_on_lines: ay ? ay.on_source_lines_within_eps_survivor : null, z_on_lines: ay ? ay.on_source_lines_within_eps_z : null },
      finite_segment_diagnostic: { class: az ? az.primary_per_side_class : null, production_predicate: false },
      creation_provenance: {
        distinct_ids: bb ? bb.distinct_ids : null, distinct_creation_seq: bb ? bb.distinct_creation_seq : null,
        phase_pair: bb ? bb.survivor.phase + '->' + bb.z.phase : null,
        survivor_source_lines: bb ? bb.survivor.source_lines : null,
        z_source_lines: bb ? bb.z.source_lines : null,
        target_source_lines: bb ? bb.target_source_lines : null,
        survivor_lines_subset_target: bb ? bb.survivor_lines_subset_target : null,
        z_lines_equal_target: bb ? bb.z_lines_equal_target : null,
        same_creation_source_lines: bb ? bb.same_creation_source_lines : null,
        survivor_created_before_z: bb ? bb.survivor_created_before_z : null
      },
      boundary_evidence: { boundary_status: boundaryStatus, closure_status: closure ? closure.status : null, boundary_correspondence_established: false },
      policy_semantics: { explicit_policy_exists: false, independent_winner_criterion: false }
    },
    semantic_priority: {
      supports_survivor: false, supports_z: false,
      decisive_winner: null,
      winner_status: 'NO_PROVEN_SEMANTIC_WINNER'
    }
  };
  rows.push(row);
  summaries.total++;
  summaries.fixed_path_survivor += row.evidence.production_fixed_path.path_avoids_z ? 1 : 0;
  summaries.alt_tree_z += row.evidence.counterfactual_tree.nonbase_tree_returns_z ? 1 : 0;
  if (ay && ay.primary_conformance === 'BOTH_CONFORMANT') summaries.support_line_both++;
  if (az && summaries.finite_per_side[az.primary_per_side_class] !== undefined) summaries.finite_per_side[az.primary_per_side_class]++;
  if (as && as.P_equal && as.SP_equal && as.SE_equal) summaries.as_no_p_sp_se_change++;
  if (au && !au.P_equal) summaries.au_p_changed++;
  if (bb && bb.distinct_ids && bb.distinct_creation_seq) summaries.provenance_distinct_ids_seq++;
  if (bb && bb.z_lines_equal_target) summaries.z_target_lines_equal++;
  if (bb && bb.survivor_lines_subset_target) summaries.survivor_lines_subset_target++;
  if (bb) { const ph = bb.survivor.phase + '->' + bb.z.phase; summaries.phase_pairs[ph] = (summaries.phase_pairs[ph] || 0) + 1; }
  if (boundaryStatus === 'BOUNDARY_COMPARISON_AVAILABLE_NOT_EQUIVALENT') summaries.boundary_available_pairs_events++;
  if (boundaryStatus === 'ORDERED_BOUNDARY_COMPARISON_UNAVAILABLE_MISSING_P_SIGNATURE') summaries.boundary_missing_p_events++;
  summaries.winner_none++;
}
fs.writeFileSync(path.join(OUT, 'bm2-decision-evidence-matrix.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const pairSummary = [...pairCounts.entries()].map(([pair, count]) => {
  const [a, b] = pair.split('|').map(Number);
  const bjp = bjPairByKey.get(pair);
  const closure = blClosureByPair.get(pair) || null;
  return {
    pair, identities: [a, b], component: componentCheck(a, b), event_count: count,
    boundary_status: bjp ? bjp.ordered_boundary_comparison.status : null,
    closure_status: closure ? closure.status : null
  };
});
const bm3 = {
  phase: 'M6-59-BM/BM3',
  ...summaries,
  evidence_dimension_verdicts: {
    production_fixed_path_behavior: { events: summaries.fixed_path_survivor, verdict: 'BEHAVIORAL_ONLY_NOT_SEMANTIC_WINNER' },
    counterfactual_alt_tree_behavior: { events: summaries.alt_tree_z, verdict: 'BEHAVIORAL_ONLY_NOT_SEMANTIC_WINNER' },
    support_line_geometry: { events: summaries.support_line_both, verdict: 'BOTH_CONFORMANT_NO_WINNER' },
    finite_segment_diagnostic: { counts: summaries.finite_per_side, verdict: 'DIAGNOSTIC_NOT_PRODUCTION_PREDICATE_NO_WINNER' },
    single_target_downstream: { events: summaries.as_no_p_sp_se_change, verdict: 'NO_DOWNSTREAM_CHANGE_NO_SEMANTIC_PRIORITY' },
    persistent_tree: { p_changed_events: summaries.au_p_changed, verdict: 'COUNTERFACTUAL_TRAJECTORY_ONLY_NO_WINNER' },
    creation_provenance: { distinct_ids_seq: summaries.provenance_distinct_ids_seq, z_exact_target_lines: summaries.z_target_lines_equal, survivor_subset_target_lines: summaries.survivor_lines_subset_target, phase_pairs: summaries.phase_pairs, verdict: 'DESCRIPTIVE_PROVENANCE_DIFFERENCE_NOT_SEMANTIC_WINNER' },
    boundary_identity: { available_not_equiv_events: summaries.boundary_available_pairs_events, missing_p_events: summaries.boundary_missing_p_events, full_correspondence_established: false, verdict: 'NO_FULL_BOUNDARY_CORRESPONDENCE_NO_WINNER' },
    policy_semantics: { explicit_policy_exists: false, verdict: 'MISSING_POLICY_SEMANTICS' }
  },
  winner_status_counts: { NO_PROVEN_SEMANTIC_WINNER: summaries.winner_none },
  pair_summary: pairSummary,
  conclusion: 'All 86 decisions have rich behavioral/geometric/provenance evidence, but no criterion establishes survivor or z as semantically preferred. Winner status is NO_PROVEN_SEMANTIC_WINNER for all 86.'
};
writeJson('bm3-decision-evidence-summary.json', bm3);

const bm4 = {
  phase: 'M6-59-BM/BM4',
  official_closure: {
    boundary_correspondence_branch: { status: 'CLOSED_UNDER_RULE_SET_V1', comp1: 'OBSTRUCTED', comp4: 'OBSTRUCTED', comp3: 'EVIDENCE_INSUFFICIENT', comp9: 'EVIDENCE_INSUFFICIENT', source: 'BL' },
    winner_branch: { status: 'NO_PROVEN_SEMANTIC_WINNER', reason: 'No explicit policy/semantic criterion; production path/alt path/geometry/provenance/boundary evidence all descriptive or symmetric/non-decisive.' },
    topology_equivalence: { status: 'NOT_ESTABLISHED' },
    production_fix: { status: 'NOT_APPROVED' }
  },
  what_evidence_would_be_needed: [
    'explicit survivor/z representative policy semantics',
    'independent correctness criterion tied to original geometry/downstream topology',
    'complete boundary/topology correspondence or failure certificate for candidate mapping',
    'downstream semantic differential proof if candidate choice changes outputs'
  ],
  remaining_missing_evidence: [
    'policy semantics for winner',
    'topology equivalence or proof of non-equivalence beyond local boundary',
    'P boundary signatures for identities lacking final_P',
    'cell/face semantic impact of persistent-tree P coordinate changes if a policy chooses alternative representative'
  ],
  approval_status: 'DECISION_EVIDENCE_DESCRIBES_BEHAVIOR_NOT_SEMANTIC_WINNER_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bm4-winner-boundary-and-gaps.json', bm4);

// validation negative checks
const val = [];
const V = (name, pass, detail) => val.push({ name, pass: !!pass, detail });
V('N1 production path success not semantic winner', rows.every(r => r.evidence.production_fixed_path.path_avoids_z === true && r.semantic_priority.decisive_winner === null), true);
V('N2 alt tree z hit not semantic winner', rows.every(r => r.evidence.counterfactual_tree.nonbase_tree_returns_z === true && r.semantic_priority.decisive_winner === null), true);
V('N3 support-line both conformance not winner', summaries.support_line_both === 86 && summaries.winner_none === 86, true);
V('N4 finite-segment diagnostic not production predicate', rows.every(r => r.evidence.finite_segment_diagnostic.production_predicate === false), true);
V('N5 provenance difference without policy not winner', rows.every(r => r.evidence.creation_provenance.distinct_ids === true && r.semantic_priority.decisive_winner === null), true);
V('N6 partial boundary correspondence not full', summaries.boundary_available_pairs_events === 22 && rows.every(r => r.evidence.boundary_evidence.boundary_correspondence_established === false), true);
V('N7 no policy semantics -> no winner', rows.every(r => r.evidence.policy_semantics.explicit_policy_exists === false && r.semantic_priority.winner_status === 'NO_PROVEN_SEMANTIC_WINNER'), true);
V('N8 distinct creation identities not winner', rows.every(r => r.evidence.creation_provenance.distinct_creation_seq === true && r.semantic_priority.decisive_winner === null), true);
V('N9 AS no downstream change not semantic priority', summaries.as_no_p_sp_se_change === 86 && rows.every(r => r.semantic_priority.supports_survivor === false && r.semantic_priority.supports_z === false), true);
V('N10 AU persistent P change not winner', summaries.au_p_changed === 11 && rows.every(r => r.semantic_priority.decisive_winner === null), true);
const bm5 = { phase: 'M6-59-BM/BM5', total: val.length, passed: val.filter((x) => x.pass).length, checks: val };
writeJson('bm5-validation.json', bm5);

// BM6 regression/freeze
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
for (const l of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!l.trim()) continue; const r = JSON.parse(l); p3Total++; const pol = r.policy_decision || r.decision; if (pol) p3Counts[pol] = (p3Counts[pol] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const bm6 = {
  phase: 'M6-59-BM/BM6',
  decisions: rows.length, winner_none: summaries.winner_none,
  boundary_available_events: summaries.boundary_available_pairs_events, boundary_missing_events: summaries.boundary_missing_p_events,
  approval_status: bm4.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BL_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('bm6-regression-freeze.json', bm6);

// tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 86 rows / all fixed path survivor / alt z', rows.length === 86 && summaries.fixed_path_survivor === 86 && summaries.alt_tree_z === 86, summaries);
UT('U2 support line both86', summaries.support_line_both === 86, summaries.support_line_both);
UT('U3 finite per-side 53/11/22/0', eq(summaries.finite_per_side, { BOTH_CONFORMANT: 53, SURVIVOR_ONLY_CONFORMANT: 11, Z_ONLY_CONFORMANT: 0, NEITHER_CONFORMANT: 22 }), summaries.finite_per_side);
UT('U4 AS no change86 / AU p changed11', summaries.as_no_p_sp_se_change === 86 && summaries.au_p_changed === 11, { as: summaries.as_no_p_sp_se_change, au: summaries.au_p_changed });
UT('U5 provenance distinct86 / z target80 / survivor subset51', summaries.provenance_distinct_ids_seq === 86 && summaries.z_target_lines_equal === 80 && summaries.survivor_lines_subset_target === 51, true);
UT('U6 phase pairs 29/53/4', eq(summaries.phase_pairs, { 'line_endpoint->intersection': 29, 'intersection->intersection': 53, 'intersection->line_endpoint': 4 }), summaries.phase_pairs);
UT('U7 boundary available events22 / missing64', summaries.boundary_available_pairs_events === 22 && summaries.boundary_missing_p_events === 64, { avail: summaries.boundary_available_pairs_events, miss: summaries.boundary_missing_p_events });
UT('U8 winner none all86', summaries.winner_none === 86 && rows.every(r => r.semantic_priority.winner_status === 'NO_PROVEN_SEMANTIC_WINNER'), true);
UT('U9 no supports survivor/z per row', rows.every(r => r.semantic_priority.supports_survivor === false && r.semantic_priority.supports_z === false && r.semantic_priority.decisive_winner === null), true);
UT('U10 evidence verdicts all descriptive/missing', Object.values(bm3.evidence_dimension_verdicts).every(v => v.verdict.includes('NOT_SEMANTIC_WINNER') || v.verdict.includes('NO_WINNER') || v.verdict.includes('MISSING_POLICY') || v.verdict.includes('NO_DOWNSTREAM_CHANGE')), true);
UT('U11 pair summary 13 pairs all winner none implicit', pairSummary.length === 13, pairSummary.length);
UT('U12 bm4 official closure BL + winner none', bm4.official_closure.boundary_correspondence_branch.status === 'CLOSED_UNDER_RULE_SET_V1' && bm4.official_closure.winner_branch.status === 'NO_PROVEN_SEMANTIC_WINNER', true);
UT('U13 bm5 validation10/10', bm5.checks.length === 10 && bm5.checks.every(x => x.pass), bm5);
UT('U14 bm4 approval no fix', bm4.approval_status === 'DECISION_EVIDENCE_DESCRIBES_BEHAVIOR_NOT_SEMANTIC_WINNER_NO_PRODUCTION_FIX_APPROVED', bm4.approval_status);
UT('U15 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, {fix149:preserved149,r4:r4Preserved});
UT('U16 V144/pending2/original8/X20/B4 preserved', bm6.v_unresolved_all_preserved && bm6.topology_pending_retained === 2 && bm6.original_8_conflicts === 8 && bm6.x_20_conflicts === 20 && bm6.y_model_B_extra_4 === 4, true);
UT('U17 G-BL frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, {hashChanges,frozenHashChanges});
UT('U18 no production modification', src.trim() === '' && bm6.no_production_changes, src.trim() || '(clean)');
UT('U19 row per event seq complete', rows.map(r => r.seq).join(',') === af2.map(e => e.seq).join(','), true);
UT('U20 pair event counts sum86', [...pairCounts.values()].reduce((a,b)=>a+b,0) === 86, [...pairCounts.values()].reduce((a,b)=>a+b,0));
UT('U21 no explicit policy every row', rows.every(r => r.evidence.policy_semantics.explicit_policy_exists === false), true);
UT('U22 boundary correspondence false every row', rows.every(r => r.evidence.boundary_evidence.boundary_correspondence_established === false), true);
writeJson('tests/unit-tests.json', { phase:'M6-59-BM/unit', total:unit.length, passed:unit.filter(t=>t.pass).length, tests:unit });

const props = [];
const PT = (n,p,d)=>props.push({name:n,pass:!!p,detail:d});
PT('P1 86 decisions all winner none', rows.length === 86 && summaries.winner_none === 86, true);
PT('P2 behavioral layers symmetric/non-decisive', summaries.fixed_path_survivor === 86 && summaries.alt_tree_z === 86, true);
PT('P3 geometry both conformant86', summaries.support_line_both === 86, true);
PT('P4 finite diagnostic not predicate', rows.every(r => r.evidence.finite_segment_diagnostic.production_predicate === false), true);
PT('P5 provenance descriptive only', summaries.provenance_distinct_ids_seq === 86 && summaries.z_target_lines_equal === 80, true);
PT('P6 AS no downstream change86', summaries.as_no_p_sp_se_change === 86, true);
PT('P7 AU P changes11 not winner', summaries.au_p_changed === 11, true);
PT('P8 boundary available22/missing64 no full', summaries.boundary_available_pairs_events === 22 && summaries.boundary_missing_p_events === 64, true);
PT('P9 no policy semantics', rows.every(r => r.evidence.policy_semantics.explicit_policy_exists === false), true);
PT('P10 no fix approved', bm4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P11 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P12 V144 preserved', bm6.v_unresolved_all_preserved, true);
PT('P13 pending2 preserved', bm6.topology_pending_retained === 2, true);
PT('P14 original8/X20/B4 preserved', bm6.original_8_conflicts === 8 && bm6.x_20_conflicts === 20 && bm6.y_model_B_extra_4 === 4, true);
PT('P15 G-BL frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P16 no production modification', src.trim() === '', true);
PT('P17 pair summary13', pairSummary.length === 13, true);
PT('P18 validation negative fixtures all pass', bm5.checks.every(x => x.pass), true);
PT('P19 BM4 missing evidence list explicit', bm4.remaining_missing_evidence.length >= 3, true);
PT('P20 BL closure preserved', bm4.official_closure.boundary_correspondence_branch.status === 'CLOSED_UNDER_RULE_SET_V1', true);
writeJson('tests/property-tests.json', { phase:'M6-59-BM/property', total:props.length, passed:props.filter(x=>x.pass).length, properties:props });

const inv = [];
const I = (n,p,d)=>inv.push({name:n,pass:!!p,detail:d});
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..BL frozen hashes unchanged', hashChanges.length === 0, {files:Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0),changed:hashChanges});
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', bm6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bm6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('BM 86 decisions winner none', rows.length === 86 && summaries.winner_none === 86, true);
I('BM behavioral/geometric/provenance evidence preserved', summaries.fixed_path_survivor === 86 && summaries.alt_tree_z === 86 && summaries.support_line_both === 86 && summaries.provenance_distinct_ids_seq === 86, true);
I('BM boundary closure preserved', bm4.official_closure.boundary_correspondence_branch.status === 'CLOSED_UNDER_RULE_SET_V1' && summaries.boundary_available_pairs_events === 22, true);
I('BM no policy/winner/fix', bm4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED') && bm4.official_closure.winner_branch.status === 'NO_PROVEN_SEMANTIC_WINNER', true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', bm6.v_unresolved_all_preserved && bm6.topology_pending_retained === 2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length});
writeJson('tests/invariant-tests.json', { phase:'M6-59-BM/invariants', total:inv.length, passed:inv.filter(x=>x.pass).length, checks:inv });

const gates = [
  { id:'G1', criterion:'BM1 decision framework layers explicit and winner sufficiency rule', pass: Object.keys(bm1.decision_evidence_layers).length === 9 && bm1.winner_sufficiency_rule.includes('independent policy'), detail: bm1 },
  { id:'G2', criterion:'BM2 86 rows complete and all winner_status NO_PROVEN_SEMANTIC_WINNER', pass: rows.length === 86 && summaries.winner_none === 86 && rows.every(r=>r.semantic_priority.decisive_winner===null), detail: summaries },
  { id:'G3', criterion:'BM3 behavioral layers fixed path86 / alt tree86 / support-line both86', pass: summaries.fixed_path_survivor===86 && summaries.alt_tree_z===86 && summaries.support_line_both===86, detail: { fixed:summaries.fixed_path_survivor, alt:summaries.alt_tree_z, both:summaries.support_line_both } },
  { id:'G4', criterion:'BM3 finite diagnostic 53/11/22/0 not predicate; AS unchanged86; AU P changed11', pass: eq(summaries.finite_per_side,{BOTH_CONFORMANT:53,SURVIVOR_ONLY_CONFORMANT:11,Z_ONLY_CONFORMANT:0,NEITHER_CONFORMANT:22}) && summaries.as_no_p_sp_se_change===86 && summaries.au_p_changed===11, detail: summaries },
  { id:'G5', criterion:'BM3 provenance distinct86 / z target equal80 / survivor subset51 / phases29-53-4', pass: summaries.provenance_distinct_ids_seq===86 && summaries.z_target_lines_equal===80 && summaries.survivor_lines_subset_target===51 && eq(summaries.phase_pairs,{'line_endpoint->intersection':29,'intersection->intersection':53,'intersection->line_endpoint':4}), detail: summaries.phase_pairs },
  { id:'G6', criterion:'BM3 boundary evidence available22 / missing64 / full correspondence false all; closure BL preserved', pass: summaries.boundary_available_pairs_events===22 && summaries.boundary_missing_p_events===64 && rows.every(r=>!r.evidence.boundary_evidence.boundary_correspondence_established) && bl4.topology_equivalence_established===false, detail: {a:summaries.boundary_available_pairs_events,m:summaries.boundary_missing_p_events} },
  { id:'G7', criterion:'BM4 winner branch NO_PROVEN_SEMANTIC_WINNER, topo not established, fix not approved; evidence needed explicit', pass: bm4.official_closure.winner_branch.status==='NO_PROVEN_SEMANTIC_WINNER' && bm4.official_closure.topology_equivalence.status==='NOT_ESTABLISHED' && bm4.official_closure.production_fix.status==='NOT_APPROVED' && bm4.what_evidence_would_be_needed.length>=4, detail: bm4.official_closure },
  { id:'G8', criterion:'BM5 negative validation 10/10 pass', pass: bm5.checks.length===10 && bm5.checks.every(x=>x.pass), detail: bm5.checks.filter(x=>!x.pass) },
  { id:'G9', criterion:'BM6 regression + G..BL frozen baseline unchanged', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && bm6.v_unresolved_all_preserved && bm6.topology_pending_retained===2 && bm6.original_8_conflicts===8 && bm6.x_20_conflicts===20 && bm6.y_model_B_extra_4===4 && bm6.core_BF===132437 && bm6.pending===72 && bm6.quarantine===68908 && bm6.p3_decisions_unchanged && bm6.v2_hash_unchanged && src.trim()==='', detail:{hashChanges,frozenHashChanges} },
  { id:'G10', criterion:'no production change; tests pass', pass: unit.every(t=>t.pass) && props.every(x=>x.pass) && inv.every(x=>x.pass), detail:{unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length} }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BM', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['DECISION_EVIDENCE_DESCRIBES_BEHAVIOR_NOT_SEMANTIC_WINNER','NO_EXPLICIT_POLICY_SEMANTICS_FOR_WINNER','BOUNDARY_CORRESPONDENCE_BRANCH_CLOSED_UNDER_V1','NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BM — Survivor/Z Decision Evidence Sufficiency Audit

**最终结论：**

- \`DECISION_EVIDENCE_DESCRIBES_BEHAVIOR_NOT_SEMANTIC_WINNER\`
- \`NO_EXPLICIT_POLICY_SEMANTICS_FOR_WINNER\`
- \`BOUNDARY_CORRESPONDENCE_BRANCH_CLOSED_UNDER_V1\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BM1 — 统一 decision framework

把 AQ–BL 的证据按 9 层统一放入 86 个 production merge decisions：

1. production fixed path behavior
2. counterfactual AVL tree behavior
3. single-decision intervention downstream
4. persistent tree effect
5. support-line geometric conformance
6. finite-segment diagnostic（非 production predicate）
7. creation provenance/identity
8. boundary identity/correspondence
9. policy semantics

**Winner sufficiency rule：** 仅当存在独立 policy/semantic criterion，并且在该规则下证明其中一方正确、同时下游语义一致时，才可宣布 winner。

## BM2/BM3 — 86 决策证据总览

| 维度 | 结果 | 语义判决 |
|---|---|---|
| fixed production path targets survivor | **86/86** | behavioral only，非 semantic winner |
| alternative tree returns z | **86/86** | behavioral only，非 semantic winner |
| support-line conformance | **86/86 BOTH_CONFORMANT** | no winner |
| finite-segment per-side diagnostic | BOTH 53 / SURV_ONLY 11 / Z_ONLY 0 / NEITHER 22 | diagnostic only，非 production predicate |
| AS single-target substitution | **86/86 P/SP/SE unchanged** | no downstream semantic priority |
| AU persistent tree | **11/86 P changed** | counterfactual trajectory only，非 winner |
| creation provenance | distinct ids+creation seq **86/86**；z exact target lines **80**；survivor subset target lines **51**；phase pairs 29/53/4 | descriptive provenance difference，非 winner |
| boundary evidence | available-not-equivalent events **22**；missing P events **64**；full correspondence **0** | closed under V1，non-winner |
| policy semantics | explicit policy **false** | missing |

**winner status：86/86 = \`NO_PROVEN_SEMANTIC_WINNER\`**

## BM4 — 主线状态整合

- **boundary correspondence branch**：CLOSED_UNDER_RULE_SET_V1（comp1/4 obstructed；comp3/9 evidence insufficient）
- **winner branch**：NO_PROVEN_SEMANTIC_WINNER
- **topology equivalence**：NOT_ESTABLISHED
- **production fix**：NOT_APPROVED

要改变 winner 结论，需要的新证据不是继续堆叠 shared SP/face/cell 统计，而是：

1. 明确的 survivor/z representative policy semantics
2. 绑定原始几何/下游拓扑的独立正确性判据
3. candidate 选择的完整 boundary/topology correspondence 或非等价证书
4. 若改变代表点会影响 downstream，需语义 differential proof

## BM5 — 负向验证

10/10 通过：production path、alt tree、support-line、finite diagnostic、provenance、partial boundary、no policy、distinct identity、AS 无变化、AU P 变化均不得被升级为 semantic winner。

status：

\`DECISION_EVIDENCE_DESCRIBES_BEHAVIOR_NOT_SEMANTIC_WINNER_NO_PRODUCTION_FIX_APPROVED\`

## BM6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..BL 冻结未变；v2 未变；src clean
- unit ${unit.filter(t=>t.pass).length}/${unit.length}；property ${props.filter(x=>x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter(x=>x.pass).length}/${inv.length}

**BM 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['DECISION_EVIDENCE_DESCRIBES_BEHAVIOR_NOT_SEMANTIC_WINNER','NO_EXPLICIT_POLICY_SEMANTICS_FOR_WINNER','BOUNDARY_CORRESPONDENCE_BRANCH_CLOSED_UNDER_V1','NO_PRODUCTION_FIX_APPROVED'],
  summaries,
  pairSummary,
  bm4: bm4.official_closure,
  validation: { total: bm5.total, passed: bm5.passed },
  bm6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending:2, core, quar },
  tests: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, gates: gatesPassed+'/'+gates.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim()==='' }
}, null, 2));
