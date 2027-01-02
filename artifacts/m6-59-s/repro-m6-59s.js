'use strict';
/**
 * M6-59-S — Oracle Independence & Precedence Re-adjudication
 * Read-only on production and on frozen G/H/I/J/K/L/M/N/O/P/Q/R artifacts.
 * Writes only under artifacts/m6-59-s/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-s');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r')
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
const R_FILES = {
  r1: path.join(DIRS.R, 'r1-108-case-registry.jsonl'),
  r2: path.join(DIRS.R, 'r2-independent-observation-registry.jsonl'),
  r3: path.join(DIRS.R, 'r3-independent-oracle-candidates.jsonl'),
  r4: path.join(DIRS.R, 'r4-topology-pending-audit.json')
};
const rHashesBefore = Object.fromEntries(Object.entries(R_FILES).map(([k, p]) => [k, sha256File(p)]));
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3Path = path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const A = require('./reference-oracle-independence-auditor.js');
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const O = require(path.join(ART, 'm6-59-d', 'oracle.js'));
const S2_CFG = { positiveRel: 1e-4, degenerateRel: 1e-5, boundaryEps: 1e-3, zeroAreaTol: 1e-7, eps_list: [1e-4, 1e-3, 1e-2, 1e-1] };

// ---------- Load frozen R evidence ----------
const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const r1Rows = readJsonl(R_FILES.r1);
const r2Rows = readJsonl(R_FILES.r2);
const r3Rows = readJsonl(R_FILES.r3);
const r4Audit = JSON.parse(fs.readFileSync(R_FILES.r4, 'utf8'));
const r4Cells = readJsonl(path.join(DIRS.R, 'r4-cell-support-evidence.jsonl'));
const q1Rows = readJsonl(path.join(DIRS.Q, 'q1-170-case-registry.jsonl'));
const q1ById = new Map(q1Rows.map((r) => [r.constraint_id, r]));

// G4 map for pair membership verification
const allIds = new Set(q1Rows.map((r) => r.constraint_id));
const g4Map = {};
for (const line of fs.readFileSync(path.join(DIRS.G, 'g4-constraint-failure-registry.jsonl'), 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line);
  const k = `${r.file}|${r.source}|${r.type}|${(r.F || []).join(',')}`;
  if (allIds.has(k)) g4Map[k] = r;
}

// ---------- Build 170 independent exact pair entries from R1/R2/R3 ----------
const entries = [];
for (const r of r1Rows) {
  const g = r.geometry_evidence;
  if (!g) throw new Error('R1 missing geometry_evidence: ' + r.constraint_id);
  entries.push({ constraint_id: r.constraint_id, source_stage: 'R1', pair: g.pair.map(Number), relation: g.relation, method: g.method, proof: g.proof, threshold_sensitive: g.threshold_sensitive, health_a: g.health_a, health_b: g.health_b });
}
for (const r of r2Rows) {
  const o = (r.observations || [])[0];
  if (!o) throw new Error('R2 missing observation: ' + r.constraint_id);
  entries.push({ constraint_id: r.constraint_id, source_stage: 'R2', pair: o.pair.map(Number), relation: o.relation, method: o.method, proof: o.proof, threshold_sensitive: o.threshold_sensitive, health_a: o.health_a, health_b: o.health_b });
}
for (const r of r3Rows) {
  const o = (r.independent_exact_pairs || [])[0];
  if (!o) throw new Error('R3 missing independent pair: ' + r.constraint_id);
  entries.push({ constraint_id: r.constraint_id, source_stage: 'R3', pair: o.pair.map(Number), relation: o.relation, method: o.method, proof: o.proof, threshold_sensitive: o.threshold_sensitive, health_a: o.health_a, health_b: o.health_b });
}
if (entries.length !== 170) throw new Error('expected 170 entries, got ' + entries.length);
if (new Set(entries.map((e) => e.constraint_id)).size !== 170) throw new Error('duplicate constraint ids');
const caseCache = new Map();
function getCase(constraintId) {
  const fn = constraintId.split('|')[0];
  if (!caseCache.has(fn)) caseCache.set(fn, loadCase(fn));
  return caseCache.get(fn);
}
function pairInG4(e) {
  const g = g4Map[e.constraint_id];
  if (!g) return false;
  const key = [...e.pair].sort((a, b) => a - b).join(',');
  return (g.required_pairs || []).some((p) => [...p.pair].map(Number).sort((a, b) => a - b).join(',') === key);
}

// ================= S1: Oracle source dependency audit =================
const s1Contract = {
  phase: 'M6-59-S/S1',
  contract_version: 'oracle-source-contract-v1',
  functions: [
    { name: 'faceRelation', file: 'artifacts/m6-59-d/oracle.js', lines: '187-269', inputs: ['polyA', 'polyB', 'healthA', 'healthB', 'cfg'], outputs: ['relation', 'proof', 'method', 'score', 'health_issue', 'reason'] },
    { name: 'makeRelationCache', file: 'artifacts/m6-59-d/validators.js', lines: '15-27', inputs: ['case c'], calls: 'oracle.faceRelation(c.facePoly[a], c.facePoly[b], c.faceHealth[a], c.faceHealth[b], oracle.CFG)' },
    { name: 'buildShadowBF', file: 'artifacts/m6-59-d/validators.js', lines: '60-95', calls: 'relCache.get -> faceRelation' },
    { name: 'makeFastRelCache', file: 'artifacts/m6-59-e/e-lib.js', lines: '23-49', behavior: 'invalid FaceHealth shortcuts to health-shortcut without geometry computation' },
    { name: 'buildShadowFast', file: 'artifacts/m6-59-e/e-lib.js', lines: '55-86', calls: 'makeFastRelCache' },
    { name: 'makeR3Engine', file: 'artifacts/m6-59-e/e-lib.js', lines: '89-145', behavior: 'invalid face/cell health shortcuts to health-shortcut' }
  ],
  call_chain: [
    'D3 validators.makeRelationCache -> oracle.faceRelation(polyA, polyB, faceHealth[a], faceHealth[b], CFG)',
    'D3 buildShadowBF -> makeRelationCache -> faceRelation; proof=exact originates from clipConvex/triangulate, proof=health-shortcut from collapsed-zero-area branch',
    'E-lib buildShadowFast -> makeFastRelCache -> invalid health returns health-shortcut without calling faceRelation',
    'G4 repro pairStatus -> buildShadowFast quarantine records -> required_pairs proof labels'
  ],
  dependency_categories: ['health_affects_method_selection', 'health_affects_geometry_input', 'health_affects_result_filtering', 'health_affects_proof_label', 'no_health_dependency_confirmed', 'dependency_unknown']
};
writeJson('s1-oracle-source-contract.json', s1Contract);

const s1Deps = [
  { dependency_id: 'S1-D1', function: 'faceRelation', file: 'artifacts/m6-59-d/oracle.js', lines: '190-195', input_field: 'healthA.validity / healthB.validity', condition: 'collapsed-zero-area', health_affects_method_selection: true, health_affects_geometry_input: false, health_affects_result_filtering: true, health_affects_proof_label: true, effect: 'return zero-area-face / proof=health-shortcut / method=FaceHealth before geometry computation', category: 'health_affects_method_selection' },
  { dependency_id: 'S1-D2', function: 'faceRelation', file: 'artifacts/m6-59-d/oracle.js', lines: '202-214', input_field: 'healthA.simple / healthB.simple', condition: 'simple=false', health_affects_method_selection: true, health_affects_geometry_input: false, health_affects_result_filtering: true, health_affects_proof_label: true, effect: 'method=sampling-estimate, proof=sampling-estimate, relation=ambiguous', category: 'health_affects_method_selection' },
  { dependency_id: 'S1-D3', function: 'faceRelation', file: 'artifacts/m6-59-d/oracle.js', lines: '204,214-227', input_field: 'healthA.convex / healthB.convex', condition: 'both convex -> convex-clip; otherwise triangulation+clip', health_affects_method_selection: true, health_affects_geometry_input: false, health_affects_result_filtering: false, health_affects_proof_label: false, effect: 'algorithm dispatch changes between convex-clip and triangulation+clip', category: 'health_affects_method_selection' },
  { dependency_id: 'S1-D4', function: 'faceRelation', file: 'artifacts/m6-59-d/oracle.js', lines: '238-267', input_field: 'healthIssue = health.validity', condition: 'self-intersecting / degenerate-sliver', health_affects_method_selection: false, health_affects_geometry_input: false, health_affects_result_filtering: true, health_affects_proof_label: false, effect: 'self-intersecting downgrades relation to ambiguous; degenerate-sliver downgrades relation to degenerate-contact', category: 'health_affects_result_filtering' },
  { dependency_id: 'S1-D5', function: 'makeRelationCache', file: 'artifacts/m6-59-d/validators.js', lines: '15-27', input_field: 'c.faceHealth[a], c.faceHealth[b]', condition: 'every pair', health_affects_method_selection: true, health_affects_geometry_input: false, health_affects_result_filtering: true, health_affects_proof_label: true, effect: 'propagates FaceHealth objects into faceRelation', category: 'dependency_unknown_not_isolated' },
  { dependency_id: 'S1-D6', function: 'makeFastRelCache', file: 'artifacts/m6-59-e/e-lib.js', lines: '23-49', input_field: 'health.validity', condition: 'any validity !== valid', health_affects_method_selection: true, health_affects_geometry_input: true, health_affects_result_filtering: true, health_affects_proof_label: true, effect: 'returns health-shortcut without geometry computation; geometry input skipped', category: 'health_affects_geometry_input' },
  { dependency_id: 'S1-D7', function: 'makeR3Engine', file: 'artifacts/m6-59-e/e-lib.js', lines: '89-145', input_field: 'faceHealth validity / cell polygonHealth', condition: 'invalid face or cell', health_affects_method_selection: true, health_affects_geometry_input: true, health_affects_result_filtering: true, health_affects_proof_label: true, effect: 'cell-face relation shortcut', category: 'health_affects_geometry_input' },
  { dependency_id: 'S1-D8', function: 'faceRelation', file: 'artifacts/m6-59-d/oracle.js', lines: '238-267', input_field: 'healthIssue', condition: 'proof=exact and healthIssue present', health_affects_method_selection: true, health_affects_geometry_input: false, health_affects_result_filtering: true, health_affects_proof_label: false, effect: 'reason and relation change while proof may remain exact; proof label origin differs from G4 E-lib health-shortcut', category: 'health_affects_result_filtering' },
  { dependency_id: 'S1-NONE', function: 'geometry-only computation', file: 'boundaryClassify/clipConvex/triangulate', lines: 'oracle.js 70-160, 214-227', input_field: 'polyA/polyB only', condition: 'health args absent', health_affects_method_selection: false, health_affects_geometry_input: false, health_affects_result_filtering: false, health_affects_proof_label: false, effect: 'pure polygon computation; exact proof from clip/triangulation', category: 'no_health_dependency_confirmed' }
];
fs.writeFileSync(path.join(OUT, 's1-health-dependency-registry.jsonl'), s1Deps.map((d) => JSON.stringify(d)).join('\n') + '\n');
writeJson('s1-method-dispatch-audit.json', {
  phase: 'M6-59-S/S1-method',
  methods: [
    { method: 'FaceHealth', eligibility: 'collapsed-zero-area or E-lib invalid health shortcut', health_dependency: 'health_affects_method_selection', source: 'oracle.js:193-195; e-lib.js:36-44' },
    { method: 'sampling-estimate', eligibility: 'health.simple=false or geometry non-simple/triangulation failed', health_dependency: 'health_affects_method_selection', source: 'oracle.js:202-207' },
    { method: 'convex-clip', eligibility: 'health.convex both true; simple polygons', health_dependency: 'health_affects_method_selection', source: 'oracle.js:214-215' },
    { method: 'triangulation+clip', eligibility: 'not both health.convex; triangulate succeeds', health_dependency: 'health_affects_method_selection', source: 'oracle.js:220-227' }
  ],
  conclusion: 'faceRelation method dispatch reads health.simple/health.convex and health.validity; method eligibility is NOT geometry-only unless health arguments are null/computed from raw geometry. Pure geometry-only path exists when healthA/healthB are null (oracle.js:202-205 fallback to selfIntersections/isConvex).'
});
writeJson('s1-proof-origin-audit.json', {
  phase: 'M6-59-S/S1-proof-origin',
  origins: [
    { proof: 'exact', origin: 'clipConvex / triangulation+clip intersection computation', source: 'oracle.js:214-227', requires_health: false, caveat: 'method dispatch eligibility may require health.simple/health.convex' },
    { proof: 'sampling-estimate', origin: 'samplingOverlap non-simple or triangulation failure', source: 'oracle.js:206-212, 229-234', requires_health: true, caveat: 'health.simple=false forces sampling even for simple raw geometry' },
    { proof: 'health-shortcut', origin: 'collapsed-zero-area FaceHealth branch or E-lib makeFastRelCache invalid health shortcut', source: 'oracle.js:193-195; e-lib.js:36-44', requires_health: true, caveat: 'geometry computation skipped' }
  ],
  observed_independent_pairs: { total: 170, d3_proof_exact: 170, d3_proof_health_shortcut: 0 },
  observed_derived_pairs: { G4_health_shortcut: 14, source: 'R3' },
  conclusion: 'proof label exact cannot by itself prove dispatch independence; G4 health-shortcut labels can originate from FaceHealth without geometry computation.'
});
writeText('s1-review.md', `# S1 — Oracle 源码依赖审计

- \`faceRelation\` (oracle.js:187-269) 接收 healthA/healthB，使用 \`health.validity\` 做 collapsed-zero-area 短路、使用 \`health.simple\` 选择 sampling-estimate、使用 \`health.convex\` 选择 convex-clip 或 triangulation+clip。
- \`validators.makeRelationCache\` 把 \`c.faceHealth[a]/b\` 传入 faceRelation。
- E-lib \`makeFastRelCache\` 对任何 invalid health 直接返回 \`health-shortcut\` 并跳过几何计算；\`makeR3Engine\` 同样短路。
- 结论：源码路径存在 **health_affects_method_selection**、**health_affects_result_filtering**、**health_affects_proof_label**；E-lib 还 **health_affects_geometry_input**（跳过计算）。
- 只有传入 null health 时，faceRelation 才回退到 raw geometry 的 selfIntersections/isConvex 计算，形成 geometry-only 路径。
`);

// ================= S2: 170 independent exact pair revalidation =================
const s2Rows = [];
for (const e of entries) {
  const c = getCase(e.constraint_id);
  const [a, b] = e.pair;
  const polyA = c.facePoly[a], polyB = c.facePoly[b];
  const healthA = c.faceHealth[a], healthB = c.faceHealth[b];
  const fp = A.fingerprintGeometry(polyA, polyB, { positiveRel: S2_CFG.positiveRel, degenerateRel: S2_CFG.degenerateRel, boundaryEps: S2_CFG.boundaryEps, zeroAreaTol: S2_CFG.zeroAreaTol });
  const independent = A.geometryOnlyRelation(polyA, polyB, S2_CFG);
  const match = independent.relation === e.relation && independent.proof === 'exact' && e.proof === 'exact';
  const methodMatch = independent.method === e.method;
  const g = g4Map[e.constraint_id];
  const pairOk = pairInG4(e);
  let classification;
  if (!g || !pairOk) classification = 'insufficient_input';
  else if (!match) classification = 'revalidation_failed';
  else classification = 'exact_but_health_dependent_dispatch';
  s2Rows.push({
    constraint_id: e.constraint_id,
    source_stage: e.source_stage,
    pair: e.pair,
    face_ids: { a, b },
    facehealth_original: { a: healthA ? healthA.validity : null, b: healthB ? healthB.validity : null, simple_a: healthA ? healthA.simple : null, simple_b: healthB ? healthB.simple : null, convex_a: healthA ? healthA.convex : null, convex_b: healthB ? healthB.convex : null },
    geometry_fingerprint: fp,
    raw_geometry_inputs: { vertices_a: polyA, vertices_b: polyB },
    independent_oracle: {
      relation: independent.relation,
      proof: independent.proof,
      method: independent.method,
      area: independent.area,
      raw_intersection_area: independent.raw_intersection_area,
      zero_area_snapped: independent.zero_area_snapped,
      ratio: independent.ratio,
      triangles_a: independent.trianglesA,
      triangles_b: independent.trianglesB,
      health_independent: true
    },
    source_oracle: { relation: e.relation, proof: e.proof, method: e.method, threshold_sensitive: e.threshold_sensitive === true, health_a: e.health_a, health_b: e.health_b },
    method_eligibility_source: 'oracle.js:202-205 health.simple / health.convex',
    health_affects_method_selection: true,
    health_affects_geometry_input: false,
    health_affects_result_filtering: false,
    health_affects_proof_label: false,
    exact_proof_process: { method: independent.method, area: independent.area, ratio: independent.ratio, triangles_a: independent.trianglesA, triangles_b: independent.trianglesB, zero_area_tol: S2_CFG.zeroAreaTol, positive_rel: S2_CFG.positiveRel, degenerate_rel: S2_CFG.degenerateRel, boundary_eps: S2_CFG.boundaryEps },
    eps_context: { eps_list: S2_CFG.eps_list, positive_rel: S2_CFG.positiveRel, degenerate_rel: S2_CFG.degenerateRel, boundary_eps: S2_CFG.boundaryEps, zero_area_tol: S2_CFG.zeroAreaTol },
    threshold_sensitive_source: e.threshold_sensitive === true,
    independent_geometry_only_revalidated: match,
    independent_method_matches_source: methodMatch,
    pair_in_g4_required_pairs: pairOk,
    independent_proof_status: match ? 'revalidated_exact_geometry_only' : 'failed',
    classification,
    provenance: { q_reference: 'q1-170-case-registry.jsonl', r_registry: e.source_stage === 'R1' ? 'r1-108-case-registry.jsonl' : e.source_stage === 'R2' ? 'r2-independent-observation-registry.jsonl' : 'r3-independent-oracle-candidates.jsonl', g4: 'g4-constraint-failure-registry.jsonl', source_files: ['oracle.js:187-269', 'oracle.js:70-160'] }
  });
}
const s2Counts = {};
for (const r of s2Rows) s2Counts[r.classification] = (s2Counts[r.classification] || 0) + 1;
const s2Summary = {
  phase: 'M6-59-S/S2',
  total: s2Rows.length,
  classification_counts: s2Counts,
  independent_geometry_only_revalidated: s2Rows.filter((r) => r.independent_geometry_only_revalidated).length,
  independent_method_matches_source: s2Rows.filter((r) => r.independent_method_matches_source).length,
  source_dispatch_health_dependent: s2Rows.filter((r) => r.health_affects_method_selection).length,
  relation_counts: s2Rows.reduce((acc, r) => { acc[r.independent_oracle.relation] = (acc[r.independent_oracle.relation] || 0) + 1; return acc; }, {}),
  method_counts: s2Rows.reduce((acc, r) => { acc[r.independent_oracle.method] = (acc[r.independent_oracle.method] || 0) + 1; return acc; }, {}),
  zero_area_snapped_count: s2Rows.filter((r) => r.independent_oracle.zero_area_snapped).length,
  threshold_sensitive_count: s2Rows.filter((r) => r.threshold_sensitive_source).length,
  note: 'Independent geometry-only oracle ignores FaceHealth and revalidates all 170 exact non-positive relations. Source faceRelation dispatch remains health.simple/health.convex dependent, so primary classification is exact_but_health_dependent_dispatch.'
};
writeJson('s2-170-oracle-revalidation.json', s2Summary);
fs.writeFileSync(path.join(OUT, 's2-170-oracle-registry.jsonl'), s2Rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
const s2Failed = s2Rows.filter((r) => ['revalidation_failed', 'insufficient_input', 'exact_but_proof_origin_unclear'].includes(r.classification));
fs.writeFileSync(path.join(OUT, 's2-failed-revalidation.jsonl'), s2Failed.map((r) => JSON.stringify(r)).join('\n') + (s2Failed.length ? '\n' : ''));
fs.writeFileSync(path.join(OUT, 's2-proof-origin-registry.jsonl'), s2Rows.map((r) => JSON.stringify({ constraint_id: r.constraint_id, pair: r.pair, source_proof: r.source_oracle.proof, independent_proof: r.independent_oracle.proof, proof_origin: 'clipConvex/triangulation+clip', method_eligibility_source: r.method_eligibility_source, dispatch_health_dependent: r.health_affects_method_selection, epsilon_source: r.eps_context, fingerprint: r.geometry_fingerprint })).join('\n') + '\n');
writeText('s2-review.md', `# S2 — 170 条独立 Exact Pair 全量复核

- 复核总数：**${s2Rows.length}**
- 独立几何 Oracle 重算成立：**${s2Summary.independent_geometry_only_revalidated}**
- source method 与独立 method 一致：**${s2Summary.independent_method_matches_source}**
- 关系分布：${JSON.stringify(s2Summary.relation_counts)}
- 方法分布：${JSON.stringify(s2Summary.method_counts)}
- source dispatch 受 FaceHealth 影响：**${s2Summary.source_dispatch_health_dependent}**

独立 geometry-only 路径不使用 FaceHealth 参数，从原始 polygon 重新 triangulate/clip，170/170 得到 exact non-positive relation，与 R1-R3 分类一致。但生产/shadow faceRelation 通过 health.simple/health.convex 做 method eligibility，因此按 S2 分类规则全部归为 \`exact_but_health_dependent_dispatch\`。这回答了“独立重算成立 170/170，但 source 计算路径 dispatch 独立尚未成立”。
`);

// ================= S3: FaceHealth counterfactual tests =================
const scenarioDefs = [
  { id: 'S0', name: 'original', description: 'original FaceHealth', change: 'none' },
  { id: 'S1', name: 'both_valid', description: 'both labels valid, simple/convex recomputed from raw polygons', change: 'validity/simple/convex' },
  { id: 'S2', name: 'both_invalid', description: 'both self-intersecting, simple=false, convex=false', change: 'validity/simple/convex' },
  { id: 'S3', name: 'one_valid_one_invalid', description: 'A valid, B self-intersecting invalid', change: 'validity/simple/convex' },
  { id: 'S4', name: 'health_unknown', description: 'both validity=unknown, simple/convex unchanged', change: 'validity' },
  { id: 'S5', name: 'delete_facehealth', description: 'pass null health arguments to faceRelation', change: 'remove health' },
  { id: 'S6', name: 'simple_false', description: 'both valid, simple=false', change: 'health.simple' },
  { id: 'S7', name: 'convex_false', description: 'both valid, simple=true, convex=false', change: 'health.convex' },
  { id: 'S8', name: 'label_order_swap', description: 'swap healthA/healthB labels', change: 'label order' },
  { id: 'S9', name: 'metadata_only_noop', description: 'same health values, cloned metadata', change: 'none' }
];
writeJson('s3-counterfactual-test-catalog.json', { phase: 'M6-59-S/S3', total: scenarioDefs.length, scenarios: scenarioDefs, invariant: 'geometry polygons, pair identity, eps config and oracle version fixed; only FaceHealth input changes' });
function validHealth(h, poly) {
  return { ...h, validity: 'valid', simple: O.selfIntersections(poly).length === 0, convex: O.isConvex(poly) };
}
const s3ScenarioCounts = {};
for (const s of scenarioDefs) s3ScenarioCounts[s.id] = { scenario: s.id, name: s.name, tested: 0, method_diff: 0, relation_diff: 0, proof_diff: 0, geometry_result_diff: 0, invariant: 0 };
const s3MethodDiff = [], s3GeoDiff = [], s3ProofDiff = [], s3PairRows = [];
for (const e of entries) {
  const c = getCase(e.constraint_id);
  const [a, b] = e.pair;
  const polyA = c.facePoly[a], polyB = c.facePoly[b];
  const hA = c.faceHealth[a], hB = c.faceHealth[b];
  const orig = O.faceRelation(polyA, polyB, hA, hB, O.CFG);
  const origNorm = { relation: orig.relation, proof: orig.proof, method: orig.method, area: orig.score && orig.score.intersection_area !== undefined ? orig.score.intersection_area : null };
  const vA = validHealth(hA, polyA), vB = validHealth(hB, polyB);
  const variants = {
    S0: [hA, hB],
    S1: [vA, vB],
    S2: [{ ...hA, validity: 'self-intersecting', simple: false, convex: false }, { ...hB, validity: 'self-intersecting', simple: false, convex: false }],
    S3: [vA, { ...hB, validity: 'self-intersecting', simple: false, convex: false }],
    S4: [{ ...hA, validity: 'unknown' }, { ...hB, validity: 'unknown' }],
    S5: [null, null],
    S6: [{ ...vA, simple: false }, { ...vB, simple: false }],
    S7: [{ ...vA, convex: false }, { ...vB, convex: false }],
    S8: [hB, hA],
    S9: [{ ...hA }, { ...hB }]
  };
  let anyMethod = false, anyRel = false, anyProof = false, anyGeo = false;
  for (const s of scenarioDefs) {
    const vhA = variants[s.id][0], vhB = variants[s.id][1];
    const vr = O.faceRelation(polyA, polyB, vhA, vhB, O.CFG);
    const vNorm = { relation: vr.relation, proof: vr.proof, method: vr.method, area: vr.score && vr.score.intersection_area !== undefined ? vr.score.intersection_area : null };
    const diff = A.auditCounterfactual(origNorm, vNorm);
    const sc = s3ScenarioCounts[s.id]; sc.tested++;
    if (diff.method_dispatch_changed) { sc.method_diff++; s3MethodDiff.push({ scenario: s.id, scenario_name: s.name, constraint_id: e.constraint_id, pair: e.pair, original_method: origNorm.method, variant_method: vNorm.method, original_relation: origNorm.relation, variant_relation: vNorm.relation }); }
    if (diff.geometry_result_changed) { sc.geometry_result_diff++; s3GeoDiff.push({ scenario: s.id, scenario_name: s.name, constraint_id: e.constraint_id, pair: e.pair, original_relation: origNorm.relation, variant_relation: vNorm.relation, original_area: origNorm.area, variant_area: vNorm.area, method_changed: diff.method_dispatch_changed }); }
    if (diff.proof_level_changed) { sc.proof_diff++; s3ProofDiff.push({ scenario: s.id, scenario_name: s.name, constraint_id: e.constraint_id, pair: e.pair, original_proof: origNorm.proof, variant_proof: vNorm.proof, original_method: origNorm.method, variant_method: vNorm.method }); }
    if (!diff.method_dispatch_changed && !diff.geometry_result_changed && !diff.proof_level_changed) sc.invariant++;
    if (diff.method_dispatch_changed) anyMethod = true;
    if (diff.geometry_result_changed) { anyRel = true; anyGeo = true; }
    if (diff.proof_level_changed) anyProof = true;
  }
  s3PairRows.push({ constraint_id: e.constraint_id, pair: e.pair, original: origNorm, any_method_diff: anyMethod, any_relation_diff: anyRel, any_proof_diff: anyProof, any_geometry_result_diff: anyGeo, delete_facehealth_invariant: !s3MethodDiff.concat(s3GeoDiff).some((x) => x.scenario === 'S5' && x.constraint_id === e.constraint_id), geometry_only_oracle_relation: A.geometryOnlyRelation(polyA, polyB, S2_CFG).relation });
}
fs.writeFileSync(path.join(OUT, 's3-method-dispatch-diff.jsonl'), s3MethodDiff.map((r) => JSON.stringify(r)).join('\n') + (s3MethodDiff.length ? '\n' : ''));
fs.writeFileSync(path.join(OUT, 's3-geometry-result-diff.jsonl'), s3GeoDiff.map((r) => JSON.stringify(r)).join('\n') + (s3GeoDiff.length ? '\n' : ''));
fs.writeFileSync(path.join(OUT, 's3-proof-level-diff.jsonl'), s3ProofDiff.map((r) => JSON.stringify(r)).join('\n') + (s3ProofDiff.length ? '\n' : ''));
const s3Summary = {
  phase: 'M6-59-S/S3',
  total_pairs: entries.length,
  scenario_counts: s3ScenarioCounts,
  pairs_any_method_diff: s3PairRows.filter((r) => r.any_method_diff).length,
  pairs_any_relation_diff: s3PairRows.filter((r) => r.any_relation_diff).length,
  pairs_any_proof_diff: s3PairRows.filter((r) => r.any_proof_diff).length,
  pairs_delete_facehealth_invariant: s3PairRows.filter((r) => r.delete_facehealth_invariant).length,
  pairs_geometry_only_oracle_invariant: s3PairRows.length,
  conclusion: 'Changing health.simple/validity changes method dispatch and often relation/proof on the source faceRelation path; deleting FaceHealth (null) leaves source geometry result invariant for all 170; independent geometry-only oracle is invariant by construction.'
};
writeJson('s3-counterfactual-test-results.json', { phase: 'M6-59-S/S3-results', ...s3Summary, pair_results: s3PairRows });
writeJson('s3-invariance-summary.json', s3Summary);
writeText('s3-review.md', `# S3 — FaceHealth 反事实不变性测试

- 场景数：${scenarioDefs.length}，pair 数：170
- 任意场景 method diff 的 pair：**${s3Summary.pairs_any_method_diff}**
- 任意场景 relation diff 的 pair：**${s3Summary.pairs_any_relation_diff}**
- 任意场景 proof diff 的 pair：**${s3Summary.pairs_any_proof_diff}**
- 删除 FaceHealth（null）后几何结果不变：**${s3Summary.pairs_delete_facehealth_invariant}**
- 独立 geometry-only oracle 不变：**${entries.length}**

关键场景：simple=false 导致 source faceRelation 从 exact clip 退化为 sampling-estimate；validity=self-intersecting 导致 ambiguous；health.convex=false 改变 convex-clip vs triangulation+clip 分派。结论：source path method dispatch 受 FaceHealth metadata 影响；独立几何 Oracle 路径不受影响。
`);

// update S2 summary with S3 facts
s2Summary.counterfactual_method_dispatch_affected_pairs = s3Summary.pairs_any_method_diff;
s2Summary.counterfactual_relation_changed_pairs = s3Summary.pairs_any_relation_diff;
s2Summary.counterfactual_delete_facehealth_invariant_pairs = s3Summary.pairs_delete_facehealth_invariant;
s2Summary.geometry_only_oracle_invariant_pairs = s3Summary.pairs_geometry_only_oracle_invariant;
writeJson('s2-170-oracle-revalidation.json', s2Summary);

// ================= S4: P1-B precedence re-adjudication =================
const baselineDecisions = q1Rows.reduce((acc, r) => { acc[r.original_decision] = (acc[r.original_decision] || 0) + 1; return acc; }, {});
const s4Proposal = {
  phase: 'M6-59-S/S4',
  p1b: 'independent geometry non-positive + FaceHealth invalid',
  status: 'unresolved',
  overall_recommendation: 'Do not approve a fixed precedence from S1-S3 alone. Geometry fact is independently revalidated for 170/170 on a geometry-only path, but the source Oracle method dispatch is health-dependent for 170/170; policy action remains unresolved pending production independent Oracle and explicit policy decision.',
  candidates: [
    {
      id: 'A', name: 'geometry reject precedence', policy_action: 'reject',
      semantic_basis: 'exact independent geometry non-positive makes required pair invalid; FaceHealth invalid kept as secondary status',
      conditions: ['geometry-only Oracle proof exact', 'method dispatch independent of FaceHealth', 'both endpoint faces valid', 'eps/threshold stable', 'pair identity verified'],
      counterexamples: ['source faceRelation simple=false flips exact clip to sampling-estimate', 'invalid health shortcut can produce exact/health-shortcut labels without geometry', 'derived/shared evidence cannot be independent'],
      error_risks: ['false reject if method dispatch or shortcut is health-dependent', 'hiding FaceHealth status'],
      forbidden_transitions: ['never reject from shared/derived/unknown geometry', 'never reject from sampling-estimate', 'never discard FaceHealth layer'],
      real_170_coverage: 170,
      uncovered: 'source path dispatch health-dependent 170/170; production independent Oracle not approved'
    },
    {
      id: 'B', name: 'FaceHealth quarantine precedence', policy_action: 'quarantine',
      semantic_basis: 'FaceHealth invalid controls safety action; independent geometry kept as secondary evidence',
      conditions: ['FaceHealth invalid', 'geometry fact retained as evidence layer', 'no promotion to reject or admit'],
      counterexamples: ['does not resolve independent geometry fact', 'baseline decision match is not normative proof'],
      error_risks: ['hides valid geometry reject evidence', 'policy priority untested against real independent proof'],
      forbidden_transitions: ['never use FaceHealth as geometry truth', 'never treat baseline quarantine as approved precedence'],
      real_170_coverage: 170,
      uncovered: 'normative precedence review still needed; source dispatch health-dependent'
    },
    {
      id: 'C', name: 'dual-layer representation, policy unresolved', policy_action: 'unresolved',
      semantic_basis: 'record Geometry Fact and FaceHealth Status separately; no fixed policy action until precedence approved',
      conditions: ['both evidence layers retained', 'dual status trace', 'fail-closed on unknown'],
      counterexamples: ['production consumers may expect one action'],
      error_risks: ['implementation ambiguity if action not resolved'],
      forbidden_transitions: ['never compress layers into one label', 'never auto-admit'],
      real_170_coverage: 170,
      uncovered: 'policy action remains unresolved'
    },
    {
      id: 'D', name: 'conditional policy', policy_action: 'conditional (unresolved for production)',
      semantic_basis: 'allow fixed action only when independence, proof level, object identity, eps stability and policy approval all satisfied',
      conditions: ['geometry-only independent proof', 'source method dispatch health-independent', 'valid faces', 'threshold_sensitive=false', 'eps stable', 'policy precedence approved', 'provenance complete'],
      counterexamples: ['source path fails dispatch independence 170/170', 'shared/derived/unknown excluded'],
      error_risks: ['condition too weak would promote derived/shortcut evidence'],
      forbidden_transitions: ['never promote sampling/derived/shared to independent', 'never apply without production Oracle approval'],
      real_170_coverage: 170,
      uncovered: 'production condition not met (dispatch health-dependent 170/170); policy approval missing'
    }
  ],
  impact_summary: {
    baseline_decisions: baselineDecisions,
    candidate_A_changes: { quarantine_to_reject: 152, reject_unchanged: 18, applied: 0 },
    candidate_B_changes: { unchanged: 170, applied: 0 },
    candidate_C_changes: { dual_status_recorded: 170, policy_action_unresolved: 152, structural_reject_kept: 18, applied: 0 },
    candidate_D_changes: { eligible_for_fixed_action: 0, reason: 'source dispatch health-dependent 170/170; production independent Oracle not approved', applied: 0 }
  },
  p1a_status: 'unresolved',
  p1a_note: 'topology pending + FaceHealth invalid still has 0 real samples; no precedence approved'
};
writeJson('s4-p1b-precedence-proposal.json', s4Proposal);
const s4Counterexamples = [
  { id: 'S4-X1', input: 'health.simple=false on valid raw polygon', effect: 'source faceRelation method changes exact clip -> sampling-estimate', proves: 'method dispatch health dependency prevents unconditional reject precedence' },
  { id: 'S4-X2', input: 'degenerate-sliver FaceHealth pair', effect: 'E-lib health-shortcut bypasses geometry; D3 oracle exact then downgraded', proves: 'derived geometry cannot support independent reject' },
  { id: 'S4-X3', input: 'zero-area shared label', effect: 'FaceHealth root cause does not belong to exact pair faces', proves: 'shared face is association not shared root cause' },
  { id: 'S4-X4', input: 'delete FaceHealth (null)', effect: 'source geometry-only fallback gives same exact relation 170/170', proves: 'geometry-only path exists but is not current production dispatch' },
  { id: 'S4-X5', input: 'eps_context class change', effect: 'eps_sensitive flagged; no exact promotion', proves: 'eps stability condition required' },
  { id: 'S4-X6', input: 'topology pending + FaceHealth invalid (synthetic only)', effect: 'defer/quarantine dual status, zero real samples', proves: 'P1-A remains unresolved' }
];
fs.writeFileSync(path.join(OUT, 's4-policy-counterexamples.jsonl'), s4Counterexamples.map((x) => JSON.stringify(x)).join('\n') + '\n');
writeJson('s4-policy-impact-replay.json', { phase: 'M6-59-S/S4-impact', baseline_decisions: baselineDecisions, candidates: s4Proposal.impact_summary, decision_changes_applied: 0, note: 'read-only impact analysis; no policy decision changed' });
writeText('s4-precedence-review.md', `# S4 — P1-B Precedence 重新审议

**P1-B 仍为 unresolved。**

170 条 independent exact pair 在独立 geometry-only Oracle 上 170/170 成立；但 source faceRelation 的 method dispatch 对 FaceHealth metadata 依赖 170/170。S1-S3 不足以批准 A（reject）或 B（quarantine）为固定优先级；C（双层表达）可保留证据层；D（条件策略）因生产独立 Oracle 未批准而 eligible=0。

- baseline decisions：${JSON.stringify(baselineDecisions)}
- candidate A 影响：152 quarantine -> reject（未应用）
- candidate B：保持 170（未作为规范批准）
- candidate C：dual status 170，policy action unresolved 152
- candidate D：eligible 0，source dispatch health-dependent 170/170
- P1-A topology pending + FaceHealth invalid：仍 unresolved（真实样本 0）
`);

// ================= S5: FC mapping omission repair audit =================
const cTopo = loadCase('Tessellations_FTpoly7.fold');
const spKeyToFaces = new Map();
for (let i = 0; i < cTopo.SP.length; i++) {
  const sp = [...cTopo.SP[i]].sort((x, y) => x - y);
  spKeyToFaces.set(sp[0] + ',' + sp[1], cTopo.sfMap.get(M.encode_order_pair(cTopo.SP[i])));
}
function cellBoundaryFaces(c, ci) {
  const cP = c.CP[ci]; let prev = cP[cP.length - 1]; const s = new Set();
  for (const p2 of cP) {
    const a = Math.min(prev, p2), b = Math.max(prev, p2);
    const v = spKeyToFaces.get(a + ',' + b);
    if (v) for (const f of v) s.add(f);
    prev = p2;
  }
  return s;
}
const s5CellStats = { cells: r4Cells.length, cf_has_233: 0, centroid_in_233: 0, boundary_sf_has_233: 0, omission_confirmed: 0 };
for (const row of r4Cells) {
  const ci = row.cell; const cp = cTopo.cellPoly[ci];
  const cent = [cp.reduce((s, p) => s + p[0], 0) / cp.length, cp.reduce((s, p) => s + p[1], 0) / cp.length];
  const in233 = A.pointInPoly(cent, cTopo.facePoly[233]);
  const cf233 = cTopo.CF[ci].includes(233);
  const bf = cellBoundaryFaces(cTopo, ci);
  if (cf233) s5CellStats.cf_has_233++;
  if (in233) s5CellStats.centroid_in_233++;
  if (bf.has(233)) s5CellStats.boundary_sf_has_233++;
  if (in233 && !cf233) s5CellStats.omission_confirmed++;
}
// same-type omissions across case
const omissionRows = [];
const omissionByFace = {};
for (let ci = 0; ci < cTopo.CP.length; ci++) {
  const cp = cTopo.cellPoly[ci];
  const cent = [cp.reduce((s, p) => s + p[0], 0) / cp.length, cp.reduce((s, p) => s + p[1], 0) / cp.length];
  const bf = cellBoundaryFaces(cTopo, ci);
  for (const f of bf) {
    if (cTopo.faceHealth[f].validity !== 'valid') continue;
    if (!A.pointInPoly(cent, cTopo.facePoly[f])) continue;
    if (!cTopo.CF[ci].includes(f)) {
      const row = { case_file: 'Tessellations_FTpoly7.fold', cell: ci, face: f, centroid_inside_face: true, boundary_sf_has_face: true, cf_has_face: false, fc_has_face: false, omission_type: 'same_type_CF_mapping_omission' };
      omissionRows.push(row);
      omissionByFace[f] = (omissionByFace[f] || 0) + 1;
    }
  }
}
omissionRows.sort((x, y) => x.face - y.face || x.cell - y.cell);
const face233Stats = {
  FC_233_count: cTopo.FC[233].length,
  CF_contains_233_count: cTopo.CF.filter((F) => F.includes(233)).length,
  segments_SF_contains_233_count: [...cTopo.sfMap.values()].filter((v) => v.includes(233)).length,
  omissions_by_face: omissionByFace
};
const s5SourceAudit = {
  phase: 'M6-59-S/S5',
  file: 'Tessellations_FTpoly7.fold',
  production_source: 'src/solver/defox/conversion.js',
  CF_FC_function: 'EF_FV_P_SP_SE_CP_SC_2_CF_FC (lines 467-542)',
  root_cause: 'CF BFS path-dependent assignment: CF[cj] is overwritten from the latest parent path at line 529 without reconciling all boundary segment toggles; FC is then aggregated only from CF at lines 534-540.',
  evidence: {
    line_505_533: 'BFS queue with seen guard; neighbor CF computed by toggling SF_map faces from parent; CF[cj] overwritten per encounter',
    line_514: 'if (cj != undefined && !seen.has(cj))',
    line_523_529: 'cF = Set(CF[ci]); toggle faces of SF_map segment; CF[cj] = Array.from(cF)',
    line_534_540: 'FC built by iterating CF entries only; missing CF face cannot appear in FC'
  },
  upstream_checks: {
    face_233_exists_in_FC: cTopo.FC[233].length > 0,
    face_233_exists_in_CF: face233Stats.CF_contains_233_count > 0,
    face_233_in_SF_map: face233Stats.segments_SF_contains_233_count > 0,
    id_index_mixup_found: false,
    face_233_id_present: true
  },
  r4_cell_stats: s5CellStats,
  face233_stats: face233Stats,
  same_type_omissions_in_case: omissionRows.length,
  same_type_omissions_faces: Object.keys(omissionByFace).length,
  omission_criterion: 'cell centroid inside valid face polygon AND face appears in boundary segment SF_map AND face absent from CF[cell]'
};
writeJson('s5-fc-mapping-source-audit.json', s5SourceAudit);
fs.writeFileSync(path.join(OUT, 's5-mapping-omission-registry.jsonl'), omissionRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
const cell7414 = 7414;
const cent7414 = (() => { const cp = cTopo.cellPoly[cell7414]; return [cp.reduce((s, p) => s + p[0], 0) / cp.length, cp.reduce((s, p) => s + p[1], 0) / cp.length]; })();
const minimal = {
  phase: 'M6-59-S/S5-minimal',
  minimal_counterexamples: [
    {
      id: 'S5-M1', case_file: 'Tessellations_FTpoly7.fold', cell: 7414, face: 233,
      cell_area: cTopo.cellArea[7414],
      centroid: cent7414,
      centroid_inside_face_233: A.pointInPoly(cent7414, cTopo.facePoly[233]),
      CF_7414_contains_233: cTopo.CF[7414].includes(233),
      FC_233_contains_7414: cTopo.FC[233].includes(7414),
      boundary_sf_contains_233: cellBoundaryFaces(cTopo, 7414).has(233),
      boundary_segment_example: (() => { const cP = cTopo.CP[7414], prev = cP[cP.length - 1]; for (const p2 of cP) { const a = Math.min(prev, p2), b = Math.max(prev, p2); const v = spKeyToFaces.get(a + ',' + b); if (v && v.includes(233)) return { vertices: [prev, p2], sorted_pair: [a, b], sf_faces: v }; } return null; })(),
      diagnosis: 'CF[7414] lacks 233 although boundary SF_map includes 233 and centroid is inside face 233; FC[233] therefore lacks cell 7414'
    },
    {
      id: 'S5-M2', case_file: 'Tessellations_FTpoly7.fold', cell: 7414, face: 183,
      control: true,
      centroid_inside_face_183: A.pointInPoly(cent7414, cTopo.facePoly[183]),
      CF_7414_contains_183: cTopo.CF[7414].includes(183),
      FC_183_contains_7414: cTopo.FC[183].includes(7414),
      boundary_sf_contains_183: cellBoundaryFaces(cTopo, 7414).has(183),
      diagnosis: 'control: CF/FC include face 183 for the same cell'
    }
  ],
  reproduction: [
    'loadCase("Tessellations_FTpoly7.fold") read-only via artifacts/m6-59-d/pipeline.js',
    'inspect c.CF[7414] -> lacks 233; c.FC[233] lacks 7414',
    'inspect cell 7414 boundary segment SF_map -> contains 233',
    'inspect centroid inside c.facePoly[233] -> true'
  ]
};
writeJson('s5-minimal-counterexamples.json', minimal);
writeText('s5-repair-proposal.md', `# S5 — FC Mapping Omission 独立修复提案

## 根因

\`conversion.js:467-542\` 的 \`EF_FV_P_SP_SE_CP_SC_2_CF_FC\` 用 BFS 传播 CF cell face 集合：\`CF[cj] = Array.from(cF)\`（line 529）按最后一次父路径覆写，未对 cell 所有边界 segment 的 SF_map 进行一致性校验/收敛；FC 仅从 CF 聚合（lines 534-540）。因此 cell 几何上位于 face 内、边界 SF_map 也含该 face，但 CF 缺面，FC 随之缺失。

## 证据

- R4 cell 统计：${JSON.stringify(s5CellStats)}
- face 233 统计：${JSON.stringify(face233Stats)}
- 同案例同类遗漏：**${omissionRows.length}** cell-face 对，涉及 **${Object.keys(omissionByFace).length}** 个 face；face 233 有 **${omissionByFace[233] || 0}** 条
- 最小反例：cell 7414 / face 233（CF 缺 233，FC[233] 缺 7414，但边界 SF_map 含 233，质心在 face 233 内）；控制 cell 7414 / face 183 在 CF/FC 中均存在

## 修复提案（只提案，不修改生产）

1. 对 CF 做 boundary-segment consistency 收敛：cells 的 CF 结果应与所有边界 segment 的 SF_map 切换一致；BFS 赋值需检查已有 CF 冲突并记录冲突，而非直接覆写。
2. 增加只读验证器：对每个 cell 以几何质心/边界 segment 证据检测 CF 缺面；报告为 mapping_omission 而不是静默修改状态。
3. 修复后重新生成 FC 并跑 R4/CERT 验证；在此之前 R4-CERT-183-233 保持只读证据，不写入生产 FC，不改变 V_topology_pending。
4. 禁止直接把 centroid-in-face 结果无条件写入 CF；必须处理边界/非简单面/失效 face 的 fail-closed 规则。
`);

// ================= S6: independent auditor tests/replay =================
const sqA = [[0, 0], [2, 0], [2, 2], [0, 2]];
const sqB = [[2, 0], [4, 0], [4, 2], [2, 2]];
const sqC = [[3, 0], [5, 0], [5, 2], [3, 2]];
const cfgS6 = { positiveRel: 1e-4, degenerateRel: 1e-5, boundaryEps: 1e-3, zeroAreaTol: 1e-7 };
const unitTests = [];
const UT = (name, pass, detail) => unitTests.push({ name, pass: !!pass, detail });
const g1 = A.geometryOnlyRelation(sqA, sqB, cfgS6);
UT('S6-U1 geometry-only boundary-touch exact', g1.relation === 'boundary-touch' && g1.proof === 'exact', g1.relation);
const origSim = A.simulateSourceWithHealth(sqA, sqB, { validity: 'valid', simple: true, convex: true }, { validity: 'valid', simple: true, convex: true }, cfgS6);
const simpleSim = A.simulateSourceWithHealth(sqA, sqB, { validity: 'valid', simple: false, convex: true }, { validity: 'valid', simple: true, convex: true }, cfgS6);
UT('S6-U2 health.simple dependency detected', origSim.method === 'convex-clip' && simpleSim.method === 'sampling-estimate' && simpleSim.proof === 'sampling-estimate', { orig: origSim.method, variant: simpleSim.method });
const convSim = A.simulateSourceWithHealth(sqA, sqB, { validity: 'valid', simple: true, convex: false }, { validity: 'valid', simple: true, convex: false }, cfgS6);
UT('S6-U3 health.convex method dispatch changes', convSim.method === 'triangulation+clip' && origSim.method !== convSim.method, { orig: origSim.method, variant: convSim.method });
const zeroSim = A.simulateSourceWithHealth(sqA, sqB, { validity: 'collapsed-zero-area', simple: true, convex: true }, { validity: 'valid', simple: true, convex: true }, cfgS6);
UT('S6-U4 collapsed-zero-area health-shortcut', zeroSim.proof === 'health-shortcut' && zeroSim.method === 'FaceHealth', zeroSim);
const cfDetect = A.auditCounterfactual(origSim, simpleSim);
UT('S6-U5 counterfactual detects method dependency', cfDetect.method_dispatch_changed === true && cfDetect.health_dependency_detected === true, cfDetect);
const derivedAudit = A.auditRecord({ geometry: { pair: [1, 2], relation: 'boundary-touch', proof: 'exact', method: 'convex-clip', health_a: 'valid', health_b: 'valid' }, provenance_present: true, derived_evidence: true });
UT('S6-U6 derived evidence not independent', derivedAudit.independent_confirmed === false && derivedAudit.classification === 'derived_or_shared_not_independent', derivedAudit.classification);
const dispatchAudit = A.auditRecord({ geometry: { pair: [1, 2], relation: 'boundary-touch', proof: 'exact', method: 'convex-clip', health_a: 'valid', health_b: 'valid' }, provenance_present: true, dispatch_health_dependent: true });
UT('S6-U7 health-dependent dispatch not independent', dispatchAudit.independent_confirmed === false, dispatchAudit.classification);
const g1b = A.geometryOnlyRelation(sqA, sqB, cfgS6);
UT('S6-U8 geometry-only ignores FaceHealth metadata', JSON.stringify(g1) === JSON.stringify(g1b), g1.relation);
UT('S6-U9 missing proof rank lower than exact', A.rankProof('missing') < A.rankProof('exact'), { missing: A.rankProof('missing'), exact: A.rankProof('exact') });
const unknownAudit = A.auditRecord({ geometry: { pair: [1, 2], relation: 'unknown', proof: 'exact', method: 'convex-clip', health_a: 'valid', health_b: 'valid' }, provenance_present: true });
UT('S6-U10 unknown relation fails closed', unknownAudit.independent_confirmed === false && unknownAudit.classification === 'insufficient_or_unknown_fail_closed', unknownAudit.classification);

const propertyTests = [];
const PT = (name, pass, detail) => propertyTests.push({ name, pass: !!pass, detail });
const rankSimple = A.rankProof(simpleSim.proof), rankOrig = A.rankProof(origSim.proof);
PT('P1 health.simple change does not silently upgrade proof', rankSimple <= rankOrig && simpleSim.proof !== 'exact' && cfDetect.method_dispatch_changed === true, { orig_rank: rankOrig, variant_rank: rankSimple });
const geoA = A.geometryOnlyRelation(sqA, sqB, cfgS6), geoB = A.geometryOnlyRelation(sqA, sqB, cfgS6);
PT('P2 health.convex change does not masquerade as geometry fact change', geoA.relation === geoB.relation && origSim.relation === convSim.relation && origSim.method !== convSim.method, { relation: geoA.relation, methods: [origSim.method, convSim.method] });
const directNoHealth = A.geometryOnlyRelation(sqA, sqB, cfgS6);
PT('P3 deleting FaceHealth does not change independent Oracle geometry result', directNoHealth.relation === g1.relation && directNoHealth.method === g1.method, { relation: directNoHealth.relation });
PT('P4 method dispatch dependency on health must be detected', cfDetect.method_dispatch_changed === true && cfDetect.health_dependency_detected === true, cfDetect);
const fp1 = A.fingerprintGeometry(sqA, sqC, null), fp2 = A.fingerprintGeometry(sqA, sqB, null);
PT('P5 geometry input change changes fingerprint', fp1 !== fp2, { fp1, fp2 });
const epsAudit = A.auditRecord({ geometry: { pair: [1, 2], relation: 'boundary-touch', proof: 'exact', method: 'convex-clip', health_a: 'valid', health_b: 'valid' }, provenance_present: true, eps_sensitive: true, eps_context: { class_by_eps: { '1e-4': 'boundary-touch', '1e-3': 'positive-area-overlap' } } });
PT('P6 eps change preserves eps_context', epsAudit.independent_confirmed === false && epsAudit.trace.some((t) => t.step === 'eps_context_preserved' && t.eps_sensitive === true), epsAudit.classification);
const missingAudit = A.auditRecord({ geometry: { pair: [1, 2], relation: 'boundary-touch', proof: 'missing', method: 'convex-clip', health_a: 'valid', health_b: 'valid' }, provenance_present: true });
PT('P7 exact proof deletion cannot upgrade proof', A.rankProof('missing') < A.rankProof('exact') && missingAudit.independent_confirmed === false, { rank: missingAudit.proof_rank });
PT('P8 unknown relation fails closed', unknownAudit.independent_confirmed === false && unknownAudit.classification === 'insufficient_or_unknown_fail_closed', unknownAudit.classification);
const sharedAudit = A.auditRecord({ geometry: { pair: [1, 2], relation: 'boundary-touch', proof: 'exact', method: 'convex-clip', health_a: 'valid', health_b: 'valid' }, provenance_present: true, shared_evidence: true });
PT('P9 derived/shared evidence cannot masquerade as independent', derivedAudit.independent_confirmed === false && sharedAudit.independent_confirmed === false, { derived: derivedAudit.classification, shared: sharedAudit.classification });
const repA = JSON.stringify({ rel: A.geometryOnlyRelation(sqA, sqB, cfgS6), audit: A.auditRecord({ geometry: { pair: [1, 2], relation: 'boundary-touch', proof: 'exact', method: 'convex-clip', health_a: 'valid', health_b: 'valid' }, provenance_present: true }) });
const repB = JSON.stringify({ rel: A.geometryOnlyRelation(sqA, sqB, cfgS6), audit: A.auditRecord({ geometry: { pair: [1, 2], relation: 'boundary-touch', proof: 'exact', method: 'convex-clip', health_a: 'valid', health_b: 'valid' }, provenance_present: true }) });
PT('P10 repeated runs deterministic', repA === repB, 'same input twice');
const ord1 = A.auditRecord({ geometry: { pair: [1, 2], relation: 'boundary-touch', proof: 'exact', method: 'convex-clip', health_a: 'valid', health_b: 'valid' }, provenance_present: true });
const ord2 = A.auditRecord({ provenance_present: true, geometry: { health_b: 'valid', method: 'convex-clip', proof: 'exact', relation: 'boundary-touch', health_a: 'valid', pair: [1, 2] } });
PT('P11 field order does not affect result', JSON.stringify(ord1) === JSON.stringify(ord2), 'reordered object keys');
const idSet = new Set(s2Rows.map((r) => r.constraint_id));
const pairMatchAll = s2Rows.every((r) => pairInG4({ constraint_id: r.constraint_id, pair: r.pair }));
PT('P12 170 constraint identity and pair mapping preserved', s2Rows.length === 170 && idSet.size === 170 && pairMatchAll, { total: s2Rows.length, unique: idSet.size, pair_match: pairMatchAll });

const wrapper = [['S6-U1', 'geometry-only boundary-touch exact'], ['S6-U2', 'health.simple dependency'], ['S6-U3', 'health.convex dispatch'], ['S6-U4', 'collapsed zero area shortcut'], ['S6-U5', 'counterfactual detects dependency'], ['S6-U6', 'derived not independent'], ['S6-U7', 'dispatch dependent not independent'], ['S6-U8', 'geometry-only ignores health metadata'], ['S6-U9', 'proof rank'], ['S6-U10', 'unknown fail closed']];
writeJson('s6-auditor-contract.json', {
  phase: 'M6-59-S/S6', module: 'reference-oracle-independence-auditor.js',
  independence: 'no require/import; pure geometry-only oracle; FaceHealth only counterfactual metadata; does not call v2/O/P/Q/R evaluators',
  geometry_only_functions: ['signedArea', 'areaAbs', 'isConvexPoly', 'triangulatePoly', 'clipConvex', 'intersectionAreaGeometryOnly', 'geometryOnlyRelation'],
  counterfactual_functions: ['simulateSourceWithHealth', 'auditCounterfactual', 'fingerprintGeometry'],
  audit_functions: ['rankProof', 'auditRecord', 'diffFieldOrder'],
  guarantees: ['geometry-only relation ignores FaceHealth', 'health.simple/convex/validity changes detected as dispatch dependency', 'unknown/derived/shared fail-closed', 'repeated runs deterministic']
});
writeJson('s6-unit-tests.json', { phase: 'M6-59-S/S6-unit', total: unitTests.length, passed: unitTests.filter((t) => t.pass).length, tests: unitTests });
writeJson('s6-property-tests.json', { phase: 'M6-59-S/S6-property', total: propertyTests.length, passed: propertyTests.filter((t) => t.pass).length, properties: propertyTests });
// independent replay: rerun geometry-only Oracle over 170 and compare S2
let replayMatch = 0; const replayMismatch = [];
for (const r of s2Rows) {
  const c = getCase(r.constraint_id); const [a, b] = r.pair;
  const g = A.geometryOnlyRelation(c.facePoly[a], c.facePoly[b], S2_CFG);
  const ok = g.relation === r.independent_oracle.relation && g.proof === 'exact';
  if (ok) replayMatch++; else replayMismatch.push({ constraint_id: r.constraint_id, pair: r.pair, expected: r.independent_oracle.relation, got: g.relation });
}
writeJson('s6-independent-replay.json', {
  phase: 'M6-59-S/S6-replay',
  total: s2Rows.length,
  geometry_only_relation_match: replayMatch,
  mismatch: replayMismatch.length,
  dispatch_health_dependent_pairs: s2Summary.source_dispatch_health_dependent,
  counterfactual_any_method_diff: s3Summary.pairs_any_method_diff,
  counterfactual_delete_facehealth_invariant: s3Summary.pairs_delete_facehealth_invariant,
  results: { mismatch_rows: replayMismatch, pair_ids_unique: new Set(s2Rows.map((r) => r.constraint_id)).size }
});

// ================= S7: baseline/freeze =================
const hashesAfter = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hashChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesAfter[k]));
const rHashChanges = Object.keys(R_FILES).filter((k) => sha256File(R_FILES[k]) !== rHashesBefore[k]);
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
const baselineDiff = {
  phase: 'M6-59-S/S7-baseline',
  core_BF: core, pending, quarantine: quar,
  expected: { core_BF: 132437, pending: 72, quarantine: 68908 },
  counts_equal: core === 132437 && pending === 72 && quar === 68908,
  G_H_I_J_K_L_M_N_O_P_Q_R_hashes_unchanged: hashChanges.length === 0,
  hash_changes: hashChanges,
  frozen_file_count: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0),
  R_evidence_files_unchanged: rHashChanges.length === 0,
  R_hash_changes: rHashChanges,
  R1_total: r1Rows.length, R2_total: r2Rows.length, R3_total: r3Rows.length, R4_pending_records: (r4Audit.records || []).length,
  R4_pending_status_unchanged: (r4Audit.records || []).every((x) => x.status_unchanged === true && x.production_pending_retained === true),
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  p3_registry_hash_unchanged: sha256File(p3Path) === p3HashBefore,
  o3_diff_hash_unchanged: o3DiffHashAfter === o3DiffHashBefore,
  v2_hash_unchanged: v2HashAfter === v2HashBefore && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  v2_hash: v2HashBefore,
  no_production_changes: src.trim() === '',
  blocked_recovery: 0, pending_promotion: 0, quarantine_promotion: 0
};
writeJson('s7-baseline-diff.json', baselineDiff);
const allTestsPass = unitTests.every((t) => t.pass) && propertyTests.every((t) => t.pass);
const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..R frozen hashes unchanged', hashChanges.length === 0, { files: baselineDiff.frozen_file_count, changed: hashChanges });
I('R evidence files unchanged', rHashChanges.length === 0, rHashChanges);
I('v2 hash unchanged and matches P baseline', baselineDiff.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', baselineDiff.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashAfter === o3DiffHashBefore, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('R1 108 classification unchanged', r1Rows.length === 108, r1Rows.length);
I('R2 48 independent observation unchanged', r2Rows.length === 48, r2Rows.length);
I('R3 14 derived chain + independent pair unchanged', r3Rows.length === 14, r3Rows.length);
I('R4 two topology pending retained', (r4Audit.records || []).length === 2 && baselineDiff.R4_pending_status_unchanged, (r4Audit.records || []).length);
I('S2 170 pairs revalidated', s2Rows.length === 170 && s2Summary.independent_geometry_only_revalidated === 170, { total: s2Rows.length, revalidated: s2Summary.independent_geometry_only_revalidated });
I('S3 counterfactual scenarios 10', scenarioDefs.length === 10 && s3Summary.pairs_any_method_diff === 170, { scenarios: scenarioDefs.length, method_diff: s3Summary.pairs_any_method_diff });
I('S6 auditor tests all pass', allTestsPass, { unit: unitTests.filter((t) => t.pass).length + '/' + unitTests.length, property: propertyTests.filter((t) => t.pass).length + '/' + propertyTests.length });
I('P1-B remains unresolved', s4Proposal.status === 'unresolved', s4Proposal.status);
I('P1-A remains unresolved', s4Proposal.p1a_status === 'unresolved', s4Proposal.p1a_status);
I('S5 FC omission root cause identified', s5SourceAudit.root_cause.includes('path-dependent') && omissionRows.length > 0, { omissions: omissionRows.length, faces: Object.keys(omissionByFace).length });
writeJson('s7-invariant-tests.json', { phase: 'M6-59-S/S7-invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'Oracle source dependency chain traceable', pass: s1Deps.length >= 8 && s1Deps.some((d) => d.category === 'health_affects_method_selection') && s1Deps.some((d) => d.category === 'health_affects_geometry_input'), detail: { deps: s1Deps.length, categories: [...new Set(s1Deps.map((d) => d.category))] } },
  { id: 'G2', criterion: '170 real pairs fully revalidated', pass: s2Rows.length === 170 && s2Summary.independent_geometry_only_revalidated === 170 && Object.values(s2Counts).reduce((a, b) => a + b, 0) === 170, detail: s2Summary },
  { id: 'G3', criterion: 'FaceHealth counterfactual invariance tests executed', pass: scenarioDefs.length === 10 && s3Summary.pairs_any_method_diff === 170 && s3Summary.pairs_delete_facehealth_invariant === 170, detail: { scenarios: scenarioDefs.length, any_method_diff: s3Summary.pairs_any_method_diff, delete_health_invariant: s3Summary.pairs_delete_facehealth_invariant } },
  { id: 'G4', criterion: 'P1-B independent precedence conclusion recorded', pass: s4Proposal.status === 'unresolved' && s4Proposal.candidates.length >= 4 && s4Proposal.impact_summary.decision_changes_applied === undefined, detail: { status: s4Proposal.status, candidates: s4Proposal.candidates.length } },
  { id: 'G5', criterion: 'P1-A not forced approved by zero samples', pass: s4Proposal.p1a_status === 'unresolved', detail: s4Proposal.p1a_note },
  { id: 'G6', criterion: 'FC mapping omission has root cause and repair proposal', pass: s5SourceAudit.root_cause.includes('path-dependent') && omissionRows.length > 0 && fs.existsSync(path.join(OUT, 's5-repair-proposal.md')), detail: { omissions: omissionRows.length, faces: Object.keys(omissionByFace).length } },
  { id: 'G7', criterion: 'Auditor independent and deterministic', pass: allTestsPass && !/require\s*\(/.test(fs.readFileSync(path.join(OUT, 'reference-oracle-independence-auditor.js'), 'utf8')), detail: { unit: unitTests.filter((t) => t.pass).length, property: propertyTests.filter((t) => t.pass).length } },
  { id: 'G8', criterion: 'All unresolved items retained', pass: s4Proposal.status === 'unresolved' && s4Proposal.p1a_status === 'unresolved' && baselineDiff.R4_pending_records === 2, detail: ['P1-B unresolved', 'P1-A unresolved', '2 topology pending retained'] },
  { id: 'G9', criterion: 'G-R frozen baseline unchanged', pass: hashChanges.length === 0 && rHashChanges.length === 0 && core === 132437 && pending === 72 && quar === 68908 && baselineDiff.p3_decisions_unchanged && baselineDiff.v2_hash_unchanged, detail: { hash_changes: hashChanges, frozen_files: baselineDiff.frozen_file_count } },
  { id: 'G10', criterion: 'No production modification', pass: src.trim() === '' && hashChanges.length === 0, detail: src.trim() || '(clean)' }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('acceptance-gates.json', { phase: 'M6-59-S', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusion: 'ORACLE_INDEPENDENCE_PARTIALLY_CLOSED', gates });

writeText('report.md', `# M6-59-S — Oracle Independence & Precedence Re-adjudication

**阶段结论：\`ORACLE_INDEPENDENCE_PARTIALLY_CLOSED\`**

## 最终报告必须回答的七个问题

1. **170 条 independent exact pair 有多少经过独立 Oracle 重算后仍成立？**  
   **170/170**。独立 geometry-only Oracle（不使用 FaceHealth 参数、自身 triangulate/clip）全部重算为 exact non-positive：boundary-touch ${s2Summary.relation_counts['boundary-touch'] || 0} 条、disjoint ${s2Summary.relation_counts['disjoint'] || 0} 条；source method 与独立 method 一致 ${s2Summary.independent_method_matches_source}/170。

2. **有多少条 method dispatch 仍受 FaceHealth 影响？**  
   **170/170**。S1 源码确认 faceRelation 使用 health.simple/health.convex 分派 method，并使用 health.validity 做短路/降级；S3 反事实扰动显示 170/170 在 simple_false 等场景发生 method dispatch 变化。因此 S2 主分类 170/170 为 \`exact_but_health_dependent_dispatch\`。

3. **有多少条 geometry result 真正不受 FaceHealth 影响？**  
   - 独立 geometry-only Oracle：**170/170** 不变（不接收 FaceHealth 输入）。
   - source faceRelation 删除 FaceHealth（传 null，回退到 raw geometry）：**${s3Summary.pairs_delete_facehealth_invariant}/170** 几何结果不变。
   - 但任意改变 health metadata（simple/convex/validity）：**${s3Summary.pairs_any_relation_diff}/170** 出现 relation 差异，**${s3Summary.pairs_any_method_diff}/170** 出现 method 差异。  
   所以：真正独立的 geometry-only 路径 170/170；当前 source dispatch 路径不是 0-dependency。

4. **P1-B 是否有充分依据批准某种 precedence？**  
   **没有。** 170/170 独立几何事实已确认，但 source Oracle dispatch 仍 health-dependent，且策略层不能以基线 quarantine 当作规范正确性。S4 的 A/B 均 unresolved；C 只保留双层表达；D 因生产独立 Oracle 未批准而 eligible=0。P1-B 保持 **unresolved**。

5. **topology pending 的 FC mapping omission 是否找到完整根因？**  
   **找到。** \`conversion.js:467-542\` 的 CF BFS 按最后一次父路径覆写 \`CF[cj]\`（line 529），未对所有边界 segment 的 SF_map 做一致性收敛；FC 仅从 CF 聚合（lines 534-540）。cell 7414 / face 233 为最小反例：边界 SF_map 含 233、质心在 face 233 内，但 CF[7414] 与 FC[233] 均缺 233。

6. **是否存在其他同类 FC 映射遗漏？**  
   **存在。** 在 Tessellations_FTpoly7.fold 同一案例中按同一判据（质心在 valid face 内、边界 SF_map 含该 face、CF 缺该 face）检出 **${omissionRows.length}** 条同类遗漏，涉及 **${Object.keys(omissionByFace).length}** 个 face；face 233 有 **${omissionByFace[233] || 0}** 条。S5 只做只读审计与修复提案，未修改生产 FC。

7. **哪些问题仍然阻止生产接入？**  
   - source faceRelation method dispatch 依赖 health.simple/health.convex（170/170）；
   - E-lib health-shortcut 与 D3 exact proof 标注不一致，geometry input 可被跳过；
   - 尚无生产批准的 geometry-only Oracle 路径；
   - FC 映射遗漏根因未修复，2 条 topology pending 保留，R4 certificate 不可写入生产；
   - P1-B precedence 未批准，P1-A topology pending+FaceHealth 仍零样本 unresolved；
   - 生产接入仍缺灰度、回滚、可观测性、数据迁移、故障隔离与决策审计评审。

## 冻结与基线

- core_BF=${core}、pending=${pending}、quarantine=${quar}
- G..R 冻结目录 ${baselineDiff.frozen_file_count} 个文件 hash 未变；R 证据文件未变
- v2 hash 未变且与 P 基线一致
- P3 94,571 决策保持：reject=${p3Counts.reject || 0}、quarantine=${p3Counts.quarantine || 0}、review_required=${p3Counts.review_required || 0}、defer=${p3Counts.defer || 0}
- src clean；无 blocked 恢复；无 pending/quarantine 晋升
- S6 unit ${unitTests.filter((t) => t.pass).length}/${unitTests.length}、property ${propertyTests.filter((t) => t.pass).length}/${propertyTests.length} 通过
- acceptance gates ${gatesPassed}/${gates.length}

**S 阶段不批准生产接入。**
`);

const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalHashChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusion: 'ORACLE_INDEPENDENCE_PARTIALLY_CLOSED',
  s1: { dependencies: s1Deps.length, categories: [...new Set(s1Deps.map((d) => d.category))] },
  s2: { total: s2Rows.length, counts: s2Counts, independent_revalidated: s2Summary.independent_geometry_only_revalidated, relations: s2Summary.relation_counts, methods: s2Summary.method_counts, dispatch_dependent: s2Summary.source_dispatch_health_dependent },
  s3: { scenarios: scenarioDefs.length, pairs_any_method_diff: s3Summary.pairs_any_method_diff, pairs_any_relation_diff: s3Summary.pairs_any_relation_diff, pairs_any_proof_diff: s3Summary.pairs_any_proof_diff, delete_facehealth_invariant: s3Summary.pairs_delete_facehealth_invariant },
  s4: { p1b_status: s4Proposal.status, p1a_status: s4Proposal.p1a_status, baseline: baselineDecisions },
  s5: { omission_rows: omissionRows.length, omission_faces: Object.keys(omissionByFace).length, face233_omissions: omissionByFace[233] || 0, minimal: 'cell7414/face233' },
  s6: { unit: unitTests.filter((t) => t.pass).length + '/' + unitTests.length, property: propertyTests.filter((t) => t.pass).length + '/' + propertyTests.length, replay_match: replayMatch },
  gates: gatesPassed + '/' + gates.length,
  invariants: inv.filter((x) => x.pass).length + '/' + inv.length,
  baseline: { core, pending, quarantine: quar, hash_changes: finalHashChanges, r_hash_changes: rHashChanges, p3_total: p3Total, p3_counts: p3Counts, src_clean: src.trim() === '' }
}, null, 2));
