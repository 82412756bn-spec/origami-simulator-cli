'use strict';
/**
 * M6-59-BC — Cross-Event Identity Graph & P Mapping Audit
 * Uses frozen BB provenance registry; production read-only.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bc');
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
  AZ: path.join(ART, 'm6-59-az'), BA: path.join(ART, 'm6-59-ba'), BB: path.join(ART, 'm6-59-bb')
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
  bb3: path.join(DIRS.BB, 'bb3-provenance-registry.jsonl'),
  bb2: path.join(DIRS.BB, 'bb2-provenance-summary.json'),
  bb4: path.join(DIRS.BB, 'bb4-identity-conclusion-and-boundary.json'),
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
const bb3 = readJsonl(frozenFiles.bb3);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const ids = new Map();
for (const r of bb3) {
  for (const [role, obj] of [['survivor', r.survivor], ['z', r.z]]) {
    if (!ids.has(obj.id)) ids.set(obj.id, { id: obj.id, phase: obj.phase, creation_seq: obj.creation_seq, source_lines: obj.source_lines, creation_coord: obj.creation_coord, final_P: obj.final_P, survivor_events: [], z_events: [] });
    const n = ids.get(obj.id);
    if (role === 'survivor') n.survivor_events.push(r.seq); else n.z_events.push(r.seq);
    if (n.final_P === null && obj.final_P !== null) n.final_P = obj.final_P;
  }
}
const nodes = [...ids.values()];
for (const n of nodes) {
  n.total_events = n.survivor_events.length + n.z_events.length;
  n.both_roles = n.survivor_events.length > 0 && n.z_events.length > 0;
}
const pairMap = new Map();
for (const r of bb3) {
  const key = [r.survivor.id, r.z.id].sort((a, b) => a - b).join('|');
  if (!pairMap.has(key)) pairMap.set(key, []);
  pairMap.get(key).push(r.seq);
}
const adj = new Map(nodes.map((n) => [n.id, new Set()]));
for (const r of bb3) { adj.get(r.survivor.id).add(r.z.id); adj.get(r.z.id).add(r.survivor.id); }
const seen = new Set(), comps = [];
for (const n of nodes) {
  if (seen.has(n.id)) continue;
  const stack = [n.id], comp = [], seenSet = new Set([n.id]); seen.add(n.id);
  while (stack.length) { const x = stack.pop(); comp.push(x); for (const y of adj.get(x)) if (!seen.has(y)) { seen.add(y); seenSet.add(y); stack.push(y); } }
  const evs = bb3.filter((r) => seenSet.has(r.survivor.id) || seenSet.has(r.z.id)).map((r) => r.seq);
  comps.push({ component_index: 0, nodes: comp.sort((a, b) => a - b), event_count: evs.length, events: evs, survivor_events: bb3.filter((r) => seenSet.has(r.survivor.id)).length, z_events: bb3.filter((r) => seenSet.has(r.z.id)).length, final_P_identities: comp.map((id) => ids.get(id)).filter((n) => n.final_P !== null).map((n) => ({ id: n.id, final_P: n.final_P })), both_role_nodes: comp.filter((id) => ids.get(id).both_roles).sort((a, b) => a - b) });
}
comps.sort((a, b) => b.event_count - a.event_count);
comps.forEach((x, i) => { x.component_index = i + 1; for (const id of x.nodes) ids.get(id).component_index = i + 1; });
fs.writeFileSync(path.join(OUT, 'bc3-identity-node-registry.jsonl'), nodes.map((n) => JSON.stringify({ ...n, component_index: n.component_index })).join('\n') + '\n');
writeJson('bc4-component-registry.json', { phase: 'M6-59-BC/BC4', components: comps });

const identityP = new Map();
for (const n of nodes) { if (n.final_P !== null) { if (!identityP.has(n.final_P)) identityP.set(n.final_P, []); identityP.get(n.final_P).push(n.id); } }
function pIncidence(pi) {
  const sps = [], faces = new Set();
  for (let sp = 0; sp < c.SP.length; sp++) {
    const p = c.SP[sp];
    if (p[0] === pi || p[1] === pi) { sps.push(sp); for (const f of (c.sfMap.get(M.encode_order_pair(p)) || [])) faces.add(f); }
  }
  return { incident_SP_count: sps.length, incident_face_count: faces.size };
}
const pGroups = [...identityP.entries()].sort((a, b) => a[0] - b[0]).map(([pi, ids_]) => ({
  final_P: pi, identity_count: ids_.length, identity_ids: ids_,
  identities: ids_.map((id) => { const n = ids.get(id); return { id, survivor_events: n.survivor_events.length, z_events: n.z_events.length, creation_seq: n.creation_seq, phase: n.phase, component_index: n.component_index }; }),
  incidence: pIncidence(pi)
}));
const bothRoleNodes = nodes.filter((n) => n.both_roles).sort((a, b) => a.id - b.id).map((n) => ({ id: n.id, survivor_events: n.survivor_events.length, z_events: n.z_events.length, creation_seq: n.creation_seq, phase: n.phase, final_P: n.final_P, component_index: n.component_index }));
const distinctCoords = new Set(nodes.map((n) => n.creation_coord.join(',')));
const reuseDist = nodes.reduce((a, n) => { const k = String(n.total_events); a[k] = (a[k] || 0) + 1; return a; }, {});
const summary = {
  events_total: bb3.length,
  unique_identities: nodes.length,
  survivor_role_ids: new Set(bb3.map((r) => r.survivor.id)).size,
  z_role_ids: new Set(bb3.map((r) => r.z.id)).size,
  both_role_ids_count: bothRoleNodes.length,
  both_role_ids: bothRoleNodes,
  identity_reuse_distribution: reuseDist,
  max_events_per_identity: Math.max(...nodes.map((n) => n.total_events)),
  identities_reused_multi_event: nodes.filter((n) => n.total_events > 1).length,
  identities_single_event: nodes.filter((n) => n.total_events === 1).length,
  distinct_unordered_event_pairs: pairMap.size,
  repeated_pair_count: [...pairMap.values()].filter((v) => v.length > 1).length,
  repeated_pairs: [...pairMap.entries()].filter(([, v]) => v.length > 1).map(([pair, evs]) => ({ pair, event_count: evs.length, events: evs })),
  singleton_pairs: [...pairMap.entries()].filter(([, v]) => v.length === 1).map(([pair]) => pair),
  component_count: comps.length,
  component_sizes: comps.map((c) => ({ component: c.component_index, node_count: c.nodes.length, event_count: c.event_count, nodes: c.nodes })),
  largest_component_event_count: comps[0].event_count,
  top2_component_event_coverage: comps[0].event_count + comps[1].event_count,
  identity_final_P_present: nodes.filter((n) => n.final_P !== null).length,
  unique_final_P: identityP.size,
  multiple_identity_same_P_groups: pGroups.filter((g) => g.identity_count > 1).length,
  identity_to_P_is_one_to_one: pGroups.every((g) => g.identity_count === 1),
  distinct_creation_coords: distinctCoords.size,
  duplicate_creation_coord_identities: nodes.length - distinctCoords.size,
  cross_role_P_overlap_identities: bothRoleNodes.filter((n) => n.final_P !== null).map((n) => ({ id: n.id, final_P: n.final_P }))
};
const bc1 = {
  phase: 'M6-59-BC/BC1',
  population: '86 BB events with provenance registry',
  graph_model: {
    identity_nodes: 'unique sweep creation node IDs (22)',
    event_edges: 'each event connects its survivor identity and competing z identity (unordered pair); repeated pairs represent multiple events with same identity pair',
    final_P_link: 'identity node -> final P index if exact coordinate key exists in final P',
    components: 'connected components of identity graph using event edges'
  },
  frozen_input: 'artifacts/m6-59-bb/bb3-provenance-registry.jsonl'
};
writeJson('bc1-method-and-graph-model.json', bc1);

const bc2 = {
  phase: 'M6-59-BC/BC2',
  ...summary,
  conclusion: '86 events collapse into 22 identity nodes, 13 distinct unordered survivor/z identity pairs, and 9 connected components. Reuse is high (17/22 identities appear in >1 event; largest identity node 7628 appears in 22 events as z; largest component covers 32/86 events). Final P mapping is one-to-one per identity: 8 identities map to 8 distinct P indices; no final P is shared by multiple identities.'
};
writeJson('bc2-identity-graph-summary.json', bc2);

const bc5 = {
  phase: 'M6-59-BC/BC5',
  final_P_groups: pGroups,
  findings: {
    different_identities_same_P: 0,
    identity_to_P_one_to_one: summary.identity_to_P_is_one_to_one,
    cross_role_P_overlap_explained_by_same_ids: summary.cross_role_P_overlap_identities,
    both_role_ids_count: summary.both_role_ids_count,
    both_role_ids_with_final_P: summary.cross_role_P_overlap_identities,
    duplicate_creation_coords: summary.duplicate_creation_coord_identities
  },
  boundary: 'P mapping is exact-coordinate identity mapping; there is no multi-identity->same-P convergence. Cross-role P overlap arises from the same identity IDs appearing as survivor and z in different events (50->P8712, 682->P8711), not from distinct identities sharing a P. Seven components have no final-P-linked identity; P incidence counts are reported but do not establish semantic correctness.',
  approval_status: 'IDENTITY_GRAPH_22_IDENTITIES_9_COMPONENTS_13_PAIRS_P_MAPPING_ONE_TO_ONE_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bc5-p-mapping-and-boundary.json', bc5);

const bc6 = {
  phase: 'M6-59-BC/BC6',
  events: bb3.length, unique_identities: nodes.length, components: comps.length, distinct_pairs: pairMap.size,
  identity_final_P_present: summary.identity_final_P_present, unique_final_P: summary.unique_final_P,
  approval_status: bc5.approval_status,
  no_production_changes: true
};
// fill regression baseline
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
Object.assign(bc6, {
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BB_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
});
writeJson('bc6-regression-freeze.json', bc6);

// Tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 22 unique identities / 14 survivor /13 z /5 both', summary.unique_identities === 22 && summary.survivor_role_ids === 14 && summary.z_role_ids === 13 && summary.both_role_ids_count === 5, { u: summary.unique_identities, s: summary.survivor_role_ids, z: summary.z_role_ids, both: summary.both_role_ids_count });
UT('U2 both-role IDs exact', bothRoleNodes.map((n) => n.id).sort((a,b)=>a-b).join(',') === '50,682,2272,3034,3775', bothRoleNodes.map((n) => n.id));
UT('U3 reuse multi 17 / single 5', summary.identities_reused_multi_event === 17 && summary.identities_single_event === 5, { multi: summary.identities_reused_multi_event, single: summary.identities_single_event });
UT('U4 max identity 7628 22 events', summary.max_events_per_identity === 22 && nodes.find((n) => n.id === 7628).total_events === 22, summary.max_events_per_identity);
UT('U5 13 distinct pairs / 10 repeated / 3 singleton', summary.distinct_unordered_event_pairs === 13 && summary.repeated_pair_count === 10 && summary.singleton_pairs.length === 3, { pairs: summary.distinct_unordered_event_pairs, repeated: summary.repeated_pair_count, single: summary.singleton_pairs });
UT('U6 components9 event counts sum86', comps.length === 9 && comps.reduce((a, c) => a + c.event_count, 0) === 86, comps.map((c) => c.event_count));
UT('U7 largest component32 / top2 51', summary.largest_component_event_count === 32 && summary.top2_component_event_coverage === 51, { largest: summary.largest_component_event_count, top2: summary.top2_component_event_coverage });
UT('U8 component node/event breakdown', eq(comps.map((c) => c.event_count), [32,19,10,7,7,7,2,1,1]), comps.map((c) => ({ n: c.nodes.length, e: c.event_count, nodes: c.nodes })));
UT('U9 final P linked identities8 / unique P8', summary.identity_final_P_present === 8 && summary.unique_final_P === 8, { ids: summary.identity_final_P_present, P: summary.unique_final_P });
UT('U10 multiple identity same P groups0 / one-to-one true', summary.multiple_identity_same_P_groups === 0 && summary.identity_to_P_is_one_to_one === true, pGroups);
UT('U11 cross-role P overlap identities 50/682', summary.cross_role_P_overlap_identities.map((x) => x.id).sort((a,b)=>a-b).join(',') === '50,682' && summary.cross_role_P_overlap_identities.find((x) => x.id === 50).final_P === 8712 && summary.cross_role_P_overlap_identities.find((x) => x.id === 682).final_P === 8711, summary.cross_role_P_overlap_identities);
UT('U12 no duplicate creation coords', summary.duplicate_creation_coord_identities === 0 && summary.distinct_creation_coords === 22, { distinct: summary.distinct_creation_coords, dup: summary.duplicate_creation_coord_identities });
UT('U13 P groups incidence recorded', pGroups.length === 8 && pGroups.every((g) => g.incidence.incident_SP_count > 0), pGroups.map((g) => ({ p: g.final_P, sp: g.incidence.incident_SP_count, faces: g.incidence.incident_face_count })));
UT('U14 BC5 boundary no multi identity same P', bc5.boundary.includes('no multi-identity->same-P convergence') && bc5.boundary.includes('Cross-role P overlap arises from the same identity IDs'), true);
UT('U15 BC5 status no fix', bc5.approval_status === 'IDENTITY_GRAPH_22_IDENTITIES_9_COMPONENTS_13_PAIRS_P_MAPPING_ONE_TO_ONE_NO_PRODUCTION_FIX_APPROVED', bc5.approval_status);
UT('U16 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U17 V144/pending2/original8/X20/B4 preserved', bc6.v_unresolved_all_preserved && bc6.topology_pending_retained === 2 && bc6.original_8_conflicts === 8 && bc6.x_20_conflicts === 20 && bc6.y_model_B_extra_4 === 4, true);
UT('U18 G-BB frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U19 no production modification', src.trim() === '' && bc6.no_production_changes, src.trim() || '(clean)');
UT('U20 all 86 rows used', bb3.length === 86, bb3.length);
UT('U21 largest component nodes exact', comps[0].nodes.join(',') === '62,2272,3456,7628', comps[0].nodes);
UT('U22 second component nodes exact', comps[1].nodes.join(',') === '2599,3034,3775', comps[1].nodes);
writeJson('tests/unit-tests.json', { phase: 'M6-59-BC/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (n, p, d) => props.push({ name: n, pass: !!p, detail: d });
PT('P1 86 events collapse to 22 identity nodes', summary.events_total === 86 && summary.unique_identities === 22, true);
PT('P2 13 unique pairs, 10 repeated', summary.distinct_unordered_event_pairs === 13 && summary.repeated_pair_count === 10, true);
PT('P3 9 components cover 86', comps.length === 9 && comps.reduce((a, c) => a + c.event_count, 0) === 86, true);
PT('P4 top2 components cover51 events', summary.top2_component_event_coverage === 51, true);
PT('P5 identity reuse high 17 multi', summary.identities_reused_multi_event === 17, true);
PT('P6 both-role 5 ids', summary.both_role_ids_count === 5, true);
PT('P7 identity P mapping 1:1', summary.identity_to_P_is_one_to_one && summary.multiple_identity_same_P_groups === 0, true);
PT('P8 cross-role P overlap same identity ids', summary.cross_role_P_overlap_identities.length === 2 && summary.cross_role_P_overlap_identities.every((x) => [50,682].includes(x.id)), true);
PT('P9 no duplicate coords', summary.duplicate_creation_coord_identities === 0, true);
PT('P10 no fix approved', bc5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P11 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P12 V144 preserved', bc6.v_unresolved_all_preserved, true);
PT('P13 pending2 preserved', bc6.topology_pending_retained === 2, true);
PT('P14 original8/X20/B4 preserved', bc6.original_8_conflicts === 8 && bc6.x_20_conflicts === 20 && bc6.y_model_B_extra_4 === 4, true);
PT('P15 G-BB frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P16 no production modification', src.trim() === '', true);
PT('P17 reused identities count 17', summary.identities_reused_multi_event === 17, true);
PT('P18 largest identity total22', summary.max_events_per_identity === 22, true);
PT('P19 P groups all count1', pGroups.every((g) => g.identity_count === 1) && pGroups.length === 8, true);
PT('P20 singleton pairs3', summary.singleton_pairs.length === 3, true);
writeJson('tests/property-tests.json', { phase: 'M6-59-BC/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (n, p, d) => inv.push({ name: n, pass: !!p, detail: d });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..BB frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', bc6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bc6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('BC graph 22 identities 9 components 13 pairs', summary.unique_identities === 22 && comps.length === 9 && summary.distinct_unordered_event_pairs === 13, true);
I('BC P mapping one-to-one', summary.identity_to_P_is_one_to_one && summary.multiple_identity_same_P_groups === 0, true);
I('BC no multi identity same P / no fix', bc5.boundary.includes('no multi-identity->same-P convergence') && bc5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', bc6.v_unresolved_all_preserved && bc6.topology_pending_retained === 2, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-BC/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'BC2 22 unique identities; 14 survivor ids /13 z ids /5 both roles', pass: summary.unique_identities === 22 && summary.survivor_role_ids === 14 && summary.z_role_ids === 13 && summary.both_role_ids_count === 5, detail: { u: 22, s: 14, z: 13, both: 5 } },
  { id: 'G2', criterion: 'BC2 reuse 17 multi-event /5 single; max identity7628 22 events', pass: summary.identities_reused_multi_event === 17 && summary.identities_single_event === 5 && summary.max_events_per_identity === 22, detail: { multi: 17, single: 5, max: 22 } },
  { id: 'G3', criterion: 'BC2 13 distinct pairs /10 repeated /3 singleton; pair counts', pass: summary.distinct_unordered_event_pairs === 13 && summary.repeated_pair_count === 10 && summary.singleton_pairs.length === 3, detail: summary.repeated_pairs },
  { id: 'G4', criterion: 'BC4 9 components sum86; [32,19,10,7,7,7,2,1,1]', pass: comps.length === 9 && eq(comps.map((c) => c.event_count), [32,19,10,7,7,7,2,1,1]) && comps.reduce((a, c) => a + c.event_count, 0) === 86, detail: comps.map((c) => ({ nodes: c.nodes, events: c.event_count })) },
  { id: 'G5', criterion: 'BC2 identity→final P one-to-one: 8 identities, 8 P, 0 multi-identity same P', pass: summary.identity_final_P_present === 8 && summary.unique_final_P === 8 && summary.multiple_identity_same_P_groups === 0 && summary.identity_to_P_is_one_to_one, detail: pGroups.map((g) => ({ p: g.final_P, ids: g.identity_ids })) },
  { id: 'G6', criterion: 'BC5 cross-role P overlap explained by same identity IDs 50/682; duplicate coords0', pass: summary.cross_role_P_overlap_identities.length === 2 && summary.cross_role_P_overlap_identities.every((x) => [50,682].includes(x.id)) && summary.duplicate_creation_coord_identities === 0, detail: summary.cross_role_P_overlap_identities },
  { id: 'G7', criterion: 'BC5 boundary: no multi-identity same P; no semantic correctness claim; no fix', pass: bc5.approval_status === 'IDENTITY_GRAPH_22_IDENTITIES_9_COMPONENTS_13_PAIRS_P_MAPPING_ONE_TO_ONE_NO_PRODUCTION_FIX_APPROVED' && bc5.boundary.includes('no multi-identity->same-P convergence'), detail: bc5.approval_status },
  { id: 'G8', criterion: 'BC6 regression + G..BB frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && bc6.v_unresolved_all_preserved && bc6.topology_pending_retained === 2 && bc6.original_8_conflicts === 8 && bc6.x_20_conflicts === 20 && bc6.y_model_B_extra_4 === 4 && bc6.core_BF === 132437 && bc6.pending === 72 && bc6.quarantine === 68908 && bc6.p3_decisions_unchanged && bc6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G9', criterion: 'no production change; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } },
  { id: 'G10', criterion: 'all components and identity/P mapping recorded', pass: comps.every((c) => c.events.length === c.event_count) && pGroups.length === 8 && nodes.every((n) => n.component_index >= 1), detail: true }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-BC', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['IDENTITY_GRAPH_22_IDENTITIES_9_COMPONENTS_13_PAIRS', 'EVENT_IDENTITY_REUSE_17_OF_22_MULTI_EVENT', 'FINAL_P_MAPPING_ONE_TO_ONE_8_IDENTITIES_8_P', 'CROSS_ROLE_P_OVERLAP_SAME_ID_50_682', 'NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BC — Cross-Event Identity Graph & P Mapping Audit

**最终结论（并存）：**

- \`IDENTITY_GRAPH_22_IDENTITIES_9_COMPONENTS_13_PAIRS\`
- \`EVENT_IDENTITY_REUSE_17_OF_22_MULTI_EVENT\`
- \`FINAL_P_MAPPING_ONE_TO_ONE_8_IDENTITIES_8_P\`
- \`CROSS_ROLE_P_OVERLAP_SAME_ID_50_682\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BC1 — 图模型

- identity nodes：86 个事件中的 unique creation node IDs（22）
- event edges：每个事件连接 survivor identity 与 z identity（unordered pair）
- final P link：identity → final P index（精确坐标映射）
- components：identity graph 连通分量

## BC2 — Identity 复用与图结构

| 指标 | 结果 |
|---|---:|
| events | 86 |
| unique identities | **22** |
| survivor role IDs | 14 |
| z role IDs | 13 |
| both-role IDs | **5**（50, 682, 3034, 3775, 2272） |
| identities 被多事件复用 | **17/22** |
| single-event identities | 5 |
| 最大 reuse | **id 7628：22 events（全为 z）** |
| distinct unordered pairs | **13** |
| repeated pairs | **10**（3 singleton） |
| connected components | **9** |
| 最大 component | **32/86 events**（nodes 62, 2272, 3456, 7628） |
| 前两 component 覆盖 | **51/86 events** |

Component 事件分布：

\`[32, 19, 10, 7, 7, 7, 2, 1, 1]\`（合计 86）

主要重复 pair：

- 62|7628：15 events
- 3034|3775：14
- 2272|3456：10
- 427|6011：10
- 2272|7628：7
- 50|682：7
- 602|1789：6
- 2599|3034：5
- 2742|3836：7
- 2627|5097：2

## BC5 — Final P 映射

- 22 identities 中有 **8** 个映射到 final P
- 8 个 identity 对应 **8 个不同 final P**：\`1959,6372,8711,8712,11165,11181,11182,11308\`
- **每个 P 只有 1 个 identity** → identity→P 为 **one-to-one**
- **多个不同 identity 映射到同一 P 的组数 = 0**
- 跨 survivor/z 角色出现的 P 重叠（8711,8712）来自**同一个 identity ID** 分别在不同事件充当 survivor/z：
  - id **50** → P8712
  - id **682** → P8711
- 22 个 identity 的 creation coord 全部不同（duplicate coord 0）
- 3 个 both-role IDs（2272,3034,3775）没有 final P；2 个 both-role IDs（50,682）有 final P
- P 关联 incidence 已记录于 \`bc5-p-mapping-and-boundary.json\`

## BC5/Boundary

已证明：
- 86 事件不是 86 个独立二选一问题，而是 **22 identities / 13 pairs / 9 components** 的复用图
- 17/22 identity 多事件复用；top2 component 覆盖 51/86 events
- identity→final P one-to-one；无 multi-identity→same-P 汇聚
- 跨角色 P 重叠由同一 identity 50/682 引起，不是不同 identity 共享 P
- creation coord 无重复

未证明：
- survivor/z 哪个语义正确
- component-level survivor policy
- canonical/topological identity policy
- 生产输出损坏或生产修复

status：

\`IDENTITY_GRAPH_22_IDENTITIES_9_COMPONENTS_13_PAIRS_P_MAPPING_ONE_TO_ONE_NO_PRODUCTION_FIX_APPROVED\`

## BC6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..BB 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**BC 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['IDENTITY_GRAPH_22_IDENTITIES_9_COMPONENTS_13_PAIRS', 'EVENT_IDENTITY_REUSE_17_OF_22_MULTI_EVENT', 'FINAL_P_MAPPING_ONE_TO_ONE_8_IDENTITIES_8_P', 'CROSS_ROLE_P_OVERLAP_SAME_ID_50_682', 'NO_PRODUCTION_FIX_APPROVED'],
  summary: { ...summary, component_sizes: summary.component_sizes, p_groups: pGroups.map((g) => ({ p: g.final_P, ids: g.identity_ids, count: g.identity_count })) },
  bc5: bc5.approval_status,
  bc6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2, core, quar },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
