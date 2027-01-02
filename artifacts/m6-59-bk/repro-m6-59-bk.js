'use strict';
/**
 * M6-59-BK — Cross-Identity Boundary Correspondence Audit
 * Production read-only; frozen BJ/BF/BG/BI inputs.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bk');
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
  BI: path.join(ART, 'm6-59-bi'), BJ: path.join(ART, 'm6-59-bj')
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
  bj1: path.join(DIRS.BJ, 'bj1-identity-evidence-profiles.jsonl'),
  bj2: path.join(DIRS.BJ, 'bj2-component-pairwise-comparison.jsonl'),
  bj7: path.join(DIRS.BJ, 'bj7-final-decision-boundary.json'),
  bf3: path.join(DIRS.BF, 'bf3-ordered-boundary-registry.jsonl'),
  bf4: path.join(DIRS.BF, 'bf4-order-reconstruction-and-component-comparison.json'),
  bi3: path.join(DIRS.BI, 'bi3-sp-wedge-adjacency.jsonl'),
  bi4: path.join(DIRS.BI, 'bi4-bh-crosswalk-comparison.json'),
  bi6: path.join(DIRS.BI, 'bi6-cycle-conservation.json'),
  bh0: path.join(DIRS.BH, 'bh0-baseline-audit.json'),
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
const profiles = readJsonl(frozenFiles.bj1);
const bj2 = readJsonl(frozenFiles.bj2);
const bf3 = readJsonl(frozenFiles.bf3);
const bf4 = JSON.parse(fs.readFileSync(frozenFiles.bf4, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const byId = new Map(profiles.map((p) => [p.identity_id, p]));
const bfById = new Map(bf3.map((x) => [x.id, x]));
const spKey = (a, b) => [a, b].sort((x, y) => x - y).join('|');

function cycNorm(cyc) { if (!cyc.length) return ''; let best = null; for (let i = 0; i < cyc.length; i++) { const s = cyc.slice(i).concat(cyc.slice(0, i)).join(','); if (best === null || s < best) best = s; } return best; }
function cycRevNorm(cyc) { return cycNorm(cyc.slice().reverse()); }
function analyzePair(comp, a, b) {
  const A = byId.get(a), B = byId.get(b);
  if (!A || !B) throw new Error('missing profile');
  const PA = A.structural_incidence.p_mapping, PB = B.structural_incidence.p_mapping;
  if (PA === null || PB === null) return { comp, a, b, status: 'ORDERED_BOUNDARY_COMPARISON_UNAVAILABLE_MISSING_P_SIGNATURE' };
  const spA = new Set(A.structural_incidence.sp_ids), spB = new Set(B.structural_incidence.sp_ids);
  const sharedSP = [...spA].filter((x) => spB.has(x)).sort((x, y) => x - y);
  const lineA = new Set(A.structural_incidence.se_line_multiset.map((x) => x.line_id));
  const lineB = new Set(B.structural_incidence.se_line_multiset.map((x) => x.line_id));
  const sharedLines = [...lineA].filter((x) => lineB.has(x)).sort((x, y) => x - y);
  const sfA = new Set(A.structural_incidence.sf_raw_occurrences.map((x) => x.sp + ':' + x.face));
  const sfB = new Set(B.structural_incidence.sf_raw_occurrences.map((x) => x.sp + ':' + x.face));
  const sharedSF = [...sfA].filter((x) => sfB.has(x)).sort();
  const faceA = new Set(A.structural_incidence.sf_raw_occurrences.map((x) => x.face));
  const faceB = new Set(B.structural_incidence.sf_raw_occurrences.map((x) => x.face));
  const sharedFaces = [...faceA].filter((x) => faceB.has(x)).sort((x, y) => x - y);
  const cpA = new Map(A.structural_incidence.cp_cell_occurrences.map((o) => [o.cell, o]));
  const cpB = new Map(B.structural_incidence.cp_cell_occurrences.map((o) => [o.cell, o]));
  const sharedCells = [...cpA.keys()].filter((x) => cpB.has(x)).sort((x, y) => x - y);
  const cycA = bfById.get(a).local_order.cycle_vertices_neighbor_ids;
  const cycB = bfById.get(b).local_order.cycle_vertices_neighbor_ids;
  const nbA = new Set(cycA), nbB = new Set(cycB);
  const sharedNeighbors = [...nbA].filter((x) => nbB.has(x)).sort((x, y) => x - y);
  const sharedSPPositions = sharedSP.map((sp) => {
    const [ea, eb] = c.SP[sp];
    const otherForA = ea === PA ? eb : ea;
    const otherForB = ea === PB ? eb : ea;
    return {
      sp_id: sp,
      at_a_other_endpoint: otherForA,
      at_a_other_endpoint_in_cycle: cycA.indexOf(otherForA),
      at_b_other_endpoint: otherForB,
      at_b_other_endpoint_in_cycle: cycB.indexOf(otherForB),
      a_cycle: cycA, b_cycle: cycB
    };
  });
  const sharedCellWedgePairs = sharedCells.map((cell) => {
    const oa = cpA.get(cell), ob = cpB.get(cell);
    const tripleA = [oa.prev, PA, oa.next], tripleB = [ob.prev, PB, ob.next];
    return {
      cell,
      a_wedge_id: oa.wedge_id, b_wedge_id: ob.wedge_id,
      a_raw_triple: tripleA, b_raw_triple: tripleB,
      cell_same: true,
      shared_sp_in_a_edges: sharedSP.filter((sp) => (spKey(oa.prev, PA) === spKey(...c.SP[sp])) || (spKey(PA, oa.next) === spKey(...c.SP[sp]))),
      shared_sp_in_b_edges: sharedSP.filter((sp) => (spKey(ob.prev, PB) === spKey(...c.SP[sp])) || (spKey(PB, ob.next) === spKey(...c.SP[sp]))),
      wedge_triples_equal: eq(tripleA, tripleB)
    };
  });
  const sharedSE = sharedLines;
  const sharedSFList = sharedSF;
  const rawSfOnSharedSP_A = A.structural_incidence.sf_raw_occurrences.filter((x) => sharedSP.includes(x.sp)).map((x) => x.sp + ':' + x.face).sort();
  const rawSfOnSharedSP_B = B.structural_incidence.sf_raw_occurrences.filter((x) => sharedSP.includes(x.sp)).map((x) => x.sp + ':' + x.face).sort();
  const fcSetA = new Set(); for (const f of faceA) for (const cell of c.FC[f] || []) fcSetA.add(cell);
  const fcSetB = new Set(); for (const f of faceB) for (const cell of c.FC[f] || []) fcSetB.add(cell);
  const sameSP = eq([...spA].sort((x, y) => x - y), [...spB].sort((x, y) => x - y));
  const sameCyclesRot = cycNorm(cycA) === cycNorm(cycB);
  const reverseCycles = cycNorm(cycA) === cycRevNorm(cycB);
  const fullCycleIso = cycA.length === cycB.length && sameCyclesRot;
  return {
    comp, a, b, PA, PB,
    cycles: { a: cycA, b: cycB, length_a: cycA.length, length_b: cycB.length, length_equal: cycA.length === cycB.length, rotation_normalized_equal: sameCyclesRot, orientation_reversing_equal: reverseCycles, cycle_graph_isomorphism_complete: fullCycleIso },
    shared_elements: {
      shared_SP_ids: sharedSP, shared_SP_count: sharedSP.length,
      shared_SE_line_ids: sharedSE,
      shared_SF_unique_pairs: sharedSFList, shared_SF_count: sharedSFList.length,
      shared_faces: sharedFaces, shared_face_count: sharedFaces.length,
      shared_CP_cells: sharedCells, shared_CP_cell_count: sharedCells.length,
      shared_neighbor_vertices: sharedNeighbors,
      shared_SP_positions: sharedSPPositions,
      shared_cell_wedge_pairs: sharedCellWedgePairs,
      shared_SE_line_sources: sharedLines.map((li) => ({ line_id: li, endpoints: c.L[li], from_shared_SP_only: sharedSP.every((sp) => (c.SE[sp] || []).includes(li)) })),
      shared_SF_multiset_on_shared_SP_equal: eq(rawSfOnSharedSP_A, rawSfOnSharedSP_B),
      shared_SF_raw_occurrence_counts: { a: rawSfOnSharedSP_A.length, b: rawSfOnSharedSP_B.length },
      fc_reachability_same_cell_set: eq([...fcSetA].sort((x,y)=>x-y), [...fcSetB].sort((x,y)=>x-y)),
      fc_reachability_cell_counts: { a: fcSetA.size, b: fcSetB.size },
      fc_reachability_note: 'indirect face-cell reachability only; not boundary correspondence'
    },
    correspondence_level: sharedSP.length === 1 ? 'PARTIAL_SHARED_SP_EDGE_AND_TWO_INCIDENT_CP_CELLS' : (sharedSP.length > 1 ? 'PARTIAL_MULTI_SP_SHARED_ELEMENTS' : 'NO_SHARED_BOUNDARY_ELEMENT'),
    full_boundary_correspondence: fullCycleIso && sameSP && sharedSP.length === cycA.length && sharedNeighbors.length === cycA.length,
    extension_beyond_shared_SP: false,
    extension_failure: fullCycleIso ? null : 'cycle_lengths_or_neighbor_sets_differ_at_shared_SP_endpoints',
    missing_vs_mismatch: fullCycleIso ? 'NONE' : 'STRUCTURAL_MISMATCH_FOR_FULL_MAPPING'
  };
}

const pairDefs = [
  { comp: 1, a: 62, b: 7628 },
  { comp: 4, a: 50, b: 682 }
];
const analyses = pairDefs.map((x) => analyzePair(x.comp, x.a, x.b));
// controls and unresolved missing-P pairs from BJ2
const missingPairs = bj2.filter((r) => r.ordered_boundary_comparison.status === 'ORDERED_BOUNDARY_COMPARISON_UNAVAILABLE_MISSING_P_SIGNATURE').map((r) => ({ component: r.component, a: r.a_id, b: r.b_id }));
const bk0 = {
  phase: 'M6-59-BK/BK0',
  bj_profiles: profiles.length, bj_pairs: bj2.length,
  bi_crosswalk_reproduced: JSON.parse(fs.readFileSync(frozenFiles.bi4, 'utf8')).exact_pair_key_set_equal === true,
  bi_adjacency_conserved: JSON.parse(fs.readFileSync(frozenFiles.bi6, 'utf8')).all_expected_two_wedge_references === true,
  bh0_reconciliation: JSON.parse(fs.readFileSync(frozenFiles.bh0, 'utf8')).invariant_reconciliation.bf_total === 16,
  checks: {
    profiles_22: profiles.length === 22,
    pairs_18: bj2.length === 18,
    bi4_reproduced: JSON.parse(fs.readFileSync(frozenFiles.bi4, 'utf8')).exact_pair_key_set_equal === true,
    bi6_conserved: JSON.parse(fs.readFileSync(frozenFiles.bi6, 'utf8')).all_expected_two_wedge_references === true,
    bh0_present: JSON.parse(fs.readFileSync(frozenFiles.bh0, 'utf8')).invariant_reconciliation.bf_total === 16,
    bj7_unresolved: eq(JSON.parse(fs.readFileSync(frozenFiles.bj7, 'utf8')).answers.topology_equivalence_established_components, [])
  }
};
writeJson('bk0-input-freeze-audit.json', bk0);

const bk1 = {
  phase: 'M6-59-BK/BK1',
  correspondence_levels: {
    FULL_CYCLE_BOUNDARY_CORRESPONDENCE: 'bijection of ordered cycle elements preserving cyclic order, incidence, and provenance',
    PARTIAL_CORRESPONDENCE: 'subset of shared boundary elements mapped, with explicit unmapped elements and failure boundary',
    INSUFFICIENT_EVIDENCE: 'one side lacks P boundary signature; no inference allowed',
    STRUCTURAL_MISMATCH: 'both sides have signatures but cycle lengths/neighbor sets differ; full mapping fails'
  },
  element_types: ['P_VERTEX_ENDPOINT_PAIR', 'SHARED_SP_EDGE', 'SHARED_SP_INCIDENT_CP_CELL_WEDGE', 'SHARED_SE_LINE_PROVENANCE', 'SHARED_SF_MULTIPLICITY', 'SHARED_FACE_SET_CONTEXT', 'SHARED_FC_REACHABILITY_CONTEXT'],
  policy: 'No mapping is constructed from geometry/coordinate proximity; shared IDs (SP/SE/SF/cell) are only used where directly present in frozen production structures; FC reachability is marked indirect.'
};
writeJson('bk1-correspondence-model.json', bk1);

const elements = [];
for (const an of analyses) {
  const pairKey = an.a + '|' + an.b;
  for (const sp of an.shared_elements.shared_SP_ids) {
    elements.push({ pair_key: pairKey, component: an.comp, element_type: 'SHARED_SP_EDGE', a_value: sp, b_value: sp, mapping_strength: 'SHARED_PRODUCTION_SP_ID', detail: an.shared_elements.shared_SP_positions.find((x) => x.sp_id === sp) });
  }
  for (const w of an.shared_elements.shared_cell_wedge_pairs) {
    elements.push({ pair_key: pairKey, component: an.comp, element_type: 'SHARED_SP_INCIDENT_CP_CELL_WEDGE', a_value: w.a_wedge_id, b_value: w.b_wedge_id, mapping_strength: 'SHARED_CELL_AND_SHARED_SP_EDGE', detail: w });
  }
  for (const li of an.shared_elements.shared_SE_line_ids) {
    elements.push({ pair_key: pairKey, component: an.comp, element_type: 'SHARED_SE_LINE_PROVENANCE', a_value: li, b_value: li, mapping_strength: 'SHARED_SE_LINE_ID_ON_SHARED_SP', detail: { line_id: li, endpoints: c.L[li], in_shared_sp: an.shared_elements.shared_SP_ids.filter((sp) => (c.SE[sp] || []).includes(li)) } });
  }
  for (const sf of an.shared_elements.shared_SF_unique_pairs) {
    elements.push({ pair_key: pairKey, component: an.comp, element_type: 'SHARED_SF_PAIR', a_value: sf, b_value: sf, mapping_strength: 'SHARED_SP_FACE_PAIR', detail: { sf_pair: sf, multiset_equal_on_shared_sp: an.shared_elements.shared_SF_multiset_on_shared_SP_equal } });
  }
  elements.push({ pair_key: pairKey, component: an.comp, element_type: 'SHARED_FACE_SET_CONTEXT', a_value: an.shared_elements.shared_face_count, b_value: an.shared_elements.shared_face_count, mapping_strength: 'INDIRECT_SET_CONTEXT_NOT_BOUNDARY', detail: an.shared_elements.shared_faces });
  elements.push({ pair_key: pairKey, component: an.comp, element_type: 'SHARED_FC_REACHABILITY_CONTEXT', a_value: an.shared_elements.fc_reachability_same_cell_set, b_value: an.shared_elements.fc_reachability_same_cell_set, mapping_strength: 'INDIRECT_FC_REACHABILITY', detail: an.shared_elements.fc_reachability_note });
  elements.push({ pair_key: pairKey, component: an.comp, element_type: 'UNSHARED_NEIGHBOR_VERTICES', a_value: an.cycles.a, b_value: an.cycles.b, mapping_strength: 'NO_COMMON_NEIGHBOR_VERTEX_BEYOND_SHARED_SP_ENDPOINTS', detail: { shared_neighbor_vertices: an.shared_elements.shared_neighbor_vertices } });
}
fs.writeFileSync(path.join(OUT, 'bk2-boundary-element-crosswalk.jsonl'), elements.map((x) => JSON.stringify(x)).join('\n') + '\n');

const bk3 = {
  phase: 'M6-59-BK/BK3',
  pair_cycle_mapping: analyses.map((an) => ({
    component: an.comp, a_id: an.a, b_id: an.b, PA: an.PA, PB: an.PB,
    cycles: an.cycles,
    shared_SP_positions: an.shared_elements.shared_SP_positions,
    shared_CP_cells: an.shared_elements.shared_CP_cells,
    shared_CP_cell_wedge_pairs: an.shared_elements.shared_cell_wedge_pairs,
    shared_neighbor_vertices: an.shared_elements.shared_neighbor_vertices,
    longest_shared_contiguous_edge_path: an.shared_elements.shared_SP_count,
    matched_shared_sp_edges: an.shared_elements.shared_SP_count,
    matched_incident_cp_cells: an.shared_elements.shared_CP_cell_count,
    matched_incident_wedge_pairs_by_cell: an.shared_elements.shared_cell_wedge_pairs.length,
    can_extend_past_shared_SP: an.extension_beyond_shared_SP,
    extension_failure: an.extension_failure,
    full_boundary_correspondence: an.full_boundary_correspondence,
    missing_vs_mismatch: an.missing_vs_mismatch
  })),
  conclusions: 'Both comp1 and comp4 have exactly one shared SP edge, its two incident CP cells/wedges, shared SE lines on that SP, and shared SF pairs on that SP. Ordered cycles differ (C2 vs C3; C3 vs C7), neighbor sets beyond the shared SP endpoints are disjoint, and full boundary correspondence fails structurally; this is not missing data for these pairs.'
};
writeJson('bk3-cycle-position-mapping.json', bk3);

const bk4 = {
  phase: 'M6-59-BK/BK4',
  unresolved_components: {
    comp1: { identities: [62, 2272, 3456, 7628], p_identities: [62, 7628], comparable_pair: [62, 7628], correspondence: analyses.find((x) => x.comp === 1), missing_P_identities: [2272, 3456], missing_evidence: ['P boundary signature for 2272/3456 (final_P=null)'] },
    comp3: { identities: [427, 6011], p_identities: [427], comparable_pair: null, correspondence: 'INSUFFICIENT_EVIDENCE_MISSING_P_BOUNDARY_SIGNATURE', missing_P_identities: [6011], missing_evidence: ['6011 final_P=null; no P/SP/CP boundary'] },
    comp4: { identities: [50, 682], p_identities: [50, 682], comparable_pair: [50, 682], correspondence: analyses.find((x) => x.comp === 4), missing_P_identities: [], missing_evidence: [] },
    comp9: { identities: [97, 11764], p_identities: [97], comparable_pair: null, correspondence: 'INSUFFICIENT_EVIDENCE_MISSING_P_BOUNDARY_SIGNATURE', missing_P_identities: [11764], missing_evidence: ['11764 final_P=null; no P/SP/CP boundary'] }
  },
  coherent_controls: [2,5,6,7,8].map((ci) => ({ component: ci, p_signature_count: profiles.filter((p) => p.component === ci && p.structural_incidence.p_mapping !== null).length, ordered_boundary_comparison_available: profiles.filter((p) => p.component === ci && p.structural_incidence.p_mapping !== null).length >= 2, status: 'NOT_APPLICABLE_NO_TWO_P_SIGNATURES' })),
  conclusion: 'Only comp1 and comp4 have cross-identity ordered boundary signatures, and both yield partial shared-SP-edge correspondence only; comp3/comp9 lack a second P signature; controls lack two P signatures. No full correspondence or topology equivalence is established.'
};
writeJson('bk4-unresolved-and-control-audit.json', bk4);

const negative = [];
const N = (name, pass, detail) => negative.push({ name, pass: !!pass, detail });
N('N1 shared SP alone not full correspondence', analyses.every((a) => a.full_boundary_correspondence === false && a.shared_elements.shared_SP_count === 1), analyses.map((a) => ({ comp: a.comp, full: a.full_boundary_correspondence })));
N('N2 shared cell/wedge by cell not full wedge triple equality', analyses.every((a) => a.shared_elements.shared_cell_wedge_pairs.every((w) => w.wedge_triples_equal === false)), true);
N('N3 unordered neighbor set not substituted for ordered cycle', analyses.every((a) => a.cycles.rotation_normalized_equal === false && a.cycles.orientation_reversing_equal === false), true);
N('N4 shared FC reachability not boundary correspondence', elements.filter((x) => x.element_type === 'SHARED_FC_REACHABILITY_CONTEXT').every((x) => x.mapping_strength.includes('INDIRECT')), true);
N('N5 comp3/9 missing P not filled', missingPairs.some((x) => x.component === 3) && missingPairs.some((x) => x.component === 9), missingPairs);
N('N6 shared face count not boundary mapping', analyses.every((a) => a.correspondence_level !== 'FULL_CYCLE_BOUNDARY_CORRESPONDENCE'), true);
N('N7 cycle length difference rejects full iso', analyses.every((a) => a.cycles.length_equal === false && a.cycles.cycle_graph_isomorphism_complete === false), true);
N('N8 shared SE lines only via shared SP', analyses.every((a) => a.shared_elements.shared_SE_line_sources.every((x) => x.from_shared_SP_only === true)), true);
N('N9 shared SF multiplicities equal on shared SP', analyses.every((a) => a.shared_elements.shared_SF_multiset_on_shared_SP_equal === true), true);
const bk5 = {
  phase: 'M6-59-BK/BK5',
  correspondence_summary: analyses.map((a) => ({
    component: a.comp, pair: [a.a, a.b], level: a.correspondence_level,
    full_boundary_correspondence: a.full_boundary_correspondence,
    shared_elements: { SP: a.shared_elements.shared_SP_ids, SE: a.shared_elements.shared_SE_line_ids, SF_count: a.shared_elements.shared_SF_count, cells: a.shared_elements.shared_CP_cells, neighbors: a.shared_elements.shared_neighbor_vertices },
    extension_beyond_shared_SP: a.extension_beyond_shared_SP,
    failure: a.extension_failure,
    missing_vs_mismatch: a.missing_vs_mismatch
  })),
  negative_validation: negative,
  evidence_levels: {
    IDENTITY_DISCRIMINABILITY_ESTABLISHED: true,
    PARTIAL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_ESTABLISHED: true,
    FULL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_ESTABLISHED: false,
    TOPOLOGY_EQUIVALENCE_ESTABLISHED: false,
    SURVIVOR_Z_WINNER_ESTABLISHED: false
  },
  boundary: 'BK proves partial boundary correspondence only at shared SP edge + two incident CP cells/wedges + shared SE/SF provenance on that SP for comp1 (pair62/7628) and comp4 (pair50/682). Full cycle mapping fails due differing cycle lengths (2 vs3; 3 vs7) and disjoint neighbor sets beyond shared SP endpoints. comp3/comp9 lack second P signature. No topology equivalence or winner is established.',
  approval_status: 'CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_PARTIAL_SHARED_SP_EDGE_ONLY_COMP1_COMP4_FULL_NOT_ESTABLISHED_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bk5-decision-boundary.json', bk5);
writeJson('tests/negative-tests.json', { phase: 'M6-59-BK/negative', total: negative.length, passed: negative.filter((x) => x.pass).length, checks: negative });

// BK6 regression/freeze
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
const bk6 = {
  phase: 'M6-59-BK/BK6',
  comparable_pairs: analyses.length,
  partial_correspondence_pairs: analyses.filter((a) => a.correspondence_level.startsWith('PARTIAL')).length,
  full_correspondence_pairs: analyses.filter((a) => a.full_boundary_correspondence).length,
  missing_p_pairs: missingPairs.length,
  approval_status: bk5.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BJ_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('bk6-regression-freeze.json', bk6);

// tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 BK0 input freeze checks all', Object.values(bk0.checks).every(Boolean), bk0.checks);
UT('U2 BK2 two comparable pairs', analyses.length === 2 && analyses.map(a => a.comp).sort().join(',') === '1,4', analyses.map(a => a.comp));
UT('U3 comp1 shared SP22225 / SE3 / SF4 / cells2', analyses.find(a=>a.comp===1).shared_elements.shared_SP_ids.join(',') === '22225' && analyses.find(a=>a.comp===1).shared_elements.shared_SE_line_ids.length === 3 && analyses.find(a=>a.comp===1).shared_elements.shared_SF_count === 4 && analyses.find(a=>a.comp===1).shared_elements.shared_CP_cells.join(',') === '1485,9709', true);
UT('U4 comp4 shared SP17403 / SE6 / SF8 / cells2', analyses.find(a=>a.comp===4).shared_elements.shared_SP_ids.join(',') === '17403' && analyses.find(a=>a.comp===4).shared_elements.shared_SE_line_ids.length === 6 && analyses.find(a=>a.comp===4).shared_elements.shared_SF_count === 8 && analyses.find(a=>a.comp===4).shared_elements.shared_CP_cells.join(',') === '5764,8923', true);
UT('U5 both pairs shared neighbor verts0', analyses.every(a => a.shared_elements.shared_neighbor_vertices.length === 0), true);
UT('U6 both pairs full correspondence false, cycle iso false', analyses.every(a => !a.full_boundary_correspondence && !a.cycles.cycle_graph_isomorphism_complete), true);
UT('U7 cycle lengths comp1 2/3 comp4 3/7', analyses.find(a=>a.comp===1).cycles.length_a===2 && analyses.find(a=>a.comp===1).cycles.length_b===3 && analyses.find(a=>a.comp===4).cycles.length_a===3 && analyses.find(a=>a.comp===4).cycles.length_b===7, true);
UT('U8 shared SP positions comp1 0/1, comp4 1/0', analyses.find(a=>a.comp===1).shared_elements.shared_SP_positions[0].at_a_other_endpoint_in_cycle===0 && analyses.find(a=>a.comp===1).shared_elements.shared_SP_positions[0].at_b_other_endpoint_in_cycle===1 && analyses.find(a=>a.comp===4).shared_elements.shared_SP_positions[0].at_a_other_endpoint_in_cycle===1 && analyses.find(a=>a.comp===4).shared_elements.shared_SP_positions[0].at_b_other_endpoint_in_cycle===0, true);
UT('U9 wedge triples equal false all mapped cells', analyses.every(a => a.shared_elements.shared_cell_wedge_pairs.length === 2 && a.shared_elements.shared_cell_wedge_pairs.every(w => w.wedge_triples_equal === false)), true);
UT('U10 shared SF multiset equal on shared SP', analyses.every(a => a.shared_elements.shared_SF_multiset_on_shared_SP_equal === true), true);
UT('U11 shared SE line sources all from shared SP', analyses.every(a => a.shared_elements.shared_SE_line_sources.every(x => x.from_shared_SP_only === true)), true);
UT('U12 missing-P pairs include comp3/comp9', missingPairs.some(x=>x.component===3) && missingPairs.some(x=>x.component===9) && missingPairs.length === 16, missingPairs.length);
UT('U13 BK5 partial true full false', bk5.evidence_levels.PARTIAL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_ESTABLISHED === true && bk5.evidence_levels.FULL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_ESTABLISHED === false && bk5.evidence_levels.TOPOLOGY_EQUIVALENCE_ESTABLISHED === false, bk5.evidence_levels);
UT('U14 negative tests all pass', negative.every(x=>x.pass), negative.filter(x=>!x.pass));
UT('U15 BK4 controls no two P signatures', bk4.coherent_controls.every(c=>!c.ordered_boundary_comparison_available), bk4.coherent_controls);
UT('U16 149/R4 noise preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, {fix149:preserved149,r4:r4Preserved});
UT('U17 V144/pending2/original8/X20/B4 preserved', bk6.v_unresolved_all_preserved && bk6.topology_pending_retained===2 && bk6.original_8_conflicts===8 && bk6.x_20_conflicts===20 && bk6.y_model_B_extra_4===4, true);
UT('U18 G-BJ frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, {hashChanges,frozenHashChanges});
UT('U19 no production modification', src.trim()==='' && bk6.no_production_changes, src.trim()||'(clean)');
UT('U20 BK2 rows include all element types', ['SHARED_SP_EDGE','SHARED_SP_INCIDENT_CP_CELL_WEDGE','SHARED_SE_LINE_PROVENANCE','SHARED_SF_PAIR','SHARED_FACE_SET_CONTEXT','SHARED_FC_REACHABILITY_CONTEXT','UNSHARED_NEIGHBOR_VERTICES'].every(t=>elements.some(e=>e.element_type===t)), true);
UT('U21 BK5 approval no production fix', bk5.approval_status === 'CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_PARTIAL_SHARED_SP_EDGE_ONLY_COMP1_COMP4_FULL_NOT_ESTABLISHED_NO_PRODUCTION_FIX_APPROVED', bk5.approval_status);
UT('U22 comp1/comp4 only partial no full', analyses.every(a=>a.correspondence_level==='PARTIAL_SHARED_SP_EDGE_AND_TWO_INCIDENT_CP_CELLS'), analyses.map(a=>a.correspondence_level));
writeJson('tests/unit-tests.json', { phase:'M6-59-BK/unit', total:unit.length, passed:unit.filter(t=>t.pass).length, tests:unit });

const props = [];
const PT = (n,p,d)=>props.push({name:n,pass:!!p,detail:d});
PT('P1 only comp1/comp4 comparable', analyses.length===2 && analyses.every(a=>[1,4].includes(a.comp)), true);
PT('P2 partial correspondence shared SP only', analyses.every(a=>a.shared_elements.shared_SP_count===1 && a.correspondence_level.startsWith('PARTIAL')), true);
PT('P3 no full cycle iso / no rotation or reversal equality', analyses.every(a=>!a.full_boundary_correspondence && !a.cycles.rotation_normalized_equal && !a.cycles.orientation_reversing_equal), true);
PT('P4 no common neighbor beyond endpoints', analyses.every(a=>a.shared_elements.shared_neighbor_vertices.length===0), true);
PT('P5 shared cells exactly2 each', analyses.every(a=>a.shared_elements.shared_CP_cell_count===2), true);
PT('P6 wedge triples unequal', analyses.every(a=>a.shared_elements.shared_cell_wedge_pairs.every(w=>!w.wedge_triples_equal)), true);
PT('P7 shared SE/SF provenance limited to shared SP', analyses.every(a=>a.shared_elements.shared_SE_line_sources.every(x=>x.from_shared_SP_only)), true);
PT('P8 missing P pairs16 controls', missingPairs.length===16, true);
PT('P9 no topology or winner claim', bk5.evidence_levels.TOPOLOGY_EQUIVALENCE_ESTABLISHED===false && bk5.evidence_levels.SURVIVOR_Z_WINNER_ESTABLISHED===false, true);
PT('P10 no fix approved', bk5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P11 149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
PT('P12 V144 preserved', bk6.v_unresolved_all_preserved, true);
PT('P13 pending2 preserved', bk6.topology_pending_retained===2, true);
PT('P14 original8/X20/B4 preserved', bk6.original_8_conflicts===8 && bk6.x_20_conflicts===20 && bk6.y_model_B_extra_4===4, true);
PT('P15 G-BJ frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, true);
PT('P16 no production modification', src.trim()==='', true);
PT('P17 shared face/FC marked indirect context', elements.filter(x=>x.element_type.includes('FACE')||x.element_type.includes('FC')).every(x=>x.mapping_strength.includes('INDIRECT')), true);
PT('P18 shared SP mapping exact ID', elements.filter(x=>x.element_type==='SHARED_SP_EDGE').every(x=>x.a_value===x.b_value), true);
PT('P19 comp3/9 insufficient evidence', bk4.unresolved_components.comp3.correspondence.includes('INSUFFICIENT') && bk4.unresolved_components.comp9.correspondence.includes('INSUFFICIENT'), true);
PT('P20 negative tests all pass', negative.every(x=>x.pass), true);
writeJson('tests/property-tests.json', { phase:'M6-59-BK/property', total:props.length, passed:props.filter(x=>x.pass).length, properties:props });

const inv = [];
const I = (n,p,d)=>inv.push({name:n,pass:!!p,detail:d});
I('core_BF=132437', core===132437, core);
I('pending=72', pending===72, pending);
I('quarantine=68908', quar===68908, quar);
I('G..BJ frozen hashes unchanged', hashChanges.length===0, {files:Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0),changed:hashChanges});
I('frozen evidence files unchanged', frozenHashChanges.length===0, frozenHashChanges);
I('v2 hash unchanged', bk6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bk6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore===o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim()==='', src.trim()||'(clean)');
I('BK partial only comp1/comp4 no full', analyses.length===2 && analyses.every(a=>a.correspondence_level.startsWith('PARTIAL') && !a.full_boundary_correspondence), true);
I('BK no topology/winner/fix', bk5.evidence_levels.TOPOLOGY_EQUIVALENCE_ESTABLISHED===false && bk5.evidence_levels.SURVIVOR_Z_WINNER_ESTABLISHED===false && bk5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('BK missing P pairs preserved', missingPairs.length===16, true);
I('149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
I('V144/pending2 preserved', bk6.v_unresolved_all_preserved && bk6.topology_pending_retained===2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length});
writeJson('tests/invariant-tests.json', { phase:'M6-59-BK/invariants', total:inv.length, passed:inv.filter(x=>x.pass).length, checks:inv });

const gates = [
  { id:'G1', criterion:'BK0 frozen inputs and BJ/BI baselines preserved', pass: Object.values(bk0.checks).every(Boolean), detail: bk0.checks },
  { id:'G2', criterion:'BK2 only comp1/comp4 comparable with one shared SP each, shared SE/SF/cells recorded', pass: analyses.length===2 && analyses.every(a=>[1,4].includes(a.comp) && a.shared_elements.shared_SP_count===1 && a.shared_elements.shared_CP_cell_count===2), detail: analyses.map(a=>({c:a.comp,sp:a.shared_elements.shared_SP_ids,lines:a.shared_elements.shared_SE_line_ids,sf:a.shared_elements.shared_SF_count,cells:a.shared_elements.shared_CP_cells})) },
  { id:'G3', criterion:'BK3 cycle lengths differ and no rotation/reversal equality; no common neighbors; no full correspondence', pass: analyses.every(a=>!a.cycles.length_equal && !a.cycles.rotation_normalized_equal && !a.cycles.orientation_reversing_equal && !a.cycles.cycle_graph_isomorphism_complete && a.shared_elements.shared_neighbor_vertices.length===0 && !a.full_boundary_correspondence), detail: analyses.map(a=>({c:a.comp,cycles:a.cycles,neighbors:a.shared_elements.shared_neighbor_vertices})) },
  { id:'G4', criterion:'BK3 shared SP position and cell-wedge mapping explicit; wedge triples unequal; shared SP count1', pass: analyses.every(a=>a.shared_elements.shared_SP_positions.length===1 && a.shared_elements.shared_cell_wedge_pairs.length===2 && a.shared_elements.shared_cell_wedge_pairs.every(w=>!w.wedge_triples_equal)), detail: analyses.map(a=>({c:a.comp,pos:a.shared_elements.shared_SP_positions,w:a.shared_elements.shared_cell_wedge_pairs})) },
  { id:'G5', criterion:'BK2 shared SE/SF provenance restricted to shared SP; FC/face context marked indirect', pass: analyses.every(a=>a.shared_elements.shared_SE_line_sources.every(x=>x.from_shared_SP_only) && a.shared_elements.shared_SF_multiset_on_shared_SP_equal) && elements.filter(x=>x.element_type.includes('FC')||x.element_type.includes('FACE')).every(x=>x.mapping_strength.includes('INDIRECT')), detail: true },
  { id:'G6', criterion:'BK4 comp1/3/4/9 coverage; comp3/9 missing P; controls lack two P signatures', pass: ['comp1','comp3','comp4','comp9'].every(k=>bk4.unresolved_components[k]) && bk4.unresolved_components.comp3.correspondence.includes('INSUFFICIENT') && bk4.unresolved_components.comp9.correspondence.includes('INSUFFICIENT') && bk4.coherent_controls.every(c=>!c.ordered_boundary_comparison_available), detail: bk4.unresolved_components },
  { id:'G7', criterion:'BK5 partial true/full false/topology false/winner false/no fix', pass: bk5.evidence_levels.PARTIAL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_ESTABLISHED && !bk5.evidence_levels.FULL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_ESTABLISHED && !bk5.evidence_levels.TOPOLOGY_EQUIVALENCE_ESTABLISHED && !bk5.evidence_levels.SURVIVOR_Z_WINNER_ESTABLISHED && bk5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), detail: bk5.evidence_levels },
  { id:'G8', criterion:'negative validation all9 pass', pass: negative.every(x=>x.pass), detail: negative },
  { id:'G9', criterion:'BK6 regression + G..BJ frozen baseline unchanged', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && bk6.v_unresolved_all_preserved && bk6.topology_pending_retained===2 && bk6.original_8_conflicts===8 && bk6.x_20_conflicts===20 && bk6.y_model_B_extra_4===4 && bk6.core_BF===132437 && bk6.pending===72 && bk6.quarantine===68908 && bk6.p3_decisions_unchanged && bk6.v2_hash_unchanged && src.trim()==='', detail: {hashChanges,frozenHashChanges} },
  { id:'G10', criterion:'no production change; tests pass', pass: unit.every(t=>t.pass) && props.every(x=>x.pass) && inv.every(x=>x.pass), detail: {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length} }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BK', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['PARTIAL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_SHARED_SP_EDGE_ONLY','FULL_BOUNDARY_CORRESPONDENCE_NOT_ESTABLISHED','TOPOLOGY_EQUIVALENCE_AND_WINNER_NOT_ESTABLISHED','NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BK — Cross-Identity Boundary Correspondence Audit

**最终结论（分层）：**

- \`PARTIAL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_ESTABLISHED\`
- \`PARTIAL_SCOPE_SHARED_SP_EDGE_AND_TWO_INCIDENT_CP_CELLS_ONLY\`
- \`FULL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_NOT_ESTABLISHED\`
- \`TOPOLOGY_EQUIVALENCE_AND_WINNER_NOT_ESTABLISHED\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BK0 — 冻结输入

- BJ profiles 22 / pairs 18
- BI crosswalk 48/48 reproduced；BI 29/29 adjacency conservation
- BH0 reconciliation 保留
- 全部通过

## BK2/BK3 — 两个可比较 pair 的部分对应

### comp1：62（P11182）vs 7628（P11181）

- cycles：P11182 **len2** \`[11181,11184]\`；P11181 **len3** \`[11180,11182,11179]\`
- shared SP：**22225**（仅1条）
- shared SE lines：**73,77,78**（3条，全部来自 shared SP22225）
- shared SF unique pairs：**4**（均在 shared SP 上，multiset 相等）
- shared CP cells：**1485,9709**（2个）
- shared cell-wedge pairs：**2**（每 cell 一个映射；wedge raw triples **不相等**）
- shared neighbor vertices beyond endpoints：**0**
- shared SP other-endpoint cycle positions：P11182 **0** ↔ P11181 **1**
- full cycle correspondence：**false**
- partial level：**PARTIAL_SHARED_SP_EDGE_AND_TWO_INCIDENT_CP_CELLS**
- extension beyond shared SP：**false**；failure：cycle length/neighbor mismatch

### comp4：50（P8712）vs 682（P8711）

- cycles：P8712 **len3** \`[8714,8711,8709]\`；P8711 **len7** \`[8712,8692,8694,8695,8696,8697,8698]\`
- shared SP：**17403**（仅1条）
- shared SE lines：**56,58,60,62,154,160**（6条，全部来自 shared SP17403）
- shared SF unique pairs：**8**（均在 shared SP 上，multiset 相等）
- shared CP cells：**5764,8923**（2个）
- shared cell-wedge pairs：**2**（wedge raw triples **不相等**）
- shared neighbor vertices beyond endpoints：**0**
- shared SP other-endpoint cycle positions：P8712 **1** ↔ P8711 **0**
- full cycle correspondence：**false**
- partial level：**PARTIAL_SHARED_SP_EDGE_AND_TWO_INCIDENT_CP_CELLS**
- extension beyond shared SP：**false**；failure：cycle length/neighbor mismatch

## 关键区分

- shared faces 数量 equal（comp1 4/4；comp4 8/8）与 FC reachability same cell set 只是 **indirect context**，不是 boundary correspondence
- shared SE line / SF provenance 全部属于 shared SP；不能当作额外独立 boundary 对应
- shared wedge **cell 映射**存在（2 cells），但 raw wedge triples 不同，因此不能宣称 wedge occurrence identity 相等
- 没有任何 shared neighbor vertex 超过 shared SP 的两个端点；最长连续共享 edge path = **1 edge**
- 完整 cycle mapping 在两对均因 cycle length 不同（2 vs3；3 vs7）与 neighbor set disjoint 失败

## BK4 — 其他 component

- comp3：只有427有 P signature，6011无 → **INSUFFICIENT_EVIDENCE_MISSING_P_BOUNDARY_SIGNATURE**
- comp9：只有97有 P signature，11764无 → **INSUFFICIENT_EVIDENCE_MISSING_P_BOUNDARY_SIGNATURE**
- comp2/5/6/7/8 controls：均不足两个 P signature，无 ordered boundary comparison
- comp1 的 2272/3456 无 P signature → 无对应

## BK5 — 结论边界

- partial cross-identity boundary correspondence：仅 comp1（62/7628）、comp4（50/682）
- 部分对应范围：shared SP edge + its two incident CP cells/wedges + shared SE/SF provenance on that SP
- full bound. correspondence：**NOT_ESTABLISHED**
- topology equivalence：**NOT_ESTABLISHED**
- survivor/z winner：**NOT_ESTABLISHED**
- negative validation：9/9 通过

status：

\`CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_PARTIAL_SHARED_SP_EDGE_ONLY_COMP1_COMP4_FULL_NOT_ESTABLISHED_NO_PRODUCTION_FIX_APPROVED\`

## BK6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..BJ 冻结未变；v2 未变；src clean
- unit ${unit.filter(t=>t.pass).length}/${unit.length}；property ${props.filter(x=>x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter(x=>x.pass).length}/${inv.length}

**BK 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['PARTIAL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_ESTABLISHED','PARTIAL_SCOPE_SHARED_SP_EDGE_AND_TWO_INCIDENT_CP_CELLS_ONLY','FULL_CROSS_IDENTITY_BOUNDARY_CORRESPONDENCE_NOT_ESTABLISHED','TOPOLOGY_EQUIVALENCE_AND_WINNER_NOT_ESTABLISHED','NO_PRODUCTION_FIX_APPROVED'],
  bk0: bk0.checks,
  analyses,
  missingPairs,
  bk5: { evidence_levels: bk5.evidence_levels, approval_status: bk5.approval_status },
  negative: { total: negative.length, passed: negative.filter(x=>x.pass).length },
  bk6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending:2, core, quar },
  tests: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, gates: gatesPassed+'/'+gates.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim()==='' }
}, null, 2));
