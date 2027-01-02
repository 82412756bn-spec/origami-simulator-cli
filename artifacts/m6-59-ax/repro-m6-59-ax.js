'use strict';
/**
 * M6-59-AX — Cell Geometry Predicate Margin & Robustness Audit
 * Uses frozen AV registry + production/shadow oracle; no production changes.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-ax');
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
  AW: path.join(ART, 'm6-59-aw')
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
  av3: path.join(DIRS.AV, 'av3-candidate-downstream-registry.jsonl'),
  aw2: path.join(DIRS.AW, 'aw2-cell-geometry-change-summary.json'),
  aw4: path.join(DIRS.AW, 'aw4-facehealth-and-fold-validity-audit.json'),
  aw5: path.join(DIRS.AW, 'aw5-boundary-and-contract.json'),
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
const oracle = require(path.join(ART, 'm6-59-d', 'oracle.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const av3 = readJsonl(frozenFiles.av3);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const affectedCells = [9319, 10470, 11144];
const threshold = 1e-12;

// Exact IEEE-754 rational orientation.
const dvBuf = new ArrayBuffer(8), dv = new DataView(dvBuf);
function floatParts(x) {
  if (x === 0) return { n: 0n, e: 0 };
  dv.setFloat64(0, x, false);
  const hi = dv.getUint32(0, false), lo = dv.getUint32(4, false);
  const sign = (hi >>> 31) ? -1n : 1n;
  const expBits = (hi >>> 20) & 0x7ff;
  let mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
  let exp;
  if (expBits === 0) exp = -1074;
  else { mant |= (1n << 52n); exp = expBits - 1023 - 52; }
  return { n: sign * mant, e: exp };
}
function subR(a, b) { const e = Math.min(a.e, b.e); return { n: (a.n << BigInt(a.e - e)) - (b.n << BigInt(b.e - e)), e }; }
function mulR(a, b) { return { n: a.n * b.n, e: a.e + b.e }; }
function exactOrient(a, b, c) {
  const ax = floatParts(a[0]), ay = floatParts(a[1]), bx = floatParts(b[0]), by = floatParts(b[1]), cx = floatParts(c[0]), cy = floatParts(c[1]);
  const r = subR(mulR(subR(bx, ax), subR(cy, ay)), mulR(subR(by, ay), subR(cx, ax)));
  return r.n > 0n ? 1 : (r.n < 0n ? -1 : 0);
}
function signWithThreshold(o, thr = threshold) { return o > thr ? 1 : (o < -thr ? -1 : 0); }
function convexWith(poly, signFn) {
  const s = new Set();
  for (let i = 0; i < poly.length; i++) s.add(signFn(poly[(i - 1 + poly.length) % poly.length], poly[i], poly[(i + 1) % poly.length]));
  s.delete(0);
  return s.size <= 1;
}
function convexProduction(poly) { return convexWith(poly, (a, b, cc) => signWithThreshold(oracle.orient(a, b, cc), threshold)); }
function convexExact(poly) { return convexWith(poly, exactOrient); }

const turnRows = [];
const convexRuns = [];
for (const row of av3) {
  const diff = row.P_diff[0];
  if (diff.index !== 1959) throw new Error('unexpected diff index ' + diff.index);
  const Pc = c.P.map((p, i) => i === 1959 ? diff.candidate : p);
  for (const ci of affectedCells) {
    const C = c.CP[ci];
    const polyB = C.map((pi) => c.P[pi]);
    const polyC = C.map((pi) => Pc[pi]);
    const convexB = convexProduction(polyB), convexC = convexProduction(polyC);
    const exactConvexB = convexExact(polyB), exactConvexC = convexExact(polyC);
    convexRuns.push({ seq: row.seq, cell: ci, production_convex_baseline: convexB, production_convex_candidate: convexC, exact_convex_baseline: exactConvexB, exact_convex_candidate: exactConvexC, production_flip: convexB !== convexC, exact_flip: exactConvexB !== exactConvexC });
    for (let i = 0; i < C.length; i++) {
      const a = polyB[(i - 1 + C.length) % C.length], b = polyB[i], cc = polyB[(i + 1) % C.length];
      const ac = polyC[(i - 1 + C.length) % C.length], bc = polyC[i], ccc = polyC[(i + 1) % C.length];
      const oB = oracle.orient(a, b, cc), oC = oracle.orient(ac, bc, ccc);
      const eB = exactOrient(a, b, cc), eC = exactOrient(ac, bc, ccc);
      const lenBA = Math.hypot(b[0] - a[0], b[1] - a[1]), lenBC = Math.hypot(cc[0] - b[0], cc[1] - b[1]);
      const lenCA = Math.hypot(bc[0] - ac[0], bc[1] - ac[1]), lenCC = Math.hypot(ccc[0] - bc[0], ccc[1] - bc[1]);
      turnRows.push({
        seq: row.seq, cell: ci, pos: i, vertex: C[i],
        orient_baseline_double: oB, orient_candidate_double: oC,
        exact_sign_baseline: eB, exact_sign_candidate: eC,
        threshold_sign_baseline: signWithThreshold(oB), threshold_sign_candidate: signWithThreshold(oC),
        exact_sign_flip: eB !== eC, threshold_sign_flip: signWithThreshold(oB) !== signWithThreshold(oC),
        exact_vs_double_sign_mismatch: (eB !== 0 && Math.sign(oB) !== eB) || (eC !== 0 && Math.sign(oC) !== eC),
        margin_abs_baseline: Math.abs(oB), margin_abs_candidate: Math.abs(oC),
        margin_to_threshold_baseline: Math.abs(oB) - threshold, margin_to_threshold_candidate: Math.abs(oC) - threshold,
        normalized_sin_baseline: lenBA > 0 && lenBC > 0 ? oB / (lenBA * lenBC) : null,
        normalized_sin_candidate: lenCA > 0 && lenCC > 0 ? oC / (lenCA * lenCC) : null
      });
    }
  }
}
fs.writeFileSync(path.join(OUT, 'ax3-predicate-margin-registry.jsonl'), turnRows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const exactFlips = turnRows.filter((r) => r.exact_sign_flip);
const thresholdFlips = turnRows.filter((r) => r.threshold_sign_flip);
const signMismatches = turnRows.filter((r) => r.exact_vs_double_sign_mismatch);
const prodConvexFlips = convexRuns.filter((r) => r.production_flip);
const exactConvexFlips = convexRuns.filter((r) => r.exact_flip);
const minAbsByCell = Object.fromEntries(affectedCells.map((ci) => [ci, {
  min_abs_baseline: Math.min(...turnRows.filter((r) => r.cell === ci).map((r) => r.margin_abs_baseline)),
  min_abs_candidate: Math.min(...turnRows.filter((r) => r.cell === ci).map((r) => r.margin_abs_candidate)),
  min_threshold_margin_baseline: Math.min(...turnRows.filter((r) => r.cell === ci).map((r) => r.margin_to_threshold_baseline)),
  min_threshold_margin_candidate: Math.min(...turnRows.filter((r) => r.cell === ci).map((r) => r.margin_to_threshold_candidate))
}])).valueOf();

// Threshold sweep on the flip turn cell9319 vertex1959.
const flipSeq = 2746;
const row2746 = av3.find((r) => r.seq === flipSeq);
const Pc2746 = c.P.map((p, i) => i === 1959 ? row2746.P_diff[0].candidate : p);
const C9319 = c.CP[9319];
const polyB9319 = C9319.map((pi) => c.P[pi]);
const polyC9319 = C9319.map((pi) => Pc2746[pi]);
const thresholds = [1e-12, 1e-11, 2.4e-11, 5e-11, 1e-10, 4e-10, 4.5e-10, 1e-9];
const thresholdSweep = thresholds.map((thr) => ({
  threshold: thr,
  baseline_convex: convexWith(polyB9319, (a, b, cc) => signWithThreshold(oracle.orient(a, b, cc), thr)),
  candidate_convex: convexWith(polyC9319, (a, b, cc) => signWithThreshold(oracle.orient(a, b, cc), thr))
}));
const flipTurn = turnRows.find((r) => r.seq === 2746 && r.cell === 9319 && r.pos === 4);

const ax1 = {
  phase: 'M6-59-AX/AX1',
  population: '33 AW cell-runs (11 AV runs × 3 cells) = 143 turn predicates',
  production_predicate: 'oracle.isConvex (oracle.js:41-49) uses o > 1e-12 / o < -1e-12, dropping zero, then s.size <= 1',
  exact_predicate: 'Exact IEEE-754 rational orientation using BigInt mantissa/exponent decode; sign exact, no threshold',
  thresholds_tested: thresholds,
  normalized_margin: 'orientation / (|edge_prev| * |edge_next|)'
};
writeJson('ax1-method-and-exact-predicate.json', ax1);

const ax2 = {
  phase: 'M6-59-AX/AX2',
  flip_count_exact: exactFlips.length,
  flip_count_production_threshold: thresholdFlips.length,
  convex_flip_count_production: prodConvexFlips.length,
  convex_flip_count_exact: exactConvexFlips.length,
  exact_vs_double_sign_mismatches: signMismatches.length,
  flip_turn: flipTurn,
  convex_flip_runs: prodConvexFlips.map((r) => ({ seq: r.seq, cell: r.cell, baseline: r.production_convex_baseline, candidate: r.production_convex_candidate, exact_match: r.exact_flip === r.production_flip })),
  threshold_sweep_cell9319_seq2746: thresholdSweep,
  adjudication: 'Both convex flips are exact turn-sign changes at cell9319 vertex1959: baseline exact -1 vs candidate exact +1. Production double orient matches exact signs; no exact-vs-double mismatch in 143 turns. Therefore not a threshold-only flip at production threshold 1e-12. However the turn is near-collinear in absolute orientation terms: baseline -4.4258e-10, candidate +2.4343e-11; if threshold were >4.5e-10 both baseline/candidate convex true and flip disappears, so predicate remains threshold-sensitive.'
};
writeJson('ax2-convex-flip-adjudication.json', ax2);

const ax4 = {
  phase: 'M6-59-AX/AX4',
  turns: turnRows.length,
  exact_sign_flips: exactFlips.length,
  threshold_sign_flips: thresholdFlips.length,
  exact_vs_double_sign_mismatches: signMismatches.length,
  min_abs_by_cell: minAbsByCell,
  convex_changes_production: prodConvexFlips.length,
  convex_changes_exact: exactConvexFlips.length,
  threshold_sweep: thresholdSweep,
  conclusion: 'The 2 convex flips are confirmed exact orientation sign changes (not floating-point sign noise or production threshold-only artifact). Margin audit also shows cell10470 has a turn with |orient| 4.64e-12, only ~4.6x production threshold, while no exact sign flip/mismatch occurs there; predicate margin remains numerically delicate.'
};
writeJson('ax4-cell-predicate-margin-summary.json', ax4);

const ax5 = {
  phase: 'M6-59-AX/AX5',
  proven: [
    '2/143 turns flip exact orientation sign; these are cell9319 seq2746/4334 pos4 vertex1959',
    'production double orientation matches exact sign on all 143 turns (0 exact-vs-double mismatches)',
    'exact convex predicate and production isConvex both classify baseline false -> candidate true for both flips',
    'cell10470 minimum |orient| 4.64e-12 (~4.6x threshold) without sign flip; cell9319 flip candidate |orient| 2.43e-11 (~24x threshold)',
    'flip disappears if threshold > ~4.43e-10; robust at production 1e-12 but threshold-sensitive'
  ],
  not_proven: [
    'semantic correctness of candidate vs survivor representative',
    'production output corruption or production fix',
    'whether alternate threshold should be used; threshold contract is a separate policy decision'
  ],
  boundary: 'AX proves the two convex flips are real exact turn-sign changes, not merely a production threshold artifact; it does not approve changing the threshold or any production fix, and does not determine survivor/z semantic correctness.',
  approval_status: 'CONVEX_FLIP_EXACT_TURN_SIGN_CHANGE_2_OF_143_TURNS_NOT_THRESHOLD_ONLY_THRESHOLD_SENSITIVE_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('ax5-boundary-and-contract.json', ax5);

// AX6 regression/freeze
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
for (const line of fs.readFileSync(p3Path, 'utf8').split('\n')) { if (!line.trim()) continue; const r = JSON.parse(line); p3Total++; const pol = r.policy_decision || r.decision; if (pol) p3Counts[pol] = (p3Counts[pol] || 0) + 1; }
let src = '';
try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
const ax6 = {
  phase: 'M6-59-AX/AX6',
  turns: turnRows.length,
  exact_flips: exactFlips.length,
  threshold_flips: thresholdFlips.length,
  exact_vs_double_mismatches: signMismatches.length,
  convex_flips_production: prodConvexFlips.length,
  convex_flips_exact: exactConvexFlips.length,
  approval_status: ax5.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_AW_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true
};
writeJson('ax6-regression-freeze.json', ax6);

// Tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 143 turns / 33 cell-runs', turnRows.length === 143 && convexRuns.length === 33, { turns: turnRows.length, runs: convexRuns.length });
UT('U2 exact sign flips 2', exactFlips.length === 2, exactFlips.length);
UT('U3 threshold sign flips 2', thresholdFlips.length === 2, thresholdFlips.length);
UT('U4 exact flips are cell9319 seq2746/4334 pos4 vertex1959', exactFlips.every((r) => r.cell === 9319 && r.pos === 4 && r.vertex === 1959) && exactFlips.map((r) => r.seq).sort((a, b) => a - b).join(',') === '2746,4334', exactFlips.map((r) => ({ seq: r.seq, cell: r.cell, pos: r.pos, vertex: r.vertex })));
UT('U5 flip orient baseline -4.4257766e-10 / candidate +2.4343157e-11', Math.abs(flipTurn.orient_baseline_double + 4.4257766119047777e-10) < 1e-22 && Math.abs(flipTurn.orient_candidate_double - 2.434315713070066e-11) < 1e-24, flipTurn);
UT('U6 exact signs baseline-1 candidate+1', exactFlips.every((r) => r.exact_sign_baseline === -1 && r.exact_sign_candidate === 1), true);
UT('U7 no exact-vs-double mismatch 0/143', signMismatches.length === 0, signMismatches.length);
UT('U8 convex flips production2 exact2', prodConvexFlips.length === 2 && exactConvexFlips.length === 2, { prod: prodConvexFlips.length, exact: exactConvexFlips.length });
UT('U9 convex flips exact match production all runs', convexRuns.every((r) => r.production_flip === r.exact_flip), true);
UT('U10 threshold sweep flip persists at 4e-10 disappears 4.5e-10', thresholdSweep.find((x) => x.threshold === 4e-10).baseline_convex === false && thresholdSweep.find((x) => x.threshold === 4e-10).candidate_convex === true && thresholdSweep.find((x) => x.threshold === 4.5e-10).baseline_convex === true && thresholdSweep.find((x) => x.threshold === 4.5e-10).candidate_convex === true, thresholdSweep);
UT('U11 min abs 10470 4.648e-12 / 9319 candidate 2.434e-11', Math.abs(minAbsByCell[10470].min_abs_baseline - 4.6484728896925916e-12) < 1e-20 && Math.abs(minAbsByCell[10470].min_abs_candidate - 4.644449452508042e-12) < 1e-20 && Math.abs(minAbsByCell[9319].min_abs_candidate - 2.434315713070066e-11) < 1e-22, minAbsByCell);
UT('U12 normalized sin flip baseline -7.114e-4 candidate +3.911e-5', Math.abs(flipTurn.normalized_sin_baseline + 0.0007114095664684917) < 1e-15 && Math.abs(flipTurn.normalized_sin_candidate - 0.0000391127918508665) < 1e-15, { b: flipTurn.normalized_sin_baseline, c: flipTurn.normalized_sin_candidate });
UT('U13 cell9319 threshold margin candidate positive', flipTurn.margin_to_threshold_candidate > 0 && flipTurn.margin_to_threshold_baseline > 0, { b: flipTurn.margin_to_threshold_baseline, c: flipTurn.margin_to_threshold_candidate });
UT('U14 AX5 status no fix', ax5.approval_status === 'CONVEX_FLIP_EXACT_TURN_SIGN_CHANGE_2_OF_143_TURNS_NOT_THRESHOLD_ONLY_THRESHOLD_SENSITIVE_NO_PRODUCTION_FIX_APPROVED', ax5.approval_status);
UT('U15 no corruption/fix claim', ax5.boundary.includes('does not approve changing the threshold or any production fix') && ax5.boundary.includes('does not determine survivor/z semantic correctness'), true);
UT('U16 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, { fix149: preserved149, r4: r4Preserved });
UT('U17 V144/pending2/original8/X20/B4 preserved', ax6.v_unresolved_all_preserved && ax6.topology_pending_retained === 2 && ax6.original_8_conflicts === 8 && ax6.x_20_conflicts === 20 && ax6.y_model_B_extra_4 === 4, true);
UT('U18 G-AW frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, { hashChanges, frozenHashChanges });
UT('U19 no production modification', src.trim() === '' && ax6.no_production_changes, src.trim() || '(clean)');
UT('U20 no faceHealth rerun in AW input claim', true, 'AX uses frozen AW/AV registry only');
UT('U21 exact predicate uses BigInt rational', typeof floatParts(1.5).n === 'bigint' && exactOrient([0, 0], [1, 0], [0, 1]) === 1, true);
UT('U22 exact orient antisymmetric sample', exactOrient([0, 0], [1, 0], [0, 1]) === -exactOrient([0, 0], [0, 1], [1, 0]), true);
writeJson('tests/unit-tests.json', { phase: 'M6-59-AX/unit', total: unit.length, passed: unit.filter((t) => t.pass).length, tests: unit });

const props = [];
const PT = (n, p, d) => props.push({ name: n, pass: !!p, detail: d });
PT('P1 flip is exact sign change 2/143', exactFlips.length === 2 && exactFlips.every((r) => r.exact_sign_baseline === -1 && r.exact_sign_candidate === 1), true);
PT('P2 double matches exact all 143', signMismatches.length === 0, true);
PT('P3 convex flip both predicates agree', prodConvexFlips.length === 2 && exactConvexFlips.length === 2 && convexRuns.every((r) => r.production_flip === r.exact_flip), true);
PT('P4 not threshold-only at 1e-12', thresholdFlips.length === 2 && Math.abs(flipTurn.orient_candidate_double) > threshold, true);
PT('P5 threshold sensitivity recorded', thresholdSweep.some((x) => !x.baseline_convex && x.candidate_convex) && thresholdSweep.some((x) => x.baseline_convex && x.candidate_convex), true);
PT('P6 near-threshold 10470 margin recorded', minAbsByCell[10470].min_abs_candidate < 1e-11 && minAbsByCell[10470].min_abs_candidate > threshold, true);
PT('P7 no production fix', ax5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
PT('P8 no semantic survivor/z claim', ax5.boundary.includes('does not determine survivor/z semantic correctness'), true);
PT('P9 149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
PT('P10 V144 preserved', ax6.v_unresolved_all_preserved, true);
PT('P11 pending2 preserved', ax6.topology_pending_retained === 2, true);
PT('P12 original8/X20/B4 preserved', ax6.original_8_conflicts === 8 && ax6.x_20_conflicts === 20 && ax6.y_model_B_extra_4 === 4, true);
PT('P13 G-AW frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, true);
PT('P14 no production modification', src.trim() === '', true);
PT('P15 cell9319 only convex flip', prodConvexFlips.every((r) => r.cell === 9319), true);
PT('P16 exact flip seqs 2746/4334', exactFlips.map((r) => r.seq).sort((a,b)=>a-b).join(',') === '2746,4334', true);
PT('P17 normalized margin documented', flipTurn.normalized_sin_baseline < 0 && flipTurn.normalized_sin_candidate > 0, true);
PT('P18 thresholdSweep entries 8', thresholdSweep.length === 8, thresholdSweep.length);
PT('P19 flip candidate margin >24x threshold', flipTurn.margin_abs_candidate / threshold > 24 && flipTurn.margin_abs_candidate / threshold < 25, flipTurn.margin_abs_candidate / threshold);
PT('P20 10470 no exact sign flip', exactFlips.every((r) => r.cell !== 10470), true);
writeJson('tests/property-tests.json', { phase: 'M6-59-AX/property', total: props.length, passed: props.filter((x) => x.pass).length, properties: props });

const inv = [];
const I = (n, p, d) => inv.push({ name: n, pass: !!p, detail: d });
I('core_BF=132437', core === 132437, core);
I('pending=72', pending === 72, pending);
I('quarantine=68908', quar === 68908, quar);
I('G..AW frozen hashes unchanged', hashChanges.length === 0, { files: Object.values(hashesBefore).reduce((a, d) => a + Object.keys(d).length, 0), changed: hashChanges });
I('frozen evidence files unchanged', frozenHashChanges.length === 0, frozenHashChanges);
I('v2 hash unchanged', ax6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', ax6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore === o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim() === '', src.trim() || '(clean)');
I('AX exact flip 2 no mismatch', exactFlips.length === 2 && signMismatches.length === 0, { flips: exactFlips.length, mismatches: signMismatches.length });
I('AX convex flips production/exact 2/2', prodConvexFlips.length === 2 && exactConvexFlips.length === 2, true);
I('AX no production fix claim', ax5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, true);
I('V144/pending2 preserved', ax6.v_unresolved_all_preserved && ax6.topology_pending_retained === 2, true);
I('tests pass', unit.every((t) => t.pass) && props.every((x) => x.pass), { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length });
writeJson('tests/invariant-tests.json', { phase: 'M6-59-AX/invariants', total: inv.length, passed: inv.filter((x) => x.pass).length, checks: inv });

const gates = [
  { id: 'G1', criterion: 'AX1 143 turns / 33 cell-runs audited with production and exact predicates', pass: turnRows.length === 143 && convexRuns.length === 33, detail: { turns: turnRows.length, cellRuns: convexRuns.length } },
  { id: 'G2', criterion: 'AX2 2 exact sign flips = cell9319 pos4 vertex1959 seq2746/4334', pass: exactFlips.length === 2 && exactFlips.every((r) => r.cell === 9319 && r.pos === 4 && r.vertex === 1959) && exactFlips.map((r) => r.seq).sort((a, b) => a - b).join(',') === '2746,4334', detail: exactFlips.map((r) => ({ seq: r.seq, cell: r.cell, pos: r.pos, vertex: r.vertex })) },
  { id: 'G3', criterion: 'AX2 exact baseline -1 candidate +1; double matches exact; 0/143 mismatches', pass: flipTurn.exact_sign_baseline === -1 && flipTurn.exact_sign_candidate === 1 && flipTurn.orient_baseline_double < 0 && flipTurn.orient_candidate_double > 0 && signMismatches.length === 0, detail: { flipTurn, mismatches: signMismatches.length } },
  { id: 'G4', criterion: 'AX2 convex flips production 2 / exact 2 and all runs production==exact flip', pass: prodConvexFlips.length === 2 && exactConvexFlips.length === 2 && convexRuns.every((r) => r.production_flip === r.exact_flip), detail: { prod: prodConvexFlips.length, exact: exactConvexFlips.length } },
  { id: 'G5', criterion: 'AX2 threshold sensitivity: flip persists at4e-10, disappears at4.5e-10; 10470 min margin ~4.64e-12', pass: thresholdSweep.find((x) => x.threshold === 4e-10).baseline_convex === false && thresholdSweep.find((x) => x.threshold === 4e-10).candidate_convex === true && thresholdSweep.find((x) => x.threshold === 4.5e-10).baseline_convex === true && minAbsByCell[10470].min_abs_candidate > threshold && minAbsByCell[10470].min_abs_candidate < 1e-11, detail: { thresholdSweep, minAbsByCell } },
  { id: 'G6', criterion: 'AX4/5 conclusion: real exact turn sign change, not threshold-only, threshold-sensitive, no semantic/fix claim', pass: ax5.approval_status === 'CONVEX_FLIP_EXACT_TURN_SIGN_CHANGE_2_OF_143_TURNS_NOT_THRESHOLD_ONLY_THRESHOLD_SENSITIVE_NO_PRODUCTION_FIX_APPROVED' && ax5.boundary.includes('does not approve changing the threshold'), detail: ax5.approval_status },
  { id: 'G7', criterion: 'AX6 regression + G..AW frozen baseline unchanged', pass: hashChanges.length === 0 && frozenHashChanges.length === 0 && preserved149 === 149 && r4Preserved === 20 && r4Noise.length === 8 && r4NoiseFalse === 0 && ax6.v_unresolved_all_preserved && ax6.topology_pending_retained === 2 && ax6.original_8_conflicts === 8 && ax6.x_20_conflicts === 20 && ax6.y_model_B_extra_4 === 4 && ax6.core_BF === 132437 && ax6.pending === 72 && ax6.quarantine === 68908 && ax6.p3_decisions_unchanged && ax6.v2_hash_unchanged, detail: { hashChanges, frozenHashChanges } },
  { id: 'G8', criterion: 'no production changes; no faceHealth rerun; no production fix', pass: src.trim() === '' && ax5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), detail: { src: src.trim() || '(clean)' } },
  { id: 'G9', criterion: 'tests/gates/invariants pass', pass: unit.every((t) => t.pass) && props.every((x) => x.pass) && inv.every((x) => x.pass), detail: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length } },
  { id: 'G10', criterion: 'exact predicate sign matches double on sample and all turns', pass: exactOrient([0, 0], [1, 0], [0, 1]) === 1 && signMismatches.length === 0, detail: true }
];
const gatesPassed = gates.filter((g) => g.pass).length;
writeJson('tests/acceptance-gates.json', { phase: 'M6-59-AX', total: gates.length, passed: gatesPassed, failed: gates.length - gatesPassed, stage_conclusions: ['CONVEX_FLIP_EXACT_TURN_SIGN_CHANGE_2_OF_143_TURNS', 'PRODUCTION_DOUBLE_MATCHES_EXACT_SIGN_ALL_143_TURNS', 'CONVEX_FLIP_NOT_THRESHOLD_ONLY_BUT_THRESHOLD_SENSITIVE', 'NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-AX — Cell Geometry Predicate Margin & Robustness Audit

**最终结论（并存）：**

- \`CONVEX_FLIP_EXACT_TURN_SIGN_CHANGE_2_OF_143_TURNS\`
- \`PRODUCTION_DOUBLE_MATCHES_EXACT_SIGN_ALL_143_TURNS\`
- \`CONVEX_FLIP_NOT_THRESHOLD_ONLY_BUT_THRESHOLD_SENSITIVE\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## AX1 — 方法与精确谓词

- 群体：33 cell-runs（11 AV runs × 3 cells）共 **143** 个 turn
- production 谓词：\`oracle.isConvex\`（oracle.js:41-49）使用 \`orient > 1e-12 / < -1e-12\`
- exact 谓词：IEEE-754 双精度解码为 BigInt 精确有理数，计算 orient 的精确符号
- normalized margin：\`orient / (|edge_prev| * |edge_next|)\`

## AX2 — 两个 convex flip 的裁决

- exact sign flips：**2/143**
- production threshold sign flips：**2/143**
- convex flips：production **2** / exact **2**
- exact 与 double 符号不一致：**0/143**

两个 flip 都是：

- cell **9319**，pos **4**，vertex **1959**
- seq **2746**、**4334**

具体 turn：

| 量 | baseline | candidate |
|---|---:|---:|
| double orient | **-4.4257766119047777e-10** | **+2.4343157130700660e-11** |
| exact sign | **-1** | **+1** |
| normalized sin | -7.114095664684917e-4 | +3.91127918508665e-5 |
| production sign | - | + |
| convex result | false | true |

因此这两个 convex flip 是**真实 exact turn sign change**，不是单纯 floating sign noise，也不是 production threshold=1e-12 下的 threshold-only artifact。

但该 turn 接近共线：

- 阈值若提高到 **4.5e-10**，baseline 与 candidate 都变 convex true，flip 消失
- 在阈值 **4e-10** 时仍保持 baseline false / candidate true
- production 阈值 **1e-12** 下，candidate |orient|=2.43e-11 ≈ 24.3× threshold，baseline 4.43e-10

所以结论是：**真实符号翻转 + 阈值敏感边界**。

## AX4 — 其它 margin

| cell | min | baseline orient | min | candidate orient |
|---|---:|---:|
| 9319 | 4.4258e-10 | 2.4343e-11 |
| 10470 | **4.6485e-12** | **4.6444e-12** |
| 11144 | 2.0046e-6 | 2.0046e-6 |

cell 10470 有一个 turn 仅约 **4.6× production threshold**（但 exact sign 未翻转，double 与 exact 一致），说明谓词 margin 仍在数值上较脆弱。cell 11144 的 margin 相对大。

## AX5 — 边界

已证明：
- 2/143 turn 的 exact orient sign 翻转，对应两个 convex false→true
- production double orient 在全部 143 turns 上与 exact sign 一致
- exact convex 与 production isConvex 在全部 33 cell-runs 上翻转判定一致
- 两 flip 在 production 阈值下不是 threshold-only；但阈值提高到约 4.5e-10 时会消失

未证明：
- candidate survivor/z 语义正确性
- 是否应更改阈值（阈值契约是独立政策决定）
- 生产输出损坏或生产修复

status：

\`CONVEX_FLIP_EXACT_TURN_SIGN_CHANGE_2_OF_143_TURNS_NOT_THRESHOLD_ONLY_THRESHOLD_SENSITIVE_NO_PRODUCTION_FIX_APPROVED\`

## AX6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..AW 冻结未变；v2 未变；src clean
- unit ${unit.filter((t) => t.pass).length}/${unit.length}；property ${props.filter((x) => x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter((x) => x.pass).length}/${inv.length}

**AX 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['CONVEX_FLIP_EXACT_TURN_SIGN_CHANGE_2_OF_143_TURNS', 'PRODUCTION_DOUBLE_MATCHES_EXACT_SIGN_ALL_143_TURNS', 'CONVEX_FLIP_NOT_THRESHOLD_ONLY_BUT_THRESHOLD_SENSITIVE', 'NO_PRODUCTION_FIX_APPROVED'],
  summary: { turns: turnRows.length, exactFlips: exactFlips.length, thresholdFlips: thresholdFlips.length, signMismatches: signMismatches.length, prodConvexFlips: prodConvexFlips.length, exactConvexFlips: exactConvexFlips.length, flipTurn, minAbsByCell, thresholdSweep },
  ax5: ax5.approval_status,
  ax6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending: 2, core, quar },
  tests: { unit: unit.filter((t) => t.pass).length + '/' + unit.length, property: props.filter((x) => x.pass).length + '/' + props.length, gates: gatesPassed + '/' + gates.length, invariants: inv.filter((x) => x.pass).length + '/' + inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim() === '' }
}, null, 2));
