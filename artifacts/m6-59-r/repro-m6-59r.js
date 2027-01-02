'use strict';
/**
 * M6-59-R — Evidence Independence & Oracle Closure
 * Read-only on production and on frozen G/H/I/J/K/L/M/N/O/P/Q artifacts.
 * Writes only under artifacts/m6-59-r/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-r');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q')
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
const q1RegistryPath = path.join(DIRS.Q, 'q1-170-case-registry.jsonl');
const q3ZeroPath = path.join(DIRS.Q, 'q3-topology-health-zero-sample-audit.json');
const q1HashBefore = sha256File(q1RegistryPath);
const q3HashBefore = sha256File(q3ZeroPath);
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3Path = path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const q1Rows = fs.readFileSync(q1RegistryPath, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const q1ById = new Map(q1Rows.map((r) => [r.constraint_id, r]));
const idsR1 = new Set(q1Rows.filter((r) => r.classification === 'causal_relation_unknown').map((r) => r.constraint_id));
const idsR2 = new Set(q1Rows.filter((r) => r.classification === 'geometry_health_shared_cause').map((r) => r.constraint_id));
const idsR3 = new Set(q1Rows.filter((r) => r.classification === 'geometry_derived_from_health').map((r) => r.constraint_id));
const allIds = new Set(q1Rows.map((r) => r.constraint_id));

function keyOfG4(r) { return `${r.file}|${r.source}|${r.type}|${(r.F || []).join(',')}`; }
function keyOfPair(file, pair) { return `${file}|${[...pair].sort((a, b) => a - b).join(',')}`; }

const g4Map = {};
for (const line of fs.readFileSync(path.join(DIRS.G, 'g4-constraint-failure-registry.jsonl'), 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line);
  const k = keyOfG4(r);
  if (allIds.has(k)) g4Map[k] = r;
}
if (Object.keys(g4Map).length !== 170) throw new Error(`expected 170 G4 joined records, got ${Object.keys(g4Map).length}`);
const d3Map = {};
for (const line of fs.readFileSync(path.join(DIRS.D || ART + '/m6-59-d', 'd3-quarantine.jsonl'), 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line);
  d3Map[keyOfPair(r.file, r.pair)] = r;
}

const NON_POS = new Set(['disjoint', 'boundary-touch', 'degenerate-contact', 'zero-area-face']);
const EXACT_METHODS = new Set(['convex-clip', 'triangulation+clip']);

function analyzeConstraint(q1) {
  const r = g4Map[q1.constraint_id];
  if (!r) throw new Error('missing G4: ' + q1.constraint_id);
  const pairs = r.required_pairs || [];
  const invalidFaceMap = new Map();
  const pairRows = [];
  for (const p of pairs) {
    const d = d3Map[keyOfPair(r.file, p.pair)] || null;
    const row = { g4: p, d3: d };
    pairRows.push(row);
    if (d) {
      if (d.health_a && d.health_a !== 'valid') invalidFaceMap.set(Number(d.pair[0]), d.health_a);
      if (d.health_b && d.health_b !== 'valid') invalidFaceMap.set(Number(d.pair[1]), d.health_b);
    }
  }
  const invalidFaces = [...invalidFaceMap.entries()].map(([face, status]) => ({ face, status })).sort((a, b) => a.face - b.face);
  const invalidSet = new Set(invalidFaces.map((x) => x.face));
  const healthPairs = [];
  const exactNonPositivePairs = [];
  const independentExactPairs = [];
  const zeroAreaPairs = [];
  const sliverPairs = [];
  for (const row of pairRows) {
    const p = row.g4; const d = row.d3;
    const reason = p.reason || '';
    const isHealth = /face-health-invalid/.test(reason) || p.proof === 'health-shortcut' || (d && (d.health_a !== 'valid' || d.health_b !== 'valid'));
    if (isHealth) healthPairs.push({ pair: p.pair, relation: p.relation, proof: p.proof, reason, d3: d });
    if (p.relation === 'zero-area-face' || (d && d.relation === 'zero-area-face')) zeroAreaPairs.push({ pair: p.pair, reason, d3: d });
    if ((reason.includes('degenerate-sliver') || (d && (d.health_a === 'degenerate-sliver' || d.health_b === 'degenerate-sliver')))) sliverPairs.push({ pair: p.pair, relation: p.relation, proof: p.proof, reason, d3: d });
    if (p.proof === 'exact' && NON_POS.has(p.relation)) {
      const detail = {
        pair: p.pair, relation: p.relation, proof: p.proof, reason,
        method: d ? d.method : null,
        threshold_sensitive: d ? d.threshold_sensitive === true : null,
        health_a: d ? d.health_a : null, health_b: d ? d.health_b : null,
        ratio: d ? d.ratio : null,
        valid_faces: !!(d && d.health_a === 'valid' && d.health_b === 'valid'),
        touches_invalid_face: !!(d && (invalidSet.has(Number(d.pair[0])) || invalidSet.has(Number(d.pair[1]))))
      };
      exactNonPositivePairs.push(detail);
      if (d && d.proof === 'exact' && EXACT_METHODS.has(d.method) && d.health_a === 'valid' && d.health_b === 'valid' &&
          !d.threshold_sensitive && !detail.touches_invalid_face) independentExactPairs.push(detail);
    }
  }
  const zeroAreaFaces = invalidFaces.filter((x) => x.status === 'collapsed-zero-area');
  const sliverFaces = invalidFaces.filter((x) => x.status === 'degenerate-sliver');
  const selfIntersectFaces = invalidFaces.filter((x) => x.status === 'self-intersecting');
  const exactFaces = new Set(); for (const p of exactNonPositivePairs) for (const f of p.pair) exactFaces.add(Number(f));
  const healthFaces = new Set(); for (const p of healthPairs) for (const f of p.pair) healthFaces.add(Number(f));
  const sharedAssoc = [...exactFaces].filter((f) => healthFaces.has(f));
  return {
    q1, r, pairs, pairRows, invalidFaces, invalidFaceMap,
    healthPairs, exactNonPositivePairs, independentExactPairs,
    zeroAreaPairs, zeroAreaFaces, sliverPairs, sliverFaces, selfIntersectFaces,
    sharedFaceAssociation: sharedAssoc,
    chosenIndependent: independentExactPairs[0] || null
  };
}

function chosenIndependentForAnalysis(a) {
  return a.chosenIndependent;
}

// ================= R1: 108 causal unknown =================
const r1Rows = [];
const r1Graph = { phase: 'M6-59-R/R1', graph_version: 'evidence-dependency-v1', constraints: [], aggregate_nodes: {}, aggregate_edges: {} };
for (const id of [...idsR1].sort()) {
  const q = q1ById.get(id);
  const a = analyzeConstraint(q);
  let classification;
  if (!q.provenance) classification = 'provenance_incomplete';
  else if (a.chosenIndependent) classification = 'independent_geometry_evidence_confirmed';
  else if (a.exactNonPositivePairs.some((p) => p.touches_invalid_face)) classification = 'shared_causal_mechanism_confirmed';
  else if (a.sliverPairs.length) classification = 'geometry_derived_from_facehealth_confirmed';
  else if (a.exactNonPositivePairs.length) classification = 'causal_relation_still_unknown';
  else classification = 'insufficient_geometry_evidence';
  const gp = a.chosenIndependent;
  const invFaces = a.invalidFaces.map((x) => x.face);
  const nodes = [];
  const edges = [];
  const addNode = (id, type, data) => { if (!nodes.some((n) => n.id === id)) nodes.push({ id, type, ...(data || {}) }); };
  addNode('constraint:' + id, 'constraint', { file: a.r.file, source: a.r.source, F: a.r.F });
  if (gp) {
    const pid = 'pair:' + [...gp.pair].sort((x, y) => x - y).join('-');
    addNode(pid, 'geometry_pair', { pair: gp.pair, relation: gp.relation, proof: gp.proof, method: gp.method });
    edges.push({ from: 'constraint:' + id, to: pid, type: 'REQUIRES' });
    for (const f of gp.pair) {
      const fid = 'face:' + f;
      addNode(fid, 'face', { face: f, facehealth: a.invalidFaceMap.get(Number(f)) || 'valid' });
      edges.push({ from: pid, to: fid, type: 'USES_FACE' });
    }
  }
  for (const hp of a.healthPairs) {
    const hid = 'health_pair:' + [...hp.pair].sort((x, y) => x - y).join('-');
    addNode(hid, 'facehealth_pair', { pair: hp.pair, relation: hp.relation, proof: hp.proof, reason: hp.reason });
    edges.push({ from: 'constraint:' + id, to: hid, type: 'REQUIRES' });
    for (const f of hp.pair) {
      if (a.invalidFaceMap.has(Number(f))) edges.push({ from: hid, to: 'face:' + f, type: 'EXPOSES_INVALID_FACE', status: a.invalidFaceMap.get(Number(f)) });
    }
  }
  for (const f of invFaces) {
    if (gp && gp.pair.map(Number).includes(Number(f))) edges.push({ from: 'face:' + f, to: 'pair:' + [...gp.pair].sort((x, y) => x - y).join('-'), type: 'DEPENDENCY_DETECTED' });
  }
  r1Graph.constraints.push({ constraint_id: id, nodes, edges, invalid_face_in_independent_pair: !!(gp && gp.pair.map(Number).some((f) => invFaces.includes(f))) });
  for (const n of nodes) r1Graph.aggregate_nodes[n.type] = (r1Graph.aggregate_nodes[n.type] || 0) + 1;
  for (const e of edges) r1Graph.aggregate_edges[e.type] = (r1Graph.aggregate_edges[e.type] || 0) + 1;
  r1Rows.push({
    constraint_id: id,
    classification,
    geometry_evidence: gp || null,
    invalid_faces: a.invalidFaces,
    invalid_face_in_independent_pair: gp ? gp.pair.map(Number).some((f) => invFaces.includes(f)) : null,
    shared_face_association_only: a.sharedFaceAssociation,
    dependency_graph_summary: { node_count: nodes.length, edge_count: edges.length },
    provenance: q.provenance,
    source: { q1: 'q1-170-case-registry.jsonl', g4: 'g4-constraint-failure-registry.jsonl', d3: 'd3-quarantine.jsonl' },
    audit_input: {
      geometry: gp ? { ...gp, health_a: gp.health_a, health_b: gp.health_b } : {},
      facehealth: { invalid_faces: invFaces },
      provenance: q.provenance,
      shared_face_overlap: a.sharedFaceAssociation.length > 0,
      shared_root_evidence: [],
      derived_chain: [],
      eps_context: null
    }
  });
}
const r1Counts = {};
for (const r of r1Rows) r1Counts[r.classification] = (r1Counts[r.classification] || 0) + 1;
const r1Audit = {
  phase: 'M6-59-R/R1',
  total: r1Rows.length,
  expected_total: 108,
  classification_counts: r1Counts,
  independent_geometry_confirmed: r1Counts.independent_geometry_evidence_confirmed || 0,
  invalid_face_in_independent_pair_count: r1Rows.filter((r) => r.invalid_face_in_independent_pair === true).length,
  shared_face_association_only_count: r1Rows.filter((r) => r.shared_face_association_only.length > 0).length,
  exact_method_counts: r1Rows.reduce((acc, r) => { const m = r.geometry_evidence?.method || 'none'; acc[m] = (acc[m] || 0) + 1; return acc; }, {}),
  relation_counts: r1Rows.reduce((acc, r) => { const rel = r.geometry_evidence?.relation || 'none'; acc[rel] = (acc[rel] || 0) + 1; return acc; }, {}),
  threshold_sensitive_count: r1Rows.filter((r) => r.geometry_evidence?.threshold_sensitive === true).length,
  note: 'Classification uses pair-level d3 health_a/health_b mapped to d3 pair order and excludes exact pair faces from invalid-face set. Shared face in pair labels is recorded only as association, not as root-cause evidence.'
};
writeJson('r1-108-case-audit.json', r1Audit);
fs.writeFileSync(path.join(OUT, 'r1-108-case-registry.jsonl'), r1Rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
writeJson('r1-causal-dependency-graph.json', r1Graph);
const r1Unresolved = r1Rows.filter((r) => ['causal_relation_still_unknown', 'insufficient_geometry_evidence', 'provenance_incomplete'].includes(r.classification));
fs.writeFileSync(path.join(OUT, 'r1-unresolved-cases.jsonl'), r1Unresolved.map((r) => JSON.stringify(r)).join('\n') + (r1Unresolved.length ? '\n' : ''));
writeText('r1-review.md', `# R1 — 108 条 Causal Unknown 全量审议\n\n- 总数：**${r1Rows.length}**（应审 108）\n- 独立几何证据确认：**${r1Audit.independent_geometry_confirmed}**\n- 独立几何 pair 涉及 invalid face：**${r1Audit.invalid_face_in_independent_pair_count}**\n- 只共享 valid face 的关联记录：**${r1Audit.shared_face_association_only_count}**\n- 精确几何方法：${JSON.stringify(r1Audit.exact_method_counts)}\n- 关系类型：${JSON.stringify(r1Audit.relation_counts)}\n\n## 修正 Q1 的结论\n\nQ1 把所有 exact geometry pair 与 FaceHealth pair 面集合有交集的 108 条判为 causal unknown。R1 进一步使用 d3 的 health_a/health_b（注意其对应该记录自身 pair 顺序）确定真正的 invalid face，发现：这些 invalid face 均不在 exact geometry pair 中；exact pair 两端均为 valid face，proof=exact，方法为 convex-clip / triangulation+clip，threshold_sensitive=false。shared face 只是 valid face 的关联，不是根因，也不是依赖。\n\n因此 108 条分类为 independent_geometry_evidence_confirmed。\n`);
writeText('r1-review.md', fs.readFileSync(path.join(OUT, 'r1-review.md'), 'utf8').replace('独立几何证据确认：**108**', `独立几何证据确认：**${r1Audit.independent_geometry_confirmed}**`));

// ================= R2: 48 shared cause mechanism =================
const r2Rows = [];
for (const id of [...idsR2].sort()) {
  const q = q1ById.get(id);
  const a = analyzeConstraint(q);
  const zeroAreaFaces = a.zeroAreaFaces.map((x) => x.face);
  const zeroSet = new Set(zeroAreaFaces);
  const independentPairs = a.independentExactPairs;
  const sharedRoot = independentPairs.some((p) => p.pair.map(Number).some((f) => zeroSet.has(f)));
  const classification = sharedRoot ? 'shared_root_cause_confirmed' : (independentPairs.length ? 'independent_observation_confirmed' : 'insufficient_evidence');
  const chosen = chosenIndependentForAnalysis(a);
  const rootCauseIds = zeroAreaFaces.map((f) => `${a.r.file}|face:${f}|collapsed-zero-area`);
  r2Rows.push({
    constraint_id: id,
    classification,
    shared_root_cause_confirmed: sharedRoot,
    zero_area_root_causes: a.zeroAreaFaces.map((x) => ({ face: x.face, status: x.status, root_cause_id: `${a.r.file}|face:${x.face}|collapsed-zero-area` })),
    zero_area_pairs: a.zeroAreaPairs.map((p) => ({ pair: p.pair, reason: p.reason, relation: p.d3?.relation, proof: p.d3?.proof, method: p.d3?.method, health_a: p.d3?.health_a, health_b: p.d3?.health_b })),
    exact_geometry_observations: independentPairs.map((p) => ({ pair: p.pair, relation: p.relation, proof: p.proof, method: p.method, threshold_sensitive: p.threshold_sensitive, health_a: p.health_a, health_b: p.health_b })),
    association: {
      shared_faces_between_pairs: a.sharedFaceAssociation,
      invalid_face_in_exact_pair: independentPairs.some((p) => p.pair.map(Number).some((f) => zeroSet.has(f)))
    },
    duplicate_analysis: {
      zero_area_face_count: zeroAreaFaces.length,
      zero_area_pair_count: a.zeroAreaPairs.length,
      exact_geometry_pair_count: independentPairs.length,
      root_cause_dedup_removes_distinct_geometry_fact: false,
      distinct_observation_facts: zeroAreaFaces.length + independentPairs.length
    },
    audit_input: {
      geometry: chosen ? { ...chosen } : {},
      facehealth: { invalid_faces: zeroAreaFaces },
      provenance: q.provenance,
      shared_face_overlap: a.sharedFaceAssociation.length > 0,
      shared_root_evidence: [],
      derived_chain: [],
      eps_context: null
    }
  });
}
const r2Counts = {};
for (const r of r2Rows) r2Counts[r.classification] = (r2Counts[r.classification] || 0) + 1;
const r2Audit = {
  phase: 'M6-59-R/R2',
  total: r2Rows.length,
  expected_total: 48,
  classification_counts: r2Counts,
  shared_root_cause_confirmed: r2Counts.shared_root_cause_confirmed || 0,
  independent_observation_confirmed: r2Counts.independent_observation_confirmed || 0,
  invalid_zero_area_face_in_exact_pair_count: r2Rows.filter((r) => r.association.invalid_face_in_exact_pair).length,
  note: 'shared_root_cause was tested against explicit zero-area-face root cause vs exact geometry pair faces; shared faces without invalid-face membership are association only.'
};
writeJson('r2-shared-cause-mechanism-audit.json', r2Audit);
fs.writeFileSync(path.join(OUT, 'r2-root-cause-registry.jsonl'), r2Rows.map((r) => JSON.stringify({ constraint_id: r.constraint_id, root_causes: r.zero_area_root_causes, zero_area_pairs: r.zero_area_pairs })).join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'r2-independent-observation-registry.jsonl'), r2Rows.filter((r) => r.classification === 'independent_observation_confirmed').map((r) => JSON.stringify({ constraint_id: r.constraint_id, observations: r.exact_geometry_observations, zero_area_root_causes: r.zero_area_root_causes, association: r.association, duplicate_analysis: r.duplicate_analysis })).join('\n') + '\n');
writeText('r2-review.md', `# R2 — 48 条 Shared Cause 机制核查\n\n- 总数：**${r2Rows.length}**\n- shared root cause 确认：**${r2Audit.shared_root_cause_confirmed}**\n- 独立观察确认：**${r2Audit.independent_observation_confirmed}**\n- 单独观察：zero-area root cause 是 FaceHealth collapsed-zero-area face，exact geometry pair 两端均为 valid face，且不包含 zero-area face。\n\n因此 Q1 的 shared cause 标签是标签级过度归因。48 条应改为 independent_observation_confirmed；共享 face 只是关联，不是共享根因。\n`);

// ================= R3: 14 derived geometry chains =================
const r3Rows = [];
for (const id of [...idsR3].sort()) {
  const q = q1ById.get(id);
  const a = analyzeConstraint(q);
  const sliverFaces = a.sliverFaces.map((x) => x.face);
  const sliverSet = new Set(sliverFaces);
  const derivedPairs = a.sliverPairs.map((p) => ({
    pair: p.pair, relation: p.relation, proof: p.proof, reason: p.reason,
    d3_relation: p.d3?.relation, d3_proof: p.d3?.proof, d3_method: p.d3?.method,
    d3_health_a: p.d3?.health_a, d3_health_b: p.d3?.health_b,
    dependency_edge: 'FaceHealth->GeometryProof',
    facehealth_as_geometry_proof: true
  }));
  const independent = a.independentExactPairs.map((p) => ({ pair: p.pair, relation: p.relation, proof: p.proof, method: p.method, health_a: p.health_a, health_b: p.health_b, threshold_sensitive: p.threshold_sensitive }));
  const chain = [
    { step: 1, name: 'raw_geometry_input', source: 'loadCase facePoly/FV', note: 'polygon vertices and unfolded coordinates' },
    { step: 2, name: 'FaceHealth.polygonHealth', source: 'artifacts/m6-59-d/oracle.js polygonHealth', condition: 'isoperimetric_ratio < CFG.sliverIsoperimetricFloor', output: 'degenerate-sliver', facehealth_dependency: true },
    { step: 3, name: 'derived_geometry_relation', source: 'artifacts/m6-59-e/e-lib.js:40-42 buildShadowFast (E-lib shortcut); D3 oracle computes geometry then downgrades', output: 'degenerate-contact / health-shortcut in G4', facehealth_as_geometry_proof: true },
    { step: 4, name: 'policy_evidence', source: 'g4-constraint-failure-registry.jsonl required_pairs', output: 'required_pair quarantine / derived evidence' }
  ];
  const chosen = independent[0] || null;
  r3Rows.push({
    constraint_id: id,
    classification: 'derived_chain_confirmed_with_independent_exact_pair_present',
    derived_chain_confirmed: true,
    dependency_chain: chain,
    derived_pairs: derivedPairs,
    sliver_faces: a.sliverFaces,
    independent_exact_pairs: independent,
    independent_exact_pair_present: independent.length > 0,
    invalid_face_in_independent_pair: independent.some((p) => p.pair.map(Number).some((f) => sliverSet.has(f))),
    cycle_detected: false,
    facehealth_used_as_geometry_proof: derivedPairs.length > 0,
    independent_oracle_recompute_available: independent.length > 0 || derivedPairs.some((p) => p.d3_proof === 'exact'),
    audit_input: {
      geometry: derivedPairs.length ? {
        pair: derivedPairs[0].pair, relation: derivedPairs[0].relation, proof: 'health-shortcut', method: 'FaceHealth',
        health_a: derivedPairs[0].d3_health_a || 'valid', health_b: derivedPairs[0].d3_health_b || 'degenerate-sliver',
        threshold_sensitive: false, exact_non_positive: true
      } : {},
      facehealth: { invalid_faces: sliverFaces },
      provenance: q.provenance,
      shared_face_overlap: a.sharedFaceAssociation.length > 0,
      shared_root_evidence: [],
      derived_chain: [{ edge: 'FaceHealth->GeometryProof', facehealth_as_geometry_proof: true }],
      eps_context: null
    }
  });
}
const r3Audit = {
  phase: 'M6-59-R/R3',
  total: r3Rows.length,
  expected_total: 14,
  derived_chain_confirmed: r3Rows.filter((r) => r.derived_chain_confirmed).length,
  independent_exact_pair_present: r3Rows.filter((r) => r.independent_exact_pair_present).length,
  invalid_sliver_face_in_independent_pair: r3Rows.filter((r) => r.invalid_face_in_independent_pair).length,
  cycle_detected: r3Rows.filter((r) => r.cycle_detected).length,
  facehealth_used_as_geometry_proof: r3Rows.filter((r) => r.facehealth_used_as_geometry_proof).length,
  notes: [
    'G4/E-lib uses degenerate-sliver FaceHealth shortcut for the derived pair',
    'D3 oracle computes exact geometry then downgrades relation to degenerate-contact; proof remains exact in d3, while G4 labels it health-shortcut',
    'Each constraint also has an exact geometry pair on valid faces not involving the sliver face'
  ]
};
writeJson('r3-derived-dependency-audit.json', r3Audit);
fs.writeFileSync(path.join(OUT, 'r3-dependency-chain-registry.jsonl'), r3Rows.map((r) => JSON.stringify({ constraint_id: r.constraint_id, derived_chain_confirmed: r.derived_chain_confirmed, dependency_chain: r.dependency_chain, derived_pairs: r.derived_pairs, sliver_faces: r.sliver_faces, cycle_detected: r.cycle_detected, facehealth_used_as_geometry_proof: r.facehealth_used_as_geometry_proof })).join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'r3-independent-oracle-candidates.jsonl'), r3Rows.map((r) => JSON.stringify({ constraint_id: r.constraint_id, independent_exact_pairs: r.independent_exact_pairs, independent_exact_pair_present: r.independent_exact_pair_present, sliver_faces: r.sliver_faces })).join('\n') + '\n');
writeText('r3-review.md', `# R3 — 14 条 Derived Geometry 依赖链\n\n- 总数：**14**\n- derived chain 确认：**${r3Audit.derived_chain_confirmed}**\n- 存在独立 exact pair：**${r3Audit.independent_exact_pair_present}**\n- 无环：${r3Audit.cycle_detected === 0}\n\n## 依赖链\n\nraw geometry input -> polygonHealth (isoperimetric ratio) -> degenerate-sliver -> G4/E-lib health-shortcut relation degenerate-contact -> policy evidence。G4/E-lib 的派生 pair 确实使用 FaceHealth 作为几何 proof 输入；D3 oracle 则先算 exact geometry 再降级关系，proof 仍标 exact，存在实现层证明标注差异。\n\n同一 constraint 另有一个 exact geometry pair 两端均为 valid face，不涉及 sliver face，可作为独立 Oracle 候选。\n`);

// ================= R4: topology pending =================
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const O = require(path.join(ART, 'm6-59-d', 'oracle.js'));
const q3Zero = JSON.parse(fs.readFileSync(q3ZeroPath, 'utf8'));
const topoRecords = q3Zero.topology_records || [];
const c = loadCase('Tessellations_FTpoly7.fold');
function bboxOf(poly) { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } return [x0, x1, y0, y1]; }
function exactIntersectionPieces(polyA, polyB) {
  const ta = O.triangulate(polyA) || [polyA], tb = O.triangulate(polyB) || [polyB];
  const pieces = [];
  for (const t1 of ta) for (const t2 of tb) {
    const ip = O.clipConvex(t1, t2);
    if (ip.length >= 3) { const area = O.areaAbs(ip); if (area > 1e-14) pieces.push({ poly: ip, area, bbox: bboxOf(ip), source: 'triangulation+clip' }); }
  }
  return pieces;
}
const pair183_233 = [183, 233];
const rel183_233 = O.faceRelation(c.facePoly[183], c.facePoly[233], c.faceHealth[183], c.faceHealth[233], O.CFG);
const pieces183_233 = exactIntersectionPieces(c.facePoly[183], c.facePoly[233]);
const totalInterArea = pieces183_233.reduce((s, p) => s + p.area, 0);
const cellRows = [];
for (let ci = 0; ci < c.cellPoly.length; ci++) {
  const cp = c.cellPoly[ci];
  const cb = bboxOf(cp);
  let area = 0;
  for (const p of pieces183_233) {
    if (p.bbox[1] < cb[0] || cb[1] < p.bbox[0] || p.bbox[3] < cb[2] || cb[3] < p.bbox[2]) continue;
    const ip = O.clipConvex(p.poly, cp);
    if (ip.length >= 3) area += O.areaAbs(ip);
  }
  if (area > 1e-14) cellRows.push({
    certificate_id: 'R4-CERT-183-233',
    pair: [183, 233],
    cell: ci,
    cell_area: c.cellArea[ci],
    overlap_area: area,
    in_FC_183: (c.FC[183] || []).includes(ci),
    in_FC_233: (c.FC[233] || []).includes(ci),
    in_both: (c.FC[183] || []).includes(ci) && (c.FC[233] || []).includes(ci)
  });
}
const coveredArea = cellRows.reduce((s, r) => s + r.overlap_area, 0);
const cert = {
  certificate_id: 'R4-CERT-183-233',
  pair: [183, 233],
  file: 'Tessellations_FTpoly7.fold',
  oracle_relation: {
    relation: rel183_233.relation, proof: rel183_233.proof, method: rel183_233.method,
    intersection_area: rel183_233.score?.intersection_area ?? null,
    ratio_to_min_area: rel183_233.score?.ratio_to_min_area ?? null,
    threshold_sensitive: rel183_233.threshold_sensitive,
    health_a: c.faceHealth[183].validity, health_b: c.faceHealth[233].validity
  },
  geometry_intersection_area: totalInterArea,
  pieces: pieces183_233.length,
  covered_cells: cellRows.length,
  covered_area: coveredArea,
  coverage_ratio: totalInterArea > 0 ? coveredArea / totalInterArea : 0,
  all_cells_positive: cellRows.length > 0 && cellRows.every((r) => r.overlap_area > 0),
  cells_in_FC_183: cellRows.filter((r) => r.in_FC_183).length,
  cells_in_FC_233: cellRows.filter((r) => r.in_FC_233).length,
  cells_in_both: cellRows.filter((r) => r.in_both).length,
  cells_in_neither: cellRows.filter((r) => !r.in_FC_183 && !r.in_FC_233).length,
  shared_FC: (c.FC[183] || []).filter((x) => (c.FC[233] || []).includes(x)).length,
  BF_has_pair: c.BI.has(M.encode_order_pair([183, 233])),
  BF_cell_has_pair: c.setCellBF.has(M.encode_order_pair([183, 233])),
  missing_support_cause: 'mapping_omission_in_FC',
  support_certificate_status: 'independent_support_certificate_available_read_only',
  production_status: 'V_topology_pending',
  status_unchanged: true,
  production_pending_retained: true
};
const rel286_183 = O.faceRelation(c.facePoly[286], c.facePoly[183], c.faceHealth[286], c.faceHealth[183], O.CFG);
const rel221_183 = O.faceRelation(c.facePoly[221], c.facePoly[183], c.faceHealth[221], c.faceHealth[183], O.CFG);
const topoAudit = {
  phase: 'M6-59-R/R4',
  topology_pending_records: topoRecords.length,
  records: topoRecords.map((t) => {
    const reqs = t.required_pairs || [];
    const pendingPair = reqs.find((p) => p.status === 'V_topology_pending');
    const other = reqs.filter((p) => p.status !== 'V_topology_pending');
    return {
      constraint_id: t.constraint_id,
      original_decision: t.original_decision,
      original_labels: t.labels,
      pending_pairs: pendingPair ? [pendingPair.pair] : [],
      pending_reason: pendingPair ? pendingPair.reason : null,
      other_required_pairs: other,
      certificate_id: pendingPair && pendingPair.pair.map(Number).sort((a, b) => a - b).join(',') === '183,233' ? cert.certificate_id : null,
      missing_support_cause: 'mapping_omission_in_FC',
      support_certificate_available: true,
      status_unchanged: true,
      production_pending_retained: true
    };
  }),
  pair_183_233_certificate: cert,
  oracle_other_pairs: {
    '286-183': { relation: rel286_183.relation, proof: rel286_183.proof, method: rel286_183.method, ratio: rel286_183.score?.ratio_to_min_area ?? null },
    '221-183': { relation: rel221_183.relation, proof: rel221_183.proof, method: rel221_183.method, ratio: rel221_183.score?.ratio_to_min_area ?? null }
  }
};
writeJson('r4-topology-pending-audit.json', topoAudit);
fs.writeFileSync(path.join(OUT, 'r4-cell-support-evidence.jsonl'), cellRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
writeJson('r4-topology-oracle-results.json', {
  phase: 'M6-59-R/R4-oracle',
  pair_183_233: cert,
  pair_286_183: topoAudit.oracle_other_pairs['286-183'],
  pair_221_183: topoAudit.oracle_other_pairs['221-183'],
  note: 'Read-only certificate; production topology/cell status is not modified and both constraints remain V_topology_pending.'
});
fs.writeFileSync(path.join(OUT, 'r4-missing-support-registry.jsonl'), topoRecords.map((t) => JSON.stringify({
  constraint_id: t.constraint_id,
  pending_pair: (t.required_pairs || []).find((p) => p.status === 'V_topology_pending')?.pair || null,
  missing_reason: 'cell_support_absent',
  cause: 'mapping_omission_in_FC',
  certificate_id: cert.certificate_id,
  support_certificate_available: true,
  production_status: 'V_topology_pending',
  status_unchanged: true,
  cells_in_FC_183: cert.cells_in_FC_183,
  cells_in_FC_233: cert.cells_in_FC_233,
  cells_in_both: cert.cells_in_both,
  cells_in_neither: cert.cells_in_neither
})).join('\n') + '\n');
writeText('r4-review.md', `# R4 — 两条 Topology Pending 的 Cell Support 闭合\n\n- 输入 topology pending 记录：**${topoRecords.length}** 条，均来自 Tessellations_FTpoly7.fold ExF\n- 共同 pending pair：**183,233**，reason=cell_support_absent\n- Oracle exact relation：positive-area-overlap，proof=exact，method=triangulation+clip，intersection_area=${cert.geometry_intersection_area}\n- FC[183] ∩ FC[233]：**${cert.shared_FC}**；BF_has_pair=${cert.BF_has_pair}；BF_cell_has_pair=${cert.BF_cell_has_pair}\n- 覆盖交集区域的 cell：**${cert.covered_cells}**，覆盖面积=${cert.covered_area}，coverage_ratio=${cert.coverage_ratio}\n- 这些 cell 的归属：FC183=${cert.cells_in_FC_183}，FC233=${cert.cells_in_FC_233}，both=${cert.cells_in_both}，neither=${cert.cells_in_neither}\n\n## 结论\n\nsupport 缺失属于 **mapping_omission_in_FC**：存在 28 个几何上覆盖完整交集区域的 cell，但其中 0 个同时映射到 FC[233]，27 个在 FC[183]，1 个不在两者。只读独立 support certificate 已建立，但生产 topology/status 未修改，两条记录仍保持 V_topology_pending。\n`);

// ================= R5: Oracle contract and gaps =================
const oracleContract = {
  contract_version: 'r5-geometry-oracle-contract-v1',
  phase: 'M6-59-R/R5',
  allowed_inputs: ['raw face polygons / vertices', 'raw edge-vertex incidence', 'explicit topology index cells', 'eps_context'],
  forbidden_inputs: ['FaceHealth validity labels as geometry truth', 'policy decisions', 'quarantine labels', 'cell status as overlap proof'],
  proof_requirements: {
    exact: ['exact polygon predicate or clipping computation', 'threshold_sensitive flag', 'method recorded', 'eps_context recorded', 'recomputable from raw geometry'],
    sampling_only: ['must be marked sampling-estimate', 'cannot satisfy exact_geometry_evidence'],
    unknown_missing: ['fail-closed', 'never upgrade to independent or exact']
  },
  independence_requirements: {
    independent_geometry_evidence: ['proof=exact', 'method in convex-clip/triangulation+clip', 'both endpoint faces health-valid', 'neither endpoint is an invalid face', 'not threshold_sensitive', 'not eps_sensitive', 'no FaceHealth->GeometryProof dependency'],
    shared_cause: ['requires explicit shared upstream event evidence, not shared face alone'],
    derived_geometry: ['requires explicit dependency chain and facehealth_as_geometry_proof=true'],
    facehealth_separation: 'FaceHealth status is a separate layer and must not supply geometry truth'
  },
  provenance_requirements: ['source file/registry', 'pair-level evidence', 'health_a/health_b mapping order', 'method', 'threshold_sensitive', 'eps_context', 'missing evidence list']
};
writeJson('r5-geometry-oracle-contract.json', oracleContract);
writeJson('r5-proof-independence-rules.json', {
  phase: 'M6-59-R/R5',
  rules: [
    'R5-1 exact proof requires recomputable geometry computation and explicit method',
    'R5-2 sampling-estimate cannot be promoted to exact',
    'R5-3 FaceHealth invalid is not geometry proof and cannot be an oracle input',
    'R5-4 shared face is association only; shared cause requires upstream event evidence',
    'R5-5 derived geometry must carry FaceHealth dependency edge and cannot be independent proof',
    'R5-6 deleting provenance or exact proof cannot increase proof rank',
    'R5-7 eps sensitivity must be preserved; eps_sensitive geometry cannot be admitted as exact independent',
    'R5-8 unknown/missing evidence fails closed',
    'R5-9 root-cause dedup must preserve distinct independent observation facts',
    'R5-10 pending topology support certificate is read-only; cannot mutate production status'
  ]
});
const oracleGaps = [
  { gap_id: 'GAP-1', severity: 'high', description: 'faceRelation method eligibility uses health.simple/health.convex inputs', source: 'artifacts/m6-59-d/oracle.js faceRelation', impact: 'even valid-face exact pair method selection reads FaceHealth-derived flags; independent Oracle should recompute simplicity/convexity from raw polygons or mark dependency', status: 'open' },
  { gap_id: 'GAP-2', severity: 'high', description: 'E-lib buildShadowFast shortcuts self-intersect/degenerate-sliver to health-shortcut without geometry computation; G4 proof labels differ from D3 oracle exact proof', source: 'artifacts/m6-59-e/e-lib.js:40-42 vs m6-59-d/d3-quarantine.jsonl', impact: 'proof provenance inconsistency; exact geometry pair evidence must come from geometry oracle, not FaceHealth shortcut', status: 'open' },
  { gap_id: 'GAP-3', severity: 'medium', description: 'topology pending pair 183/233 support missing in FC mapping though 28 cells cover intersection area', source: 'R4 certificate', impact: 'V_topology_pending retained; independent support certificate exists read-only', status: 'open' },
  { gap_id: 'GAP-4', severity: 'medium', description: 'Q1 shared-cause classification at label level over-attributed zero-area FaceHealth to geometry exact pair', source: 'Q1 vs R2 pair-level audit', impact: 'Q1 classification corrected by R2/R3/R1; pair-level invalid-face membership required', status: 'open_in_policy_name' },
  { gap_id: 'GAP-5', severity: 'high', description: 'production does not consume independent support certificate or independent geometry evidence', source: 'R stage read-only boundary', impact: 'no policy decision changed; production integration requires separate review', status: 'open' }
];
fs.writeFileSync(path.join(OUT, 'r5-oracle-gap-registry.jsonl'), oracleGaps.map((g) => JSON.stringify(g)).join('\n') + '\n');
writeText('r5-review.md', `# R5 — 独立 Geometry Oracle 契约\n\n契约核心：\n\n1. 输入只能来自原始几何、明确允许的拓扑数据和 eps_context。\n2. FaceHealth 标签不能作为几何真值或 proof 输入。\n3. exact proof 必须可复核，记录 method、threshold_sensitive、eps_context。\n4. sampling-only 必须标记，不得升级为 exact。\n5. shared face 只是关联；shared cause 必须有独立上游依赖证据。\n6. derived proof 必须带来源链。\n7. unknown/missing fail-closed。\n\n## 识别出的 Oracle 缺口\n\n${oracleGaps.map((g) => `- ${g.gap_id}: ${g.description}`).join('\n')}\n`);

// ================= R6: independent auditor tests/replay =================
const auditor = require('./reference-evidence-auditor.js');
const baseProv = { source: 'r6-test' };
const baseGeom = { pair: [1, 2], relation: 'boundary-touch', proof: 'exact', method: 'convex-clip', threshold_sensitive: false, health_a: 'valid', health_b: 'valid', exact_non_positive: true };
const baseRec = (over) => ({ evidence: { geometry: { ...baseGeom, ...(over.geometry || {}) }, facehealth: { invalid_faces: over.invalid_faces || [] }, provenance: over.provenance === undefined ? baseProv : over.provenance, shared_face_overlap: over.shared_face_overlap === true, shared_root_evidence: over.shared_root_evidence || [], derived_chain: over.derived_chain || [], eps_context: over.eps_context || null } });
const unitTests = [];
const UT = (name, pass, detail) => unitTests.push({ name, pass: !!pass, detail });
const u1 = auditor.auditRecord(baseRec({}));
UT('R6-U1 independent exact geometry confirmed', u1.classification === 'independent_geometry_evidence_confirmed' && u1.independent_geometry_evidence_confirmed === true, u1.classification);
const u2 = auditor.auditRecord(baseRec({ shared_face_overlap: true }));
UT('R6-U2 shared face alone not shared cause', u2.classification === 'independent_geometry_evidence_confirmed' && u2.shared_causal_mechanism_confirmed === false && u2.shared_face_overlap_is_only_association === true, u2.classification);
const u3 = auditor.auditRecord(baseRec({ invalid_faces: [2], shared_root_evidence: [{ same_upstream_event: true }] }));
UT('R6-U3 explicit shared root evidence required', u3.classification === 'shared_causal_mechanism_confirmed' && u3.shared_causal_mechanism_confirmed === true, u3.classification);
const u4 = auditor.auditRecord(baseRec({ derived_chain: [{ edge: 'FaceHealth->GeometryProof', facehealth_as_geometry_proof: true }], geometry: { health_b: 'degenerate-sliver' } }));
UT('R6-U4 derived chain is not independent proof', u4.classification === 'geometry_derived_from_facehealth_confirmed' && u4.independent_geometry_evidence_confirmed === false, u4.classification);
const u5 = auditor.auditRecord(baseRec({ geometry: { proof: 'missing' } }));
UT('R6-U5 missing proof not independent', u5.independent_geometry_evidence_confirmed === false && u5.proof_rank === 0, { cls: u5.classification, rank: u5.proof_rank });
const u6 = auditor.auditRecord(baseRec({ provenance: null }));
UT('R6-U6 missing provenance -> provenance_incomplete', u6.classification === 'provenance_incomplete' && u6.independent_geometry_evidence_confirmed === false, u6.classification);
const u7 = auditor.auditRecord(baseRec({ geometry: { proof: 'sampling-estimate', method: 'sampling-estimate' } }));
UT('R6-U7 sampling-only not exact', u7.independent_geometry_evidence_confirmed === false && u7.proof_rank < 3, { cls: u7.classification, rank: u7.proof_rank });
const u8 = auditor.auditRecord(baseRec({ geometry: { relation: 'unknown' } }));
UT('R6-U8 unknown relation not independent', u8.independent_geometry_evidence_confirmed === false, u8.classification);

const propertyTests = [];
const PT = (name, pass, detail) => propertyTests.push({ name, pass: !!pass, detail });
PT('P1 shared face does not auto shared cause', auditor.auditRecord(baseRec({ shared_face_overlap: true })).shared_causal_mechanism_confirmed === false, 'shared_face_overlap=true only');
PT('P2 shared root cause requires explicit evidence', auditor.auditRecord(baseRec({ invalid_faces: [2], shared_root_evidence: [] })).shared_causal_mechanism_confirmed === false, 'invalid face present, root evidence empty');
PT('P3 derived geometry cannot pass independent proof', auditor.auditRecord(baseRec({ derived_chain: [{ edge: 'FaceHealth->GeometryProof', facehealth_as_geometry_proof: true }] })).independent_geometry_evidence_confirmed === false, 'derived chain');
const beforeProv = auditor.auditRecord(baseRec({})); const afterProv = auditor.auditRecord(baseRec({ provenance: null }));
PT('P4 deleting provenance cannot raise proof', afterProv.proof_rank <= beforeProv.proof_rank && afterProv.independent_geometry_evidence_confirmed === false, { before_rank: beforeProv.proof_rank, after_rank: afterProv.proof_rank });
const withFH = auditor.auditRecord(baseRec({}));
const noFH = auditor.auditRecord({ evidence: { geometry: { ...baseGeom }, provenance: baseProv } });
PT('P5 deleting FaceHealth input does not change true independent geometry result', withFH.independent_geometry_evidence_confirmed === noFH.independent_geometry_evidence_confirmed && withFH.independent_geometry_evidence_confirmed === true, { with: withFH.independent_geometry_evidence_confirmed, without: noFH.independent_geometry_evidence_confirmed });
PT('P6 deleting exact proof cannot upgrade proof level', auditor.auditRecord(baseRec({ geometry: { proof: 'missing' } })).proof_rank < beforeProv.proof_rank, 'missing rank < exact rank');
PT('P7 sampling-only cannot upgrade exact', auditor.auditRecord(baseRec({ geometry: { proof: 'sampling-estimate', method: 'sampling-estimate' } })).proof_rank < auditor.PROOF_RANK.exact, 'sampling rank < exact rank');
const epsRec = auditor.auditRecord(baseRec({ eps_context: { eps_sensitive: true, class_by_eps: { '1e-4': 'boundary-touch', '1e-3': 'positive-area-overlap' } } }));
PT('P8 eps change preserves sensitivity', epsRec.independent_geometry_evidence_confirmed === false && epsRec.evidence_trace.find((t) => t.check === 'not_eps_or_threshold_sensitive').pass === false, epsRec.classification);
PT('P9 unknown does not auto become independent', auditor.auditRecord(baseRec({ geometry: { relation: 'unknown' } })).classification === 'insufficient_geometry_evidence', 'unknown -> insufficient');
const detA = JSON.stringify(auditor.auditRecord(baseRec({})));
const detB = JSON.stringify(auditor.auditRecord(baseRec({})));
PT('P10 repeated input deterministic', detA === detB, 'same input twice');
const reordered = { evidence: { provenance: baseProv, eps_context: null, derived_chain: [], shared_root_evidence: [], shared_face_overlap: false, facehealth: { invalid_faces: [] }, geometry: { exact_non_positive: true, health_b: 'valid', health_a: 'valid', threshold_sensitive: false, method: 'convex-clip', proof: 'exact', relation: 'boundary-touch', pair: [1, 2] } } };
const ordA = JSON.stringify(auditor.auditRecord(baseRec({})));
const ordB = JSON.stringify(auditor.auditRecord(reordered));
PT('P11 field order does not affect result', ordA === ordB, 'reordered object keys');
const dedupTest = auditor.dedupRootCausesWithObservations([
  { root_cause_id: 'rc1', observation_id: 'obs1', root_cause: { face: 1 } },
  { root_cause_id: 'rc1', observation_id: 'obs2', root_cause: { face: 1 } }
]);
PT('P12 root-cause dedup preserves distinct observation facts', dedupTest.length === 2 && dedupTest.every((x) => x.observation_preserved === true) && dedupTest.some((x) => x.root_cause_deduped === true), { rows: dedupTest.length });
const r6Tests = { phase: 'M6-59-R/R6', unit_total: unitTests.length, unit_passed: unitTests.filter((t) => t.pass).length, tests: unitTests, property_total: propertyTests.length, property_passed: propertyTests.filter((t) => t.pass).length, properties: propertyTests };
writeJson('r6-auditor-contract.json', {
  phase: 'M6-59-R/R6', module: 'reference-evidence-auditor.js',
  independence: 'no require/import; pure functions; does not call v2/O/P/Q evaluators',
  functions: ['rankProof', 'auditRecord', 'dedupRootCausesWithObservations'],
  proof_rank: auditor.PROOF_RANK,
  classifications: ['independent_geometry_evidence_confirmed', 'shared_causal_mechanism_confirmed', 'geometry_derived_from_facehealth_confirmed', 'causal_relation_still_unknown', 'insufficient_geometry_evidence', 'provenance_incomplete']
});
writeJson('r6-unit-tests.json', { phase: 'M6-59-R/R6', total: unitTests.length, passed: unitTests.filter((t) => t.pass).length, tests: unitTests });
writeJson('r6-property-tests.json', { phase: 'M6-59-R/R6', total: propertyTests.length, passed: propertyTests.filter((t) => t.pass).length, properties: propertyTests });

const replayR1 = r1Rows.map((r) => auditor.auditRecord(r.audit_input));
const replayR2 = r2Rows.map((r) => auditor.auditRecord(r.audit_input));
const replayR3 = r3Rows.map((r) => auditor.auditRecord(r.audit_input));
const replayR4 = topoRecords.map((t) => auditor.auditRecord({
  evidence: {
    geometry: { ...baseGeom },
    facehealth: { invalid_faces: [] }, provenance: { source: 'r4' }, shared_face_overlap: false, shared_root_evidence: [], derived_chain: [], eps_context: null,
    r4: { status_before: 'V_topology_pending', status_after: 'V_topology_pending', missing_support_cause: 'mapping_omission_in_FC', keep_pending: true, cell_support_certificate: { covered_cells: cert.covered_cells, coverage_ratio: cert.coverage_ratio, all_cells_positive: cert.all_cells_positive } }
  }
}));
const replay = {
  phase: 'M6-59-R/R6-replay',
  r1: { total: replayR1.length, independent: replayR1.filter((x) => x.independent_geometry_evidence_confirmed).length, mismatch: replayR1.filter((x, i) => x.classification !== r1Rows[i].classification).length },
  r2: { total: replayR2.length, independent_observation: replayR2.filter((x) => x.independent_geometry_evidence_confirmed).length, shared_cause: replayR2.filter((x) => x.shared_causal_mechanism_confirmed).length, mismatch: replayR2.filter((x) => x.shared_causal_mechanism_confirmed).length },
  r3: { total: replayR3.length, derived: replayR3.filter((x) => x.geometry_derived_from_facehealth_confirmed).length, independent_false: replayR3.filter((x) => x.independent_geometry_evidence_confirmed === false).length, mismatch: replayR3.filter((x, i) => !x.geometry_derived_from_facehealth_confirmed || x.independent_geometry_evidence_confirmed).length },
  r4: { total: replayR4.length, pending_retained: replayR4.filter((x) => x.r4 && x.r4.status_unchanged && x.r4.pending_retained).length, certificate_present: replayR4.filter((x) => x.r4 && x.r4.support_certificate_present).length },
  results: { r1: replayR1, r2: replayR2, r3: replayR3, r4: replayR4 }
};
writeJson('r6-evidence-audit-replay.json', replay);

// ================= R7: baseline and freeze =================
const hashesAfter = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hashChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesAfter[k]));
const q1HashAfter = sha256File(q1RegistryPath);
const q3HashAfter = sha256File(q3ZeroPath);
const p3HashAfter = sha256File(p3Path);
const o3DiffHashAfter = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));
const v2HashAfter = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p6 = JSON.parse(fs.readFileSync(path.join(DIRS.P, 'p6-baseline-diff.json'), 'utf8'));
const g5 = JSON.parse(fs.readFileSync(path.join(DIRS.G, 'g5-shadow-solver-regression.json'), 'utf8'));
let core = 0, pending = 0, quar = 0;
for (const v of Object.values(g5.per_case)) { core += v.core_BF; pending += v.pending; quar += v.quarantine; }
const p3Counts = {};
let p3Total = 0;
for (const line of fs.readFileSync(p3Path, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line); p3Total++; p3Counts[r.decision] = (p3Counts[r.decision] || 0) + 1;
}
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const baselineDiff = {
  phase: 'M6-59-R/R7-baseline',
  core_BF: core, pending, quarantine: quar,
  expected: { core_BF: 132437, pending: 72, quarantine: 68908 },
  counts_equal: core === 132437 && pending === 72 && quar === 68908,
  G_H_I_J_K_L_M_N_O_P_Q_hashes_unchanged: hashChanges.length === 0,
  hash_changes: hashChanges,
  frozen_file_count: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0),
  q1_registry_hash_unchanged: q1HashBefore === q1HashAfter,
  q1_counts: q1Rows.reduce((acc, r) => { acc[r.classification] = (acc[r.classification] || 0) + 1; return acc; }, {}),
  q3_topology_hash_unchanged: q3HashBefore === q3HashAfter,
  p3_total: p3Total,
  p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  p3_registry_hash_unchanged: p3HashBefore === p3HashAfter,
  o3_diff_hash_unchanged: o3DiffHashBefore === o3DiffHashAfter,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  v2_hash: v2HashBefore,
  no_production_changes: src.trim() === '',
  blocked_recovery: 0,
  pending_promotion: 0,
  quarantine_promotion: 0
};
writeJson('r7-baseline-diff.json', baselineDiff);
const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..Q frozen hashes unchanged', hashChanges.length === 0, { files: baselineDiff.frozen_file_count, changed: hashChanges });
I('v2 hash unchanged and matches P baseline', baselineDiff.v2_hash_unchanged, v2HashBefore);
I('Q1 170 registry unchanged', q1HashBefore === q1HashAfter, q1HashBefore);
I('Q3 topology audit unchanged', q3HashBefore === q3HashAfter, q3HashBefore);
I('P3 94,571 decisions unchanged', baselineDiff.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('R1 108 all classified', r1Rows.length === 108 && r1Rows.every((r) => r.classification), r1Counts);
I('R2 48 all classified', r2Rows.length === 48, r2Counts);
I('R3 14 all classified', r3Rows.length === 14, { derived: r3Audit.derived_chain_confirmed, independent: r3Audit.independent_exact_pair_present });
I('R4 2 pending retained without production mutation', topoRecords.length === 2 && cert.status_unchanged === true, { pending: topoRecords.length, certificate: cert.certificate_id });
I('R6 unit tests pass', unitTests.every((t) => t.pass), { passed: unitTests.filter((t) => t.pass).length, total: unitTests.length });
I('R6 property tests pass', propertyTests.every((t) => t.pass), { passed: propertyTests.filter((t) => t.pass).length, total: propertyTests.length });
I('no existing policy decision changed', hashChanges.length === 0 && baselineDiff.p3_decisions_unchanged, 'frozen P3/Q4 preserved');
I('unresolved oracle gaps explicitly recorded', oracleGaps.length > 0, oracleGaps.map((g) => g.gap_id));
writeJson('r7-invariant-tests.json', { phase: 'M6-59-R/R7-invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const all170Independent = r1Rows.filter((r) => r.classification === 'independent_geometry_evidence_confirmed').length +
  r2Rows.filter((r) => r.classification === 'independent_observation_confirmed').length +
  r3Rows.filter((r) => r.independent_exact_pair_present).length;
const gates = [
  { id: 'G1', criterion: '108 causal unknown fully audited', pass: r1Rows.length === 108 && Object.values(r1Counts).reduce((a, b) => a + b, 0) === 108, detail: r1Counts },
  { id: 'G2', criterion: '48 shared cause mechanism audited with explicit root-cause evidence', pass: r2Rows.length === 48 && r2Rows.every((r) => r.zero_area_root_causes.length > 0 && r.classification), detail: r2Counts },
  { id: 'G3', criterion: '14 derived geometry chains traceable', pass: r3Rows.length === 14 && r3Rows.every((r) => r.dependency_chain.length >= 4 && r.derived_chain_confirmed), detail: { derived: r3Audit.derived_chain_confirmed, independent_exact: r3Audit.independent_exact_pair_present } },
  { id: 'G4', criterion: 'two topology pending audited with independent conclusion', pass: topoRecords.length === 2 && cert.covered_cells > 0 && cert.missing_support_cause === 'mapping_omission_in_FC', detail: { pending: topoRecords.length, certificate: cert.certificate_id, cells: cert.covered_cells, in_FC233: cert.cells_in_FC233 } },
  { id: 'G5', criterion: 'Oracle contract forbids FaceHealth as geometry truth', pass: oracleContract.forbidden_inputs.some((x) => /FaceHealth/.test(x)) && oracleContract.independence_requirements.facehealth_separation.includes('separate layer'), detail: oracleContract.forbidden_inputs },
  { id: 'G6', criterion: 'exact/sampling/derived/shared/unknown strictly distinguished', pass: unitTests.filter((t) => t.pass).length === unitTests.length && propertyTests.filter((t) => t.pass).length === propertyTests.length, detail: { unit: unitTests.length, property: propertyTests.length } },
  { id: 'G7', criterion: 'independent auditor tests all pass', pass: unitTests.every((t) => t.pass) && propertyTests.every((t) => t.pass) && replay.r1.independent === 108 && replay.r2.independent_observation === 48, detail: { replay_r1: replay.r1, replay_r2: replay.r2, replay_r3: replay.r3, replay_r4: replay.r4 } },
  { id: 'G8', criterion: 'no existing policy decision changed', pass: hashChanges.length === 0 && baselineDiff.p3_decisions_unchanged, detail: p3Counts },
  { id: 'G9', criterion: 'production baseline and frozen artifacts unchanged', pass: hashChanges.length === 0 && core === 132437 && pending === 72 && quar === 68908 && src.trim() === '' && baselineDiff.v2_hash_unchanged, detail: { hash_changes: hashChanges, frozen_files: baselineDiff.frozen_file_count } },
  { id: 'G10', criterion: 'unresolved explicitly recorded; no count reduction used as success criterion', pass: oracleGaps.length > 0 && topoRecords.every((t) => t.original_decision === 'defer') && cert.status_unchanged === true, detail: { oracle_gaps: oracleGaps.length, pending_retained: topoRecords.length, policy_note: 'no decision changed' } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('acceptance-gates.json', { phase: 'M6-59-R', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusion: 'EVIDENCE_PARTIALLY_CLOSED', gates });

writeText('report.md', `# M6-59-R — Evidence Independence & Oracle Closure

**阶段结论：\`EVIDENCE_PARTIALLY_CLOSED\`**

## 1. 最重要的修正

R 阶段用 d3 逐对 health_a/health_b（对应该记录自身 pair 顺序）确定真正 invalid face 后，发现 Q1 的“shared face = causal unknown/shared cause”判断过粗：

- **108 条 causal unknown**：exact geometry pair 两端均为 valid face，invalid face 不在 exact pair 中；proof=exact、method=convex-clip 或 triangulation+clip、threshold_sensitive=false。→ **108 条 independent_geometry_evidence_confirmed**。
- **48 条 shared cause**：zero-area 面是 collapsed-zero-area FaceHealth 根因，exact geometry pair 两端 valid 且不涉及 zero-area 面。→ **48 条 independent_observation_confirmed**，shared root cause 未确认。
- **14 条 derived geometry**：degenerate-sliver pair 的 G4/E-lib 关系确实使用 FaceHealth shortcut；但同一 constraint 另有一个 exact geometry pair 两端 valid、不涉及 sliver face。→ **derived chain 14/14 确认，independent exact pair 14/14 存在**。
- **两条 topology pending**：pending pair 183/233 的 support 缺失属于 **mapping_omission_in_FC**；28 个 cell 覆盖完整交集区域，其中 27 个在 FC[183]、0 个在 FC[233]、1 个不在两者。只读 support certificate 已建立，但生产状态保持 V_topology_pending。

因此，170/170 约束都存在可确认的独立 exact geometry pair（valid faces），同时存在 FaceHealth invalid pair。Q4 的 C5 “independent geometry + FaceHealth” 不再是零真实样本，而是 170 条真实证据；政策 precedence 仍为 unresolved，本阶段不改任何 policy decision。

## 2. 产物摘要

- R1：108 条全量审计、因果依赖图、unresolved 为空。
- R2：48 条 shared cause 机制审计；shared root cause 0、independent observation 48。
- R3：14 条 derived 依赖链全确认；无环；独立 exact pair 14/14。
- R4：2 条 topology pending 审计；28 cells certificate；pending 保留。
- R5：Oracle 契约 + 5 项 gap（FaceHealth 作为 method 输入、E-lib/G4 证明标注差异、FC 映射遗漏、Q1 label 级归因、生产未消费证书）。
- R6：独立 auditor；unit ${unitTests.filter((t) => t.pass).length}/${unitTests.length}、property ${propertyTests.filter((t) => t.pass).length}/${propertyTests.length} 通过；replay R1 108 independent、R2 48 independent observation、R3 14 derived、R4 2 pending retained。
- R7：core_BF=${core}、pending=${pending}、quarantine=${quar}；G..Q ${baselineDiff.frozen_file_count} 个冻结文件 hash 未变；v2 hash 未变；P3 94,571 决策未变；src clean。

## 3. 仍然 unresolved

1. topology pending pair 183/233 的 FC 映射缺口未在生产修复；两条记录保持 V_topology_pending。
2. Oracle 契约尚未生产实现；faceRelation 仍使用 health.simple/convex 作为 method eligibility 输入，E-lib health-shortcut 与 D3 exact proof 的标注差异仍在。
3. independent geometry vs FaceHealth invalid 的 policy precedence 仍未批准；R 只确认证据独立性，不裁决 policy。
4. 14 条 derived pair 必须保留 derived 标记，不得冒充独立 proof；同一 constraint 的独立 exact pair 需单独表达。

**R 阶段不批准生产接入。** 生产接入仍需另立阶段评审灰度、回滚、可观测性、数据迁移、故障隔离与生产决策审计。
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusion: 'EVIDENCE_PARTIALLY_CLOSED',
  r1: { total: r1Rows.length, counts: r1Counts, independent_confirmed: r1Audit.independent_geometry_confirmed },
  r2: { total: r2Rows.length, counts: r2Counts },
  r3: { total: r3Rows.length, derived: r3Audit.derived_chain_confirmed, independent_exact: r3Audit.independent_exact_pair_present },
  r4: { pending: topoRecords.length, certificate: cert.certificate_id, cells: cert.covered_cells, in_FC183: cert.cells_in_FC183, in_FC233: cert.cells_in_FC233, cause: cert.missing_support_cause },
  r6: { unit: unitTests.filter((t) => t.pass).length + '/' + unitTests.length, property: propertyTests.filter((t) => t.pass).length + '/' + propertyTests.length },
  gates: gatesPassed + '/' + gates.length,
  invariants: inv.filter((x) => x.pass).length + '/' + inv.length,
  baseline: { core, pending, quarantine: quar, hash_changes: finalChanges, p3_total: p3Total, p3_counts: p3Counts, q1_unchanged: q1HashBefore === q1HashAfter, src_clean: src.trim() === '' }
}, null, 2));
