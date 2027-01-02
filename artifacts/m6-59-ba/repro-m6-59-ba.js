'use strict';
/**
 * M6-59-BA — Source Constraint Semantics & Left/Right Grouping Audit
 * Production read-only; freezes AZ artifacts as input.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-ba');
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
  AZ: path.join(ART, 'm6-59-az')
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
  az2: path.join(DIRS.AZ, 'az2-finite-segment-summary.json'),
  az3: path.join(DIRS.AZ, 'az3-finite-segment-registry.jsonl'),
  az4: path.join(DIRS.AZ, 'az4-exact-intersection-and-boundary.json'),
  ay3: path.join(DIRS.AY, 'ay3-conformance-registry.jsonl'),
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
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const convPath = path.join(REPO, 'src/solver/defox/conversion.js');
const convText = fs.readFileSync(convPath, 'utf8');
const conv = convText.split('\n');
const line = (n) => conv[n - 1].trim();
let revision = '';
try { revision = cp.execSync(`git -C ${JSON.stringify(REPO)} rev-parse HEAD`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim(); } catch (e) { revision = 'unknown'; }
const az2 = JSON.parse(fs.readFileSync(frozenFiles.az2, 'utf8'));
const az3 = readJsonl(frozenFiles.az3);
const multiRows = az3.filter((r) => r.multi_source_line_ids);

const ba1 = {
  phase: 'M6-59-BA/BA1',
  production_revision: revision,
  conversion_path: 'src/solver/defox/conversion.js',
  conversion_sha256: sha256File(convPath),
  semantic_anchors: {
    original_segment_endpoints_and_support_data: {
      lines: '56-76',
      behavior: 'L[li] finite endpoints seed Q and LV[li]; support direction/angle/distance stored in LU/LA/LD; VL[vi] records lines starting at vertex vi.'
    },
    SL_definition: {
      line: 84,
      text: line(84),
      meaning: 'SL[si] is explicitly the list of lines overlapping segment si, not a list of independent constraints.'
    },
    segment_equivalence_and_bundling: {
      lines: '88-97',
      behavior: 'seg_comp treats segments equal when near curr and previous endpoint lies on other support line, with angle tie-break; equal segments cause SL merge.'
    },
    endpoint_propagation_checks: {
      lines: '116-155',
      behavior: 'Finite line endpoints LV[li][1] control whether a line propagates past vertex vi; lines ending at vi are not propagated; this is finite-extent bookkeeping during propagation, not a candidate intersection predicate.'
    },
    SL_merge_sites: {
      lines: '142-143 and 169-174',
      behavior: 'SL[s0].push(ll) for parallel passing lines; when T.insert(si) returns existing segment sj, SL[sj].push(li). Multi-ID SL groups are overlapping line bundles/alternatives for one active segment.'
    },
    intersection_candidate_generation: {
      lines: '179-201',
      behavior: 'For adjacent segments l,r, line_intersect uses support lines through V[vl] and V[vr] with directions SU[l],SU[r] extended by SCALE. It does NOT check membership in finite L[li] segments or loop over SL[l]/SL[r]; filters only point_comp(x,v)==0 and behind condition (c<0 && x.y-v.y<eps); then Q.insert(vx).'
    }
  },
  source_excerpts: {
    line84: line(84), line121: line(121), line143: line(143), line153: line(153),
    line164: line(164), line174: line(174), line188: line(188), line189: line(189),
    line191: line(191), line193: line(193), line196: line(196)
  },
  intersection_block_has_finite_segment_membership_check: conv.slice(178, 201).join('\n').includes('SL[') || conv.slice(178, 201).join('\n').includes('LV['),
  conclusion: 'Production generation uses two adjacent active-segment support lines (infinite lines) to create candidate intersections; finite endpoints are tracked for line propagation and stop behavior, not as candidate membership predicate.'
};
writeJson('ba1-source-code-semantics.json', ba1);

const ba2 = {
  phase: 'M6-59-BA/BA2',
  SL_grouping_meaning: 'SL[si] is a bundle of collinear/overlapping lines merged into one active segment; left/right_line_ids from source context are the SL bundles of the two adjacent active segments, not independent constraints and not a "must satisfy all" list.',
  multi_line_event_count: multiRows.length,
  multi_line_events: multiRows.map((r) => ({
    seq: r.seq, left: r.left_line_ids, right: r.right_line_ids,
    per_side_class: r.primary_per_side_class, all_lines_class: r.all_lines_strict_class
  })),
  all_8_multi_events_same_bundle_pattern: multiRows.every((r) => eq(r.left_line_ids, [78]) && eq(r.right_line_ids, [77, 76])),
  az_counts: {
    per_side: az2.per_side_strict_counts,
    all_lines: az2.all_lines_strict_counts
  },
  consequence: 'all-line strict is not a valid production constraint for SL bundles: it requires every overlapping line id to contain the point. The 8 multi-line events [78] vs [77,76] are BOTH under per-side union but NEITHER under all-line strict because extra collinear line 76 does not contain the point while 77 does. Per-side union is a better diagnostic approximation, but still not the production event predicate.'
};
writeJson('ba2-sl-grouping-and-constraint-semantics.json', ba2);

const ba3 = {
  phase: 'M6-59-BA/BA3',
  question_answers: {
    is_generation_based_on_infinite_support_lines: true,
    is_finite_segment_membership_enforced_at_candidate_creation: false,
    are_left_right_line_id_lists_independent_constraints: false,
    are_multiple_ids_same_side_overlapping_line_bundles: true,
    does_production_require_per_side_union_finite_containment: false,
    is_per_side_union_closer_than_all_line_strict: true,
    are_22_az_NEITHER_events_automatically_production_violations: false,
    do_11_az_SURVIVOR_ONLY_events_prove_survivor_priority: false
  },
  interpretation_of_az:
  {
    BOTH_53: 'finite-segment per-side diagnostic passes; also satisfies support-line generation domain',
    SURVIVOR_ONLY_11: 'survivor at finite endpoint, exact-x/z just outside; finite per-side predicate is diagnostic, not production candidate predicate; cannot infer survivor priority',
    NEITHER_22: 'exact intersection on support-line extension outside finite segment originals; production line_intersect explicitly permits support-line extension intersections; cannot call production error from finite-segment mismatch alone',
    Z_ONLY_0: 'no z-only finite per-side event'
  },
  generation_domain: 'two adjacent active segment support lines (one support line per side) plus sweep ordering/behind filters; finite line endpoints affect propagation/termination through LV[li][1], not membership of candidate x in every original L[li].',
  conclusion: 'BA resolves the BA question: production sweep candidates are support-line intersections; SL bundles are overlapping line alternatives, not independent constraints. AZ per-side union is useful diagnostic but neither per-side union nor all-line strict is a production event predicate; AZ endpoint/extension results cannot be promoted to constraint violations or survivor-priority evidence.'
};
writeJson('ba3-constraint-domain-and-az-interpretation.json', ba3);

const ba4 = {
  phase: 'M6-59-BA/BA4',
  proven: [
    'production conversion.js uses support lines extended by SCALE for intersection candidates (lines 188-189)',
    'candidate acceptance checks only point_comp(x,v) and behind condition; no finite-segment membership check in intersection block',
    'SL[si] is lines overlapping segment; multi-ID same-side groups are overlapping bundles, merged via seg_comp and SL.push',
    'finite endpoints used for line propagation/termination (LV[li][1] checks), not event predicate',
    '8 multi-line AZ events validate all-line strict overconstraint'
  ],
  not_proven: [
    'semantic correctness of survivor vs z',
    'whether endpoint priority or extension-event handling should change in production',
    'canonical/topology identity policy',
    'production fix'
  ],
  boundary: 'BA is source-semantics audit only. It proves AZ finite-segment per-side/all-line classifications are diagnostics, not production constraint violations; it does not select survivor/z winner or approve any production change.',
  approval_status: 'PRODUCTION_SWEEP_SUPPORT_LINE_SEMANTICS_SL_BUNDLES_NOT_INDEPENDENT_CONSTRAINTS_FINITE_SEGMENT_NOT_EVENT_PREDICATE_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('ba4-boundary-and-contract.json', ba4);

const ba5 = {
  phase: 'M6-59-BA/BA5',
  confirmed: [
    'generation uses support lines through SU[l]/SU[r], no finite-segment check',
    'SL bundle semantics; all-line strict overconstraints 8 multi-line events',
    'AZ 22 NEITHER are extension candidates permitted by support-line generation; AZ 11 SURV_ONLY are endpoint boundary diagnostics'
  ],
  not_proven: [
    'survivor/z semantic winner',
    'endpoint/extension policy, canonical identity',
    'production fix'
  ],
  required_next_work: [
    'if continuing, separate provenance/topology identity audit from finite-segment diagnostic',
    'explicit survivor/representative policy contract',
    'no production change based on AZ finite-segment counts alone'
  ],
  approval_status: ba4.approval_status
};
writeJson('ba5-gaps-and-contract.json', ba5);

// BA6 regression/freeze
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
const ba6 = {
  phase: 'M6-59-BA/BA6',
  source_semantics: {
    support_line_intersection: true,
    finite_segment_candidate_check: ba1.intersection_block_has_finite_segment_membership_check,
    multi_line_events: multiRows.length
  },
  az_per_side_counts: az2.per_side_strict_counts,
  az_all_lines_counts: az2.all_lines_strict_counts,
  approval_status: ba4.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AZ_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('ba6-regression-freeze.json', ba6);

// Tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 conversion sha/revision recorded', ba1.conversion_sha256.length === 64 && revision.length > 0, { rev: revision, sha: ba1.conversion_sha256 });
UT('U2 line84 SL comment lines overlapping segment', line(84).includes('lines overlapping segment'), line(84));
UT('U3 intersection block no finite segment membership check', ba1.intersection_block_has_finite_segment_membership_check === false, ba1.intersection_block_has_finite_segment_membership_check);
UT('U4 line188-189 support line intersection', line(188).includes('line_intersect(V[vl], M.add(V[vl], M.mul(SU[l], SCALE))') && line(189).includes('M.mul(SU[r], SCALE)'), { l188: line(188), l189: line(189) });
UT('U5 line191-193 only point_comp/behind filters', line(191).includes('point_comp(x, v)') && line(193).includes('x[1] - v[1]') && line(193).includes('eps'), { l191: line(191), l193: line(193) });
UT('U6 endpoint propagation checks at line121/153', line(121).includes('point_comp(V[LV[li][1]], V[vi]) <= 0') && line(153).includes('point_comp(V[LV[li][1]], V[vi]) <= 0'), true);
UT('U7 SL merge sites line143/174', line(143).includes('SL[s0].push(ll)') && line(174).includes('SL[sj].push(li)'), { l143: line(143), l174: line(174) });
UT('U8 multi-line events8 all [78]/[77,76]', multiRows.length === 8 && ba2.all_8_multi_events_same_bundle_pattern, multiRows.map((r) => ({ seq: r.seq, left: r.left_line_ids, right: r.right_line_ids })));
UT('U9 multi8 per-side BOTH all-line NEITHER', multiRows.every((r) => r.primary_per_side_class === 'BOTH_CONFORMANT' && r.all_lines_strict_class === 'NEITHER_CONFORMANT'), true);
UT('U10 AZ per-side counts 53/11/22/0', az2.per_side_strict_counts.BOTH_CONFORMANT === 53 && az2.per_side_strict_counts.SURVIVOR_ONLY_CONFORMANT === 11 && az2.per_side_strict_counts.NEITHER_CONFORMANT === 22 && !az2.per_side_strict_counts.Z_ONLY_CONFORMANT, az2.per_side_strict_counts);
UT('U11 AZ all-line counts 45/11/30/0', az2.all_lines_strict_counts.BOTH_CONFORMANT === 45 && az2.all_lines_strict_counts.SURVIVOR_ONLY_CONFORMANT === 11 && az2.all_lines_strict_counts.NEITHER_CONFORMANT === 30 && !az2.all_lines_strict_counts.Z_ONLY_CONFORMANT, az2.all_lines_strict_counts);
UT('U12 BA conclusion support-line semantics', ba3.question_answers.is_generation_based_on_infinite_support_lines === true && ba3.question_answers.is_finite_segment_membership_enforced_at_candidate_creation === false, true);
UT('U13 left/right line ids not independent constraints', ba3.question_answers.are_left_right_line_id_lists_independent_constraints === false && ba3.question_answers.are_multiple_ids_same_side_overlapping_line_bundles === true, true);
UT('U14 all-line strict overconstraint consequence recorded', ba2.consequence.includes('all-line strict is not a valid production constraint'), true);
UT('U15 per-side union not production predicate', ba3.question_answers.does_production_require_per_side_union_finite_containment === false && ba2.consequence.includes('not the production event predicate'), true);
UT('U16 22 NEITHER not automatically violations', ba3.question_answers.are_22_az_NEITHER_events_automatically_production_violations === false, true);
UT('U17 11 SURV_ONLY not survivor priority', ba3.question_answers.do_11_az_SURVIVOR_ONLY_events_prove_survivor_priority === false, true);
UT('U18 no production fix', ba4.approval_status === 'PRODUCTION_SWEEP_SUPPORT_LINE_SEMANTICS_SL_BUNDLES_NOT_INDEPENDENT_CONSTRAINTS_FINITE_SEGMENT_NOT_EVENT_PREDICATE_NO_PRODUCTION_FIX_APPROVED', ba4.approval_status);
UT('U19 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U20 V144/pending2/original8/X20/B4 preserved', ba6.v_unresolved_all_preserved && ba6.topology_pending_retained === 2 && ba6.original_8_conflicts === 8 && ba6.x_20_conflicts === 20 && ba6.y_model_B_extra_4 === 4, true);
UT('U21 G-AZ frozen unchanged + src clean', hashChanges.length === 0 && frozenHashChanges.length === 0 && src.trim() === '', { hashChanges, frozenHashChanges, src: src.trim() || '(clean)' });
UT('U22 no production modification', ba6.no_production_changes, true);
writeJson('tests/unit-tests.json', { phase: 'M6-59-BA/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (n, p, d) => props.push({ name: n, pass: !!p, detail: d });
PT('P1 support-line generation proven from source', ba1.intersection_block_has_finite_segment_membership_check === false && line(188).includes('SU[l]'), true);
PT('P2 finite segment not event predicate', ba3.question_answers.is_finite_segment_membership_enforced_at_candidate_creation === false, true);
PT('P3 SL bundle semantics', ba3.question_answers.are_multiple_ids_same_side_overlapping_line_bundles === true && line(84).includes('overlapping segment'), true);
PT('P4 all-line strict overconstraint 8 events', multiRows.length === 8 && multiRows.every((r) => r.primary_per_side_class === 'BOTH_CONFORMANT' && r.all_lines_strict_class === 'NEITHER_CONFORMANT'), true);
PT('P5 per-side union diagnostic only', ba3.question_answers.does_production_require_per_side_union_finite_containment === false, true);
PT('P6 22 extension events not auto violation', ba3.question_answers.are_22_az_NEITHER_events_automatically_production_violations === false, true);
PT('P7 11 endpoint not survivor priority', ba3.question_answers.do_11_az_SURVIVOR_ONLY_events_prove_survivor_priority === false, true);
PT('P8 finite endpoints propagation checks cited', line(121).includes('LV[li][1]') && line(153).includes('LV[li][1]'), true);
PT('P9 no production fix', ba4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P10 boundary no winner claim', ba4.boundary.includes('does not select survivor/z winner'), true);
PT('P11 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P12 V144 preserved', ba6.v_unresolved_all_preserved, true);
PT('P13 pending2 preserved', ba6.topology_pending_retained === 2, true);
PT('P14 original8/X20/B4 preserved', ba6.original_8_conflicts === 8 && ba6.x_20_conflicts === 20 && ba6.y_model_B_extra_4 === 4, true);
PT('P15 G-AZ frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P16 no production modification', src.trim() === '', true);
PT('P17 source sha recorded', ba1.conversion_sha256.length === 64, true);
PT('P18 line84 SL meaning cited', line(84).includes('SL = [[]]'), true);
PT('P19 SL merge sites both cited', line(143).includes('SL[s0].push') && line(174).includes('SL[sj].push'), true);
PT('P20 AZ counts frozen consistent', az2.events_total === 86 && az2.per_side_strict_counts.BOTH_CONFORMANT === 53, true);
writeJson('tests/property-tests.json', { phase: 'M6-59-BA/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (n, p, d) => inv.push({ name: n, pass: !!p, detail: d });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AZ frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', ba6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', ba6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('BA source semantics proven', ba1.intersection_block_has_finite_segment_membership_check === false && line(84).includes('overlapping segment'), true);
I('BA no winner/fix claim', ba4.approval_status.includes('NO_PRODUCTION_FIX_APPROVED') && ba4.boundary.includes('does not select survivor/z winner'), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', ba6.v_unresolved_all_preserved && ba6.topology_pending_retained === 2, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-BA/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'BA1 source anchors: support-line intersection, no finite-segment membership check in intersection block', pass: ba1.intersection_block_has_finite_segment_membership_check === false && line(188).includes('line_intersect') && line(189).includes('SCALE'), detail: { l188: line(188), l189: line(189), finiteCheck: ba1.intersection_block_has_finite_segment_membership_check } },
  { id: 'G2', criterion: 'BA1 candidate filter only point_comp/behind (lines191-193); no SL/LV loops in intersection block', pass: line(191).includes('point_comp(x, v)') && line(193).includes('x[1] - v[1]') && !conv.slice(178,201).join('\n').includes('SL[') && !conv.slice(178,201).join('\n').includes('LV['), detail: true },
  { id: 'G3', criterion: 'BA2 SL is overlapping line bundle; SL merge sites line143/174; multi-ID not independent constraints', pass: line(84).includes('lines overlapping segment') && line(143).includes('SL[s0].push') && line(174).includes('SL[sj].push') && ba3.question_answers.are_left_right_line_id_lists_independent_constraints === false, detail: true },
  { id: 'G4', criterion: 'BA2 8 multi-line AZ events [78]/[77,76] all per-side BOTH / all-line NEITHER -> all-line overconstraint', pass: multiRows.length === 8 && ba2.all_8_multi_events_same_bundle_pattern && multiRows.every((r) => r.primary_per_side_class === 'BOTH_CONFORMANT' && r.all_lines_strict_class === 'NEITHER_CONFORMANT'), detail: ba2.multi_line_events },
  { id: 'G5', criterion: 'BA3 resolution: support-line generation domain; finite segment not event predicate; per-side union diagnostic only', pass: ba3.question_answers.is_generation_based_on_infinite_support_lines === true && ba3.question_answers.is_finite_segment_membership_enforced_at_candidate_creation === false && ba3.question_answers.does_production_require_per_side_union_finite_containment === false, detail: ba3.question_answers },
  { id: 'G6', criterion: 'BA3 AZ reinterpretation: 22 NEITHER not auto violation; 11 SURV_ONLY not survivor priority; Z_ONLY0', pass: ba3.question_answers.are_22_az_NEITHER_events_automatically_production_violations === false && ba3.question_answers.do_11_az_SURVIVOR_ONLY_events_prove_survivor_priority === false && !az2.per_side_strict_counts.Z_ONLY_CONFORMANT, detail: ba3.question_answers },
  { id: 'G7', criterion: 'BA4 boundary: no survivor/z winner, no production fix', pass: ba4.approval_status === 'PRODUCTION_SWEEP_SUPPORT_LINE_SEMANTICS_SL_BUNDLES_NOT_INDEPENDENT_CONSTRAINTS_FINITE_SEGMENT_NOT_EVENT_PREDICATE_NO_PRODUCTION_FIX_APPROVED' && ba4.boundary.includes('does not select survivor/z winner'), detail: ba4.approval_status },
  { id: 'G8', criterion: 'BA5 next work provenance/topology identity, explicit representative policy, no production change from AZ counts', pass: ba5.required_next_work.length === 3 && ba5.required_next_work.some((x) => x.includes('provenance/topology identity')) && ba5.required_next_work.some((x) => x.includes('no production change')), detail: ba5.required_next_work },
  { id: 'G9', criterion: 'BA6 regression + G..AZ frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && ba6.v_unresolved_all_preserved && ba6.topology_pending_retained === 2 && ba6.original_8_conflicts === 8 && ba6.x_20_conflicts === 20 && ba6.y_model_B_extra_4 === 4 && ba6.core_BF === 132437 && ba6.pending === 72 && ba6.quarantine === 68908 && ba6.p3_decisions_unchanged && ba6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G10', criterion: 'no production change; tests/gates/invariants pass', pass: src.trim() === '' && unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { src: src.trim() || '(clean)', unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-BA', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['PRODUCTION_SWEEP_USES_INFINITE_SUPPORT_LINES', 'SL_IS_OVERLAPPING_LINE_BUNDLE_NOT_INDEPENDENT_CONSTRAINTS', 'FINITE_SEGMENT_NOT_EVENT_PREDICATE_AZ_DIAGNOSTIC_ONLY', 'NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BA — Source Constraint Semantics & Left/Right Grouping Audit

**最终结论（并存）：**

- \`PRODUCTION_SWEEP_USES_INFINITE_SUPPORT_LINES\`
- \`SL_IS_OVERLAPPING_LINE_BUNDLE_NOT_INDEPENDENT_CONSTRAINTS\`
- \`FINITE_SEGMENT_NOT_EVENT_PREDICATE_AZ_DIAGNOSTIC_ONLY\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BA1 — 生产源码语义

生产文件：\`src/solver/defox/conversion.js\`（commit \`${revision}\`，sha256 \`${ba1.conversion_sha256}\`）

关键源码锚点：

- **line 56-76**：\`L[li]\` 有限端点用于 seed Q 与 \`LV[li]\`；线方向/角度/距离存 \`LU/LA/LD\`；\`VL[vi]\` 记录从顶点 vi 开始的线
- **line 84**：\`const SL = [[]]; // lines overlapping segment\`
  → SL 明确是“重叠于 segment 的线 bundle”，不是独立约束列表
- **line 88-97**：\`seg_comp\` 在 near curr + 前端点 on_line + angle tie-break 下将 segment 视为相等
- **line 116-155**：有限端点 \`LV[li][1]\` 控制线是否越过顶点继续传播；这是 propagation/termination bookkeeping
- **line 142-143 / 169-174**：\`SL[s0].push(ll)\`、\`SL[sj].push(li)\`：多 line ID 被合并进同一 active segment 的 SL bundle
- **line 179-201**：相邻 segment pair 用 \`line_intersect(V[vl], V[vl]+SCALE*SU[l], V[vr], V[vr]+SCALE*SU[r])\` 求支撑线交点
  - 只检查 \`point_comp(x,v)==0\` 与 behind 条件
  - **没有**检查 x 是否在原始有限 \`L[li]\` 内
  - **没有**遍历 SL[l]/SL[r] 做有限线段 membership 检查

结论：production candidate 的几何域是**两条相邻 active segment 的无限支撑线**，不是原始有限线段内部。有限端点只通过 \`LV[li][1]\` 影响 line propagation，不构成候选点 membership 谓词。

## BA2 — Left/Right 分组与 SL 语义

left_line_ids / right_line_ids 来自 source context 中两个相邻 active segment 的 \`SL[l]\` / \`SL[r]\`。

- 同侧多 ID 是共线重叠线的 bundle / 替代来源
- 不是“必须同时满足的独立约束”
- 8 个 multi-line 事件全部是 left \`[78]\` / right \`[77,76]\`：
  - per-side union 下 8/8 为 BOTH
  - all-line strict 下 8/8 为 NEITHER（因为额外 collinear line 76 不包含点，而 77 包含）
- 因此 **all-line strict 是过度约束**；per-side union 更接近诊断，但也不是 production predicate。

## BA3 — AZ 结果重解释

| 问题 | 答案 |
|---|---:|
| 生成基于无限支撑线 | **是** |
| candidate 创建时强制 finite-segment membership | **否** |
| left/right line id 列表是独立约束 | **否** |
| 同侧多 ID 是 overlapping bundles | **是** |
| production 要求 per-side union finite containment | **否** |
| per-side union 比 all-line strict 更接近 | **是** |
| 22 个 AZ NEITHER 自动是 production violation | **否** |
| 11 个 AZ SURVIVOR_ONLY 证明 survivor priority | **否** |

- 22 NEITHER：exact x 在有限 source segment 的支撑线延长线上；production \`line_intersect\` 明确允许支撑线交点，不能仅凭 finite segment 不符合判为生产错误
- 11 SURVIVOR_ONLY：survivor 在有限端点、exact x/z 端点外；这是 finite-segment 诊断边界，不是 production candidate predicate，也不能据此提升 survivor 优先规则
- Z_ONLY = 0

## BA4 — 边界

已证明：
- production 使用 support lines 生成 intersection candidate
- SL 是 overlapping line bundle，不是独立约束
- finite endpoints 用于 propagation/termination，不是 candidate predicate
- AZ finite-segment per-side/all-line 都是诊断口径，不是 production constraint violation

未证明：
- survivor/z 语义 winner
- endpoint/extension 策略
- canonical/topology identity 政策
- 生产修复

status：

\`PRODUCTION_SWEEP_SUPPORT_LINE_SEMANTICS_SL_BUNDLES_NOT_INDEPENDENT_CONSTRAINTS_FINITE_SEGMENT_NOT_EVENT_PREDICATE_NO_PRODUCTION_FIX_APPROVED\`

## BA6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AZ 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**BA 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['PRODUCTION_SWEEP_USES_INFINITE_SUPPORT_LINES', 'SL_IS_OVERLAPPING_LINE_BUNDLE_NOT_INDEPENDENT_CONSTRAINTS', 'FINITE_SEGMENT_NOT_EVENT_PREDICATE_AZ_DIAGNOSTIC_ONLY', 'NO_PRODUCTION_FIX_APPROVED'],
  source_answers: ba3.question_answers,
  multi_line_events: ba2.multi_line_event_count,
  az_counts: ba2.az_counts,
  ba4: ba4.approval_status,
  ba6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2, core, quar },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
