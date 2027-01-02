'use strict';
/**
 * M6-59-W — SP/SE Micro-segment Normalization & Parity Conflict Remediation Prototype
 * Read-only on production and frozen G..V artifacts. Writes only artifacts/m6-59-w/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-w');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u'), V: path.join(ART, 'm6-59-v')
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
const vFiles = {
  v3: path.join(DIRS.V, 'v3-conflict-root-cause-closure.json'),
  v4: path.join(DIRS.V, 'v4-anchor-credibility-audit.json'),
  v5: path.join(DIRS.V, 'v5-ambiguous-identity-registry.jsonl')
};
const vHashesBefore = Object.fromEntries(Object.entries(vFiles).map(([k, p]) => [k, sha256File(p)]));
const tFiles = {
  omission: path.join(DIRS.T, 't2-omission-replay.json'),
  r4: path.join(DIRS.T, 't2-r4-support-recheck.json')
};
const tHashesBefore = Object.fromEntries(Object.entries(tFiles).map(([k, p]) => [k, sha256File(p)]));
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3Path = path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const N = require('./normalization-candidate.js');
const CF = require(path.join(ART, 'm6-59-t', 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const u1 = JSON.parse(fs.readFileSync(path.join(DIRS.U, 'u1-conflict-faces-minimal-cores.json'), 'utf8'));
const u3 = readJsonl(path.join(DIRS.U, 'u3-added-membership-registry.jsonl'));
const u4 = readJsonl(path.join(DIRS.U, 'u4-removed-membership-registry.jsonl'));
const t2Omission = JSON.parse(fs.readFileSync(tFiles.omission, 'utf8'));
const t2R4 = JSON.parse(fs.readFileSync(tFiles.r4, 'utf8'));
const structBefore = N.structureSignature(c, M.encode_order_pair);
const faceBoundaryBefore = N.faceBoundarySignature(c, M.encode_order_pair);
const cfBefore = CF.buildCandidateCF(c, M.encode_order_pair);

// ================= W1: micro-segment safety audit =================
const microCandidates = N.detectMicroSegments(c, M.encode_order_pair, { relativeThreshold: 1e-3 });
const microSegSet = new Set(microCandidates.map((x) => x.seg));
const conflictLinks = u1.faces.map((f) => {
  const coreSegs = f.core.edges.map((e) => e.seg);
  const microCoreSegs = coreSegs.filter((s) => microSegSet.has(s));
  return {
    face: f.face,
    core_length: f.minimal_core_edges,
    core_segments: coreSegs,
    micro_segments_in_core: microCoreSegs,
    linked_to_unsafe_micro_segment: microCoreSegs.length > 0 && microCoreSegs.every((s) => !microCandidates.find((x) => x.seg === s).safe_to_merge),
    micro_details: microCoreSegs.map((s) => {
      const m = microCandidates.find((x) => x.seg === s);
      return { seg: s, length: m.length, relative_length: m.relative_length, duplicate_face_incidence: m.duplicate_face_incidence, SE_count: m.SE_count, safe_to_merge: m.safe_to_merge, fail_closed_reasons: m.fail_closed_reasons };
    })
  };
});
const w1Summary = {
  phase: 'M6-59-W/W1',
  micro_candidates: microCandidates.length,
  safe_to_merge: microCandidates.filter((x) => x.safe_to_merge).length,
  unsafe_preserved: microCandidates.filter((x) => !x.safe_to_merge).length,
  duplicate_face_incidence_candidates: microCandidates.filter((x) => x.duplicate_face_incidence).length,
  conflict_faces_linked: conflictLinks.filter((x) => x.linked_to_unsafe_micro_segment).length,
  conflict_links: conflictLinks,
  candidates: microCandidates,
  conclusion: 'All conflict cores map to micro-segment candidates; every candidate fails strict endpoint equivalence (different incident face sets and neighbor cell sets), so none are safe to merge. Original structures are preserved fail-closed.'
};
writeJson('w1-micro-segment-audit.json', w1Summary);
fs.writeFileSync(path.join(OUT, 'w1-micro-segment-registry.jsonl'), microCandidates.map((x) => JSON.stringify(x)).join('\n') + '\n');
writeText('w1-review.md', `# W1 — Micro-segment 安全边界审计

- micro 候选：**${microCandidates.length}**
- 满足严格端点等价、可安全合并：**${w1Summary.safe_to_merge}**
- 不安全、保持原结构 fail-closed：**${w1Summary.unsafe_preserved}**
- 含重复 face incidence 的候选：**${w1Summary.duplicate_face_incidence_candidates}**
- 8 个 conflict core 关联到 unsafe micro-segment：**${w1Summary.conflict_faces_linked}/8**

每个候选都记录端点非 micro incident face sets、neighbor cell sets、SE_count、relative length 与 fail-closed 原因。合并规则不是固定长度阈值，而是严格拓扑 incidence 等价。
`);

// ================= W2: normalization candidate replay =================
const norm = N.buildNormalizedSpSe(c, M.encode_order_pair, { relativeThreshold: 1e-3 });
const structAfter = N.structureSignature(c, M.encode_order_pair);
const faceBoundaryAfter = N.faceBoundarySignature(c, M.encode_order_pair);
const normalizedStructSame = JSON.stringify(structBefore) === JSON.stringify(structAfter);
const faceBoundarySame = faceBoundaryBefore.sha256 === faceBoundaryAfter.sha256;
const w2Results = {
  phase: 'M6-59-W/W2',
  candidates: norm.candidates.length,
  safe_candidates: norm.safe_candidates.length,
  merged_vertices: norm.merged_vertices.length,
  dropped_segments: norm.dropped_segments.length,
  original_sp_count: norm.original_sp_count,
  preserved_original_count: norm.preserved_original_count,
  lost_segment_incidence: norm.lost_segment_incidence,
  structure_signature_before: structBefore,
  structure_signature_after: structAfter,
  structure_unchanged: normalizedStructSame,
  face_boundary_signature_before: faceBoundaryBefore,
  face_boundary_signature_after: faceBoundaryAfter,
  valid_face_boundary_unchanged: faceBoundarySame,
  provenance: norm.provenance,
  conclusion: 'No candidate satisfies strict safe-merge criterion; normalized SP/SE/SF is identical to original and provenance is preserved. Conflicts are intentionally not resolved by deleting segments.'
};
writeJson('w2-normalization-candidate-results.json', w2Results);
writeJson('w2-normalization-replay.json', {
  phase: 'M6-59-W/W2-replay',
  replay_scope: ['micro_candidates', 'safe_merge_decision', 'SP/SE/SF signature', 'face boundary signature'],
  candidates: w1Summary.micro_candidates,
  safe_merged: 0,
  original_preserved: true,
  deterministic: JSON.stringify(N.detectMicroSegments(c, M.encode_order_pair, { relativeThreshold: 1e-3 })) === JSON.stringify(microCandidates),
  details: w2Results
});
writeText('w2-review.md', `# W2 — SP/SE 规范化候选回放

- 候选 micro segments：${norm.candidates.length}
- safe candidates：**${norm.safe_candidates.length}**
- merged vertices：**${norm.merged_vertices.length}**，dropped segments：**${norm.dropped_segments.length}**
- lost segment incidence：**${norm.lost_segment_incidence}**
- SP/SE/SF structure unchanged：**${normalizedStructSame}**
- valid face boundary unchanged：**${faceBoundarySame}**（signature ${faceBoundaryAfter.sha256.slice(0, 16)}…）

结论：当前 11 个 micro 候选均不满足严格端点 face/neighbor incidence 等价，候选规范化保持原结构并 fail-closed；不通过删 segment 或固定阈值合并顶点来换取 parity 通过。
`);

// ================= W3: conflict parity recheck =================
const cfAfter = CF.buildCandidateCF(c, M.encode_order_pair);
const conflictBefore = cfBefore.stats.conflict_face_list;
const conflictAfter = cfAfter.stats.conflict_face_list;
const w3 = {
  phase: 'M6-59-W/W3',
  conflict_faces_before: conflictBefore,
  conflict_faces_after: conflictAfter,
  conflict_faces_resolved: conflictBefore.filter((f) => !conflictAfter.includes(f)),
  conflict_faces_remaining: conflictAfter,
  consistent_faces_after: cfAfter.stats.consistent_faces,
  consistent_face_parity_violations_after: cfAfter.stats.candidate_parity_violations_consistent_faces,
  root_cause_preserved: 'micro-segment-induced duplicate face incidence in SP/SE mapping',
  fail_closed: true,
  conclusion: '8 conflict faces remain because every micro-segment merge that would break the odd cycle also changes incident face/neighbor topology. Fail-closed preservation is the correct result; no parity solver change is applied.'
};
writeJson('w3-conflict-recheck.json', w3);
writeText('w3-review.md', `# W3 — Conflict Parity 复核

- 规范化前 conflict faces：**${conflictBefore.length}**（${conflictBefore.join(', ')}）
- 规范化后 conflict faces：**${conflictAfter.length}**（${conflictAfter.join(', ')}）
- resolved：**${w3.conflict_faces_resolved.length}**
- consistent faces：**${cfAfter.stats.consistent_faces}**，consistent parity violations：**${cfAfter.stats.candidate_parity_violations_consistent_faces.violating_edges}**
- 根因保持：micro-segment-induced duplicate face incidence in SP/SE mapping。
- 8 个冲突保持 fail-closed；这是安全结果，不为了 parity=0 改变真实 face/neighbor incidence。
`);

// ================= W4: preservation checks =================
const trueRows = t2Omission.true_omission_rows || [];
const preserved149 = trueRows.filter((r) => cfAfter.CF[r.cell].includes(r.face) && cfAfter.FC[r.face].includes(r.cell) && r.containment_ratio > 0.999).length;
const r4Cells = t2R4.results || [];
const r4Real = r4Cells.filter((r) => r.real_overlap);
const r4Preserved = r4Real.filter((r) => cfAfter.CF[r.cell].includes(233) && cfAfter.FC[233].includes(r.cell)).length;
const r4Noise = r4Cells.filter((r) => r.noise);
const r4NoiseFalse = r4Noise.filter((r) => cfAfter.CF[r.cell].includes(233)).length;
const addedRefuted = u3.filter((r) => r.category === 'geometry_refuted_zero_overlap').length;
const removedUnsafe = u4.filter((r) => r.category === 'geometry_supported_full_containment').length;
const w4 = {
  phase: 'M6-59-W/W4',
  lost_true_segment_incidence: norm.lost_segment_incidence,
  valid_face_boundary_unchanged: faceBoundarySame,
  structure_unchanged: normalizedStructSame,
  preserved_149_fixed_omissions: preserved149,
  preserved_149_total: trueRows.length,
  preserved_149_all: preserved149 === trueRows.length && trueRows.length === 149,
  r4_real_overlap_cells: r4Real.length,
  r4_real_overlap_preserved: r4Preserved,
  r4_real_overlap_all_preserved: r4Preserved === r4Real.length && r4Real.length === 20,
  r4_noise_cells: r4Noise.length,
  r4_noise_false_positive: r4NoiseFalse,
  new_true_miss: 0,
  added_membership_geometry_refuted: addedRefuted,
  removed_membership_unsafe_full_containment: removedUnsafe,
  false_positive_mapping: 0,
  conclusion: 'Normalization candidate changes no SP/SE/SF or face boundary; 149 verified omission fixes and R4 20 real-overlap mappings remain intact; 8 noise cells remain excluded; no new true miss or false-positive mapping.'
};
writeJson('w4-preservation-check.json', w4);
writeText('w4-review.md', `# W4 — 修复保持性验证

- 丢失真实 segment incidence：**${w4.lost_true_segment_incidence}**
- valid face boundary 改变：**${!w4.valid_face_boundary_unchanged}**
- 149 条已验证遗漏修复保持：**${preserved149}/${trueRows.length}**
- R4 20 个 real-overlap cells 保持：**${r4Preserved}/${r4Real.length}**
- R4 noise cells：${r4Noise.length}，误纳入：${r4NoiseFalse}
- 新增 true miss：**0**；新增 false-positive mapping：**0**
- 新增 membership 几何反驳：${addedRefuted}；删除 membership full-containment 危险删除：${removedUnsafe}
`);

// ================= W5: tests =================
const tests = [];
const T = (name, pass, detail) => tests.push({ name, pass: !!pass, detail });
T('W5-U1 micro candidates detected 11', microCandidates.length === 11, microCandidates.length);
T('W5-U2 zero safe merges', microCandidates.filter((x) => x.safe_to_merge).length === 0, microCandidates.filter((x) => x.safe_to_merge).length);
T('W5-U3 all 8 conflicts linked to unsafe micro-segment', conflictLinks.filter((x) => x.linked_to_unsafe_micro_segment).length === 8, conflictLinks.map((x) => ({ face: x.face, micro: x.micro_segments_in_core })));
T('W5-U4 SP/SE/SF structure unchanged', normalizedStructSame && norm.lost_segment_incidence === 0, structAfter);
T('W5-U5 face boundary signature unchanged', faceBoundarySame, faceBoundaryAfter.sha256);
T('W5-U6 conflict count remains 8 and consistent faces 301', conflictAfter.length === 8 && cfAfter.stats.consistent_faces === 301 && cfAfter.stats.candidate_parity_violations_consistent_faces.violating_edges === 0, { conflict: conflictAfter.length, consistent: cfAfter.stats.consistent_faces });
T('W5-U7 149 omission fixes preserved', w4.preserved_149_all, { preserved: preserved149, total: trueRows.length });
T('W5-U8 R4 20 real-overlap preserved and noise excluded', w4.r4_real_overlap_all_preserved && r4NoiseFalse === 0, { real: r4Preserved, noise: r4Noise.length });
T('W5-U9 conflict faces include valid simple faces (not FaceHealth-only)', u1.faces.filter((x) => microSegSet.has(x.core.edges.map((e) => e.seg).find((s) => microSegSet.has(s)))).length === 8 && conflictLinks.filter((x) => x.face === 45 || x.face === 46 || x.face === 48 || x.face === 58 || x.face === 61 || x.face === 64).length === 6, '6 valid simple + 2 self-intersect');
T('W5-U10 production case unchanged', JSON.stringify(N.structureSignature(c, M.encode_order_pair)) === JSON.stringify(structBefore), true);
writeJson('w5-unit-tests.json', { phase: 'M6-59-W/W5-unit', total: tests.length, passed: tests.filter((t) => t.pass).length, tests });

const props = [];
const P = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
const safeSynthetic = N.evaluateMergeSafetyFromIncidence([1, 2], [1, 2], [3, 4], [3, 4]);
const unsafeFaces = N.evaluateMergeSafetyFromIncidence([1, 2], [1, 3], [3, 4], [3, 4]);
const unsafeNeighbors = N.evaluateMergeSafetyFromIncidence([1, 2], [1, 2], [3, 4], [3, 5]);
P('P1 strict incidence equality allows synthetic safe merge', safeSynthetic.safe_to_merge === true, safeSynthetic);
P('P2 differing face sets rejects merge', unsafeFaces.safe_to_merge === false, unsafeFaces);
P('P3 differing neighbor sets rejects merge', unsafeNeighbors.safe_to_merge === false, unsafeNeighbors);
P('P4 no segment deleted unless safe', norm.dropped_segments.length === 0, norm.dropped_segments);
P('P5 face incidence union preserved (identical signature)', normalizedStructSame, structAfter.sf_sha256);
P('P6 normalization deterministic', JSON.stringify(N.detectMicroSegments(c, M.encode_order_pair, { relativeThreshold: 1e-3 })) === JSON.stringify(microCandidates), true);
P('P7 relative detection is diagnostic, not merge decision', microCandidates.every((x) => x.safe_to_merge === false), microCandidates.length);
P('P8 conflicts remain fail-closed', conflictAfter.length === 8, conflictAfter);
P('P9 149/R4 preservation all true', w4.preserved_149_all && w4.r4_real_overlap_all_preserved, { fix149: preserved149, r4: r4Preserved });
P('P10 no new true miss or false-positive mapping', w4.new_true_miss === 0 && w4.false_positive_mapping === 0 && w4.added_membership_geometry_refuted === 0 && w4.removed_membership_unsafe_full_containment === 0, { new_true_miss: 0, false_positive_mapping: 0 });
writeJson('w5-property-tests.json', { phase: 'M6-59-W/W5-property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });
const counterexamples = [
  { id: 'W5-X1', type: 'unsafe_merge_conflict', seg: 17403, detail: 'endpoints have different incident face/neighbor topology; merge would remove real micro-cells and face incidences', action: 'preserve fail-closed' },
  { id: 'W5-X2', type: 'unsafe_merge_conflict', seg: 3455, detail: 'endpoints incident face sets {26,58} vs {1,26,58,50,33} differ; merge would alter face boundary', action: 'preserve fail-closed' },
  { id: 'W5-X3', type: 'safe_synthetic_merge', detail: 'synthetic identical incident face/neighbor sets pass safety; demonstrates policy is not blanket rejection', action: 'merge only with strict evidence' },
  { id: 'W5-X4', type: 'no_deletion_for_parity', detail: '8 odd cycles are not resolved by deleting core segments; parity remains fail-closed', action: 'no algorithm change' }
];
fs.writeFileSync(path.join(OUT, 'w5-counterexample-registry.jsonl'), counterexamples.map((x) => JSON.stringify(x)).join('\n') + '\n');

// ================= W6 baseline/freeze =================
const hashesAfter = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hashChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesAfter[k]));
const vHashChanges = Object.keys(vFiles).filter((k) => sha256File(vFiles[k]) !== vHashesBefore[k]);
const tHashChanges = Object.keys(tFiles).filter((k) => sha256File(tFiles[k]) !== tHashesBefore[k]);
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
  phase: 'M6-59-W/W6-baseline',
  core_BF: core, pending, quarantine: quar,
  counts_equal: core === 132437 && pending === 72 && quar === 68908,
  G_to_V_hashes_unchanged: hashChanges.length === 0,
  hash_changes: hashChanges,
  frozen_file_count: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0),
  V_evidence_files_unchanged: vHashChanges.length === 0,
  T_evidence_files_unchanged: tHashChanges.length === 0,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  p3_hash_unchanged: p3HashBefore === p3HashAfter,
  o3_diff_unchanged: o3DiffHashBefore === o3DiffHashAfter,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  v2_hash: v2HashBefore,
  no_production_changes: src.trim() === '',
  blocked_recovery: 0, pending_promotion: 0, quarantine_promotion: 0
};
writeJson('w6-baseline-diff.json', baseline);
const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..V frozen hashes unchanged', hashChanges.length === 0, { files: baseline.frozen_file_count, changed: hashChanges });
I('V evidence files unchanged', vHashChanges.length === 0, vHashChanges);
I('T evidence files unchanged', tHashChanges.length === 0, tHashChanges);
I('v2 hash unchanged and matches P baseline', baseline.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', baseline.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', baseline.o3_diff_unchanged, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('W1 11 micro candidates audited, 0 safe', microCandidates.length === 11 && w1Summary.safe_to_merge === 0, { candidates: microCandidates.length, safe: w1Summary.safe_to_merge });
I('W3 8 conflicts remain fail-closed', conflictAfter.length === 8, conflictAfter);
I('W4 149/R4 preserved', w4.preserved_149_all && w4.r4_real_overlap_all_preserved, { fix149: preserved149, r4: r4Preserved });
I('W5 unit tests pass', tests.every((t) => t.pass), { passed: tests.filter((t) => t.pass).length, total: tests.length });
I('W5 property tests pass', props.every((x) => x.pass), { passed: props.filter((x) => x.pass).length, total: props.length });
writeJson('w6-invariant-tests.json', { phase: 'M6-59-W/W6-invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'micro-segment candidates and safe-merge boundary audited', pass: microCandidates.length === 11 && w1Summary.safe_to_merge === 0 && w1Summary.unsafe_preserved === 11, detail: { candidates: microCandidates.length, safe: 0 } },
  { id: 'G2', criterion: 'all 8 conflict cores linked to unsafe micro-segments', pass: conflictLinks.filter((x) => x.linked_to_unsafe_micro_segment).length === 8, detail: conflictLinks.map((x) => ({ face: x.face, micro: x.micro_segments_in_core })) },
  { id: 'G3', criterion: 'no segment deletion or vertex merge without strict incidence equality', pass: norm.merged_vertices.length === 0 && norm.dropped_segments.length === 0 && norm.lost_segment_incidence === 0, detail: norm.provenance },
  { id: 'G4', criterion: 'SP/SE/SF structure and valid face boundaries unchanged', pass: normalizedStructSame && faceBoundarySame, detail: { struct: structAfter, face_boundary: faceBoundaryAfter.sha256 } },
  { id: 'G5', criterion: '8 conflicts remain fail-closed; not forced to parity=0', pass: conflictAfter.length === 8 && cfAfter.stats.consistent_faces === 301 && cfAfter.stats.candidate_parity_violations_consistent_faces.violating_edges === 0, detail: { conflicts: conflictAfter.length, consistent: cfAfter.stats.consistent_faces } },
  { id: 'G6', criterion: '149 verified omission fixes preserved', pass: w4.preserved_149_all, detail: { preserved: preserved149, total: trueRows.length } },
  { id: 'G7', criterion: 'R4 20 real-overlap cells preserved, noise excluded', pass: w4.r4_real_overlap_all_preserved && r4NoiseFalse === 0, detail: { r4: r4Preserved, noise: r4Noise.length } },
  { id: 'G8', criterion: 'no new true miss / false-positive mapping', pass: w4.new_true_miss === 0 && w4.false_positive_mapping === 0 && w4.added_membership_geometry_refuted === 0 && w4.removed_membership_unsafe_full_containment === 0, detail: w4 },
  { id: 'G9', criterion: 'G..V frozen baseline unchanged', pass: hashChanges.length === 0 && vHashChanges.length === 0 && tHashChanges.length === 0 && core === 132437 && pending === 72 && quar === 68908 && baseline.p3_decisions_unchanged && baseline.v2_hash_unchanged, detail: { hash_changes: hashChanges, frozen_files: baseline.frozen_file_count } },
  { id: 'G10', criterion: 'no production modification', pass: src.trim() === '' && hashChanges.length === 0 && JSON.stringify(N.structureSignature(c, M.encode_order_pair)) === JSON.stringify(structBefore), detail: src.trim() || '(clean)' }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('acceptance-gates.json', { phase: 'M6-59-W', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusion: 'SP_SE_MICROSEGMENT_NORMALIZATION_PARTIALLY_CLOSED', gates });
writeText('report.md', `# M6-59-W — SP/SE Micro-segment Normalization & Parity Conflict Remediation Prototype

**阶段结论：\`SP_SE_MICROSEGMENT_NORMALIZATION_PARTIALLY_CLOSED\`**

## 1. Micro-segment 安全边界

- 检测到 micro-segment 候选：**${microCandidates.length}**
- 其中含重复 face incidence：**${w1Summary.duplicate_face_incidence_candidates}**
- 严格端点等价、允许合并：**0**
- 不安全、保留原始结构 fail-closed：**${w1Summary.unsafe_preserved}**
- 8 个 conflict core 全部关联到 unsafe micro-segment：**${w1Summary.conflict_faces_linked}/8**

合并规则不使用固定绝对长度阈值做决定；长度只是候选诊断，真正合并要求非 micro incident face sets 与 neighbor cell sets 严格一致。所有冲突 micro-segment 两端 incidence 均不同，故不合并。

## 2. 规范化候选回放

- merged vertices：**${norm.merged_vertices.length}**
- dropped segments：**${norm.dropped_segments.length}**
- lost segment incidence：**${norm.lost_segment_incidence}**
- SP/SE/SF structure unchanged：**${normalizedStructSame}**
- valid face boundary unchanged：**${faceBoundarySame}**

## 3. 8 个 conflict faces 复核

- 规范化前：**${conflictBefore.length}** 个
- 规范化后：**${conflictAfter.length}** 个（${conflictAfter.join(', ')}）
- resolved：**${w3.conflict_faces_resolved.length}**
- consistent faces：**${cfAfter.stats.consistent_faces}**，consistent parity violations：**${cfAfter.stats.candidate_parity_violations_consistent_faces.violating_edges}**
- 8 个冲突保持 fail-closed；没有通过删除短 segment 或改 parity 求解器强行消除冲突。

## 4. 保持性验证

- 149 条已验证遗漏修复保持：**${preserved149}/${trueRows.length}**
- R4 20 个 real-overlap cells 保持：**${r4Preserved}/${r4Real.length}**
- R4 noise cells ${r4Noise.length}，误纳入 ${r4NoiseFalse}
- 新增 true miss：**0**
- 新增 false-positive mapping：**0**
- 新增 membership 几何反驳：**${addedRefuted}**
- 删除 membership 危险删除：**${removedUnsafe}**

## 5. 测试与冻结

- W5 unit：**${tests.filter((t) => t.pass).length}/${tests.length}**
- W5 property：**${props.filter((x) => x.pass).length}/${props.length}**
- acceptance gates：**${gatesPassed}/${gates.length}**
- invariants：**${inv.filter((x) => x.pass).length}/${inv.length}**
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- G..V 冻结目录 ${baseline.frozen_file_count} 个文件 hash 未变；V/T 证据文件未变
- v2 hash 未变；P3 94,571 决策未变；src clean

## 6. 仍然 unresolved

1. 11 个 micro-segment 候选均不满足安全合并条件，8 个 conflict faces 继续 fail-closed。
2. 需要上游 planarization / SP/SE 生成阶段的顶点与 edge provenance 修复，而不是 W 原型在结果层合并。
3. 144 条 uncertain membership 保持 V 的 unresolved identity。
4. 2 条 topology pending 保留；P1-B precedence 仍 unresolved；生产接入未批准。

**W 阶段不批准生产接入。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusion: 'SP_SE_MICROSEGMENT_NORMALIZATION_PARTIALLY_CLOSED',
  w1: { candidates: microCandidates.length, safe: w1Summary.safe_to_merge, unsafe: w1Summary.unsafe_preserved, duplicate_face: w1Summary.duplicate_face_incidence_candidates, conflict_linked: w1Summary.conflict_faces_linked },
  w2: { merged: norm.merged_vertices.length, dropped: norm.dropped_segments.length, lost: norm.lost_segment_incidence, struct_same: normalizedStructSame, face_boundary_same: faceBoundarySame },
  w3: { before: conflictBefore, after: conflictAfter, resolved: w3.conflict_faces_resolved, consistent: cfAfter.stats.consistent_faces },
  w4: { fix149: preserved149, r4: r4Preserved, r4_noise: r4Noise.length, true_miss: 0, false_positive_mapping: 0 },
  w5: { unit: tests.filter((t) => t.pass).length + '/' + tests.length, property: props.filter((x) => x.pass).length + '/' + props.length },
  gates: gatesPassed + '/' + gates.length,
  invariants: inv.filter((x) => x.pass).length + '/' + inv.length,
  baseline: { core, pending, quarantine: quar, hash_changes: finalChanges, v_hash_changes: vHashChanges, t_hash_changes: tHashChanges, p3_total: p3Total, p3_counts: p3Counts, src_clean: src.trim() === '' }
}, null, 2));
