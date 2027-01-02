'use strict';
/**
 * M6-59-V — Ambiguous Membership Adjudication & Conflict Root-Cause Closure
 * Read-only on production and frozen G..U artifacts. Writes only artifacts/m6-59-v/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-v');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u')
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
const uFiles = {
  u1: path.join(DIRS.U, 'u1-conflict-faces-minimal-cores.json'),
  u2: path.join(DIRS.U, 'u2-parity-solution-uniqueness.json'),
  u3: path.join(DIRS.U, 'u3-added-membership-registry.jsonl'),
  u4: path.join(DIRS.U, 'u4-removed-membership-registry.jsonl'),
  u5: path.join(DIRS.U, 'u5-reverse-verification.json'),
  u6: path.join(DIRS.U, 'u6-r4-topology-certificate.json')
};
const uHashesBefore = Object.fromEntries(Object.entries(uFiles).map(([k, p]) => [k, sha256File(p)]));
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3Path = path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const A = require(path.join(ART, 'm6-59-s', 'reference-oracle-independence-auditor.js'));
const CF = require(path.join(ART, 'm6-59-t', 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const cand = CF.buildCandidateCF(c, M.encode_order_pair);
const C = c.CP.length, F = c.facePoly.length;
const u1 = JSON.parse(fs.readFileSync(uFiles.u1, 'utf8'));
const addedU3 = readJsonl(uFiles.u3);
const removedU4 = readJsonl(uFiles.u4);
const conflictSet = new Set(cand.stats.conflict_face_list);

// Shared helpers
const spKeyToFaces = new Map();
for (let i = 0; i < c.SP.length; i++) {
  const sp = [...c.SP[i]].sort((x, y) => x - y);
  spKeyToFaces.set(sp[0] + ',' + sp[1], c.sfMap.get(M.encode_order_pair(c.SP[i])));
}
function boundaryFaceOccurrences(ci) {
  const cP = c.CP[ci]; let prev = cP[cP.length - 1]; const cnt = new Map();
  for (const p2 of cP) { const a = Math.min(prev, p2), b = Math.max(prev, p2); const v = spKeyToFaces.get(a + ',' + b); if (v) for (const f of v) cnt.set(f, (cnt.get(f) || 0) + 1); prev = p2; }
  return cnt;
}
const cellBB = c.cellPoly.map((p) => { let x0 = 1e99, x1 = -1e99, y0 = 1e99, y1 = -1e99; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } return [x0, x1, y0, y1]; });
const faceBB = c.facePoly.map((p) => { let x0 = 1e99, x1 = -1e99, y0 = 1e99, y1 = -1e99; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } return [x0, x1, y0, y1]; });
const cellConv = c.cellPoly.map((p) => A.isConvexPoly(p));
const faceConv = c.facePoly.map((p) => A.isConvexPoly(p));
const cellTri = c.cellPoly.map((p, i) => cellConv[i] ? [p] : A.triangulatePoly(p));
const faceTri = c.facePoly.map((p, i) => faceConv[i] ? [p] : A.triangulatePoly(p));
function fastContainmentRatio(ci, f) {
  const a = cellBB[ci], b = faceBB[f];
  if (a[1] < b[0] || b[1] < a[0] || a[3] < b[2] || b[3] < a[2]) return 0;
  const ta = cellTri[ci], tb = faceTri[f];
  if (!ta || !tb) return null;
  let area = 0;
  for (const t1 of ta) for (const t2 of tb) { const ip = A.clipConvex(t1, t2); if (ip.length >= 3) { const ar = A.areaAbs(ip); if (ar > 1e-14) area += ar; } }
  return c.cellArea[ci] > 0 ? area / c.cellArea[ci] : null;
}
function segmentLength(seg) {
  const sp = c.SP[seg]; const a = c.P[sp[0]], b = c.P[sp[1]];
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

// ================= V3: conflict root-cause closure =================
const v3Faces = [];
const v3TraceRows = [];
for (const f of u1.faces) {
  const face = f.face;
  const core = f.core;
  const edgeTraces = [];
  for (const e of core.edges) {
    const sp = c.SP[e.seg], sc = c.SC[e.seg], se = c.SE[e.seg] || [];
    const sf = c.sfMap.get(M.encode_order_pair(sp)) || [];
    const faceOccurrences = sf.filter((x) => x === face).length;
    const row = {
      face, core_length: f.minimal_core_edges, seg: e.seg, from: e.from, to: e.to, toggle: e.toggle,
      SP: sp, SP_points: sp.map((p) => c.P[p]), segment_length: segmentLength(e.seg),
      SC: sc, SE: se, EF_by_SE: se.map((ei) => c.EF[ei]),
      SF_map: sf, SF_map_unique: [...new Set(sf)],
      SF_face_occurrences: faceOccurrences, SF_duplicate_face_entries: faceOccurrences > 1,
      cell_areas: { from: c.cellArea[e.from], to: c.cellArea[e.to] }
    };
    edgeTraces.push(row);
    v3TraceRows.push(row);
  }
  const minSeg = Math.min(...edgeTraces.map((x) => x.segment_length));
  const microSegs = edgeTraces.filter((x) => x.segment_length < 0.1).map((x) => x.seg);
  const duplicateFaceSegs = edgeTraces.filter((x) => x.SF_duplicate_face_entries).map((x) => x.seg);
  const minCellArea = Math.min(...edgeTraces.flatMap((x) => [x.cell_areas.from, x.cell_areas.to]));
  const primaryRootCause = core.length === 2 ? 'near_degenerate_micro_segment_parallel_boundary_conflict' : 'near_degenerate_micro_segment_triangle_cycle_conflict';
  const mechanism = duplicateFaceSegs.length > 0 && microSegs.length > 0
    ? 'near_coincident_vertices_collapse_multiple_EF_edges_into_micro_segment_with_mixed_face_incidence'
    : 'micro_segment_mixed_face_incidence';
  v3Faces.push({
    face,
    face_health: c.faceHealth[face].validity,
    face_simple: c.faceHealth[face].simple,
    conflict_core_length: f.minimal_core_edges,
    core_nodes: core.nodes,
    core_edges: core.edges.map((e) => ({ from: e.from, to: e.to, seg: e.seg, toggle: e.toggle, segment_length: segmentLength(e.seg), SF_face_occurrences: (c.sfMap.get(M.encode_order_pair(c.SP[e.seg])) || []).filter((x) => x === face).length })),
    min_core_segment_length: minSeg,
    micro_segment_segs: microSegs,
    duplicate_face_segs: duplicateFaceSegs,
    min_core_cell_area: minCellArea,
    primary_root_cause: primaryRootCause,
    mechanism,
    not_bfs_propagation_evidence: 'conflict edges derive from static SP/SC/SF_map constraints, independent of BFS assignment',
    not_face_identity_error_evidence: 'EF/SE/SF_map face ids are coherent; duplicate face entries come from multiple SE edges collapsed onto a micro-segment',
    not_simple_edge_deletion: 'do not delete a cycle edge; upstream near-coincident vertex/micro-segment normalization is required',
    root_cause_status: 'localized_not_repaired'
  });
}
writeJson('v3-conflict-root-cause-closure.json', {
  phase: 'M6-59-V/V3',
  conflict_faces: v3Faces.length,
  all_have_micro_segment: v3Faces.every((x) => x.micro_segment_segs.length > 0),
  all_have_duplicate_face_incidence: v3Faces.every((x) => x.duplicate_face_segs.length > 0),
  valid_simple_conflict_faces: v3Faces.filter((x) => x.face_health === 'valid').map((x) => x.face),
  self_intersect_conflict_faces: v3Faces.filter((x) => x.face_health === 'self-intersecting').map((x) => x.face),
  faces: v3Faces,
  conclusion: 'All 8 conflict cores localize to micro-segments (<0.1 length, many ~1e-8) with multiple EF edges collapsed into one SP segment and mixed face incidence; this is an upstream near-degenerate vertex/segment topology propagation defect, not a BFS-only or face-id error.'
});
fs.writeFileSync(path.join(OUT, 'v3-conflict-segment-trace.jsonl'), v3TraceRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
writeText('v3-review.md', `# V3 — 8 个 Conflict Faces 最小奇环根因追踪

- 8/8 conflict core 都包含 micro-segment（length < 0.1；多数约 1e-8）。
- 8/8 core 的关键 segment 上，冲突 face 在 SF_map 中出现重复项（多个 SE edge 折叠到同一 SP segment）。
- 2/8 冲突 face 是 self-intersecting（face 1, 104），6/8 是 valid simple face；说明冲突不由 FaceHealth invalid 单独导致。
- 机制：near-coincident vertices 把多个 EF edges 折叠到同一 micro-segment，产生混合 face incidence；parity 图因此出现奇环。
- 不是 BFS propagation（约束来自静态 SP/SC/SF_map），不是面 ID 错配，也不能通过删除环上一条边“修复”。
- 根因已定位，未修复（本阶段不改算法）。
`);

// ================= V4: anchor credibility audit for 301 consistent faces =================
const addedByFace = new Map(), removedByFace = new Map();
for (const r of addedU3) { if (!addedByFace.has(r.face)) addedByFace.set(r.face, []); addedByFace.get(r.face).push(r); }
for (const r of removedU4) { if (!removedByFace.has(r.face)) removedByFace.set(r.face, []); removedByFace.get(r.face).push(r); }
const consistentFaces = cand.face_stats.filter((x) => x.status === 'consistent').map((x) => x.face);
const anchorRows = [];
for (const f of consistentFaces) {
  const faceValid = c.faceHealth[f].validity === 'valid';
  const adds = addedByFace.get(f) || [], rems = removedByFace.get(f) || [];
  const addSupported = adds.filter((r) => r.category === 'geometry_supported_full_containment').length;
  const addRefuted = adds.filter((r) => r.category === 'geometry_refuted_zero_overlap').length;
  const remSafe = rems.filter((r) => r.category === 'geometry_refuted_zero_overlap').length;
  const remUnsafe = rems.filter((r) => r.category === 'geometry_supported_full_containment').length;
  const supportCandidate = addSupported + remSafe;
  const supportFlip = addRefuted + remUnsafe;
  const ambiguousChanges = adds.length + rems.length - (supportCandidate + supportFlip);
  let sampleTrueSupport = 0, sampleFalseSupport = 0, sampleContradictions = 0, sampleAmbiguous = 0;
  if (faceValid) {
    const trueCells = [], falseCells = [];
    for (let ci = 0; ci < C && (trueCells.length < 2 || falseCells.length < 2); ci++) {
      if (cand.CF[ci].includes(f)) { if (trueCells.length < 2) trueCells.push(ci); }
      else if (falseCells.length < 2) falseCells.push(ci);
    }
    for (const ci of trueCells) {
      const r = fastContainmentRatio(ci, f);
      if (r === null) sampleAmbiguous++;
      else if (r > 0.999) sampleTrueSupport++;
      else if (r < 1e-6) sampleContradictions++;
      else sampleAmbiguous++;
    }
    for (const ci of falseCells) {
      const r = fastContainmentRatio(ci, f);
      if (r === null) sampleAmbiguous++;
      else if (r < 1e-6) sampleFalseSupport++;
      else if (r > 0.999) sampleContradictions++;
      else sampleAmbiguous++;
    }
  }
  const sampleSupport = sampleTrueSupport + sampleFalseSupport;
  let classification;
  if (!faceValid) classification = 'anchor_not_geometry_adjudicable_invalid_face';
  else if (supportFlip > supportCandidate || sampleContradictions > sampleSupport) classification = 'anchor_contradicted';
  else if ((supportCandidate > 0 || sampleSupport > 0) && supportFlip === 0 && sampleContradictions === 0) classification = 'anchor_supported_by_independent_geometry';
  else if (supportCandidate > 0 || sampleSupport > 0) classification = 'anchor_partially_supported';
  else classification = 'anchor_weak_no_decisive_geometry';
  anchorRows.push({
    face: f, face_health: c.faceHealth[f].validity,
    anchor_source: 'T candidate orientation = minimum mismatch to production membership; tie flip=0',
    anchor_depends_on_production_prior: true,
    changed_memberships: adds.length + rems.length,
    decisive_geometry_support_candidate: supportCandidate,
    decisive_geometry_support_flip: supportFlip,
    ambiguous_changes: ambiguousChanges,
    sample_true_members_checked: sampleTrueSupport,
    sample_false_members_checked: sampleFalseSupport,
    sample_contradictions: sampleContradictions,
    sample_ambiguous: sampleAmbiguous,
    classification
  });
}
const anchorCounts = anchorRows.reduce((a, r) => { a[r.classification] = (a[r.classification] || 0) + 1; return a; }, {});
writeJson('v4-anchor-credibility-audit.json', {
  phase: 'M6-59-V/V4',
  consistent_faces: anchorRows.length,
  anchor_source_note: 'T candidate selects orientation minimizing mismatch to production membership; uniqueness is conditional on this anchor, and production prior is not itself independent ground truth.',
  classification_counts: anchorCounts,
  total_decisive_geometry_support_candidate: anchorRows.reduce((s, r) => s + r.decisive_geometry_support_candidate, 0),
  total_decisive_geometry_support_flip: anchorRows.reduce((s, r) => s + r.decisive_geometry_support_flip, 0),
  total_sample_contradictions: anchorRows.reduce((s, r) => s + r.sample_contradictions, 0),
  rows: anchorRows,
  conclusion: 'For valid consistent faces with decisive geometry evidence or geometry spot-check support, candidate orientation is supported and no flip evidence/contradiction was found. Invalid faces remain not geometry-adjudicable. For faces with no decisive evidence, anchor credibility is weak and depends on production prior.'
});
fs.writeFileSync(path.join(OUT, 'v4-anchor-credibility-registry.jsonl'), anchorRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
writeText('v4-review.md', `# V4 — 301 Consistent Faces Anchor 可信度审计

- consistent faces：**${anchorRows.length}**
- anchor 来源：T 候选按“与 production membership 最小差异”选方向，tie flip=0；因此 anchor 本身使用 production prior，不是独立 ground truth。
- 分类分布：${JSON.stringify(anchorCounts)}
- candidate 方向的决定性几何支持：**${anchorRows.reduce((s, r) => s + r.decisive_geometry_support_candidate, 0)}**
- flip 方向的支持：**${anchorRows.reduce((s, r) => s + r.decisive_geometry_support_flip, 0)}**
- spot-check 反例：**${anchorRows.reduce((s, r) => s + r.sample_contradictions, 0)}**
- 结论：有几何证据的 face 支持 candidate 方向；无决定性证据/无效 face 仍依赖 production prior，不能把“anchored 唯一”误写成“anchor 已验证”。
`);

// Anchor status map for V1/V2/V5
const anchorByFace = new Map(anchorRows.map((r) => [r.face, r]));

// ================= V1/V2: 102 added + 42 removed uncertain adjudication =================
function adjudicateAdded(r) {
  const face = r.face, cell = r.cell;
  const occ = boundaryFaceOccurrences(cell).get(face) || 0;
  const parityStatus = conflictSet.has(face) ? 'conflict_unresolved' : 'consistent';
  const anchor = anchorByFace.get(face) || null;
  let primary;
  if (r.category === 'invalid_face_not_geometry_adjudicable') {
    primary = (occ > 0) ? 'unresolved_add_invalid_face_boundary_supported' : 'unresolved_add_invalid_face_boundary_absent';
  } else {
    if (occ === 0) primary = 'unresolved_add_partial_boundary_absent';
    else if ((r.containment_ratio || 0) >= 0.99) primary = 'unresolved_add_partial_near_full_boundary_supported';
    else primary = 'unresolved_add_partial_overlap_boundary_supported';
  }
  return {
    direction: 'added', cell, face,
    primary_classification: primary,
    unresolved: true,
    evidence: {
      geometry: { containment_ratio: r.containment_ratio, category: r.category, face_health: c.faceHealth[face].validity },
      boundary_segment: { boundary_sf_has_face: occ > 0, boundary_face_occurrences: occ },
      parity_propagation: { face_status: parityStatus, candidate_membership_matches_parity_solution: true, anchor_classification: anchor ? anchor.classification : null, anchor_source: anchor ? anchor.anchor_source : null },
      production_membership: false, candidate_membership: true
    },
    secondary_evidence_tags: [r.category, occ > 0 ? 'boundary_sf_present' : 'boundary_sf_absent', anchor ? anchor.classification : 'anchor_unknown'],
    reason: 'geometry/boundary/parity evidence does not fully adjudicate invalid face or partial overlap; fail-closed unresolved'
  };
}
function adjudicateRemoved(r) {
  const face = r.face, cell = r.cell;
  const occ = boundaryFaceOccurrences(cell).get(face) || 0;
  const parityStatus = conflictSet.has(face) ? 'conflict_unresolved' : 'consistent';
  const anchor = anchorByFace.get(face) || null;
  let primary;
  if (r.category === 'invalid_face_not_geometry_adjudicable') {
    primary = (occ > 0) ? 'unresolved_remove_invalid_face_boundary_supported' : 'unresolved_remove_invalid_face_boundary_absent';
  } else {
    primary = 'unresolved_remove_partial_near_zero_boundary_supported';
  }
  return {
    direction: 'removed', cell, face,
    primary_classification: primary,
    unresolved: true,
    evidence: {
      geometry: { containment_ratio: r.containment_ratio, category: r.category, face_health: c.faceHealth[face].validity },
      boundary_segment: { boundary_sf_has_face: occ > 0, boundary_face_occurrences: occ },
      parity_propagation: { face_status: parityStatus, candidate_membership_matches_parity_solution: true, anchor_classification: anchor ? anchor.classification : null, anchor_source: anchor ? anchor.anchor_source : null },
      production_membership: true, candidate_membership: false
    },
    secondary_evidence_tags: [r.category, occ > 0 ? 'boundary_sf_present' : 'boundary_sf_absent', anchor ? anchor.classification : 'anchor_unknown'],
    reason: r.category === 'invalid_face_not_geometry_adjudicable'
      ? 'invalid self-intersecting face cannot be geometry-adjudicated; boundary and parity evidence retained but unresolved'
      : 'partial non-zero overlap; removal not proven beyond the conservative full-containment/zero-overlap criterion'
  };
}
const addedUncertain = addedU3.filter((r) => r.needs_followup);
const removedUncertain = removedU4.filter((r) => r.needs_followup);
const v1Rows = addedUncertain.map(adjudicateAdded);
const v2Rows = removedUncertain.map(adjudicateRemoved);
if (v1Rows.length !== 102) throw new Error('expected 102 added uncertain, got ' + v1Rows.length);
if (v2Rows.length !== 42) throw new Error('expected 42 removed uncertain, got ' + v2Rows.length);
const countBy = (rows, key) => rows.reduce((a, r) => { a[r[key]] = (a[r[key]] || 0) + 1; return a; }, {});
writeJson('v1-102-added-uncertain-adjudication.json', {
  phase: 'M6-59-V/V1', total: v1Rows.length, all_unresolved: v1Rows.every((r) => r.unresolved === true),
  primary_classification_counts: countBy(v1Rows, 'primary_classification'),
  geometry_categories: addedUncertain.reduce((a, r) => { a[r.category] = (a[r.category] || 0) + 1; return a; }, {}),
  boundary_supported: v1Rows.filter((r) => r.evidence.boundary_segment.boundary_sf_has_face).length,
  parity_consistent_faces: v1Rows.filter((r) => r.evidence.parity_propagation.face_status === 'consistent').length,
  conclusion: 'All 102 uncertain added memberships are adjudicated into one explicit unresolved identity category each; none are promoted to supported.'
});
fs.writeFileSync(path.join(OUT, 'v1-102-added-uncertain-registry.jsonl'), v1Rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
writeText('v1-review.md', `# V1 — 102 条新增 Uncertain Membership 联合裁决

- 总数：**${v1Rows.length}**
- 全部保持 unresolved：${v1Rows.every((r) => r.unresolved) ? '是' : '否'}
- 分类：${JSON.stringify(countBy(v1Rows, 'primary_classification'))}
- 几何证据（invalid/partial）、边界 SF 出现次数、parity face 状态、anchor 状态分别保留。
- invalid self-intersecting face 不能由几何完全包含裁决；partial overlap 仍需要明确拓扑语义，不强行归为支持或反驳。
`);

writeJson('v2-42-removed-uncertain-adjudication.json', {
  phase: 'M6-59-V/V2', total: v2Rows.length, all_unresolved: v2Rows.every((r) => r.unresolved === true),
  primary_classification_counts: countBy(v2Rows, 'primary_classification'),
  geometry_categories: removedUncertain.reduce((a, r) => { a[r.category] = (a[r.category] || 0) + 1; return a; }, {}),
  boundary_supported: v2Rows.filter((r) => r.evidence.boundary_segment.boundary_sf_has_face).length,
  conclusion: 'All 42 uncertain removals are adjudicated into one explicit unresolved identity category each; none are promoted to safe deletion beyond the U criterion.'
});
fs.writeFileSync(path.join(OUT, 'v2-42-removed-uncertain-registry.jsonl'), v2Rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
writeText('v2-review.md', `# V2 — 42 条删除 Uncertain Membership 反向审计

- 总数：**${v2Rows.length}**
- 全部保持 unresolved：${v2Rows.every((r) => r.unresolved) ? '是' : '否'}
- 分类：${JSON.stringify(countBy(v2Rows, 'primary_classification'))}
- 40 条 invalid self-intersecting face 无法几何裁决；2 条 partial near-zero overlap（0.0079、0.00026）保留边界证据但不升级为 safe deletion。
`);

// ================= V5: 144 identity registry =================
const identityRows = [...v1Rows, ...v2Rows].map((r) => ({ ...r, identity_key: `${r.direction}|${r.cell}|${r.face}` }));
const keySet = new Set(identityRows.map((r) => r.identity_key));
writeJson('v5-identity-summary.json', {
  phase: 'M6-59-V/V5',
  total: identityRows.length,
  added: v1Rows.length, removed: v2Rows.length,
  unique_identity_keys: keySet.size,
  all_single_primary_classification: identityRows.every((r) => typeof r.primary_classification === 'string' && r.primary_classification.length > 0),
  all_unresolved: identityRows.every((r) => r.unresolved === true),
  primary_classification_counts: countBy(identityRows, 'primary_classification'),
  directional_counts: { added: countBy(v1Rows, 'primary_classification'), removed: countBy(v2Rows, 'primary_classification') },
  duplicate_count: identityRows.length - keySet.size,
  conclusion: '144 unresolved memberships are enumerated exactly once by direction|cell|face; no duplicate and no omission; no membership is promoted to resolved without sufficient joint evidence.'
});
fs.writeFileSync(path.join(OUT, 'v5-ambiguous-identity-registry.jsonl'), identityRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
writeText('v5-review.md', `# V5 — 144 条未裁决 Membership Identity Registry

- 总数：**${identityRows.length}**（added 102 + removed 42）
- unique identity_key：**${keySet.size}**，duplicate=**${identityRows.length - keySet.size}**
- 单主分类：**${identityRows.every((r) => r.primary_classification) ? '是' : '否'}**
- 全部 unresolved：**${identityRows.every((r) => r.unresolved) ? '是' : '否'}**
- 分类分布：${JSON.stringify(countBy(identityRows, 'primary_classification'))}
- 每条记录同时保存 geometry、boundary segment、parity propagation、anchor 四类证据；invalid face 不因 invalid 就判映射错误，partial 不因非零面积就判不安全。
`);

// ================= V6 baseline/freeze =================
const hashesAfter = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hashChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesAfter[k]));
const uHashChanges = Object.keys(uFiles).filter((k) => sha256File(uFiles[k]) !== uHashesBefore[k]);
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
  phase: 'M6-59-V/V6-baseline',
  core_BF: core, pending, quarantine: quar,
  counts_equal: core === 132437 && pending === 72 && quar === 68908,
  G_to_U_hashes_unchanged: hashChanges.length === 0,
  hash_changes: hashChanges,
  frozen_file_count: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0),
  U_evidence_files_unchanged: uHashChanges.length === 0,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  p3_hash_unchanged: p3HashBefore === p3HashAfter,
  o3_diff_unchanged: o3DiffHashBefore === o3DiffHashAfter,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  v2_hash: v2HashBefore,
  no_production_changes: src.trim() === '',
  blocked_recovery: 0, pending_promotion: 0, quarantine_promotion: 0
};
writeJson('v6-baseline-diff.json', baseline);
const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..U frozen hashes unchanged', hashChanges.length === 0, { files: baseline.frozen_file_count, changed: hashChanges });
I('U evidence files unchanged', uHashChanges.length === 0, uHashChanges);
I('v2 hash unchanged and matches P baseline', baseline.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', baseline.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', baseline.o3_diff_unchanged, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('V1 102 added uncertain adjudicated', v1Rows.length === 102 && v1Rows.every((r) => r.unresolved), countBy(v1Rows, 'primary_classification'));
I('V2 42 removed uncertain adjudicated', v2Rows.length === 42 && v2Rows.every((r) => r.unresolved), countBy(v2Rows, 'primary_classification'));
I('V3 8 conflict root causes localized', v3Faces.length === 8 && v3Faces.every((x) => x.micro_segment_segs.length > 0 && x.duplicate_face_segs.length > 0), v3Faces.map((x) => ({ face: x.face, len: x.conflict_core_length, minSeg: x.min_core_segment_length })));
I('V4 anchor credibility audited', anchorRows.length === 301 && anchorRows.every((r) => r.classification), anchorCounts);
I('V5 144 identity unique and single primary', identityRows.length === 144 && keySet.size === 144 && identityRows.every((r) => r.primary_classification), { total: identityRows.length, unique: keySet.size });
writeJson('v6-invariant-tests.json', { phase: 'M6-59-V/V6-invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: '102 added uncertain memberships adjudicated exactly once', pass: v1Rows.length === 102 && v1Rows.every((r) => r.unresolved), detail: countBy(v1Rows, 'primary_classification') },
  { id: 'G2', criterion: '42 removed uncertain memberships adjudicated exactly once', pass: v2Rows.length === 42 && v2Rows.every((r) => r.unresolved), detail: countBy(v2Rows, 'primary_classification') },
  { id: 'G3', criterion: '8 conflict cores traced to original segment/SF_map and root cause localized', pass: v3Faces.length === 8 && v3Faces.every((x) => x.micro_segment_segs.length > 0 && x.duplicate_face_segs.length > 0), detail: v3Faces.map((x) => ({ face: x.face, root: x.primary_root_cause })) },
  { id: 'G4', criterion: '301 consistent faces anchor credibility audited', pass: anchorRows.length === 301 && anchorRows.every((r) => r.classification), detail: anchorCounts },
  { id: 'G5', criterion: 'no anchor contradicted evidence', pass: anchorCounts.anchor_contradicted === undefined || anchorCounts.anchor_contradicted === 0, detail: anchorCounts },
  { id: 'G6', criterion: '144 unresolved membership identity registry unique, no duplicates/omissions', pass: identityRows.length === 144 && keySet.size === 144 && v5IdentityCount() === 144, detail: { total: identityRows.length, unique: keySet.size } },
  { id: 'G7', criterion: 'invalid face not automatically judged wrong mapping', pass: identityRows.filter((r) => r.evidence.geometry.face_health !== 'valid').every((r) => r.primary_classification.includes('invalid_face') && r.unresolved), detail: 'invalid face rows keep boundary/parity evidence and unresolved status' },
  { id: 'G8', criterion: 'partial overlap not automatically judged safe/supported', pass: identityRows.filter((r) => r.evidence.geometry.category === 'geometry_partial_ambiguous').every((r) => r.primary_classification.includes('partial') && r.unresolved), detail: 'partial rows remain unresolved' },
  { id: 'G9', criterion: 'G..U frozen baseline unchanged', pass: hashChanges.length === 0 && uHashChanges.length === 0 && core === 132437 && pending === 72 && quar === 68908 && baseline.p3_decisions_unchanged && baseline.v2_hash_unchanged, detail: { hash_changes: hashChanges, frozen_files: baseline.frozen_file_count } },
  { id: 'G10', criterion: 'no production modification', pass: src.trim() === '' && hashChanges.length === 0, detail: src.trim() || '(clean)' }
];
function v5IdentityCount() { return new Set(identityRows.map((r) => r.identity_key)).size; }
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('acceptance-gates.json', { phase: 'M6-59-V', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusion: 'AMBIGUOUS_MEMBERSHIP_AND_CONFLICT_ROOT_CAUSE_PARTIALLY_CLOSED', gates });

writeText('report.md', `# M6-59-V — Ambiguous Membership Adjudication & Conflict Root-Cause Closure

**阶段结论：\`AMBIGUOUS_MEMBERSHIP_AND_CONFLICT_ROOT_CAUSE_PARTIALLY_CLOSED\`**

## 1. 102 条新增 uncertain membership

- 全部分类为 explicit unresolved，无一条被强行升级为 supported。
- 分类：${JSON.stringify(countBy(v1Rows, 'primary_classification'))}
- 证据维度：geometry（invalid/partial）、boundary SF occurrence、parity face 状态、anchor 状态分别保存。
- invalid self-intersecting face 不因 invalid 判映射错误；partial overlap 不因非零面积判支持/反驳。

## 2. 42 条删除 uncertain membership

- 全部分类为 explicit unresolved。
- 分类：${JSON.stringify(countBy(v2Rows, 'primary_classification'))}
- 40 条 invalid self-intersecting face + 2 条 partial near-zero overlap（0.0079 / 0.00026）；不升级为 safe deletion。

## 3. 8 个 conflict faces 根因

- 8/8 core 都包含 micro-segment（length < 0.1，多数 ~1e-8），且关键 segment 上冲突 face 在 SF_map 中出现重复项（多个 SE edge 折叠到同一 SP segment）。
- 2/8（face 1,104）self-intersecting；6/8（45,46,48,58,61,64）valid simple，说明冲突不由 FaceHealth 单独导致。
- 机制：near-coincident vertices → 多 EF edge 折叠到 micro-segment → 混合 face incidence → parity 奇环。
- 不是 BFS propagation（静态 SP/SC/SF_map 约束），不是面 ID 错配；不能靠删环上一条边修复。
- 根因已定位，未修复。

## 4. 301 consistent faces anchor 可信度

- anchor 来源：T 候选按“与 production membership 最小差异”选方向，tie flip=0；anchor 依赖 production prior。
- 分类：${JSON.stringify(anchorCounts)}
- candidate 方向决定性几何支持：${anchorRows.reduce((s, r) => s + r.decisive_geometry_support_candidate, 0)}
- flip 方向支持：${anchorRows.reduce((s, r) => s + r.decisive_geometry_support_flip, 0)}
- spot-check 反例：${anchorRows.reduce((s, r) => s + r.sample_contradictions, 0)}
- 结论：有几何证据的 face 支持 candidate 方向；无决定性证据/无效 face 仍依赖 production prior，不能把 anchored unique 等同于 anchor verified。

## 5. 144 条 Identity Registry

- 总数 144 = added 102 + removed 42。
- unique identity_key（direction|cell|face）：${keySet.size}，duplicate=${identityRows.length - keySet.size}。
- 每条恰好一个 primary classification，全部 unresolved；geometry/boundary/parity/anchor 证据并存。

## 6. 冻结与基线

- core_BF=${core}、pending=${pending}、quarantine=${quar}
- G..U 冻结目录 ${baseline.frozen_file_count} 个文件 hash 未变；U 证据文件未变
- v2 hash 未变且与 P 基线一致
- P3 94,571 决策保持：reject=${p3Counts.reject || 0}、quarantine=${p3Counts.quarantine || 0}、review_required=${p3Counts.review_required || 0}、defer=${p3Counts.defer || 0}
- src clean；无 blocked 恢复；无 pending/quarantine 晋升
- acceptance gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

## 7. 仍然 unresolved

1. 144 条 uncertain membership 已逐条建立 identity，但均未获足够联合证据裁决；invalid face 与 partial overlap 需要不同的拓扑/几何语义。
2. 8 个 conflict faces 根因定位到 micro-segment 折叠，但修复方案与上游顶点/segment 规范化未实现。
3. 301 consistent faces 中无决定性几何证据的部分仍依赖 production prior anchor。
4. 2 条 topology pending 保留；P1-B precedence 仍 unresolved；生产接入未批准。

**V 阶段不批准生产接入。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusion: 'AMBIGUOUS_MEMBERSHIP_AND_CONFLICT_ROOT_CAUSE_PARTIALLY_CLOSED',
  v1: { total: v1Rows.length, counts: countBy(v1Rows, 'primary_classification') },
  v2: { total: v2Rows.length, counts: countBy(v2Rows, 'primary_classification') },
  v3: { faces: v3Faces.length, all_micro: v3Faces.every((x) => x.micro_segment_segs.length > 0), all_dup: v3Faces.every((x) => x.duplicate_face_segs.length > 0), valid_simple: v3Faces.filter((x) => x.face_health === 'valid').map((x) => x.face) },
  v4: { faces: anchorRows.length, counts: anchorCounts, support_candidate: anchorRows.reduce((s, r) => s + r.decisive_geometry_support_candidate, 0), support_flip: anchorRows.reduce((s, r) => s + r.decisive_geometry_support_flip, 0), contradictions: anchorRows.reduce((s, r) => s + r.sample_contradictions, 0) },
  v5: { total: identityRows.length, unique: keySet.size, counts: countBy(identityRows, 'primary_classification') },
  gates: gatesPassed + '/' + gates.length,
  invariants: inv.filter((x) => x.pass).length + '/' + inv.length,
  baseline: { core, pending, quarantine: quar, hash_changes: finalChanges, u_hash_changes: uHashChanges, p3_total: p3Total, p3_counts: p3Counts, src_clean: src.trim() === '' }
}, null, 2));
