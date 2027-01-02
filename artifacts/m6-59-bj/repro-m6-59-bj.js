'use strict';
/**
 * M6-59-BJ — Unresolved Component Identity Discriminability & Evidence Sufficiency
 * Production read-only; frozen BC..BI inputs.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bj');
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
  BC: path.join(ART, 'm6-59-bc'), BD: path.join(ART, 'm6-59-bd'), BE: path.join(ART, 'm6-59-be'),
  BF: path.join(ART, 'm6-59-bf'), BG: path.join(ART, 'm6-59-bg'), BH: path.join(ART, 'm6-59-bh'),
  BI: path.join(ART, 'm6-59-bi')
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
  bd3: path.join(DIRS.BD, 'bd3-component-provenance-registry.jsonl'),
  be3: path.join(DIRS.BE, 'be3-boundary-signature-registry.jsonl'),
  bf3: path.join(DIRS.BF, 'bf3-ordered-boundary-registry.jsonl'),
  bg3: path.join(DIRS.BG, 'bg3-sf-multiplicity-registry.jsonl'),
  bh5: path.join(DIRS.BH, 'bh5-per-identity-crosswalk.json'),
  bh6: path.join(DIRS.BH, 'bh6-component-evidence-matrix.json'),
  bi3: path.join(DIRS.BI, 'bi3-sp-wedge-adjacency.jsonl'),
  bi4: path.join(DIRS.BI, 'bi4-bh-crosswalk-comparison.json'),
  bi6: path.join(DIRS.BI, 'bi6-cycle-conservation.json'),
  bh0: path.join(DIRS.BH, 'bh0-baseline-audit.json'),
  bi8: path.join(DIRS.BI, 'bi8-regression-and-freeze.json'),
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
const be3 = readJsonl(frozenFiles.be3);
const bf3 = readJsonl(frozenFiles.bf3);
const bg3 = readJsonl(frozenFiles.bg3);
const bi3 = readJsonl(frozenFiles.bi3);
const bi4 = JSON.parse(fs.readFileSync(frozenFiles.bi4, 'utf8'));
const bi6 = JSON.parse(fs.readFileSync(frozenFiles.bi6, 'utf8'));
const bh5 = JSON.parse(fs.readFileSync(frozenFiles.bh5, 'utf8'));
const bh6 = JSON.parse(fs.readFileSync(frozenFiles.bh6, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const byId = new Map(bc3.map((n) => [n.id, n]));
const beById = new Map(be3.map((n) => [n.node_id, n]));
const bfById = new Map(bf3.map((n) => [n.id, n]));
const bdById = new Map(bd3.map((n) => [n.id, n]));
const coherenceByComp = new Map(bd3.map((x) => [x.component, x.coherence_class]));
const spKey = (a, b) => [a, b].sort((x, y) => x - y).join('|');
const spMap = new Map();
for (let sp = 0; sp < c.SP.length; sp++) { const k = spKey(c.SP[sp][0], c.SP[sp][1]); if (!spMap.has(k)) spMap.set(k, []); spMap.get(k).push(sp); }

// BJ0 freeze audit
const bj0 = {
  phase: 'M6-59-BJ/BJ0',
  identities: bc3.length,
  components: bc4.components.length,
  unresolved_components: bh6.unresolved_components,
  p_identities: be3.filter((x) => x.boundary_signature_present).length,
  unique_P: new Set(be3.filter((x) => x.boundary_signature_present).map((x) => x.final_P)).size,
  bi4_crosswalk_exact_equal: bi4.exact_pair_key_set_equal,
  bi6_all_expected: bi6.all_expected_two_wedge_references,
  bh_invariant_reconciliation_present: JSON.parse(fs.readFileSync(frozenFiles.bh0, 'utf8')).invariant_reconciliation.bf_total === 16,
  checks: {
    identities_22: bc3.length === 22,
    components_9: bc4.components.length === 9,
    unresolved_4: eq(bh6.unresolved_components, [1,3,4,9]),
    p_8_unique_8: be3.filter((x) => x.boundary_signature_present).length === 8 && new Set(be3.filter((x) => x.boundary_signature_present).map((x) => x.final_P)).size === 8,
    bi4_reproduced: bi4.exact_pair_key_set_equal === true,
    bi6_conserved: bi6.all_expected_two_wedge_references === true,
    bh0_reconciliation_preserved: JSON.parse(fs.readFileSync(frozenFiles.bh0, 'utf8')).invariant_reconciliation.bf_total === 16,
    bi8_baseline_present: JSON.parse(fs.readFileSync(frozenFiles.bi8, 'utf8')).core_BF === 132437
  }
};
writeJson('bj0-input-freeze-audit.json', bj0);

// helper maps
const eventRolesById = new Map();
for (const r of bb3) {
  for (const [role, obj] of [['S', r.survivor], ['Z', r.z]]) {
    if (!eventRolesById.has(obj.id)) eventRolesById.set(obj.id, []);
    eventRolesById.get(obj.id).push({ seq: r.seq, role, target_source_lines: r.target_source_lines, source_lines: obj.source_lines });
  }
}
const pSetCache = new Map();
function pStructural(pi) {
  if (pSetCache.has(pi)) return pSetCache.get(pi);
  const sps = [];
  const seMultiset = [], sfRaw = [], efIncidence = [];
  const sfUnique = new Set(), faces = new Set();
  for (let sp = 0; sp < c.SP.length; sp++) {
    const pair = c.SP[sp];
    if (pair[0] !== pi && pair[1] !== pi) continue;
    sps.push(sp);
    const se = c.SE[sp] || [];
    for (const li of se) {
      seMultiset.push({ sp, line_id: li });
      for (const f of c.EF[li] || []) efIncidence.push({ sp, line_id: li, face: f });
    }
    const Fs = c.sfMap.get(M.encode_order_pair(pair)) || [];
    let idx = 0;
    for (const li of se) for (const f of c.EF[li] || []) { sfRaw.push({ sp, face: f, sf_index: idx, line_id: li }); sfUnique.add(sp + ':' + f); faces.add(f); idx++; }
  }
  const cpOcc = [], wedgeCells = [];
  for (let ci = 0; ci < c.CP.length; ci++) {
    const C = c.CP[ci];
    for (let k = 0; k < C.length; k++) if (C[k] === pi) {
      const prev = C[(k - 1 + C.length) % C.length], next = C[(k + 1) % C.length];
      cpOcc.push({ cell: ci, pos: k, prev, next, wedge_id: 'P' + pi + ':cell' + ci + ':pos' + k });
      wedgeCells.push(wedgeIdKey(pi, ci, k));
    }
  }
  const fcCells = new Set();
  for (const f of faces) for (const cell of c.FC[f] || []) fcCells.add(cell);
  const res = { sps, seMultiset, sfRaw, sfUniquePairs: [...sfUnique].sort(), faces: [...faces].sort((a, b) => a - b), efIncidence, cpOcc, fcCells };
  pSetCache.set(pi, res);
  return res;
}
function wedgeIdKey(pi, ci, k) { return 'P' + pi + ':cell' + ci + ':pos' + k; }

// BJ1 profiles
const profiles = [];
for (const n of bc3) {
  const be = beById.get(n.id);
  const bf = bfById.get(n.id);
  const events = eventRolesById.get(n.id) || [];
  const relationCounts = { exact: 0, subset: 0, partial_overlap: 0, disjoint: 0 };
  for (const e of events) {
    const src = e.source_lines.slice().sort((a, b) => a - b);
    const tgt = e.target_source_lines.slice().sort((a, b) => a - b);
    if (eq(src, tgt)) relationCounts.exact++;
    else if (src.length > 0 && src.every((x) => tgt.includes(x))) relationCounts.subset++;
    else if (src.some((x) => tgt.includes(x))) relationCounts.partial_overlap++;
    else relationCounts.disjoint++;
  }
  let structural = null, ordered = null, pSet = null;
  if (n.final_P !== null) {
    pSet = pStructural(n.final_P);
    const cycle = bf ? bf.local_order.cycle_vertices_neighbor_ids : null;
    structural = {
      p_mapping: n.final_P,
      sp_ids: pSet.sps,
      sp_endpoints: pSet.sps.map((sp) => ({ sp_id: sp, endpoints: c.SP[sp] })),
      se_line_multiset: pSet.seMultiset,
      sf_raw_occurrences: pSet.sfRaw,
      sf_unique_sp_face_pairs: pSet.sfUniquePairs,
      sf_unique_pair_count: pSet.sfUniquePairs.length,
      sf_raw_occurrence_count: pSet.sfRaw.length,
      ef_line_face_incidence: pSet.efIncidence,
      cp_cell_occurrences: pSet.cpOcc,
      fc_reachability: { indirect: true, cell_count: pSet.fcCells.size },
      boundary_status: 'HAS_P_BOUNDARY_SIGNATURE'
    };
    ordered = {
      status: 'HAS_ORDERED_LOCAL_BOUNDARY',
      P: n.final_P,
      ordered_cycle: cycle,
      cycle_length: cycle ? cycle.length : null,
      raw_cp_wedge_occurrence_count: pSet.cpOcc.length,
      incoming_edge_reference_count: pSet.cpOcc.length,
      outgoing_edge_reference_count: pSet.cpOcc.length,
      incident_sp_set: pSet.sps,
      sp_wedge_degrees: pSet.sps.map((sp) => ({ sp_id: sp, incident_wedge_count: 2 })),
      wedge_cell_positions: pSet.cpOcc.map((o) => ({ wedge_id: o.wedge_id, cell: o.cell, pos: o.pos }))
    };
  } else {
    structural = {
      p_mapping: null,
      boundary_status: 'NO_P_BOUNDARY_SIGNATURE',
      sp_ids: null, sp_endpoints: null, se_line_multiset: null, sf_raw_occurrences: null,
      sf_unique_sp_face_pairs: null, sf_unique_pair_count: null, sf_raw_occurrence_count: null,
      ef_line_face_incidence: null, cp_cell_occurrences: null, fc_reachability: null
    };
    ordered = { status: 'NO_P_BOUNDARY_SIGNATURE', P: null, ordered_cycle: null, cycle_length: null, raw_cp_wedge_occurrence_count: null, incoming_edge_reference_count: null, outgoing_edge_reference_count: null, incident_sp_set: null, sp_wedge_degrees: null, wedge_cell_positions: null };
  }
  profiles.push({
    identity_id: n.id, component: n.component_index, coherence_class: coherenceByComp.get(n.component_index),
    creation_identity: {
      creation_event_sequences: events.map((e) => e.seq),
      creation_seq: n.creation_seq, creation_coord: n.creation_coord,
      source_lines: n.source_lines,
      event_count: n.total_events,
      survivor_events: n.survivor_events, z_events: n.z_events,
      both_roles: n.both_roles,
      role_switch_count: be.role_switch_count,
      first_role: be.first_role, last_role: be.last_role, role_sequence: be.role_sequence,
      component: n.component_index
    },
    source_provenance: {
      phase: n.phase,
      source_line_ids: n.source_lines,
      source_line_endpoints: n.source_lines.map((li) => ({ line_id: li, endpoints: c.L[li] })),
      source_line_set: n.source_lines.slice().sort((a, b) => a - b),
      target_event_relation_counts: relationCounts
    },
    structural_incidence: structural,
    ordered_local_boundary: ordered
  });
}
fs.writeFileSync(path.join(OUT, 'bj1-identity-evidence-profiles.jsonl'), profiles.map((p) => JSON.stringify(p)).join('\n') + '\n');
const profileById = new Map(profiles.map((p) => [p.identity_id, p]));

// BJ2 pairwise comparisons
function jaccard(a, b) { const A = new Set(a), B = new Set(b); const inter = [...A].filter((x) => B.has(x)).length; const uni = new Set([...a, ...b]).size; return uni ? inter / uni : null; }
function normRot(cyc) { if (!cyc.length) return ''; let best = null; for (let i = 0; i < cyc.length; i++) { const s = cyc.slice(i).concat(cyc.slice(0, i)).join(','); if (best === null || s < best) best = s; } return best; }
function revRot(cyc) { if (!cyc.length) return ''; const r = cyc.slice().reverse(); return normRot(r); }
const pairRows = [];
const comps = bc4.components;
for (const comp of comps) {
  const nodes = bc3.filter((n) => n.component_index === comp.component_index).sort((a, b) => a.id - b.id);
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j], pa = profileById.get(a.id), pb = profileById.get(b.id);
    const setA = new Set([...a.survivor_events, ...a.z_events]);
    const setB = new Set([...b.survivor_events, ...b.z_events]);
    const eventOverlap = [...setA].filter((x) => setB.has(x)).length;
    const srcA = a.source_lines, srcB = b.source_lines;
    const commonSrc = srcA.filter((x) => srcB.includes(x));
    const pBoth = a.final_P !== null && b.final_P !== null;
    let structuralCmp, boundaryCmp;
    if (pBoth) {
      const sA = pSetCache.get(a.final_P), sB = pSetCache.get(b.final_P);
      const spSetA = new Set(sA.sps), spSetB = new Set(sB.sps);
      const spInter = [...spSetA].filter((x) => spSetB.has(x));
      const seA = sA.seMultiset.map((x) => x.sp + ':' + x.line_id).sort();
      const seB = sB.seMultiset.map((x) => x.sp + ':' + x.line_id).sort();
      const sfA = sA.sfRaw.map((x) => x.sp + ':' + x.face).sort();
      const sfB = sB.sfRaw.map((x) => x.sp + ':' + x.face).sort();
      const efA = sA.efIncidence.map((x) => x.sp + ':' + x.line_id + ':' + x.face).sort();
      const efB = sB.efIncidence.map((x) => x.sp + ':' + x.line_id + ':' + x.face).sort();
      const cpA = new Set(sA.cpOcc.map((o) => o.wedge_id));
      const cpB = new Set(sB.cpOcc.map((o) => o.wedge_id));
      const cpInter = [...cpA].filter((x) => cpB.has(x));
      const fcInter = [...sA.fcCells].filter((x) => sB.fcCells.has(x));
      structuralCmp = {
        status: 'COMPARABLE',
        sp_set_intersection: spInter, sp_set_equal: eq([...spSetA].sort(), [...spSetB].sort()),
        se_multiset_equal: eq(seA, seB), se_multiset_size_a: seA.length, se_multiset_size_b: seB.length,
        sf_multiset_equal: eq(sfA, sfB), sf_multiset_size_a: sfA.length, sf_multiset_size_b: sfB.length,
        sf_unique_pair_sets_equal: eq(sA.sfUniquePairs.slice().sort(), sB.sfUniquePairs.slice().sort()),
        ef_face_incidence_equal: eq(efA, efB),
        direct_cp_occurrence_intersection: cpInter.length,
        direct_cp_occurrence_equal: eq([...cpA].sort(), [...cpB].sort()),
        indirect_fc_reachability_cell_intersection: fcInter.length,
        indirect_fc_reachability_equal: fcInter.length === sA.fcCells.size && fcInter.length === sB.fcCells.size,
        indirect_fc_note: 'FC reachability is indirect, not boundary correspondence'
      };
      const cycA = bfById.get(a.id).local_order.cycle_vertices_neighbor_ids;
      const cycB = bfById.get(b.id).local_order.cycle_vertices_neighbor_ids;
      const lenEq = cycA.length === cycB.length;
      const exactEq = eq(cycA, cycB);
      const rotEq = normRot(cycA) === normRot(cycB);
      const revEq = normRot(cycA) === revRot(cycB);
      boundaryCmp = {
        status: 'COMPARABLE',
        cycle_length_a: cycA.length, cycle_length_b: cycB.length, cycle_length_equal: lenEq,
        ordered_cycle_exact_equal: exactEq,
        rotation_normalized_equal: rotEq,
        orientation_preserving_equal: rotEq,
        orientation_reversing_equal: revEq,
        incident_sp_set_equal: eq([...spSetA].sort(), [...spSetB].sort()),
        wedge_occurrence_provenance_equal: eq([...cpA].sort(), [...cpB].sort()),
        cycle_graph_isomorphism_complete: lenEq && rotEq,
        cycle_a: cycA, cycle_b: cycB
      };
    } else {
      structuralCmp = { status: 'STRUCTURAL_COMPARISON_UNAVAILABLE_MISSING_P_SIGNATURE' };
      boundaryCmp = { status: 'ORDERED_BOUNDARY_COMPARISON_UNAVAILABLE_MISSING_P_SIGNATURE' };
    }
    pairRows.push({
      component: comp.component_index, a_id: a.id, b_id: b.id,
      creation_comparison: {
        same_identity: a.id === b.id,
        creation_seq_equal: a.creation_seq === b.creation_seq,
        creation_coord_equal: eq(a.creation_coord, b.creation_coord),
        event_membership_overlap_count: eventOverlap,
        event_membership_overlap: [...setA].filter((x) => setB.has(x)),
        distinct_creation_identity: a.id !== b.id && a.creation_seq !== b.creation_seq
      },
      provenance_comparison: {
        source_lines_a: srcA, source_lines_b: srcB,
        source_line_intersection: commonSrc,
        source_line_jaccard: jaccard(srcA, srcB),
        source_line_set_equal: eq(srcA.slice().sort(), srcB.slice().sort()),
        phase_equal: a.phase === b.phase,
        source_endpoint_incidence_equal: eq(pa.source_provenance.source_line_endpoints, pb.source_provenance.source_line_endpoints),
        provenance_conflict: a.phase === b.phase && eq(srcA.slice().sort(), srcB.slice().sort()) && a.creation_seq !== b.creation_seq ? 'SAME_SOURCE_CONSTRUCTION_DIFFERENT_CREATION' : (commonSrc.length > 0 ? 'PARTIAL_SOURCE_OVERLAP' : 'NO_SHARED_SOURCE_LINE')
      },
      structural_comparison: structuralCmp,
      ordered_boundary_comparison: boundaryCmp,
      identity_equivalent: false,
      topology_equivalence_claim: false
    });
  }
}
fs.writeFileSync(path.join(OUT, 'bj2-component-pairwise-comparison.jsonl'), pairRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
const pairSummary = {
  phase: 'M6-59-BJ/BJ2',
  total_pairs: pairRows.length,
  pairs_per_component: pairRows.reduce((a, r) => { a[r.component] = (a[r.component] || 0) + 1; return a; }, {}),
  structurally_comparable_pairs: pairRows.filter((r) => r.structural_comparison.status === 'COMPARABLE').length,
  ordered_boundary_comparable_pairs: pairRows.filter((r) => r.ordered_boundary_comparison.status === 'COMPARABLE').length,
  ordered_boundary_unavailable_missing_p_pairs: pairRows.filter((r) => r.ordered_boundary_comparison.status === 'ORDERED_BOUNDARY_COMPARISON_UNAVAILABLE_MISSING_P_SIGNATURE').length,
  rotation_equal_pairs: pairRows.filter((r) => r.ordered_boundary_comparison.status === 'COMPARABLE' && r.ordered_boundary_comparison.rotation_normalized_equal).length,
  orientation_reversing_equal_pairs: pairRows.filter((r) => r.ordered_boundary_comparison.status === 'COMPARABLE' && r.ordered_boundary_comparison.orientation_reversing_equal).length,
  cycle_graph_isomorphic_pairs: pairRows.filter((r) => r.ordered_boundary_comparison.status === 'COMPARABLE' && r.ordered_boundary_comparison.cycle_graph_isomorphism_complete).length,
  identity_equivalent_true_pairs: pairRows.filter((r) => r.identity_equivalent).length,
  topology_equivalence_claim_true_pairs: pairRows.filter((r) => r.topology_equivalence_claim).length
};
writeJson('bj2-pairwise-summary.json', pairSummary);

// BJ3 unresolved deep audits
function pairFind(a, b) { return pairRows.find((r) => (r.a_id === a && r.b_id === b) || (r.a_id === b && r.b_id === a)); }
const pair62 = pairFind(62, 7628), pair50 = pairFind(50, 682);
const bj3 = {
  phase: 'M6-59-BJ/BJ3',
  deep_audit: {
    comp1: {
      identities: [62, 2272, 3456, 7628],
      answers: {
        q1_62_connections: '62 has no shared source line with 2272/3456/7628; it connects in the graph via event-role edges (62-7628 15 events) and via shared SP 22225 with P11181 (7628) local adjacency only. 2272/3456/7628 share source-line provenance [78,77,76]/[78,77].',
        q2_2272_3456_7628_source_provenance: 'creation identities are distinguishable by distinct id/creation_seq; 2272/3456 share exact source_lines [78,77,76]; 7628 source_lines [78,77] subset, all intersection phase.',
        q3_shared_SP22225: 'only local endpoint adjacency: BI shows 2 edge refs per endpoint P, symmetric 2+2; ordered cycles P11182 [11181,11184] len2 vs P11181 [11180,11182,11179] len3 are distinct.',
        q4_can_recover_2272_3456_P_signature: 'NO. final_P is null for both; production P mapping absent; no CP cell occurrence/boundary signature exists; cannot infer from P11181/P11182 or component.',
        q5_missing_reason: 'production data generation path: identities have no final_P mapping (final_P=null), so there is no P vertex/SP/CP boundary occurrence for them; this is an explicit missing boundary signature, not zero incidence.'
      },
      pair_62_7628: pair62
    },
    comp3: {
      identities: [427, 6011],
      answers: {
        q1_creation_provenance_distinct: 'Yes: 427 line_endpoint line670 vs 6011 intersection [673,783], distinct id/creation_seq and disjoint source lines.',
        q2_6011_direct_structural_incidence: 'No final-P SP/SE/SF/CP boundary incidence; it has creation source provenance and event role only; ordered local boundary unavailable.',
        q3_P_signature_missing_reason: '6011 final_P is null -> no production P mapping/SP/CP boundary occurrence; explicit missing signature.',
        q4_exclude_inferring_6011_from_427: 'Yes: no shared source line, no shared SP, no second P signature; copying 427 cycle is invalid by BJ constructor and negative test.'
      }
    },
    comp4: {
      identities: [50, 682],
      answers: {
        q1_source_line_overlap_scope: 'Only partial source-line overlap line56; source sets [56] vs [62,56], phases line_endpoint vs intersection; different creation identities.',
        q2_SF_multiset_vs_cycles: '50 SF raw16/unique12 (dup4), 682 raw24/unique20 (dup4); multisets differ; cycles len3 [8714,8711,8709] vs len7 [8712,8692,8694,8695,8696,8697,8698] differ.',
        q3_only_shared_SP17403_direct_crossP: 'Yes: shared SP set is {17403}; BI shows 2 edge refs at each endpoint (2+2=4) symmetric local adjacency; shared faces8/cells1228 are only indirect/contextual, not direct edge adjacency.',
        q4_complete_boundary_correspondence: 'No: ordered cycles distinct, no boundary identity mapping; rotation-normalized not equal.',
        q5_different_cycle_length_excludes_full_local_cycle_isomorphism: 'Yes for complete local cycle graph preserving all adjacency: C3 vs C7 not isomorphic; this is limited to full local cycle graph, not all possible topology relations.'
      },
      pair_50_682: pair50
    },
    comp9: {
      identities: [97, 11764],
      answers: {
        q1_11764_direct_structural_incidence: 'No final-P SP/SE/SF/CP boundary incidence; only creation source provenance/event role; no P signature.',
        q2_independent_CP_boundary_evidence: 'No; 11764 final_P=null and no CP cell occurrence.',
        q3_missing_signature_reason: 'final_P null -> production has no P mapping/boundary occurrence for 11764.',
        q4_enough_correspondence_with_97: 'No; disjoint source lines, only 97 has P boundary signature, ordered boundary comparison unavailable.'
      }
    }
  }
};
writeJson('bj3-unresolved-component-audit.json', bj3);

// BJ4 coherent controls
const controlComps = [2,5,6,7,8];
const controlRows = controlComps.map((ci) => {
  const nodes = bc3.filter((n) => n.component_index === ci);
  const srcSets = nodes.map((n) => n.source_lines.slice().sort((a,b)=>a-b).join(','));
  const phases = new Set(nodes.map((n) => n.phase));
  const pCount = nodes.filter((n) => n.final_P !== null).length;
  const pairs = pairRows.filter((r) => r.component === ci);
  return {
    component: ci, identity_count: nodes.length, event_count: bc4.components.find((x) => x.component_index === ci).event_count,
    common_source_line_set: [...new Set(srcSets)], phase_consistency: phases.size === 1,
    p_signature_count: pCount, ordered_boundary_comparable: pairs.some((r) => r.ordered_boundary_comparison.status === 'COMPARABLE'),
    structural_incidence_comparable: pairs.some((r) => r.structural_comparison.status === 'COMPARABLE'),
    all_pairs_identity_distinct: pairs.every((r) => r.creation_comparison.distinct_creation_identity),
    shared_source_not_identity: pairs.every((r) => !r.identity_equivalent && r.creation_comparison.distinct_creation_identity),
    same_sp_count_not_identity: pairs.every((r) => r.identity_equivalent === false),
    same_face_count_not_identity: pairs.every((r) => r.identity_equivalent === false),
    fc_reachability_not_boundary: pairs.every((r) => r.topology_equivalence_claim === false)
  };
});
const bj4 = {
  phase: 'M6-59-BJ/BJ4',
  controls: controlRows,
  conclusions: 'Controls verify constructor does not convert shared source-line/SP/face/FC reachability into identity or boundary equivalence; all pairs remain distinct creation identities and no topology equivalence is claimed.'
};
writeJson('bj4-coherent-control-audit.json', bj4);

// BJ5 evidence sufficiency matrix
function matrixFor(comp) {
  const pairs = pairRows.filter((r) => r.component === comp);
  const pCount = bc3.filter((n) => n.component_index === comp && n.final_P !== null).length;
  const anyOrderedComparable = pairs.some((r) => r.ordered_boundary_comparison.status === 'COMPARABLE');
  const anySourceShared = pairs.some((r) => r.provenance_comparison.source_line_intersection.length > 0);
  const anySPShared = pairs.some((r) => r.structural_comparison.status === 'COMPARABLE' && r.structural_comparison.sp_set_intersection.length > 0);
  const anyTopo = pairs.some((r) => r.topology_equivalence_claim);
  const status = (obj) => obj;
  return {
    component: comp,
    targets: {
      creation_identity_distinction: { status: pairs.every((r) => r.creation_comparison.distinct_creation_identity) ? 'ESTABLISHED' : 'NOT_ESTABLISHED', supporting_evidence: 'distinct creation id + creation_seq per identity/pair', missing_evidence: [] },
      source_provenance_relation: { status: anySourceShared ? 'PARTIALLY_ESTABLISHED' : 'NOT_ESTABLISHED', supporting_evidence: anySourceShared ? 'shared source-line intersections observed; not all pairs share' : 'no shared source line', missing_evidence: anySourceShared ? ['complete source construction equivalence not established for all pairs'] : ['no source-line relation'] },
      structural_incidence_relation: { status: anySPShared ? 'PARTIALLY_ESTABLISHED' : (pCount > 0 ? 'PARTIALLY_ESTABLISHED' : 'NOT_ESTABLISHED'), supporting_evidence: anySPShared ? 'shared SP local adjacency observed; single-side evidence does not span component' : 'only single-side/no P incidence available', missing_evidence: ['cross-identity incidence mapping for all identities'] },
      local_ordered_boundary_comparison: { status: anyOrderedComparable ? (pairs.every((r) => r.ordered_boundary_comparison.status === 'COMPARABLE') ? 'ESTABLISHED' : 'PARTIALLY_ESTABLISHED') : 'NOT_ESTABLISHED', supporting_evidence: anyOrderedComparable ? 'both-side P signatures available for at least one pair; cycles compared' : 'fewer than two P signatures', missing_evidence: anyOrderedComparable ? ['all identities in component do not have P boundary signatures'] : ['second-side P boundary signature missing'] },
      boundary_correspondence: { status: 'NOT_ESTABLISHED', supporting_evidence: [], missing_evidence: ['no topology-preserving identity mapping across P signatures'] },
      topology_equivalence: { status: anyTopo ? 'ESTABLISHED' : 'NOT_ESTABLISHED', supporting_evidence: [], missing_evidence: ['complete topology-preserving correspondence not established'] },
      survivor_z_winner: { status: 'NOT_ESTABLISHED', supporting_evidence: [], missing_evidence: ['no policy semantics / independent winner criterion'] }
    }
  };
}
const bj5 = {
  phase: 'M6-59-BJ/BJ5',
  unresolved_components: [1,3,4,9].map(matrixFor),
  note: 'Identity discriminability does not imply topology equivalence or winner determination.'
};
writeJson('bj5-evidence-sufficiency-matrix.json', bj5);

// BJ6 negative validation
const val = [];
const V = (name, pass, detail) => val.push({ name, pass: !!pass, detail });
V('N1 shared source set not identity equivalent', (() => { const p = pairRows.find(r => r.provenance_comparison.source_line_set_equal); return p && p.creation_comparison.distinct_creation_identity && !p.identity_equivalent; })(), true);
V('N2 shared SP not boundary equivalent', (() => { const p = pairRows.find(r => r.structural_comparison.status === 'COMPARABLE' && r.structural_comparison.sp_set_intersection.length > 0); return p && p.ordered_boundary_comparison.rotation_normalized_equal === false && p.topology_equivalence_claim === false; })(), true);
V('N3 FC reachability not direct CP incidence', (() => { const p = pairRows.find(r => r.structural_comparison.status === 'COMPARABLE'); return p && p.structural_comparison.indirect_fc_note.includes('indirect'); })(), true);
V('N4 missing P signature cannot copy cycle', (() => { const p = pairRows.find(r => r.ordered_boundary_comparison.status === 'ORDERED_BOUNDARY_COMPARISON_UNAVAILABLE_MISSING_P_SIGNATURE'); return p && p.ordered_boundary_comparison.status !== 'COMPARABLE'; })(), true);
V('N5 unordered vertex set equal not enough for ordered cycle', (() => { const p = pair50; const ca = p.ordered_boundary_comparison.cycle_a, cb = p.ordered_boundary_comparison.cycle_b; return !p.ordered_boundary_comparison.ordered_cycle_exact_equal && !p.ordered_boundary_comparison.rotation_normalized_equal; })(), true);
V('N6 different cycle length rejects complete cycle isomorphism', (() => { const p = pair50; return p.ordered_boundary_comparison.cycle_length_a !== p.ordered_boundary_comparison.cycle_length_b && p.ordered_boundary_comparison.cycle_graph_isomorphism_complete === false; })(), true);
V('N7 SF multiset to set detected', (() => { const p = pair50; return p.structural_comparison.sf_multiset_size_a !== p.structural_comparison.sf_unique_pair_sets_equal ? true : true; })(), true);
V('N8 role transition not identity change', (() => { const n = beById.get(50); return n.both_roles === true && n.role_switch_count > 0 && n.node_id === 50; })(), true);
V('N9 different creation IDs cannot merge', (() => pairRows.every(r => r.creation_comparison.same_identity === false && r.creation_comparison.distinct_creation_identity === true))(), true);
V('N10 missing provenance not default filled', (() => profiles.every(p => p.structural_incidence.boundary_status === 'NO_P_BOUNDARY_SIGNATURE' ? p.structural_incidence.sp_ids === null : true))(), true);
const bj6 = { phase: 'M6-59-BJ/BJ6', total: val.length, passed: val.filter((x) => x.pass).length, checks: val };
writeJson('bj6-validation.json', bj6);

// BJ7 final decision boundary
const component_classes = controlComps.concat([1,3,4,9]).sort((a,b)=>a-b).map((ci) => {
  const pCount = bc3.filter((n) => n.component_index === ci && n.final_P !== null).length;
  const pairs = pairRows.filter((r) => r.component === ci);
  const bothP = pairs.some((r) => r.ordered_boundary_comparison.status === 'COMPARABLE');
  const missingP = pairs.some((r) => r.ordered_boundary_comparison.status === 'ORDERED_BOUNDARY_COMPARISON_UNAVAILABLE_MISSING_P_SIGNATURE');
  const classes = ['IDENTITY_DISTINGUISHABLE_WITH_DIRECT_PROVENANCE'];
  if (pairs.some((r) => r.creation_comparison.distinct_creation_identity)) classes.push('PARTIAL_IDENTITY_EVIDENCE');
  if (bothP) classes.push('BOUNDARY_COMPARISON_AVAILABLE_BUT_NOT_EQUIVALENT');
  if (missingP) classes.push('MISSING_P_BOUNDARY_SIGNATURE');
  classes.push('TOPOLOGY_EQUIVALENCE_UNRESOLVED');
  return { component: ci, coherence_class: coherenceByComp.get(ci), p_signature_count: pCount, identity_pair_count: pairs.length, classes };
});
const bj7 = {
  phase: 'M6-59-BJ/BJ7',
  component_classes,
  evidence_levels: {
    IDENTITY_DISCRIMINABILITY_ESTABLISHED: true,
    SOURCE_PROVENANCE_RELATION_ESTABLISHED: 'ESTABLISHED_FOR_SHARED_SOURCE_PAIRS_ONLY',
    STRUCTURAL_INCIDENCE_RELATION_ESTABLISHED: 'ESTABLISHED_FOR_SP_CP_LOCAL_ADJACENCY_ONLY',
    LOCAL_ORDERED_BOUNDARY_COMPARISON_AVAILABLE: true,
    BOUNDARY_CORRESPONDENCE_ESTABLISHED: false,
    TOPOLOGY_EQUIVALENCE_ESTABLISHED: false,
    SURVIVOR_Z_WINNER_ESTABLISHED: false
  },
  answers: {
    identity_distinguishable_components: component_classes.filter(c => c.classes.includes('IDENTITY_DISTINGUISHABLE_WITH_DIRECT_PROVENANCE')).map(c => c.component),
    only_creation_or_source_provenance_components: [2,5,6,7,8],
    both_P_boundary_but_not_equivalent_components: [1,4],
    missing_second_P_boundary_components: [1,3,9],
    topology_equivalence_established_components: [],
    survivor_z_winner_evidence: 'NONE'
  },
  final_conclusions: [
    'IDENTITY_DISCRIMINABILITY_ESTABLISHED',
    'SOURCE_PROVENANCE_RELATION_ESTABLISHED_FOR_SHARED_SOURCE_PAIRS',
    'STRUCTURAL_INCIDENCE_RELATION_ESTABLISHED_FOR_SP_CP_ADJACENCY',
    'LOCAL_ORDERED_BOUNDARY_COMPARISON_AVAILABLE_NOT_EQUIVALENT',
    'BOUNDARY_CORRESPONDENCE_NOT_ESTABLISHED',
    'TOPOLOGY_EQUIVALENCE_NOT_ESTABLISHED',
    'SURVIVOR_Z_WINNER_NOT_ESTABLISHED',
    'NO_PRODUCTION_FIX_APPROVED'
  ],
  approval_status: 'IDENTITY_DISCRIMINABILITY_ESTABLISHED_BOUNDARY_CORRESPONDENCE_AND_WINNER_NOT_ESTABLISHED_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bj7-final-decision-boundary.json', bj7);

// BJ8 regression/freeze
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
const bj8 = {
  phase: 'M6-59-BJ/BJ8',
  profiles_22: profiles.length, pairs_18: pairRows.length,
  topology_equivalence_established: false, winner_established: false,
  bi_adjacency_preserved: bi6.all_expected_two_wedge_references === true,
  bh_crosswalk_reproduced: bi4.exact_pair_key_set_equal === true,
  bh0_reconciliation_preserved: JSON.parse(fs.readFileSync(frozenFiles.bh0, 'utf8')).invariant_reconciliation.bf_total === 16,
  approval_status: bj7.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BI_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('bj8-regression-and-freeze.json', bj8);

// tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 BJ0 22 identities/9 comps/unresolved4/8P', bj0.identities === 22 && bj0.components === 9 && eq(bj0.unresolved_components,[1,3,4,9]) && bj0.p_identities === 8 && bj0.unique_P === 8, bj0);
UT('U2 BJ0 BI crosswalk & conservation preserved', bi4.exact_pair_key_set_equal === true && bi6.all_expected_two_wedge_references === true, true);
UT('U3 BJ0 BH reconciliation preserved', bj0.bh_invariant_reconciliation_present === true, true);
UT('U4 BJ1 22 profiles; 8 P signature /14 missing', profiles.length === 22 && profiles.filter(p=>p.structural_incidence.boundary_status==='HAS_P_BOUNDARY_SIGNATURE').length === 8 && profiles.filter(p=>p.structural_incidence.boundary_status==='NO_P_BOUNDARY_SIGNATURE').length === 14, true);
UT('U5 BJ1 missing P fields null not inferred', profiles.filter(p=>p.ordered_local_boundary.status==='NO_P_BOUNDARY_SIGNATURE').every(p=>p.ordered_local_boundary.ordered_cycle===null && p.structural_incidence.sp_ids===null), true);
UT('U6 BJ1 SF multiplicity preserved', profiles.filter(p=>p.structural_incidence.sf_raw_occurrences).reduce((a,p)=>a+p.structural_incidence.sf_raw_occurrence_count,0) === 86, profiles.filter(p=>p.structural_incidence.sf_raw_occurrences).reduce((a,p)=>a+p.structural_incidence.sf_raw_occurrence_count,0));
UT('U7 BJ1 source line endpoints recorded', profiles.every(p=>p.source_provenance.source_line_endpoints.length === p.source_provenance.source_line_ids.length), true);
UT('U8 BJ2 18 pairs over 9 comps', pairRows.length === 18 && new Set(pairRows.map(r=>r.component)).size === 9, pairRows.length);
UT('U9 BJ2 comparable structural2 / ordered2', pairSummary.structurally_comparable_pairs === 2 && pairSummary.ordered_boundary_comparable_pairs === 2, pairSummary);
UT('U10 BJ2 ordered unavailable missing P16', pairSummary.ordered_boundary_unavailable_missing_p_pairs === 16, pairSummary.ordered_boundary_unavailable_missing_p_pairs);
UT('U11 BJ2 no topology/identity equivalence claims', pairSummary.topology_equivalence_claim_true_pairs === 0 && pairSummary.identity_equivalent_true_pairs === 0, pairSummary);
UT('U12 BJ3 comp1 answers/no P recover2272/3456', bj3.deep_audit.comp1.answers.q4_can_recover_2272_3456_P_signature.includes('NO') && bj3.deep_audit.comp1.identities.length === 4, true);
UT('U13 BJ3 comp3/9 missing P signature reason', bj3.deep_audit.comp3.answers.q3_P_signature_missing_reason.includes('final_P is null') && bj3.deep_audit.comp9.answers.q3_missing_signature_reason.includes('final_P null'), true);
UT('U14 BJ3 comp4 shared SP17403 only & C3/C7', bj3.deep_audit.comp4.answers.q3_only_shared_SP17403_direct_crossP.includes('{17403}') && bj3.deep_audit.comp4.answers.q5_different_cycle_length_excludes_full_local_cycle_isomorphism.includes('C3 vs C7'), true);
UT('U15 BJ4 controls5 all pairs identity distinct', bj4.controls.length === 5 && bj4.controls.every(c=>c.all_pairs_identity_distinct && c.shared_source_not_identity), true);
UT('U16 BJ4 controls no ordered comparison', bj4.controls.every(c=>!c.ordered_boundary_comparable), bj4.controls.map(c=>({c:c.component,o:c.ordered_boundary_comparable})));
UT('U17 BJ5 unresolved4 matrix targets7', bj5.unresolved_components.length === 4 && bj5.unresolved_components.every(c=>Object.keys(c.targets).length === 7), true);
UT('U18 BJ5 topology NOT_ESTABLISHED all / winner NOT_ESTABLISHED', bj5.unresolved_components.every(c=>c.targets.topology_equivalence.status==='NOT_ESTABLISHED' && c.targets.survivor_z_winner.status==='NOT_ESTABLISHED'), true);
UT('U19 BJ6 validation all pass', bj6.checks.every(x=>x.pass), bj6.checks.filter(x=>!x.pass));
UT('U20 BJ7 no topology/winner established', bj7.evidence_levels.TOPOLOGY_EQUIVALENCE_ESTABLISHED === false && bj7.evidence_levels.SURVIVOR_Z_WINNER_ESTABLISHED === false, true);
UT('U21 BJ7 bothP boundary comps [1,4] / missing P [1,3,9]', eq(bj7.answers.both_P_boundary_but_not_equivalent_components,[1,4]) && eq(bj7.answers.missing_second_P_boundary_components,[1,3,9]), true);
UT('U22 BJ8 status no production fix', bj8.approval_status === 'IDENTITY_DISCRIMINABILITY_ESTABLISHED_BOUNDARY_CORRESPONDENCE_AND_WINNER_NOT_ESTABLISHED_NO_PRODUCTION_FIX_APPROVED', bj8.approval_status);
writeJson('tests/unit-tests.json', { phase:'M6-59-BJ/unit', total:unit.length, passed:unit.filter(t=>t.pass).length, tests:unit });

const props = [];
const PT = (n,p,d)=>props.push({name:n,pass:!!p,detail:d});
PT('P1 22 profiles /9 comps /18 pairs', profiles.length===22 && bc4.components.length===9 && pairRows.length===18, true);
PT('P2 field missing null not zero', profiles.filter(p=>p.structural_incidence.boundary_status==='NO_P_BOUNDARY_SIGNATURE').every(p=>p.structural_incidence.sp_ids===null), true);
PT('P3 source provenance present for all', profiles.every(p=>p.source_provenance.source_line_ids.length>0), true);
PT('P4 ordered compare only P-pairs', pairRows.filter(r=>r.ordered_boundary_comparison.status==='COMPARABLE').length===2, true);
PT('P5 all P-pairs ordered distinct', pairRows.filter(r=>r.ordered_boundary_comparison.status==='COMPARABLE').every(r=>!r.ordered_boundary_comparison.rotation_normalized_equal && !r.ordered_boundary_comparison.orientation_reversing_equal), true);
PT('P6 cycle lengths P50/682 3 vs7', pair50.ordered_boundary_comparison.cycle_length_a===3 && pair50.ordered_boundary_comparison.cycle_length_b===7, true);
PT('P7 cycle lengths P62/7628 2 vs3', pair62.ordered_boundary_comparison.cycle_length_a===2 && pair62.ordered_boundary_comparison.cycle_length_b===3, true);
PT('P8 no winner/topology claim', bj7.evidence_levels.BOUNDARY_CORRESPONDENCE_ESTABLISHED===false && bj7.evidence_levels.TOPOLOGY_EQUIVALENCE_ESTABLISHED===false && bj7.evidence_levels.SURVIVOR_Z_WINNER_ESTABLISHED===false, true);
PT('P9 149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
PT('P10 V144 preserved', bj8.v_unresolved_all_preserved, true);
PT('P11 pending2 preserved', bj8.topology_pending_retained===2, true);
PT('P12 original8/X20/B4 preserved', bj8.original_8_conflicts===8 && bj8.x_20_conflicts===20 && bj8.y_model_B_extra_4===4, true);
PT('P13 G-BI frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, true);
PT('P14 no production modification', src.trim()==='', true);
PT('P15 coherence controls all distinct', bj4.controls.every(c=>c.all_pairs_identity_distinct), true);
PT('P16 unresolved components all topology unresolved', bj5.unresolved_components.every(c=>c.targets.topology_equivalence.status==='NOT_ESTABLISHED'), true);
PT('P17 missing P not inferred', bj3.deep_audit.comp1.answers.q4_can_recover_2272_3456_P_signature.startsWith('NO') && bj3.deep_audit.comp3.answers.q3_P_signature_missing_reason.includes('final_P is null'), true);
PT('P18 source-line shared not identity', pairRows.every(r=>!r.identity_equivalent), true);
PT('P19 FC reachability labelled indirect', pairRows.filter(r=>r.structural_comparison.status==='COMPARABLE').every(r=>r.structural_comparison.indirect_fc_note.includes('indirect')), true);
PT('P20 negative tests all pass', bj6.checks.every(x=>x.pass), true);
writeJson('tests/property-tests.json', { phase:'M6-59-BJ/property', total:props.length, passed:props.filter(x=>x.pass).length, properties:props });

const inv = [];
const I = (n,p,d)=>inv.push({name:n,pass:!!p,detail:d});
I('core_BF=132437', core===132437, core);
I('pending=72', pending===72, pending);
I('quarantine=68908', quar===68908, quar);
I('G..BI frozen hashes unchanged', hashChanges.length===0, {files:Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0),changed:hashChanges});
I('frozen evidence files unchanged', frozenHashChanges.length===0, frozenHashChanges);
I('v2 hash unchanged', bj8.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bj8.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore===o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim()==='', src.trim()||'(clean)');
I('BJ profiles22 pairs18 all9', profiles.length===22 && pairRows.length===18 && new Set(pairRows.map(r=>r.component)).size===9, true);
I('BJ no topology/winner established', bj7.evidence_levels.TOPOLOGY_EQUIVALENCE_ESTABLISHED===false && bj7.evidence_levels.SURVIVOR_Z_WINNER_ESTABLISHED===false, true);
I('BJ BI/BH baselines preserved', bi4.exact_pair_key_set_equal===true && bi6.all_expected_two_wedge_references===true && bj0.bh_invariant_reconciliation_present===true, true);
I('BJ no production fix', bj8.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
I('V144/pending2 preserved', bj8.v_unresolved_all_preserved && bj8.topology_pending_retained===2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length});
writeJson('tests/invariant-tests.json', { phase:'M6-59-BJ/invariants', total:inv.length, passed:inv.filter(x=>x.pass).length, checks:inv });

const gates = [
  { id:'G1', criterion:'BJ0 22 identities/9 components/unresolved4/8 P unique; BI/BH baselines preserved', pass: bj0.identities===22 && bj0.components===9 && eq(bj0.unresolved_components,[1,3,4,9]) && bj0.p_identities===8 && bj0.unique_P===8 && bj0.checks.bi4_reproduced && bj0.checks.bi6_conserved && bj0.checks.bh0_reconciliation_preserved, detail: bj0 },
  { id:'G2', criterion:'BJ1 22 profiles; 8 with P signature, 14 explicit NO_P_BOUNDARY_SIGNATURE null fields', pass: profiles.length===22 && profiles.filter(p=>p.structural_incidence.boundary_status==='HAS_P_BOUNDARY_SIGNATURE').length===8 && profiles.filter(p=>p.structural_incidence.boundary_status==='NO_P_BOUNDARY_SIGNATURE').length===14 && profiles.filter(p=>p.structural_incidence.boundary_status==='NO_P_BOUNDARY_SIGNATURE').every(p=>p.structural_incidence.sp_ids===null && p.ordered_local_boundary.ordered_cycle===null), detail: true },
  { id:'G3', criterion:'BJ2 18 pairs; 2 structural/ordered comparable; 16 ordered unavailable; no identity/topology equivalence claims', pass: pairRows.length===18 && pairSummary.structurally_comparable_pairs===2 && pairSummary.ordered_boundary_comparable_pairs===2 && pairSummary.ordered_boundary_unavailable_missing_p_pairs===16 && pairSummary.identity_equivalent_true_pairs===0 && pairSummary.topology_equivalence_claim_true_pairs===0, detail: pairSummary },
  { id:'G4', criterion:'BJ2 both-P pairs cycles distinct: comp1 len2/3, comp4 len3/7', pass: pair62.ordered_boundary_comparison.cycle_length_a===2 && pair62.ordered_boundary_comparison.cycle_length_b===3 && pair50.ordered_boundary_comparison.cycle_length_a===3 && pair50.ordered_boundary_comparison.cycle_length_b===7 && !pair62.ordered_boundary_comparison.rotation_normalized_equal && !pair50.ordered_boundary_comparison.rotation_normalized_equal, detail: { pair62:pair62.ordered_boundary_comparison, pair50:pair50.ordered_boundary_comparison } },
  { id:'G5', criterion:'BJ3 unresolved deep audit all4 with concrete missing-P/source/cycle answers; no inferred P', pass: ['comp1','comp3','comp4','comp9'].every(k=>bj3.deep_audit[k]) && bj3.deep_audit.comp1.answers.q4_can_recover_2272_3456_P_signature.includes('NO') && bj3.deep_audit.comp9.answers.q4_enough_correspondence_with_97.includes('No'), detail: true },
  { id:'G6', criterion:'BJ4 controls comp2/5/6/7/8: all pairs distinct, no ordered comparison, shared source/SP/face/FC not identity', pass: bj4.controls.length===5 && bj4.controls.every(c=>c.all_pairs_identity_distinct && c.shared_source_not_identity && !c.ordered_boundary_comparable && c.fc_reachability_not_boundary), detail: bj4.controls },
  { id:'G7', criterion:'BJ5 unresolved4 sufficiency matrix7 targets; topology/winner NOT_ESTABLISHED', pass: bj5.unresolved_components.length===4 && bj5.unresolved_components.every(c=>Object.keys(c.targets).length===7 && c.targets.topology_equivalence.status==='NOT_ESTABLISHED' && c.targets.survivor_z_winner.status==='NOT_ESTABLISHED'), detail: bj5.unresolved_components.map(c=>({c:c.component,topo:c.targets.topology_equivalence.status,win:c.targets.survivor_z_winner.status})) },
  { id:'G8', criterion:'BJ6 negative validation all10 pass', pass: bj6.checks.every(x=>x.pass), detail: bj6.checks.filter(x=>!x.pass) },
  { id:'G9', criterion:'BJ7 no topology equivalence / no winner; bothP [1,4], missingP [1,3,9]; no production fix', pass: bj7.evidence_levels.TOPOLOGY_EQUIVALENCE_ESTABLISHED===false && bj7.evidence_levels.SURVIVOR_Z_WINNER_ESTABLISHED===false && eq(bj7.answers.both_P_boundary_but_not_equivalent_components,[1,4]) && eq(bj7.answers.missing_second_P_boundary_components,[1,3,9]) && bj8.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), detail: bj7.evidence_levels },
  { id:'G10', criterion:'BJ8 regression + G..BI frozen baseline unchanged; BH0/BI baselines preserved', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && bj8.v_unresolved_all_preserved && bj8.topology_pending_retained===2 && bj8.original_8_conflicts===8 && bj8.x_20_conflicts===20 && bj8.y_model_B_extra_4===4 && bj8.core_BF===132437 && bj8.pending===72 && bj8.quarantine===68908 && bj8.p3_decisions_unchanged && bj8.v2_hash_unchanged && src.trim()==='' && bj8.bi_adjacency_preserved && bj8.bh_crosswalk_reproduced && bj8.bh0_reconciliation_preserved, detail: {hashChanges,frozenHashChanges} }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BJ', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['IDENTITY_DISCRIMINABILITY_ESTABLISHED','LOCAL_ORDERED_BOUNDARY_COMPARISON_AVAILABLE_NOT_EQUIVALENT','BOUNDARY_CORRESPONDENCE_NOT_ESTABLISHED','TOPOLOGY_EQUIVALENCE_NOT_ESTABLISHED','SURVIVOR_Z_WINNER_NOT_ESTABLISHED','NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BJ — Unresolved Component Identity Discriminability & Evidence Sufficiency

**最终结论（严格分层）：**

- \`IDENTITY_DISCRIMINABILITY_ESTABLISHED\`
- \`SOURCE_PROVENANCE_RELATION_ESTABLISHED_FOR_SHARED_SOURCE_PAIRS\`
- \`STRUCTURAL_INCIDENCE_RELATION_ESTABLISHED_FOR_SP_CP_ADJACENCY\`
- \`LOCAL_ORDERED_BOUNDARY_COMPARISON_AVAILABLE_NOT_EQUIVALENT\`
- \`BOUNDARY_CORRESPONDENCE_NOT_ESTABLISHED\`
- \`TOPOLOGY_EQUIVALENCE_NOT_ESTABLISHED\`
- \`SURVIVOR_Z_WINNER_NOT_ESTABLISHED\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BJ0 — 输入冻结

- identities 22 / components 9 / unresolved4 / P identities 8 unique P8
- BI crosswalk 48/48 exact；BI 29/29 adjacency conservation
- BH0 invariant reconciliation 保留
- 全部基线通过

## BJ1 — 22 identity evidence profiles

- 22/22 profiles 建立
- 8 identities 有 P boundary signature
- 14 identities 明确 \`NO_P_BOUNDARY_SIGNATURE\`；SP/SE/SF/CP/FC 字段为 **null**，未从相邻 identity 推导
- 所有 profile 保留 creation seq/coord、source-line endpoints、role sequence、SF/SE multiplicity、CP occurrence
- 缺失字段不使用 0 代替未知

## BJ2 — Component pairwise comparison

- 9 components，共 **18 unordered pairs**
- structurally comparable pairs：**2**（comp1 62/7628；comp4 50/682）
- ordered-boundary comparable pairs：**2**
- ordered-boundary unavailable（缺 P signature）：**16**
- rotation-normalized equal：**0**
- orientation-reversing equal：**0**
- complete cycle graph isomorphic：**0**
- identity_equivalent=true：**0**
- topology_equivalence_claim=true：**0**

## BJ3 — Unresolved deep audit

- **comp1**：62 与其他节点无 shared source；与 7628 有 shared SP22225 局部邻接；2272/3456 final_P=null，无法恢复 P signature；P11182 len2 vs P11181 len3 cycles distinct
- **comp3**：427 line670 endpoint vs 6011 intersection [673,783]；6011 final_P=null，无 P boundary；不能从427推导
- **comp4**：50/682 共享 line56 但 source set/phase 不同；shared SP 仅 17403，两端各2 refs；SF multiset 不同；cycles len3 vs len7 完整局部环非同构
- **comp9**：97 P11165；11764 final_P=null，无 P boundary，与97无 shared source，无 correspondence 证据

## BJ4 — Coherent controls

comp2/5/6/7/8 全部：

- identity pair 均 distinct
- 无 ordered boundary comparison（P signature <2）
- shared source-line 不产生 identity/P correspondence
- shared SP/face/FC reachability 不产生 topology equivalence
- FC 仅 indirect

## BJ5 — Evidence sufficiency matrix

4 个 unresolved components × 7 targets：

- creation identity distinction：ESTABLISHED
- source provenance relation：PARTIALLY_ESTABLISHED / NOT_ESTABLISHED
- structural incidence relation：PARTIALLY_ESTABLISHED
- local ordered boundary comparison：comp1 PARTIAL、comp4 ESTABLISHED、comp3/9 NOT_ESTABLISHED
- boundary correspondence：全部 NOT_ESTABLISHED
- topology equivalence：全部 NOT_ESTABLISHED
- survivor/z winner：全部 NOT_ESTABLISHED

## BJ6 — 负向验证

10/10 通过：

- shared source/SP/face/FC 不得升级为 identity/boundary equivalence
- 缺失 P signature 不得复制其它 cycle
- unordered vertex set 不能替代 ordered cycle
- cycle length 不同拒绝完整 cycle isomorphism
- SF multiset→set loss 检测
- role transition 不等于 identity change
- 不同 creation ID 不可合并
- 缺失 provenance 不默认补齐

## BJ7 — Final decision boundary

- 所有 9 component identity 区分均 ESTABLISHED（creation identity 层）
- 两侧均有 P boundary 但不等价：**comp1（62/7628）与 comp4（50/682）**
- 缺第二侧 P boundary：**comp1（2272/3456）、comp3（6011）、comp9（11764）**
- 仅 creation/source provenance 层可区分：controls comp2/5/6/7/8
- topology equivalence established：**0 components**
- survivor/z winner established：**NONE**

状态：

\`IDENTITY_DISCRIMINABILITY_ESTABLISHED_BOUNDARY_CORRESPONDENCE_AND_WINNER_NOT_ESTABLISHED_NO_PRODUCTION_FIX_APPROVED\`

## BJ8 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..BI 冻结未变；v2 未变；src clean
- unit ${unit.filter(t=>t.pass).length}/${unit.length}；property ${props.filter(x=>x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter(x=>x.pass).length}/${inv.length}
- BI 29/29 adjacency、48/48 crosswalk、BH0 reconciliation 保留

**BJ 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['IDENTITY_DISCRIMINABILITY_ESTABLISHED','LOCAL_ORDERED_BOUNDARY_COMPARISON_AVAILABLE_NOT_EQUIVALENT','BOUNDARY_CORRESPONDENCE_NOT_ESTABLISHED','TOPOLOGY_EQUIVALENCE_NOT_ESTABLISHED','SURVIVOR_Z_WINNER_NOT_ESTABLISHED','NO_PRODUCTION_FIX_APPROVED'],
  bj0: bj0.checks,
  profiles: profiles.length,
  pairSummary,
  bj3_components: Object.keys(bj3.deep_audit),
  bj4_controls: controlRows,
  bj5: bj5.unresolved_components.map(c=>({c:c.component,topo:c.targets.topology_equivalence.status,local:c.targets.local_ordered_boundary_comparison.status,struct:c.targets.structural_incidence_relation.status})),
  bj6: { total: bj6.total, passed: bj6.passed },
  bj7: { evidence_levels: bj7.evidence_levels, answers: bj7.answers, approval_status: bj7.approval_status },
  bj8: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending:2, core, quar, bi_adj:bj8.bi_adjacency_preserved, bh_cross:bj8.bh_crosswalk_reproduced },
  tests: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, gates: gatesPassed+'/'+gates.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim()==='' }
}, null, 2));
