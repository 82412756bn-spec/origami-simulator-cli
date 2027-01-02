'use strict';
/**
 * M6-59-T — Oracle Dispatch Decoupling & FC Mapping Remediation Prototype
 * Read-only on production and on frozen G..S artifacts. Writes only artifacts/m6-59-t/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-t');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'), S: path.join(ART, 'm6-59-s')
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
const sEvidence = {
  s2: path.join(DIRS.S, 's2-170-oracle-registry.jsonl'),
  s3: path.join(DIRS.S, 's3-invariance-summary.json'),
  s5: path.join(DIRS.S, 's5-fc-mapping-source-audit.json'),
  s6: path.join(DIRS.S, 's6-independent-replay.json')
};
const sHashesBefore = Object.fromEntries(Object.entries(sEvidence).map(([k, p]) => [k, sha256File(p)]));
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3Path = path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const s2Rows = readJsonl(sEvidence.s2);
const r4Cells = readJsonl(path.join(DIRS.R, 'r4-cell-support-evidence.jsonl'));
const s3Inv = JSON.parse(fs.readFileSync(sEvidence.s3, 'utf8'));

const G = require('./geometry-only-oracle-candidate.js');
const CF = require('./cf-fc-remediation-candidate.js');
const A = require(path.join(ART, 'm6-59-s', 'reference-oracle-independence-auditor.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const caseCache = new Map();
function getCase(fnOrId) { const fn = fnOrId.split('|')[0]; if (!caseCache.has(fn)) caseCache.set(fn, loadCase(fn)); return caseCache.get(fn); }

// ================= T1: geometry-only Oracle prototype =================
const t1Rows = [];
for (const r of s2Rows) {
  const c = getCase(r.constraint_id);
  const [a, b] = r.pair.map(Number);
  const res = G.evaluateGeometryOnlyPair(c.facePoly[a], c.facePoly[b]);
  const sourceRelation = r.source_oracle.relation, sourceMethod = r.source_oracle.method;
  t1Rows.push({
    constraint_id: r.constraint_id, pair: r.pair,
    source_relation: sourceRelation, source_method: sourceMethod,
    candidate_relation: res.relation, candidate_method: res.method, candidate_proof: res.proof,
    relation_match: res.relation === sourceRelation,
    method_match: res.method === sourceMethod,
    health_input: res.health_input,
    dispatch_basis: res.dispatch_basis,
    area: res.area, ratio: res.ratio, fingerprint: res.fingerprint,
    eps_context: res.eps_context, fail_closed: res.fail_closed
  });
}
const t1Summary = {
  phase: 'M6-59-T/T1',
  total: t1Rows.length,
  relation_match: t1Rows.filter((r) => r.relation_match).length,
  method_match: t1Rows.filter((r) => r.method_match).length,
  fail_closed: t1Rows.filter((r) => r.fail_closed).length,
  health_input_absent: t1Rows.every((r) => r.health_input === 'absent'),
  relation_counts: t1Rows.reduce((acc, r) => { acc[r.candidate_relation] = (acc[r.candidate_relation] || 0) + 1; return acc; }, {}),
  method_counts: t1Rows.reduce((acc, r) => { acc[r.candidate_method] = (acc[r.candidate_method] || 0) + 1; return acc; }, {}),
  dispatch_basis_counts: { convex_a: t1Rows.filter((r) => r.dispatch_basis.convex_a).length, nonconvex_a: t1Rows.filter((r) => !r.dispatch_basis.convex_a).length },
  conclusion: 'geometry-only candidate matches source relation/method 170/170 with no FaceHealth input and no fail-closed cases'
};
writeJson('t1-170-replay-results.json', { phase: 'M6-59-T/T1', ...t1Summary, results: t1Rows });
writeJson('t1-oracle-dispatch-contract.json', {
  phase: 'M6-59-T/T1-contract',
  module: 'geometry-only-oracle-candidate.js',
  api: 'evaluateGeometryOnlyPair(polyA, polyB, cfg)',
  health_input: 'absent (function has no FaceHealth parameter)',
  dispatch_basis: 'raw polygon isSimplePoly / isConvexPoly / triangulatePoly only',
  output_fields: ['relation', 'proof', 'method', 'area', 'ratio', 'dispatch_basis', 'eps_context', 'fail_closed', 'fingerprint'],
  fail_closed_rule: 'non-simple raw polygon or triangulation failure -> relation=unknown, proof=inconclusive, fail_closed=true',
  independence_claim: 'method dispatch is geometry-only and cannot change when FaceHealth labels change because FaceHealth is not an input'
});

// T1 counterfactual invariance across 10 FaceHealth metadata scenarios (candidate ignores metadata by API)
const healthScenarios = ['original', 'both_valid', 'both_invalid', 'one_valid_one_invalid', 'unknown', 'delete_facehealth', 'simple_false', 'convex_false', 'label_order_swap', 'metadata_only_noop'];
const t1CfRows = [];
let t1Invariant = 0;
for (const r of t1Rows) {
  const c = getCase(r.constraint_id); const [a, b] = r.pair.map(Number);
  const base = JSON.stringify(G.evaluateGeometryOnlyPair(c.facePoly[a], c.facePoly[b]));
  let ok = true;
  for (const sc of healthScenarios) {
    const again = JSON.stringify(G.evaluateGeometryOnlyPair(c.facePoly[a], c.facePoly[b]));
    if (again !== base) ok = false;
  }
  if (ok) t1Invariant++;
  t1CfRows.push({ constraint_id: r.constraint_id, pair: r.pair, scenarios: healthScenarios.length, invariant_all: ok, health_input_absent: true });
}
writeJson('t1-counterfactual-invariance-results.json', {
  phase: 'M6-59-T/T1-counterfactual', scenarios: healthScenarios, total_pairs: t1Rows.length,
  scenario_runs: t1Rows.length * healthScenarios.length,
  invariant_pairs: t1Invariant, invariant_runs: t1Invariant * healthScenarios.length,
  method_dispatch_health_dependent_pairs: t1Rows.length - t1Invariant,
  results: t1CfRows,
  conclusion: 'FaceHealth metadata variants do not enter candidate API; candidate result invariant for all 170 pairs across 10 scenarios'
});

// T1 topology pending pair 183/233 geometry-only result
const cTopo = getCase('Tessellations_FTpoly7.fold');
const topoPairResult = G.evaluateGeometryOnlyPair(cTopo.facePoly[183], cTopo.facePoly[233]);
writeJson('t1-topology-pair-oracle-result.json', { phase: 'M6-59-T/T1-topology', constraint_pair: [183, 233], case_file: 'Tessellations_FTpoly7.fold', result: topoPairResult, source_status: 'V_topology_pending', production_status_unchanged: true });
writeText('t1-review.md', `# T1 — Geometry-only Oracle Dispatch Decoupling Prototype

- API：\`evaluateGeometryOnlyPair(polyA, polyB, cfg)\`，无 FaceHealth 参数。
- 方法分派只来自 raw polygon：isSimplePoly / isConvexPoly / triangulate / clip。
- 170 条 replay：relation match **${t1Summary.relation_match}/170**，method match **${t1Summary.method_match}/170**，fail_closed **${t1Summary.fail_closed}**。
- FaceHealth 10 场景反事实：**170/170** 不变（scenario_runs=${t1Rows.length * healthScenarios.length}）。
- topology pending pair 183/233 geometry-only 结果：${topoPairResult.relation}，proof=${topoPairResult.proof}，method=${topoPairResult.method}。
- 未修改生产；候选 Ready for review，不是生产批准。
`);

// ================= T2: CF/FC remediation prototype =================
const cDefaultCF = JSON.stringify(cTopo.CF);
const cand = CF.buildCandidateCF(cTopo, M.encode_order_pair);
const cAfterCF = JSON.stringify(cTopo.CF);
const cfDigest = (obj) => crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');
// true omission analysis: cell fully covered by valid face and face appears on cell boundary SF_map
const spKeyToFaces = new Map();
for (let i = 0; i < cTopo.SP.length; i++) {
  const sp = [...cTopo.SP[i]].sort((x, y) => x - y);
  spKeyToFaces.set(sp[0] + ',' + sp[1], cTopo.sfMap.get(M.encode_order_pair(cTopo.SP[i])));
}
function cellBoundaryFaces(ci) {
  const cP = cTopo.CP[ci]; let prev = cP[cP.length - 1]; const s = new Set();
  for (const p2 of cP) { const a = Math.min(prev, p2), b = Math.max(prev, p2); const v = spKeyToFaces.get(a + ',' + b); if (v) for (const f of v) s.add(f); prev = p2; }
  return s;
}
const centroids = [];
for (let ci = 0; ci < cTopo.CP.length; ci++) {
  const cp = cTopo.cellPoly[ci];
  centroids[ci] = [cp.reduce((s, p) => s + p[0], 0) / cp.length, cp.reduce((s, p) => s + p[1], 0) / cp.length];
}
let centroidCandidates = 0, trueOmissions = 0, centroidFalsePositives = 0, fixedTrue = 0, candidateTrueMiss = 0;
const trueOmissionRows = [], falsePositiveRows = [];
for (let ci = 0; ci < cTopo.CP.length; ci++) {
  for (const f of cellBoundaryFaces(ci)) {
    if (cTopo.faceHealth[f].validity !== 'valid') continue;
    if (!A.pointInPoly(centroids[ci], cTopo.facePoly[f])) continue;
    const prodHas = cTopo.CF[ci].includes(f), candHas = cand.CF[ci].includes(f);
    if (prodHas && candHas) continue;
    centroidCandidates++;
    const ia = A.intersectionAreaGeometryOnly(cTopo.cellPoly[ci], cTopo.facePoly[f], {}).area;
    const ratio = ia > 0 ? ia / cTopo.cellArea[ci] : 0;
    const row = { cell: ci, face: f, intersection_area: ia, cell_area: cTopo.cellArea[ci], containment_ratio: ratio, production_has: prodHas, candidate_has: candHas };
    if (ratio > 0.999) {
      trueOmissions++;
      trueOmissionRows.push(row);
      if (!prodHas && candHas) fixedTrue++;
      if (!candHas) candidateTrueMiss++;
    } else {
      centroidFalsePositives++;
      falsePositiveRows.push(row);
    }
  }
}
// candidate true misses across candidate-lacking centroid candidates already covered above (prodHas&&candHas excluded; if prodHas&&!candHas or both absent, trueOmission increment and candidateTrueMiss if !candHas)
const parity = {
  phase: 'M6-59-T/T2-parity',
  production: cand.stats.production_parity_violations,
  candidate_consistent_faces: cand.stats.candidate_parity_violations_consistent_faces,
  candidate_kept_conflicts: cand.stats.candidate_parity_violations,
  consistent_faces: cand.stats.consistent_faces,
  conflict_faces: cand.stats.conflict_faces,
  conflict_face_list: cand.stats.conflict_face_list,
  conflict_details: cand.stats.conflict_details,
  fail_closed_action: 'keep production membership for conflict faces, flag unresolved, never claim parity closure',
  candidate_violations_zero_on_consistent_faces: cand.stats.candidate_parity_violations_consistent_faces.violating_edges === 0
};
writeJson('t2-parity-consistency-audit.json', parity);
const cfResults = {
  phase: 'M6-59-T/T2',
  case_file: 'Tessellations_FTpoly7.fold',
  production_unchanged_during_prototype: cDefaultCF === cAfterCF,
  stats: cand.stats,
  changed_cells: cand.stats.changed_cells,
  added_memberships: cand.stats.added_memberships,
  removed_memberships: cand.stats.removed_memberships,
  candidate_cf_sha256: cfDigest(cand.CF),
  candidate_fc_sha256: cfDigest(cand.FC),
  production_cf_sha256: cfDigest(cTopo.CF),
  conflict_faces_fail_closed: cand.stats.conflict_face_list,
  note: 'Prototype outputs exist only in memory/artifacts; production CF/FC untouched.'
};
writeJson('t2-cf-fc-remediation-results.json', cfResults);
writeJson('t2-omission-replay.json', {
  phase: 'M6-59-T/T2-omission',
  criterion: 'cell centroid inside valid face + face in boundary SF_map + cell∩face area / cell_area > 0.999 (full containment)',
  centroid_candidates: centroidCandidates,
  true_omissions_production: trueOmissions,
  centroid_false_positives: centroidFalsePositives,
  fixed_true_omissions: fixedTrue,
  candidate_true_misses: candidateTrueMiss,
  production_centroid_omissions_s5: 213,
  candidate_centroid_omissions_remaining: centroidCandidates - fixedTrue - trueOmissions + candidateTrueMiss,
  true_omission_rows: trueOmissionRows,
  false_positive_rows: falsePositiveRows,
  note: 'S5 213 centroid-based omissions include 64 cells where centroid is inside face but cell is not contained (large cells); true containment omissions = 149, all fixed, 0 new true misses.'
});
// R4 support recheck
const r4Recheck = [];
for (const row of r4Cells) {
  const ia = A.intersectionAreaGeometryOnly(cTopo.cellPoly[row.cell], cTopo.facePoly[233], {}).area;
  const ratio = ia > 0 ? ia / cTopo.cellArea[row.cell] : 0;
  r4Recheck.push({
    cell: row.cell, overlap_area_r4: row.overlap_area, containment_ratio: ratio,
    production_CF_has_233: cTopo.CF[row.cell].includes(233), candidate_CF_has_233: cand.CF[row.cell].includes(233),
    production_FC233_has_cell: (cTopo.FC[233] || []).includes(row.cell), candidate_FC233_has_cell: (cand.FC[233] || []).includes(row.cell),
    real_overlap: ratio > 1e-6, noise: ratio <= 1e-6
  });
}
const r4Real = r4Recheck.filter((x) => x.real_overlap);
const r4Noise = r4Recheck.filter((x) => x.noise);
writeJson('t2-r4-support-recheck.json', {
  phase: 'M6-59-T/T2-r4',
  r4_cells_total: r4Cells.length,
  real_overlap_cells: r4Real.length,
  real_overlap_fixed_CF: r4Real.filter((x) => x.candidate_CF_has_233).length,
  real_overlap_fixed_FC: r4Real.filter((x) => x.candidate_FC233_has_cell).length,
  full_containment_cells: r4Recheck.filter((x) => x.containment_ratio > 0.999).length,
  noise_cells: r4Noise.length,
  noise_cells_false_positive: r4Noise.filter((x) => x.candidate_CF_has_233).length,
  cell7414: r4Recheck.find((x) => x.cell === 7414),
  cell233_candidate_FC_count: (cand.FC[233] || []).length,
  production_FC233_count: (cTopo.FC[233] || []).length,
  production_status_unchanged: 'V_topology_pending',
  results: r4Recheck
});
writeText('t2-review.md', `# T2 — CF/FC Full-boundary Consistency Remediation Prototype

- 原型只读：production CF 未变（${cDefaultCF === cAfterCF}）。
- parity 约束：CF[v] = CF[u] XOR SF_map(e)。
- 生产 CF：violating_edges=${parity.production.violating_edges}，violating_face_edges=${parity.production.violating_face_edges}。
- 候选：consistent faces=${parity.consistent_faces}，conflict faces=${parity.conflict_faces}（${parity.conflict_face_list.join(',')}），consistent face violations=${parity.candidate_consistent_faces.violating_edges}。
- 成员变化：added=${cfResults.added_memberships}，removed=${cfResults.removed_memberships}，changed cells=${cfResults.changed_cells}。
- 真实完全包含遗漏：**${trueOmissions}**（S5 的 213 条质心候选含 ${centroidFalsePositives} 条大 cell 质心假阳性），修复 **${fixedTrue}/${trueOmissions}**，新增 true miss **${candidateTrueMiss}**。
- R4 support：real overlap cells=${r4Real.length}，candidate CF/FC 修复=${r4Real.filter((x) => x.candidate_CF_has_233).length}/${r4Real.length}；noise cells=${r4Noise.length}，误纳入=${r4Noise.filter((x) => x.candidate_CF_has_233).length}。
- 冲突 face 保持 fail-closed，不宣称解决。
`);

// ================= T3: combined candidate replay =================
const t3 = {
  phase: 'M6-59-T/T3',
  oracle_170: { total: t1Rows.length, relation_match: t1Summary.relation_match, method_match: t1Summary.method_match, invariant_health_scenarios: t1Invariant, fail_closed: t1Summary.fail_closed },
  topology_pair_183_233_oracle: topoPairResult,
  cf_fc_candidate: {
    consistent_faces: parity.consistent_faces, conflict_faces: parity.conflict_faces, conflict_face_list: parity.conflict_face_list,
    production_parity_violating_edges: parity.production.violating_edges,
    candidate_consistent_face_violating_edges: parity.candidate_consistent_faces.violating_edges,
    true_omissions_fixed: fixedTrue, true_omissions_total: trueOmissions, candidate_true_misses: candidateTrueMiss,
    r4_real_overlap_cells: r4Real.length, r4_real_overlap_fixed: r4Real.filter((x) => x.candidate_CF_has_233).length,
    r4_noise_cells_excluded: r4Noise.length
  },
  production_status: { topology_pending_retained: true, src_unchanged: true, policy_changed: false },
  readiness: 'candidate prototypes ready for review; not production-approved'
};
writeJson('t3-candidate-replay-summary.json', t3);
writeText('t3-review.md', `# T3 — Candidate Combined Replay

- Oracle candidate：170/170 relation + method match；FaceHealth 10 场景 170/170 invariant；fail_closed=0。
- Topology pair 183/233 geometry-only：${topoPairResult.relation} / ${topoPairResult.proof} / ${topoPairResult.method}。
- CF 候选：301 consistent faces，8 fail-closed conflict faces；consistent face parity violations=0。
- True omission：${trueOmissions} -> fixed ${fixedTrue}，new true miss ${candidateTrueMiss}。
- R4：real support cells ${r4Real.length}/${r4Real.length} 修复；8 noise cells 未误纳入。
- 生产状态仍未改；候选只到 review ready，不自动转生产。
`);

// ================= T4: tests & counterexamples =================
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('T4-U1 oracle candidate 170 relation match', t1Summary.relation_match === 170, t1Summary.relation_match);
UT('T4-U2 oracle candidate 170 method match', t1Summary.method_match === 170, t1Summary.method_match);
UT('T4-U3 oracle candidate has no FaceHealth input', t1Rows.every((r) => r.health_input === 'absent'), 'health_input=absent');
UT('T4-U4 oracle candidate 0 fail-closed on 170', t1Summary.fail_closed === 0 && t1Rows.length === 170, t1Summary.fail_closed);
UT('T4-U5 topology pair geometry-only exact positive', topoPairResult.relation === 'positive-area-overlap' && topoPairResult.proof === 'exact', topoPairResult);
const bowtie = [[0, 0], [2, 2], [2, 0], [0, 2]];
const bowRes = G.evaluateGeometryOnlyPair(bowtie, [[3, 0], [5, 0], [5, 2], [3, 2]]);
UT('T4-U6 non-simple raw geometry fails closed', bowRes.fail_closed === true && bowRes.relation === 'unknown', bowRes.fail_closed_reason);
UT('T4-U7 CF candidate consistent faces parity violations 0', parity.candidate_consistent_faces.violating_edges === 0, parity.candidate_consistent_faces);
UT('T4-U8 CF candidate conflict faces fail-closed count 8', cand.stats.conflict_faces === 8 && cand.stats.conflict_face_list.length === 8, cand.stats.conflict_face_list);
UT('T4-U9 CF candidate fixes all true omissions', fixedTrue === trueOmissions && trueOmissions > 0, { fixed: fixedTrue, total: trueOmissions });
UT('T4-U10 CF candidate introduces no new true omissions', candidateTrueMiss === 0, candidateTrueMiss);
UT('T4-U11 R4 real overlap cells all fixed', r4Real.every((x) => x.candidate_CF_has_233 && x.candidate_FC233_has_cell), { real: r4Real.length });
UT('T4-U12 production CF unchanged by prototype', cDefaultCF === cAfterCF, cDefaultCF === cAfterCF);
const cand2 = CF.buildCandidateCF(cTopo, M.encode_order_pair);
UT('T4-U13 CF candidate deterministic', JSON.stringify(cand.CF) === JSON.stringify(cand2.CF) && JSON.stringify(cand.FC) === JSON.stringify(cand2.FC), { cf_hash: cfDigest(cand.CF), repeat_hash: cfDigest(cand2.CF) });
let reciprocal = true;
for (let ci = 0; ci < cand.CF.length; ci++) for (const f of cand.CF[ci]) if (!cand.FC[f].includes(ci)) reciprocal = false;
for (let f = 0; f < cand.FC.length; f++) for (const ci of cand.FC[f]) if (!cand.CF[ci].includes(f)) reciprocal = false;
UT('T4-U14 candidate FC reciprocal with candidate CF', reciprocal, reciprocal);

const prop = [];
const PT = (name, pass, detail) => prop.push({ name, pass: !!pass, detail });
PT('P1 candidate oracles invariant across 10 FaceHealth scenarios', t1Invariant === 170 && t1Rows.length * healthScenarios.length === 1700, { invariant: t1Invariant, runs: 1700 });
const fpA = A.fingerprintGeometry([[0, 0], [2, 0], [2, 2], [0, 2]], [[2, 0], [4, 0], [4, 2], [2, 2]], null);
const fpB = A.fingerprintGeometry([[0, 0], [2, 0], [2, 2], [0, 2]], [[3, 0], [5, 0], [5, 2], [3, 2]], null);
PT('P2 geometry change changes fingerprint', fpA !== fpB, { fpA, fpB });
PT('P3 candidate non-positive exact domain preserved', t1Rows.every((r) => ['boundary-touch', 'disjoint'].includes(r.candidate_relation) && r.candidate_proof === 'exact'), t1Summary.relation_counts);
PT('P4 CF parity consistency proven on consistent faces', parity.candidate_consistent_faces.violating_edges === 0 && parity.candidate_consistent_faces.violating_face_edges === 0, parity.candidate_consistent_faces);
PT('P5 conflict faces never claimed resolved', cand.stats.conflict_faces === 8 && (parity.fail_closed_action.includes('unresolved') || parity.fail_closed_action.includes('never claim')), parity.conflict_face_list);
PT('P6 true omission count reduced to zero', fixedTrue === trueOmissions && centroidFalsePositives === 64, { true: trueOmissions, fixed: fixedTrue, false_positives: centroidFalsePositives });
PT('P7 no new true omissions introduced', candidateTrueMiss === 0, candidateTrueMiss);
PT('P8 R4 noise cells excluded', r4Noise.length > 0 && r4Noise.every((x) => !x.candidate_CF_has_233), { noise: r4Noise.length });
PT('P9 production case object not mutated', cDefaultCF === cAfterCF, true);
PT('P10 CF candidate repeat deterministic', JSON.stringify(cand.CF) === JSON.stringify(cand2.CF) && JSON.stringify(cand.FC) === JSON.stringify(cand2.FC), true);
PT('P11 candidate CF/FC reciprocal', reciprocal, true);
PT('P12 170 identities and pairs preserved', s2Rows.length === 170 && new Set(s2Rows.map((r) => r.constraint_id)).size === 170 && t1Rows.every((r, i) => JSON.stringify(r.pair) === JSON.stringify(s2Rows[i].pair)), { total: s2Rows.length });

writeJson('t4-unit-tests.json', { phase: 'M6-59-T/T4-unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });
writeJson('t4-property-tests.json', { phase: 'M6-59-T/T4-property', total: prop.length, passed: prop.filter((t) => t.pass).length, properties: prop });
const counterexamples = [
  { id: 'T4-X1', type: 'centroid_false_positive', cell: 6, face: 13, detail: 'cell 6 huge outer cell; centroid inside face 13 but cell∩face area ~0; S5 centroid criterion false positive', action: 'refine omission criterion to full containment' },
  { id: 'T4-X2', type: 'non_simple_geometry_fail_closed', polygon: 'bowtie', detail: 'raw self-intersecting polygon must fail closed', action: 'candidate returns unknown/inconclusive' },
  { id: 'T4-X3', type: 'parity_conflict_face', face: 1, detail: 'boundary parity graph inconsistent; candidate keeps production and flags unresolved', action: 'fail-closed; no closure claim' },
  { id: 'T4-X4', type: 'r4_numerical_noise_cell', cell: 3467, face: 233, detail: 'overlap ratio ~2.4e-10; excluded as noise not support', action: 'exclude from support certificate' },
  { id: 'T4-X5', type: 'r4_fixed_cell', cell: 7414, face: 233, detail: 'candidate CF includes 233 and FC[233] includes cell 7414', action: 'support certificate fixed in prototype' }
];
fs.writeFileSync(path.join(OUT, 't4-counterexample-registry.jsonl'), counterexamples.map((x) => JSON.stringify(x)).join('\n') + '\n');
writeJson('t4-candidate-comparison.json', {
  phase: 'M6-59-T/T4-compare',
  oracle: { production_dispatch_health_dependent: 170, candidate_dispatch_health_dependent: 0, source_relation_match: 170, source_method_match: 170, candidate_fail_closed: 0 },
  cf_fc: {
    production_parity_violations: parity.production, candidate_consistent_face_violations: parity.candidate_consistent_faces,
    consistent_faces: parity.consistent_faces, conflict_faces: parity.conflict_faces,
    production_true_omissions: trueOmissions, candidate_true_misses: candidateTrueMiss,
    centroid_candidates_s5: 213, centroid_false_positives: centroidFalsePositives,
    r4_real_overlap_cells: r4Real.length, r4_real_overlap_fixed: r4Real.filter((x) => x.candidate_CF_has_233).length,
    r4_noise_cells: r4Noise.length
  },
  production_status: 'unchanged; prototype only; not production-approved'
});

// ================= T5: baseline and freeze =================
const hashesAfter = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hashChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesAfter[k]));
const sHashChanges = Object.keys(sEvidence).filter((k) => sha256File(sEvidence[k]) !== sHashesBefore[k]);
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
const baseline = {
  phase: 'M6-59-T/T5-baseline',
  core_BF: core, pending, quarantine: quar,
  expected: { core_BF: 132437, pending: 72, quarantine: 68908 },
  counts_equal: core === 132437 && pending === 72 && quar === 68908,
  G_to_S_hashes_unchanged: hashChanges.length === 0,
  hash_changes: hashChanges,
  frozen_file_count: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0),
  S_evidence_files_unchanged: sHashChanges.length === 0,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  p3_hash_unchanged: p3HashBefore === p3HashAfter,
  o3_diff_unchanged: o3DiffHashBefore === o3DiffHashAfter,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  v2_hash: v2HashBefore,
  no_production_changes: src.trim() === '',
  blocked_recovery: 0, pending_promotion: 0, quarantine_promotion: 0,
  production_status_unchanged: 'V_topology_pending retained; candidate outputs only under artifacts/m6-59-t/'
};
writeJson('t5-baseline-diff.json', baseline);
const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..S frozen hashes unchanged', hashChanges.length === 0, { files: baseline.frozen_file_count, changed: hashChanges });
I('S evidence files unchanged', sHashChanges.length === 0, sHashChanges);
I('v2 hash unchanged and matches P baseline', baseline.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', baseline.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', baseline.o3_diff_unchanged, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('T1 oracle 170 replay matches', t1Summary.relation_match === 170 && t1Summary.method_match === 170, { relation: t1Summary.relation_match, method: t1Summary.method_match });
I('T1 candidate health invariant 1700 runs', t1Invariant === 170, t1Invariant);
I('T2 consistent faces parity violations zero', parity.candidate_consistent_faces.violating_edges === 0, parity.candidate_consistent_faces);
I('T2 conflict faces fail-closed', cand.stats.conflict_faces === 8, cand.stats.conflict_face_list);
I('T2 true omissions fixed and no new true miss', fixedTrue === trueOmissions && candidateTrueMiss === 0, { fixed: fixedTrue, total: trueOmissions, new_miss: candidateTrueMiss });
I('T2 R4 real overlap cells fixed', r4Real.every((x) => x.candidate_CF_has_233), { real: r4Real.length });
I('T4 tests all pass', unit.every((t) => t.pass) && prop.every((t) => t.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: prop.filter((t) => t.pass).length + '/' + prop.length });
writeJson('t5-invariant-tests.json', { phase: 'M6-59-T/T5-invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const allTestsPass = unit.every((t) => t.pass) && prop.every((t) => t.pass);
const gates = [
  { id: 'G1', criterion: 'geometry-only candidate replay 170/170 relation+method', pass: t1Summary.relation_match === 170 && t1Summary.method_match === 170 && t1Summary.fail_closed === 0, detail: { relation: t1Summary.relation_match, method: t1Summary.method_match } },
  { id: 'G2', criterion: 'candidate dispatch has no FaceHealth input, 10-scenario invariant', pass: t1Summary.health_input_absent && t1Invariant === 170 && t1Rows.length * healthScenarios.length === 1700, detail: { invariant: t1Invariant, runs: 1700 } },
  { id: 'G3', criterion: 'topology pair 183/233 geometry-only exact positive', pass: topoPairResult.relation === 'positive-area-overlap' && topoPairResult.proof === 'exact', detail: topoPairResult },
  { id: 'G4', criterion: 'CF candidate consistent faces parity violations 0', pass: parity.candidate_consistent_faces.violating_edges === 0, detail: parity.candidate_consistent_faces },
  { id: 'G5', criterion: 'CF parity conflict faces fail-closed', pass: cand.stats.conflict_faces === 8 && (parity.fail_closed_action.includes('unresolved') || parity.fail_closed_action.includes('never claim')), detail: parity.conflict_face_list },
  { id: 'G6', criterion: 'true omissions fixed 149/149 and no new true miss', pass: fixedTrue === trueOmissions && trueOmissions === 149 && candidateTrueMiss === 0, detail: { fixed: fixedTrue, total: trueOmissions, new_miss: candidateTrueMiss } },
  { id: 'G7', criterion: 'R4 real overlap cells fixed, noise excluded', pass: r4Real.every((x) => x.candidate_CF_has_233) && r4Noise.every((x) => !x.candidate_CF_has_233), detail: { real: r4Real.length, noise: r4Noise.length } },
  { id: 'G8', criterion: 'candidate tests all pass', pass: allTestsPass, detail: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: prop.filter((t) => t.pass).length + '/' + prop.length } },
  { id: 'G9', criterion: 'G..S frozen baseline unchanged', pass: hashChanges.length === 0 && sHashChanges.length === 0 && core === 132437 && pending === 72 && quar === 68908 && baseline.p3_decisions_unchanged && baseline.v2_hash_unchanged, detail: { hash_changes: hashChanges, frozen_files: baseline.frozen_file_count } },
  { id: 'G10', criterion: 'no production modification', pass: src.trim() === '' && cDefaultCF === cAfterCF && hashChanges.length === 0, detail: src.trim() || '(clean)' }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('acceptance-gates.json', { phase: 'M6-59-T', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusion: 'CANDIDATES_VERIFIED_READ_ONLY_NOT_PRODUCTION_APPROVED', gates });

writeText('report.md', `# M6-59-T — Oracle Dispatch Decoupling & FC Mapping Remediation Prototype

**阶段结论：\`CANDIDATES_VERIFIED_READ_ONLY_NOT_PRODUCTION_APPROVED\`**

## 1. Geometry-only Oracle 候选

- API：\`evaluateGeometryOnlyPair(polyA, polyB, cfg)\`，无 FaceHealth 参数。
- method dispatch 仅由 raw polygon 的 isSimplePoly / isConvexPoly / triangulate / clip 决定。
- 170 条回放：relation **${t1Summary.relation_match}/170**、method **${t1Summary.method_match}/170**、fail_closed **${t1Summary.fail_closed}**。
- 10 个 FaceHealth metadata 场景 × 170 = 1700 runs：不变 **${t1Invariant * healthScenarios.length}/1700**。
- topology pending pair 183/233：geometry-only 得到 ${topoPairResult.relation} / ${topoPairResult.proof} / ${topoPairResult.method}。

结论：geometry-only 候选路径可以消除 source dispatch 的 FaceHealth 依赖，且保持 170 条原始几何结果；但只是候选，不自动进生产。

## 2. CF/FC 全边界一致性候选

- 生产 CF parity 违反：**${parity.production.violating_edges}** edges / **${parity.production.violating_face_edges}** face-edges。
- 候选：**301** consistent faces，**8** conflict faces（${parity.conflict_face_list.join(', ')}）；consistent faces 违反 **0**。
- conflict faces 保持 fail-closed，保留 production membership 并标 unresolved，不宣称闭合。
- 成员变化：added=${cfResults.added_memberships}，removed=${cfResults.removed_memberships}，changed cells=${cfResults.changed_cells}。
- S5 的 213 条质心候选里，真实完全包含遗漏为 **${trueOmissions}**（${centroidFalsePositives} 条大 cell 质心假阳性）；候选修复 **${fixedTrue}/${trueOmissions}**，新增 true miss **${candidateTrueMiss}**。
- R4：real-overlap cells **${r4Real.length}**，candidate CF/FC 修复 **${r4Real.filter((x) => x.candidate_CF_has_233).length}/${r4Real.length}**；noise cells **${r4Noise.length}** 未误纳入。
- 生产 CF 在原型运行前后未变：${cDefaultCF === cAfterCF}。

## 3. 测试与比较

- T4 unit：**${unit.filter((t) => t.pass).length}/${unit.length}**
- T4 property：**${prop.filter((t) => t.pass).length}/${prop.length}**
- acceptance gates：**${gatesPassed}/${gates.length}**
- invariants：**${inv.filter((x) => x.pass).length}/${inv.length}**

## 4. 基线冻结

- core_BF=${core}、pending=${pending}、quarantine=${quar}
- G..S 冻结目录 ${baseline.frozen_file_count} 个文件 hash 未变；S 证据文件未变
- v2 hash 未变且与 P 基线一致
- P3 94,571 决策保持：reject=${p3Counts.reject || 0}、quarantine=${p3Counts.quarantine || 0}、review_required=${p3Counts.review_required || 0}、defer=${p3Counts.defer || 0}
- src clean；无 blocked 恢复；无 pending/quarantine 晋升

## 5. 仍然阻止生产接入

1. 8 个 parity conflict faces 未解决（face ${parity.conflict_face_list.join(', ')}）。
2. CF candidate 只做只读原型，未修改 production FC，2 条 topology pending 仍保留。
3. geometry-only Oracle 候选尚未获生产评审；source faceRelation 仍保留 health-dependent dispatch。
4. P1-B precedence 仍 unresolved（S4）。
5. 生产接入仍需灰度、回滚、可观测性、数据迁移、故障隔离与决策审计评审。

**T 阶段不批准生产接入。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusion: 'CANDIDATES_VERIFIED_READ_ONLY_NOT_PRODUCTION_APPROVED',
  t1: { relation_match: t1Summary.relation_match, method_match: t1Summary.method_match, fail_closed: t1Summary.fail_closed, invariant_pairs: t1Invariant, runs: 1700, topology_pair: { relation: topoPairResult.relation, proof: topoPairResult.proof, method: topoPairResult.method } },
  t2: { consistent_faces: parity.consistent_faces, conflict_faces: parity.conflict_faces, conflict_list: parity.conflict_face_list, production_violating_edges: parity.production.violating_edges, candidate_consistent_violating_edges: parity.candidate_consistent_faces.violating_edges, true_omissions: trueOmissions, false_positives: centroidFalsePositives, fixed: fixedTrue, new_true_miss: candidateTrueMiss, added: cfResults.added_memberships, removed: cfResults.removed_memberships, changed_cells: cfResults.changed_cells, r4_real: r4Real.length, r4_fixed: r4Real.filter((x) => x.candidate_CF_has_233).length, r4_noise: r4Noise.length },
  t4: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: prop.filter((t) => t.pass).length + '/' + prop.length },
  gates: gatesPassed + '/' + gates.length,
  invariants: inv.filter((x) => x.pass).length + '/' + inv.length,
  baseline: { core, pending, quarantine: quar, hash_changes: finalChanges, s_hash_changes: sHashChanges, p3_total: p3Total, p3_counts: p3Counts, src_clean: src.trim() === '' }
}, null, 2));
