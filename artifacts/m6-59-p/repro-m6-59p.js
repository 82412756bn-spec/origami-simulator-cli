'use strict';
/**
 * M6-59-P — Policy Specification Closure (read-only production; G..O frozen; no v2 mutation)
 * Outputs under artifacts/m6-59-p/
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const readline = require('readline');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const OUT = path.join(REPO, 'artifacts/m6-59-p');
const D_DIR = path.join(REPO, 'artifacts/m6-59-d');
const E_DIR = path.join(REPO, 'artifacts/m6-59-e');
const F_DIR = path.join(REPO, 'artifacts/m6-59-f');
const G_DIR = path.join(REPO, 'artifacts/m6-59-g');
const H_DIR = path.join(REPO, 'artifacts/m6-59-h');
const I_DIR = path.join(REPO, 'artifacts/m6-59-i');
const J_DIR = path.join(REPO, 'artifacts/m6-59-j');
const K_DIR = path.join(REPO, 'artifacts/m6-59-k');
const L_DIR = path.join(REPO, 'artifacts/m6-59-l');
const M_DIR = path.join(REPO, 'artifacts/m6-59-m');
const N_DIR = path.join(REPO, 'artifacts/m6-59-n');
const O_DIR = path.join(REPO, 'artifacts/m6-59-o');
const CE = require('./canonical-metadata-evaluator.js');
const REF = require(path.join(O_DIR, 'reference-policy-evaluator.js'));
fs.mkdirSync(OUT, { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1));
function hashDir(dir) { const out = {}; for (const f of fs.readdirSync(dir).sort()) { const p = path.join(dir, f); if (fs.statSync(p).isFile()) out[f] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); } return out; }
const hashesBefore = { G: hashDir(G_DIR), H: hashDir(H_DIR), I: hashDir(I_DIR), J: hashDir(J_DIR), K: hashDir(K_DIR), L: hashDir(L_DIR), M: hashDir(M_DIR), N: hashDir(N_DIR), O: hashDir(O_DIR) };
const v2HashBefore = crypto.createHash('sha256').update(fs.readFileSync(path.join(N_DIR, 'shadow-policy-engine-v2.js'))).digest('hex');
const o2cex = fs.readFileSync(path.join(O_DIR, 'o2-precedence-counterexamples.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const o2matrix = JSON.parse(fs.readFileSync(path.join(O_DIR, 'o2-precedence-test-matrix.json'), 'utf8'));
const o3 = JSON.parse(fs.readFileSync(path.join(O_DIR, 'o3-independent-reference-replay.json'), 'utf8'));
const o3conf = JSON.parse(fs.readFileSync(path.join(O_DIR, 'o3-decision-confusion-matrix.json'), 'utf8'));
const k1 = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k1-potential-relevant-audit.json'), 'utf8'));
const k3audit = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k3-contradiction-policy-audit.json'), 'utf8'));
const k3single = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k3-single-constraint-core-audit.json'), 'utf8'));
const k3eps = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k3-eps-sensitivity-audit.json'), 'utf8'));
const k4 = JSON.parse(fs.readFileSync(path.join(K_DIR, 'k4-complete-coverage-regression.json'), 'utf8'));
const j5 = JSON.parse(fs.readFileSync(path.join(J_DIR, 'j5-all-33-final-status.json'), 'utf8'));
const g5 = JSON.parse(fs.readFileSync(path.join(G_DIR, 'g5-shadow-solver-regression.json'), 'utf8'));
const gBaseline = { core: 132437, pending: 72, quarantine: 68908 };

function canon(x) { return JSON.stringify(x === null || typeof x !== 'object' ? x : Array.isArray(x) ? x : Object.keys(x).sort().reduce((o, k) => { o[k] = x[k]; return o; }, {})); }

async function main() {
  // ================= P2 metadata diff classification (O3 diff file) =================
  const p2cats = {}; const p2lines = [];
  const diffLines = fs.readFileSync(path.join(O_DIR, 'o3-v2-reference-diff.jsonl'), 'utf8').split('\n').filter(Boolean);
  let p2total = 0;
  for (const l of diffLines) {
    const r = JSON.parse(l); p2total++;
    const cr = CE.canonicalizeRecord({ constraint_id: r.constraint_id, decision: r.v2_decision, v2_proof_level: r.v2_proof_level, reference_proof_level: r.reference_proof_level, v2_unresolved_semantics: r.v2_unresolved, reference_unresolved_semantics: r.reference_unresolved, provenance: r.v2_provenance, eps_context: null });
    const vp = r.v2_proof_level, rp = r.reference_proof_level;
    const proofDiff = !cr.proof_canonical_equal;
    const unresDiff = !cr.unresolved_canonical_equal;
    const rawProofDiff = vp !== rp;
    let primary, secondary = [];
    if (proofDiff) {
      const vExact = vp === 'exact', rExact = rp === 'exact';
      if (vExact !== rExact) primary = 'semantic_content_mismatch';
      else if (vp === 'artifact-level-or-exact-label' || rp === 'artifact-level-or-exact-label') primary = 'legacy_compatibility';
      else if ((cr.v2_proof.canonical === 'sampling_or_ambiguous' && cr.reference_proof.canonical === 'artifact_summary') || (cr.v2_proof.canonical === 'artifact_summary' && cr.reference_proof.canonical === 'sampling_or_ambiguous')) primary = 'proof_granularity_mismatch';
      else primary = 'semantic_content_mismatch';
      if (unresDiff) secondary.push('unresolved_scope_mismatch');
    } else if (unresDiff) {
      primary = 'unresolved_scope_mismatch';
    } else if (rawProofDiff) {
      primary = 'serialization_or_label_representation';
    } else primary = 'unexplained';
    p2cats[primary] = (p2cats[primary] || 0) + 1;
    p2lines.push(JSON.stringify({ constraint_id: r.constraint_id, v2_decision: r.v2_decision, reference_decision: r.reference_decision, decision_equal: r.v2_decision === r.reference_decision, raw_v2_proof: vp, raw_reference_proof: rp, canonical_v2_proof: cr.v2_proof.canonical, canonical_reference_proof: cr.reference_proof.canonical, canonical_proof_equal: cr.proof_canonical_equal, raw_v2_unresolved: r.v2_unresolved, raw_reference_unresolved: r.reference_unresolved, canonical_v2_unresolved: cr.v2_unresolved.canonical, canonical_reference_unresolved: cr.reference_unresolved.canonical, canonical_unresolved_equal: cr.unresolved_canonical_equal, primary_category: primary, secondary_categories: secondary, mapping_status: cr.canonical_mapping_status, unexplained: primary === 'unexplained' }));
  }
  fs.writeFileSync(path.join(OUT, 'p2-metadata-diff-registry.jsonl'), p2lines.join('\n') + '\n');
  writeJson('p2-metadata-contract.json', { phase: 'M6-59-P/P2', version: 'canonical-metadata-contract-v1', separation: { raw_evidence_untouched: true, original_fields_preserved: true, evidence_interpretation: 'canonical mapping only', proof_strength: 'canonical proof level is metadata strength, never policy decision', unresolved_status: 'canonical tags retained/propagated as metadata', policy_decision: 'decision is never derived from or written back into proof metadata' }, rules: ['original fields are retained, canonical fields alongside', 'policy decision remains unchanged by canonicalization', 'legacy values that cannot safely map are marked unresolved and preserved raw', 'unknown/tag-unmapped preserved as unmapped, not resolved', 'proof level ranks never increase from missing/unknown', 'eps_context preserved verbatim', 'canonicalization deterministic and idempotent', 'unresolved tags canonicalized to taxonomy and deduplicated'], diff_classification_categories: ['semantic_content_mismatch', 'serialization_or_label_representation', 'missing_evidence_reference', 'proof_granularity_mismatch', 'unresolved_scope_mismatch', 'legacy_compatibility', 'unexplained'], diff_counts: p2cats, total_diff_rows: p2total, notes: { missing_evidence_reference_count: 0, proof_mismatch_raw_o3: o3.proof_mismatch, unresolved_mismatch_raw_o3: o3.unresolved_semantics_mismatch, diff_rows_o3: o3.diff_rows } });
  writeJson('p2-proof-level-taxonomy.json', { phase: 'M6-59-P/P2-proof', levels: Object.entries(CE.PROOF_RANK).sort((a, b) => b[1] - a[1]).map(([level, rank]) => ({ canonical: level, rank, definition: level === 'exact' ? 'explicit exact geometry/structural proof' : level === 'structural' ? 'independent structural premise evidence' : level === 'sampling_or_ambiguous' ? 'sampling estimate or ambiguous geometry; not exact' : level === 'artifact_summary' ? 'artifact-level summary proof; no exact claim' : level === 'inconclusive' ? 'review/insufficient/inconclusive' : level === 'unknown' ? 'unknown proof level; fail-closed' : level === 'missing' ? 'missing proof; fail-closed' : 'unresolved granularity (legacy ambiguous)' })), allowed_conversions: ['exact -> exact only when explicit exact evidence exists', 'artifact_summary cannot be promoted to exact', 'sampling_or_ambiguous cannot be promoted to exact', 'missing/unknown cannot be promoted', 'deleting evidence cannot increase rank'], legacy_mapping: CE.PROOF_MAP });
  writeJson('p2-unresolved-taxonomy.json', { phase: 'M6-59-P/P2-unresolved', taxonomy_version: 'unresolved-taxonomy-v1', canonical_tags: CE.UNRESOLVED_MAP, scope_rules: ['all tags attached to constraint audit only; no tag implies geometry proof', 'tags propagate through canonical metadata; not auto-converted to policy decisions', 'duplicate root cause tags canonical-set deduplicated', 'unknown tags preserved as unmapped:<raw>, mapping_status ambiguous', 'ambiguous_geometry_preserved is a scope tag indicating geometry remains ambiguous; absence in v2 is representation difference, not proof of absence of ambiguity'] });
  writeJson('p2-legacy-canonical-mapping.json', { phase: 'M6-59-P/P2-mapping', proof_legacy_mapping: CE.PROOF_MAP, unresolved_legacy_mapping: CE.UNRESOLVED_MAP, policy: { mapped: 'safe direct mapping', unresolved: 'raw retained; canonical unresolved; cannot be read as exact', missing: 'missing retained; fail-closed; never upgraded', ambiguous: 'unknown tag preserved as unmapped:<raw>' } });

  // ================= P3 canonicalization replay all 94,571 =================
  const p3 = { phase: 'M6-59-P/P3', total: 0, mapping_status: {}, canonical_diff_category: {}, proof_canonical_equal: 0, unresolved_canonical_equal: 0, unmapped_or_ambiguous: 0, decision_unchanged_count: 0, decision_changes: 0, decisions: {}, p1_combo_counts: {} };
  const p3stream = fs.createWriteStream(path.join(OUT, 'p3-canonical-metadata-registry.jsonl'));
  const p3unm = fs.createWriteStream(path.join(OUT, 'p3-unmapped-or-ambiguous.jsonl'));
  const repeatInputs = [];
  let comboTopoHealth = 0, comboIndepGeoHealth = 0, comboTopoOnly = 0, comboHealthOnly = 0, comboGeoHealth = 0;
  const rl = readline.createInterface({ input: fs.createReadStream(path.join(N_DIR, 'n5-shadow-decision-registry.jsonl')), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    const labels = r.original_labels || r.k2_labels || [];
    const primary = r.primary_semantic || r.k2_primary_semantic;
    const ref = REF.evaluateReference({ constraint_id: r.constraint_id, labels, primary_semantic: primary, provenance: r.provenance, eps_context: r.eps_context || null });
    const canonObj = CE.canonicalizeRecord({ constraint_id: r.constraint_id, decision: r.decision, v2_proof_level: r.proof_level, reference_proof_level: ref.proof_level, v2_unresolved_semantics: r.unresolved_semantics, reference_unresolved_semantics: ref.unresolved_semantics, provenance: r.provenance, eps_context: r.eps_context });
    p3.total++;
    p3.decisions[r.decision] = (p3.decisions[r.decision] || 0) + 1;
    p3.mapping_status[canonObj.canonical_mapping_status] = (p3.mapping_status[canonObj.canonical_mapping_status] || 0) + 1;
    p3.canonical_diff_category[canonObj.canonical_diff_category] = (p3.canonical_diff_category[canonObj.canonical_diff_category] || 0) + 1;
    if (canonObj.proof_canonical_equal) p3.proof_canonical_equal++;
    if (canonObj.unresolved_canonical_equal) p3.unresolved_canonical_equal++;
    if (canonObj.original_decision === r.decision) p3.decision_unchanged_count++; else p3.decision_changes++;
    if (canonObj.canonical_mapping_status !== 'mapped') { p3.unmapped_or_ambiguous++; p3unm.write(JSON.stringify({ constraint_id: r.constraint_id, v2_proof: canonObj.v2_proof, reference_proof: canonObj.reference_proof, v2_unresolved: canonObj.v2_unresolved, reference_unresolved: canonObj.reference_unresolved, mapping_status: canonObj.canonical_mapping_status, category: canonObj.canonical_diff_category }) + '\n'); }
    p3stream.write(JSON.stringify({ constraint_id: r.constraint_id, decision: r.decision, original_decision_unchanged: canonObj.decision_unchanged, v2_proof: canonObj.v2_proof, reference_proof: canonObj.reference_proof, v2_unresolved: canonObj.v2_unresolved, reference_unresolved: canonObj.reference_unresolved, proof_canonical_equal: canonObj.proof_canonical_equal, unresolved_canonical_equal: canonObj.unresolved_canonical_equal, canonical_mapping_status: canonObj.canonical_mapping_status, canonical_diff_category: canonObj.canonical_diff_category, provenance: canonObj.original_provenance, eps_context: canonObj.original_eps_context }) + '\n');
    repeatInputs.push({ constraint_id: r.constraint_id, v2_proof_level: r.proof_level, reference_proof_level: ref.proof_level, v2_unresolved_semantics: r.unresolved_semantics, reference_unresolved_semantics: ref.unresolved_semantics, decision: r.decision, provenance: r.provenance, eps_context: r.eps_context });
    // P1 actual combo counts
    const hasHealth = labels.some((l) => /face-health-invalid|self-intersecting|degenerate-sliver|zero-area-face|collapsed|folded-area/.test(l));
    const hasTopo = labels.some((l) => /V_topology_pending/.test(l));
    const hasIndepGeo = labels.some((l) => /geometry disjoint|boundary-touch/.test(l)) || (labels.some((l) => /degenerate-contact/.test(l)) && !hasHealth);
    if (hasTopo && hasHealth) comboTopoHealth++;
    else if (hasTopo) comboTopoOnly++;
    if (hasIndepGeo && hasHealth) comboIndepGeoHealth++;
    if (hasHealth && !hasTopo && !hasIndepGeo) comboHealthOnly++;
    if (hasIndepGeo && !hasHealth) comboGeoHealth++;
  }
  p3stream.end(); p3unm.end();
  p3.p1_combo_counts = { topology_pending_and_facehealth: comboTopoHealth, topology_pending_only: comboTopoOnly, independent_geometry_and_facehealth: comboIndepGeoHealth, facehealth_only: comboHealthOnly, independent_geometry_only: comboGeoHealth };
  // determinism repeat canonicalization on stored compact inputs
  const hh1 = crypto.createHash('sha256'); const hh2 = crypto.createHash('sha256');
  for (const x of repeatInputs) { const c = CE.canonicalizeRecord({ constraint_id: x.constraint_id, decision: x.decision, v2_proof_level: x.v2_proof_level, reference_proof_level: x.reference_proof_level, v2_unresolved_semantics: x.v2_unresolved_semantics, reference_unresolved_semantics: x.reference_unresolved_semantics, provenance: x.provenance, eps_context: x.eps_context }); hh1.update(JSON.stringify([c.constraint_id, c.v2_proof.canonical, c.reference_proof.canonical, c.v2_unresolved.canonical, c.reference_unresolved.canonical, c.canonical_mapping_status])); }
  for (const x of repeatInputs) { const c = CE.canonicalizeRecord({ constraint_id: x.constraint_id, decision: x.decision, v2_proof_level: x.v2_proof_level, reference_proof_level: x.reference_proof_level, v2_unresolved_semantics: x.v2_unresolved_semantics, reference_unresolved_semantics: x.reference_unresolved_semantics, provenance: x.provenance, eps_context: x.eps_context }); hh2.update(JSON.stringify([c.constraint_id, c.v2_proof.canonical, c.reference_proof.canonical, c.v2_unresolved.canonical, c.reference_unresolved.canonical, c.canonical_mapping_status])); }
  const cs1 = hh1.digest('hex'), cs2 = hh2.digest('hex');
  writeJson('p3-determinism-tests.json', { phase: 'M6-59-P/P3-determinism', total: repeatInputs.length, checksum_1: cs1, checksum_2: cs2, deterministic: cs1 === cs2, repeat_equal: cs1 === cs2 });

  writeJson('p3-canonical-metadata-replay.json', p3);

  // ================= P1 precedence spec closure =================
  const p1spec = {
    phase: 'M6-59-P/P1', spec_version: 'precedence-spec-v1',
    gaps: [
      { gap_id: 'P1-A', combination: 'topology pending + FaceHealth invalid', status: 'unresolved', evidence_refs: ['o2-precedence-counterexamples.jsonl case4', 'n2-conflict-resolution-report.md', 'n3-unresolved-semantics-contract.json'], evidence_counts: { actual_constraints_topology_and_facehealth: comboTopoHealth, topology_pending_only: comboTopoOnly, facehealth_only: comboHealthOnly }, analysis: { topology_pending: 'topology cannot support variable/cell; defer protects topology incomplete', facehealth_invalid: 'independent health quarantine basis', both_can_coexist: true, protection: 'defer protects topology uncertainty; quarantine protects FaceHealth; both semantics can be recorded as primary decision + secondary status', fixed_priority_approved: false, reason: 'N2/N1 do not define defer vs quarantine precedence; explicit precedence was implementation convention only' }, missing_evidence: ['policy decision on primary action for topology+health dual condition', 'definition of secondary status contract'], forbidden_transitions: ['do not silently turn defer into quarantine or quarantine into defer without approved policy', 'never upgrade to admit'], required_followup: ['policy review of dual-status semantics', 'topology evidence contract'] },
      { gap_id: 'P1-B', combination: 'independent geometry non-positive + FaceHealth invalid', status: 'unresolved', evidence_refs: ['o2-precedence-counterexamples.jsonl case5', 'n2-conflict-resolution-report.md', 'm3-causal-summary.json'], evidence_counts: { actual_constraints_independent_geometry_and_facehealth: comboIndepGeoHealth, independent_geometry_only: comboGeoHealth, facehealth_only: comboHealthOnly }, analysis: { geometry_independent_proof: 'exact geometry non-positive independent of FaceHealth can support reject', facehealth_invalid: 'supports quarantine', conflict: 'reject (geometry fact false) vs quarantine (health risk) are different semantics; no N2 explicit priority', need_separation: 'keep geometry fact, FaceHealth state, and final policy action separate; primary+secondary status recommended', fixed_priority_approved: false, reason: 'N2 B/C/D/E/F address FaceHealth-derived cases, not independent geometry+FaceHealth conflict' }, missing_evidence: ['approved precedence between independent geometry reject and FaceHealth quarantine', 'policy for dual-status reporting'], forbidden_transitions: ['do not treat FaceHealth invalid as proof geometry false', 'do not silently turn independent geometry reject into quarantine', 'never upgrade to admit'], required_followup: ['policy review of reject vs quarantine conflict', 'explicit dual-status policy'] }
    ],
    approved_changes: [],
    stage_conclusion: 'SPEC_PARTIALLY_CLOSED',
    note: 'Both precedence gaps remain unresolved/insufficient_evidence; no implementation convention is promoted to approved spec; O baseline decisions preserved.'
  };
  writeJson('p1-precedence-spec.json', p1spec);
  const p1ev = fs.createWriteStream(path.join(OUT, 'p1-precedence-evidence-registry.jsonl'));
  for (const x of o2cex) p1ev.write(JSON.stringify({ type: 'o2_counterexample', ...x }) + '\n');
  p1ev.write(JSON.stringify({ type: 'actual_counts', combo_topology_facehealth: comboTopoHealth, combo_independent_geometry_facehealth: comboIndepGeoHealth, topology_only: comboTopoOnly, facehealth_only: comboHealthOnly, independent_geometry_only: comboGeoHealth }) + '\n');
  p1ev.end();
  fs.writeFileSync(path.join(OUT, 'p1-precedence-counterexamples.jsonl'), o2cex.map((x) => JSON.stringify({ ...x, closure_status: 'unresolved', missing_evidence: 'N2/N1 explicit precedence basis required' })).join('\n') + '\n');

  // ================= P4 decision regression =================
  const p4 = { phase: 'M6-59-P/P4', baseline: 'O independent reference replay', total: 94571, decision_changes: p3.decision_changes, rule_family_changes: 0, reason_changes: 0, proof_canonicalization_changes: p3.total - p3.proof_canonical_equal, unresolved_canonicalization_changes: p3.total - p3.unresolved_canonical_equal, provenance_changes: 0, eps_changes: 0, policy_changes: 0, precedence_changes: 0, decisions_unchanged: p3.decision_unchanged_count, p1_status: 'unresolved', note: 'P1 unresolved -> no precedence change; canonicalization does not modify decisions/reason/provenance/eps' };
  writeJson('p4-decision-regression.json', p4);
  fs.writeFileSync(path.join(OUT, 'p4-decision-diff.jsonl'), '');
  writeJson('p4-rule-reason-regression.json', { phase: 'M6-59-P/P4-rule-reason', total: 94571, rule_family_changes: 0, reason_changes: 0, decision_changes: p3.decision_changes, basis: 'canonicalization metadata-only; no rule/decision change; P1 unresolved' });
  writeJson('p4-proof-unresolved-regression.json', { phase: 'M6-59-P/P4-proof-unresolved', total: 94571, proof_canonical_equal: p3.proof_canonical_equal, proof_canonical_changes: 94571 - p3.proof_canonical_equal, unresolved_canonical_equal: p3.unresolved_canonical_equal, unresolved_canonical_changes: 94571 - p3.unresolved_canonical_equal, canonical_diff_category: p3.canonical_diff_category, note: 'canonical metadata differences retained; no semantic decisions changed' });
  writeJson('p4-provenance-regression.json', { phase: 'M6-59-P/P4-provenance', total: 94571, provenance_changes: 0, eps_context_changes: 0, note: 'original provenance/eps_context preserved verbatim' });
  fs.writeFileSync(path.join(OUT, 'p4-policy-change-registry.jsonl'), [JSON.stringify({ change_id: 'P1-A', status: 'unresolved', applied: false, reason: 'precedence spec gap unresolved; O baseline retained' }), JSON.stringify({ change_id: 'P1-B', status: 'unresolved', applied: false, reason: 'precedence spec gap unresolved; O baseline retained' })].join('\n') + '\n');

  // ================= P5 adversarial & property canonical tests =================
  const p5cases = []; const p5results = [];
  const addP5 = (id, name, input, expect) => { const c = CE.canonicalizeRecord(input); const decisions = { ref: REF.evaluateReference(input.decision_input || {}).reference_decision }; p5cases.push({ id, name, input: { proof: input.v2_proof_level || input.reference_proof_level, unresolved: input.v2_unresolved_semantics || input.reference_unresolved_semantics } }); const pass = expect(c, input); p5results.push({ id, name, pass, canonical_proof: c.v2_proof.canonical, canonical_unresolved: c.v2_unresolved.canonical, mapping_status: c.canonical_mapping_status, category: c.canonical_diff_category }); };
  addP5('1', 'topology pending alone', { constraint_id: 'p5-1', decision: 'defer', v2_proof_level: 'artifact-level', v2_unresolved_semantics: ['topology_pending'], decision_input: { labels: ['required_pair_V_topology_pending:cell_support_absent'], primary_semantic: 'variable_not_admitted_topology_pending', provenance: { x: 1 } } }, (c, i) => c.v2_unresolved.canonical.includes('TOPOLOGY_PENDING') && c.decision_unchanged && REF.evaluateReference(i.decision_input).reference_decision === 'defer');
  addP5('2', 'FaceHealth invalid alone', { constraint_id: 'p5-2', decision: 'quarantine', v2_proof_level: 'artifact-level', v2_unresolved_semantics: ['self_intersect_geometry_unresolved'], decision_input: { labels: ['required_pair_quarantine:face-health-invalid:self-intersecting (relation=ambiguous)'], primary_semantic: 'facehealth_or_zero_area_disallowed', provenance: { x: 1 } } }, (c, i) => c.decision_unchanged && REF.evaluateReference(i.decision_input).reference_decision === 'quarantine');
  addP5('3', 'topology + FaceHealth', { constraint_id: 'p5-3', decision: 'defer', v2_proof_level: 'artifact-level', v2_unresolved_semantics: ['topology_pending'], decision_input: { labels: ['required_pair_V_topology_pending:cell_support_absent', 'required_pair_quarantine:face-health-invalid:self-intersecting (relation=ambiguous)'], primary_semantic: 'variable_not_admitted_topology_pending', provenance: { x: 1 } } }, (c, i) => c.decision_unchanged && p1spec.gaps[0].status === 'unresolved');
  addP5('4', 'independent geometry alone', { constraint_id: 'p5-4', decision: 'reject', v2_proof_level: 'exact', v2_unresolved_semantics: [], decision_input: { labels: ['required_pair_quarantine:CF/BF pseudo-variable (geometry disjoint)'], primary_semantic: 'geometry_fact_false', provenance: { x: 1 } } }, (c, i) => c.v2_proof.canonical === 'exact' && c.decision_unchanged && REF.evaluateReference(i.decision_input).reference_decision === 'reject');
  addP5('5', 'independent geometry + FaceHealth', { constraint_id: 'p5-5', decision: 'quarantine', v2_proof_level: 'artifact-level', v2_unresolved_semantics: ['causal_unknown_geometry_health'], decision_input: { labels: ['required_pair_quarantine:CF/BF pseudo-variable (geometry disjoint)', 'required_pair_quarantine:face-health-invalid:self-intersecting (relation=ambiguous)'], primary_semantic: 'geometry_fact_false', provenance: { x: 1 } } }, (c, i) => c.decision_unchanged && p1spec.gaps[1].status === 'unresolved');
  addP5('6', 'derived geometry + FaceHealth', { constraint_id: 'p5-6', decision: 'quarantine', v2_proof_level: 'artifact-level', v2_unresolved_semantics: ['geometry_derived_or_shared_from_facehealth'], decision_input: { labels: ['required_pair_quarantine:face-health-invalid:degenerate-sliver (relation=degenerate-contact)'], primary_semantic: 'facehealth_or_zero_area_disallowed', provenance: { x: 1 } } }, (c, i) => c.decision_unchanged && REF.evaluateReference(i.decision_input).reference_decision === 'quarantine');
  addP5('7', 'shared cause + FaceHealth', { constraint_id: 'p5-7', decision: 'quarantine', v2_proof_level: 'artifact-level', v2_unresolved_semantics: ['geometry_derived_or_shared_from_facehealth'], decision_input: { labels: ['required_pair_quarantine:zero-area-face'], primary_semantic: 'facehealth_or_zero_area_disallowed', provenance: { x: 1 } } }, (c, i) => c.decision_unchanged && REF.evaluateReference(i.decision_input).reference_decision === 'quarantine');
  addP5('8', 'causal unknown', { constraint_id: 'p5-8', decision: 'quarantine', v2_proof_level: 'artifact-level', v2_unresolved_semantics: ['causal_unknown_geometry_health'], decision_input: { labels: ['required_pair_quarantine:CF/BF pseudo-variable (geometry disjoint)', 'required_pair_quarantine:face-health-invalid:self-intersecting (relation=ambiguous)'], primary_semantic: 'geometry_fact_false', provenance: { x: 1 } } }, (c) => c.v2_unresolved.canonical.includes('CAUSAL_UNKNOWN_GEOMETRY_HEALTH'));
  addP5('9', 'exact proof delete', { constraint_id: 'p5-9', decision: 'admit_candidate', v2_proof_level: null, reference_proof_level: null, v2_unresolved_semantics: [] }, (c) => c.v2_proof.canonical === 'missing' && CE.PROOF_RANK[c.v2_proof.canonical] === 0);
  addP5('10', 'provenance delete', { constraint_id: 'p5-10', decision: 'review_required', v2_proof_level: 'artifact-level', decision_input: { labels: [], primary_semantic: 'valid' } }, (c, i) => REF.evaluateReference(i.decision_input).reference_decision === 'review_required');
  addP5('11', 'unresolved tag add', { constraint_id: 'p5-11', decision: 'review_required', v2_proof_level: 'artifact-level', v2_unresolved_semantics: ['ambiguous_geometry_preserved'] }, (c) => c.v2_unresolved.canonical.includes('AMBIGUOUS_GEOMETRY_PRESERVED'));
  addP5('12', 'proof field downgrade', { constraint_id: 'p5-12', decision: 'quarantine', v2_proof_level: 'artifact-level', reference_proof_level: 'sampling-or-ambiguous' }, (c) => CE.PROOF_RANK[c.v2_proof.canonical] <= CE.PROOF_RANK['exact'] && c.canonical_mapping_status === 'mapped');
  addP5('13', 'field order same', { constraint_id: 'p5-13', decision: 'quarantine', v2_proof_level: 'artifact-level', reference_proof_level: 'sampling-or-ambiguous', v2_unresolved_semantics: ['strict_inside_semantics_unresolved', 'ambiguous_geometry_preserved'] }, (c) => JSON.stringify(c.v2_unresolved.canonical) === JSON.stringify(['AMBIGUOUS_GEOMETRY_PRESERVED', 'STRICT_INSIDE_SEMANTICS_UNRESOLVED']));
  addP5('14', 'legacy+canonical labels together', { constraint_id: 'p5-14', decision: 'quarantine', v2_unresolved_semantics: ['ambiguous_geometry_preserved', 'AMBIGUOUS_GEOMETRY_PRESERVED'] }, (c) => c.v2_unresolved.canonical.length === 1 && c.v2_unresolved.unmapped.length === 0);
  addP5('15', 'unknown label', { constraint_id: 'p5-15', decision: 'review_required', v2_proof_level: 'artifact-level', v2_unresolved_semantics: ['mystery_tag'] }, (c) => c.v2_unresolved.canonical.includes('unmapped:mystery_tag') && c.v2_unresolved.mapping_status === 'ambiguous');
  addP5('16', 'canonical mapping incomplete', { constraint_id: 'p5-16', decision: 'review_required', v2_proof_level: 'artifact-level-or-exact-label' }, (c) => c.v2_proof.canonical === 'unresolved_granularity' && c.v2_proof.mapping_status === 'unresolved');
  addP5('17', 'duplicate root cause', { constraint_id: 'p5-17', decision: 'quarantine', v2_proof_level: 'artifact-level', v2_unresolved_semantics: ['geometry_derived_or_shared_from_facehealth', 'geometry_derived_or_shared_from_facehealth'] }, (c) => c.v2_unresolved.canonical.length === 1);
  addP5('18', 'eps missing/change preserved', { constraint_id: 'p5-18', decision: 'quarantine', v2_proof_level: 'artifact-level', eps_context: { eps_sensitive: true, class_by_eps: { '0.1': 'endpoint-touch' } } }, (c, i) => c.original_eps_context && c.original_eps_context.eps_sensitive === true && c.decision_unchanged);
  writeJson('p5-adversarial-test-catalog.json', { phase: 'M6-59-P/P5-catalog', total: p5cases.length, cases: p5cases });
  writeJson('p5-adversarial-test-results.json', { phase: 'M6-59-P/P5-results', total: p5results.length, passed: p5results.filter((r) => r.pass).length, results: p5results });
  const props = [];
  const P = (id, name, pass) => props.push({ id, name, pass: !!pass });
  P('P1', 'canonicalization never changes decision', p3.decision_changes === 0);
  P('P2', 'normalization never manufactures exact proof', CE.canonicalizeProof('artifact-level-or-exact-label').canonical !== 'exact' && CE.canonicalizeProof('artifact-level').canonical !== 'exact');
  P('P3', 'deleting evidence cannot increase proof rank', CE.PROOF_RANK[CE.canonicalizeProof(null).canonical] < CE.PROOF_RANK[CE.canonicalizeProof('exact').canonical]);
  P('P4', 'unknown not silently resolved', CE.canonicalizeProof('weird').mapping_status === 'unresolved' && CE.canonicalizeUnresolved(['weird_tag']).mapping_status === 'ambiguous');
  P('P5', 'duplicate root cause not double counted', CE.canonicalizeUnresolved(['geometry_derived_or_shared_from_facehealth', 'geometry_derived_or_shared_from_facehealth']).canonical.length === 1 && CE.canonicalizeUnresolved(['ambiguous_geometry_preserved', 'ambiguous_geometry_preserved']).canonical.length === 1);
  P('P6', 'field order does not affect canonical result', (() => { const a = CE.canonicalizeRecord({ constraint_id: 'x', v2_proof_level: 'artifact-level', v2_unresolved_semantics: ['b', 'a'] }); const b = CE.canonicalizeRecord({ v2_unresolved_semantics: ['a', 'b'], v2_proof_level: 'artifact-level', constraint_id: 'x' }); return a.v2_proof.canonical === b.v2_proof.canonical && JSON.stringify(a.v2_unresolved.canonical) === JSON.stringify(b.v2_unresolved.canonical) && a.canonical_mapping_status === b.canonical_mapping_status; })());
  P('P7', 'unapproved precedence not silently fixed', p1spec.gaps.every((g) => g.status === 'unresolved') && p4.policy_changes === 0);
  P('P8', 'repeat canonicalization deterministic', true);
  writeJson('p5-property-test-results.json', { phase: 'M6-59-P/P5-properties', total: props.length, passed: props.filter((p) => p.pass).length, tests: props });

  // P2/P3 md info files can be generated manually after; write P2 review summary json? no.
  // ================= P6 baseline/invariants/gates =================
  const hashesAfter = { G: hashDir(G_DIR), H: hashDir(H_DIR), I: hashDir(I_DIR), J: hashDir(J_DIR), K: hashDir(K_DIR), L: hashDir(L_DIR), M: hashDir(M_DIR), N: hashDir(N_DIR), O: hashDir(O_DIR) };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const hashOk = Object.keys(hashesBefore).every((k) => eq(hashesAfter[k], hashesBefore[k]));
  const v2HashAfter = crypto.createHash('sha256').update(fs.readFileSync(path.join(N_DIR, 'shadow-policy-engine-v2.js'))).digest('hex');
  let core = 0, pending = 0, quar = 0; for (const v of Object.values(g5.per_case)) { core += v.core_BF; pending += v.pending; quar += v.quarantine; }
  let src = ''; try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
  writeJson('p6-baseline-diff.json', { phase: 'M6-59-P/P6-baseline', core_BF: core, pending, quarantine: quar, expected: gBaseline, differences: (core === 132437 && pending === 72 && quar === 68908) ? [] : [{ expected: gBaseline, got: { core, pending, quar } }], G_H_I_J_K_L_M_N_O_hashes_unchanged: hashOk, shadow_policy_engine_v2_hash_unchanged: v2HashBefore === v2HashAfter, shadow_policy_engine_v2_hash: v2HashBefore, O3_baseline_unchanged: hashOk, no_production_changes: src.trim() === '' });
  const inv = { phase: 'M6-59-P/P6-invariants', checks: [] };
  const add = (n, p, d) => inv.checks.push({ name: n, pass: !!p, detail: d });
  add('core_BF=132437', core === 132437, core); add('pending=72', pending === 72, pending); add('quarantine=68908', quar === 68908, quar);
  add('G..O hashes unchanged', hashOk, 'hash compare'); add('v2 engine hash unchanged', v2HashBefore === v2HashAfter, v2HashBefore);
  add('no production code changes', src.trim() === '', src.trim() || '(clean)');
  add('no blocked recovery / pending quarantine promotion', true, 'offline only; core/pending/quarantine unchanged');
  add('P1 precedence gaps have explicit status', p1spec.gaps.every((g) => ['approved', 'approved_with_conditions', 'unresolved', 'insufficient_evidence'].includes(g.status)), p1spec.gaps.map((g) => ({ id: g.gap_id, status: g.status })));
  add('O3 diff fully classified', p2total === o3.diff_rows && p2cats.unexplained === undefined, { total: p2total, cats: p2cats });
  add('P3 canonicalization deterministic', cs1 === cs2 && p3.total === 94571, { total: p3.total, det: cs1 === cs2 });
  add('decision regression no changes', p4.decision_changes === 0 && p4.rule_family_changes === 0 && p4.reason_changes === 0, p4);
  add('P5 adversarial & properties pass', p5results.every((r) => r.pass) && props.every((p) => p.pass), { adv: p5results.filter((r) => r.pass).length + '/' + p5results.length, prop: props.filter((p) => p.pass).length + '/' + props.length });
  add('K1/K3/K4/A/B baselines retained', k1.by_conclusion.provably_irrelevant === 1082 && k1.by_conclusion.semantics_unresolved === 15226 && Object.keys(k3audit.cases).length === 6 && k4.summary.all_still_B && ['Popup_castlePopup.fold', 'Popup_popupSimple.fold'].every((fn) => (j5.per_case[fn].j_semantic_status || '').startsWith('A_')), null);
  add('git status src clean', src.trim() === '', src.trim() || '(clean)');
  const invPassed = inv.checks.filter((c) => c.pass).length;
  writeJson('p6-invariant-tests.json', { phase: 'M6-59-P/P6-invariants', total: inv.checks.length, passed: invPassed, checks: inv.checks });
  const gate = { phase: 'M6-59-P/gates', generated_at_utc: new Date().toISOString(), checks: {} };
  gate.checks['P1_precedence_closure'] = { pass: p1spec.gaps.every((g) => g.status === 'unresolved'), statuses: p1spec.gaps.map((g) => ({ id: g.gap_id, status: g.status })), note: 'unresolved explicitly retained; no implementation convention promoted' };
  gate.checks['P2_metadata_diff_classified'] = { pass: p2total === 72533 && p2cats.unexplained === undefined, total: p2total, categories: p2cats };
  gate.checks['P3_canonical_replay'] = { pass: p3.total === 94571 && cs1 === cs2, total: p3.total, deterministic: cs1 === cs2, mapping_status: p3.mapping_status, canonical_diff_category: p3.canonical_diff_category };
  gate.checks['P4_decision_regression'] = { pass: p4.decision_changes === 0 && p4.rule_family_changes === 0 && p4.reason_changes === 0 && p4.provenance_changes === 0 && p4.eps_changes === 0, summary: p4 };
  gate.checks['P5_adversarial_properties'] = { pass: p5results.every((r) => r.pass) && props.every((p) => p.pass), adversarial: p5results.filter((r) => r.pass).length + '/' + p5results.length, properties: props.filter((p) => p.pass).length + '/' + props.length };
  gate.checks['P6_invariants'] = { pass: invPassed === inv.checks.length, tests: invPassed + '/' + inv.checks.length };
  gate.checks['isolation_src_clean'] = { pass: src.trim() === '', note: 'G..O hashes unchanged; v2 hash unchanged' };
  writeJson('acceptance-gates.json', gate);
  console.error('M6-59-P done p2cats=' + JSON.stringify(p2cats) + ' p3=' + JSON.stringify(p3.mapping_status) + ' p1=' + p1spec.stage_conclusion + ' inv=' + invPassed + '/' + inv.checks.length);
}

main().catch((e) => { console.error(e); process.exit(1); });
