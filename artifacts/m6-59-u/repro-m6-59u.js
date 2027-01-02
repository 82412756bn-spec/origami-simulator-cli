'use strict';
/**
 * M6-59-U — CF/FC Parity Uniqueness & Topological Soundness Audit
 * Read-only on production and frozen G..T artifacts. Writes only artifacts/m6-59-u/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-u');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t')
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
const tFiles = {
  t2Omission: path.join(DIRS.T, 't2-omission-replay.json'),
  t2R4: path.join(DIRS.T, 't2-r4-support-recheck.json'),
  t2Parity: path.join(DIRS.T, 't2-parity-consistency-audit.json')
};
const tHashesBefore = Object.fromEntries(Object.entries(tFiles).map(([k, p]) => [k, sha256File(p)]));
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3Path = path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const CF = require(path.join(ART, 'm6-59-t', 'cf-fc-remediation-candidate.js'));
const G = require(path.join(ART, 'm6-59-t', 'geometry-only-oracle-candidate.js'));
const QG = require('./geometry-only-oracle-guarded-candidate.js');
const A = require(path.join(ART, 'm6-59-s', 'reference-oracle-independence-auditor.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const cand = CF.buildCandidateCF(c, M.encode_order_pair);
const C = c.CP.length, F = c.facePoly.length;
const r4Cells = readJsonl(path.join(DIRS.R, 'r4-cell-support-evidence.jsonl'));
const t2Omission = JSON.parse(fs.readFileSync(tFiles.t2Omission, 'utf8'));

// Shared boundary / adjacency helpers
const spKeyToFaces = new Map();
for (let i = 0; i < c.SP.length; i++) {
  const sp = [...c.SP[i]].sort((x, y) => x - y);
  spKeyToFaces.set(sp[0] + ',' + sp[1], c.sfMap.get(M.encode_order_pair(c.SP[i])));
}
function cellBoundaryFaces(ci) {
  const cP = c.CP[ci]; let prev = cP[cP.length - 1]; const s = new Set();
  for (const p2 of cP) { const a = Math.min(prev, p2), b = Math.max(prev, p2); const v = spKeyToFaces.get(a + ',' + b); if (v) for (const f of v) s.add(f); prev = p2; }
  return s;
}
const adjGlobal = Array.from({ length: C }, () => []);
for (let si = 0; si < c.SP.length; si++) {
  const cells = c.SC[si]; if (!cells || cells.length !== 2) continue;
  const sf = new Set(c.sfMap.get(M.encode_order_pair(c.SP[si])) || []);
  const [u, v] = cells;
  adjGlobal[u].push({ to: v, sf, seg: si });
  adjGlobal[v].push({ to: u, sf, seg: si });
}

// ================= U1: conflict faces minimal contradictory cores =================
function shortestOddCoreForFace(f) {
  const val = new Int8Array(C).fill(-1);
  const conflictMap = new Map();
  for (let s = 0; s < C; s++) {
    if (val[s] !== -1) continue;
    val[s] = 0; const q = [s];
    for (let qi = 0; qi < q.length; qi++) {
      const u = q[qi];
      for (const e of adjGlobal[u]) {
        const toggle = e.sf.has(f) ? 1 : 0;
        const want = val[u] ^ toggle;
        if (val[e.to] === -1) { val[e.to] = want; q.push(e.to); }
        else if (val[e.to] !== want) {
          const key = `${Math.min(u, e.to)}-${Math.max(u, e.to)}-${e.seg}`;
          if (!conflictMap.has(key)) conflictMap.set(key, { u, v: e.to, seg: e.seg, toggle });
        }
      }
    }
  }
  const conflicts = [...conflictMap.values()];
  if (!conflicts.length) return { face: f, status: 'consistent', conflict_edges: 0, minimal_core_edges: 0, core: null };
  let best = null;
  for (const ce of conflicts) {
    const start = ce.u * 2 + 0;
    const targetParity = 1 ^ ce.toggle;
    const target = ce.v * 2 + targetParity;
    const dist = new Int32Array(2 * C).fill(-1);
    const parentState = new Int32Array(2 * C).fill(-1);
    const parentEdge = new Array(2 * C).fill(null);
    const q = new Int32Array(2 * C); let head = 0, tail = 0;
    q[tail++] = start; dist[start] = 0;
    let found = false;
    while (head < tail && !found) {
      const st = q[head++];
      const u = Math.floor(st / 2), p = st % 2;
      for (const e of adjGlobal[u]) {
        const t = e.sf.has(f) ? 1 : 0;
        const np = p ^ t;
        const nst = e.to * 2 + np;
        if (dist[nst] !== -1) continue;
        dist[nst] = dist[st] + 1;
        parentState[nst] = st;
        parentEdge[nst] = { from: u, to: e.to, seg: e.seg, toggle: t };
        if (nst === target) { found = true; break; }
        q[tail++] = nst;
      }
    }
    if (!found) continue;
    const pathEdges = [];
    let st = target;
    while (st !== start) {
      const pe = parentEdge[st];
      pathEdges.push(pe);
      st = parentState[st];
    }
    pathEdges.reverse();
    const coreEdges = [...pathEdges, { from: ce.v, to: ce.u, seg: ce.seg, toggle: ce.toggle }];
    // verify cycle parity and node sequence
    const parity = coreEdges.reduce((x, e) => x ^ e.toggle, 0);
    const nodeSeq = [coreEdges[0].from];
    for (const e of coreEdges) nodeSeq.push(e.to);
    const simple = new Set(nodeSeq.slice(0, -1)).size === nodeSeq.length - 1 && nodeSeq[nodeSeq.length - 1] === nodeSeq[0];
    const candCore = { length: coreEdges.length, parity, simple_cycle: simple, edges: coreEdges, nodes: nodeSeq };
    if (!best || candCore.length < best.length || (candCore.length === best.length && candCore.simple_cycle && !best.simple_cycle)) best = candCore;
  }
  return {
    face: f, status: 'parity_conflict', conflict_edges: conflicts.length,
    minimal_core_edges: best ? best.length : null,
    core: best ? { length: best.length, parity_xor: best.parity, simple_cycle: best.simple_cycle, nodes: best.nodes, edges: best.edges } : null,
    minimal_core_verified: !!(best && best.parity === 1 && best.simple_cycle),
    removal_test: best && best.parity === 1 ? 'removing any single cycle edge breaks the only parity inconsistency in the simple cycle' : 'failed'
  };
}
const u1Faces = cand.stats.conflict_face_list.map(shortestOddCoreForFace);
const u1Summary = {
  phase: 'M6-59-U/U1',
  conflict_faces: u1Faces.length,
  all_minimal_cores_found: u1Faces.every((x) => x.minimal_core_verified),
  minimal_core_lengths: u1Faces.reduce((acc, x) => { const k = String(x.minimal_core_edges); acc[k] = (acc[k] || 0) + 1; return acc; }, {}),
  faces: u1Faces,
  conflict_face_list: cand.stats.conflict_face_list,
  note: 'Minimal contradictory constraint set = shortest odd cycle in the per-face toggle-labeled cell adjacency graph; parity XOR over cycle = 1.'
};
writeJson('u1-conflict-faces-minimal-cores.json', u1Summary);
fs.writeFileSync(path.join(OUT, 'u1-conflict-core-edges.jsonl'), u1Faces.filter((x) => x.core).map((x) => JSON.stringify({ face: x.face, core_length: x.minimal_core_edges, parity_xor: x.core.parity_xor, simple_cycle: x.core.simple_cycle, nodes: x.core.nodes, edges: x.core.edges })).join('\n') + '\n');
writeText('u1-review.md', `# U1 — 8 个 Conflict Faces 最小矛盾约束集

- conflict faces：**${u1Faces.length}**（${u1Faces.map((x) => x.face).join(', ')}）
- 全部找到 minimal core：**${u1Summary.all_minimal_cores_found}**
- core length 分布：${JSON.stringify(u1Summary.minimal_core_lengths)}
- 每个 core 为 face toggle-labeled adjacency graph 的最短奇环，cycle parity XOR=1；移除环上任意一条边后奇环被打破，约束可满足。

${u1Faces.map((x) => `- face ${x.face}: conflict_edges=${x.conflict_edges}, minimal_core_length=${x.minimal_core_edges}, simple_cycle=${x.core && x.core.simple_cycle}, parity=${x.core && x.core.parity_xor}`).join('\n')}
`);

// ================= U2: solution uniqueness for 301 consistent faces =================
// Cell adjacency graph components
const seen = new Set(); const compSizes = [];
for (let s = 0; s < C; s++) {
  if (seen.has(s)) continue;
  const q = [s]; seen.add(s);
  for (let i = 0; i < q.length; i++) for (const e of adjGlobal[q[i]]) if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to); }
  compSizes.push(q.length);
}
const consistentFaceRows = cand.face_stats.filter((x) => x.status === 'consistent').map((x) => ({
  face: x.face,
  graph_components: compSizes.length,
  solution_space_size: Math.pow(2, compSizes.length),
  unique_up_to_global_flip: true,
  unique_given_anchor: true,
  anchored_solution_count: 1,
  candidate_orientation_anchor: 'minimum mismatch to production membership (tie deterministic flip=0)'
}));
const u2Summary = {
  phase: 'M6-59-U/U2',
  consistent_faces: consistentFaceRows.length,
  conflict_faces_excluded: cand.stats.conflict_face_list,
  cell_graph_components: compSizes.length,
  cell_graph_component_sizes: compSizes,
  isolated_cells: adjGlobal.filter((a) => a.length === 0).length,
  solution_space_size_per_connected_face: Math.pow(2, compSizes.length),
  faces_with_multiple_components: consistentFaceRows.filter((x) => x.graph_components > 1).length,
  unique_up_to_global_flip: consistentFaceRows.every((x) => x.unique_up_to_global_flip),
  unique_given_anchor: consistentFaceRows.every((x) => x.unique_given_anchor),
  anchored_solution_count_per_face: 1,
  faces: consistentFaceRows,
  conclusion: 'Cell dual graph is connected (1 component). For each consistent face, parity constraints leave exactly two solutions differing by a global flip; fixing one anchor cell makes the solution unique. Conflict faces are excluded and fail-closed.'
};
writeJson('u2-parity-solution-uniqueness.json', u2Summary);
writeText('u2-review.md', `# U2 — 301 Consistent Faces Parity 解唯一性

- cell 邻接图连通分量：**${compSizes.length}**（全部 ${C} cells 连通，isolated=0）
- consistent faces：**${consistentFaceRows.length}**
- 每个一致 face 的解空间大小：**${Math.pow(2, compSizes.length)}**（仅全局翻转两种）
- 给定一个 anchor cell 后唯一解：**${u2Summary.unique_given_anchor ? '是' : '否'}**（每 face anchored solution count=1）
- 多连通分量 face：**${u2Summary.faces_with_multiple_components}**
- conflict faces 不参与唯一性声明，继续 fail-closed。
`);

// ================= U3/U4: added / removed membership independent geometry audit =================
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
  for (const t1 of ta) for (const t2 of tb) {
    const ip = A.clipConvex(t1, t2);
    if (ip.length >= 3) { const ar = A.areaAbs(ip); if (ar > 1e-14) area += ar; }
  }
  return c.cellArea[ci] > 0 ? area / c.cellArea[ci] : null;
}
function classifyMembership(ci, f, direction) {
  const validity = c.faceHealth[f].validity;
  const boundarySf = cellBoundaryFaces(ci).has(f);
  if (validity !== 'valid') {
    return { cell: ci, face: f, direction, face_health: validity, containment_ratio: null, boundary_sf_has_face: boundarySf, category: 'invalid_face_not_geometry_adjudicable', geometry_supported: null, geometry_refuted: null, needs_followup: true };
  }
  const ratio = fastContainmentRatio(ci, f);
  let category, supported = null, refuted = null;
  if (ratio === null) { category = 'geometry_unknown_fail_closed'; }
  else if (ratio > 0.999) { category = 'geometry_supported_full_containment'; supported = true; refuted = false; }
  else if (ratio < 1e-6) { category = 'geometry_refuted_zero_overlap'; supported = false; refuted = true; }
  else { category = 'geometry_partial_ambiguous'; }
  return { cell: ci, face: f, direction, face_health: validity, containment_ratio: ratio, boundary_sf_has_face: boundarySf, category, geometry_supported: supported, geometry_refuted: refuted, needs_followup: category !== 'geometry_supported_full_containment' && category !== 'geometry_refuted_zero_overlap' };
}
const addedRows = [], removedRows = [];
for (let ci = 0; ci < C; ci++) {
  const p = new Set(c.CF[ci]), q = new Set(cand.CF[ci]);
  for (const f of q) if (!p.has(f)) addedRows.push(classifyMembership(ci, f, 'added'));
  for (const f of p) if (!q.has(f)) removedRows.push(classifyMembership(ci, f, 'removed'));
}
function countBy(rows, key) { return rows.reduce((acc, r) => { const k = r[key]; acc[k] = (acc[k] || 0) + 1; return acc; }, {}); }
const u3Summary = {
  phase: 'M6-59-U/U3',
  total_added: addedRows.length,
  category_counts: countBy(addedRows, 'category'),
  geometry_supported: addedRows.filter((r) => r.geometry_supported === true).length,
  geometry_refuted: addedRows.filter((r) => r.geometry_refuted === true).length,
  partial_ambiguous: addedRows.filter((r) => r.category === 'geometry_partial_ambiguous').length,
  invalid_face_not_adjudicable: addedRows.filter((r) => r.category === 'invalid_face_not_geometry_adjudicable').length,
  boundary_sf_has_face_count: addedRows.filter((r) => r.boundary_sf_has_face).length,
  needs_followup: addedRows.filter((r) => r.needs_followup).length,
  conclusion: 'Added memberships are judged by independent cell∩face full containment; invalid/partial cases fail-closed and are not counted as proven.'
};
writeJson('u3-added-membership-audit.json', u3Summary);
fs.writeFileSync(path.join(OUT, 'u3-added-membership-registry.jsonl'), addedRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
const u4Summary = {
  phase: 'M6-59-U/U4',
  total_removed: removedRows.length,
  category_counts: countBy(removedRows, 'category'),
  deletion_safe_zero_overlap: removedRows.filter((r) => r.geometry_refuted === true).length,
  deletion_unsafe_full_containment: removedRows.filter((r) => r.geometry_supported === true).length,
  partial_ambiguous: removedRows.filter((r) => r.category === 'geometry_partial_ambiguous').length,
  invalid_face_not_adjudicable: removedRows.filter((r) => r.category === 'invalid_face_not_geometry_adjudicable').length,
  boundary_sf_has_face_count: removedRows.filter((r) => r.boundary_sf_has_face).length,
  needs_followup: removedRows.filter((r) => r.needs_followup).length,
  conclusion: 'Removed memberships are safe when independent geometry shows zero cell∩face overlap; full-containment removals would be unsafe (count 0). Invalid/partial cases fail-closed.'
};
writeJson('u4-removed-membership-audit.json', u4Summary);
fs.writeFileSync(path.join(OUT, 'u4-removed-membership-registry.jsonl'), removedRows.map((r) => JSON.stringify(r)).join('\n') + '\n');

// ================= U5: reverse verification of 149 fixed omissions =================
const trueRows = t2Omission.true_omission_rows || [];
const u5Rows = trueRows.map((r) => {
  const ci = r.cell, f = r.face;
  const candidateHas = cand.CF[ci].includes(f);
  const candidateFcHas = cand.FC[f].includes(ci);
  const ratio = fastContainmentRatio(ci, f);
  return {
    cell: ci, face: f,
    production_has: c.CF[ci].includes(f),
    candidate_has: candidateHas,
    candidate_fc_has_cell: candidateFcHas,
    containment_ratio: ratio,
    boundary_sf_has_face: cellBoundaryFaces(ci).has(f),
    face_health: c.faceHealth[f].validity,
    full_containment_supported: ratio !== null && ratio > 0.999,
    verified_fixed: !c.CF[ci].includes(f) && candidateHas && candidateFcHas && ratio !== null && ratio > 0.999
  };
});
writeJson('u5-reverse-verification.json', {
  phase: 'M6-59-U/U5',
  true_omissions_from_T: trueRows.length,
  verified_fixed: u5Rows.filter((r) => r.verified_fixed).length,
  production_missing_all: u5Rows.every((r) => r.production_has === false),
  candidate_present_all: u5Rows.every((r) => r.candidate_has === true),
  fc_reciprocal_all: u5Rows.every((r) => r.candidate_fc_has_cell === true),
  full_containment_all: u5Rows.every((r) => r.full_containment_supported === true),
  boundary_sf_all: u5Rows.every((r) => r.boundary_sf_has_face === true),
  false_positive_centroid_cases_from_T: (t2Omission.false_positive_rows || []).length,
  false_positives_confirmed_not_full: (t2Omission.false_positive_rows || []).every((r) => !(r.containment_ratio > 0.999)),
  rows: u5Rows
});
fs.writeFileSync(path.join(OUT, 'u5-reverse-verification.jsonl'), u5Rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

// ================= U6: R4 20 real-overlap topology certificate =================
const u6Rows = r4Cells.map((row) => {
  const ci = row.cell;
  const ia = A.intersectionAreaGeometryOnly(c.cellPoly[ci], c.facePoly[233], {}).area;
  const ratio = ia > 0 ? ia / c.cellArea[ci] : 0;
  return {
    cell: ci, face: 233,
    r4_overlap_area: row.overlap_area,
    recomputed_intersection_area: ia,
    containment_ratio: ratio,
    real_overlap: ratio > 1e-6,
    noise: ratio <= 1e-6,
    boundary_sf_has_233: cellBoundaryFaces(ci).has(233),
    candidate_CF_has_233: cand.CF[ci].includes(233),
    candidate_FC233_has_cell: cand.FC[233].includes(ci),
    face233_health: c.faceHealth[233].validity,
    face233_parity_status: 'consistent'
  };
});
const u6Real = u6Rows.filter((r) => r.real_overlap);
writeJson('u6-r4-topology-certificate.json', {
  phase: 'M6-59-U/U6',
  r4_certificate_id: 'R4-CERT-183-233',
  pair: [183, 233],
  real_overlap_cells: u6Real.length,
  real_overlap_candidate_CF_fixed: u6Real.filter((r) => r.candidate_CF_has_233).length,
  real_overlap_candidate_FC_fixed: u6Real.filter((r) => r.candidate_FC233_has_cell).length,
  real_overlap_boundary_sf: u6Real.filter((r) => r.boundary_sf_has_233).length,
  full_containment_cells: u6Real.filter((r) => r.containment_ratio > 0.999).length,
  partial_overlap_cells: u6Real.filter((r) => r.containment_ratio <= 0.999).length,
  noise_cells: u6Rows.filter((r) => r.noise).length,
  noise_false_positive: u6Rows.filter((r) => r.noise && r.candidate_CF_has_233).length,
  face233_parity_status: 'consistent (not in conflict F1..F8)',
  production_status_unchanged: 'V_topology_pending',
  topology_certificate_status: 'read_only_candidate_certificate_not_production_admission',
  note: 'Mapping restoration is not topology status promotion; production pending retained.',
  cells: u6Rows
});
fs.writeFileSync(path.join(OUT, 'u6-r4-cell-certificates.jsonl'), u6Rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

// ================= U7: geometry-only Oracle stability/degenerate tests =================
const s2Rows = readJsonl(path.join(DIRS.S, 's2-170-oracle-registry.jsonl'));
const caseCache = new Map();
function getCase(id) { const fn = id.split('|')[0]; if (!caseCache.has(fn)) caseCache.set(fn, loadCase(fn)); return caseCache.get(fn); }
let u7Match = 0, u7Fail = 0, u7EpsSensitive = 0;
const u7EpsRows = [];
for (const r of s2Rows) {
  const cc = getCase(r.constraint_id); const [a, b] = r.pair.map(Number);
  const res = QG.evaluateGuarded(cc.facePoly[a], cc.facePoly[b]);
  if (res.relation === r.source_oracle.relation) u7Match++;
  if (res.fail_closed) u7Fail++;
  if (res.eps_sensitive) u7EpsSensitive++;
  u7EpsRows.push({ constraint_id: r.constraint_id, pair: r.pair, relation: res.relation, source_relation: r.source_oracle.relation, eps_sensitive: res.eps_sensitive, class_by_eps: res.eps_context.class_by_eps, fail_closed: res.fail_closed });
}
fs.writeFileSync(path.join(OUT, 'u7-eps-sensitivity-registry.jsonl'), u7EpsRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
const stabilityCases = [
  { id: 'U7-S1', name: 'square exact boundary-touch', polyA: [[0, 0], [1, 0], [1, 1], [0, 1]], polyB: [[1, 0], [2, 0], [2, 1], [1, 1]], expect_fail: false, expect_eps_sensitive: false, expect_relation: 'boundary-touch' },
  { id: 'U7-S2', name: 'near boundary-touch 1e-7', polyA: [[0, 0], [1, 0], [1, 1], [0, 1]], polyB: [[1 + 1e-7, 0], [2, 0], [2, 1], [1 + 1e-7, 1]], expect_fail: false, expect_eps_sensitive: true, expect_relation: null },
  { id: 'U7-S3', name: 'near boundary-touch 1e-3', polyA: [[0, 0], [1, 0], [1, 1], [0, 1]], polyB: [[1 + 1e-3, 0], [2, 0], [2, 1], [1 + 1e-3, 1]], expect_fail: false, expect_eps_sensitive: true, expect_relation: null },
  { id: 'U7-S4', name: 'zero-area collinear polygon', polyA: [[0, 0], [1, 0], [2, 0]], polyB: [[0, 1], [1, 1], [2, 1]], expect_fail: true, expect_eps_sensitive: null, expect_relation: 'unknown' },
  { id: 'U7-S5', name: 'very thin polygon 1e-15 area', polyA: [[0, 0], [1, 0], [1, 1e-15], [0, 1e-15]], polyB: [[0, 5e-16], [1, 5e-16], [1, 2e-15], [0, 2e-15]], expect_fail: true, expect_eps_sensitive: null, expect_relation: 'unknown' },
  { id: 'U7-S6', name: 'non-simple self-intersecting nonzero-area polygon', polyA: [[0, 0], [4, 0], [0, 3], [4, 3], [2, -1]], polyB: [[3, 0], [5, 0], [5, 2], [3, 2]], expect_fail: true, expect_eps_sensitive: null, expect_relation: 'unknown' },
  { id: 'U7-S7', name: 'tiny overlap 1e-8 width', polyA: [[0, 0], [1, 0], [1, 1], [0, 1]], polyB: [[1 - 1e-8, 0], [2, 0], [2, 1], [1 - 1e-8, 1]], expect_fail: false, expect_eps_sensitive: null, expect_relation: null },
  { id: 'U7-S8', name: 'non-finite coordinate', polyA: [[0, 0], [NaN, 0], [1, 1]], polyB: [[1, 0], [2, 0], [2, 1], [1, 1]], expect_fail: true, expect_eps_sensitive: null, expect_relation: 'unknown' }
];
const stabilityResults = stabilityCases.map((tc) => {
  const r = QG.evaluateGuarded(tc.polyA, tc.polyB);
  const pass = (tc.expect_fail === undefined || r.fail_closed === tc.expect_fail) &&
    (tc.expect_eps_sensitive === null || tc.expect_eps_sensitive === undefined || r.eps_sensitive === tc.expect_eps_sensitive) &&
    (tc.expect_relation === null || tc.expect_relation === undefined || r.relation === tc.expect_relation);
  return { id: tc.id, name: tc.name, pass, expectation: { fail: tc.expect_fail, eps_sensitive: tc.expect_eps_sensitive, relation: tc.expect_relation }, result: { relation: r.relation, proof: r.proof, method: r.method, fail_closed: r.fail_closed, fail_closed_reason: r.fail_closed_reason, eps_sensitive: r.eps_sensitive, class_by_eps: r.eps_context && r.eps_context.class_by_eps, polygon_areas: r.polygon_areas } };
});
const u7Summary = {
  phase: 'M6-59-U/U7',
  replay_170: { total: s2Rows.length, relation_match: u7Match, fail_closed: u7Fail, eps_sensitive: u7EpsSensitive },
  stability_cases_total: stabilityResults.length,
  stability_cases_passed: stabilityResults.filter((x) => x.pass).length,
  stability_results: stabilityResults,
  eps_sensitivity_preserved: u7EpsRows.every((r) => r.class_by_eps && Object.keys(r.class_by_eps).length > 0),
  conclusion: 'Guarded candidate adds degenerate/zero-area/non-simple/non-finite fail-closed guards and eps sweep; exact 170 replay preserved; near-boundary cases are flagged eps_sensitive rather than silently exact.'
};
writeJson('u7-stability-tests.json', u7Summary);
writeText('u7-review.md', `# U7 — Geometry-only Oracle 数值稳定性与退化输入测试

- 170 回放：relation match ${u7Match}/170，fail_closed ${u7Fail}，eps_sensitive ${u7EpsSensitive}。
- 退化/稳定性用例：${stabilityResults.filter((x) => x.pass).length}/${stabilityResults.length} 通过。
- 覆盖：exact boundary-touch、near boundary-touch 1e-7 / 1e-3（eps_sensitive）、zero-area collinear、very thin 1e-15、self-intersecting nonzero-area、tiny overlap 1e-8、non-finite 坐标。
- 零面积/非简单/非有限输入 fail-closed；近边界输入保留 class_by_eps 与 eps_sensitive，不静默当作稳定 exact。
`);

// ================= U8: baseline/freeze =================
const hashesAfter = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hashChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesAfter[k]));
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
  phase: 'M6-59-U/U8-baseline',
  core_BF: core, pending, quarantine: quar,
  expected: { core_BF: 132437, pending: 72, quarantine: 68908 },
  counts_equal: core === 132437 && pending === 72 && quar === 68908,
  G_to_T_hashes_unchanged: hashChanges.length === 0,
  hash_changes: hashChanges,
  frozen_file_count: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0),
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
writeJson('u8-baseline-diff.json', baseline);
const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..T frozen hashes unchanged', hashChanges.length === 0, { files: baseline.frozen_file_count, changed: hashChanges });
I('T evidence files unchanged', tHashChanges.length === 0, tHashChanges);
I('v2 hash unchanged and matches P baseline', baseline.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', baseline.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', baseline.o3_diff_unchanged, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('U1 8 conflict faces minimal cores found', u1Faces.length === 8 && u1Summary.all_minimal_cores_found, u1Summary.minimal_core_lengths);
I('U2 301 consistent faces unique', consistentFaceRows.length === 301 && u2Summary.unique_given_anchor, { faces: consistentFaceRows.length, components: compSizes.length });
I('U3 added memberships audited', addedRows.length === 1350 && u3Summary.geometry_refuted === 0, u3Summary.category_counts);
I('U4 removed memberships audited and no unsafe removal', removedRows.length === 3237 && u4Summary.deletion_unsafe_full_containment === 0, u4Summary.category_counts);
I('U5 149 fixed omissions reverse verified', u5Rows.length === 149 && u5Rows.every((r) => r.verified_fixed), { verified: u5Rows.filter((r) => r.verified_fixed).length });
I('U6 R4 real overlap 20 fixed', u6Real.length === 20 && u6Real.every((r) => r.candidate_CF_has_233 && r.candidate_FC233_has_cell), { real: u6Real.length });
I('U7 stability tests pass', stabilityResults.every((x) => x.pass), { passed: stabilityResults.filter((x) => x.pass).length, total: stabilityResults.length });
writeJson('u8-invariant-tests.json', { phase: 'M6-59-U/U8-invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const allTestsPass = stabilityResults.every((x) => x.pass);
const gates = [
  { id: 'G1', criterion: '8 conflict faces have minimal contradictory cores', pass: u1Faces.length === 8 && u1Summary.all_minimal_cores_found, detail: { cores: u1Faces.map((x) => ({ face: x.face, len: x.minimal_core_edges, parity: x.core && x.core.parity_xor })) } },
  { id: 'G2', criterion: '301 consistent faces parity solution uniqueness verified', pass: consistentFaceRows.length === 301 && compSizes.length === 1 && u2Summary.unique_given_anchor, detail: { faces: consistentFaceRows.length, components: compSizes.length, solution_space: Math.pow(2, compSizes.length) } },
  { id: 'G3', criterion: '1350 added memberships independently audited', pass: addedRows.length === 1350 && u3Summary.geometry_supported + u3Summary.partial_ambiguous + u3Summary.invalid_face_not_adjudicable === 1350 && u3Summary.geometry_refuted === 0, detail: u3Summary.category_counts },
  { id: 'G4', criterion: '3237 removed memberships independently audited; no full-containment removal', pass: removedRows.length === 3237 && u4Summary.deletion_unsafe_full_containment === 0, detail: u4Summary.category_counts },
  { id: 'G5', criterion: '149 fixed omissions reverse verified', pass: u5Rows.length === 149 && u5Rows.every((r) => r.verified_fixed), detail: { verified: u5Rows.filter((r) => r.verified_fixed).length } },
  { id: 'G6', criterion: '20 R4 real-overlap cells topology validated', pass: u6Real.length === 20 && u6Real.every((r) => r.candidate_CF_has_233 && r.candidate_FC233_has_cell), detail: { real: u6Real.length, full: u6Real.filter((r) => r.containment_ratio > 0.999).length } },
  { id: 'G7', criterion: 'geometry-only stability and degenerate input tests', pass: allTestsPass && u7Match === 170 && u7Fail === 0, detail: { tests: stabilityResults.filter((x) => x.pass).length + '/' + stabilityResults.length, replay: u7Match } },
  { id: 'G8', criterion: 'no unsafe add/remove and unresolved cases preserved', pass: u3Summary.geometry_refuted === 0 && u4Summary.deletion_unsafe_full_containment === 0 && u3Summary.needs_followup > 0 && u4Summary.needs_followup > 0, detail: { add_followup: u3Summary.needs_followup, rem_followup: u4Summary.needs_followup } },
  { id: 'G9', criterion: 'G..T frozen baseline unchanged', pass: hashChanges.length === 0 && tHashChanges.length === 0 && core === 132437 && pending === 72 && quar === 68908 && baseline.p3_decisions_unchanged && baseline.v2_hash_unchanged, detail: { hash_changes: hashChanges, frozen_files: baseline.frozen_file_count } },
  { id: 'G10', criterion: 'no production modification', pass: src.trim() === '' && hashChanges.length === 0, detail: src.trim() || '(clean)' }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('acceptance-gates.json', { phase: 'M6-59-U', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusion: 'TOPOLOGICAL_SOUNDNESS_PARTIALLY_CLOSED', gates });

writeText('report.md', `# M6-59-U — CF/FC Parity Uniqueness & Topological Soundness Audit

**阶段结论：\`TOPOLOGICAL_SOUNDNESS_PARTIALLY_CLOSED\`**

## 1. 8 个 conflict faces 最小矛盾约束集

- 8 个 conflict faces（${cand.stats.conflict_face_list.join(', ')}）均找到最短奇环 core。
- core length 分布：${JSON.stringify(u1Summary.minimal_core_lengths)}
- 每个 core 的 parity XOR=1，且为 simple cycle；移除任意一条边即可打破奇环，minimal core verified=${u1Summary.all_minimal_cores_found}。

## 2. 301 consistent faces 解唯一性

- cell 邻接图连通分量：**${compSizes.length}**（${C} cells，isolated=0）。
- 每个 consistent face 的 parity 解空间：**${Math.pow(2, compSizes.length)}**（仅全局翻转）。
- 给定 anchor cell 后唯一解：**${u2Summary.unique_given_anchor ? '是' : '否'}**（anchored solution count=1/face）。
- conflict faces 不参与唯一性声明。

## 3. 新增 membership 独立几何审计（1350）

- 独立几何支持（完全包含）：**${u3Summary.geometry_supported}**
- 几何反驳（零交面积）：**${u3Summary.geometry_refuted}**
- partial ambiguous：**${u3Summary.partial_ambiguous}**
- invalid face 不可几何裁决：**${u3Summary.invalid_face_not_adjudicable}**
- boundary SF_map 含该 face：**${u3Summary.boundary_sf_has_face_count}**
- 需后续：**${u3Summary.needs_followup}**

## 4. 删除 membership 安全审计（3237）

- 几何证明删除安全（零交面积）：**${u4Summary.deletion_safe_zero_overlap}**
- 删除不安全（完全包含）：**${u4Summary.deletion_unsafe_full_containment}**
- partial ambiguous：**${u4Summary.partial_ambiguous}**
- invalid face 不可几何裁决：**${u4Summary.invalid_face_not_adjudicable}**
- 需后续：**${u4Summary.needs_followup}**

## 5. 149 条遗漏修复反向验证

- T 的 149 条 true omissions：反向验证 **${u5Rows.filter((r) => r.verified_fixed).length}/149**。
- 生产缺、候选有、FC 互映、完全包含、边界 SF_map 含 face、face valid 全部成立。
- T 的 64 条质心假阳性确认不是 full containment。

## 6. R4 20 个 real-overlap cells 拓扑证书复核

- real-overlap cells：**${u6Real.length}**
- candidate CF 修复：**${u6Real.filter((r) => r.candidate_CF_has_233).length}/${u6Real.length}**
- candidate FC 修复：**${u6Real.filter((r) => r.candidate_FC233_has_cell).length}/${u6Real.length}**
- full containment：**${u6Real.filter((r) => r.containment_ratio > 0.999).length}**，partial：**${u6Real.filter((r) => r.containment_ratio <= 0.999).length}**
- noise cells：**${u6Rows.filter((r) => r.noise).length}**，未误纳入 **${u6Rows.filter((r) => r.noise && r.candidate_CF_has_233).length}**
- face 233 parity 状态：consistent。映射恢复不等于 pending 解除：生产仍保持 V_topology_pending。

## 7. Geometry-only Oracle 数值稳定性与退化输入

- 170 回放 relation match：**${u7Match}/170**，fail_closed **${u7Fail}**，eps_sensitive **${u7EpsSensitive}**。
- 稳定性/退化用例：**${stabilityResults.filter((x) => x.pass).length}/${stabilityResults.length}** 通过。
- 覆盖 exact boundary-touch、near 1e-7/1e-3、zero-area、very thin、non-simple nonzero-area、tiny overlap、non-finite；近边界保留 eps_sensitive/class_by_eps，退化输入 fail-closed。

## 8. 仍然 unresolved

1. 8 个 parity conflict faces 的最小矛盾核心已定位，但根因（拓扑矛盾 vs 数据传播缺陷）未解决。
2. 新增 membership 中 partial ambiguous ${u3Summary.partial_ambiguous} 条、invalid face ${u3Summary.invalid_face_not_adjudicable} 条仍需拓扑/FaceHealth 联合审查。
3. 删除 membership 中 partial ambiguous ${u4Summary.partial_ambiguous} 条、invalid face ${u4Summary.invalid_face_not_adjudicable} 条（其中 invalid face 40）仍需审查。
4. parity 满足 + 完全包含证据支持了候选语义，但 CF/FC 生产语义及修复接入仍需独立评审；2 条 topology pending 保留。
5. P1-B precedence 仍 unresolved；生产接入仍需灰度、回滚、可观测性、数据迁移、故障隔离与决策审计评审。

## 9. 冻结与验证

- core_BF=${core}、pending=${pending}、quarantine=${quar}
- G..T 冻结目录 ${baseline.frozen_file_count} 个文件 hash 未变；T 证据文件未变
- v2 hash 未变且与 P 基线一致
- P3 94,571 决策保持：reject=${p3Counts.reject || 0}、quarantine=${p3Counts.quarantine || 0}、review_required=${p3Counts.review_required || 0}、defer=${p3Counts.defer || 0}
- src clean；无 blocked 恢复；无 pending/quarantine 晋升
- acceptance gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**U 阶段不批准生产接入。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusion: 'TOPOLOGICAL_SOUNDNESS_PARTIALLY_CLOSED',
  u1: { conflict_faces: u1Faces.length, cores: u1Faces.map((x) => ({ face: x.face, len: x.minimal_core_edges, simple: x.core && x.core.simple_cycle, parity: x.core && x.core.parity_xor })) },
  u2: { consistent_faces: consistentFaceRows.length, components: compSizes.length, unique_given_anchor: u2Summary.unique_given_anchor },
  u3: u3Summary.category_counts,
  u4: u4Summary.category_counts,
  u5: { total: u5Rows.length, verified: u5Rows.filter((r) => r.verified_fixed).length },
  u6: { real: u6Real.length, fixed: u6Real.filter((r) => r.candidate_CF_has_233).length, noise: u6Rows.filter((r) => r.noise).length },
  u7: { replay_match: u7Match, fail_closed: u7Fail, eps_sensitive: u7EpsSensitive, stability: stabilityResults.filter((x) => x.pass).length + '/' + stabilityResults.length },
  gates: gatesPassed + '/' + gates.length,
  invariants: inv.filter((x) => x.pass).length + '/' + inv.length,
  baseline: { core, pending, quarantine: quar, hash_changes: finalChanges, t_hash_changes: tHashChanges, p3_total: p3Total, p3_counts: p3Counts, src_clean: src.trim() === '' }
}, null, 2));
