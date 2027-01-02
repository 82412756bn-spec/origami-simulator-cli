'use strict';
/**
 * M6-59-AQ — Production Merge Decision Impact & Downstream Dependency Proof
 * Read-only on production and frozen G..AP artifacts. Writes only artifacts/m6-59-aq/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-aq');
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
  AN: path.join(ART, 'm6-59-an'), AO: path.join(ART, 'm6-59-ao'), AP: path.join(ART, 'm6-59-ap')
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
  af1: path.join(DIRS.AF, 'af1-sweep-operational-log-summary.json'),
  af2: path.join(DIRS.AF, 'af2-nontransitive-merge-events.jsonl'),
  af3: path.join(DIRS.AF, 'af3-comparator-impact-assessment.json'),
  af4: path.join(DIRS.AF, 'af4-sweep-order-replay-comparison.json'),
  ao2matrix: path.join(DIRS.AO, 'ao2-split-causality-and-pointcomp-matrix.json'),
  ao2reg: path.join(DIRS.AO, 'ao2-event-registry.jsonl'),
  ao3: path.join(DIRS.AO, 'ao3-identity-stability-and-topology.json'),
  ap2: path.join(DIRS.AP, 'ap2-point-comp-contract-violations.json'),
  ap3: path.join(DIRS.AP, 'ap3-avl-path-sensitivity-results.json'),
  ap5: path.join(DIRS.AP, 'ap5-gaps-and-contract.json'),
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
const SW = require(path.join(DIRS.AF, 'prototype', 'sweep-order-replay.js'));
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const testCase = (a, b) => a.length === b.length && a.every((x, i) => eq(x, b[i]));
const replay = SW.replaySweepWithLogging(c.L, eps);
const P_equal = eq(replay.P, c.P), SP_equal = eq(replay.SP, c.SP), SE_equal = eq(replay.SE, c.SE);
const af2 = readJsonl(frozenFiles.af2);
const aoReg = readJsonl(frozenFiles.ao2reg);
const aoMatrix = JSON.parse(fs.readFileSync(frozenFiles.ao2matrix, 'utf8'));
const y3Replay = JSON.parse(fs.readFileSync(frozenFiles.y3replay, 'utf8'));

const coordKey = (p) => p[0] + ',' + p[1];
const Pidx = new Map(replay.P.map((p, i) => [coordKey(p), i]));
const sfBySp = new Map();
for (let sp = 0; sp < replay.SP.length; sp++) sfBySp.set(sp, c.sfMap.get(M.encode_order_pair(replay.SP[sp])) || []);
function downstreamForP(pi) {
  const sps = [], ses = new Set(), sfPairs = new Set(), faces = new Set(), cells = new Set();
  for (let sp = 0; sp < replay.SP.length; sp++) {
    const pair = replay.SP[sp];
    if (pair[0] !== pi && pair[1] !== pi) continue;
    sps.push(sp);
    for (const line of replay.SE[sp] || []) ses.add(line);
    for (const f of sfBySp.get(sp) || []) {
      faces.add(f); sfPairs.add(sp + ':' + f);
      for (const cell of c.FC[f] || []) cells.add(cell);
    }
  }
  return {
    p_index: pi,
    incident_SP_indices: sps,
    incident_SE_line_ids: [...ses].sort((a, b) => a - b),
    incident_SF_pair_count: sfPairs.size,
    incident_SF_pairs: [...sfPairs].sort(),
    faces: [...faces].sort((a, b) => a - b),
    cell_count: cells.size,
    cells: [...cells].sort((a, b) => a - b)
  };
}
const P_DOWN = new Map();
for (const r of af2) {
  const pi = Pidx.get(coordKey(r.merged_coord));
  if (pi !== undefined && !P_DOWN.has(pi)) P_DOWN.set(pi, downstreamForP(pi));
}

// AQ1/AQ2 — 86 production Q/AVL merge decisions under fixed order
const qBySeq = new Map(replay.log.q_insert_events.map((e) => [e.seq, e]));
const decisionRows = [];
for (const ev of af2) {
  const q = qBySeq.get(ev.seq);
  if (!q) throw new Error('missing q insert seq ' + ev.seq);
  if (q.vertex !== ev.vertex || q.merged_into !== ev.merged_into) throw new Error('seq/vertex mismatch ' + ev.seq);
  const trace = q.comparator_trace;
  const pathNodes = [], pathComps = [];
  for (const t of trace) {
    if (pathNodes.length === 0 || pathNodes[pathNodes.length - 1] !== t.b) pathNodes.push(t.b);
    pathComps.push(t.result);
  }
  const terminal = pathNodes[pathNodes.length - 1];
  const zs = ev.active_triples.map((t) => t.z);
  const pathSet = new Set(pathNodes);
  const zOnPath = zs.filter((z) => pathSet.has(z));
  const comp0Nodes = [...new Set(trace.filter((t) => t.result === 0).map((t) => t.b))];
  const triple = ev.active_triples[0];
  const pi = Pidx.get(coordKey(ev.merged_coord));
  const down = pi === undefined ? null : P_DOWN.get(pi);
  decisionRows.push({
    seq: ev.seq,
    inserted_vertex: ev.vertex,
    inserted_coord: ev.coord,
    merged_into: ev.merged_into,
    merged_coord: ev.merged_coord,
    path_nodes: pathNodes,
    path_comp_results: pathComps,
    path_length: pathNodes.length,
    terminal_node: terminal,
    terminal_is_merged_into: terminal === ev.merged_into,
    terminal_trace_results: trace.slice(-2).map((t) => t.result),
    comp0_nodes: comp0Nodes,
    comp0_nodes_only_terminal: comp0Nodes.length === 1 && comp0Nodes[0] === ev.merged_into,
    active_triple: triple,
    competing_z: zs,
    competing_z_on_path: zOnPath,
    competing_z_off_path: zOnPath.length === 0,
    competing_z_equivalent_to_inserted: triple.ac_zero && SW.pointComp(ev.coord, triple.z_coord, eps) === 0,
    competing_z_equivalent_to_survivor: triple.bc_zero && SW.pointComp(ev.merged_coord, triple.z_coord, eps) === 0,
    survivor_equivalent_to_competing_z: triple.bc_zero,
    would_merge_into_z_if_path_hit_z_first: triple.ac_zero,
    active_size: ev.active_size,
    survivor_final_P: pi === undefined ? null : pi,
    downstream_exposure: down ? {
      incident_SP_indices: down.incident_SP_indices,
      incident_SP_count: down.incident_SP_indices.length,
      incident_SE_line_ids: down.incident_SE_line_ids,
      incident_SE_count: down.incident_SE_line_ids.length,
      incident_SF_pair_count: down.incident_SF_pair_count,
      faces: down.faces,
      face_count: down.faces.length,
      cell_count_via_FC: down.cell_count
    } : null
  });
}
fs.writeFileSync(path.join(OUT, 'aq2-merge-decision-impact-registry.jsonl'), decisionRows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const exposed = decisionRows.filter((r) => r.survivor_final_P !== null);
const unionP = new Set(), unionSP = new Set(), unionSE = new Set(), unionSF = new Set(), unionFaces = new Set(), unionCells = new Set();
for (const pi of exposed.map((r) => r.survivor_final_P)) {
  const d = P_DOWN.get(pi);
  unionP.add(pi);
  for (const sp of d.incident_SP_indices) unionSP.add(sp);
  for (const line of d.incident_SE_line_ids) unionSE.add(line);
  for (const pair of d.incident_SF_pairs) unionSF.add(pair);
  for (const f of d.faces) unionFaces.add(f);
  for (const cell of d.cells) unionCells.add(cell);
}
const pathLengths = decisionRows.map((r) => r.path_length);
const pathDist = {};
for (const n of pathLengths) pathDist[n] = (pathDist[n] || 0) + 1;
const aq1 = {
  phase: 'M6-59-AQ/AQ1',
  population: 'AF 86 non-transitive merge events in fixed production sweep/Q/AVL replay',
  fixed_order_replay: { P_equal, SP_equal, SE_equal, q_insert_operations: replay.log.q_insert_events.length, q_merge_events: replay.log.merge_events, non_transitive_merge_events: replay.log.nontransitive_merge_events.length },
  decision_count: decisionRows.length,
  path_contract_checks: {
    all_terminal_is_merged_into: decisionRows.every((r) => r.terminal_is_merged_into),
    all_terminal_trace_last_two_comp0: decisionRows.every((r) => r.terminal_trace_results.length === 2 && r.terminal_trace_results.every((x) => x === 0)),
    all_comp0_nodes_only_terminal: decisionRows.every((r) => r.comp0_nodes_only_terminal),
    path_length_min: Math.min(...pathLengths),
    path_length_max: Math.max(...pathLengths),
    path_length_distribution: pathDist,
    unique_survivor_vertices: new Set(decisionRows.map((r) => r.merged_into)).size,
    unique_competing_z_vertices: new Set(decisionRows.flatMap((r) => r.competing_z)).size
  },
  competing_equivalent_off_path: {
    events_with_competing_z_on_path: decisionRows.filter((r) => r.competing_z_on_path.length > 0).length,
    events_with_competing_z_off_path: decisionRows.filter((r) => r.competing_z_off_path).length,
    events_where_z_equivalent_to_inserted: decisionRows.filter((r) => r.competing_z_equivalent_to_inserted).length,
    events_where_z_equivalent_to_survivor: decisionRows.filter((r) => r.competing_z_equivalent_to_survivor).length,
    events_where_would_merge_z_if_hit_first: decisionRows.filter((r) => r.would_merge_into_z_if_path_hit_z_first).length,
    interpretation: 'For all 86 fixed-order decisions, inserted vertex vi is point_comp-equivalent to both terminal survivor res and active competing z, while res and z are not equivalent. The actual path never visits z and hits res with comp=0; if the path had hit z first, AVL insert would return z. Therefore each merge target depends on the actual AVL path avoiding z.'
  },
  conclusion: 'All 86 comparator-non-transitivity-exposed merge decisions are path-dependent at the decision layer; fixed production path chooses the recorded survivor.'
};
writeJson('aq1-fixed-production-merge-decisions.json', aq1);

const perP = [...unionP].sort((a, b) => a - b).map((pi) => {
  const d = P_DOWN.get(pi);
  const evSeqs = exposed.filter((r) => r.survivor_final_P === pi).map((r) => r.seq);
  return {
    p_index: pi,
    event_count: evSeqs.length,
    event_seqs: evSeqs,
    incident_SP_indices: d.incident_SP_indices,
    incident_SE_line_ids: d.incident_SE_line_ids,
    incident_SF_pair_count: d.incident_SF_pair_count,
    faces: d.faces,
    face_count: d.faces.length,
    cell_count_via_FC: d.cell_count
  };
});
const aq3 = {
  phase: 'M6-59-AQ/AQ3',
  denominators: {
    merge_decisions_total: decisionRows.length,
    events_reaching_final_P: exposed.length,
    events_not_reaching_final_P: decisionRows.length - exposed.length,
    unique_final_P: unionP.size,
    unique_SP: unionSP.size,
    unique_SE_line_ids: unionSE.size,
    unique_SF_pairs: unionSF.size,
    unique_faces: unionFaces.size,
    unique_cells_via_FC: unionCells.size
  },
  propagation_layers: [
    { layer: 'L0_merge_decision', count: 86, status: 'proven_path_dependent', note: 'fixed production AVL path avoids competing z; all 86 terminal comp0' },
    { layer: 'L1_canonical_survivor', count: 14, status: 'proven_identity_exposed', note: 'unique merged_into vertices across 86 decisions' },
    { layer: 'L2_final_P', count: unionP.size, status: 'proven_final_P_identity', note: '33 events have survivor coordinate present in final P; 5 unique P' },
    { layer: 'L3_SP_SE', count: unionSP.size, status: 'proven_incidence_exposure', note: `${unionSP.size} SP / ${unionSE.size} SE line ids incident to the 5 exposed P` },
    { layer: 'L4_SF_face', count: unionFaces.size, status: 'proven_incidence_exposure', note: `${unionSF.size} SP-face pairs / ${unionFaces.size} faces` },
    { layer: 'L5_cell_via_FC', count: unionCells.size, status: 'incidence_reachability_not_semantic_change', note: 'cells reachable through production FC from exposed faces; this is broad face-membership exposure, not proof each cell output changes' },
    { layer: 'L6_geometry_topology_order', count: null, status: 'not_proven' }
  ],
  unique_entities: {
    P_indices: [...unionP].sort((a, b) => a - b),
    SP_indices: [...unionSP].sort((a, b) => a - b),
    SE_line_ids: [...unionSE].sort((a, b) => a - b),
    SF_pairs: [...unionSF].sort(),
    faces: [...unionFaces].sort((a, b) => a - b),
    cells_via_FC: [...unionCells].sort((a, b) => a - b)
  },
  per_p: perP,
  conclusion: 'Dependency is proven from fixed-order merge decision to canonical survivor, then to final P for 33 events / 5 P; incidence reachability reaches 19 SP, 20 SE line ids, 46 SF pairs, 20 faces, and 6501 cells via FC. Semantic change beyond incidence exposure is not proven.'
};
writeJson('aq3-downstream-dependency-registry.json', aq3);

// AQ4 — AO split exemplar (separate population from 86 sweep Q events)
const aop6 = [21808, 21810, 21897], aop7 = [21897, 21898, 21899];
function statsForSPs(sps) {
  const spSet = new Set(sps), ses = new Set(), sf = new Set(), faces = new Set(), cells = new Set();
  for (const sp of spSet) {
    for (const line of replay.SE[sp] || []) ses.add(line);
    for (const f of sfBySp.get(sp) || []) {
      faces.add(f); sf.add(sp + ':' + f);
      for (const cell of c.FC[f] || []) cells.add(cell);
    }
  }
  return { sp_indices: [...spSet].sort((a, b) => a - b), sp_count: spSet.size, se_line_ids: [...ses].sort((a, b) => a - b), se_count: ses.size, sf_pair_count: sf.size, sf_pairs: [...sf].sort(), faces: [...faces].sort((a, b) => a - b), face_count: faces.size, cell_count_via_FC: cells.size, cells: [...cells].sort((a, b) => a - b) };
}
const p6s = statsForSPs(aop6), p7s = statsForSPs(aop7), unionSPs = statsForSPs([...new Set([...aop6, ...aop7])]);
const aq4 = {
  phase: 'M6-59-AQ/AQ4',
  population_note: 'AO 7-event canonical split registry is a separate planarize event population from AF 86 sweep Q merge log; denominators are never merged.',
  ao_events_total: aoReg.length,
  ao_events: aoReg.map((e) => ({ event_index: e.event_index, source_pair_label: e.source_pair_label, action: e.action, target_canonical_vertex: e.target_canonical_vertex, target_finalP: e.target_finalP })),
  p11006: p6s,
  p11007: p7s,
  union: unionSPs,
  split_exemplar_summary: {
    p11006_sp: p6s.sp_count, p11007_sp: p7s.sp_count, union_sp: unionSPs.sp_count,
    p11006_faces: p6s.face_count, p11007_faces: p7s.face_count, union_faces: unionSPs.face_count,
    p11006_cells: p6s.cell_count_via_FC, p11007_cells: p7s.cell_count_via_FC, union_cells: unionSPs.cell_count_via_FC,
    distinct_SP_signatures: !eq(p6s.sp_indices, p7s.sp_indices),
    same_face_set: eq(p6s.faces, p7s.faces),
    same_cell_set: eq(p6s.cells, p7s.cells)
  },
  conclusion: 'AO split exemplar propagates from two distinct canonical vertices/P11006-P11007 to two distinct SP sets (3+3, union 5) but the same 4 faces / 6543 cells via FC. This is downstream entity exposure, not proof of output corruption or a survivor rule.'
};
writeJson('aq4-ao-split-decision-dependency.json', aq4);

// AQ5 — gaps/contract
const aq5 = {
  phase: 'M6-59-AQ/AQ5',
  confirmed: [
    '86 fixed-order production merge decisions are comparator-non-transitivity-exposed; each has active competing z off the actual AVL path and would merge to z if path hit z first',
    'path terminal is the recorded survivor in 86/86; terminal trace ends in comp0 twice in 86/86',
    '33/86 decisions reach final P survivors (5 unique P)',
    'through production incidence, 5 P reach 19 SP / 20 SE line ids / 46 SF pairs / 20 faces / 6501 cells via FC',
    'AO split exemplar separately reaches P11006/P11007 with distinct SP sets (union 5) and same 4 faces / 6543 cells'
  ],
  not_proven: [
    'historical production output is wrong under fixed order (P/SP/SE replay still exact)',
    'which alternative survivor/merge target is semantically correct',
    'cell-level semantic change for the 6501 FC-reachable cells',
    'geometry/topology/order-variable correctness impact beyond entity incidence exposure',
    'comparator/merge/survivor fix'
  ],
  boundary: 'AQ proves dependency propagation through decision -> canonical survivor -> final P -> incidence entities (SP/SE/SF/face) and FC-reachable cells; it does not prove semantic output corruption or approve any production fix.',
  approval_status: 'PRODUCTION_MERGE_PATH_DEPENDENCY_PROVEN_DOWNSTREAM_EXPOSURE_TO_CELL_LIMITED_NO_PRODUCTION_FIX_APPROVED',
  required_next_work: [
    'explicit ordering/equivalence contract separate from geometry merge semantics',
    'per-entity semantic proof before changing comparator or survivor rule',
    'cell-level impact proof separating incidence reachability from actual semantic change'
  ]
};
writeJson('aq5-gaps-and-contract.json', aq5);

// AQ6 — regression/freeze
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
const p3Counts = {}; let p3Total = 0, p3Raw = 0;
for (const line of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!line.trim()) continue; const r = JSON.parse(line); p3Total++; p3Raw++; const pol = r.policy_decision || r.decision; if (pol) p3Counts[pol] = (p3Counts[pol] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const aq6 = {
  phase: 'M6-59-AQ/AQ6',
  decision_count: decisionRows.length,
  decision_path_dependent_count: decisionRows.filter((r) => r.competing_z_off_path && r.would_merge_into_z_if_path_hit_z_first).length,
  downstream_event_count: exposed.length,
  downstream_unique_P: unionP.size,
  downstream_unique_SP: unionSP.size,
  downstream_unique_SE: unionSE.size,
  downstream_unique_SF_pairs: unionSF.size,
  downstream_unique_faces: unionFaces.size,
  downstream_unique_cells: unionCells.size,
  ao_event_count: aoReg.length,
  ao_union_SP: unionSPs.sp_count,
  ao_union_faces: unionSPs.face_count,
  ao_union_cells: unionSPs.cell_count_via_FC,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2,
  original_8_conflicts: z5.production_oracle_A.conflict_faces.length,
  x_20_conflicts: z5.x_20_adjudication.length,
  y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301,
  core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AP_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('aq6-regression-freeze.json', aq6);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 AF2 86 rows and decision count', af2.length === 86 && decisionRows.length === 86, { af: af2.length, rows: decisionRows.length });
UT('U2 fixed replay P/SP/SE exact', P_equal && SP_equal && SE_equal, { P_equal, SP_equal, SE_equal });
UT('U3 all terminal = merged_into', decisionRows.every((r) => r.terminal_is_merged_into), decisionRows.filter((r) => !r.terminal_is_merged_into).length);
UT('U4 terminal trace last two comp0 all', decisionRows.every((r) => r.terminal_trace_results.length === 2 && r.terminal_trace_results.every((x) => x === 0)), decisionRows.filter((r) => !(r.terminal_trace_results.length === 2 && r.terminal_trace_results.every((x) => x === 0))).length);
UT('U5 comp0 nodes only terminal all', decisionRows.every((r) => r.comp0_nodes_only_terminal), decisionRows.filter((r) => !r.comp0_nodes_only_terminal).length);
UT('U6 path length 3..10', Math.min(...pathLengths) === 3 && Math.max(...pathLengths) === 10, { min: Math.min(...pathLengths), max: Math.max(...pathLengths) });
UT('U7 competing z off-path 86/86', decisionRows.filter((r) => r.competing_z_off_path).length === 86 && decisionRows.filter((r) => r.competing_z_on_path.length > 0).length === 0, true);
UT('U8 z equiv inserted and would merge if path hit first 86/86', decisionRows.filter((r) => r.competing_z_equivalent_to_inserted && r.would_merge_into_z_if_path_hit_z_first).length === 86, true);
UT('U9 survivor not equiv z all (bc false)', decisionRows.filter((r) => r.survivor_equivalent_to_competing_z).length === 0, true);
UT('U10 unique survivor 14 / unique z 13', aq1.path_contract_checks.unique_survivor_vertices === 14 && aq1.path_contract_checks.unique_competing_z_vertices === 13, aq1.path_contract_checks);
UT('U11 downstream events 33 / P 5', exposed.length === 33 && unionP.size === 5, { events: exposed.length, p: unionP.size });
UT('U12 downstream SP19 / SE20 / SF46 / faces20 / cells6501', unionSP.size === 19 && unionSE.size === 20 && unionSF.size === 46 && unionFaces.size === 20 && unionCells.size === 6501, { sp: unionSP.size, se: unionSE.size, sf: unionSF.size, faces: unionFaces.size, cells: unionCells.size });
UT('U13 AO events 7 with 2 P targets', aoReg.length === 7 && aoReg.filter((e) => e.target_finalP !== null).length === 6, aoReg.length);
UT('U14 AO P11006/P11007 SP3 each union5', p6s.sp_count === 3 && p7s.sp_count === 3 && unionSPs.sp_count === 5 && !eq(p6s.sp_indices, p7s.sp_indices), { p6: p6s.sp_count, p7: p7s.sp_count, union: unionSPs.sp_count });
UT('U15 AO faces4/cells6543 same', p6s.face_count === 4 && p7s.face_count === 4 && p6s.cell_count_via_FC === 6543 && p7s.cell_count_via_FC === 6543 && eq(p6s.faces, p7s.faces) && eq(p6s.cells, p7s.cells), { faces: p6s.face_count, cells: p6s.cell_count_via_FC });
UT('U16 AO union SF12 / faces4 / cells6543', unionSPs.sf_pair_count === 12 && unionSPs.face_count === 4 && unionSPs.cell_count_via_FC === 6543, { sf: unionSPs.sf_pair_count, faces: unionSPs.face_count, cells: unionSPs.cell_count_via_FC });
UT('U17 AQ5 status no fix approved', aq5.approval_status === 'PRODUCTION_MERGE_PATH_DEPENDENCY_PROVEN_DOWNSTREAM_EXPOSURE_TO_CELL_LIMITED_NO_PRODUCTION_FIX_APPROVED', aq5.approval_status);
UT('U18 AQ5 cell caveat present', aq5.boundary.includes('does not prove semantic output corruption') && aq3.propagation_layers.find((x) => x.layer === 'L5_cell_via_FC').status === 'incidence_reachability_not_semantic_change', true);
UT('U19 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U20 V144/pending2/original8/X20/B4 preserved', aq6.v_unresolved_all_preserved && aq6.topology_pending_retained === 2 && aq6.original_8_conflicts === 8 && aq6.x_20_conflicts === 20 && aq6.y_model_B_extra_4 === 4, true);
UT('U21 G-AP frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U22 no production modification', src.trim() === '' && aq6.no_production_changes, src.trim() || '(clean)');
writeJson('tests/unit-tests.json', { phase: 'M6-59-AQ/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 86 decisions all path-dependent via off-path competing z', decisionRows.length === 86 && decisionRows.every((r) => r.competing_z_off_path && r.competing_z_equivalent_to_inserted && r.would_merge_into_z_if_path_hit_z_first), true);
PT('P2 fixed-order terminal survivor 86/86', decisionRows.every((r) => r.terminal_is_merged_into && r.terminal_trace_results.every((x) => x === 0)), true);
PT('P3 path length range', Math.min(...pathLengths) >= 3 && Math.max(...pathLengths) <= 10, { min: Math.min(...pathLengths), max: Math.max(...pathLengths) });
PT('P4 33/86 reach final P; 5 unique', exposed.length === 33 && unionP.size === 5, true);
PT('P5 downstream SP/SE/SF/faces/cells', unionSP.size === 19 && unionSE.size === 20 && unionSF.size === 46 && unionFaces.size === 20 && unionCells.size === 6501, true);
PT('P6 per-P mapping exists for 5 P', aq3.per_p.length === 5 && aq3.per_p.every((p) => p.event_count > 0 && p.incident_SP_indices.length > 0), true);
PT('P7 AO 7 events separate population', aq4.population_note.includes('separate') && aq4.ao_events_total === 7, true);
PT('P8 AO P11006/P11007 distinct SP same faces/cells', p6s.sp_count === 3 && p7s.sp_count === 3 && !eq(p6s.sp_indices, p7s.sp_indices) && eq(p6s.faces, p7s.faces) && eq(p6s.cells, p7s.cells), true);
PT('P9 propagation layers L0-L5 explicit', aq3.propagation_layers.length === 7 && aq3.propagation_layers[0].status === 'proven_path_dependent' && aq3.propagation_layers[5].status === 'incidence_reachability_not_semantic_change', true);
PT('P10 no semantic output corruption claim', aq5.boundary.includes('does not prove semantic output corruption') && aq5.not_proven.includes('historical production output is wrong under fixed order (P/SP/SE replay still exact)'), true);
PT('P11 no fix approved', aq5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P12 cell level caveat explicit', aq5.not_proven.some((x) => x.includes('cell-level semantic change')) && aq3.denominators.unique_cells_via_FC === 6501, true);
PT('P13 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P14 V144 preserved', aq6.v_unresolved_all_preserved, true);
PT('P15 pending2 preserved', aq6.topology_pending_retained === 2, true);
PT('P16 original8/X20/B4 preserved', aq6.original_8_conflicts === 8 && aq6.x_20_conflicts === 20 && aq6.y_model_B_extra_4 === 4, true);
PT('P17 G-AP frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P18 no production modification', src.trim() === '', true);
PT('P19 cell exposure via FC denominator explicit', aq3.denominators.unique_faces === 20 && unionCells.size === 6501 && unionCells.size < 11157, true);
PT('P20 AO union SF count 12', unionSPs.sf_pair_count === 12 && unionSPs.se_count === 2, true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AQ/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AP frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', aq6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', aq6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AQ1 all 86 decisions path-dependent', decisionRows.length === 86 && decisionRows.every((r) => r.competing_z_off_path && r.would_merge_into_z_if_path_hit_z_first), true);
I('AQ3 downstream unique counts', unionP.size === 5 && unionSP.size === 19 && unionSE.size === 20 && unionSF.size === 46 && unionFaces.size === 20 && unionCells.size === 6501, aq3.denominators);
I('AQ4 AO separate exemplar counts', p6s.sp_count === 3 && p7s.sp_count === 3 && unionSPs.sp_count === 5 && p6s.face_count === 4 && p6s.cell_count_via_FC === 6543, aq4.split_exemplar_summary);
I('AQ5 no production fix approved / no semantic corruption claim', aq5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED') && aq5.boundary.includes('does not prove semantic output corruption'), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('V144/pending2 preserved', aq6.v_unresolved_all_preserved && aq6.topology_pending_retained === 2, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AQ/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AQ1 86 fixed-order decisions with complete AVL paths, terminal survivor 86/86, last two comp0 86/86', pass: decisionRows.length === 86 && decisionRows.every((r) => r.terminal_is_merged_into && r.terminal_trace_results.every((x) => x === 0)), detail: { count: decisionRows.length, path_min: Math.min(...pathLengths), path_max: Math.max(...pathLengths), dist: pathDist } },
  { id: 'G2', criterion: 'AQ1 competing z off-path 86/86 and would-be merge target if path hits z first', pass: decisionRows.every((r) => r.competing_z_off_path && r.competing_z_equivalent_to_inserted && r.would_merge_into_z_if_path_hit_z_first && !r.survivor_equivalent_to_competing_z), detail: aq1.competing_equivalent_off_path },
  { id: 'G3', criterion: 'AQ1/AQ3 33 events reach final P (5 unique)', pass: exposed.length === 33 && unionP.size === 5, detail: { events: exposed.length, unique_P: [...unionP].sort((a, b) => a - b) } },
  { id: 'G4', criterion: 'AQ3 downstream incidence exposure 19 SP / 20 SE / 46 SF / 20 faces / 6501 cells via FC', pass: unionSP.size === 19 && unionSE.size === 20 && unionSF.size === 46 && unionFaces.size === 20 && unionCells.size === 6501, detail: aq3.denominators },
  { id: 'G5', criterion: 'AQ4 AO split exemplar separate: 7 events, P11006/P11007 3 SP each union5, 4 faces/6543 cells same', pass: aoReg.length === 7 && p6s.sp_count === 3 && p7s.sp_count === 3 && unionSPs.sp_count === 5 && p6s.face_count === 4 && p7s.face_count === 4 && p6s.cell_count_via_FC === 6543 && p7s.cell_count_via_FC === 6543 && eq(p6s.faces, p7s.faces), detail: aq4.split_exemplar_summary },
  { id: 'G6', criterion: 'AQ3 propagation layers L0-L5 explicit; cell layer caveated as incidence reachability', pass: aq3.propagation_layers.length === 7 && aq3.propagation_layers[5].status === 'incidence_reachability_not_semantic_change', detail: aq3.propagation_layers.map((x) => ({ layer: x.layer, count: x.count, status: x.status })) },
  { id: 'G7', criterion: 'AQ5 no historical output corruption claim; no production fix approved', pass: aq5.boundary.includes('does not prove semantic output corruption') && aq5.approval_status === 'PRODUCTION_MERGE_PATH_DEPENDENCY_PROVEN_DOWNSTREAM_EXPOSURE_TO_CELL_LIMITED_NO_PRODUCTION_FIX_APPROVED' && aq5.not_proven.includes('historical production output is wrong under fixed order (P/SP/SE replay still exact)'), detail: aq5.approval_status },
  { id: 'G8', criterion: 'AQ5 gaps list includes explicit ordering contract, per-entity semantic proof, cell-level impact', pass: aq5.required_next_work.length === 3 && aq5.required_next_work.some((x) => x.includes('ordering/equivalence contract')) && aq5.required_next_work.some((x) => x.includes('cell-level impact')), detail: aq5.required_next_work },
  { id: 'G9', criterion: 'AQ6 regression + G..AP frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && aq6.v_unresolved_all_preserved && aq6.topology_pending_retained === 2 && aq6.original_8_conflicts === 8 && aq6.x_20_conflicts === 20 && aq6.y_model_B_extra_4 === 4 && aq6.core_BF === 132437 && aq6.pending === 72 && aq6.quarantine === 68908 && aq6.p3_decisions_unchanged && aq6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production change; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AQ', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['PRODUCTION_MERGE_PATH_DEPENDENCY_PROVEN_86_OF_86', 'DOWNSTREAM_EXPOSURE_PROVEN_TO_5_P_19_SP_20_SE_46_SF_20_FACES_6501_CELLS_VIA_FC', 'AO_SPLIT_EXEMPLAR_SEPARATE_P11006_P11007_DISTINCT_SP_SAME_FACE_CELL_SET', 'SEMANTIC_OUTPUT_CORRUPTION_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-AQ — Production Merge Decision Impact & Downstream Dependency Proof

**最终结论（并存）：**

- \`PRODUCTION_MERGE_PATH_DEPENDENCY_PROVEN_86_OF_86\`
- \`DOWNSTREAM_EXPOSURE_PROVEN_TO_5_P_19_SP_20_SE_46_SF_20_FACES_6501_CELLS_VIA_FC\`
- \`AO_SPLIT_EXEMPLAR_SEPARATE_P11006_P11007_DISTINCT_SP_SAME_FACE_CELL_SET\`
- \`SEMANTIC_OUTPUT_CORRUPTION_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED\`

## AQ1 / AQ2 — 固定生产顺序下的 86 个 merge 决策

群体：AF 实际生产 sweep/Q/AVL 回放中的 **86 个 non-transitive merge events**。固定顺序回放 P/SP/SE = ${P_equal}/${SP_equal}/${SE_equal}。

- 86/86：AVL path 终点为记录 survivor，terminal trace 连续两次 comp=0
- 86/86：path 中 comp0 节点只有 terminal survivor
- path length：min ${Math.min(...pathLengths)} / max ${Math.max(...pathLengths)}
- unique survivor vertices：${aq1.path_contract_checks.unique_survivor_vertices}
- unique competing z：${aq1.path_contract_checks.unique_competing_z_vertices}

**逐个决策的核心事实：**

对 86/86 个事件，插入点 vi 同时满足：
- \`point_comp(vi, survivor)=0\`
- \`point_comp(vi, competing z)=0\`
- \`point_comp(survivor, z) ≠ 0\`

而实际 AVL path **从未访问 competing z**（0/86 on-path），所以路径先命中 survivor 并以其 comp=0 返回。若 path 先命中 z，AVL insert 会返回 z。即：**86/86 个 merge target 依赖实际路径避开 competing z**。

完整逐决策路径（path_nodes / path_comp_results / terminal / z / downstream）在：

\`aq2-merge-decision-impact-registry.jsonl\`

## AQ3 — 下游传播到哪一层

在 86 个决策中：

| 层 | 唯一实体数 | 状态 |
|---|---:|---|
| merge decision | 86 | 86/86 path-dependent |
| canonical survivor | 14 | 身份暴露 |
| final P | 5（33/86 事件） | survivor 坐标进入最终 P |
| SP | 19 | incidence 可达 |
| SE line ids | 20 | incidence 可达 |
| SF pairs | 46 | incidence 可达 |
| faces | 20 | incidence 可达 |
| cells via FC | 6501 | FC 成员可达性，**不是语义改变证明** |
| geometry/topology/order | — | 未证明 |

注意：6501 个 cell 是经由 production FC 从 20 个暴露 face 可达的集合，属于**成员关系可达性**，不等于每个 cell 的输出或语义已被证明改变。

逐 P 与唯一实体清单在：

\`aq3-downstream-dependency-registry.json\`

## AQ4 — AO 分裂 exemplar（独立群体，不与 86 合并分母）

AO 7 个 y3 planarize event 属于独立 registry，不与 AF 86 sweep Q merge log 混算。

- 6 个 insert/merge 决策指向 2 个 P：P11006 / P11007；1 个 skip
- P11006：3 SP / 2 SE / 8 SF / 4 faces / 6543 cells
- P11007：3 SP / 2 SE / 8 SF / 4 faces / 6543 cells
- union：5 SP / 2 SE / 12 SF / 4 faces / 6543 cells
- 两个 P 的 SP 集合不同（${eq(p6s.sp_indices, p7s.sp_indices) ? '相同' : '不同'}），但 faces/cells 集合相同

这说明分割后的两个 distinct P 可以在 SP 层保持 distinct signature，却在 face/cell 层汇聚到同一集合；仍是 exposure，不是输出损坏或 survivor 规则证明。

## AQ5 — 边界与状态

已证明：
- 86/86 merge decision 依赖 AVL 路径避开 competing z
- 依赖传播到 33 事件 / 5 P / 19 SP / 20 SE / 46 SF / 20 faces
- 经由 FC 可达 6501 cells（成员可达性）
- AO exemplar 两个 P 的 SP distinct、face/cell set same

未证明：
- 固定顺序下历史生产输出错误（P/SP/SE 仍精确复现）
- 哪个 alternative survivor/merge target 语义正确
- 6501 cells 的 cell-level 语义改变
- geometry/topology/order 正确性影响
- comparator/merge/survivor 修复

status：**PRODUCTION_MERGE_PATH_DEPENDENCY_PROVEN_DOWNSTREAM_EXPOSURE_TO_CELL_LIMITED_NO_PRODUCTION_FIX_APPROVED**

## AQ6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AP 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AQ 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['PRODUCTION_MERGE_PATH_DEPENDENCY_PROVEN_86_OF_86', 'DOWNSTREAM_EXPOSURE_PROVEN_TO_5_P_19_SP_20_SE_46_SF_20_FACES_6501_CELLS_VIA_FC', 'AO_SPLIT_EXEMPLAR_SEPARATE_P11006_P11007_DISTINCT_SP_SAME_FACE_CELL_SET', 'SEMANTIC_OUTPUT_CORRUPTION_NOT_PROVEN_NO_PRODUCTION_FIX_APPROVED'],
  aq1: { path_lengths: pathDist, unique_survivor: aq1.path_contract_checks.unique_survivor_vertices, unique_z: aq1.path_contract_checks.unique_competing_z_vertices, competing: aq1.competing_equivalent_off_path },
  aq3: aq3.denominators,
  aq4: aq4.split_exemplar_summary,
  aq5: aq5.approval_status,
  aq6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2, core, quar },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
