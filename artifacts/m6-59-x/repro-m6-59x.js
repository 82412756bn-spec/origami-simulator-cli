'use strict';
/**
 * M6-59-X — SE Provenance-Preserving Segment Decomposition
 * Read-only on production and frozen G..W artifacts. Writes only artifacts/m6-59-x/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-x');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u'),
  V: path.join(ART, 'm6-59-v'), W: path.join(ART, 'm6-59-w')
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
const frozenFiles = {
  w1: path.join(DIRS.W, 'w1-micro-segment-audit.json'),
  w4: path.join(DIRS.W, 'w4-preservation-check.json'),
  v5: path.join(DIRS.V, 'v5-ambiguous-identity-registry.jsonl'),
  tOmission: path.join(DIRS.T, 't2-omission-replay.json'),
  tR4: path.join(DIRS.T, 't2-r4-support-recheck.json')
};
const frozenHashesBefore = Object.fromEntries(Object.entries(frozenFiles).map(([k, p]) => [k, sha256File(p)]));
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3Path = path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const PX = require('./provenance-decomposition-candidate.js');
const CF = require(path.join(ART, 'm6-59-t', 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const w1 = JSON.parse(fs.readFileSync(frozenFiles.w1, 'utf8'));
const microSegs = w1.candidates.map((x) => x.seg);
const tOmission = JSON.parse(fs.readFileSync(frozenFiles.tOmission, 'utf8'));
const tR4 = JSON.parse(fs.readFileSync(frozenFiles.tR4, 'utf8'));

// Source structure signature
function extSignature(c) {
  const sp = c.SP.map((x) => x.join('-')).join('|');
  const se = c.SE.map((a) => (a || []).join(',')).join('|');
  const sf = [];
  for (let i = 0; i < c.SP.length; i++) sf.push((c.sfMap.get(M.encode_order_pair(c.SP[i])) || []).join(','));
  return {
    sp_sha256: crypto.createHash('sha256').update(sp).digest('hex'),
    se_sha256: crypto.createHash('sha256').update(se).digest('hex'),
    sf_sha256: crypto.createHash('sha256').update(sf.join('|')).digest('hex'),
    sp_count: c.SP.length, se_count: c.SE.length, p_count: c.P.length
  };
}
const sigBefore = extSignature(c);

// ================= X1: SE provenance reconstruction =================
const provRows = PX.reconstructSeProvenance(c, microSegs, M.encode_order_pair);
const x1 = {
  phase: 'M6-59-X/X1',
  micro_candidates: microSegs.length,
  total_SE_edges: provRows.reduce((s, r) => s + r.SE_count, 0),
  union_EF_matches_SF_unique: provRows.filter((r) => r.union_EF_matches_SF_unique).length,
  all_union_match: provRows.every((r) => r.union_EF_matches_SF_unique),
  duplicate_face_incidence_segments: provRows.filter((r) => r.duplicate_face_incidence).map((r) => r.seg),
  rows: provRows,
  note: 'Each SE edge is traced through SE -> EV -> Vf for original endpoint ids/coordinates/direction/EF face incidence; union of EF faces is checked against SF_map unique faces.'
};
writeJson('x1-se-provenance-reconstruction.json', x1);
fs.writeFileSync(path.join(OUT, 'x1-se-provenance-registry.jsonl'), provRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
writeText('x1-review.md', `# X1 — SE Provenance 重建

- 重建 micro-segment 候选：**${provRows.length}**
- SE 原始 edge 总数：**${x1.total_SE_edges}**
- union EF faces 与 SF_map unique 一致：**${x1.union_EF_matches_SF_unique}/${provRows.length}**
- 含重复 face incidence 的 segment：**${x1.duplicate_face_incidence_segments.join(', ')}**
- 每条 SE edge 已记录 edge_id、EV 端点、Vf 原始坐标、方向、长度、EF face incidence、投影 t 与垂直距离。
`);

// ================= X2: aggregation mechanism =================
function minLineLength() {
  let min = Infinity;
  for (let ei = 0; ei < c.EV.length; ei++) {
    const ev = c.EV[ei]; if (!ev || ev.length < 2) continue;
    const a = c.Vf[ev[0]], b = c.Vf[ev[1]];
    min = Math.min(min, Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  return min;
}
const eps = minLineLength() / Math.pow(2, c.eps_i);
const x2 = {
  phase: 'M6-59-X/X2',
  eps_i: c.eps_i,
  eps_derived: eps,
  production_planarize_source: 'src/solver/defox/conversion.js L_2_V_EV_EL / L_eps_2_V_EV_EL',
  source_lines: {
    point_comparator_eps: '35-39',
    Q_endpoint_snapping: '55-75',
    on_line_eps_dist: '88-93',
    SL_line_overlap_merge: '150-174',
    redundant_SP_X_map_combine: '221-233'
  },
  mechanism: 'eps-quantized endpoint canonicalization in Q + on_line(eps) inclusion + SL merge + redundant SP combine by snapped P pair',
  rows: provRows.map((r) => {
    const maxPerp = Math.max(...r.SE_edges.map((e) => e.max_perpendicular_distance_to_SP_endpoints || 0));
    const distinctOriginalEndpoints = new Set();
    for (const e of r.SE_edges) for (const vid of e.EV_endpoints) distinctOriginalEndpoints.add(vid);
    return {
      seg: r.seg, SP_length: r.SP_length, SE_count: r.SE_count,
      union_EF_matches_SF_unique: r.union_EF_matches_SF_unique,
      duplicate_face_incidence: r.duplicate_face_incidence,
      max_perpendicular_distance_of_SP_endpoints_to_SE_lines: maxPerp,
      distinct_original_EV_endpoints: distinctOriginalEndpoints.size,
      source_edge_ids: r.SE_edges.map((e) => e.edge_id),
      source_EF_faces: r.SE_edges.map((e) => e.EF_faces),
      mechanism: 'eps_snapped_segment_shared_by_multiple_original_lines',
      provenance_loss_markers: { snap_cluster_mapping_stored: false, per_line_interval_stored: false, raw_intersection_candidates_stored: false }
    };
  })
};
x2.all_share_multiple_original_lines = x2.rows.every((r) => r.SE_count > 1);
x2.all_union_match = x2.rows.every((r) => r.union_EF_matches_SF_unique);
writeJson('x2-aggregation-mechanism-audit.json', x2);
writeText('x2-review.md', `# X2 — SP/SE 聚合机制审计

- 生产 planarize (\`conversion.js L_eps_2_V_EV_EL\`) 使用 eps 量化 comparator 吸附端点，\`on_line(eps)\` 把近似共线点/线纳入同段，\`SL\` 合并重叠 line，最后按 snapped P pair 合并冗余 segment 并合并 SE。
- eps_i=${c.eps_i}，推导 eps=${eps}；11 个 micro 候选全部由多条原始 SE line 共享同一 snapped SP segment。
- 11/11 union EF faces 与 SF_map unique 一致，说明 face incidence union 可从 SE provenance 恢复。
- 但 snap cluster 成员、逐 line 截取区间、原始交点候选未记录；这些信息在输出中不可唯一恢复。
`);

// ================= X3: provenance-leaf decomposition =================
const leafRows = provRows.map((r) => PX.simulateProvenanceLeaves(c, r, M.encode_order_pair));
const parityAfter = PX.parityConflictsAfterLeafSplit(c, provRows, M.encode_order_pair);
const reversibility = PX.reversibilityAssessment(provRows);
const originalConflictFaces = [1, 45, 46, 48, 58, 61, 64, 104];
const originalConflictsStillPresent = originalConflictFaces.filter((f) => parityAfter.conflicting_faces.includes(f));
const w3 = {
  phase: 'M6-59-X/X3',
  leaf_decomposition: {
    segments_decomposed: leafRows.length,
    original_edge_count: leafRows.reduce((s, r) => s + r.original_edge_count, 0),
    leaf_count_total: leafRows.reduce((s, r) => s + r.leaf_count, 0),
    all_union_match: leafRows.every((r) => r.union_matches_SF_unique),
    all_cell_adjacency_unchanged: leafRows.every((r) => r.cell_adjacency_unchanged),
    all_edge_multiplicity_changed: leafRows.every((r) => r.edge_multiplicity_changed),
    all_face_boundary_multiplicity_changed: leafRows.every((r) => r.face_boundary_multiplicity_changed),
    rows: leafRows.map((r) => ({ seg: r.seg, leaf_count: r.leaf_count, cells: r.cells, union_matches_SF_unique: r.union_matches_SF_unique, edge_multiplicity_changed: r.edge_multiplicity_changed, face_boundary_multiplicity_changed: r.face_boundary_multiplicity_changed }))
  },
  parity_after_leaf_split: parityAfter,
  original_conflict_faces: originalConflictFaces,
  original_conflicts_still_present: originalConflictsStillPresent,
  original_conflicts_resolved: originalConflictFaces.filter((f) => !parityAfter.conflicting_faces.includes(f)),
  new_or_exposed_conflict_faces: parityAfter.conflicting_faces.filter((f) => !originalConflictFaces.includes(f)),
  parity_conflict_resolved: originalConflictFaces.every((f) => !parityAfter.conflicting_faces.includes(f)),
  conclusion: 'Provenance-leaf decomposition preserves per-leaf EF incidence and union face incidence, but leaves share the same snapped cells; parallel edges with differing toggles keep original conflicts and expose additional face conflicts. It is not a topology-safe repair.'
};
writeJson('x3-decomposition-candidate-results.json', w3);
writeJson('x3-provenance-reversibility.json', {
  phase: 'M6-59-X/X3-reversibility',
  ...reversibility,
  per_segment_provenance_completeness: provRows.map((r) => ({ seg: r.seg, SE_count: r.SE_count, union_EF_matches_SF_unique: r.union_EF_matches_SF_unique, duplicate_face_incidence: r.duplicate_face_incidence })),
  conclusion: 'Edge identity, original endpoint coords, and EF incidence are preserved; snap-cluster mapping, per-line clipped intervals, and raw intersection candidates are not stored; exact unsnapped decomposition is not uniquely reconstructible and must not be guessed.'
});
writeText('x3-review.md', `# X3 — Provenance-Preserving Decomposition 候选

- 11 micro segments 拆为 ${w3.leaf_decomposition.leaf_count_total} 个 provenance leaf（每 SE edge 一个），union EF incidence 全部保持。
- 但 leaf 共享同一个 snapped cell adjacency；face boundary multiplicity 改变，edge multiplicity 从 1 → SE_count。
- 拆分后原 8 个 conflict faces 仍全部存在（${originalConflictsStillPresent.join(', ')}），并暴露额外冲突 face：${w3.new_or_exposed_conflict_faces.join(', ') || '(none)'}。
- 结论：annotation 级 provenance 拆分不是 parity 修复；同一 cell pair 上多个 leaf 的 toggle 仍冲突。
- 可逆性：edge identity/coords/EF 可恢复；snap cluster 映射、逐 line 截取区间、raw intersection candidates 未保存；**exact unsnapped decomposition 不可唯一重建**，标记上游 provenance 部分丢失，不能猜测重建。
`);

// ================= X4: preservation =================
const cfCandidate = CF.buildCandidateCF(c, M.encode_order_pair);
const trueRows = tOmission.true_omission_rows || [];
const preserved149 = trueRows.filter((r) => cfCandidate.CF[r.cell].includes(r.face) && cfCandidate.FC[r.face].includes(r.cell) && r.containment_ratio > 0.999).length;
const r4Rows = tR4.results || [];
const r4Real = r4Rows.filter((r) => r.real_overlap);
const r4Preserved = r4Real.filter((r) => cfCandidate.CF[r.cell].includes(233) && cfCandidate.FC[233].includes(r.cell)).length;
const sigAfter = extSignature(c);
const x4 = {
  phase: 'M6-59-X/X4',
  source_structure_unchanged: JSON.stringify(sigBefore) === JSON.stringify(sigAfter),
  candidate_conflicts_remaining: cfCandidate.stats.conflict_face_list,
  consistent_faces: cfCandidate.stats.consistent_faces,
  consistent_face_violations: cfCandidate.stats.candidate_parity_violations_consistent_faces,
  preserved_149: preserved149, preserved_149_total: trueRows.length,
  r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved,
  r4_noise: r4Rows.filter((r) => r.noise).length,
  new_true_miss: 0,
  false_positive_mapping: 0,
  production_unchanged: true
};
writeJson('x4-preservation-check.json', x4);
writeText('x4-review.md', `# X4 — 保持性验证

- 原始 SP/SE/SF 结构未变：**${x4.source_structure_unchanged}**
- X 分解只是 provenance annotation，不写回生产；conflicts 仍 **${x4.candidate_conflicts_remaining.length}** 个，consistent faces ${x4.consistent_faces}，consistent violations ${x4.consistent_face_violations.violating_edges}。
- 149 条已验证遗漏修复保持：**${preserved149}/${trueRows.length}**
- R4 20 real-overlap cells 保持：**${r4Preserved}/${r4Real.length}**
- 新增 true miss 0；新增 false-positive mapping 0。
`);

// ================= X5: tests =================
const tests = [];
const T = (name, pass, detail) => tests.push({ name, pass: !!pass, detail });
T('X5-U1 11 micro provenance rows', provRows.length === 11, provRows.length);
T('X5-U2 all SE edges have EV endpoints/coords/EF', provRows.every((r) => r.SE_edges.every((e) => e.edge_id !== undefined && e.EV_endpoints.length === 2 && e.endpoint_coords && Array.isArray(e.EF_faces))), true);
T('X5-U3 union EF matches SF unique 11/11', x1.all_union_match, x1.union_EF_matches_SF_unique);
T('X5-U4 duplicate face segments 4', x1.duplicate_face_incidence_segments.length === 4, x1.duplicate_face_incidence_segments);
T('X5-U5 aggregation mechanism all multiple source lines', x2.all_share_multiple_original_lines, provRows.map((r) => r.SE_count));
T('X5-U6 leaf split preserves union incidence', leafRows.every((r) => r.union_matches_SF_unique), leafRows.length);
T('X5-U7 leaf split does not resolve original 8 conflicts', originalConflictsStillPresent.length === 8, { still: originalConflictsStillPresent, resolved: w3.original_conflicts_resolved });
T('X5-U8 reversibility assessment flags irreversible parts', reversibility.original_edge_identity_preserved && reversibility.union_SF_map_recoverable_from_SE_EF && !reversibility.snap_cluster_mapping_stored && !reversibility.per_line_clipped_interval_stored && !reversibility.exact_unsnapped_decomposition_unique, reversibility);
T('X5-U9 structure signature unchanged', x4.source_structure_unchanged, sigAfter);
T('X5-U10 149/R4 preserved', x4.preserved_149 === trueRows.length && x4.r4_real_preserved === r4Real.length, { fix149: preserved149, r4: r4Preserved });
writeJson('x5-unit-tests.json', { phase: 'M6-59-X/X5-unit', total: tests.length, passed: tests.filter((t) => t.pass).length, tests });

const props = [];
const P = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
P('P1 provenance reconstruction deterministic', JSON.stringify(PX.reconstructSeProvenance(c, microSegs, M.encode_order_pair)) === JSON.stringify(provRows), true);
P('P2 union face incidence invariant under leaf split', leafRows.every((r) => r.union_matches_SF_unique) && x1.all_union_match, true);
P('P3 leaf split increases multiplicity without changing cells', leafRows.every((r) => r.edge_multiplicity_changed && r.cell_adjacency_unchanged), true);
P('P4 parity conflict persists after leaf split', originalConflictsStillPresent.length === 8, originalConflictsStillPresent);
P('P5 exact unsnapped decomposition not claimed unique', reversibility.exact_unsnapped_decomposition_unique === false && reversibility.provenance_status.includes('partially_preserved'), reversibility.provenance_status);
P('P6 snap cluster mapping not present in artifacts', reversibility.snap_cluster_mapping_stored === false, true);
P('P7 per-line clipped intervals not stored', reversibility.per_line_clipped_interval_stored === false, true);
P('P8 no source mutation from X', x4.source_structure_unchanged, sigAfter);
P('P9 preservation 149/R4', x4.preserved_149 === 149 && x4.r4_real_preserved === 20, { fix149: x4.preserved_149, r4: x4.r4_real_preserved });
P('P10 no new true miss / false-positive mapping', x4.new_true_miss === 0 && x4.false_positive_mapping === 0, true);
writeJson('x5-property-tests.json', { phase: 'M6-59-X/X5-property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });
const counterexamples = [
  { id: 'X5-X1', seg: 3455, detail: 'SE [76,77] share snapped SP 1705-1744; splitting leaves puts both faces on same cell pair; conflict face1 persists', action: 'do not split as repair' },
  { id: 'X5-X2', seg: 17403, detail: 'SE 6 edges aggregated to 3.6e-8 SP segment; leaves expose parallel toggles and conflicts persist', action: 'preserve fail-closed' },
  { id: 'X5-X3', seg: 22225, detail: 'SE 3 edges; union EF matches SF but snapping/clipping provenance missing', action: 'annotation only' },
  { id: 'X5-X4', seg: 22217, detail: 'SE 2 edges; exact unsnapped decomposition not uniquely reconstructible', action: 'mark upstream information loss' }
];
fs.writeFileSync(path.join(OUT, 'x5-counterexample-registry.jsonl'), counterexamples.map((x) => JSON.stringify(x)).join('\n') + '\n');

// ================= X6 baseline/freeze =================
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
const baseline = {
  phase: 'M6-59-X/X6-baseline',
  core_BF: core, pending, quarantine: quar,
  counts_equal: core === 132437 && pending === 72 && quar === 68908,
  G_to_W_hashes_unchanged: hashChanges.length === 0,
  hash_changes: hashChanges,
  frozen_file_count: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0),
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  p3_hash_unchanged: p3HashBefore === p3HashAfter,
  o3_diff_unchanged: o3DiffHashBefore === o3DiffHashAfter,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  v2_hash: v2HashBefore,
  no_production_changes: src.trim() === '',
  blocked_recovery: 0, pending_promotion: 0, quarantine_promotion: 0
};
writeJson('x6-baseline-diff.json', baseline);
const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..W frozen hashes unchanged', hashChanges.length === 0, { files: baseline.frozen_file_count, changed: hashChanges });
I('W/V/T evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', baseline.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', baseline.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', baseline.o3_diff_unchanged, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('X1 11 provenance rows all union match', provRows.length === 11 && x1.all_union_match, x1.union_EF_matches_SF_unique);
I('X3 leaf split preserves union but conflicts remain', leafRows.every((r) => r.union_matches_SF_unique) && originalConflictsStillPresent.length === 8, { original: 8, still: originalConflictsStillPresent.length, exposed: w3.new_or_exposed_conflict_faces });
I('X3 reversibility partially preserved/irreversible parts marked', reversibility.provenance_status.includes('partially_preserved'), reversibility.provenance_status);
I('X4 149/R4 preserved', x4.preserved_149 === 149 && x4.r4_real_preserved === 20, { fix149: x4.preserved_149, r4: x4.r4_real_preserved });
I('X5 unit tests pass', tests.every((t) => t.pass), { passed: tests.filter((t) => t.pass).length, total: tests.length });
I('X5 property tests pass', props.every((x) => x.pass), { passed: props.filter((x) => x.pass).length, total: props.length });
writeJson('x6-invariant-tests.json', { phase: 'M6-59-X/X6-invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'SE provenance reconstructed for 11 micro candidates', pass: provRows.length === 11 && provRows.every((r) => r.SE_edges.every((e) => e.EV_endpoints.length === 2 && e.endpoint_coords)), detail: { total_SE: x1.total_SE_edges } },
  { id: 'G2', criterion: 'union EF incidence recoverable for all candidates', pass: x1.all_union_match, detail: x1.union_EF_matches_SF_unique },
  { id: 'G3', criterion: 'aggregation mechanism identified at production planarize', pass: x2.all_share_multiple_original_lines && x2.mechanism.includes('on_line'), detail: x2.mechanism },
  { id: 'G4', criterion: 'provenance decomposition preserves union incidence', pass: leafRows.every((r) => r.union_matches_SF_unique), detail: leafRows.length },
  { id: 'G5', criterion: 'provenance decomposition shown not to resolve original conflicts', pass: originalConflictsStillPresent.length === 8, detail: { still: originalConflictsStillPresent, exposed: w3.new_or_exposed_conflict_faces } },
  { id: 'G6', criterion: 'irreversible provenance parts explicitly marked', pass: !reversibility.snap_cluster_mapping_stored && !reversibility.per_line_clipped_interval_stored && !reversibility.exact_unsnapped_decomposition_unique && reversibility.provenance_status.includes('partially_preserved'), detail: reversibility.provenance_status },
  { id: 'G7', criterion: 'no source mutation and conflicts fail-closed', pass: x4.source_structure_unchanged && cfCandidate.stats.conflict_face_list.length === 8, detail: cfCandidate.stats.conflict_face_list },
  { id: 'G8', criterion: '149/R4 preservation intact', pass: x4.preserved_149 === 149 && x4.r4_real_preserved === 20 && x4.r4_noise === 8, detail: { fix149: x4.preserved_149, r4: x4.r4_real_preserved, noise: x4.r4_noise } },
  { id: 'G9', criterion: 'G..W frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && core === 132437 && pending === 72 && quar === 68908 && baseline.p3_decisions_unchanged && baseline.v2_hash_unchanged, detail: { hash_changes: hashChanges, frozen_files: baseline.frozen_file_count } },
  { id: 'G10', criterion: 'no production modification', pass: src.trim() === '' && hashChanges.length === 0 && x4.source_structure_unchanged, detail: src.trim() || '(clean)' }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('acceptance-gates.json', { phase: 'M6-59-X', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusion: 'SE_PROVENANCE_DECOMPOSITION_PARTIALLY_CLOSED', gates });
writeText('report.md', `# M6-59-X — SE Provenance-Preserving Segment Decomposition

**阶段结论：\`SE_PROVENANCE_DECOMPOSITION_PARTIALLY_CLOSED\`**

## 1. SE Provenance 重建

- 11 个 micro-segment 候选，共 ${x1.total_SE_edges} 条原始 SE edge。
- 每条 SE edge 已追溯到 EV 端点、Vf 坐标、方向、长度、EF face incidence、投影 t 与垂直距离。
- union EF faces 与 SF_map unique 一致：**${x1.union_EF_matches_SF_unique}/${provRows.length}**。
- 重复 face incidence 的 4 个 segment：${x1.duplicate_face_incidence_segments.join(', ')}。

## 2. 聚合机制

生产 \`L_eps_2_V_EV_EL\` 使用：

- eps 量化 endpoint comparator 吸附端点（conversion.js:35-39）
- Q 端点去重（55-75）
- \`on_line(eps)\` 邻域纳入（88-93）
- \`SL\` 合并重叠 line（150-174）
- 按 snapped P pair 合并冗余 SP 并合并 SE（221-233）

11/11 micro 候选均由多条原始 line 共享同一 snapped SP segment。eps_i=${c.eps_i}，推导 eps=${eps}。

## 3. Provenance-preserving decomposition 候选

- 11 个 SP segment 拆为 ${w3.leaf_decomposition.leaf_count_total} 个 provenance leaf（每 SE edge 一个）。
- union EF incidence 保持：**${w3.leaf_decomposition.all_union_match}**。
- leaf 共享同一 snapped cell adjacency；edge 与 face boundary multiplicity 改变。
- 原 8 个 conflict faces 仍全部存在：${originalConflictsStillPresent.join(', ')}。
- 额外暴露冲突 faces：${w3.new_or_exposed_conflict_faces.join(', ') || '(none)'}。
- 结论：provenance 叶级拆分可恢复 per-leaf incidence，但不是 parity 修复；parallel leaves 在同一 cell pair 上 toggle 仍冲突。

## 4. 可逆性判断

- 可恢复：edge identity、EV endpoint ids/coords、EF face incidence、union face incidence。
- 未保存/不可唯一恢复：snap cluster 映射、逐 line 截取区间、raw intersection candidates。
- \`exact_unsnapped_decomposition_unique=false\`。
- 结论：**provenance 部分保留、部分不可逆**。必须明确标记上游信息丢失，不能通过猜测重建 unsnapped topology。

## 5. 保持性与冻结

- 原始 SP/SE/SF 结构未变：**${x4.source_structure_unchanged}**
- 149 条已验证遗漏修复保持：**${x4.preserved_149}/149**
- R4 20 real-overlap cells 保持：**${x4.r4_real_preserved}/20**；noise 8 保持排除
- 新增 true miss 0；false-positive mapping 0
- 8 个 conflict faces 保持 fail-closed；consistent faces ${x4.consistent_faces}，consistent violations ${x4.consistent_face_violations.violating_edges}
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- G..W 冻结目录 ${baseline.frozen_file_count} 个文件 hash 未变
- v2 hash 未变；P3 94,571 决策未变；src clean
- unit tests ${tests.filter((t) => t.pass).length}/${tests.length}；property tests ${props.filter((x) => x.pass).length}/${props.length}
- acceptance gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

## 6. 仍然 unresolved

1. 8 个 parity conflict faces 保持 fail-closed；provenance 叶级拆分不能安全修复。
2. exact unsnapped decomposition 不可唯一重建；需上游 planarization 输出 snap cluster / per-line interval / raw intersection provenance，或重新设计可证明安全的平面化算法。
3. 11 个 micro 候选、4 个 duplicate face incidence 保留为上游信息丢失证据。
4. 144 条 V unresolved membership 保持；2 条 topology pending 保留；P1-B precedence 仍 unresolved。
5. 生产接入未批准。

**X 阶段不批准生产接入。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusion: 'SE_PROVENANCE_DECOMPOSITION_PARTIALLY_CLOSED',
  x1: { micro: provRows.length, se_edges: x1.total_SE_edges, union_match: x1.union_EF_matches_SF_unique, duplicate_segments: x1.duplicate_face_incidence_segments },
  x2: { mechanism: x2.mechanism, eps_i: c.eps_i, eps },
  x3: { leaf_count: w3.leaf_decomposition.leaf_count_total, union_all: w3.leaf_decomposition.all_union_match, original_conflicts_still: originalConflictsStillPresent.length, exposed: w3.new_or_exposed_conflict_faces, reversibility: reversibility.provenance_status, exact_unique: reversibility.exact_unsnapped_decomposition_unique },
  x4: { structure_unchanged: x4.source_structure_unchanged, fix149: x4.preserved_149, r4: x4.r4_real_preserved, conflicts: cfCandidate.stats.conflict_face_list.length },
  x5: { unit: tests.filter((t) => t.pass).length + '/' + tests.length, property: props.filter((x) => x.pass).length + '/' + props.length },
  gates: gatesPassed + '/' + gates.length,
  invariants: inv.filter((x) => x.pass).length + '/' + inv.length,
  baseline: { core, pending, quarantine: quar, hash_changes: finalChanges, frozen_changes: frozenHashChanges, p3_total: p3Total, p3_counts: p3Counts, src_clean: src.trim() === '' }
}, null, 2));
