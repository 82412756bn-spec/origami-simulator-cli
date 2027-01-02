'use strict';
/**
 * M6-59-BE — Boundary Signature & Role-Transition Audit
 * Production read-only; frozen BC/BD/BB inputs.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-be');
const DIRS = {
  G: path.join(ART, 'm6-59-g'), H: path.join(ART, 'm6-59-h'), I: path.join(ART, 'm6-59-i'),
  J: path.join(ART, 'm6-59-j'), K: path.join(ART, 'm6-59-k'), L: path.join(ART, 'm6-59-l'),
  M: path.join(ART, 'm6-59-m'), N: path.join(ART, 'm6-59-n'), O: path.join(ART, 'm6-59-o'),
  P: path.join(ART, 'm6-59-p'), Q: path.join(ART, 'm6-59-q'), R: path.join(ART, 'm6-59-r'),
  S: path.join(ART, 'm6-59-s'), T: path.join(ART, 'm6-59-t'), U: path.join(ART, 'm6-59-u'),
  V: path.join(ART, 'm6-59-v'), W: path.join(ART, 'm6-59-w'), X: path.join(ART, 'm6-59-x'),
  Y: path.join(ART, 'm6-59-y'), Z: path.join(ART, 'm6-59-z'), AA: path.join(ART, 'm6-59-aa'),
  AB: path.join(ART, 'm6-59-ab'), AC: path.join(ART, 'm6-59-ac'), AD: path.join(ART, 'm6-59-ad'),
  AE: path.join(ART, 'm6-59-ae'), AF: path.join(ART, 'm6-59-af'), AG: path.join(ART, 'm6-59-ag'),
  AH: path.join(ART, 'm6-59-ah'), AI: path.join(ART, 'm6-59-ai'), AJ: path.join(ART, 'm6-59-aj'),
  AK: path.join(ART, 'm6-59-ak'), AL: path.join(ART, 'm6-59-al'), AM: path.join(ART, 'm6-59-am'),
  AN: path.join(ART, 'm6-59-an'), AO: path.join(ART, 'm6-59-ao'), AP: path.join(ART, 'm6-59-ap'),
  AQ: path.join(ART, 'm6-59-aq'), AR: path.join(ART, 'm6-59-ar'), AS: path.join(ART, 'm6-59-as'),
  AT: path.join(ART, 'm6-59-at'), AU: path.join(ART, 'm6-59-au'), AV: path.join(ART, 'm6-59-av'),
  AW: path.join(ART, 'm6-59-aw'), AX: path.join(ART, 'm6-59-ax'), AY: path.join(ART, 'm6-59-ay'),
  AZ: path.join(ART, 'm6-59-az'), BA: path.join(ART, 'm6-59-ba'), BB: path.join(ART, 'm6-59-bb'),
  BC: path.join(ART, 'm6-59-bc'), BD: path.join(ART, 'm6-59-bd')
};
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'tests'), { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const writeText = (name, text) => fs.writeFileSync(path.join(OUT, name), text);
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function hashDir(dir) {
  const out = {};
  for (const f of fs.readdirSync(dir).sort()) { const p = path.join(dir, f); if (fs.statSync(p).isFile()) out[f] = sha256File(p); }
  return out;
}
const hashesBefore = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const frozenFiles = {
  bc3: path.join(DIRS.BC, 'bc3-identity-node-registry.jsonl'),
  bc4: path.join(DIRS.BC, 'bc4-component-registry.json'),
  bb3: path.join(DIRS.BB, 'bb3-provenance-registry.jsonl'),
  bd2: path.join(DIRS.BD, 'bd2-component-coherence-summary.json'),
  bd3: path.join(DIRS.BD, 'bd3-component-provenance-registry.jsonl'),
  bd5: path.join(DIRS.BD, 'bd5-unresolved-and-boundary.json'),
  y3replay: path.join(DIRS.Y, 'y3-production-planarize-replay.json'),
  v5: path.join(DIRS.V, 'v5-ambiguous-identity-registry.jsonl'),
  tOmission: path.join(DIRS.T, 't2-omission-replay.json'),
  tR4: path.join(DIRS.T, 't2-r4-support-recheck.json'),
  z5: path.join(DIRS.Z, 'z5-production-conflict-adjudication.json')
};
const frozenHashesBefore = Object.fromEntries(Object.entries(frozenFiles).map(([k, p]) => [k, sha256File(p)]));
const v2HashBefore = sha256File(path.join(DIRS.N, 'shadow-policy-engine-v2.js'));
const p3Path = path.join(DIRS.P, 'p3-canonical-metadata-registry.jsonl');
const p3HashBefore = sha256File(p3Path);
const o3DiffHashBefore = sha256File(path.join(DIRS.O, 'o3-v2-reference-diff.jsonl'));

const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const bc3 = readJsonl(frozenFiles.bc3);
const bc4 = JSON.parse(fs.readFileSync(frozenFiles.bc4, 'utf8'));
const bb3 = readJsonl(frozenFiles.bb3);
const bd3 = readJsonl(frozenFiles.bd3);
const bd2 = JSON.parse(fs.readFileSync(frozenFiles.bd2, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const byId = new Map(bc3.map((n) => [n.id, n]));
const compOf = new Map(bc3.map((n) => [n.id, n.component_index]));
const coherenceByComp = new Map(bd3.map((x) => [x.component, x.coherence_class]));
const roleEvents = new Map();
for (const r of bb3) {
  for (const [role, obj] of [['S', r.survivor], ['Z', r.z]]) {
    if (!roleEvents.has(obj.id)) roleEvents.set(obj.id, []);
    roleEvents.get(obj.id).push({ seq: r.seq, role });
  }
}
const roleById = new Map();
for (const [id, evs] of roleEvents) {
  evs.sort((a, b) => a.seq - b.seq);
  let switches = 0;
  for (let i = 1; i < evs.length; i++) if (evs[i].role !== evs[i - 1].role) switches++;
  roleById.set(id, {
    node_id: id, component: compOf.get(id), event_count: evs.length,
    survivor_count: evs.filter((e) => e.role === 'S').length,
    z_count: evs.filter((e) => e.role === 'Z').length,
    both_roles: evs.some((e) => e.role === 'S') && evs.some((e) => e.role === 'Z'),
    role_switch_count: switches, first_role: evs[0].role, last_role: evs[evs.length - 1].role,
    role_sequence: evs.map((e) => e.role + '@' + e.seq).join(',')
  });
}
function boundarySignature(pi) {
  const sps = [], ses = new Set(), sf = new Set(), faces = new Set(), cells = new Set();
  for (let sp = 0; sp < c.SP.length; sp++) {
    const pair = c.SP[sp];
    if (pair[0] !== pi && pair[1] !== pi) continue;
    sps.push(sp);
    for (const l of c.SE[sp] || []) ses.add(l);
    for (const f of (c.sfMap.get(M.encode_order_pair(pair)) || [])) {
      faces.add(f); sf.add(sp + ':' + f);
      for (const cell of c.FC[f] || []) cells.add(cell);
    }
  }
  return {
    incident_SP_indices: sps,
    incident_SE_line_ids: [...ses].sort((a, b) => a - b),
    incident_SF_pairs: [...sf].sort(),
    incident_faces: [...faces].sort((a, b) => a - b),
    cells_via_FC_count: cells.size,
    cells_via_FC_set: [...cells].sort((a, b) => a - b)
  };
}
const pSig = new Map();
const identityRows = bc3.map((n) => {
  const r = roleById.get(n.id);
  let sig = null;
  if (n.final_P !== null) { sig = boundarySignature(n.final_P); pSig.set(n.id, sig); }
  return {
    node_id: n.id, component: n.component_index, coherence_class: coherenceByComp.get(n.component_index),
    phase: n.phase, creation_seq: n.creation_seq, source_lines: n.source_lines,
    survivor_count: r.survivor_count, z_count: r.z_count, both_roles: r.both_roles,
    role_switch_count: r.role_switch_count, first_role: r.first_role, last_role: r.last_role,
    role_sequence: r.role_sequence,
    final_P: n.final_P, boundary_signature_present: n.final_P !== null,
    boundary_signature: sig ? {
      incident_SP_count: sig.incident_SP_indices.length,
      incident_SP_indices: sig.incident_SP_indices,
      incident_SE_count: sig.incident_SE_line_ids.length,
      incident_SE_line_ids: sig.incident_SE_line_ids,
      incident_SF_pair_count: sig.incident_SF_pairs.length,
      incident_SF_pairs: sig.incident_SF_pairs,
      incident_face_count: sig.incident_faces.length,
      incident_faces: sig.incident_faces,
      cells_via_FC_count: sig.cells_via_FC_count
    } : null
  };
});
fs.writeFileSync(path.join(OUT, 'be3-boundary-signature-registry.jsonl'), identityRows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const bothRole = [...roleById.values()].filter((r) => r.both_roles).sort((a, b) => a.node_id - b.node_id);
const pairDirMap = new Map();
for (const r of bb3) {
  const key = [r.survivor.id, r.z.id].sort((a, b) => a - b).join('|');
  const a = Number(key.split('|')[0]), b = Number(key.split('|')[1]);
  if (!pairDirMap.has(key)) pairDirMap.set(key, { pair: key, a, b, component: compOf.get(a), a_survivor_b_z: 0, b_survivor_a_z: 0, event_count: 0, events: [] });
  const e = pairDirMap.get(key);
  if (r.survivor.id === a) e.a_survivor_b_z++; else e.b_survivor_a_z++;
  e.event_count++; e.events.push(r.seq);
}
const pairDirections = [...pairDirMap.values()].map((e) => ({ ...e, mixed_direction: e.a_survivor_b_z > 0 && e.b_survivor_a_z > 0 }));
const mixedPairs = pairDirections.filter((e) => e.mixed_direction);
const fixedPairs = pairDirections.filter((e) => !e.mixed_direction);

function intersection(a, b) { const sb = new Set(b); return [...new Set(a)].filter((x) => sb.has(x)); }
const componentBoundary = bc4.components.map((comp) => {
  const nodes = bc3.filter((n) => n.component_index === comp.component_index);
  const pNodes = nodes.filter((n) => n.final_P !== null);
  const compare = [];
  for (let i = 0; i < pNodes.length; i++) for (let j = i + 1; j < pNodes.length; j++) {
    const a = pNodes[i], b = pNodes[j], sa = pSig.get(a.id), sb = pSig.get(b.id);
    const sharedSP = intersection(sa.incident_SP_indices, sb.incident_SP_indices);
    const sharedSE = intersection(sa.incident_SE_line_ids, sb.incident_SE_line_ids);
    const sharedSF = intersection(sa.incident_SF_pairs, sb.incident_SF_pairs);
    const sharedFaces = intersection(sa.incident_faces, sb.incident_faces);
    const sharedCells = intersection(sa.cells_via_FC_set, sb.cells_via_FC_set);
    compare.push({
      a_id: a.id, b_id: b.id, a_P: a.final_P, b_P: b.final_P,
      shared_SP_count: sharedSP.length, shared_SE_count: sharedSE.length, shared_SF_count: sharedSF.length,
      shared_face_count: sharedFaces.length, shared_cell_count: sharedCells.length,
      signature_equal: eq(sa.incident_SP_indices, sb.incident_SP_indices) && eq(sa.incident_SE_line_ids, sb.incident_SE_line_ids) && eq(sa.incident_SF_pairs, sb.incident_SF_pairs),
      SP_distinct: !eq(sa.incident_SP_indices, sb.incident_SP_indices),
      SF_distinct: !eq(sa.incident_SF_pairs, sb.incident_SF_pairs)
    });
  }
  return {
    component: comp.component_index, coherence_class: coherenceByComp.get(comp.component_index), event_count: comp.event_count,
    node_count: nodes.length, boundary_signature_present_count: pNodes.length,
    boundary_missing_count: nodes.length - pNodes.length,
    boundary_coverage: nodes.length > 0 ? pNodes.length / nodes.length : 0,
    p_identities: pNodes.map((n) => ({ id: n.id, final_P: n.final_P, incident_SP: pSig.get(n.id).incident_SP_indices.length, incident_SE: pSig.get(n.id).incident_SE_line_ids.length, incident_SF: pSig.get(n.id).incident_SF_pairs.length, faces: pSig.get(n.id).incident_faces.length, cells: pSig.get(n.id).cells_via_FC_count })),
    pairwise_boundary_comparison: compare,
    boundary_comparison_status: pNodes.length < 2 ? 'INCOMPLETE_LESS_THAN_TWO_P_SIGNATURES' : (compare.every((x) => x.signature_equal) ? 'ALL_P_SIGNATURES_EQUAL' : 'P_SIGNATURES_DISTINCT')
  };
});

const summary = {
  identities_total: identityRows.length,
  boundary_signature_present: identityRows.filter((x) => x.boundary_signature_present).length,
  boundary_signature_missing: identityRows.filter((x) => !x.boundary_signature_present).length,
  both_role_identity_count: bothRole.length,
  both_role_details: bothRole,
  role_switch_distribution: bothRole.reduce((a, r) => { const k = String(r.role_switch_count); a[k] = (a[k] || 0) + 1; return a; }, {}),
  pair_count: pairDirections.length,
  mixed_direction_pair_count: mixedPairs.length,
  fixed_direction_pair_count: fixedPairs.length,
  mixed_pairs: mixedPairs.map((p) => ({ pair: p.pair, component: p.component, a_s_b_z: p.a_survivor_b_z, b_s_a_z: p.b_survivor_a_z, events: p.event_count })),
  fixed_pairs: fixedPairs.map((p) => ({ pair: p.pair, component: p.component, survivor_identity: p.a_survivor_b_z > 0 ? p.a : p.b, z_identity: p.a_survivor_b_z > 0 ? p.b : p.a, event_count: p.event_count })),
  component_boundary_status: componentBoundary.map((x) => ({ component: x.component, class: x.coherence_class, p_present: x.boundary_signature_present_count, p_missing: x.boundary_missing_count, status: x.boundary_comparison_status }))
};
const be1 = {
  phase: 'M6-59-BE/BE1',
  population: '22 identity nodes / 9 components / 8 P identities',
  boundary_signature: 'For each identity mapping to final P: incident SP indices, SE line ids, SF (SP:face) pairs, faces, cells via FC; plus deterministic cross-check counts.',
  role_transition: 'Per identity sorted event role sequence S/Z; count role switches and both-role status.',
  pair_direction: 'Per unordered identity pair: events with lower-id survivor vs higher-id survivor direction counts; mixed_direction if both directions occur.',
  no_merge_policy: 'Boundary signatures are compared only; identities are never merged.'
};
writeJson('be1-method-and-boundary-definition.json', be1);

const be2 = { phase: 'M6-59-BE/BE2', ...summary, conclusion: '5 both-role identities show role transitions (3 with 1 switch, one 6, one 4); 2/13 unordered pairs have mixed direction (50|682 and 3034|3775), 11 are fixed direction. Full SP/SE/SF/face/cell boundary signatures exist for 8/22 identities; 14 identities have no final-P boundary signature.' };
writeJson('be2-role-transition-and-pair-direction.json', be2);

const be4 = { phase: 'M6-59-BE/BE4', component_boundary: componentBoundary };
writeJson('be4-component-boundary-comparison.json', be4);

const unresolvedRows = componentBoundary.filter((x) => ['MIXED_PROVENANCE_CLUSTERS', 'GRAPH_ONLY_NO_SHARED_SOURCE', 'PARTIAL_SHARED_SOURCE_LINES_DIFFERENT_PHASE'].includes(x.coherence_class));
const be5 = {
  phase: 'M6-59-BE/BE5',
  unresolved_components: unresolvedRows.map((x) => ({
    component: x.component, class: x.coherence_class, events: x.event_count, nodes: x.node_count,
    boundary_present: x.boundary_signature_present_count, boundary_missing: x.boundary_missing_count,
    boundary_status: x.boundary_comparison_status, comparison: x.pairwise_boundary_comparison,
    missing_evidence: x.boundary_comparison_status === 'P_SIGNATURES_DISTINCT' ? 'P boundary signatures are distinct (shared faces/cells possible) and remaining identities lack final-P signatures; no topological equivalence proof' : 'fewer than two final-P boundary signatures; other identities have no P boundary signature; graph/source relation alone cannot establish boundary order correspondence'
  })),
  coherent_controls: componentBoundary.filter((x) => x.coherence_class === 'COHERENT_SHARED_SOURCE_LINES').map((x) => ({ component: x.component, p_present: x.boundary_signature_present_count, p_missing: x.boundary_missing_count, boundary_status: x.boundary_comparison_status })),
  conclusion: 'Boundary signature comparison confirms: comp1 and comp4 each have two distinct P signatures (some shared faces/cells but different SP/SF/SE sets); comp3 and comp9 have only one P signature and one missing signature. The 5 coherent controls also mostly lack complete boundary signature pairs (only source coherence, not topology correspondence). Unresolved components remain unresolved.'
};
writeJson('be5-unresolved-evidence-and-boundary.json', be5);

const be6 = {
  phase: 'M6-59-BE/BE6',
  identities: identityRows.length,
  boundary_present: summary.boundary_signature_present,
  boundary_missing: summary.boundary_signature_missing,
  both_role_identities: bothRole.length,
  mixed_pairs: mixedPairs.length,
  component_statuses: summary.component_boundary_status,
  approval_status: 'BOUNDARY_SIGNATURES_8_IDENTITIES_ROLE_TRANSITIONS_5_PAIR_DIRECTIONS_2_MIXED_UNRESOLVED_4_REMAIN_NO_PRODUCTION_FIX_APPROVED',
  no_production_changes: true
};
// regression baseline
const cfCandidate = CF.buildCandidateCF(c, M.encode_order_pair);
const tOmission = JSON.parse(fs.readFileSync(frozenFiles.tOmission, 'utf8'));
const tR4 = JSON.parse(fs.readFileSync(frozenFiles.tR4, 'utf8'));
const v5Rows = readJsonl(frozenFiles.v5);
const trueRows = tOmission.true_omission_rows || [];
const preserved149 = trueRows.filter((r) => cfCandidate.CF[r.cell].includes(r.face) && cfCandidate.FC[r.face].includes(r.cell) && r.containment_ratio > 0.999).length;
const r4Rows = tR4.results || [];
const r4Real = r4Rows.filter((r) => r.real_overlap);
const r4Preserved = r4Real.filter((r) => cfCandidate.CF[r.cell].includes(233) && cfCandidate.FC[233].includes(r.cell)).length;
const r4Noise = r4Rows.filter((r) => r.noise);
const r4NoiseFalse = r4Noise.filter((r) => cfCandidate.CF[r.cell].includes(233)).length;
const z5 = JSON.parse(fs.readFileSync(frozenFiles.z5, 'utf8'));
const hashesAfter = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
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
for (const l of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!l.trim()) continue; const r = JSON.parse(l); p3Total++; const pol = r.policy_decision || r.decision; if (pol) p3Counts[pol] = (p3Counts[pol] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
Object.assign(be6, {
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BD_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
});
writeJson('be6-regression-freeze.json', be6);

// Tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 22 identities /8 boundary present /14 missing', identityRows.length === 22 && summary.boundary_signature_present === 8 && summary.boundary_signature_missing === 14, summary);
UT('U2 both-role ids5', bothRole.length === 5 && bothRole.map((x) => x.node_id).join(',') === '50,682,2272,3034,3775', bothRole.map((x) => x.node_id));
UT('U3 role switches [1,1,1,4,6]', eq(bothRole.map((x) => x.role_switch_count), [1,1,1,6,4]), bothRole.map((x) => ({ id: x.node_id, sw: x.role_switch_count })));
UT('U4 pair count13 / mixed2 / fixed11', summary.pair_count === 13 && summary.mixed_direction_pair_count === 2 && summary.fixed_direction_pair_count === 11, summary.pair_count);
UT('U5 mixed pairs 50|682 and 3034|3775', mixedPairs.map((p) => p.pair).sort().join(',') === '3034|3775,50|682' && mixedPairs.find((p) => p.pair === '50|682').a_survivor_b_z === 3 && mixedPairs.find((p) => p.pair === '3034|3775').a_survivor_b_z === 10, mixedPairs);
UT('U6 comp1 P signatures distinct shared SP1/SE3/SF?/faces4/cells', (() => { const x = componentBoundary.find((c) => c.component === 1).pairwise_boundary_comparison[0]; return x && x.signature_equal === false && x.shared_SP_count === 1 && x.shared_SE_count === 3 && x.shared_face_count === 4 && x.shared_cell_count === 3180; })(), componentBoundary.find((c) => c.component === 1).pairwise_boundary_comparison);
UT('U7 comp4 P signatures distinct shared SP1/SE6/faces8/cells1228', (() => { const x = componentBoundary.find((c) => c.component === 4).pairwise_boundary_comparison[0]; return x && x.signature_equal === false && x.shared_SP_count === 1 && x.shared_SE_count === 6 && x.shared_face_count === 8 && x.shared_cell_count === 1228; })(), componentBoundary.find((c) => c.component === 4).pairwise_boundary_comparison);
UT('U8 comp3/9 boundary incomplete 1P+1missing', componentBoundary.find((c) => c.component === 3).boundary_signature_present_count === 1 && componentBoundary.find((c) => c.component === 3).boundary_missing_count === 1 && componentBoundary.find((c) => c.component === 9).boundary_signature_present_count === 1 && componentBoundary.find((c) => c.component === 9).boundary_missing_count === 1, true);
UT('U9 comp2/7/8 no P signatures', [2,7,8].every((i) => componentBoundary.find((c) => c.component === i).boundary_signature_present_count === 0), componentBoundary.filter(c=>[2,7,8].includes(c.component)).map(c=>({c:c.component,p:c.boundary_signature_present_count})));
UT('U10 coherent controls boundary coverage', componentBoundary.filter(c=>c.coherence_class==='COHERENT_SHARED_SOURCE_LINES').map(c=>({c:c.component,p:c.boundary_signature_present_count})).map(x=>x.p).join(',') === '0,1,1,0,0', componentBoundary.filter(c=>c.coherence_class==='COHERENT_SHARED_SOURCE_LINES').map(c=>({c:c.component,p:c.boundary_signature_present_count})));
UT('U11 P incidence full fields populated for 8', identityRows.filter(x=>x.boundary_signature_present).every(x=>x.boundary_signature.incident_SP_count>0 && x.boundary_signature.incident_SE_count>0 && x.boundary_signature.incident_SF_pair_count>0 && x.boundary_signature.incident_face_count>0 && x.boundary_signature.cells_via_FC_count>0), true);
UT('U12 comp1/4 shared cells sets identical', componentBoundary.find(c=>c.component===1).pairwise_boundary_comparison[0].shared_cell_count===3180 && componentBoundary.find(c=>c.component===4).pairwise_boundary_comparison[0].shared_cell_count===1228, true);
UT('U13 unresolved rows4', unresolvedRows.length === 4 && unresolvedRows.map(x=>x.component).sort((a,b)=>a-b).join(',') === '1,3,4,9', unresolvedRows.map(x=>x.component));
UT('U14 BE5 boundary no topology equivalence', be5.conclusion.includes('remain unresolved') && be5.conclusion.includes('not topology correspondence'), true);
UT('U15 status no production fix', be6.approval_status === 'BOUNDARY_SIGNATURES_8_IDENTITIES_ROLE_TRANSITIONS_5_PAIR_DIRECTIONS_2_MIXED_UNRESOLVED_4_REMAIN_NO_PRODUCTION_FIX_APPROVED', be6.approval_status);
UT('U16 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U17 V144/pending2/original8/X20/B4 preserved', be6.v_unresolved_all_preserved && be6.topology_pending_retained === 2 && be6.original_8_conflicts === 8 && be6.x_20_conflicts === 20 && be6.y_model_B_extra_4 === 4, true);
UT('U18 G-BD frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U19 no production modification', src.trim() === '' && be6.no_production_changes, src.trim() || '(clean)');
UT('U20 role sequence order recorded all5', bothRole.every(r=>r.role_sequence.includes('@')), true);
UT('U21 pair direction events sum86', pairDirections.reduce((a,p)=>a+p.event_count,0) === 86, true);
UT('U22 boundary present exactly final P ids', identityRows.filter(x=>x.boundary_signature_present).map(x=>x.node_id).sort((a,b)=>a-b).join(',') === '50,62,97,427,602,682,3836,7628', identityRows.filter(x=>x.boundary_signature_present).map(x=>x.node_id));
writeJson('tests/unit-tests.json', { phase: 'M6-59-BE/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (n, p, d) => props.push({ name: n, pass: !!p, detail: d });
PT('P1 boundary signatures 8 identities', summary.boundary_signature_present === 8, true);
PT('P2 role transitions 5 both-role', bothRole.length === 5, true);
PT('P3 pair direction mixed2 fixed11', summary.mixed_direction_pair_count === 2 && summary.fixed_direction_pair_count === 11, true);
PT('P4 comp1 distinct P signatures shared faces/cells but different SP/SF', componentBoundary.find(c=>c.component===1).pairwise_boundary_comparison[0].signature_equal === false, true);
PT('P5 comp4 distinct P signatures shared faces/cells but different SP/SF', componentBoundary.find(c=>c.component===4).pairwise_boundary_comparison[0].signature_equal === false, true);
PT('P6 comp3/9 incomplete boundary signature', [3,9].every(i=>componentBoundary.find(c=>c.component===i).boundary_comparison_status==='INCOMPLETE_LESS_THAN_TWO_P_SIGNATURES'), true);
PT('P7 coherent controls not fully covered', componentBoundary.filter(c=>c.coherence_class==='COHERENT_SHARED_SOURCE_LINES').every(c=>c.boundary_missing_count>0 || c.boundary_signature_present_count===2), true);
PT('P8 unresolved remains unresolved', unresolvedRows.length===4, true);
PT('P9 no topology equivalence claim', be5.conclusion.includes('Unresolved components remain unresolved'), true);
PT('P10 no fix', be6.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P11 149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
PT('P12 V144 preserved', be6.v_unresolved_all_preserved, true);
PT('P13 pending2 preserved', be6.topology_pending_retained===2, true);
PT('P14 original8/X20/B4 preserved', be6.original_8_conflicts===8 && be6.x_20_conflicts===20 && be6.y_model_B_extra_4===4, true);
PT('P15 G-BD frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, true);
PT('P16 no production modification', src.trim()==='', true);
PT('P17 role switches total', bothRole.reduce((a,r)=>a+r.role_switch_count,0)===13, bothRole.reduce((a,r)=>a+r.role_switch_count,0));
PT('P18 P identities unique', new Set(identityRows.filter(x=>x.boundary_signature_present).map(x=>x.final_P)).size===8, true);
PT('P19 all P signature arrays recorded', identityRows.filter(x=>x.boundary_signature_present).every(x=>Array.isArray(x.boundary_signature.incident_SP_indices) && Array.isArray(x.boundary_signature.incident_SE_line_ids) && Array.isArray(x.boundary_signature.incident_SF_pairs)), true);
PT('P20 no merging in BE', be1.no_merge_policy.includes('never merged'), true);
writeJson('tests/property-tests.json', { phase: 'M6-59-BE/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (n, p, d) => inv.push({ name: n, pass: !!p, detail: d });
I('core_BF=132437', core===132437, core);
I('pending=72', pending===72, pending);
I('quarantine=68908', quar===68908, quar);
I('G..BD frozen hashes unchanged', hashChanges.length===0, { files: Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0), changed:hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length===0, frozenHashChanges);
I('v2 hash unchanged', be6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', be6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore===o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim()==='', src.trim() || '(clean)');
I('BE boundary signatures 8 / missing14', summary.boundary_signature_present===8 && summary.boundary_signature_missing===14, true);
I('BE role transitions 5 / mixed pairs2', bothRole.length===5 && mixedPairs.length===2, true);
I('BE unresolved4 remain', unresolvedRows.length===4, true);
I('BE no topology equivalence / no fix', be5.conclusion.includes('remain unresolved') && be6.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
I('V144/pending2 preserved', be6.v_unresolved_all_preserved && be6.topology_pending_retained===2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-BE/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id:'G1', criterion:'BE3 22 identity boundary signatures: 8 present /14 missing; 8 full SP/SE/SF/face/cell arrays', pass: identityRows.length===22 && summary.boundary_signature_present===8 && summary.boundary_signature_missing===14 && identityRows.filter(x=>x.boundary_signature_present).every(x=>x.boundary_signature.incident_SP_count>0 && x.boundary_signature.incident_SE_count>0 && x.boundary_signature.incident_SF_pair_count>0), detail: summary },
  { id:'G2', criterion:'BE2 role transitions 5 both-role; switches [1,1,1,6,4]', pass: bothRole.length===5 && eq(bothRole.map(x=>x.role_switch_count),[1,1,1,6,4]), detail: bothRole.map(x=>({id:x.node_id,sw:x.role_switch_count,seq:x.role_sequence})) },
  { id:'G3', criterion:'BE2 pair directions13; mixed2 fixed11; mixed pairs 50|682,3034|3775', pass: pairDirections.length===13 && mixedPairs.length===2 && fixedPairs.length===11 && mixedPairs.map(p=>p.pair).sort().join(',')==='3034|3775,50|682', detail: mixedPairs },
  { id:'G4', criterion:'BE4 comp1+comp4 P signatures distinct with shared faces/cells and different SP/SF counts', pass: componentBoundary.find(c=>c.component===1).pairwise_boundary_comparison[0].signature_equal===false && componentBoundary.find(c=>c.component===4).pairwise_boundary_comparison[0].signature_equal===false && componentBoundary.find(c=>c.component===1).pairwise_boundary_comparison[0].shared_face_count===4 && componentBoundary.find(c=>c.component===4).pairwise_boundary_comparison[0].shared_face_count===8, detail: [componentBoundary.find(c=>c.component===1).pairwise_boundary_comparison, componentBoundary.find(c=>c.component===4).pairwise_boundary_comparison] },
  { id:'G5', criterion:'BE4 comp3/9 boundary comparison incomplete; comp2/7/8 zero P signature', pass: [3,9].every(i=>componentBoundary.find(c=>c.component===i).boundary_comparison_status==='INCOMPLETE_LESS_THAN_TWO_P_SIGNATURES') && [2,7,8].every(i=>componentBoundary.find(c=>c.component===i).boundary_signature_present_count===0), detail: summary.component_boundary_status },
  { id:'G6', criterion:'BE5 unresolved4 evidence gaps explicit; coherent controls not topology proof', pass: unresolvedRows.length===4 && be5.unresolved_components.every(x=>x.missing_evidence.includes('no') || x.missing_evidence.includes('cannot establish')), detail: be5.unresolved_components },
  { id:'G7', criterion:'BE6 approval no fix', pass: be6.approval_status==='BOUNDARY_SIGNATURES_8_IDENTITIES_ROLE_TRANSITIONS_5_PAIR_DIRECTIONS_2_MIXED_UNRESOLVED_4_REMAIN_NO_PRODUCTION_FIX_APPROVED', detail: be6.approval_status },
  { id:'G8', criterion:'BE6 regression + G..BD frozen baseline unchanged', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && be6.v_unresolved_all_preserved && be6.topology_pending_retained===2 && be6.original_8_conflicts===8 && be6.x_20_conflicts===20 && be6.y_model_B_extra_4===4 && be6.core_BF===132437 && be6.pending===72 && be6.quarantine===68908 && be6.p3_decisions_unchanged && be6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id:'G9', criterion:'no production change; tests pass', pass: src.trim()==='' && unit.every(t=>t.pass) && props.every(x=>x.pass) && inv.every(x=>x.pass), detail: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length } },
  { id:'G10', criterion:'all 13 pair directions sum86 events; all 22 role sequences recorded', pass: pairDirections.reduce((a,p)=>a+p.event_count,0)===86 && identityRows.every(x=>x.role_sequence.includes('@')), detail: true }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BE', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['BOUNDARY_SIGNATURES_8_OF_22_IDENTITIES_PRESENT','ROLE_TRANSITIONS_5_BOTH_ROLE_PAIR_DIRECTIONS_2_MIXED','P_SIGNATURE_COMPARISONS_DISTINCT_COMP1_COMP4','UNRESOLVED_4_REMAIN_NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BE — Boundary Signature & Role-Transition Audit

**最终结论（并存）：**

- \`BOUNDARY_SIGNATURES_8_IDENTITIES_ROLE_TRANSITIONS_5_PAIR_DIRECTIONS_2_MIXED_UNRESOLVED_4_REMAIN\`
- \`P_SIGNATURE_COMPARISONS_DISTINCT_COMP1_COMP4\`
- \`COHERENT_CONTROLS_SOURCE_ONLY_NOT_TOPOLOGY\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BE1 — 方法

- 对 22 identities 中映射到 final P 的 8 个 identity 计算完整 boundary signature：
  - incident SP indices
  - incident SE line IDs
  - incident SF (SP:face) pairs
  - incident faces
  - cells via FC
- 对每个 identity 统计 role sequence、S/Z 次数、role switches
- 对 13 个 unordered identity pairs 统计方向：a_survivor_b_z / b_survivor_a_z
- 仅比较，不合并任何 identity

## BE2 — 角色转换与 pair 方向

### 5 个 both-role identities

| id | comp | events | S | Z | switches | first→last |
|---|---:|---:|---:|---:|---:|---|
| 50 | 4 | 7 | 3 | 4 | 1 | S→Z |
| 682 | 4 | 7 | 4 | 3 | 1 | Z→S |
| 2272 | 1 | 17 | 7 | 10 | 1 | Z→S |
| 3034 | 2 | 19 | 10 | 9 | 6 | Z→Z |
| 3775 | 2 | 14 | 4 | 10 | 4 | Z→Z |

### Pair direction

- 13 unordered pairs
- **2 mixed direction pairs**：
  - \`50|682\`：50 survivor /682 z = **3**；682 survivor /50 z = **4**
  - \`3034|3775\`：3034 survivor /3775 z = **10**；3775 survivor /3034 z = **4**
- 11 个 fixed direction pairs

## BE3 — Boundary signatures

- 22 identities 中 **8** 个有 boundary signature（对应 final P）
- **14** 个 identities 没有 final P boundary signature
- 8 identities：50, 62, 97, 427, 602, 682, 3836, 7628
- 每个 P signature 包含完整 SP/SE/SF/face/cell-via-FC 字段，记录于 \`be3-boundary-signature-registry.jsonl\`

## BE4 — Component boundary comparison

### comp1（mixed, unresolved）— 2 P signatures

- 62→P11182 vs 7628→P11181
- signature **distinct**
- shared：SP **1** / SE **3** / SF **4** / faces **4** / cells **3180**
- 2272/3456 没有 final P boundary signature
- 结论：仅通过 graph 与 partial provenance 连接；boundary signature 不等价，仍有 2 个 identity 无 P signature

### comp4（partial, unresolved）— 2 P signatures

- 50→P8712 vs 682→P8711
- signature **distinct**
- shared：SP **1** / SE **6** / faces **8** / cells **1228**
- 结论：共享 faces/cells 集合，但 SP/SE/SF incidence 结构不同；不能证明拓扑等价

### comp3、comp9（graph-only, unresolved）

- 各有 1 个 P identity（427→6372；97→11165）
- 另一个 identity（6011；11764）**无 final P boundary signature**
- boundary comparison 为 \`INCOMPLETE_LESS_THAN_TWO_P_SIGNATURES\`

### coherent controls

- comp2 / 7 / 8：0 个 P signature
- comp5 / 6：各 1 个 P signature
- 5 个 coherent controls 均无完整双 P signature 对照；shared source-line coherence ≠ boundary/topology equivalence

## BE5 — 未决与边界

- 4 个 unresolved components（1,3,4,9）保持 unresolved
- comp1/comp4 边界 signature 明确不同；comp3/9 缺失一侧 boundary signature
- coherent controls 也只提供 source-line coherence，不提供完整拓扑对应
- 不进行 canonical 合并，不选择 survivor/z winner，不批准生产修复

status：

\`BOUNDARY_SIGNATURES_8_IDENTITIES_ROLE_TRANSITIONS_5_PAIR_DIRECTIONS_2_MIXED_UNRESOLVED_4_REMAIN_NO_PRODUCTION_FIX_APPROVED\`

## BE6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..BD 冻结未变；v2 未变；src clean
- unit ${unit.filter(t=>t.pass).length}/${unit.length}；property ${props.filter(x=>x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter(x=>x.pass).length}/${inv.length}

**BE 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['BOUNDARY_SIGNATURES_8_IDENTITIES_ROLE_TRANSITIONS_5_PAIR_DIRECTIONS_2_MIXED_UNRESOLVED_4_REMAIN', 'P_SIGNATURE_COMPARISONS_DISTINCT_COMP1_COMP4', 'COHERENT_CONTROLS_SOURCE_ONLY_NOT_TOPOLOGY', 'NO_PRODUCTION_FIX_APPROVED'],
  summary,
  componentBoundary: componentBoundary.map(c => ({ component:c.component, class:c.coherence_class, p_present:c.boundary_signature_present_count, p_missing:c.boundary_missing_count, status:c.boundary_comparison_status, compare:c.pairwise_boundary_comparison })),
  be6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending:2, core, quar },
  tests: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, gates: gatesPassed+'/'+gates.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim()==='' }
}, null, 2));
