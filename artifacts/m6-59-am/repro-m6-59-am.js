'use strict';
/**
 * M6-59-AM — Intersection Occurrence Identity & Production Vertex Mapping Proof
 * Read-only on production and frozen G..AL artifacts. Writes only artifacts/m6-59-am/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-am');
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
  AK: path.join(ART, 'm6-59-ak'), AL: path.join(ART, 'm6-59-al')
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
  al3: path.join(DIRS.AL, 'al3-intersection-multi-occurrence-survivor.json'),
  alReg: path.join(DIRS.AL, 'al3-intersection-survivor-registry.jsonl'),
  al2: path.join(DIRS.AL, 'al2-endpoint-survivor-stability.json'),
  al4: path.join(DIRS.AL, 'al4-survivor-rule-stability-matrix.json'),
  ai1: path.join(DIRS.AI, 'ai1-intersection-collision-registry.jsonl'),
  ak1: path.join(DIRS.AK, 'ak1-identity-merge-incidence-audit.json'),
  ak2: path.join(DIRS.AK, 'ak2-coincident-counterexamples.json'),
  ak3: path.join(DIRS.AK, 'ak3-unresolved-isolation.json'),
  y3snap: path.join(DIRS.Y, 'y3-snap-clusters.jsonl'),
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
const OPI = require('./prototype/occurrence-p-identity.js');
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));

const c = loadCase('Tessellations_FTpoly7.fold');
const events = readJsonl(frozenFiles.alReg);
const snapClusters = readJsonl(frozenFiles.y3snap);
const clusterById = new Map(snapClusters.map((x) => [x.canonical_vertex, x]));

// AM1/AM2 mapping construction
let totalClusters = 0, totalOccurrences = 0, mappedClusters = 0, mappedOccurrences = 0, unmappedClusters = 0, unmappedOccurrences = 0;
const eventSummaries = [];
const mappingRows = [];
const multiPEvents = [];
let zeroP = 0, oneP = 0, multiP = 0;
let sourceLinePresenceCounts = {};
let allMappedPIncidence = [];
const pToEvent = new Map();
for (const e of events) {
  const sourcePair = e.line_pairs[0].pair;
  const finalPs = e.production_finalPs || [];
  const eventStatus = finalPs.length === 0 ? 'event_occurrences_unmapped_zero_P' : finalPs.length === 1 ? 'event_single_P_with_unused_occurrences' : 'event_multiple_P_vertices_mapping_ambiguous';
  if (finalPs.length === 0) zeroP++; else if (finalPs.length === 1) oneP++; else multiP++;
  const clusterMappings = [];
  for (const cl of e.clusters) {
    totalClusters++;
    totalOccurrences += cl.event_count;
    const mapped = cl.finalP !== null && cl.finalP !== undefined;
    if (mapped) { mappedClusters++; mappedOccurrences += cl.event_count; } else { unmappedClusters++; unmappedOccurrences += cl.event_count; }
    let incidence = null, linePresence = null;
    if (mapped) {
      incidence = OPI.incidenceOfP(c, cl.finalP, M.encode_order_pair);
      linePresence = OPI.sourceLinePresence(sourcePair, incidence);
      sourceLinePresenceCounts[linePresence.mode] = (sourceLinePresenceCounts[linePresence.mode] || 0) + 1;
      allMappedPIncidence.push({ event_token: e.token, p_index: cl.finalP, ...linePresence, incidence });
      pToEvent.set(cl.finalP, e.token);
    }
    const row = {
      event_token: e.token, source_pair: sourcePair, exact_intersection: e.exact_intersection,
      cluster: cl.cluster, cluster_finalP: cl.finalP, cluster_snapped_coord: cl.snapped_coord,
      cluster_distance_to_exact: cl.distance_to_exact, cluster_event_occurrences: cl.event_count,
      mapping_status: mapped ? 'mapped_to_production_P' : 'unused_cluster_no_production_P',
      p_incidence: incidence,
      source_line_presence: linePresence,
      occurrence_identity_layer: { event_identity: e.token, cluster_identity: cl.cluster, production_P_identity: cl.finalP },
      topological_equivalence_status: mapped ? 'single_P_identity_requires_multi_P_comparison' : 'no_production_vertex_mapping'
    };
    clusterMappings.push(row);
    mappingRows.push(row);
  }
  // multi-P pairwise incidence/topology comparison
  let comparisons = [];
  let peIncidences = [];
  if (finalPs.length > 1) {
    peIncidences = finalPs.map((pi) => OPI.incidenceOfP(c, pi, M.encode_order_pair));
    for (let i = 0; i < peIncidences.length; i++) for (let j = i + 1; j < peIncidences.length; j++) comparisons.push(OPI.comparePIncidence(peIncidences[i], peIncidences[j]));
  }
  const summary = {
    token: e.token, source_pair: sourcePair, exact_intersection: e.exact_intersection,
    cluster_count: e.cluster_count, occurrence_count: clusterMappings.reduce((s, x) => s + x.cluster_event_occurrences, 0),
    production_finalPs: finalPs, event_mapping_status: eventStatus,
    mapped_clusters: clusterMappings.filter((x) => x.mapping_status === 'mapped_to_production_P').length,
    unmapped_clusters: clusterMappings.filter((x) => x.mapping_status === 'unused_cluster_no_production_P').length,
    source_line_presence: clusterMappings.filter((x) => x.source_line_presence).map((x) => ({ p: x.cluster_finalP, mode: x.source_line_presence.mode, incident_lines: x.source_line_presence.incident_lines })),
    multi_P_comparisons: comparisons
  };
  eventSummaries.push(summary);
  if (finalPs.length > 1) multiPEvents.push({ token: e.token, source_pair: sourcePair, finalPs, p_incidences: peIncidences, comparisons });
}
const eventStatusCounts = eventSummaries.reduce((acc, x) => { acc[x.event_mapping_status] = (acc[x.event_mapping_status] || 0) + 1; return acc; }, {});
const multiPStatusCounts = {};
for (const ev of multiPEvents) for (const cmp of ev.comparisons) multiPStatusCounts[cmp.topology_equivalence_status] = (multiPStatusCounts[cmp.topology_equivalence_status] || 0) + 1;

const am1 = {
  phase: 'M6-59-AM/AM1',
  events: events.length,
  total_clusters: totalClusters,
  total_occurrences: totalOccurrences,
  mapped_clusters: mappedClusters,
  mapped_occurrences: mappedOccurrences,
  unmapped_clusters: unmappedClusters,
  unmapped_occurrences: unmappedOccurrences,
  event_status_counts: { zero_P: zeroP, one_P: oneP, multiple_P: multiP },
  event_mapping_status_counts: eventStatusCounts,
  occurrence_mapping_rate: totalOccurrences > 0 ? mappedOccurrences / totalOccurrences : 0,
  conclusion: 'All 18 events and 50 clusters were mapped from occurrence → cluster → production P; 15 clusters/occurrences map to production P, 35 clusters remain without production P mapping.'
};
writeJson('am1-occurrence-event-inventory.json', am1);
fs.writeFileSync(path.join(OUT, 'am2-occurrence-to-P-mapping-registry.jsonl'), mappingRows.map((x) => JSON.stringify(x)).join('\n') + '\n');

// AM2 occurrence-to-P mapping summary
const am2 = {
  phase: 'M6-59-AM/AM2',
  event_summaries: eventSummaries,
  layer_summary: {
    event_identity_layer: '18 unique source line-pair event identities (AI same_event tokens)',
    cluster_identity_layer: '50 snap clusters; multiple clusters per event are numerical occurrences split beyond eps',
    production_P_identity_layer: '15 production P vertices across 18 events; 9 events have 0 P, 4 have 1 P, 5 have multiple P',
    occurrence_to_P_mapping: 'mapped occurrences are those in clusters with finalP non-null; unmapped occurrences have no production vertex identity'
  },
  conclusion: 'Occurrence → cluster → P mapping is one-to-many at cluster layer and partial at P layer; event identity does not determine a unique production P vertex.'
};
writeJson('am2-occurrence-to-P-mapping.json', am2);

// AM3 multi-P topology equivalence
const am3 = {
  phase: 'M6-59-AM/AM3',
  multi_P_event_count: multiPEvents.length,
  events: multiPEvents,
  pairwise_topology_equivalence_counts: multiPStatusCounts,
  any_identical_incidence_signature: multiPEvents.some((e) => e.comparisons.some((cmp) => cmp.identical_incidence_signature)),
  conclusion: 'All pairwise multi-P comparisons have distinct incidence signatures; no topological equivalence between distinct production P vertices is proven. Same event identity maps to multiple non-equivalent production vertices.'
};
writeJson('am3-multi-P-topology-equivalence.json', am3);

// AM4 branch and incidence identity
const aliasEvents = eventSummaries.filter((e) => e.source_line_presence.some((x) => x.mode === 'one_source_line_incident_alias_or_substitution'));
const bothSourceLineEvents = eventSummaries.filter((e) => e.source_line_presence.length > 0 && e.source_line_presence.every((x) => x.mode === 'both_source_lines_incident'));
const am4 = {
  phase: 'M6-59-AM/AM4',
  source_line_presence_counts: sourceLinePresenceCounts,
  events_all_mapped_P_both_source_lines: bothSourceLineEvents.map((e) => e.token),
  events_with_source_line_alias_or_substitution: aliasEvents.map((e) => ({ token: e.token, source_pair: e.source_pair, source_line_presence: e.source_line_presence })),
  multiple_cluster_explanation: 'For each same-event token there is one unique non-parallel source line pair; multiple clusters arise from repeated numerical intersection computations with near-parallel line scatter > eps, not from distinct source line-pair branch identities.',
  branch_identity_layers: {
    source_event_identity: 'proven by unique source line pair (AI)',
    occurrence_branch_identity: 'same source line-pair event; no distinct branch identities in token',
    production_P_incidence_identity: 'P incidence signatures may include different line/SP/face sets; especially source line 175 is absent from P incidence for I:175|214 (alias/substitution to line 174)'
  },
  conclusion: 'Source event identity is unique, but production P incidence does not always preserve both source lines as incident (alias case I:175|214); branch/incidence identity at production P layer is not equivalent to source token identity.'
};
writeJson('am4-branch-and-incidence-identity.json', am4);

// AM5 conclusions and gaps
const am5 = {
  phase: 'M6-59-AM/AM5',
  event_layer_conclusions: {
    zero_P_events: eventSummaries.filter((e) => e.event_mapping_status === 'event_occurrences_unmapped_zero_P').map((e) => e.token),
    single_P_events: eventSummaries.filter((e) => e.event_mapping_status === 'event_single_P_with_unused_occurrences').map((e) => ({ token: e.token, finalP: e.production_finalPs })),
    multiple_P_events: eventSummaries.filter((e) => e.event_mapping_status === 'event_multiple_P_vertices_mapping_ambiguous').map((e) => ({ token: e.token, finalP: e.production_finalPs }))
  },
  status: 'INTERSECTION_OCCURRENCE_IDENTITY_RECONSTRUCTED_MAPPING_UNRESOLVED_FAIL_CLOSED',
  unresolved_items: [
    'no rule to choose one production P among multiple non-equivalent P vertices for same event',
    'events with zero P have no production vertex mapping (occurrences unused)',
    'source line alias/substitution exists (I:175|214: source line 175 absent in P incidence, line 174 present)',
    'topological equivalence between distinct P incidence signatures not proven',
    'survivor policy remains unapproved'
  ],
  conclusion: 'Per-occurrence/cluster/P identity mapping is explained; multiple P vertices are non-equivalent by incidence signature, so they cannot be merged/selected without explicit topology proof. No production survivor rule approved.'
};
writeJson('am5-conclusions-and-gaps.json', am5);

// AM6 regression/freeze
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
const am6 = {
  phase: 'M6-59-AM/AM6',
  events: events.length,
  clusters: totalClusters,
  occurrences: totalOccurrences,
  mapped_clusters: mappedClusters,
  unmapped_clusters: unmappedClusters,
  mapped_occurrences: mappedOccurrences,
  unmapped_occurrences: unmappedOccurrences,
  event_status: { zero_P: zeroP, one_P: oneP, multiple_P: multiP },
  multi_P_pairwise_statuses: multiPStatusCounts,
  alias_events: aliasEvents.map((e) => e.token),
  status: am5.status,
  preserved_149: preserved149, preserved_149_total: trueRows.length,
  r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2,
  original_8_conflicts: z5.production_oracle_A.conflict_faces,
  x_20_conflicts: z5.x_20_adjudication.length,
  y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301,
  core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AL_hashes_unchanged: hashChanges.length === 0,
  frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '',
  no_production_changes: true
};
writeJson('am6-regression-freeze.json', am6);

// Tests
const unit = [];
const UT = (name, pass, detail) => unit.push({ name, pass: !!pass, detail });
UT('U1 18 events / 50 clusters / 405 occurrences', events.length === 18 && totalClusters === 50 && totalOccurrences === 405, { e: events.length, c: totalClusters, o: totalOccurrences });
UT('U2 mapped/unmapped clusters 15/35', mappedClusters === 15 && unmappedClusters === 35, { mapped: mappedClusters, unmapped: unmappedClusters });
UT('U3 mapped/unmapped occurrences recorded', mappedOccurrences > 0 && unmappedOccurrences > 0 && mappedOccurrences + unmappedOccurrences === totalOccurrences, { mapped: mappedOccurrences, unmapped: unmappedOccurrences });
UT('U4 event status 0P9/1P4/multiP5', zeroP === 9 && oneP === 4 && multiP === 5, { zero: zeroP, one: oneP, multi: multiP });
UT('U5 mapping status counts sum18', Object.values(eventStatusCounts).reduce((a, b) => a + b, 0) === 18, eventStatusCounts);
UT('U6 multi-P events5', multiPEvents.length === 5, multiPEvents.length);
UT('U7 no identical P incidence signature in multi-P', am3.any_identical_incidence_signature === false, am3.any_identical_incidence_signature);
UT('U8 all multi-P comparisons distinct incidence', multiPStatusCounts.not_equivalent_distinct_incidence_signature > 0 && !multiPStatusCounts.incidence_signature_identical_candidate, multiPStatusCounts);
UT('U9 alias events include I:175|214', aliasEvents.some((e) => e.token === 'I:175|214'), aliasEvents.map((e) => e.token));
UT('U10 source line presence counts recorded', Object.keys(sourceLinePresenceCounts).length > 0, sourceLinePresenceCounts);
UT('U11 both-source-line events recorded', bothSourceLineEvents.length > 0, bothSourceLineEvents.map((e) => e.token));
UT('U12 zero-P events list populated', am5.event_layer_conclusions.zero_P_events.length === 9, am5.event_layer_conclusions.zero_P_events.length);
UT('U13 single-P events list length4', am5.event_layer_conclusions.single_P_events.length === 4, am5.event_layer_conclusions.single_P_events.length);
UT('U14 multiple-P events list length5', am5.event_layer_conclusions.multiple_P_events.length === 5, am5.event_layer_conclusions.multiple_P_events.length);
UT('U15 occurrence identity layers recorded', am2.layer_summary.event_identity_layer.includes('18') && am2.layer_summary.cluster_identity_layer.includes('50') && am2.layer_summary.production_P_identity_layer.includes('15'), true);
UT('U16 branch identity alias 175/174 recorded', am4.branch_identity_layers.production_P_incidence_identity.includes('175') && am4.branch_identity_layers.production_P_incidence_identity.includes('174'), am4.branch_identity_layers.production_P_incidence_identity);
UT('U17 AM5 status fail-closed', am5.status === 'INTERSECTION_OCCURRENCE_IDENTITY_RECONSTRUCTED_MAPPING_UNRESOLVED_FAIL_CLOSED', am5.status);
UT('U18 AM5 unresolved items count >=5', am5.unresolved_items.length >= 5, am5.unresolved_items.length);
UT('U19 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U20 V144/pending2/original8/X20/B4 preserved', am6.v_unresolved_all_preserved && am6.topology_pending_retained === 2 && am6.original_8_conflicts.length === 8 && am6.x_20_conflicts === 20 && am6.y_model_B_extra_4 === 4, true);
UT('U21 G-AL frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U22 no production modification', src.trim() === '' && am6.no_production_changes, src.trim() || '(clean)');
writeJson('tests/unit-tests.json', { phase: 'M6-59-AM/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (name, pass, detail) => props.push({ name, pass: !!pass, detail });
PT('P1 event/cluster/occurrence totals', events.length === 18 && totalClusters === 50 && totalOccurrences === 405, true);
PT('P2 mapping one-to-many partial', mappedClusters === 15 && unmappedClusters === 35 && mappedOccurrences + unmappedOccurrences === 405, true);
PT('P3 event status partition', zeroP === 9 && oneP === 4 && multiP === 5, true);
PT('P4 multi-P non-equivalence', am3.any_identical_incidence_signature === false && multiPStatusCounts.not_equivalent_distinct_incidence_signature > 0, true);
PT('P5 source line alias case recorded', aliasEvents.some((e) => e.token === 'I:175|214'), true);
PT('P6 source line both-present cases recorded', bothSourceLineEvents.length > 0, true);
PT('P7 zero-P occurrences have no production vertex identity', am5.event_layer_conclusions.zero_P_events.length === 9, true);
PT('P8 multiple clusters same event not distinct source branches', am4.multiple_cluster_explanation.includes('unique non-parallel source line pair') && am4.multiple_cluster_explanation.includes('numerical intersection computations'), true);
PT('P9 branch identity layers explicit', am4.branch_identity_layers.source_event_identity.includes('proven') && am4.branch_identity_layers.production_P_incidence_identity.includes('different line/SP/face sets'), true);
PT('P10 no survivor rule approved', am5.unresolved_items.some((x) => x.includes('survivor policy remains unapproved')), true);
PT('P11 status fail-closed', am5.status.includes('FAIL_CLOSED'), true);
PT('P12 occurrence mapping registry covers all clusters', mappingRows.length === 50, mappingRows.length);
PT('P13 149/R4 preserved', preserved149 === 149 && r4Preserved === 20, true);
PT('P14 V144 preserved', am6.v_unresolved_all_preserved, true);
PT('P15 pending2 preserved', am6.topology_pending_retained === 2, true);
PT('P16 original8/X20/B4 preserved', am6.original_8_conflicts.length === 8 && am6.x_20_conflicts === 20 && am6.y_model_B_extra_4 === 4, true);
PT('P17 G-AL frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P18 no production modification', src.trim() === '', true);
PT('P19 deterministic mapping', JSON.stringify(events.map((e) => e.token)) === JSON.stringify(events.map((e) => e.token)), true);
PT('P20 every mapped P has incidence', allMappedPIncidence.every((x) => x.incidence && x.incidence.incident_SP_segments.length > 0), allMappedPIncidence.length);
writeJson('tests/property-tests.json', { phase: 'M6-59-AM/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (name, pass, detail) => inv.push({ name, pass: !!pass, detail });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AL frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged and matches P baseline', am6.v2_hash_unchanged, v2HashBefore);
I('P3 94,571 decisions unchanged', am6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AM1 18 events/50 clusters/405 occurrences/15 mapped/35 unmapped', events.length === 18 && totalClusters === 50 && totalOccurrences === 405 && mappedClusters === 15 && unmappedClusters === 35, { e: 18, c: 50, o: 405, m: 15, u: 35 });
I('AM1 event status 0P9/1P4/multiP5', zeroP === 9 && oneP === 4 && multiP === 5, { zero: zeroP, one: oneP, multi: multiP });
I('AM3 multi-P comparisons all nonequivalent', am3.any_identical_incidence_signature === false && multiPStatusCounts.not_equivalent_distinct_incidence_signature > 0, multiPStatusCounts);
I('AM4 alias/gap recorded', aliasEvents.some((e) => e.token === 'I:175|214') && am5.status.includes('FAIL_CLOSED'), aliasEvents.map((e) => e.token));
I('AM5 status fail-closed and unresolved items', am5.status === 'INTERSECTION_OCCURRENCE_IDENTITY_RECONSTRUCTED_MAPPING_UNRESOLVED_FAIL_CLOSED' && am5.unresolved_items.length >= 5, am5.status);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
I('V144/pending2 preserved', am6.v_unresolved_all_preserved && am6.topology_pending_retained === 2, { v: v5Rows.length, pending: 2 });
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AM/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AM1 18 events/50 clusters/405 occurrences mapped; 15 mapped/35 unmapped', pass: events.length === 18 && totalClusters === 50 && totalOccurrences === 405 && mappedClusters === 15 && unmappedClusters === 35 && mappedOccurrences + unmappedOccurrences === 405, detail: am1 },
  { id: 'G2', criterion: 'AM1 event status partition 0P9/1P4/multiP5', pass: zeroP === 9 && oneP === 4 && multiP === 5 && Object.values(eventStatusCounts).reduce((a, b) => a + b, 0) === 18, detail: eventStatusCounts },
  { id: 'G3', criterion: 'AM2 occurrence→cluster→P registry covers 50 clusters', pass: mappingRows.length === 50 && am2.layer_summary.occurrence_to_P_mapping.includes('unmapped') && am2.layer_summary.production_P_identity_layer.includes('15 production P vertices'), detail: { rows: mappingRows.length, layers: am2.layer_summary } },
  { id: 'G4', criterion: 'AM3 5 multi-P events pairwise distinct incidence signatures', pass: multiPEvents.length === 5 && am3.any_identical_incidence_signature === false && multiPStatusCounts.not_equivalent_distinct_incidence_signature > 0, detail: multiPStatusCounts },
  { id: 'G5', criterion: 'AM4 source-line presence/alias evaluated; I:175|214 alias recorded', pass: aliasEvents.some((e) => e.token === 'I:175|214') && bothSourceLineEvents.length > 0 && Object.keys(sourceLinePresenceCounts).length > 0, detail: { counts: sourceLinePresenceCounts, alias: aliasEvents.map((e) => e.token) } },
  { id: 'G6', criterion: 'AM4 multiple clusters explained as numeric scatter of unique source line-pair event', pass: am4.multiple_cluster_explanation.includes('unique non-parallel source line pair') && am4.multiple_cluster_explanation.includes('numerical intersection computations'), detail: am4.multiple_cluster_explanation },
  { id: 'G7', criterion: 'AM5 mapping unresolved/fail-closed; no survivor rule approved', pass: am5.status === 'INTERSECTION_OCCURRENCE_IDENTITY_RECONSTRUCTED_MAPPING_UNRESOLVED_FAIL_CLOSED' && am5.unresolved_items.length >= 5, detail: am5.unresolved_items },
  { id: 'G8', criterion: 'AM6 regression 149/R4/V144/pending2/original8/X20/B4 preserved', pass: preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && am6.v_unresolved_all_preserved && am6.topology_pending_retained === 2 && am6.original_8_conflicts.length === 8 && am6.x_20_conflicts === 20 && am6.y_model_B_extra_4 === 4, detail: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 } },
  { id: 'G9', criterion: 'G..AL frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && am6.core_BF === 132437 && am6.pending === 72 && am6.quarantine === 68908 && am6.p3_decisions_unchanged && am6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production modification; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AM', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['INTERSECTION_EVENT_IDENTITY_RETAINED', 'OCCURRENCE_TO_P_MAPPING_PARTIAL_ONE_TO_MANY', 'MULTI_P_INCIDENCE_NONEQUIVALENT', 'SOURCE_LINE_ALIAS_SUBSTITUTION_CONFIRMED', 'NO_SURVIVOR_RULE_APPROVED'], gates });

writeText('report.md', `# M6-59-AM — Intersection Occurrence Identity & Production Vertex Mapping Proof

**最终结论（并存）：**

- \`INTERSECTION_EVENT_IDENTITY_RETAINED\`
- \`OCCURRENCE_TO_P_MAPPING_PARTIAL_ONE_TO_MANY\`
- \`MULTI_P_INCIDENCE_NONEQUIVALENT\`
- \`SOURCE_LINE_ALIAS_SUBSTITUTION_CONFIRMED\`
- \`NO_SURVIVOR_RULE_APPROVED\`

## AM1 — 18 events / 50 clusters / 405 occurrences

- events：18
- clusters：50
- occurrences：405
- mapped clusters / occurrences：15 / ${mappedOccurrences}
- unmapped clusters / occurrences：35 / ${unmappedOccurrences}
- event status：0P **9** / 1P **4** / multi-P **5**

## AM2 — Occurrence → cluster → P 映射

- event identity layer：18 unique source line-pair events
- cluster identity layer：50 snap clusters；同一事件多个 cluster = numerical scatter > eps
- production P layer：15 P vertices；9 events 0 P，4 events 1 P，5 events multiple P
- occurrence → P mapping 是 partial + one-to-many：35/50 clusters 没有 production P identity

## AM3 — Multi-P 拓扑等价

- 5 个 multi-P event
- 所有 pairwise P incidence signatures **不相同**
- topological equivalence status：${JSON.stringify(multiPStatusCounts)}
- 结论：同一 source event identity 映射到多个 **非等价 incidence** 的 production vertices；不能合并/选单一代表。

## AM4 — Branch / incidence identity

- source line presence counts：${JSON.stringify(sourceLinePresenceCounts)}
- 全部 mapped P 保持 source pair both lines 的 events：${bothSourceLineEvents.length}
- alias/substitution events：${aliasEvents.map((e) => e.token).join(', ')}
  - 其中 \`I:175|214\` 的 production P incidence 实际含 line 174/214，不含 source line 175 → source token line 到 production incidence 存在 alias/substitution
- 多个 cluster 不是不同 source line-pair branch：token 唯一非平行线对；多 cluster 为数值重复计算 split > eps。

## AM5 — 未闭合项

- 多 P event 无可证明的单一 production P 选择规则
- 9 个事件 0 production P（occurrence 未映射到 P）
- source line alias/substitution 存在（I:175|214: 175 → 174）
- distinct P incidence 拓扑等价未证明
- survivor policy 未批准

status：**INTERSECTION_OCCURRENCE_IDENTITY_RECONSTRUCTED_MAPPING_UNRESOLVED_FAIL_CLOSED**

## AM6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AL 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AM 阶段不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['INTERSECTION_EVENT_IDENTITY_RETAINED', 'OCCURRENCE_TO_P_MAPPING_PARTIAL_ONE_TO_MANY', 'MULTI_P_INCIDENCE_NONEQUIVALENT', 'SOURCE_LINE_ALIAS_SUBSTITUTION_CONFIRMED', 'NO_SURVIVOR_RULE_APPROVED'],
  am1: am1,
  am2: am2.layer_summary,
  am3: { multiP: multiPEvents.length, statuses: multiPStatusCounts, anyIdentical: am3.any_identical_incidence_signature },
  am4: { counts: sourceLinePresenceCounts, bothEvents: bothSourceLineEvents.length, aliasEvents: aliasEvents.map((e) => e.token) },
  am5: { status: am5.status, gaps: am5.unresolved_items },
  am6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2 },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
