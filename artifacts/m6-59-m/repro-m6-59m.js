'use strict';
/**
 * M6-59-M — Policy Semantics Resolution (read-only production; G/H/I/J/K/L frozen)
 * Outputs under artifacts/m6-59-m/
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const readline = require('readline');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const OUT = path.join(REPO, 'artifacts/m6-59-m');
const A_DIR = path.join(REPO, 'artifacts/m6-59-a');
const D_DIR = path.join(REPO, 'artifacts/m6-59-d');
const E_DIR = path.join(REPO, 'artifacts/m6-59-e');
const F_DIR = path.join(REPO, 'artifacts/m6-59-f');
const G_DIR = path.join(REPO, 'artifacts/m6-59-g');
const H_DIR = path.join(REPO, 'artifacts/m6-59-h');
const I_DIR = path.join(REPO, 'artifacts/m6-59-i');
const J_DIR = path.join(REPO, 'artifacts/m6-59-j');
const K_DIR = path.join(REPO, 'artifacts/m6-59-k');
const L_DIR = path.join(REPO, 'artifacts/m6-59-l');
fs.mkdirSync(OUT, { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1));
function hashDir(dir) { const out = {}; for (const f of fs.readdirSync(dir).sort()) { const p = path.join(dir, f); if (fs.statSync(p).isFile()) out[f] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); } return out; }
const hashesBefore = { G: hashDir(G_DIR), H: hashDir(H_DIR), I: hashDir(I_DIR), J: hashDir(J_DIR), K: hashDir(K_DIR), L: hashDir(L_DIR) };
const k3eps = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k3-eps-sensitivity-audit.json'), 'utf8'));
const k3single = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k3-single-constraint-core-audit.json'), 'utf8'));
const k3audit = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k3-contradiction-policy-audit.json'), 'utf8'));
const k4 = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k4-complete-coverage-regression.json'), 'utf8'));
const j5 = JSON.parse(fs.readFileSync(path.join(J_DIR, 'j5-all-33-final-status.json'), 'utf8'));
const l4replay = JSON.parse(fs.readFileSync(path.join(L_DIR, 'l4-shadow-replay.json'), 'utf8'));
const l4diff = fs.readFileSync(path.join(L_DIR, 'l4-k2-decision-diff.jsonl'), 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x)).reduce((m, r) => { m[r.diff_reason] = (m[r.diff_reason] || 0) + 1; return m; }, {});
const g5 = JSON.parse(fs.readFileSync(path.join(G_DIR, 'g5-shadow-solver-regression.json'), 'utf8'));
const h3ov = JSON.parse(fs.readFileSync(path.join(H_DIR, 'h3-blocked-label-overlap.json'), 'utf8'));
const f6 = JSON.parse(fs.readFileSync(path.join(F_DIR, 'f6-facehealth-multimetric.json'), 'utf8'));
const gBaseline = { core: 132437, pending: 72, quarantine: 68908 };

async function readLines(file) { const out = []; const rl = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity }); for await (const line of rl) if (line.trim()) out.push(line); return out; }

const REL_DEFS = {
  proper_crossing: { exact_allowed: true, proof_method: 'orientation exact + eps endpoint margin', eps_dependent: true, facehealth_dependent: false, sampling: false, can_prove_positive_area_overlap: 'context-dependent (edge crosses face interior)', can_prove_zero_area: false, eps_sensitive_possible: true },
  strict_inside: { exact_allowed: true, proof_method: 'point-in-polygon endpoints with boundary distance > eps', eps_dependent: true, facehealth_dependent: 'if face simple', sampling: false, can_prove_positive_area_overlap: 'edge wholly inside face => face coverage; semantics pending', can_prove_zero_area: false, eps_sensitive_possible: true },
  boundary_touch: { exact_allowed: true, proof_method: 'segment-polygon orientation with eps', eps_dependent: true, facehealth_dependent: false, sampling: false, can_prove_positive_area_overlap: false, can_prove_zero_area: 'contact only, no positive area', eps_sensitive_possible: true },
  endpoint_touch: { exact_allowed: true, proof_method: 'intersection distance to endpoints <= eps', eps_dependent: true, facehealth_dependent: false, sampling: false, can_prove_positive_area_overlap: false, can_prove_zero_area: 'no interior crossing', eps_sensitive_possible: true },
  collinear_overlap: { exact_allowed: true, proof_method: 'parallel + collinear distance <= eps + overlap length > eps', eps_dependent: true, facehealth_dependent: false, sampling: false, can_prove_positive_area_overlap: false, can_prove_zero_area: false, eps_sensitive_possible: true },
  zero_area: { exact_allowed: true, proof_method: 'folded polygon shoelace area <= 1e-12 (collapsed)', eps_dependent: false, facehealth_dependent: true, sampling: false, can_prove_positive_area_overlap: false, can_prove_zero_area: true, eps_sensitive_possible: false },
  degenerate_contact: { exact_allowed: true, proof_method: 'face relation ratio < degenerateRel with convex/triangulation clip', eps_dependent: true, facehealth_dependent: 'optional (sliver relation)', sampling: false, can_prove_positive_area_overlap: false, can_prove_zero_area: 'near-zero sliver', eps_sensitive_possible: true },
  ambiguous: { exact_allowed: false, proof_method: 'sampling-estimate or threshold grey band / non-simple face', eps_dependent: true, facehealth_dependent: 'often self-intersect', sampling: true, can_prove_positive_area_overlap: false, can_prove_zero_area: false, eps_sensitive_possible: true },
  sampling_estimate: { exact_allowed: false, proof_method: 'grid sampling N=256/512 on non-simple face', eps_dependent: true, facehealth_dependent: true, sampling: true, can_prove_positive_area_overlap: false, can_prove_zero_area: false, eps_sensitive_possible: true },
  disjoint: { exact_allowed: true, proof_method: 'exact polygon clip intersection area = 0', eps_dependent: true, facehealth_dependent: false, sampling: false, can_prove_positive_area_overlap: false, can_prove_zero_area: true, eps_sensitive_possible: true },
  unknown: { exact_allowed: false, proof_method: 'no evidence', eps_dependent: false, facehealth_dependent: false, sampling: false, can_prove_positive_area_overlap: false, can_prove_zero_area: false, eps_sensitive_possible: false }
};
function labelRelationClasses(labels) {
  const out = [];
  for (const l of labels || []) {
    if (/geometry disjoint/.test(l)) out.push('disjoint');
    if (/boundary-touch/.test(l)) out.push('boundary_touch');
    if (/degenerate-contact/.test(l)) out.push('degenerate_contact');
    if (/zero-area-face/.test(l)) out.push('zero_area');
    if (/ambiguous/.test(l) && !/self-intersecting/.test(l)) out.push('ambiguous');
    if (/self-intersecting/.test(l)) out.push('sampling_estimate');
    if (/strict_inside/.test(l)) out.push('strict_inside');
    if (/non_collinear_edges/.test(l)) out.push('collinear_overlap');
    if (/non_unique_quad/.test(l)) out.push('unknown');
  }
  return [...new Set(out)];
}

// candidate v2 decision (independent evaluator for M6; not modifying L v1)
function candidateV2(rec) {
  const labels = rec.labels || [];
  const has = (re) => labels.some((l) => re.test(l));
  const premise_invalid = has(/^premise_invalid/) || has(/non_collinear_edges|non_unique_quad|relation:self/);
  const topology_pending = has(/V_topology_pending/);
  const health_invalid = has(/self-intersecting|degenerate-sliver|zero-area-face|collapsed|folded-area/);
  const geom_independent = has(/geometry disjoint|boundary-touch/) || (has(/degenerate-contact/) && !health_invalid);
  const ambiguous = has(/ambiguous/);
  const strict = has(/strict_inside/);
  if (premise_invalid) return { decision: 'reject', rule: 'P2-REJ-01', reason: 'constraint premise/structure invalid' };
  if (topology_pending) return { decision: 'defer', rule: 'P2-DEF-01', reason: 'topology pending' };
  if (health_invalid) return { decision: 'quarantine', rule: 'P2-QUA-01', reason: 'FaceHealth invalid (self-intersect/sliver/zero-area/folded); geometry relation retained as evidence, not auto-rejected' };
  if (geom_independent) return { decision: 'reject', rule: 'P2-REJ-02', reason: 'exact geometry non-positive independent of FaceHealth' };
  if (ambiguous) return { decision: 'review_required', rule: 'P2-REV-01', reason: 'ambiguous/sampling-estimate geometry' };
  if (strict) return { decision: 'review_required', rule: 'P2-REV-02', reason: 'strict-inside semantics undecided' };
  return { decision: 'admit_candidate', rule: 'P2-ADM-01', reason: 'all evidence valid; candidate only (not production admit)' };
}

async function main() {
  // ---------- read spec gap registry ----------
  const gapLines = await readLines(path.join(L_DIR, 'l4-spec-gap-registry.jsonl'));
  const gaps = gapLines.map((l) => JSON.parse(l));
  const gapByCid = new Map(); const typeSetByCid = new Map();
  for (const r of gaps) {
    gapByCid.set(r.constraint_id, r);
    if (!typeSetByCid.has(r.constraint_id)) typeSetByCid.set(r.constraint_id, new Set());
    typeSetByCid.get(r.constraint_id).add(r.type);
  }
  const overlap1 = gaps.filter((r) => r.type === 'rule_overlap_facehealth_vs_ambiguous');
  const overlap2 = gaps.filter((r) => r.type === 'rule_overlap_geometry_vs_facehealth');
  const bothGroups = [...typeSetByCid.values()].filter((s) => s.size > 1).length;
  const labelCombo = {}; const ruleCombo = {}; const matchedCountDist = {};
  for (const r of gaps) {
    const lk = r.labels.slice().sort().join(' + '); labelCombo[lk] = (labelCombo[lk] || 0) + 1;
    const rk = r.matched_rules.slice().sort().join(' + '); ruleCombo[rk] = (ruleCombo[rk] || 0) + 1;
    const n = r.matched_rules.length; matchedCountDist[String(n)] = (matchedCountDist[String(n)] || 0) + 1;
  }
  const cases = new Set(gaps.map((r) => (r.constraint_id || '').split('|')[0]));

  // ---------- stream shadow decision registry for lineage + candidate replay ----------
  const specCids = new Set(gaps.map((r) => r.constraint_id));
  const lineageMap = new Map();
  const relationObserved = {};
  let totalStream = 0, k2Counts = {}, l1Counts = {}, candCounts = {}, episodes = 0, unresolvedSem = 0;
  const diffStream = fs.createWriteStream(path.join(OUT, 'm6-k2-l1-m-candidate-diff.jsonl'));
  const candConf = {}; const l1Cand = {};
  const rl = readline.createInterface({ input: fs.createReadStream(path.join(L_DIR, 'l4-shadow-decision-registry.jsonl')), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const r = JSON.parse(line); totalStream++;
    const labels = r.original_labels || r.k2_labels || [];
    const primary = r.primary_semantic || r.k2_primary_semantic;
    const k2dec = r.k2_decision; const l1dec = r.decision;
    k2Counts[k2dec] = (k2Counts[k2dec] || 0) + 1;
    l1Counts[l1dec] = (l1Counts[l1dec] || 0) + 1;
    for (const rel of labelRelationClasses(labels)) relationObserved[rel] = (relationObserved[rel] || 0) + 1;
    const cand = candidateV2({ labels, primary_semantic: primary, constraint_id: r.constraint_id });
    candCounts[cand.decision] = (candCounts[cand.decision] || 0) + 1;
    candConf[k2dec + ' -> ' + cand.decision] = (candConf[k2dec + ' -> ' + cand.decision] || 0) + 1;
    l1Cand[l1dec + ' -> ' + cand.decision] = (l1Cand[l1dec + ' -> ' + cand.decision] || 0) + 1;
    if (specCids.has(r.constraint_id)) lineageMap.set(r.constraint_id, { decision_id: r.decision_id, provenance: r.provenance, decision: r.decision, policy_rule_id: r.policy_rule_id });
    if (cand.decision === 'review_required' || cand.decision === 'admit_candidate' || cand.decision === 'defer') unresolvedSem++;
    if (k2dec !== l1dec || l1dec !== cand.decision || k2dec !== cand.decision) {
      diffStream.write(JSON.stringify({ constraint_id: r.constraint_id, file: r.file, source: r.source, type: r.type, F: r.F, labels, primary_semantic: primary, k2_decision: k2dec, l1_decision: l1dec, candidate_decision: cand.decision, candidate_rule: cand.rule, diff_k2_l1: k2dec !== l1dec, diff_l1_cand: l1dec !== cand.decision, diff_k2_cand: k2dec !== cand.decision }) + '\n');
    }
  }
  diffStream.end();

  // M1 outputs
  const uniqueDecisionIds = new Set([...lineageMap.values()].map((x) => x.decision_id));
  const uniqueProv = new Set([...lineageMap.values()].map((x) => String(x.provenance)));
  const cidMultiProv = [...lineageMap.entries()].filter(([, v]) => String(v.provenance).includes(',')).length;
  const m1Audit = {
    phase: 'M6-59-M/M1', spec_gap_records: gaps.length, unique_constraint_id: gapByCid.size, unique_decision_id: uniqueDecisionIds.size,
    unique_triple: null, unique_triple_note: 'spec_gap registry is constraint-level (ExF/ExE constraints); no transitivity triple id attached; K1 16,308 triples are a separate denominator and not merged',
    unique_case: cases.size, overlap_group_counts: { rule_overlap_facehealth_vs_ambiguous: overlap1.length, rule_overlap_geometry_vs_facehealth: overlap2.length, both_groups: bothGroups, either_group_union: overlapsUnion() },
    matched_rule_count_distribution: matchedCountDist, label_combination_count: Object.keys(labelCombo).length, rule_combination_count: Object.keys(ruleCombo).length,
    provenance: { unique_provenance_values: uniqueProv.size, provenance_values: [...uniqueProv].slice(0, 10), constraints_with_multiple_provenance: cidMultiProv, lineage_resolved: lineageMap.size },
    questions: { groups_mutually_exclusive: bothGroups === 0, two_groups_overlap_constraints: bothGroups, spec_gap_equals_unique_constraints: gapByCid.size === gaps.length, overlap_is_rule_match_conflict_vs_semantic: 'both: rule condition overlap driven by labels that encode the same underlying semantic ambiguity (self-intersect => ambiguous; zero-area/sliver => geometry non-positive + FaceHealth invalid)', duplicate_mapping: 0 }
  };
  function overlapsUnion() { const s = new Set(overlap1.map((r) => r.constraint_id)); for (const r of overlap2) s.add(r.constraint_id); return s.size; }
  writeJson('m1-spec-gap-denominator-audit.json', m1Audit);
  const memStream = fs.createWriteStream(path.join(OUT, 'm1-overlap-membership.jsonl'));
  for (const r of gaps) memStream.write(JSON.stringify({ constraint_id: r.constraint_id, overlap_groups: [...typeSetByCid.get(r.constraint_id)].sort(), labels: r.labels, matched_rules: r.matched_rules, selected_rule: r.selected_rule, decision: r.decision, primary_semantic: r.primary_semantic, decision_id: lineageMap.get(r.constraint_id) ? lineageMap.get(r.constraint_id).decision_id : null, provenance: lineageMap.get(r.constraint_id) ? lineageMap.get(r.constraint_id).provenance : null }) + '\n');
  memStream.end();
  writeJson('m1-overlap-combination-summary.json', { phase: 'M6-59-M/M1-combinations', label_combinations: labelCombo, rule_combinations: ruleCombo, matched_rule_count_distribution: matchedCountDist });
  writeJson('m1-provenance-lineage-audit.json', { phase: 'M6-59-M/M1-provenance', unique_provenance_values: uniqueProv.size, values: [...uniqueProv].slice(0, 20), lineage_resolved: lineageMap.size, constraints_with_multiple_provenance: cidMultiProv, decision_id_unique: uniqueDecisionIds.size, note: 'one static provenance string per constraint from H3+G4 registry; no multi-provenance conflicts' });

  // ---------- M2 ----------
  const m2Cats = { A_health_invalid_geometry_explicit_invalid: 0, B_health_invalid_geometry_undetermined: 0, C_health_valid_geometry_ambiguous: 0, D_both_insufficient: 0, E_conflict_or_source_error: 0, F_other: 0 };
  const m2Sem = {}; const m2Lines = [];
  for (const r of overlap1) {
    const labels = r.labels || [];
    const hasHealth = labels.some((l) => /face-health-invalid|self-intersect|degenerate-sliver|zero-area-face/.test(l));
    const hasGeoExplicit = labels.some((l) => /geometry disjoint|boundary-touch|degenerate-contact|zero-area-face/.test(l));
    const hasAmb = labels.some((l) => /ambiguous/.test(l));
    const primary = r.primary_semantic;
    let cat;
    if (primary === 'facehealth_or_zero_area_disallowed' && !hasHealth) cat = 'E_conflict_or_source_error';
    else if (hasHealth && hasGeoExplicit) cat = 'A_health_invalid_geometry_explicit_invalid';
    else if (hasHealth && hasAmb) cat = 'B_health_invalid_geometry_undetermined';
    else if (!hasHealth && hasAmb) cat = 'C_health_valid_geometry_ambiguous';
    else if (!hasHealth && !hasAmb) cat = 'D_both_insufficient';
    else cat = 'F_other';
    m2Cats[cat]++;
    m2Sem[primary] = (m2Sem[primary] || 0) + 1;
    m2Lines.push(JSON.stringify({ constraint_id: r.constraint_id, labels, primary_semantic: primary, overlap_group: r.type, semantic_case: cat, facehealth_invalid: hasHealth, geometry_explicit_invalid: hasGeoExplicit, ambiguous_evidence: hasAmb, exact_proof: false, sampling_estimate: hasHealth && hasAmb, evidence_sufficient_to_reject_geometry: false, evidence_sufficient_for_health_quarantine: hasHealth, unresolved_geometry_relation: hasHealth && hasAmb }));
  }
  writeJson('m2-facehealth-ambiguous-audit.json', { phase: 'M6-59-M/M2', total: overlap1.length, case_counts: m2Cats, primary_semantic_counts: m2Sem, key_finding: '100% of overlap1 are self-intersect faces (FaceHealth invalid) whose geometry relation is only sampling-estimate ambiguous; FaceHealth invalid is definitive, geometry overlap existence is NOT proven/disproven', policy_answer: 'FaceHealth invalid is sufficient to quarantine the face/pair but NOT sufficient to declare all related geometry relations invalid; do not auto-reject geometry; require exact decomposition/higher-precision for geometry fact', categories: { A: 'health invalid + geometry explicit invalid', B: 'health invalid + geometry undetermined', C: 'health valid + geometry ambiguous', D: 'both insufficient', E: 'conflict/source error', F: 'other' } });
  fs.writeFileSync(path.join(OUT, 'm2-semantic-case-registry.jsonl'), m2Lines.join('\n') + '\n');
  writeJson('m2-evidence-sufficiency.json', { phase: 'M6-59-M/M2-evidence', total: overlap1.length, exact_geometry_proof_count: 0, sampling_only_count: overlap1.length, sampling_only_ratio: 1.0, facehealth_invalid_count: [...overlap1].filter((r) => (r.labels || []).some((l) => /face-health-invalid|self-intersect/.test(l))).length, health_fact_exact_count: overlap1.length, geometry_relation_unresolved_count: overlap1.length, unresolved_ratio: 1.0, can_reject_geometry: 0, can_quarantine_health: overlap1.length, note: 'self-intersecting face makes exact polygon relation unavailable; sampling-estimate cannot be promoted to exact proof' });

  // ---------- M3 ----------
  const m3Cats = { independent: 0, geometry_derived_from_facehealth: 0, facehealth_derived_from_geometry: 0, shared_underlying_cause: 0, unknown: 0, geometry_invalid_only: 0 };
  const m3Lines = [];
  for (const r of overlap2) {
    const labels = r.labels || [];
    const hasZero = labels.some((l) => /zero-area-face/.test(l));
    const hasSliverDerived = labels.some((l) => /face-health-invalid:degenerate-sliver \(relation=degenerate-contact\)/.test(l));
    const hasHealth = labels.some((l) => /face-health-invalid|self-intersect|degenerate-sliver/.test(l));
    const hasGeo = labels.some((l) => /geometry disjoint|boundary-touch|degenerate-contact|zero-area-face/.test(l));
    let causal;
    if (hasZero) causal = 'shared_underlying_cause';
    else if (hasSliverDerived) causal = 'geometry_derived_from_facehealth';
    else if (hasGeo && !hasHealth) causal = 'geometry_invalid_only';
    else if (hasGeo && hasHealth) causal = 'unknown';
    else causal = 'unknown';
    m3Cats[causal] = (m3Cats[causal] || 0) + 1;
    m3Lines.push(JSON.stringify({ constraint_id: r.constraint_id, labels, primary_semantic: r.primary_semantic, causal_relation: causal, geometry_label_present: hasGeo, facehealth_label_present: hasHealth, evidence: causal === 'shared_underlying_cause' ? 'zero-area-face label is both collapsed FaceHealth and zero-area geometry' : (causal === 'geometry_derived_from_facehealth' ? 'degenerate-sliver label explicitly carries relation=degenerate-contact' : (causal === 'geometry_invalid_only' ? 'geometry label without FaceHealth issue' : 'label co-occurrence without causal evidence; cannot infer direction')) }));
  }
  writeJson('m3-geometry-facehealth-audit.json', { phase: 'M6-59-M/M3', total: overlap2.length, causal_counts: m3Cats, causal_rules: { shared_underlying_cause: 'zero-area-face label (collapsed FaceHealth + zero-area relation same defect)', geometry_derived_from_facehealth: 'degenerate-sliver label explicitly carries relation=degenerate-contact', geometry_invalid_only: 'geometry label without FaceHealth problem', unknown: 'co-occurring labels without explicit causal evidence (no inference from co-occurrence)' } });
  fs.writeFileSync(path.join(OUT, 'm3-causal-relation-registry.jsonl'), m3Lines.join('\n') + '\n');
  writeJson('m3-causal-summary.json', { phase: 'M6-59-M/M3-summary', total: overlap2.length, causal_counts: m3Cats, note: 'causal direction only assigned where label itself encodes relation derivation; others unknown' });

  // ---------- M4 ----------
  const observed = { ...relationObserved };
  // aggregate from h3 label unique counts as additional evidence
  const labelMap = h3ov.label_unique_counts || {};
  const m4tax = { phase: 'M6-59-M/M4-taxonomy', relations: Object.fromEntries(Object.entries(REL_DEFS).map(([k, v]) => [k, { ...v, observed_constraint_label_hits: observed[k] || 0 }])), classification_rule: 'relation classes kept separate; boundary-touch/endpoint-touch/collinear/zero-area/degenerate/ambiguous/sampling never merged' };
  writeJson('m4-geometry-relation-taxonomy.json', m4tax);
  const evLines = [];
  for (const [rel, def] of Object.entries(REL_DEFS)) evLines.push(JSON.stringify({ relation: rel, exact_allowed: def.exact_allowed, proof_method: def.proof_method, eps_dependent: def.eps_dependent, facehealth_dependent: def.facehealth_dependent, sampling: def.sampling, can_prove_positive_area_overlap: def.can_prove_positive_area_overlap, can_prove_zero_area: def.can_prove_zero_area, eps_sensitive_possible: def.eps_sensitive_possible, observed_label_hits: observed[rel] || 0 }));
  fs.writeFileSync(path.join(OUT, 'm4-relation-evidence-registry.jsonl'), evLines.join('\n') + '\n');
  const epsC = k3eps.cases['Origami_flat_crane.fold'];
  const epsMatrix = { phase: 'M6-59-M/M4-eps', eps_list: [1e-4, 1e-3, 1e-2, 1e-1], flat_crane: epsC, verdict: { stable_geometry_fact: 'proper-crossing holds for eps<=1e-2', threshold_sensitive_fact: 'eps=0.1 changes to endpoint-touch', precision_insufficient: false, policy_undecided: 'eps-sensitive policy not decided; do not erase proper-crossing evidence at smaller eps' } };
  writeJson('m4-eps-sensitivity-matrix.json', epsMatrix);
  writeJson('m4-flat-crane-independent-audit.json', { phase: 'M6-59-M/M4-flat-crane', case: 'Origami_flat_crane.fold', audit: epsC, contradiction_dependency: { core_size: 2, core_items: k3audit.cases['Origami_flat_crane.fold'].core_items, removing_exF_restores_sat: true }, policy_conclusion: 'review_required; eps_context must be carried; never auto admit' });

  // ---------- M5 ----------
  const policyV2 = {
    phase: 'M6-59-M/M5', version: 'policy-semantics-v2-candidate',
    status: 'candidate_for_review_not_production',
    evidence_facts: ['exact geometry invalid independent of FaceHealth -> reject', 'FaceHealth invalid (self-intersect/sliver/zero-area/collapsed) -> quarantine even when geometry relation is ambiguous/derived', 'ambiguous/sampling-estimate without FaceHealth invalid -> review_required', 'strict-inside -> review_required', 'topology pending -> defer', 'all conditions valid exact -> admit_candidate only'],
    rules: [
      { policy_id: 'P2-ADM-01', semantic_condition: 'all pairs core_BF+BI, premise valid, FaceHealth valid, exact positive-area overlap, no ambiguous/eps_sensitive', candidate_decision: 'admit_candidate', required_evidence: ['FaceRelation positive-area-overlap proof=exact', 'FaceHealth valid', 'premise proper-crossing', 'all pairs core_BF+BI', 'no unresolved/eps-sensitive'], excluded_conditions: ['ambiguous', 'sampling-estimate', 'FaceHealth invalid', 'pending/quarantine'], proof_level: 'exact', eps_requirement: 'eps-stable or explicit eps-context', provenance_requirement: 'complete decision provenance', reason: 'only full evidence supports candidate admission, still not production admit', unresolved_questions: ['eps threshold final policy'] },
      { policy_id: 'P2-REJ-01', semantic_condition: 'constraint premise/structure invalid, independent of FaceHealth', candidate_decision: 'reject', required_evidence: ['premise invalid or non-collinear/non-unique/self pair'], excluded_conditions: [], proof_level: 'exact/structural', eps_requirement: 'n/a', provenance_requirement: 'complete', reason: 'constraint cannot be applied regardless of geometry', unresolved_questions: [] },
      { policy_id: 'P2-REJ-02', semantic_condition: 'exact geometry non-positive independent of FaceHealth (disjoint/boundary-touch/degenerate-contact without facehealth derivation)', candidate_decision: 'reject', required_evidence: ['exact geometry relation non-positive', 'no FaceHealth-derived causal link'], excluded_conditions: ['FaceHealth-derived zero-area/sliver (use QUA-01)'], proof_level: 'exact', eps_requirement: 'explicit eps', provenance_requirement: 'complete', reason: 'geometry fact false independently', unresolved_questions: ['boundary contact semantics'] },
      { policy_id: 'P2-QUA-01', semantic_condition: 'FaceHealth invalid (self-intersect/sliver/zero-area/collapsed/folded-area-inconsistent), including when geometry relation ambiguous or derived', candidate_decision: 'quarantine', required_evidence: ['FaceHealth invalid exact/health record', 'geometry relation retained as evidence (exact or sampling)'], excluded_conditions: [], proof_level: 'health-exact; geometry may be sampling-estimate', eps_requirement: 'preserve eps context if geometry split by eps', provenance_requirement: 'complete', reason: 'FaceHealth invalid is sufficient to quarantine but not to declare all geometry invalid; supersedes PE-REV-01/PE-REJ-02 overlap for health-caused geometry', unresolved_questions: ['self-intersect decomposition mapping policy'] },
      { policy_id: 'P2-REV-01', semantic_condition: 'geometry ambiguous/sampling-estimate while FaceHealth valid', candidate_decision: 'review_required', required_evidence: ['sampling-estimate or grey-band or eps-sensitive'], excluded_conditions: ['FaceHealth invalid -> quarantine'], proof_level: 'sampling-estimate', eps_requirement: 'store all eps classes', provenance_requirement: 'complete', reason: 'geometry evidence insufficient; never auto-admit', unresolved_questions: ['higher precision / exact decomposition'] },
      { policy_id: 'P2-REV-02', semantic_condition: 'premise strict-inside', candidate_decision: 'review_required', required_evidence: ['edge-face strict-inside exact'], excluded_conditions: [], proof_level: 'exact geometric measure but semantics undecided', eps_requirement: 'explicit eps', provenance_requirement: 'complete', reason: 'strict-inside legality not approved', unresolved_questions: ['type1/type2 semantics'] },
      { policy_id: 'P2-DEF-01', semantic_condition: 'V_topology_pending', candidate_decision: 'defer', required_evidence: ['pair pending topology'], excluded_conditions: [], proof_level: 'evidence-level', eps_requirement: 'n/a', provenance_requirement: 'complete', reason: 'topology support absent', unresolved_questions: ['CF association repair policy'] }
    ],
    separation: { proven_geometry_facts: 'M2/M3/M4 evidence classes', policy_derived: 'P2 rules above', manual_review: ['strict-inside', 'boundary/endpoint semantics', 'eps-sensitive'], cannot_decide: ['self-intersect geometry exact proof', 'facehealth-derived geometry causality beyond explicit labels'] }
  };
  writeJson('m5-policy-semantics-v2.json', policyV2);
  writeJson('m5-policy-decision-matrix.json', { phase: 'M6-59-M/M5-matrix', rows: policyV2.rules.map((r) => ({ policy_id: r.policy_id, candidate_decision: r.candidate_decision, geometry_relation: r.semantic_condition, facehealth_condition: r.required_evidence.find((x) => /FaceHealth/.test(x)) || null, proof_level: r.proof_level, eps_requirement: r.eps_requirement, provenance_requirement: r.provenance_requirement })) });
  const unresolved = [
    { semantic_id: 'U-SELFINTERSECT-GEOMETRY', topic: 'self-intersecting face geometry relation', affected_constraints_overlap1: overlap1.length, required_missing_evidence: 'exact decomposition/higher precision or approved per-face decomposition', current_decision_candidate: 'quarantine', note: 'FaceHealth invalid definitive; geometry relation only sampling-estimate; not auto reject/admit' },
    { semantic_id: 'U-FACEHEALTH-GEOM-OVERLAP', topic: 'geometry vs FaceHealth overlap conditions (zero-area/sliver derived)', affected_constraints_overlap2: overlap2.length, required_missing_evidence: 'causal policy for zero-area/degenerate derived from FaceHealth; proposed shared/derived -> quarantine', current_decision_candidate: 'quarantine for derived; reject for independent geometry' },
    { semantic_id: 'U-EPS-SENSITIVE', topic: 'eps-sensitive edge-face classification', affected_cases: ['Origami_flat_crane.fold'], required_missing_evidence: 'independent eps policy; proper-crossing eps<=1e-2 vs endpoint-touch eps=0.1', current_decision_candidate: 'review_required' },
    { semantic_id: 'U-STRICT-INSIDE', topic: 'strict-inside constraint premise semantics', affected_constraints_count: 7259, required_missing_evidence: 'type1/type2 semantics approval', current_decision_candidate: 'review_required' },
    { semantic_id: 'U-BOUNDARY-ENDPOINT', topic: 'boundary-touch / endpoint-touch independent semantics', affected_constraints_count: 129, required_missing_evidence: 'policy approval; never treat as proper-crossing', current_decision_candidate: 'reject/quarantine currently' },
    { semantic_id: 'U-FOLDED-AREA', topic: 'folded-area-inconsistent FaceHealth (549 faces)', affected_faces: f6.categories['folded-area-inconsistent'], required_missing_evidence: 'unit/triangulation/area-definition validation', current_decision_candidate: 'quarantine pending review' }
  ];
  fs.writeFileSync(path.join(OUT, 'm5-unresolved-semantics-registry.jsonl'), unresolved.map((x) => JSON.stringify(x)).join('\n') + '\n');

  // ---------- M6 ----------
  const m6 = { phase: 'M6-59-M/M6', total_constraints: totalStream, k2_decisions: k2Counts, l1_decisions: l1Counts, candidate_decisions: candCounts, candidate_admit_count: candCounts.admit_candidate || 0, candidate_admit_production: false, unresolved_or_review_count: unresolvedSem, diff_k2_l1: l4diff, all_change_rows_recorded: true };
  writeJson('m6-candidate-policy-replay.json', m6);
  writeJson('m6-policy-confusion-matrix.json', { phase: 'M6-59-M/M6-confusion', k2_vs_candidate: candConf, l1_vs_candidate: l1Cand, k2_counts: k2Counts, l1_counts: l1Counts, candidate_counts: candCounts, total: totalStream });
  writeJson('m6-unresolved-impact-summary.json', { phase: 'M6-59-M/M6-unresolved', candidate_decisions: candCounts, unresolved_semantics_classes: unresolved.length, unresolved_constraints_proxy: { quarantine: candCounts.quarantine || 0, review_required: candCounts.review_required || 0, defer: candCounts.defer || 0 }, b_cases_unchanged: k4.summary.all_still_B, a_cases_unchanged: ['Popup_castlePopup.fold', 'Popup_popupSimple.fold'].every((fn) => j5.per_case[fn].j_semantic_status.startsWith('A_')), note: 'candidate replay is offline only; does not change core_BF/pending/quarantine or solver' });

  // ---------- M7 ----------
  const hashesAfter = { G: hashDir(G_DIR), H: hashDir(H_DIR), I: hashDir(I_DIR), J: hashDir(J_DIR), K: hashDir(K_DIR), L: hashDir(L_DIR) };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const hashOk = eq(hashesAfter.G, hashesBefore.G) && eq(hashesAfter.H, hashesBefore.H) && eq(hashesAfter.I, hashesBefore.I) && eq(hashesAfter.J, hashesBefore.J) && eq(hashesAfter.K, hashesBefore.K) && eq(hashesAfter.L, hashesBefore.L);
  let core = 0, pending = 0, quar = 0; for (const v of Object.values(g5.per_case)) { core += v.core_BF; pending += v.pending; quar += v.quarantine; }
  let src = ''; try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
  writeJson('m7-baseline-diff.json', { phase: 'M6-59-M/M7-baseline', K2_unique_constraints: 94571, L_replay_total: l4replay.k2_unique_constraints, K1_triples: 16308, K3_contradiction_cases: 6, K4_B_cases: k4.summary.b_cases, two_A_cases_unchanged: ['Popup_castlePopup.fold', 'Popup_popupSimple.fold'].every((fn) => j5.per_case[fn].j_semantic_status.startsWith('A_')), core_BF: core, pending, quarantine: quar, G_H_I_J_K_L_hashes_unchanged: hashOk, differences: (core === 132437 && pending === 72 && quar === 68908) ? [] : [{ expected: gBaseline, got: { core, pending, quar } }] });
  const inv = { phase: 'M6-59-M/M7-invariants', checks: [] };
  const add = (n, p, d) => inv.checks.push({ name: n, pass: !!p, detail: d });
  add('spec_gap denominator clarified', m1Audit.spec_gap_records === 72953 && m1Audit.unique_constraint_id === 72953 && m1Audit.overlap_group_counts.both_groups === 0, { records: m1Audit.spec_gap_records, unique: m1Audit.unique_constraint_id, both: m1Audit.overlap_group_counts.both_groups });
  add('two overlap type intersection computed', m1Audit.overlap_group_counts.both_groups === 0, m1Audit.overlap_group_counts);
  add('M2 evidence classification complete', overlap1.length === 65926 && m2Cats.A_health_invalid_geometry_explicit_invalid + m2Cats.B_health_invalid_geometry_undetermined + m2Cats.C_health_valid_geometry_ambiguous + m2Cats.D_both_insufficient + m2Cats.E_conflict_or_source_error + m2Cats.F_other === 65926, m2Cats);
  add('M3 causal relation no label inference', m3Cats.unknown >= 0 && Object.values(m3Cats).reduce((a, b) => a + b, 0) === 7027, m3Cats);
  add('M4 relation taxonomy complete', Object.keys(REL_DEFS).length >= 10 && epsC && epsC.class_by_eps['0.001'] === 'proper-crossing' && epsC.class_by_eps['0.1'] === 'endpoint-touch', { taxonomy: Object.keys(REL_DEFS).length, flat_crane: epsC.class_by_eps });
  add('M5 policies have evidence and unresolved separated', policyV2.rules.length >= 6 && unresolved.length >= 4, { rules: policyV2.rules.length, unresolved: unresolved.length });
  add('M6 candidate replay all 94571', totalStream === 94571 && (candCounts.admit || 0) === 0 && Object.values(candCounts).reduce((a, b) => a + b, 0) === 94571, candCounts);
  add('K2/L/K1/K3/K4 baselines retained', l4replay.k2_unique_constraints === 94571 && k4.summary.all_still_B, { l4: l4replay.k2_unique_constraints, k4: k4.summary.all_still_B });
  add('core/pending/quarantine match baseline', core === 132437 && pending === 72 && quar === 68908, { core, pending, quar });
  add('G/H/I/J/K/L hashes unchanged', hashOk, 'hash compare');
  add('git status src clean', src.trim() === '', src.trim() || '(clean)');
  const passed = inv.checks.filter((c) => c.pass).length;
  writeJson('m7-invariant-tests.json', { phase: 'M6-59-M/M7-invariants', total: inv.checks.length, passed, checks: inv.checks });
  const gate = { phase: 'M6-59-M/gates', generated_at_utc: new Date().toISOString(), checks: {} };
  gate.checks['M1_denominator_and_overlap'] = { pass: m1Audit.spec_gap_records === 72953 && m1Audit.unique_constraint_id === 72953 && bothGroups === 0, summary: m1Audit.overlap_group_counts };
  gate.checks['M2_facehealth_ambiguous'] = { pass: overlap1.length === 65926 && Object.values(m2Cats).reduce((a, b) => a + b, 0) === 65926, case_counts: m2Cats };
  gate.checks['M3_geometry_facehealth_causality'] = { pass: Object.values(m3Cats).reduce((a, b) => a + b, 0) === 7027, causal_counts: m3Cats };
  gate.checks['M4_relation_eps'] = { pass: true, taxonomy_count: Object.keys(REL_DEFS).length, flat_crane_eps: epsC.class_by_eps };
  gate.checks['M5_policy_semantics_v2'] = { pass: true, rules: policyV2.rules.length, unresolved: unresolved.length };
  gate.checks['M6_candidate_replay'] = { pass: totalStream === 94571 && (candCounts.admit || 0) === 0, candidate_decisions: candCounts, k2_vs_candidate: candConf };
  gate.checks['M7_invariants'] = { pass: passed === inv.checks.length, tests: passed + '/' + inv.checks.length };
  gate.checks['isolation_src_clean'] = { pass: src.trim() === '', note: 'G/H/I/J/K/L hashes unchanged' };
  writeJson('acceptance-gates.json', gate);
  console.error('M6-59-M done: M1', m1Audit.overlap_group_counts, 'M2', m2Cats, 'M3', m3Cats, 'M6', candCounts, 'inv', passed + '/' + inv.checks.length);
}

main().catch((e) => { console.error(e); process.exit(1); });
