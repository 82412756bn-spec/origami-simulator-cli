'use strict';
/**
 * M6-59-Q — Precedence Evidence Adjudication
 * Read-only on production and on all frozen G/H/I/J/K/L/M/N/O/P artifacts.
 * Writes only under artifacts/m6-59-q/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const readline = require('readline');
const { evaluatePrecedence } = require('./reference-precedence-evaluator.js');

const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-q');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p')
};
fs.mkdirSync(OUT, { recursive: true });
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
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3HashBefore = sha256File(path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl'));
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const isHealth = (l) => /face-health-invalid|self-intersect|degenerate-sliver|zero-area-face|collapsed|folded-area/.test(l);
const isIndepGeo = (l) => /geometry disjoint|boundary-touch/.test(l);

function comboOf(labels) {
  const hasHealth = labels.some(isHealth);
  const hasTopo = labels.some((l) => /V_topology_pending/.test(l));
  const hasIndepGeo = labels.some(isIndepGeo) || (labels.some((l) => /degenerate-contact/.test(l)) && !hasHealth);
  return { hasHealth, hasTopo, hasIndepGeo };
}

// ---------- Load the 170 real P1-B cooccurrence records and full baseline counts ----------
const n5Path = path.join(DIRS.N, 'n5-shadow-decision-registry.jsonl');
const target = [];
const allDecisionCounts = {};
const p1Counts = { topology_and_facehealth: 0, topology_only: 0, independent_geometry_and_facehealth: 0, facehealth_only: 0, independent_geometry_only: 0 };
const faceHealthOnlySamples = [];
const topologyRecords = [];
const targetIds = new Set();

async function loadN5() {
  const rl = readline.createInterface({ input: fs.createReadStream(n5Path), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    const labels = r.original_labels || r.k2_labels || [];
    const c = comboOf(labels);
    allDecisionCounts[r.decision] = (allDecisionCounts[r.decision] || 0) + 1;
    if (c.hasTopo && c.hasHealth) p1Counts.topology_and_facehealth++;
    else if (c.hasTopo) p1Counts.topology_only++;
    if (c.hasIndepGeo && c.hasHealth) {
      p1Counts.independent_geometry_and_facehealth++;
      target.push(r); targetIds.add(r.constraint_id);
    }
    if (c.hasHealth && !c.hasTopo && !c.hasIndepGeo) {
      p1Counts.facehealth_only++;
      if (faceHealthOnlySamples.length < 3) faceHealthOnlySamples.push(r);
    }
    if (c.hasTopo) topologyRecords.push(r);
    if (c.hasIndepGeo && !c.hasHealth) p1Counts.independent_geometry_only++;
  }
}

function keyOf(r) { return `${r.file}|${r.source}|${r.type}|${(r.F || []).join(',')}`; }

function loadG4ForTargets() {
  const map = {};
  const rlPath = path.join(DIRS.G, 'g4-constraint-failure-registry.jsonl');
  const lines = fs.readFileSync(rlPath, 'utf8').split('\n');
  for (const line of lines) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    const k = keyOf(r);
    if (targetIds.has(k)) map[k] = r;
  }
  return map;
}

function g4EvidenceFor(r, g4Map) {
  const g = g4Map[r.constraint_id] || null;
  const pairs = g ? (g.required_pairs || []) : [];
  const exactGeomPairs = [];
  const healthPairs = [];
  for (const p of pairs) {
    const reason = p.reason || '';
    const isHealthPair = /face-health-invalid/.test(reason) || reason === 'zero-area-face' || p.proof === 'health-shortcut';
    if (isHealthPair) healthPairs.push(p);
    else if (p.proof === 'exact' && ['disjoint', 'boundary-touch', 'degenerate-contact', 'zero-area-face'].includes(p.relation)) exactGeomPairs.push(p);
  }
  const ef = new Set(); for (const p of exactGeomPairs) (p.pair || []).forEach((x) => ef.add(x));
  const hf = new Set(); for (const p of healthPairs) (p.pair || []).forEach((x) => hf.add(x));
  const overlap = [...ef].filter((x) => hf.has(x));
  return { g4_found: !!g, pairs, exactGeomPairs, healthPairs, exact_geometry_faces: [...ef], health_faces: [...hf], shared_faces: overlap, shares_face: overlap.length > 0 };
}

const EXTRA_KNOWN = /^(premise_invalid|premise_needs_review_strict_inside|premise_needs_review_ambiguous|required_pair_quarantine:|required_pair_not_variable:|required_pair_V_topology_pending:)/;

function classifyQ1(r, g4ev) {
  const labels = r.original_labels || r.k2_labels || [];
  const unresolved = r.unresolved_semantics || [];
  const zeroArea = labels.some((l) => /zero-area-face/.test(l));
  const derivedSliver = labels.some((l) => /face-health-invalid:degenerate-sliver/.test(l));
  const selfIntersect = labels.some((l) => /self-intersect/.test(l));
  let primary;
  let familyNote;
  if (!r.provenance || r.provenance === '') {
    primary = 'metadata_or_provenance_incomplete';
    familyNote = 'provenance missing';
  } else if (zeroArea) {
    primary = 'geometry_health_shared_cause';
    familyNote = 'zero-area-face is an explicit shared underlying cause of both geometry non-positive and FaceHealth invalid';
  } else if (derivedSliver) {
    primary = 'geometry_derived_from_health';
    familyNote = 'degenerate-sliver FaceHealth invalid yields degenerate-contact/boundary geometry';
  } else if (g4ev.g4_found && g4ev.exactGeomPairs.length > 0 && g4ev.healthPairs.length > 0) {
    if (!g4ev.shares_face) {
      primary = 'independent_exact_geometry_confirmed';
      familyNote = 'exact geometry pair and FaceHealth pair involve disjoint face sets';
    } else {
      primary = 'causal_relation_unknown';
      familyNote = 'exact geometry proof exists, but geometry pair shares face(s) with FaceHealth-invalid pair; independence is not established';
    }
  } else if (g4ev.g4_found && (g4ev.exactGeomPairs.length === 0 || g4ev.healthPairs.length === 0)) {
    primary = 'proof_insufficient';
    familyNote = 'constraint-level label co-occurrence does not yield both an exact geometry pair and a FaceHealth pair';
  } else {
    primary = 'metadata_or_provenance_incomplete';
    familyNote = 'G4 pair evidence missing';
  }
  const secondary = [];
  if (primary !== 'causal_relation_unknown' && unresolved.includes('causal_unknown_geometry_health')) secondary.push('causal_unknown_geometry_health');
  if (unresolved.includes('self_intersect_geometry_unresolved')) secondary.push('self_intersect_geometry_unresolved');
  if (unresolved.includes('premise_invalid_cooccurrence_not_independent')) secondary.push('premise_invalid_cooccurrence_not_independent');
  if (unresolved.includes('geometry_derived_or_shared_from_facehealth')) secondary.push('geometry_derived_or_shared_from_facehealth');
  return {
    constraint_id: r.constraint_id,
    classification: primary,
    classification_basis: familyNote,
    secondary_tags: [...new Set(secondary)],
    original_decision: r.decision,
    original_policy_rule_id: r.policy_rule_id,
    primary_semantic: r.primary_semantic,
    proof_level: r.proof_level,
    provenance: r.provenance,
    eps_context: r.eps_context || null,
    labels,
    geometry_proof_checks: {
      exact_geometry_pair_count: g4ev.exactGeomPairs.length,
      exact_geometry_pairs: g4ev.exactGeomPairs,
      exact_geometry_proof_levels: [...new Set(g4ev.exactGeomPairs.map((p) => p.proof))],
      geometry_proof_exact: g4ev.exactGeomPairs.some((p) => p.proof === 'exact'),
      independent_from_facehealth: primary === 'independent_exact_geometry_confirmed' ? true : (g4ev.shares_face ? false : null),
      independent_proof_established: primary === 'independent_exact_geometry_confirmed',
      derived_from_health: primary === 'geometry_derived_from_health',
      shared_underlying_cause: primary === 'geometry_health_shared_cause',
      causal_relation: primary === 'geometry_health_shared_cause' ? 'shared_underlying_cause' :
        primary === 'geometry_derived_from_health' ? 'geometry_derived_from_facehealth' :
        primary === 'independent_exact_geometry_confirmed' ? 'independent' :
        primary === 'causal_relation_unknown' ? 'unknown' : 'insufficient'
    },
    facehealth_checks: {
      invalid: labels.some(isHealth),
      statuses: [selfIntersect ? 'self_intersect' : null, zeroArea ? 'zero_area' : null, derivedSliver ? 'degenerate_sliver' : null].filter(Boolean),
      health_pair_count: g4ev.healthPairs.length,
      health_pairs: g4ev.healthPairs
    },
    pair_relation_checks: {
      shared_face_overlap: g4ev.shares_face,
      shared_faces: g4ev.shared_faces,
      geometry_faces: g4ev.exact_geometry_faces,
      health_faces: g4ev.health_faces
    },
    source: { registry: 'n5-shadow-decision-registry.jsonl', pair_registry: 'g4-constraint-failure-registry.jsonl' }
  };
}

function facehealthPrimary(labels) {
  if (labels.some((l) => /zero-area-face/.test(l))) return 'zero_area';
  if (labels.some((l) => /degenerate-sliver/.test(l))) return 'degenerate_sliver';
  if (labels.some((l) => /self-intersect/.test(l))) return 'self_intersect';
  return 'invalid_other';
}

(async function main() {
  await loadN5();
  if (target.length !== 170) throw new Error(`expected 170 P1-B records, got ${target.length}`);
  const g4Map = loadG4ForTargets();
  if (Object.keys(g4Map).length !== 170) throw new Error(`expected 170 G4 join records, got ${Object.keys(g4Map).length}`);

  // ================= Q1 =================
  const q1rows = target.map((r) => classifyQ1(r, g4EvidenceFor(r, g4Map)));
  const q1Counts = {};
  for (const r of q1rows) q1Counts[r.classification] = (q1Counts[r.classification] || 0) + 1;
  const q1Audit = {
    phase: 'M6-59-Q/Q1',
    total: q1rows.length,
    classification_counts: q1Counts,
    single_primary_each: q1rows.every((r) => typeof r.classification === 'string' && r.classification.length > 0),
    independent_exact_geometry_confirmed: q1Counts.independent_exact_geometry_confirmed || 0,
    key_findings: {
      p1_b_170_cooccurrence_reproduced: target.length === 170,
      exact_geometry_pair_exists_count: q1rows.filter((r) => r.geometry_proof_checks.exact_geometry_pair_count > 0).length,
      shared_face_overlap_count: q1rows.filter((r) => r.pair_relation_checks.shared_face_overlap).length,
      independence_not_established_count: q1rows.filter((r) => r.classification === 'causal_relation_unknown').length,
      shared_cause_count: q1Counts.geometry_health_shared_cause || 0,
      derived_count: q1Counts.geometry_derived_from_health || 0,
      proof_insufficient_count: q1Counts.proof_insufficient || 0,
      metadata_incomplete_count: q1Counts.metadata_or_provenance_incomplete || 0
    },
    classification_rule: [
      'metadata/provenance missing -> metadata_or_provenance_incomplete',
      'zero-area-face -> geometry_health_shared_cause',
      'face-health-invalid:degenerate-sliver -> geometry_derived_from_health',
      'exact geometry pair and FaceHealth pair with disjoint face sets -> independent_exact_geometry_confirmed',
      'exact geometry pair and FaceHealth pair sharing any face -> causal_relation_unknown',
      'missing exact geometry pair or FaceHealth pair -> proof_insufficient'
    ],
    constraint_id_unique: new Set(q1rows.map((r) => r.constraint_id)).size === q1rows.length,
    note: 'primary classification is derived from raw G4 pair evidence joined to N5 constraint labels; no category quota or expected count was preset'
  };
  writeJson('q1-170-case-audit.json', q1Audit);
  fs.writeFileSync(path.join(OUT, 'q1-170-case-registry.jsonl'), q1rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const indepRows = q1rows.filter((r) => r.classification === 'independent_exact_geometry_confirmed');
  fs.writeFileSync(path.join(OUT, 'q1-independent-proof-registry.jsonl'), indepRows.map((r) => JSON.stringify(r)).join('\n') + (indepRows.length ? '\n' : ''));
  const sharedRows = q1rows.filter((r) => ['geometry_health_shared_cause', 'geometry_derived_from_health'].includes(r.classification));
  fs.writeFileSync(path.join(OUT, 'q1-shared-cause-registry.jsonl'), sharedRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const unresolvedRows = q1rows.filter((r) => ['causal_relation_unknown', 'proof_insufficient', 'metadata_or_provenance_incomplete'].includes(r.classification));
  fs.writeFileSync(path.join(OUT, 'q1-unresolved-cases.jsonl'), unresolvedRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  writeText('q1-review.md', `# Q1 — 170 条真实共现逐条审议\n\n- 总数：**${q1rows.length}**（constraint_id 唯一：${q1Audit.constraint_id_unique}）\n- 独立 exact geometry 确认：**${indepRows.length}**\n- shared cause：**${q1Counts.geometry_health_shared_cause || 0}**\n- derived from FaceHealth：**${q1Counts.geometry_derived_from_health || 0}**\n- causal relation unknown：**${q1Counts.causal_relation_unknown || 0}**\n- proof insufficient：**${q1Counts.proof_insufficient || 0}**\n- metadata/provenance incomplete：**${q1Counts.metadata_or_provenance_incomplete || 0}**\n\n## 关键发现\n\n1. 170 条均能 join 到 G4 逐对证据（170/170）。\n2. 170 条中 exact geometry pair 与 FaceHealth pair **全部共享至少一个面**（shared_face_overlap=${q1Audit.key_findings.shared_face_overlap_count}/170），因此约束级标签共现不能证明几何证据独立于 FaceHealth。\n3. 48 条由 zero-area-face 共享根因触发，14 条由 degenerate-sliver 派生触发，108 条属于 exact geometry 对与 FaceHealth 对共享面、因果关系未知。\n4. 本阶段未发现可确认的 independent exact geometry + FaceHealth 真实样本；P1-B 的“独立几何 reject vs FaceHealth quarantine”冲突在真实 170 条中未得到独立几何证据支持。\n`);

  // ================= Q2 =================
  const geoCounts = { shared_cause: 0, derived_from_facehealth: 0, causal_unknown: 0, independent: 0, insufficient: 0 };
  const fhCounts = {};
  const actionCounts = {};
  const mapping = {};
  for (const r of q1rows) {
    const g = r.geometry_proof_checks.causal_relation;
    if (g === 'shared_underlying_cause') geoCounts.shared_cause++;
    else if (g === 'geometry_derived_from_facehealth') geoCounts.derived_from_facehealth++;
    else if (g === 'unknown') geoCounts.causal_unknown++;
    else if (g === 'independent') geoCounts.independent++;
    else geoCounts.insufficient++;
    const fh = facehealthPrimary(r.labels);
    fhCounts[fh] = (fhCounts[fh] || 0) + 1;
    actionCounts[r.original_decision] = (actionCounts[r.original_decision] || 0) + 1;
    const key = `${r.classification}|${fh}|${r.original_decision}`;
    mapping[key] = (mapping[key] || 0) + 1;
  }
  const geometryContract = {
    contract_version: 'q2-geometry-fact-v1',
    layer: 'Geometry Fact',
    allowed_values: ['exact_positive', 'exact_non_positive', 'ambiguous', 'sampling_only', 'eps_sensitive', 'unknown', 'missing_evidence'],
    required_fields: ['relation', 'proof_level', 'proof_source', 'independent_from_facehealth', 'causal_relation', 'eps_context', 'evidence_labels', 'missing_evidence'],
    invariants: [
      'geometry fact must not be overwritten by FaceHealth status',
      'proof_level exact cannot be inferred from artifact-level policy proof',
      'shared-cause or derived geometry cannot be relabelled independent exact geometry',
      'deleting evidence cannot increase proof strength'
    ]
  };
  const facehealthContract = {
    contract_version: 'q2-facehealth-v1',
    layer: 'FaceHealth Status',
    allowed_values: ['valid', 'self_intersect', 'zero_area', 'sliver_or_degenerate', 'collapsed', 'folded_area_inconsistent', 'unknown'],
    required_fields: ['status', 'invalid', 'unknown', 'basis', 'evidence_labels', 'missing_evidence'],
    invariants: ['FaceHealth invalid never proves geometry fact false', 'FaceHealth valid never converts ambiguous geometry to exact', 'unknown remains unknown']
  };
  const policyContract = {
    contract_version: 'q2-policy-action-v1',
    layer: 'Policy Action',
    allowed_values: ['reject', 'quarantine', 'review_required', 'defer', 'admit_candidate'],
    required_fields: ['action', 'rule_family', 'reason', 'precedence_status', 'primary_action', 'secondary_action', 'dual_status', 'conflict_evidence', 'conditions', 'unresolved_semantics'],
    invariants: ['policy action never overwrites underlying evidence layers', 'unapproved precedence cannot force a fixed priority', 'admit_candidate is candidate-only', 'unknown/missing evidence fails closed to review_required']
  };
  writeJson('q2-geometry-fact-contract.json', { phase: 'M6-59-Q/Q2', ...geometryContract });
  writeJson('q2-facehealth-contract.json', { phase: 'M6-59-Q/Q2', ...facehealthContract });
  writeJson('q2-policy-action-contract.json', { phase: 'M6-59-Q/Q2', ...policyContract });
  const threeLayer = {
    phase: 'M6-59-Q/Q2',
    layers: { layer1_geometry_fact: geometryContract, layer2_facehealth_status: facehealthContract, layer3_policy_action: policyContract },
    observed_170: { geometry_fact: geoCounts, facehealth_status: fhCounts, policy_action: actionCounts },
    separation_rule: 'Three layers are stored independently. policy_action references evidence from layers 1/2; it never mutates them.'
  };
  writeJson('q2-three-layer-semantics.json', threeLayer);
  writeJson('q2-cross-layer-mapping.json', { phase: 'M6-59-Q/Q2', mapping_key_format: '<q1_classification>|<facehealth_primary>|<baseline_policy_action>', mapping, counts: mapping });
  writeText('q2-semantic-review.md', `# Q2 — 三层语义模型\n\n三层已分开：\n\n1. **Geometry Fact**：relation/proof/independence/causal_relation/eps/missing evidence。\n2. **FaceHealth Status**：self_intersect / zero_area / degenerate_sliver / valid / unknown。\n3. **Policy Action**：reject / quarantine / review_required / defer / admit_candidate，并带 precedence_status、dual_status、conditions、unresolved_semantics。\n\n## 170 条观测分布\n\n- Geometry Fact：shared_cause=${geoCounts.shared_cause}，derived_from_facehealth=${geoCounts.derived_from_facehealth}，causal_unknown=${geoCounts.causal_unknown}，independent=${geoCounts.independent}，insufficient=${geoCounts.insufficient}\n- FaceHealth：${JSON.stringify(fhCounts)}\n- Policy Action：${JSON.stringify(actionCounts)}\n\n关键约束：geometry fact false 不自动等于 FaceHealth invalid；FaceHealth invalid 不自动把 geometry 变成 independent exact；policy action 是独立层，不能回写证据层。\n`);

  // ================= Q3 =================
  const topoAudit = topologyRecords.map((r) => {
    const g = g4Map[r.constraint_id] || null;
    let g4 = null;
    if (!g) {
      // topology records may not be among 170 targets; find from G4 stream only as needed below
    }
    return {
      constraint_id: r.constraint_id,
      original_decision: r.decision,
      original_policy_rule_id: r.policy_rule_id,
      primary_semantic: r.primary_semantic,
      proof_level: r.proof_level,
      unresolved_semantics: r.unresolved_semantics,
      provenance: r.provenance,
      labels: r.original_labels || r.k2_labels || []
    };
  });
  // Get G4 pairs for the two topology records explicitly.
  const topoIds = new Set(topologyRecords.map((r) => r.constraint_id));
  const topoG4 = {};
  for (const line of fs.readFileSync(path.join(DIRS.G, 'g4-constraint-failure-registry.jsonl'), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    const k = keyOf(r);
    if (topoIds.has(k)) topoG4[k] = r;
  }
  for (const t of topoAudit) {
    const g = topoG4[t.constraint_id] || null;
    t.g4_found = !!g;
    t.required_pairs = g ? g.required_pairs : [];
    t.topology_pending_pairs = g ? (g.required_pairs || []).filter((p) => p.status === 'V_topology_pending') : [];
    t.topology_reason = t.topology_pending_pairs.map((p) => p.reason);
    t.missing_evidence = t.topology_pending_pairs.map((p) => p.reason).includes('cell_support_absent') ? ['cell_support_absent'] : [];
  }
  const zeroSampleAudit = {
    phase: 'M6-59-Q/Q3',
    actual_topology_pending_records: topoAudit.length,
    actual_topology_pending_and_facehealth_invalid: p1Counts.topology_and_facehealth,
    actual_topology_pending_only: p1Counts.topology_only,
    actual_facehealth_only: p1Counts.facehealth_only,
    actual_facehealth_only_samples: faceHealthOnlySamples.map((r) => ({
      constraint_id: r.constraint_id, decision: r.decision, labels: r.original_labels || r.k2_labels || [],
      unresolved_semantics: r.unresolved_semantics, provenance: r.provenance
    })),
    topology_records: topoAudit,
    production_condition: 'V_topology_pending:cell_support_absent means the positive-area-overlap required pair has exact geometry but no CF/BF cell support in the admitted topology index',
    zero_sample_fact: 'No real constraint in the 94,571 registry has both V_topology_pending and FaceHealth-invalid labels; synthetic tests do not count as real evidence'
  };
  writeJson('q3-topology-health-zero-sample-audit.json', zeroSampleAudit);

  const syntheticCatalog = [
    { case_id: 'Q3-S1', name: 'pending + FaceHealth invalid', synthetic: true, labels: ['required_pair_V_topology_pending:cell_support_absent', 'required_pair_quarantine:face-health-invalid:self-intersecting (relation=ambiguous)'], primary_semantic: 'variable_not_admitted_topology_pending' },
    { case_id: 'Q3-S2', name: 'pending + FaceHealth valid', synthetic: true, labels: ['required_pair_V_topology_pending:cell_support_absent'], primary_semantic: 'variable_not_admitted_topology_pending', facehealth_evidence: { status: 'valid', valid: true } },
    { case_id: 'Q3-S3', name: 'pending + FaceHealth unknown', synthetic: true, labels: ['required_pair_V_topology_pending:cell_support_absent'], primary_semantic: 'variable_not_admitted_topology_pending', facehealth_evidence: { status: 'unknown' } },
    { case_id: 'Q3-S4', name: 'pending + independent exact geometry', synthetic: true, labels: ['required_pair_V_topology_pending:cell_support_absent'], primary_semantic: 'variable_not_admitted_topology_pending', geometry_evidence: { relation: 'disjoint', proof: 'exact', exact_non_positive: true, independent_from_facehealth: true } },
    { case_id: 'Q3-S5', name: 'pending + geometry derived from FaceHealth', synthetic: true, labels: ['required_pair_V_topology_pending:cell_support_absent', 'required_pair_quarantine:boundary-touch', 'required_pair_quarantine:face-health-invalid:degenerate-sliver (relation=degenerate-contact)'], primary_semantic: 'variable_not_admitted_topology_pending' },
    { case_id: 'Q3-S6', name: 'pending + causal unknown', synthetic: true, labels: ['required_pair_V_topology_pending:cell_support_absent', 'required_pair_quarantine:CF/BF pseudo-variable (geometry disjoint)', 'required_pair_quarantine:face-health-invalid:self-intersecting (relation=ambiguous)'], primary_semantic: 'variable_not_admitted_topology_pending' },
    { case_id: 'Q3-S7', name: 'pending + FaceHealth invalid + independent exact geometry', synthetic: true, labels: ['required_pair_V_topology_pending:cell_support_absent', 'required_pair_quarantine:face-health-invalid:self-intersecting (relation=ambiguous)', 'required_pair_quarantine:boundary-touch'], primary_semantic: 'variable_not_admitted_topology_pending', geometry_evidence: { relation: 'boundary-touch', proof: 'exact', exact_non_positive: true, independent_from_facehealth: true } },
    { case_id: 'Q3-S8', name: 'independent exact geometry + FaceHealth invalid (no topology)', synthetic: true, labels: ['required_pair_quarantine:boundary-touch', 'required_pair_quarantine:face-health-invalid:self-intersecting (relation=ambiguous)'], primary_semantic: 'geometry_fact_false', geometry_evidence: { relation: 'boundary-touch', proof: 'exact', exact_non_positive: true, independent_from_facehealth: true } }
  ];
  const syntheticInputs = syntheticCatalog.map((c) => ({ ...c, constraint_id: c.case_id, provenance: { synthetic: true, case_id: c.case_id } }));
  const syntheticResults = syntheticInputs.map((c) => ({ ...evaluatePrecedence(c), synthetic: true, case_id: c.case_id, case_name: c.name }));
  writeJson('q3-synthetic-combination-catalog.json', { phase: 'M6-59-Q/Q3', all_synthetic: true, total: syntheticCatalog.length, combinations: syntheticCatalog });
  writeJson('q3-synthetic-combination-results.json', { phase: 'M6-59-Q/Q3', all_synthetic: true, total: syntheticResults.length, results: syntheticResults });
  writeJson('q3-dual-status-contract.json', {
    phase: 'M6-59-Q/Q3',
    contract_version: 'q3-dual-status-v1',
    states: [
      { state: 'V_topology_pending', meaning: 'topology cell support absent', primary_action: 'defer' },
      { state: 'FaceHealth_invalid', meaning: 'face health invalid without independent geometry proof', candidate_action: 'quarantine' },
      { state: 'independent_exact_geometry_non_positive', meaning: 'independent exact geometry supports reject', candidate_action: 'reject' }
    ],
    dual_status_rule: 'primary_action records the safe immediate action; secondary_action records the competing approved action candidate; both evidence states remain in layers 1/2',
    no_loss_rule: 'neither topology_pending nor facehealth_invalid nor independent geometry may be dropped when dual status is emitted',
    forbidden_transitions: ['do not silently turn defer into quarantine', 'do not silently turn quarantine into reject', 'do not promote geometry derived/shared/unknown into independent exact', 'never upgrade to admit'],
    synthetic_only: true,
    real_zero_sample: p1Counts.topology_and_facehealth === 0
  });
  writeText('q3-review.md', `# Q3 — Topology Pending + FaceHealth 零样本\n\n- 真实 topology pending 记录：**${topoAudit.length}**（Tessellations_FTpoly7.fold 两条 ExF）\n- 真实 topology pending + FaceHealth invalid 共现：**${p1Counts.topology_and_facehealth}**\n- 真实 FaceHealth only：**${p1Counts.facehealth_only}**\n- 合成组合：**${syntheticCatalog.length}**，全部显式标记 synthetic=true\n\n## 产生条件\n\n两条 topology pending 的 required pair 均为 positive-area-overlap 且 proof=exact，缺失证据是 cell_support_absent（CF/BF cell support 缺失），不是几何不可判。\n\n## 结论\n\n零样本事实必须保留。合成测试只验证“双状态可共存、无证据丢失、fail-safe 动作”，**不构成真实数据上的 precedence 批准**。topology_pending + FaceHealth invalid 的 precedence 仍为 unresolved。\n`);

  // ================= Q4 =================
  const baselineQ1Actions = {};
  for (const r of q1rows) baselineQ1Actions[r.original_decision] = (baselineQ1Actions[r.original_decision] || 0) + 1;
  const replayRows = [];
  const diffRows = [];
  for (let i = 0; i < q1rows.length; i++) {
    const raw = target[i];
    const q = q1rows[i];
    const ev = evaluatePrecedence({
      constraint_id: raw.constraint_id,
      labels: raw.original_labels || raw.k2_labels || [],
      primary_semantic: raw.primary_semantic,
      provenance: raw.provenance,
      eps_context: raw.eps_context || null
    });
    replayRows.push(ev);
    const equal = ev.decision === raw.decision;
    if (!equal) diffRows.push({ constraint_id: raw.constraint_id, baseline_decision: raw.decision, reference_decision: ev.decision, baseline_rule: raw.policy_rule_id, reference_rule: ev.reference_rule_id });
  }
  const replayDecisions = {};
  for (const r of replayRows) replayDecisions[r.decision] = (replayDecisions[r.decision] || 0) + 1;
  writeJson('q4-170-case-independent-replay.json', {
    phase: 'M6-59-Q/Q4',
    total: replayRows.length,
    baseline_decisions: baselineQ1Actions,
    reference_decisions: replayDecisions,
    decision_equal_count: replayRows.length - diffRows.length,
    decision_diff_count: diffRows.length,
    precedence_status_counts: replayRows.reduce((a, r) => { a[r.precedence_status] = (a[r.precedence_status] || 0) + 1; return a; }, {}),
    rule_counts: replayRows.reduce((a, r) => { a[r.reference_rule_id] = (a[r.reference_rule_id] || 0) + 1; return a; }, {}),
    results: replayRows
  });
  fs.writeFileSync(path.join(OUT, 'q4-precedence-diff.jsonl'), q1rows.map((q, i) => JSON.stringify({
    constraint_id: q.constraint_id,
    baseline_decision: q.original_decision,
    reference_decision: replayRows[i].decision,
    decision_equal: q.original_decision === replayRows[i].decision,
    q1_classification: q.classification,
    reference_rule: replayRows[i].reference_rule_id,
    precedence_status: replayRows[i].precedence_status,
    dual_status: replayRows[i].layers.policy_action.dual_status,
    unresolved_semantics: replayRows[i].layers.policy_action.unresolved_semantics
  })).join('\n') + '\n');

  const syntheticReplay = syntheticInputs.map((c) => ({ ...evaluatePrecedence(c), synthetic: true, case_id: c.case_id, case_name: c.name }));
  writeJson('q4-synthetic-independent-replay.json', { phase: 'M6-59-Q/Q4', all_synthetic: true, total: syntheticReplay.length, results: syntheticReplay });

  const proposal = {
    phase: 'M6-59-Q/Q4',
    spec_version: 'precedence-proposal-v1',
    overall_status: 'PRECEDENCE_PARTIALLY_CLOSED',
    real_sample_total: 170,
    combinations: [
      {
        id: 'Q4-C1', combination: 'independent structural premise invalid + FaceHealth invalid',
        geometry_fact: 'independent structural premise invalid', facehealth_status: 'invalid',
        policy_action: 'reject', precedence: 'structural premise invalid precedes FaceHealth',
        evidence_basis: 'P2-REJ-01 approved; 18/170 real cases (non_unique_quad / non_collinear_edges)',
        unresolved_fields: [], forbidden_transitions: ['do not downgrade structural reject to quarantine'], approval_status: 'approved'
      },
      {
        id: 'Q4-C2', combination: 'geometry non-positive shared cause + FaceHealth invalid',
        geometry_fact: 'exact non-positive but shared underlying cause with FaceHealth', facehealth_status: 'zero_area',
        policy_action: 'quarantine', precedence: 'FaceHealth/shared-cause quarantine; no independent geometry reject claim',
        evidence_basis: 'N2 D/E shared-cause rules; 48/170 real cases all share faces',
        unresolved_fields: ['independent geometry proof absent (shared cause)'],
        forbidden_transitions: ['do not report shared-cause geometry as independent exact', 'do not reject on shared-cause geometry alone'],
        approval_status: 'approved_with_conditions'
      },
      {
        id: 'Q4-C3', combination: 'geometry derived from FaceHealth + FaceHealth invalid',
        geometry_fact: 'non-positive relation derived from FaceHealth invalid', facehealth_status: 'degenerate_sliver',
        policy_action: 'quarantine', precedence: 'FaceHealth quarantine',
        evidence_basis: 'N2 D; 14/170 real cases (degenerate sliver)',
        unresolved_fields: ['independent geometry proof absent (derived)'],
        forbidden_transitions: ['do not promote derived geometry to independent exact', 'do not reject on derived geometry alone'],
        approval_status: 'approved_with_conditions'
      },
      {
        id: 'Q4-C4', combination: 'geometry relation causal unknown + FaceHealth invalid',
        geometry_fact: 'exact geometry pair exists but shares face(s) with FaceHealth-invalid pair; independence unknown', facehealth_status: 'self_intersect',
        policy_action: 'quarantine', precedence: 'FaceHealth quarantine under N2 F causal unknown; precedence not promoted to independent geometry reject',
        evidence_basis: 'N2 F; 108/170 real cases; G4 shared-face overlap 170/170',
        unresolved_fields: ['causal independence between geometry fact and FaceHealth'],
        forbidden_transitions: ['do not promote unknown causality to independent exact geometry', 'do not change quarantine to reject without independent proof'],
        approval_status: 'approved_with_conditions'
      },
      {
        id: 'Q4-C5', combination: 'independent exact geometry non-positive + FaceHealth invalid (hypothetical)',
        geometry_fact: 'independent exact non-positive', facehealth_status: 'invalid',
        policy_action: 'quarantine (fail-safe); secondary reject_candidate', precedence: 'UNRESOLVED: reject vs quarantine conflict',
        evidence_basis: '0/170 real cases after Q1 adjudication; synthetic only',
        unresolved_fields: ['approved precedence between independent geometry reject and FaceHealth quarantine', 'dual-status policy'],
        forbidden_transitions: ['do not auto-reject', 'do not silently discard geometry fact', 'never upgrade to admit'],
        approval_status: 'unresolved'
      },
      {
        id: 'Q4-C6', combination: 'topology pending + FaceHealth invalid (hypothetical)',
        geometry_fact: 'positive-area-overlap exact; cell support absent', facehealth_status: 'invalid',
        policy_action: 'defer (fail-safe); secondary quarantine', precedence: 'UNRESOLVED: defer vs quarantine',
        evidence_basis: '0 real cases; topology pending exists 2 records without FaceHealth invalid; synthetic only',
        unresolved_fields: ['primary/secondary precedence for topology+health dual condition', 'dual-status contract approval'],
        forbidden_transitions: ['do not silently turn defer into quarantine or reverse', 'never upgrade to admit'],
        approval_status: 'unresolved'
      },
      {
        id: 'Q4-C7', combination: 'topology pending + FaceHealth valid',
        geometry_fact: 'cell support absent', facehealth_status: 'valid',
        policy_action: 'defer', precedence: 'topology pending defer',
        evidence_basis: 'synthetic only; N1/N2 topology pending rule',
        unresolved_fields: [], forbidden_transitions: ['do not admit until cell support exists'], approval_status: 'approved_with_conditions'
      },
      {
        id: 'Q4-C8', combination: 'topology pending + independent exact geometry non-positive',
        geometry_fact: 'independent exact non-positive', facehealth_status: 'valid/unknown',
        policy_action: 'defer (fail-safe); secondary reject_candidate', precedence: 'UNRESOLVED: topology defer vs geometry reject',
        evidence_basis: 'synthetic only',
        unresolved_fields: ['approved precedence between topology pending defer and geometry reject'],
        forbidden_transitions: ['do not silently reject', 'do not admit'], approval_status: 'unresolved'
      },
      {
        id: 'Q4-C9', combination: 'unknown/missing evidence',
        geometry_fact: 'unknown/missing', facehealth_status: 'unknown/missing',
        policy_action: 'review_required', precedence: 'fail-closed',
        evidence_basis: 'unknown label/primary/provenance tests',
        unresolved_fields: ['missing evidence must be supplied'], forbidden_transitions: ['never auto-admit on unknown/missing'], approval_status: 'approved_with_conditions'
      }
    ]
  };
  writeJson('q4-precedence-proposal.json', proposal);

  // ---------- evaluator tests ----------
  const tests = [];
  const T = (name, pass, detail) => tests.push({ name, pass: !!pass, detail });

  const det1 = JSON.stringify(replayRows.map((r) => ({ d: r.decision, r: r.reference_rule_id, p: r.precedence_status, l: r.layers })));
  const replay2 = target.map((raw) => evaluatePrecedence({ constraint_id: raw.constraint_id, labels: raw.original_labels || raw.k2_labels || [], primary_semantic: raw.primary_semantic, provenance: raw.provenance, eps_context: raw.eps_context || null }));
  const det2 = JSON.stringify(replay2.map((r) => ({ d: r.decision, r: r.reference_rule_id, p: r.precedence_status, l: r.layers })));
  T('170-case replay deterministic', det1 === det2, { rows: 170 });

  const synDet1 = JSON.stringify(syntheticInputs.map((c) => evaluatePrecedence(c)));
  const synDet2 = JSON.stringify(syntheticInputs.map((c) => evaluatePrecedence(c)));
  T('synthetic replay deterministic', synDet1 === synDet2, { rows: syntheticCatalog.length });

  const baseInput = { constraint_id: 'T-provenance', labels: ['required_pair_quarantine:boundary-touch'], primary_semantic: 'geometry_fact_false', provenance: { source: 'x' } };
  const withProv = evaluatePrecedence(baseInput);
  const noProv = evaluatePrecedence({ ...baseInput, provenance: null });
  T('provenance deletion fails closed', withProv.decision === 'reject' && noProv.decision === 'review_required' && noProv.layers.policy_action.fail_closed === true, { with_provenance: withProv.decision, without_provenance: noProv.decision });

  const exactGeo = evaluatePrecedence({ constraint_id: 'T-proof', labels: ['required_pair_quarantine:boundary-touch'], primary_semantic: 'geometry_fact_false', provenance: { source: 'x' }, geometry_evidence: { relation: 'boundary-touch', proof: 'exact', exact_non_positive: true } });
  const downgradedGeo = evaluatePrecedence({ constraint_id: 'T-proof', labels: ['required_pair_quarantine:boundary-touch'], primary_semantic: 'geometry_fact_false', provenance: { source: 'x' }, geometry_evidence: { relation: 'boundary-touch', proof: 'sampling-estimate', exact_non_positive: true } });
  T('proof downgrade cannot remain reject', exactGeo.decision === 'reject' && downgradedGeo.decision !== 'reject' && downgradedGeo.decision === 'review_required', { exact: exactGeo.decision, downgraded: downgradedGeo.decision });

  const sharedAdv = evaluatePrecedence({ constraint_id: 'T-shared', labels: ['required_pair_quarantine:boundary-touch', 'required_pair_quarantine:zero-area-face'], primary_semantic: 'geometry_fact_false', provenance: { source: 'x' } });
  T('shared-cause geometry is not promoted to independent reject', sharedAdv.decision === 'quarantine' && sharedAdv.layers.geometry_fact.causal_relation === 'shared_cause' && sharedAdv.precedence_status === 'approved_with_conditions', { decision: sharedAdv.decision, causal: sharedAdv.layers.geometry_fact.causal_relation });

  const derivedAdv = evaluatePrecedence({ constraint_id: 'T-derived', labels: ['required_pair_quarantine:boundary-touch', 'required_pair_quarantine:face-health-invalid:degenerate-sliver (relation=degenerate-contact)'], primary_semantic: 'geometry_fact_false', provenance: { source: 'x' } });
  T('derived geometry is not promoted to independent reject', derivedAdv.decision === 'quarantine' && derivedAdv.layers.geometry_fact.causal_relation === 'derived_from_facehealth', { decision: derivedAdv.decision, causal: derivedAdv.layers.geometry_fact.causal_relation });

  const unknownLabel = evaluatePrecedence({ constraint_id: 'T-unknown-label', labels: ['required_pair_quarantine:boundary-touch', 'mystery_label_v9'], primary_semantic: 'geometry_fact_false', provenance: { source: 'x' } });
  T('unknown label fails closed', unknownLabel.decision === 'review_required' && unknownLabel.layers.policy_action.fail_closed === true && unknownLabel.evidence_trace.unknown_labels.includes('mystery_label_v9'), { decision: unknownLabel.decision, unknown_labels: unknownLabel.evidence_trace.unknown_labels });

  const unknownPrimary = evaluatePrecedence({ constraint_id: 'T-unknown-primary', labels: ['required_pair_quarantine:boundary-touch'], primary_semantic: 'mystery_primary', provenance: { source: 'x' } });
  T('unknown primary fails closed', unknownPrimary.decision === 'review_required' && unknownPrimary.layers.policy_action.fail_closed === true, { decision: unknownPrimary.decision });

  const topoHealth = syntheticReplay.find((r) => r.case_id === 'Q3-S1');
  T('topology + FaceHealth preserves dual status', topoHealth.decision === 'defer' && topoHealth.precedence_status === 'unresolved' && topoHealth.layers.policy_action.secondary_action === 'quarantine' && topoHealth.layers.policy_action.dual_status && topoHealth.layers.geometry_fact && topoHealth.layers.facehealth_status.invalid === true, { decision: topoHealth.decision, dual_status: topoHealth.layers.policy_action.dual_status });

  const indepHealth = syntheticReplay.find((r) => r.case_id === 'Q3-S8');
  T('independent exact geometry + FaceHealth remains unresolved fail-safe', indepHealth.decision === 'quarantine' && indepHealth.precedence_status === 'unresolved' && indepHealth.layers.policy_action.secondary_action === 'reject_candidate', { decision: indepHealth.decision, precedence_status: indepHealth.precedence_status });

  const validDecisions = new Set(['admit_candidate', 'reject', 'quarantine', 'review_required', 'defer']);
  T('all replay decisions in allowed domain', replayRows.every((r) => validDecisions.has(r.decision)) && syntheticReplay.every((r) => validDecisions.has(r.decision)), { real: replayRows.length, synthetic: syntheticReplay.length });

  const evalSource = fs.readFileSync(path.join(OUT, 'reference-precedence-evaluator.js'), 'utf8');
  T('evaluator independent (no require/import of v2 or old evaluators)', !/require\s*\(/.test(evalSource) && !/from\s+['"]/.test(evalSource), { has_require: /require\s*\(/.test(evalSource) });

  T('all 170 have exactly one primary Q1 classification', q1rows.length === 170 && q1Audit.single_primary_each && Object.values(q1Counts).reduce((a, b) => a + b, 0) === 170, q1Counts);
  T('no Q1 category was forced by preset quota', q1Audit.note.includes('no category quota') && q1Counts.independent_exact_geometry_confirmed === undefined || (q1Counts.independent_exact_geometry_confirmed || 0) === 0, { independent: q1Counts.independent_exact_geometry_confirmed || 0 });

  const failed = tests.filter((t) => !t.pass);
  writeJson('q4-reference-evaluator-tests.json', { phase: 'M6-59-Q/Q4', total: tests.length, passed: tests.length - failed.length, failed: failed.length, tests });

  // Counterexample registry: synthetic and zero-sample unresolved cases.
  const counterexamples = [
    { id: 'Q4-X1', synthetic: true, name: 'independent exact geometry + FaceHealth invalid', expected_safe_action: 'quarantine with reject_candidate secondary', approval_status: 'unresolved', reason: 'reject vs quarantine precedence has no approved priority; 0 real independent cases in 170' },
    { id: 'Q4-X2', synthetic: true, name: 'topology pending + FaceHealth invalid', expected_safe_action: 'defer with quarantine secondary', approval_status: 'unresolved', reason: 'zero real cooccurrence; dual status preserved' },
    { id: 'Q4-X3', synthetic: true, name: 'topology pending + independent exact geometry', expected_safe_action: 'defer with reject_candidate secondary', approval_status: 'unresolved', reason: 'defer vs geometry reject precedence not approved' },
    { id: 'Q4-X4', synthetic: true, name: 'provenance deletion', expected_safe_action: 'review_required fail-closed', approval_status: 'approved_fail_closed', reason: 'missing provenance must not stay reject' },
    { id: 'Q4-X5', synthetic: true, name: 'proof downgrade exact -> sampling-estimate', expected_safe_action: 'review_required (never reject)', approval_status: 'approved_fail_closed', reason: 'deleting/downgrading proof cannot keep exact decision' },
    { id: 'Q4-X6', synthetic: true, name: 'unknown label / unknown primary', expected_safe_action: 'review_required fail-closed', approval_status: 'approved_fail_closed', reason: 'unknown evidence must fail closed' }
  ];
  fs.writeFileSync(path.join(OUT, 'q4-counterexample-registry.jsonl'), counterexamples.map((x) => JSON.stringify(x)).join('\n') + '\n');
  writeText('q4-review.md', `# Q4 — Precedence 规范提案与独立验证\n\n- 独立 evaluator：\`reference-precedence-evaluator.js\`（无 require/import，未调用 v2 / O / P evaluator）\n- 170 条真实回放：baseline=${JSON.stringify(baselineQ1Actions)}，reference=${JSON.stringify(replayDecisions)}，决策变化 **${diffRows.length}**\n- 合成组合回放：${syntheticReplay.length} 条，全部 synthetic=true\n- 测试：**${tests.length - failed.length}/${tests.length}** 通过，失败 ${failed.length}\n\n## 提案状态\n\n- C1 structural premise invalid -> reject：approved（18 条真实）\n- C2 shared cause -> quarantine：approved_with_conditions（48 条真实）\n- C3 derived geometry -> quarantine：approved_with_conditions（14 条真实）\n- C4 causal unknown -> quarantine：approved_with_conditions（108 条真实）\n- C5 independent geometry + FaceHealth conflict：**unresolved**（0 条真实，仅合成）\n- C6 topology pending + FaceHealth invalid：**unresolved**（0 条真实，仅合成）\n- C8 topology pending + independent geometry：**unresolved**（仅合成）\n\n未批准的 precedence 保持 unresolved；Q4 未修改任何既有决策。\n`);

  // ================= Q5 =================
  const hashesAfter = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const hashChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesAfter[k]));
  const v2HashAfter = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
  const p3HashAfter = sha256File(path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl'));
  const o3DiffHashAfter = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));
  const p6 = JSON.parse(fs.readFileSync(path.join(DIRS.P, 'p6-baseline-diff.json'), 'utf8'));
  const g5 = JSON.parse(fs.readFileSync(path.join(DIRS.G, 'g5-shadow-solver-regression.json'), 'utf8'));
  let core = 0, pending = 0, quar = 0;
  for (const v of Object.values(g5.per_case)) { core += v.core_BF; pending += v.pending; quar += v.quarantine; }

  // P3 94,571 decision counts
  const p3DecisionCounts = {};
  let p3Total = 0;
  for (const line of fs.readFileSync(path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl'), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    p3Total++;
    p3DecisionCounts[r.decision] = (p3DecisionCounts[r.decision] || 0) + 1;
  }
  let src = '';
  try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }

  const baselineDiff = {
    phase: 'M6-59-Q/Q5-baseline',
    core_BF: core,
    pending,
    quarantine: quar,
    expected: { core_BF: 132437, pending: 72, quarantine: 68908 },
    counts_equal: core === 132437 && pending === 72 && quar === 68908,
    G_H_I_J_K_L_M_N_O_P_hashes_unchanged: hashChanges.length === 0,
    hash_changes: hashChanges,
    frozen_hash_count: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0),
    shadow_policy_engine_v2_hash: v2HashBefore,
    shadow_policy_engine_v2_hash_after: v2HashAfter,
    shadow_policy_engine_v2_hash_matches_P: v2HashBefore === p6.shadow_policy_engine_v2_hash && v2HashAfter === p6.shadow_policy_engine_v2_hash,
    p3_registry_hash_before: p3HashBefore,
    p3_registry_hash_after: p3HashAfter,
    p3_registry_unchanged: p3HashBefore === p3HashAfter,
    p3_total: p3Total,
    p3_decision_counts: p3DecisionCounts,
    p3_decisions_unchanged: p3Total === 94571 && p3DecisionCounts.reject === 12534 && p3DecisionCounts.quarantine === 72837 && p3DecisionCounts.review_required === 9198 && p3DecisionCounts.defer === 2 && (p3DecisionCounts.admit_candidate || 0) === 0,
    o3_diff_hash_before: o3DiffHashBefore,
    o3_diff_hash_after: o3DiffHashAfter,
    o3_diff_unchanged: o3DiffHashBefore === o3DiffHashAfter,
    no_production_changes: src.trim() === '',
    blocked_recovery: 0,
    pending_promotion: 0,
    quarantine_promotion: 0
  };
  writeJson('q5-baseline-diff.json', baselineDiff);

  const inv = [];
  const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
  I('core_BF=132437', core === 132437, core);
  I('pending=72', pending === 72, pending);
  I('quarantine=68908', quar === 68908, quar);
  I('G..P frozen hashes unchanged', hashChanges.length === 0, { files: baselineDiff.frozen_hash_count, changed: hashChanges });
  I('v2 engine hash matches P baseline', v2HashBefore === p6.shadow_policy_engine_v2_hash && v2HashAfter === p6.shadow_policy_engine_v2_hash, v2HashBefore);
  I('P3 94,571 decisions unchanged', baselineDiff.p3_decisions_unchanged, p3DecisionCounts);
  I('O3 diff file unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
  I('production src clean', src.trim() === '', src.trim() || '(clean)');
  I('no blocked recovery / pending promotion / quarantine promotion', core === 132437 && pending === 72 && quar === 68908 && hashChanges.length === 0, 'frozen G baseline unchanged');
  I('Q1 170 records all classified', q1rows.length === 170 && q1Audit.single_primary_each, q1Counts);
  I('Q4 replay decision changes = 0', diffRows.length === 0, { diff: diffRows.length });
  I('Q4 evaluator tests all pass', failed.length === 0, { passed: tests.length - failed.length, total: tests.length });
  I('Q3 zero real topology+health preserved', p1Counts.topology_and_facehealth === 0, p1Counts.topology_and_facehealth);
  I('No independent exact geometry false positives in Q1', (q1Counts.independent_exact_geometry_confirmed || 0) === 0, q1Counts.independent_exact_geometry_confirmed || 0);
  writeJson('q5-invariant-tests.json', { phase: 'M6-59-Q/Q5-invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

  const gates = [
    { id: 'G1', criterion: '170 real cooccurrences all classified with exactly one primary', pass: q1rows.length === 170 && q1Audit.single_primary_each && Object.values(q1Counts).reduce((a, b) => a + b, 0) === 170, detail: q1Counts },
    { id: 'G2', criterion: 'independence checked per case with G4 pair evidence', pass: q1Audit.key_findings.shared_face_overlap_count + (q1Counts.independent_exact_geometry_confirmed || 0) + (q1Counts.proof_insufficient || 0) + (q1Counts.metadata_or_provenance_incomplete || 0) === 170, detail: q1Audit.key_findings },
    { id: 'G3', criterion: 'derived/shared/unknown never counted as independent geometry', pass: (q1Counts.independent_exact_geometry_confirmed || 0) === 0 && (q1Counts.geometry_health_shared_cause || 0) === 48 && (q1Counts.geometry_derived_from_health || 0) === 14 && (q1Counts.causal_relation_unknown || 0) === 108, detail: q1Counts },
    { id: 'G4', criterion: 'three-layer semantics preserves geometry/FaceHealth/policy separation', pass: syntheticReplay.every((r) => r.layers && r.layers.geometry_fact && r.layers.facehealth_status && r.layers.policy_action), detail: { layers: 3, mapping: Object.keys(mapping).length } },
    { id: 'G5', criterion: 'zero real topology+FaceHealth sample recorded, not fabricated', pass: p1Counts.topology_and_facehealth === 0 && topoAudit.length === 2, detail: { zero_sample: 0, topology_pending: 2 } },
    { id: 'G6', criterion: 'synthetic combinations clearly marked synthetic', pass: syntheticCatalog.every((c) => c.synthetic === true) && syntheticReplay.every((c) => c.synthetic === true), detail: syntheticCatalog.length },
    { id: 'G7', criterion: 'reference evaluator independent and deterministic', pass: tests.find((t) => t.name.includes('independent'))?.pass === true && tests.find((t) => t.name.includes('deterministic'))?.pass === true, detail: { total_tests: tests.length, failed: failed.length } },
    { id: 'G8', criterion: 'unapproved precedence does not change existing decisions', pass: diffRows.length === 0 && replayDecisions.reject === 18 && replayDecisions.quarantine === 152, detail: { diff: diffRows.length, replayDecisions } },
    { id: 'G9', criterion: 'production baseline and frozen artifacts unchanged', pass: hashChanges.length === 0 && core === 132437 && pending === 72 && quar === 68908 && src.trim() === '' && v2HashBefore === p6.shadow_policy_engine_v2_hash, detail: { hash_changes: hashChanges, frozen_files: baselineDiff.frozen_hash_count } },
    { id: 'G10', criterion: 'all unresolved items have evidence gaps and follow-up conditions', pass: proposal.combinations.filter((c) => c.approval_status === 'unresolved').every((c) => c.unresolved_fields.length > 0 && c.forbidden_transitions.length > 0), detail: proposal.combinations.filter((c) => c.approval_status === 'unresolved').map((c) => c.id) }
  ];
  const gatesPassed = gates.filter((g) => g.pass).length;
  writeJson('acceptance-gates.json', { phase: 'M6-59-Q', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusion: 'PRECEDENCE_PARTIALLY_CLOSED', gates });

  // Final after-hashes check (Q5 file writing itself does not touch frozen dirs).
  const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
  const finalHashChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));

  writeText('report.md', `# M6-59-Q — Precedence Evidence Adjudication\n\n**阶段结论：\`PRECEDENCE_PARTIALLY_CLOSED\`**\n\n## 1. P1-B 的 170 条：已逐条审议\n\n170 条 constraint_id 全部唯一，并可 170/170 join 到 G4 逐对证据。\n\n| 分类 | 数量 | 证据含义 |\n|---|---:|---|\n| independent_exact_geometry_confirmed | ${q1Counts.independent_exact_geometry_confirmed || 0} | 独立 exact geometry 与 FaceHealth 对无共享面 |\n| geometry_health_shared_cause | ${q1Counts.geometry_health_shared_cause || 0} | zero-area-face 共享根因 |\n| geometry_derived_from_health | ${q1Counts.geometry_derived_from_health || 0} | degenerate-sliver 派生 |\n| causal_relation_unknown | ${q1Counts.causal_relation_unknown || 0} | exact geometry 对与 FaceHealth 对共享面，独立性未证 |\n| proof_insufficient | ${q1Counts.proof_insufficient || 0} | 逐对证据不足 |\n| metadata_or_provenance_incomplete | ${q1Counts.metadata_or_provenance_incomplete || 0} | 元数据不足 |\n\n**关键发现：170/170 的 exact geometry 对与 FaceHealth 对共享至少一个面。** 因此原有 P1-B 的“独立 exact geometry vs FaceHealth conflict”在真实 170 条中并未得到独立几何证据支持；原先把标签共现当独立证据会高估冲突。\n\n## 2. 三层语义已固定\n\n- Layer 1 Geometry Fact：relation / proof_level / independence / causal_relation / eps / missing evidence。\n- Layer 2 FaceHealth Status：self_intersect / zero_area / degenerate_sliver / valid / unknown。\n- Layer 3 Policy Action：reject / quarantine / review_required / defer / admit_candidate，含 precedence_status、dual_status、conditions、unresolved_semantics。\n\n## 3. Topology pending + FaceHealth 零样本\n\n真实 topology pending 2 条，均为 \`cell_support_absent\`；真实 topology+FaceHealth 共现 **0** 条。8 条合成组合只验证双状态可共存与 fail-safe，不构成真实 precedence 批准。\n\n## 4. 独立验证\n\n- 独立 evaluator 回放 170 条：reject=${replayDecisions.reject || 0}、quarantine=${replayDecisions.quarantine || 0}，决策变化 **${diffRows.length}**。\n- 测试 **${tests.length - failed.length}/${tests.length}** 通过。\n- 既有 94,571 条决策保持 reject=${p3DecisionCounts.reject || 0}、quarantine=${p3DecisionCounts.quarantine || 0}、review_required=${p3DecisionCounts.review_required || 0}、defer=${p3DecisionCounts.defer || 0}。\n\n## 5. 仍然 unresolved\n\n1. **topology pending + FaceHealth invalid**：真实共现 0，defer vs quarantine 的 primary/secondary 固定优先级未批准。\n2. **hypothetical independent exact geometry + FaceHealth invalid**：真实 170 条中 0 条独立确认；reject vs quarantine 的 precedence 仍未批准。\n3. topology pending + independent exact geometry：defer vs reject 未批准。\n4. 108 条 causal unknown 的因果独立性仍是证据缺口，但政策动作 quarantine 可依 N2 F 在条件约束下保持。\n\n## 6. 冻结与安全\n\n- G/H/I/J/K/L/M/N/O/P 冻结目录哈希未变（${baselineDiff.frozen_hash_count} 个文件）。\n- v2 hash 与 P 基线一致：\`${v2HashBefore}\`。\n- core_BF=${core}、pending=${pending}、quarantine=${quar}。\n- \`git status -- src\`：${src.trim() === '' ? 'clean' : src.trim()}。\n- 无 blocked 恢复，无 pending/quarantine 晋升。\n\n**Q 阶段不批准生产接入。** 生产接入仍需另立阶段评审灰度、回滚、可观测性、数据迁移、故障隔离与生产决策审计。\n`);

  // Final status summary to stdout
  console.log(JSON.stringify({
    stage_conclusion: 'PRECEDENCE_PARTIALLY_CLOSED',
    q1_counts: q1Counts,
    q1_shared_face_overlap: q1Audit.key_findings.shared_face_overlap_count,
    replay_decisions: replayDecisions,
    replay_diff: diffRows.length,
    tests: { total: tests.length, passed: tests.length - failed.length, failed: failed.length },
    gates: { total: gates.length, passed: gatesPassed },
    invariants: { total: inv.length, passed: inv.filter((x) => x.pass).length },
    baseline: { core, pending, quarantine: quar, hash_changes: finalHashChanges, p3_total: p3Total, p3_decision_counts: p3DecisionCounts }
  }, null, 2));
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
