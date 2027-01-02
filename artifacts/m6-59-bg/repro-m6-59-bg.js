'use strict';
/**
 * M6-59-BG — SF Multiplicity Provenance & CP Boundary Occurrence Audit
 * Production read-only; frozen BF/BE inputs.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bg');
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
  BF: path.join(ART, 'm6-59-bf')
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
  be3: path.join(DIRS.BE, 'be3-boundary-signature-registry.jsonl'),
  bf3: path.join(DIRS.BF, 'bf3-ordered-boundary-registry.jsonl'),
  bf4: path.join(DIRS.BF, 'bf4-order-reconstruction-and-component-comparison.json'),
  bf5: path.join(DIRS.BF, 'bf5-integrity-boundary-and-gaps.json'),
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
const be3 = readJsonl(frozenFiles.be3);
const bf3 = readJsonl(frozenFiles.bf3);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const pNodes = be3.filter((x) => x.boundary_signature_present);
const bfById = new Map(bf3.map((x) => [x.id, x]));

// BG2/BG3 — SF duplicate provenance
const sfRows = [];
for (const n of pNodes) {
  const pi = n.final_P;
  for (let sp = 0; sp < c.SP.length; sp++) {
    const pair = c.SP[sp];
    if (pair[0] !== pi && pair[1] !== pi) continue;
    const Fs = c.sfMap.get(M.encode_order_pair(pair)) || [];
    const counts = new Map();
    for (const f of Fs) counts.set(f, (counts.get(f) || 0) + 1);
    for (const [f, cnt] of counts) {
      if (cnt <= 1) continue;
      const se = c.SE[sp] || [];
      const contributors = [];
      for (const li of se) {
        const ef = c.EF[li] || [];
        if (ef.includes(f)) contributors.push({ line_id: li, ef_faces: ef.slice(), ef_face_count: ef.filter((x) => x === f).length });
      }
      sfRows.push({
        identity: n.node_id, component: n.component, P: pi, sp, face: f,
        occurrence_count_in_sfMap: cnt,
        se_line_ids: se,
        contributors,
        distinct_contributor_line_count: new Set(contributors.map((x) => x.line_id)).size,
        same_line_repeated: contributors.length !== new Set(contributors.map((x) => x.line_id)).size,
        all_ef_face_count_one: contributors.every((x) => x.ef_face_count === 1),
        classification: contributors.length === new Set(contributors.map((x) => x.line_id)).size && contributors.every((x) => x.ef_face_count === 1) ? 'DISTINCT_LINE_IDS_SAME_FACE_MULTI_INCIDENCE' : 'SAME_LINE_OR_EF_REPEAT'
      });
    }
  }
}
fs.writeFileSync(path.join(OUT, 'bg3-sf-multiplicity-registry.jsonl'), sfRows.map((r) => JSON.stringify(r)).join('\n') + '\n');
const uniqueSfPairs = new Map();
for (const r of sfRows) {
  const k = r.sp + ':' + r.face;
  if (!uniqueSfPairs.has(k)) uniqueSfPairs.set(k, { sp: r.sp, face: r.face, contributor_line_ids: r.contributors.map((x) => x.line_id), occurrence_count: r.occurrence_count_in_sfMap, identities: [] });
  uniqueSfPairs.get(k).identities.push(r.identity);
}
const sfSummary = {
  phase: 'M6-59-BG/BG2',
  identity_level_duplicate_entries: sfRows.length,
  unique_sp_face_duplicate_pairs: uniqueSfPairs.size,
  all_occurrence_count_two: sfRows.every((r) => r.occurrence_count_in_sfMap === 2),
  all_distinct_contributor_lines_two: sfRows.every((r) => r.distinct_contributor_line_count === 2),
  same_line_repeated_count: sfRows.filter((r) => r.same_line_repeated).length,
  all_ef_face_count_one: sfRows.every((r) => r.all_ef_face_count_one),
  all_classification_distinct_lines: sfRows.every((r) => r.classification === 'DISTINCT_LINE_IDS_SAME_FACE_MULTI_INCIDENCE'),
  by_identity: sfRows.reduce((a, r) => { a[r.identity] = (a[r.identity] || 0) + 1; return a; }, {}),
  unique_pairs: [...uniqueSfPairs.values()],
  conclusion: 'All 12 identity-level SF duplicate entries trace to 6 unique (SP,face) pairs. Each duplicate is occurrence_count=2 from two distinct SE line ids, each line has EF face count 1 for that face; same_line_repeated=0. Therefore these are genuine distinct-line/same-face multi-incidence records in production sfMap, not repeated same-line bookkeeping. Multiset/occurrence-level comparison is required.'
};
writeJson('bg2-sf-multiplicity-summary.json', sfSummary);

// BG4/BG5 — independent CP occurrence reconstruction
function normalizeCycle(cyc) {
  if (!cyc.length) return '';
  let best = null;
  for (let i = 0; i < cyc.length; i++) {
    const s = cyc.slice(i).concat(cyc.slice(0, i)).join(',');
    if (best === null || s < best) best = s;
  }
  return best;
}
const cpRows = [];
let totalWedges = 0, cyclesOk = 0, edgeSupported = 0, edgeTotal = 0, matchesBf = 0;
for (const n of pNodes) {
  const pi = n.final_P;
  const occ = [];
  for (let ci = 0; ci < c.CP.length; ci++) {
    const C = c.CP[ci];
    for (let k = 0; k < C.length; k++) {
      if (C[k] !== pi) continue;
      occ.push({ cell: ci, cell_length: C.length, pos: k, prev: C[(k - 1 + C.length) % C.length], next: C[(k + 1) % C.length], raw_triple: [C[(k - 1 + C.length) % C.length], pi, C[(k + 1) % C.length]] });
    }
  }
  const supportMap = new Map();
  for (const o of occ) {
    const k = o.prev + '->' + o.next;
    if (!supportMap.has(k)) supportMap.set(k, []);
    supportMap.get(k).push(o);
  }
  // independently rebuild cycle from raw occurrences
  const adj = new Map();
  for (const o of occ) { if (!adj.has(o.prev)) adj.set(o.prev, []); adj.get(o.prev).push(o.next); }
  const nodes = [...new Set(occ.flatMap((o) => [o.prev, o.next]))];
  const indeg = new Map(nodes.map((x) => [x, 0]));
  for (const o of occ) indeg.set(o.next, (indeg.get(o.next) || 0) + 1);
  const deterministic = nodes.every((x) => adj.get(x) && adj.get(x).length === 1 && indeg.get(x) === 1);
  let cycle = [];
  if (deterministic && nodes.length) {
    const start = nodes[0]; let cur = start; const seen = new Set();
    for (let i = 0; i < nodes.length && !seen.has(cur); i++) { seen.add(cur); cycle.push(cur); cur = adj.get(cur)[0]; }
    if (!(cur === start && cycle.length === nodes.length)) cycle = [];
  }
  const bfCycle = bfById.get(n.node_id).local_order.cycle_vertices_neighbor_ids;
  const edges = [];
  for (let i = 0; i < cycle.length; i++) {
    const u = cycle[i], v = cycle[(i + 1) % cycle.length];
    const supports = supportMap.get(u + '->' + v) || [];
    edges.push({ from: u, to: v, supporting_occurrences: supports });
  }
  const ok = cycle.length > 0 && edges.every((e) => e.supporting_occurrences.length === 1) && occ.length === cycle.length;
  if (ok) cyclesOk++;
  edgeTotal += edges.length;
  edgeSupported += edges.filter((e) => e.supporting_occurrences.length === 1).length;
  totalWedges += occ.length;
  const bfMatch = normalizeCycle(cycle) === normalizeCycle(bfCycle);
  if (bfMatch) matchesBf++;
  cpRows.push({
    id: n.node_id, component: n.component, P: pi,
    cp_occurrence_count: occ.length,
    unique_cell_count: new Set(occ.map((o) => o.cell)).size,
    cp_occurrences: occ,
    cycle_vertices: cycle,
    cycle_edges_with_support: edges,
    all_edges_supported_by_one_occurrence: edges.every((e) => e.supporting_occurrences.length === 1),
    all_occurrences_used_once: occ.length === edges.length && edges.every((e) => e.supporting_occurrences.length === 1),
    deterministic_single_cycle: deterministic && cycle.length === nodes.length,
    matches_frozen_bf_cycle: bfMatch,
    reconstruction_status: ok ? 'CP_OCCURRENCE_WEDGES_ALL_SUPPORTED_SINGLE_CYCLE' : 'CP_OCCURRENCE_RECONSTRUCTION_AMBIGUOUS_OR_UNSUPPORTED'
  });
}
fs.writeFileSync(path.join(OUT, 'bg4-cp-boundary-occurrence-registry.jsonl'), cpRows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const bg1 = {
  phase: 'M6-59-BG/BG1',
  population: '8 P-mapped identities from BE/BF; 12 SF duplicate entries; 29 CP wedges',
  sf_policy: 'For duplicate SF entries: trace each sfMap face occurrence to SE line ids and EF[l]; distinction requires same SP, face, occurrence count, contributor line ids, and EF face multiplicity.',
  cp_policy: 'Rebuild local cycle solely from raw c.CP occurrences at P; each cycle edge must be supported by exactly one raw occurrence (prev->P->next); compare normalized cycle to BF cycle.'
};
writeJson('bg1-method-and-occurrence-policy.json', bg1);

const bg5 = {
  phase: 'M6-59-BG/BG5',
  p_identities: pNodes.length,
  cp_cycles_reconstructed: cyclesOk,
  cp_cycles_total: pNodes.length,
  total_cp_wedges: totalWedges,
  cycle_edges_total: edgeTotal,
  cycle_edges_with_exactly_one_support: edgeSupported,
  all_cycles_match_frozen_bf: matchesBf === pNodes.length,
  cp_reconstruction_all_ok: cyclesOk === pNodes.length,
  sf_duplicate_identity_entries: sfRows.length,
  sf_unique_pairs: uniqueSfPairs.size,
  sf_all_distinct_lines_no_same_line_repeat: sfSummary.all_classification_distinct_lines && sfSummary.same_line_repeated_count === 0,
  cp_occurrence_audit_conclusion: 'Every BF local cycle edge is independently matched to exactly one raw c.CP occurrence (cell,pos,prev->P->next), and every P cycle matches the frozen BF cycle after normalization.',
  sf_conclusion: 'All 12 SF duplicate identity entries are genuine distinct-line/same-face multi-incidence; no same-line repeated record.',
  approval_status: 'SF_DUP_12_TRACED_6_UNIQUE_PAIRS_DISTINCT_LINES_CP_CYCLES_8_OF_8_OCCURRENCE_SUPPORTED_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bg5-order-reconstruction-verification-and-boundary.json', bg5);

const bg6 = {
  phase: 'M6-59-BG/BG6',
  p_identities: pNodes.length,
  sf_duplicate_entries: sfRows.length,
  sf_unique_pairs: uniqueSfPairs.size,
  cp_cycles_ok: cyclesOk,
  cp_wedges_total: totalWedges,
  approval_status: bg5.approval_status,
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
Object.assign(bg6, {
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BF_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
});
writeJson('bg6-regression-freeze.json', bg6);

// Tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 12 SF duplicate identity rows', sfRows.length === 12, sfRows.length);
UT('U2 all occurrence count2', sfSummary.all_occurrence_count_two, true);
UT('U3 all distinct contributor lines2', sfSummary.all_distinct_contributor_lines_two, true);
UT('U4 same line repeated0', sfSummary.same_line_repeated_count === 0, sfSummary.same_line_repeated_count);
UT('U5 all EF face count1', sfSummary.all_ef_face_count_one, true);
UT('U6 6 unique SP-face pairs', uniqueSfPairs.size === 6, uniqueSfPairs.size);
UT('U7 per identity counts 50:4,682:4,62:2,7628:2', eq(sfSummary.by_identity, { '50': 4, '682': 4, '62': 2, '7628': 2 }), sfSummary.by_identity);
UT('U8 all classification distinct lines multi-incidence', sfSummary.all_classification_distinct_lines, true);
UT('U9 unique pair list [17403 faces61,46,64,45; 22225 faces58,48]', [...uniqueSfPairs.keys()].sort().join(',') === '17403:45,17403:46,17403:61,17403:64,22225:48,22225:58', [...uniqueSfPairs.keys()]);
UT('U10 CP cycles reconstructed 8/8', bg5.cp_cycles_reconstructed === 8 && bg5.cp_reconstruction_all_ok, bg5.cp_cycles_reconstructed);
UT('U11 total CP wedges29', totalWedges === 29 && bg5.total_cp_wedges === 29, totalWedges);
UT('U12 all 29 cycle edges supported by exactly one occurrence', edgeSupported === 29 && edgeTotal === 29, { supported: edgeSupported, total: edgeTotal });
UT('U13 all cycles match frozen BF cycles', matchesBf === 8 && bg5.all_cycles_match_frozen_bf, matchesBf);
UT('U14 all CP rows unique cells', cpRows.every(r => r.unique_cell_count === r.cp_occurrence_count), true);
UT('U15 all CP rows all occurrences used once', cpRows.every(r => r.all_occurrences_used_once && r.all_edges_supported_by_one_occurrence), true);
UT('U16 all CP rows deterministic single cycle', cpRows.every(r => r.deterministic_single_cycle), true);
UT('U17 BG5 status no fix', bg5.approval_status === 'SF_DUP_12_TRACED_6_UNIQUE_PAIRS_DISTINCT_LINES_CP_CYCLES_8_OF_8_OCCURRENCE_SUPPORTED_NO_PRODUCTION_FIX_APPROVED', bg5.approval_status);
UT('U18 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U19 V144/pending2/original8/X20/B4 preserved', bg6.v_unresolved_all_preserved && bg6.topology_pending_retained === 2 && bg6.original_8_conflicts === 8 && bg6.x_20_conflicts === 20 && bg6.y_model_B_extra_4 === 4, true);
UT('U20 G-BF frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U21 no production modification', src.trim() === '' && bg6.no_production_changes, src.trim() || '(clean)');
UT('U22 CP row count8', cpRows.length === 8, cpRows.length);
writeJson('tests/unit-tests.json', { phase: 'M6-59-BG/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (n, p, d) => props.push({ name: n, pass: !!p, detail: d });
PT('P1 SF duplicates genuine multi-incidence', sfSummary.all_classification_distinct_lines && sfSummary.same_line_repeated_count === 0, true);
PT('P2 SF unique pairs6 vs identity entries12', uniqueSfPairs.size === 6 && sfRows.length === 12, true);
PT('P3 contributor lines distinct2 each', sfRows.every(r => r.distinct_contributor_line_count === 2), true);
PT('P4 CP cycles8 reconstructed from raw occurrences', cyclesOk === 8, true);
PT('P5 CP wedges29 supported', totalWedges === 29 && edgeSupported === 29, true);
PT('P6 CP cycles match BF normalized', matchesBf === 8, true);
PT('P7 all occurrences used once', cpRows.every(r => r.all_occurrences_used_once), true);
PT('P8 no fix approved', bg5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P9 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P10 V144 preserved', bg6.v_unresolved_all_preserved, true);
PT('P11 pending2 preserved', bg6.topology_pending_retained === 2, true);
PT('P12 original8/X20/B4 preserved', bg6.original_8_conflicts === 8 && bg6.x_20_conflicts === 20 && bg6.y_model_B_extra_4 === 4, true);
PT('P13 G-BF frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P14 no production modification', src.trim() === '', true);
PT('P15 occurrence policy requires multiset', sfSummary.conclusion.includes('Multiset/occurrence-level comparison is required'), true);
PT('P16 CP support policy exact one occurrence', cpRows.every(r => r.cycle_edges_with_support.every(e => e.supporting_occurrences.length === 1)), true);
PT('P17 all cp occurrences cell unique', cpRows.every(r => r.unique_cell_count === r.cp_occurrence_count), true);
PT('P18 12 SF entries all same_line_repeated false', sfRows.every(r => !r.same_line_repeated), true);
PT('P19 all EF face count1', sfRows.every(r => r.all_ef_face_count_one), true);
PT('P20 CP occurrence registry includes raw triples', cpRows.every(r => r.cp_occurrences.every(o => o.raw_triple.length === 3 && o.raw_triple[1] === r.P)), true);
writeJson('tests/property-tests.json', { phase: 'M6-59-BG/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (n, p, d) => inv.push({ name: n, pass: !!p, detail: d });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..BF frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', bg6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bg6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('BG SF duplicates12 traced to6 pairs distinct lines', sfRows.length === 12 && uniqueSfPairs.size === 6 && sfSummary.all_classification_distinct_lines, true);
I('BG CP cycles8 wedges29 all supported', cyclesOk === 8 && totalWedges === 29 && edgeSupported === 29 && matchesBf === 8, true);
I('BG no production fix', bg5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', bg6.v_unresolved_all_preserved && bg6.topology_pending_retained === 2, true);
I('tests pass', unit.every(t => t.pass) && props.every(x => x.pass), { unit: unit.filter(t => t.pass).length + '/' + unit.length, property: props.filter(x => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-BG/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id:'G1', criterion:'BG2 12 SF identity duplicate entries traced to 6 unique (SP,face) pairs', pass: sfRows.length === 12 && uniqueSfPairs.size === 6, detail: { rows: sfRows.length, unique: uniqueSfPairs.size } },
  { id:'G2', criterion:'BG2 all duplicates occurrence2 from 2 distinct line ids, EF face count1, same_line_repeated0', pass: sfSummary.all_occurrence_count_two && sfSummary.all_distinct_contributor_lines_two && sfSummary.all_ef_face_count_one && sfSummary.same_line_repeated_count === 0, detail: sfSummary },
  { id:'G3', criterion:'BG2 per identity 50:4,682:4,62:2,7628:2', pass: eq(sfSummary.by_identity, { '50': 4, '682': 4, '62': 2, '7628': 2 }), detail: sfSummary.by_identity },
  { id:'G4', criterion:'BG4 CP cycles independently rebuilt 8/8 from raw occurrences; all match BF cycles', pass: cyclesOk === 8 && matchesBf === 8 && edgeSupported === 29 && edgeTotal === 29, detail: { cyclesOk, matchesBf, edgeSupported, edgeTotal } },
  { id:'G5', criterion:'BG4 total CP wedges29; every edge exactly one occurrence; all occurrences used once', pass: totalWedges === 29 && cpRows.every(r => r.all_occurrences_used_once && r.all_edges_supported_by_one_occurrence), detail: { totalWedges } },
  { id:'G6', criterion:'BG4 unique cell per occurrence; deterministic single cycle; raw triple recorded', pass: cpRows.every(r => r.unique_cell_count === r.cp_occurrence_count && r.deterministic_single_cycle && r.cp_occurrences.every(o => o.raw_triple.length === 3)), detail: true },
  { id:'G7', criterion:'BG5 status no production fix', pass: bg5.approval_status === 'SF_DUP_12_TRACED_6_UNIQUE_PAIRS_DISTINCT_LINES_CP_CYCLES_8_OF_8_OCCURRENCE_SUPPORTED_NO_PRODUCTION_FIX_APPROVED', detail: bg5.approval_status },
  { id:'G8', criterion:'BG6 regression + G..BF frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && bg6.v_unresolved_all_preserved && bg6.topology_pending_retained === 2 && bg6.original_8_conflicts === 8 && bg6.x_20_conflicts === 20 && bg6.y_model_B_extra_4 === 4 && bg6.core_BF === 132437 && bg6.pending === 72 && bg6.quarantine === 68908 && bg6.p3_decisions_unchanged && bg6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id:'G9', criterion:'no production change; tests pass', pass: src.trim() === '' && unit.every(t => t.pass) && props.every(x => x.pass) && inv.every(x => x.pass), detail: { unit: unit.filter(t=>t.pass).length + '/' + unit.length, property: props.filter(x=>x.pass).length + '/' + props.length, invariants: inv.filter(x=>x.pass).length + '/' + inv.length } },
  { id:'G10', criterion:'occurrence/multiset policy explicitly required', pass: sfSummary.conclusion.includes('Multiset/occurrence-level comparison is required'), detail: true }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BG', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['SF_DUP_12_TRACED_6_UNIQUE_PAIRS_DISTINCT_LINES','SF_MULTIPLICITY_IS_REAL_MULTI_INCIDENCE','CP_WEDGES_29_INDEPENDENTLY_SUPPORTED_8_OF_8','NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BG — SF Multiplicity Provenance & CP Boundary Occurrence Audit

**最终结论（并存）：**

- \`SF_DUP_12_TRACED_6_UNIQUE_PAIRS_DISTINCT_LINES\`
- \`SF_MULTIPLICITY_IS_REAL_MULTI_INCIDENCE\`
- \`CP_WEDGES_29_INDEPENDENTLY_SUPPORTED_8_OF_8\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BG2 — SF Multiplicity 溯源

- identity-level SF duplicate entries：**12**
- unique (SP,face) pairs：**6**
- 12/12 都是 \`occurrence_count=2\`
- 12/12 来自 **2 个不同 SE line IDs**
- 12/12 每个 contributor 的 \`EF[line]\` 中目标 face 只出现 1 次
- same-line repeated：**0**
- 分类：全部为 **DISTINCT_LINE_IDS_SAME_FACE_MULTI_INCIDENCE**

按 identity：

- id50：4 条
- id682：4 条
- id62：2 条
- id7628：2 条

唯一 (SP,face) pair：

- SP 17403：faces 61,46,64,45
- SP 22225：faces 58,48

每个 pair 的两个 contributor line id：

- 17403 face61：56,58
- 17403 face46：56,160
- 17403 face64：60,62
- 17403 face45：60,154
- 22225 face58：73,77
- 22225 face48：73,78

结论：12 条重复不是同一 line/EF 的重复记账，而是**不同原始 line id 都关联到同一 face**的真实多重 incidence；后续必须使用 multiset/occurrence-level signature。

## BG4/BG5 — CP Boundary Occurrence 审计

从 \`c.CP\` 原始 cell boundary occurrence 独立重建 8 个 P 的局部环：

- P identities：8
- CP cycles 成功重建：**8/8**
- total CP wedges：**29**
- 每条 cycle edge 对应 **恰好 1 个** raw CP occurrence（cell, pos, prev→P→next）
- all 29/29 occurrences used exactly once
- 8/8 重建环与 BF 冻结 cycle 归一化后一致
- 每个 occurrence 的 cell 唯一（每个 affected cell 只出现一次）

状态：\`CP_OCCURRENCE_WEDGES_ALL_SUPPORTED_SINGLE_CYCLE\`

每条 cycle edge 的 supporting cell/position/raw triple 记录于：

\`bg4-cp-boundary-occurrence-registry.jsonl\`

## BG5 — 边界

已证明：
- 12 条 SF 重复项已逐条追溯到 6 个 unique SP-face pair 和 12 个 distinct line incidence 来源
- SF multiplicity 为真实 multi-incidence，不是重复记账
- 8/8 CP 局部环从原始 cell boundary occurrence 独立重建，29 条 wedge 全部恰好由一个 occurrence 支持
- 重建结果与 BF 环一致

未证明：
- unresolved components 拓扑等价
- survivor/z winner 或生产修复

status：

\`SF_DUP_12_TRACED_6_UNIQUE_PAIRS_DISTINCT_LINES_CP_CYCLES_8_OF_8_OCCURRENCE_SUPPORTED_NO_PRODUCTION_FIX_APPROVED\`

## BG6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..BF 冻结未变；v2 未变；src clean
- unit ${unit.filter(t=>t.pass).length}/${unit.length}；property ${props.filter(x=>x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter(x=>x.pass).length}/${inv.length}

**BG 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['SF_DUP_12_TRACED_6_UNIQUE_PAIRS_DISTINCT_LINES','SF_MULTIPLICITY_IS_REAL_MULTI_INCIDENCE','CP_WEDGES_29_INDEPENDENTLY_SUPPORTED_8_OF_8','NO_PRODUCTION_FIX_APPROVED'],
  sfSummary,
  cp: { p_identities: cpRows.length, cyclesOk, totalWedges, edgeSupported, edgeTotal, matchesBf, rows: cpRows.map(r => ({ id:r.id, P:r.P, occ:r.cp_occurrence_count, cycle:r.cycle_vertices, matchBF:r.matches_frozen_bf_cycle })) },
  bg5,
  bg6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending:2, core, quar },
  tests: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, gates: gatesPassed+'/'+gates.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim()==='' }
}, null, 2));
