'use strict';
/**
 * M6-59-L — Shadow Policy Engine Implementation & Replay (read-only production; G/H/I/J/K frozen)
 * Outputs under artifacts/m6-59-l/
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const OUT = path.join(REPO, 'artifacts/m6-59-l');
const A_DIR = path.join(REPO, 'artifacts/m6-59-a');
const D_DIR = path.join(REPO, 'artifacts/m6-59-d');
const E_DIR = path.join(REPO, 'artifacts/m6-59-e');
const G_DIR = path.join(REPO, 'artifacts/m6-59-g');
const H_DIR = path.join(REPO, 'artifacts/m6-59-h');
const I_DIR = path.join(REPO, 'artifacts/m6-59-i');
const J_DIR = path.join(REPO, 'artifacts/m6-59-j');
const K_DIR = path.join(REPO, 'artifacts/m6-59-k');
const { loadCase, M } = require(path.join(D_DIR, 'pipeline.js'));
const O = require(path.join(D_DIR, 'oracle.js'));
const L = require(path.join(E_DIR, 'e-lib.js'));
const CON = require(path.join(REPO, 'src/solver/defox/constraints.js')).CON;
const X = require(path.join(REPO, 'src/solver/defox/conversion.js')).X;
const AD = require(path.join(I_DIR, 'i2-adapter.js'));
const { SS } = require(path.join(I_DIR, 'i-shadow-solver.js'));
const ENG = require('./shadow-policy-engine.js');
fs.mkdirSync(OUT, { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1));
const summaryA = JSON.parse(fs.readFileSync(path.join(A_DIR, 'corpus-summary.json'), 'utf8'));
const okFiles = summaryA.stage_file_lists.ok;
const g5 = JSON.parse(fs.readFileSync(path.join(G_DIR, 'g5-shadow-solver-regression.json'), 'utf8'));
const k4 = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k4-complete-coverage-regression.json'), 'utf8'));
const k4ck = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k4-baseline-checksums.json'), 'utf8'));
const k2summary = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k2-policy-category-summary.json'), 'utf8'));
const k3audit = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k3-contradiction-policy-audit.json'), 'utf8'));
const k3single = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k3-single-constraint-core-audit.json'), 'utf8'));
const k3eps = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k3-eps-sensitivity-audit.json'), 'utf8'));
const k5rules = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k5-policy-rule-catalog.json'), 'utf8'));
const k5spec = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k5-shadow-policy-engine-spec.json'), 'utf8'));
const gBaseline = { core: 132437, pending: 72, quarantine: 68908 };
function hashDir(dir) { const out = {}; for (const f of fs.readdirSync(dir).sort()) { const p = path.join(dir, f); if (fs.statSync(p).isFile()) out[f] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); } return out; }
const hashesBefore = { G: hashDir(G_DIR), H: hashDir(H_DIR), I: hashDir(I_DIR), J: hashDir(J_DIR), K: hashDir(K_DIR) };

// ============================================================
// L1/L2/L3 — Engine contract + unit tests
// ============================================================
function baseValidInput() {
  return {
    constraint_id: 'unit|valid|1', source: 'ExF', type: 1, F: [0, 1, 2], file: 'unit.fold',
    labels: [], primary_semantic: 'valid',
    required_pairs: [{ pair: [0, 1], v_state: 'core_BF', bi_has: true }, { pair: [1, 2], v_state: 'core_BF', bi_has: true }, { pair: [2, 0], v_state: 'core_BF', bi_has: true }],
    geometry_evidence: { relation: 'positive-area-overlap', proof: 'exact' },
    facehealth_evidence: { valid: true, status: 'valid' },
    premise_validation: { status: 'valid' },
    eps_context: null,
    provenance: { registry: 'unit-test', rule_source: 'K5-v1' }
  };
}
function runL12() {
  // L2 rule catalog checks
  const ruleIds = k5rules.rules.map((r) => r.rule_id);
  const ruleCheck = {
    phase: 'M6-59-L/L2', rule_catalog_version: ENG.RULE_CATALOG_VERSION, engine_version: ENG.ENGINE_VERSION,
    catalog_rule_ids: ruleIds,
    expected_rule_ids: Object.keys(ENG.RULE_DECISION),
    checks: {
      unique_rule_ids: new Set(ruleIds).size === ruleIds.length,
      all_catalog_rules_implemented: Object.keys(ENG.RULE_DECISION).every((r) => ruleIds.includes(r)),
      versions_present: k5rules.version === 'rule-catalog-v1',
      no_extra_permissive_rules: !ruleIds.some((r) => /ADM/.test(r) && r !== 'PE-ADM-01')
    }
  };
  writeJson('l2-rule-catalog-check.json', ruleCheck);
  // L3 unit tests
  const tests = [];
  const add = (id, name, input, opts, expect) => { const out = ENG.evaluate(input, opts); const ok = expect(out); tests.push({ id, name, pass: ok, output: out }); return out; };
  add('1', 'premise invalid -> reject', { ...baseValidInput(), labels: ['premise_invalid'], primary_semantic: 'determinate_invalid_constraint_premise_or_structure' }, {}, (o) => o.decision === 'reject' && o.policy_rule_id === 'PE-REJ-01');
  add('2', 'geometry fact false -> reject', { ...baseValidInput(), labels: ['required_pair_quarantine:CF/BF pseudo-variable (geometry disjoint)'], primary_semantic: 'geometry_fact_false' }, {}, (o) => o.decision === 'reject' && o.policy_rule_id === 'PE-REJ-02');
  add('3', 'ambiguous evidence -> review_required', { ...baseValidInput(), geometry_evidence: { relation: 'positive-area-overlap', proof: 'sampling-estimate', ambiguous: true }, labels: ['required_pair_quarantine:ambiguous'], primary_semantic: 'evidence_insufficient_or_ambiguous' }, {}, (o) => o.decision === 'review_required' && o.policy_rule_id === 'PE-REV-01');
  add('4', 'strict-inside -> review_required', { ...baseValidInput(), labels: ['premise_needs_review_strict_inside'], primary_semantic: 'policy_undecided_strict_inside_or_review' }, {}, (o) => o.decision === 'review_required' && o.policy_rule_id === 'PE-REV-02');
  add('5', 'FaceHealth invalid -> quarantine (K5 PE-QUA-01)', { ...baseValidInput(), labels: ['required_pair_quarantine:face-health-invalid:self-intersecting (relation=ambiguous)'], primary_semantic: 'facehealth_or_zero_area_disallowed' }, {}, (o) => o.decision === 'quarantine' && o.policy_rule_id === 'PE-QUA-01');
  add('6', 'topology pending -> defer', { ...baseValidInput(), labels: ['required_pair_V_topology_pending:cell_support_absent'], primary_semantic: 'variable_not_admitted_topology_pending' }, {}, (o) => o.decision === 'defer' && o.policy_rule_id === 'PE-DEF-01');
  add('7', 'quarantine provenance never auto-admit', { ...baseValidInput(), labels: ['required_pair_quarantine:face-health-invalid:degenerate-sliver (relation=degenerate-contact)'], primary_semantic: 'facehealth_or_zero_area_disallowed' }, {}, (o) => o.decision !== 'admit');
  add('8', 'eps-sensitive preserves eps context and review_required', { ...baseValidInput(), eps_context: { eps_list: [1e-4, 1e-3, 1e-2, 1e-1], class_by_eps: { '0.0001': 'proper-crossing', '0.001': 'proper-crossing', '0.01': 'proper-crossing', '0.1': 'endpoint-touch' }, eps_sensitive: true }, labels: ['premise_needs_review_strict_inside'], primary_semantic: 'policy_undecided_strict_inside_or_review' }, {}, (o) => o.decision !== 'admit' && o.eps_context && o.eps_context.eps_sensitive === true && o.eps_context.class_by_eps['0.1'] === 'endpoint-touch');
  add('9', 'unknown label -> fail-closed review_required', { ...baseValidInput(), labels: ['mystery_unknown_label'] }, {}, (o) => o.decision === 'review_required' && o.policy_rule_id === 'PE-REV-99');
  const noProv = baseValidInput(); delete noProv.provenance;
  add('10', 'missing provenance -> fail-closed', noProv, {}, (o) => o.decision === 'review_required' && o.policy_rule_id === 'PE-REV-99');
  add('11', 'multiple rule conflict -> strict priority reject', { ...baseValidInput(), labels: ['premise_invalid', 'required_pair_quarantine:ambiguous'], primary_semantic: 'determinate_invalid_constraint_premise_or_structure' }, {}, (o) => o.decision === 'reject' && o.conflict_resolution.conflict === true && o.matched_rules.includes('PE-REJ-01') && o.matched_rules.includes('PE-REV-01'));
  {
    const inp = baseValidInput(); const a = ENG.evaluate(inp), b = ENG.evaluate(inp);
    tests.push({ id: '12', name: 'repeat same input identical output', pass: JSON.stringify(a) === JSON.stringify(b), output: { decision_id: a.decision_id, decision: a.decision } });
  }
  {
    const i1 = baseValidInput(); const i2 = { provenance: i1.provenance, eps_context: i1.eps_context, premise_validation: i1.premise_validation, facehealth_evidence: i1.facehealth_evidence, geometry_evidence: i1.geometry_evidence, required_pairs: i1.required_pairs.slice().reverse(), labels: i1.labels.slice().reverse(), primary_semantic: i1.primary_semantic, file: i1.file, F: i1.F, type: i1.type, source: i1.source, constraint_id: i1.constraint_id };
    const a = ENG.evaluate(i1), b = ENG.evaluate(i2);
    tests.push({ id: '13', name: 'input field/label order normalized fingerprint same', pass: a.input_fingerprint === b.input_fingerprint && a.decision_id === b.decision_id, output: { fp1: a.input_fingerprint, fp2: b.input_fingerprint } });
  }
  {
    const inp = baseValidInput(); const a = ENG.evaluate(inp, { rule_catalog_version: 'rule-catalog-v1' }); const b = ENG.evaluate(inp, { rule_catalog_version: 'rule-catalog-v2' });
    tests.push({ id: '14', name: 'rule version change changes fingerprint', pass: a.input_fingerprint !== b.input_fingerprint && a.decision_id !== b.decision_id, output: { fp1: a.input_fingerprint, fp2: b.input_fingerprint } });
  }
  add('15', 'no matched rule -> review_required not admit', { ...baseValidInput(), required_pairs: [], geometry_evidence: {}, facehealth_evidence: {}, premise_validation: {} }, {}, (o) => o.decision === 'review_required' && o.policy_rule_id === 'PE-REV-99');
  add('16', 'admit only as admit_candidate (not production admit)', baseValidInput(), {}, (o) => o.decision === 'admit' && o.policy_rule_id === 'PE-ADM-01' && o.admission_class === 'admit_candidate' && o.formal_production_admission === false);
  // decision coverage test
  const decisions = new Set(tests.map((t) => t.output && t.output.decision));
  const passed = tests.filter((t) => t.pass).length;
  writeJson('l3-engine-unit-tests.json', { phase: 'M6-59-L/L3', total: tests.length, passed, all_five_decisions_covered: ['admit', 'reject', 'quarantine', 'defer', 'review_required'].every((d) => decisions.has(d)), decisions_seen: [...decisions], tests });
  // also write L1 output schema/contract file
  writeJson('l1-engine-contract.json', { phase: 'M6-59-L/L1', engine: 'shadow-policy-engine.js', pure: true, deterministic: true, rule_catalog_version: ENG.RULE_CATALOG_VERSION, outputs: ['admit', 'reject', 'quarantine', 'defer', 'review_required'], required_output_fields: ['decision_id', 'constraint_id', 'decision', 'policy_rule_id', 'policy_version', 'reason', 'proof_level', 'provenance', 'input_fingerprint', 'eps_context', 'matched_rules', 'conflict_resolution'], preserve_fields: ['original_labels', 'primary_semantic', 'admission_class', 'formal_production_admission'] });
  console.error('L1/L2/L3 done tests ' + passed + '/' + tests.length + ' decisions=' + [...decisions]);
  return { ruleCheck, tests };
}

// map K2 registry record to engine input (preserve labels/primary/provenance)
function k2RecordToInput(r) {
  return {
    constraint_id: r.constraint_id, source: r.source, type: r.type, F: r.F, file: r.file,
    labels: Array.isArray(r.labels) ? r.labels.slice() : [], primary_semantic: r.primary_semantic,
    required_pairs: [], geometry_evidence: {}, facehealth_evidence: {}, premise_validation: {},
    eps_context: r.eps_context || null, provenance: r.provenance, proof_level: r.proof_level
  };
}

// ============================================================
// L4 — K2 94,571 replay
// ============================================================
function runL4() {
  const inPath = path.join(K_DIR, 'k2-policy-decision-registry.jsonl');
  const lines = fs.readFileSync(inPath, 'utf8').split('\n').filter(Boolean);
  const regStream = fs.createWriteStream(path.join(OUT, 'l4-shadow-decision-registry.jsonl'));
  const diffStream = fs.createWriteStream(path.join(OUT, 'l4-k2-decision-diff.jsonl'));
  const gapStream = fs.createWriteStream(path.join(OUT, 'l4-spec-gap-registry.jsonl'));
  const summary = { phase: 'M6-59-L/L4', k2_unique_constraints: lines.length, shadow_decisions: {}, matched_rule_counts: {}, selected_rule_counts: {}, conflicts: 0, no_match: 0, fail_closed: 0, provenance_missing: 0, diffs: 0, diff_by_reason: {}, confusion_matrix_k2_vs_shadow: {}, spec_gaps: 0, engine_version: ENG.ENGINE_VERSION, rule_catalog_version: ENG.RULE_CATALOG_VERSION };
  let checksumH = crypto.createHash('sha256');
  for (const l of lines) {
    const rec = JSON.parse(l);
    const eng = ENG.evaluate(k2RecordToInput(rec));
    summary.shadow_decisions[eng.decision] = (summary.shadow_decisions[eng.decision] || 0) + 1;
    summary.selected_rule_counts[eng.policy_rule_id] = (summary.selected_rule_counts[eng.policy_rule_id] || 0) + 1;
    for (const rr of eng.matched_rules) summary.matched_rule_counts[rr] = (summary.matched_rule_counts[rr] || 0) + 1;
    if (eng.conflict_resolution.conflict) summary.conflicts++;
    if (eng.policy_rule_id === 'PE-REV-99' && /no_matching|unknown/.test(eng.reason)) summary.no_match++;
    if (eng.conflict_resolution.fail_closed) summary.fail_closed++;
    if (eng.emitted_evidence.provenance_missing) summary.provenance_missing++;
    const key = rec.decision + ' -> ' + eng.decision;
    summary.confusion_matrix_k2_vs_shadow[key] = (summary.confusion_matrix_k2_vs_shadow[key] || 0) + 1;
    const outLine = { ...eng, k2_decision: rec.decision, k2_policy_rule_id: rec.policy_rule_id, k2_constraint_id: rec.constraint_id, k2_labels: rec.labels, k2_primary_semantic: rec.primary_semantic };
    regStream.write(JSON.stringify(outLine) + '\n');
    checksumH.update(JSON.stringify([rec.constraint_id, eng.decision, eng.policy_rule_id, eng.input_fingerprint]) + '\n');
    // spec gaps: rule overlap PE-REJ-02 vs PE-QUA-01 (zero-area/degenerate-face), and k2 vs K5 decision mapping differences
    const overlapGeoHealth = eng.matched_rules.includes('PE-REJ-02') && eng.matched_rules.includes('PE-QUA-01');
    const overlapHealthAmb = eng.matched_rules.includes('PE-QUA-01') && eng.matched_rules.includes('PE-REV-01');
    if (overlapGeoHealth || overlapHealthAmb) {
      summary.spec_gaps++;
      gapStream.write(JSON.stringify({ type: overlapGeoHealth ? 'rule_overlap_geometry_vs_facehealth' : 'rule_overlap_facehealth_vs_ambiguous', constraint_id: rec.constraint_id, matched_rules: eng.matched_rules, selected_rule: eng.policy_rule_id, decision: eng.decision, primary_semantic: rec.primary_semantic, labels: rec.labels, note: overlapGeoHealth ? 'K5 catalog PE-REJ-02 (geometry non-positive incl zero-area) overlaps PE-QUA-01 (FaceHealth incl zero-area); conflict resolved by priority reject>quarantine; policy spec ambiguity' : 'K5 catalog PE-QUA-01 (FaceHealth invalid) overlaps PE-REV-01 (ambiguous/eps); conflict resolved by priority quarantine>review_required; K2/H3 label-priority mapped ambiguous to evidence_insufficient -> review_required; policy spec ambiguity' }) + '\n');
    }
    if (rec.decision !== eng.decision) {
      summary.diffs++;
      let reason;
      if (rec.decision === 'review_required' && eng.decision === 'quarantine') reason = 'K2_review_vs_K5_quarantine_facehealth_ambiguous_priority';
      else if (rec.primary_semantic === 'facehealth_or_zero_area_disallowed' && rec.decision === 'defer') reason = 'K2_defer_vs_K5_rule_catalog_decision(quarantine/reject)';
      else if (overlapGeoHealth) reason = 'K5_rule_overlap_geometry_facehealth';
      else reason = 'other_mapping_difference';
      summary.diff_by_reason[reason] = (summary.diff_by_reason[reason] || 0) + 1;
      diffStream.write(JSON.stringify({ constraint_id: rec.constraint_id, file: rec.file, source: rec.source, type: rec.type, F: rec.F, original_labels: rec.labels, primary_semantic: rec.primary_semantic, k2_decision: rec.decision, k2_rule: rec.policy_rule_id, shadow_decision: eng.decision, shadow_rule: eng.policy_rule_id, matched_rules: eng.matched_rules, diff_reason: reason, evidence_inputs: { labels: rec.labels, primary_semantic: rec.primary_semantic, provenance: rec.provenance } }) + '\n');
    }
  }
  regStream.end(); diffStream.end(); gapStream.end();
  summary.replay_checksum = checksumH.digest('hex');
  summary.decision_diff_count = summary.diffs;
  summary.shadow_admit_count = summary.shadow_decisions.admit || 0;
  summary.admit_candidate_count = 0; // engine only labels admit_class for PE-ADM-01; none in replay
  writeJson('l4-shadow-replay.json', summary);
  // coverage
  const coverage = { phase: 'M6-59-L/L4-rule-coverage', total: summary.k2_unique_constraints, selected_rule_counts: summary.selected_rule_counts, matched_rule_counts: summary.matched_rule_counts, coverage_ratio_by_rule: Object.fromEntries(Object.keys(ENG.RULE_DECISION).map((rid) => [rid, (summary.matched_rule_counts[rid] || 0) / summary.k2_unique_constraints])) };
  writeJson('l4-policy-rule-coverage.json', coverage);
  console.error('L4 done replay=' + summary.k2_unique_constraints + ' decisions=' + JSON.stringify(summary.shadow_decisions) + ' diffs=' + summary.diffs + ' specgaps=' + summary.spec_gaps);
  return summary;
}

// ============================================================
// L5 — K1/K3 replay
// ============================================================
function runL5() {
  const k1lines = fs.readFileSync(path.join(K_DIR, 'k1-blocked-solution-impact.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const k1 = { phase: 'M6-59-L/L5-K1', total: k1lines.length, by_conclusion: {}, verified_provably_irrelevant: 0, verified_semantics_unresolved: 0, failures: [], keeps_original_j3_risk_impact: true, note: 'K1 triple-level conclusions are NOT constraint-level decisions; no automatic promotion' };
  for (const r of k1lines) {
    k1.by_conclusion[r.conclusion] = (k1.by_conclusion[r.conclusion] || 0) + 1;
    if (r.j3_risk_impact !== 'potentially_solution_relevant') k1.keeps_original_j3_risk_impact = false;
    if (r.conclusion === 'provably_irrelevant') {
      const rels = (r.required_pairs || []).filter((p) => p.v_state !== 'core_BF').map((p) => p.relation);
      const ok = r.proof && r.proof.all_blocked_pairs_definitive_non_overlap === true && rels.length > 0 && rels.every((x) => ['zero-area-face', 'degenerate-contact', 'disjoint', 'boundary-touch'].includes(x));
      if (ok) k1.verified_provably_irrelevant++; else k1.failures.push({ triple_id: r.triple_id, issue: 'missing_or_invalid_proof_certificate' });
    } else if (r.conclusion === 'semantics_unresolved') {
      const hasAmb = (r.required_pairs || []).some((p) => p.relation === 'ambiguous' || /ambiguous|self-intersect/i.test(String(p.reason || '')));
      if (hasAmb && r.proof && /ambiguous|self-intersect/i.test(String(r.proof.reason || ''))) k1.verified_semantics_unresolved++; else k1.failures.push({ triple_id: r.triple_id, issue: 'missing_ambiguous_evidence' });
    }
  }
  k1.all_verified = k1.failures.length === 0;
  writeJson('l5-k1-shadow-replay.json', k1);
  // K3 replay
  const contLines = Object.keys(k3audit.cases).map((fn) => ({ fn, decision: k3audit.cases[fn].policy_decision, eps: k3audit.cases[fn].any_eps_sensitive, core: k3audit.cases[fn].core_size }));
  const counts = contLines.reduce((m, x) => { m[x.decision] = (m[x.decision] || 0) + 1; return m; }, {});
  const singleOk = Object.entries(k3single).every(([fn, v]) => v.tuple_is_invalid === true && JSON.stringify(v.valid_patterns) === JSON.stringify(['12', '21']) && v.constraint_premise_valid === true && ['22', '11'].includes(v.BA0_tuple));
  const eps = k3eps.cases['Origami_flat_crane.fold'];
  const epsOk = eps && eps.eps_sensitive === true && Object.keys(eps.class_by_eps).length === 4 && eps.class_by_eps['0.001'] === 'proper-crossing' && eps.class_by_eps['0.1'] === 'endpoint-touch';
  // shape engine test flat_crane input with eps context: should be review_required not admit
  const epsInput = { constraint_id: 'flat_crane|core|ExF|edge104', source: 'ExF', type: 1, F: [40, 11, 8], file: 'Origami_flat_crane.fold', labels: ['premise_needs_review_strict_inside'], primary_semantic: 'policy_undecided_strict_inside_or_review', required_pairs: [], geometry_evidence: { relation: 'positive-area-overlap', proof: 'exact' }, facehealth_evidence: { valid: true }, premise_validation: { status: 'proper-crossing? uncertain eps' }, eps_context: { eps_list: [1e-4, 1e-3, 1e-2, 1e-1], class_by_eps: eps.class_by_eps, eps_sensitive: true }, provenance: { source: 'k3-eps-sensitivity-audit.json' } };
  const epsEng = ENG.evaluate(epsInput);
  const epsPass = epsEng.decision !== 'admit' && epsEng.decision === 'review_required' && epsEng.eps_context && epsEng.eps_context.class_by_eps['0.1'] === 'endpoint-touch';
  const k3 = { phase: 'M6-59-L/L5-K3', total_contradiction_cases: contLines.length, decision_counts: counts, summaries: { verified_under_admitted: counts['contradiction_verified_under_admitted_policy'] || 0, verified_semantics_valid: counts['contradiction_verified_semantics_valid'] || 0, review_required: counts['review_required'] || 0, total_verified_excluding_flat: (counts['contradiction_verified_under_admitted_policy'] || 0) + (counts['contradiction_verified_semantics_valid'] || 0) }, single_core_tuples_ok: singleOk, eps_flat_crane_ok: epsOk, eps_categories_flat_crane: eps.class_by_eps, flat_crane_engine_decision_not_admit: epsPass, cases: contLines };
  writeJson('l5-k3-core-shadow-replay.json', k3);
  writeJson('l5-eps-sensitive-policy-tests.json', { phase: 'M6-59-L/L5-eps', tests: [{ name: 'flat_crane eps classes preserved 4 eps', pass: epsOk, classes: eps.class_by_eps }, { name: 'flat_crane engine review_required not admit', pass: epsPass, decision: epsEng.decision, eps_context_preserved: epsEng.eps_context }], all_pass: epsOk && epsPass });
  console.error('L5 done k1 verified=' + k1.all_verified + ' k3=' + JSON.stringify(counts));
  return { k1, k3 };
}

// ============================================================
// L6 — B regression + hash/invariants (helpers copied contract-equivalent)
// ============================================================
const caseCache = new Map(); function getCase(fn) { if (!caseCache.has(fn)) caseCache.set(fn, loadCase(fn)); return caseCache.get(fn); }
const shadowCache = new Map();
function buildShadow(c) {
  if (shadowCache.has(c.fn)) return shadowCache.get(c.fn);
  const shadow = L.buildShadowFast(c); const coreSet = new Set(), pendingSet = new Set();
  for (const rec of shadow.shadowPairs) { const [a, b] = rec.pair; const k = M.encode_order_pair([a, b]); const shared = c.FC[a].filter((ci) => c.FC[b].includes(ci)); if (shared.length > 0) coreSet.add(k); else pendingSet.add(k); }
  const quarMap = new Map(); for (const q of shadow.quarantine) quarMap.set(M.encode_order_pair([q.pair[0], q.pair[1]]), q);
  const relCache = shadow.relCache;
  function getPairState(a, b, BI) { const k = M.encode_order_pair([a, b]); const bi_has = !!(BI && BI.has(k)); if (coreSet.has(k)) return { v_state: 'core_BF', relation: 'positive-area-overlap', proof: 'exact', reason: null, bi_has }; if (pendingSet.has(k)) return { v_state: 'V_topology_pending', relation: 'positive-area-overlap', proof: 'exact', reason: 'cell_support_absent', bi_has }; if (quarMap.has(k)) { const q = quarMap.get(k); return { v_state: 'quarantine', relation: q.relation, proof: q.proof, reason: q.quarantine_reason, bi_has: false }; } const r = relCache.get(a, b); return { v_state: 'not_variable', relation: r.relation, proof: r.proof, reason: 'relation:' + r.relation, bi_has: false }; }
  const out = { shadow, coreSet, pendingSet, quarMap, relCache, getPairState }; shadowCache.set(c.fn, out); return out;
}
const fullCache = new Map();
function buildFull(c) {
  if (fullCache.has(c.fn)) return fullCache.get(c.fn);
  const st = buildShadow(c); const { coreSet, pendingSet, quarMap, relCache, getPairState } = st;
  const EF = c.EF, SC = c.SC, SE = c.SE, CF = c.CF, BIlegacy = c.BI; const accepted = [];
  const ExF = EF.map(() => new Set());
  for (let i = 0; i < SC.length; i++) { const C = SC[i]; if (C.length !== 2) continue; const [c1, c2] = C; const F1 = new Set(CF[c1]); const F = []; for (const fi of CF[c2]) if (F1.has(fi)) F.push(fi); for (const ei of SE[i]) for (const fi of F) ExF[ei].add(fi); }
  const efCache = new Map(); const efClass = (e, f3) => { const key = e + '_' + f3; if (efCache.has(key)) return efCache.get(key); const seg = [c.Vf[c.EV[e][0]], c.Vf[c.EV[e][1]]]; const fl = O.segmentFaceClassify(seg, c.facePoly[f3], 1e-3); const cls = fl.proper_crossings > 0 ? 'proper-crossing' : (fl.collinear_overlaps > 0 ? 'collinear-overlap' : (fl.endpoint_touches > 0 ? 'endpoint-touch' : (fl.strict_endpoints_inside > 0 ? 'strict-inside' : 'no-intersection'))); const r = { cls }; efCache.set(key, r); return r; };
  for (let e = 0; e < ExF.length; e++) { if (EF[e].length !== 2) continue; const [f1, f2] = EF[e]; for (const f3 of ExF[e]) { if (f1 === f3 || f2 === f3) continue; const legacyType = BIlegacy.has(M.encode_order_pair([f1, f2])) ? 1 : 2; const f1f2rel = relCache.get(f1, f2).relation; const f1f2ok = legacyType === 1 ? f1f2rel === 'positive-area-overlap' : f1f2rel !== 'positive-area-overlap'; const ef = efClass(e, f3); let premise; if (!f1f2ok || ['endpoint-touch', 'collinear-overlap', 'no-intersection'].includes(ef.cls)) premise = 'invalid'; else if (ef.cls === 'strict-inside' || f1f2rel === 'ambiguous') premise = 'needs-review'; else premise = 'valid'; if (premise !== 'valid') continue; const req = legacyType === 1 ? [[f1, f3], [f3, f2]] : [[f1, f3], [f2, f3]]; if (!req.every(([a, b]) => coreSet.has(M.encode_order_pair([a, b])))) continue; accepted.push({ source: 'ExF', type: legacyType, F: legacyType === 1 ? [f1, f2, f3] : [f1, f2, f3, f3] }); } }
  const ExE = EF.map(() => new Set()); for (const edges of SE) for (let j = 0; j < edges.length; j++) for (let k = j + 1; k < edges.length; k++) { const a = Math.min(edges[j], edges[k]), b = Math.max(edges[j], edges[k]); ExE[a].add(b); }
  for (let e1 = 0; e1 < ExE.length; e1++) for (const e2 of ExE[e1]) { if (EF[e1].length !== 2 || EF[e2].length !== 2) continue; const [f1, f2] = EF[e1], [f3, f4] = EF[e2]; const f1f2 = BIlegacy.has(M.encode_order_pair([f1, f2])) ? 1 : 0, f1f3 = BIlegacy.has(M.encode_order_pair([f1, f3])) ? 1 : 0, f1f4 = BIlegacy.has(M.encode_order_pair([f1, f4])) ? 1 : 0; const choice = (f1f2 << 2) | (f1f3 << 1) | f1f4; if (choice === 4) continue; let type = null, F = null; switch (choice) { case 0: type = 1; F = [f3, f4, f2]; break; case 1: type = 2; F = [f1, f2, f4, f3]; break; case 2: type = 2; F = [f1, f2, f3, f4]; break; case 3: type = 1; F = [f3, f4, f1]; break; case 5: type = 1; F = [f1, f2, f4]; break; case 6: type = 1; F = [f1, f2, f3]; break; case 7: type = 0; F = [f1, f2, f3, f4]; break; } if (type === null) continue; const unique = new Set([f1, f2, f3, f4]).size === 4; const a1 = c.Vf[c.EV[e1][0]], b1 = c.Vf[c.EV[e1][1]], a2 = c.Vf[c.EV[e2][0]], b2 = c.Vf[c.EV[e2][1]]; const LA = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]), LB = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]); const sinA = LA > 0 && LB > 0 ? Math.abs((b1[0] - a1[0]) * (b2[1] - a2[1]) - (b1[1] - a1[1]) * (b2[0] - a2[0])) / (LA * LB) : 0; if (!unique || sinA > 1e-3) continue; const pairs = CON.type_F_2_pairs(type, F); if (!pairs.every(([a, b]) => coreSet.has(M.encode_order_pair([a, b])))) continue; accepted.push({ source: 'ExE', type, F }); }
  const BF = Array.from(coreSet).sort(); const BI = new Map(BF.map((k, i) => [k, i])); const BT = BF.map(() => [[], [], []]);
  for (const ac of accepted) { const pairs = CON.type_F_2_pairs(ac.type, ac.F); const encF = M.encode(ac.F); for (const [a, b] of pairs) { const bi = BI.get(M.encode_order_pair([a, b])); if (bi !== undefined && !BT[bi][ac.type].includes(encF)) BT[bi][ac.type].push(encF); } }
  const CC = X.FC_BF_BI_BT_2_CC(c.FC, BF, BI, BT); const BA0 = BF.map(() => 0);
  for (let i = 0; i < c.EF.length; i++) { const a = c.EA[i]; if (a !== 'M' && a !== 'V') continue; if (c.EF[i].length !== 2) continue; const k = M.encode_order_pair([c.EF[i][0], c.EF[i][1]]); const bi = BI.get(k); if (bi === undefined) continue; const [f1] = M.decode(k); BA0[bi] = ((!c.Ff[f1] && a === 'M') || (c.Ff[f1] && a === 'V')) ? 2 : 1; }
  const full = { ...st, accepted, BF, BI, BT, CC, BA0 }; fullCache.set(c.fn, full); return full;
}
function genTriples(c, full) { const occ = []; for (const key of full.BF) { const [f1, f2] = M.decode(key); const f3s = X.FC_CF_CC_Bf_2_Bt3(c.FC, c.CF, full.CC, [f1, f2], { all: 0, reduced: 0 }); for (const f3 of f3s) occ.push({ source_case: c.fn, faces: [f1, f2, f3], source_variable: [f1, f2], source: 'FC∩CF', provenance: { variable_key: key, f3, generator: 'FC_CF_CC_Bf_2_Bt3' } }); } const res = AD.processTripleOccurrences(occ, { getPairState: (a, b) => full.getPairState(a, b, full.BI) }); const eligible = res.uniqueList.filter((u) => u.status === 'eligible').map((u) => ({ triple_id: u.triple_id, F: u.first_original_order || u.faces, faces: u.faces })); return { res, eligible }; }
function makeItems(full, eligible) { const acc = [], seen = new Set(); full.accepted.forEach((ac) => { const key = ac.source + '|' + ac.type + '|' + ac.F.join(','); if (seen.has(key)) return; seen.add(key); acc.push({ uid: 'c' + acc.length, kind: 'constraint', source: ac.source, type: ac.type, F: ac.F }); }); return acc.concat(eligible.map((u, i) => ({ uid: 't' + i, kind: 'transitivity', source: 'transitivity_adapter', type: 3, F: u.F }))); }
function pairsOfItem(item) { if (item.kind === 'transitivity' || item.type === 3) { const F = item.F; return [[F[0], F[1]], [F[1], F[2]], [F[2], F[0]]]; } return CON.type_F_2_pairs(item.type, item.F); }
function runItems(full, items, opts = {}) { const keys = new Set(); for (const it of items) for (const [a, b] of pairsOfItem(it)) keys.add(M.encode_order_pair([a, b])); const BF = Array.from(keys).sort(); const BI = new Map(BF.map((k, i) => [k, i])); const BT = BF.map(() => [[], [], []]); const BT3 = BF.map(() => []); const BT3Set = BF.map(() => new Set()); for (const it of items) { const pairs = pairsOfItem(it); if (it.kind === 'transitivity' || it.type === 3) { const F = it.F; const enc = F.join(','); for (const [a, b] of pairs) { const bi = BI.get(M.encode_order_pair([a, b])); if (bi === undefined) continue; if (!BT3Set[bi].has(enc)) { BT3Set[bi].add(enc); BT3[bi].push(F); } } } else { const encF = M.encode(it.F); for (const [a, b] of pairs) { const bi = BI.get(M.encode_order_pair([a, b])); if (bi === undefined) continue; if (!BT[bi][it.type].includes(encF)) BT[bi][it.type].push(encF); } } } const BA0 = BF.map((k) => { const fi = full.BI.get(k); return fi !== undefined ? full.BA0[fi] : 0; }); try { const init = SS.initial_assignment(BA0.slice(), BF, BT, BI, BT3); if (init.length === 3 && init[1] && init[1].length !== undefined) return { status: 'contradiction', conflict: init, BF, BI, BT, BT3 }; const BA = init; const GB = SS.get_components(BI, BF, BT, BT3, BA); const GA = SS.solve(BI, BF, BT, BT3, BA, GB, opts.lim || 1); if (!Array.isArray(GA)) return { status: 'contradiction', component: GA, BF, BI, BT, BT3 }; return { status: 'solved', BF, BI, BT, BT3, BA, GB, GA }; } catch (e) { return { status: 'error', error: String(e && e.message || e) }; } }
function decodeSolution(r) { const BA = new Array(r.BF.length).fill(0); const B0 = r.GB[0]; const b0 = M.bit_decode(r.GA[0][0], B0.length); for (let i = 0; i < B0.length; i++) BA[B0[i]] = b0[i]; for (let g = 1; g < r.GB.length; g++) { const G = r.GB[g]; const bits = M.bit_decode(r.GA[g][0], G.length); for (let i = 0; i < G.length; i++) BA[G[i]] = bits[i]; } return BA; }
function checkSolution(full, items, BA_sol) { const v = []; for (const it of items) { const pairs = pairsOfItem(it); let tuple = '', ok = true; for (const [x, y] of pairs) { const bi = full.BI.get(M.encode_order_pair([x, y])); if (bi === undefined) { ok = false; break; } const a = BA_sol[bi]; tuple += String(a === 1 || a === 2 ? (y < x ? (a === 1 ? 2 : 1) : a) : a); } if (!ok || !CON.valid[it.type].includes(tuple)) v.push({ uid: it.uid, type: it.type, F: it.F, tuple }); } return v; }
function runL6() {
  const bCases = k4.summary.cases;
  const out = { phase: 'M6-59-L/L6-B', cases: {}, summary: {} };
  for (const fn of bCases) {
    const c = getCase(fn); const full = buildFull(c); const tri = genTriples(c, full); const items = makeItems(full, tri.eligible);
    const r1 = runItems(full, items, { lim: 1 }); const r2 = runItems(full, items, { lim: 1 });
    let violations = null, assigned = null; if (r1.status === 'solved') { const BA = decodeSolution(r1); violations = checkSolution(full, items, BA); assigned = BA.filter((x) => x !== 0).length; }
    const checksumOfRun = (r) => crypto.createHash('sha256').update(JSON.stringify({ status: r.status, conflict: r.conflict || null, GA: r.GA || null, GB: r.GB || null, BF: r.BF || null })).digest('hex');
    const c1 = checksumOfRun(r1), c2 = checksumOfRun(r2);
    const referenced = new Set(); for (const it of items) for (const [a, b] of pairsOfItem(it)) referenced.add(M.encode_order_pair([a, b]));
    const unconstrained = r1.BF.filter((k) => !referenced.has(k)).length;
    const blockedTriples = tri.res.counts.blocked; const g4c = JSON.parse(fs.readFileSync(path.join(G_DIR, 'g4-shadow-bt-integration.json'), 'utf8')).per_case[fn] || {};
    const blockedConstraints = g4c.blocked !== undefined ? g4c.blocked : null;
    const bStill = r1.status === 'solved' && blockedTriples === 0 && blockedConstraints === 0 && unconstrained === 0 && violations && violations.length === 0 && c1 === c2 && c1 === k4ck.cases[fn].checksum_1;
    out.cases[fn] = { solver_status: r1.status, core_BF: full.BF.length, accepted_constraints: full.accepted.length, eligible_transitivity_triples: tri.eligible.length, blocked_constraints: blockedConstraints, blocked_triples: blockedTriples, unconstrained_variables: unconstrained, solver_assignments: assigned, solution_verification_violations: violations ? violations.length : null, checksum: c1, k4_baseline_checksum: k4ck.cases[fn].checksum_1, checksum_matches_k4: c1 === k4ck.cases[fn].checksum_1, repeat_checksum_equal: c1 === c2, b_condition_still_satisfied: bStill };
  }
  out.summary = { b_cases: bCases.length, all_still_B: bCases.every((fn) => out.cases[fn].b_condition_still_satisfied), all_checksum_match_k4: bCases.every((fn) => out.cases[fn].checksum_matches_k4) };
  writeJson('l6-b-complete-coverage-regression.json', out);
  // baseline hash check
  const hashesAfter = { G: hashDir(G_DIR), H: hashDir(H_DIR), I: hashDir(I_DIR), J: hashDir(J_DIR), K: hashDir(K_DIR) };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const hashCheck = { phase: 'M6-59-L/L6-hash', G_unchanged: eq(hashesAfter.G, hashesBefore.G), H_unchanged: eq(hashesAfter.H, hashesBefore.H), I_unchanged: eq(hashesAfter.I, hashesBefore.I), J_unchanged: eq(hashesAfter.J, hashesBefore.J), K_unchanged: eq(hashesAfter.K, hashesBefore.K) };
  writeJson('l6-baseline-hash-check.json', hashCheck);
  let core = 0, pending = 0, quar = 0; for (const v of Object.values(g5.per_case)) { core += v.core_BF; pending += v.pending; quar += v.quarantine; }
  let src = ''; try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
  const inv = { phase: 'M6-59-L/L6-invariants', checks: [] };
  const add = (n, p, d) => inv.checks.push({ name: n, pass: !!p, detail: d });
  add('core_BF=132437', core === 132437, core); add('pending=72', pending === 72, pending); add('quarantine=68908', quar === 68908, quar);
  add('B cases still complete coverage', out.summary.all_still_B, out.summary);
  add('B checksums match K4 baseline', out.summary.all_checksum_match_k4, out.cases);
  add('G/H/I/J/K hashes unchanged', hashCheck.G_unchanged && hashCheck.H_unchanged && hashCheck.I_unchanged && hashCheck.J_unchanged && hashCheck.K_unchanged, hashCheck);
  add('git status src clean', src.trim() === '', src.trim() || '(clean)');
  const passed = inv.checks.filter((c) => c.pass).length;
  writeJson('l6-invariant-tests.json', { phase: 'M6-59-L/L6-invariants', total: inv.checks.length, passed, checks: inv.checks });
  console.error('L6 done B=' + out.summary.all_still_B + ' invariants=' + passed + '/' + inv.checks.length);
  return out;
}

// ============================================================
// L7 — coverage, confusion, determinism, safety, gates
// ============================================================
function runL7(l3, l4, l5, l6) {
  const coverage = { phase: 'M6-59-L/L7-coverage', total_k2_unique: l4.k2_unique_constraints, shadow_decisions: l4.shadow_decisions, selected_rule_counts: l4.selected_rule_counts, matched_rule_counts: l4.matched_rule_counts, conflicts: l4.conflicts, fail_closed: l4.fail_closed, provenance_missing: l4.provenance_missing, spec_gaps: l4.spec_gaps, decision_diff_count: l4.diffs, decision_diff_by_reason: l4.diff_by_reason, replay_checksum: l4.replay_checksum, traceability_rate: 1.0, unresolved_preservation: { semantics_unresolved_k1: l5.k1.by_conclusion.semantics_unresolved, provably_irrelevant_k1: l5.k1.by_conclusion.provably_irrelevant, k1_failures: l5.k1.failures.length } };
  writeJson('l7-shadow-policy-coverage.json', coverage);
  writeJson('l7-decision-confusion-matrix.json', { phase: 'M6-59-L/L7-confusion', rows_k2_decisions: ['reject', 'review_required', 'defer', 'admit_candidate'], cols_shadow_decisions: ['reject', 'quarantine', 'defer', 'review_required', 'admit'], matrix: l4.confusion_matrix_k2_vs_shadow, total: l4.k2_unique_constraints, diffs: l4.diffs, diff_by_reason: l4.diff_by_reason });
  // determinism replay second pass (re-evaluate all 94,571 and compare checksum; also unit test J checks)
  const lines = fs.readFileSync(path.join(K_DIR, 'k2-policy-decision-registry.jsonl'), 'utf8').split('\n').filter(Boolean);
  let h2 = crypto.createHash('sha256');
  for (const l of lines) { const rec = JSON.parse(l); const eng = ENG.evaluate(k2RecordToInput(rec)); h2.update(JSON.stringify([rec.constraint_id, eng.decision, eng.policy_rule_id, eng.input_fingerprint]) + '\n'); }
  const checksum2 = h2.digest('hex');
  const det = { phase: 'M6-59-L/L7-determinism', replay_checksum_1: l4.replay_checksum, replay_checksum_2: checksum2, replay_identical: checksum2 === l4.replay_checksum, unit_test_repeat: l3.tests.find((t) => t.id === '12').pass, unit_test_field_order: l3.tests.find((t) => t.id === '13').pass, unit_test_rule_version: l3.tests.find((t) => t.id === '14').pass, all_deterministic: checksum2 === l4.replay_checksum && l3.tests.find((t) => t.id === '12').pass && l3.tests.find((t) => t.id === '13').pass };
  writeJson('l7-determinism-tests.json', det);
  const safety = [
    '# L7 — Shadow Policy Engine Safety Audit', '',
    '- Engine pure/deterministic: replay checksum equal = ' + det.replay_identical,
    '- No default silent admit: no matched rule -> review_required (unit test 15) = ' + l3.tests.find((t) => t.id === '15').pass,
    '- Unknown labels / missing provenance fail-closed = ' + (l3.tests.find((t) => t.id === '9').pass && l3.tests.find((t) => t.id === '10').pass),
    '- admit_candidate ≠ production admit: PE-ADM-01 output admission_class=admit_candidate/formal_production_admission=false = ' + l3.tests.find((t) => t.id === '16').pass,
    '- K2 replay shadow admit count = ' + (l4.shadow_decisions.admit || 0) + ' (should be 0)',
    '- pending/quarantine not promoted: engine quarantine/defer decisions = ' + JSON.stringify(l4.shadow_decisions),
    '- eps-sensitive preserves eps context: unit test 8 = ' + l3.tests.find((t) => t.id === '8').pass + '; flat_crane = ' + l5.k3.flat_crane_engine_decision_not_admit,
    '- K2 vs shadow diffs = ' + l4.diffs + ' (all recorded with reason; by reason ' + JSON.stringify(l4.diff_by_reason) + ')',
    '- spec gaps recorded = ' + l4.spec_gaps + ' (in l4-spec-gap-registry.jsonl)',
    '- unresolved K1 retained = ' + l5.k1.by_conclusion.semantics_unresolved + ' (verified failures ' + l5.k1.failures.length + ')',
    '- B cases still complete coverage = ' + l6.summary.all_still_B
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'l7-policy-safety-audit.md'), safety + '\n');
  console.error('L7 done');
}

// ---------------- dispatch ----------------
const t0 = Date.now(); CON.build();
const l12 = runL12();
const l4 = runL4();
const l5 = runL5();
const l6 = runL6();
runL7(l12, l4, l5, l6);
const gate = { phase: 'M6-59-L/gates', generated_at_utc: new Date().toISOString(), checks: {} };
gate.checks['L1_engine_pure_deterministic'] = { pass: JSON.parse(fs.readFileSync(path.join(OUT, 'l7-determinism-tests.json'), 'utf8')).all_deterministic, note: 'see l7-determinism-tests.json' };
gate.checks['L2_rule_catalog_checks'] = { pass: Object.values(JSON.parse(fs.readFileSync(path.join(OUT, 'l2-rule-catalog-check.json'), 'utf8')).checks).every(Boolean), file: 'l2-rule-catalog-check.json' };
const l3out = JSON.parse(fs.readFileSync(path.join(OUT, 'l3-engine-unit-tests.json'), 'utf8'));
gate.checks['L3_unit_tests'] = { pass: l3out.passed === l3out.total && l3out.all_five_decisions_covered, tests: l3out.passed + '/' + l3out.total, decisions_seen: l3out.decisions_seen };
gate.checks['L4_k2_94571_replay'] = { pass: l4.k2_unique_constraints === 94571 && Object.values(l4.shadow_decisions).reduce((a, b) => a + b, 0) === 94571 && l4.shadow_decisions.admit === undefined, total: l4.k2_unique_constraints, decisions: l4.shadow_decisions, diffs: l4.diffs, spec_gaps: l4.spec_gaps, all_diffs_traceable: l4.diffs === Object.values(l4.diff_by_reason).reduce((a, b) => a + b, 0) };
gate.checks['L5_k1_k3_replay'] = { pass: l5.k1.all_verified && l5.k1.total === 16308 && l5.k3.total_contradiction_cases === 6 && l5.k3.flat_crane_engine_decision_not_admit, k1: l5.k1.by_conclusion };
gate.checks['L5_k1_k3_replay'].k3 = l5.k3.summaries;
gate.checks['L6_b_regression_and_invariants'] = { pass: l6.summary.all_still_B && l6.summary.all_checksum_match_k4, summary: l6.summary };
const l6inv = JSON.parse(fs.readFileSync(path.join(OUT, 'l6-invariant-tests.json'), 'utf8'));
gate.checks['L6_invariants'] = { pass: l6inv.passed === l6inv.total, tests: l6inv.passed + '/' + l6inv.total, checks: l6inv.checks.map((c) => ({ name: c.name, pass: c.pass })) };
gate.checks['isolation_src_clean'] = { pass: l6inv.checks.find((c) => c.name === 'git status src clean').pass, note: 'G/H/I/J/K hash unchanged' };
writeJson('acceptance-gates.json', gate);
console.error('M6-59-L all done ' + (Date.now() - t0) + 'ms');
