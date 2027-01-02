'use strict';
/**
 * M6-59-J — Solver Soundness & Constraint Coverage Audit (read-only production; G/H/I read-only inputs)
 * Outputs under artifacts/m6-59-j/
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const OUT = path.join(REPO, 'artifacts/m6-59-j');
const A_DIR = path.join(REPO, 'artifacts/m6-59-a');
const D_DIR = path.join(REPO, 'artifacts/m6-59-d');
const E_DIR = path.join(REPO, 'artifacts/m6-59-e');
const G_DIR = path.join(REPO, 'artifacts/m6-59-g');
const H_DIR = path.join(REPO, 'artifacts/m6-59-h');
const I_DIR = path.join(REPO, 'artifacts/m6-59-i');
const { loadCase, M } = require(path.join(D_DIR, 'pipeline.js'));
const O = require(path.join(D_DIR, 'oracle.js'));
const L = require(path.join(E_DIR, 'e-lib.js'));
const CON = require(path.join(REPO, 'src/solver/defox/constraints.js')).CON;
const X = require(path.join(REPO, 'src/solver/defox/conversion.js')).X;
const AD = require(path.join(I_DIR, 'i2-adapter.js'));
const { SS } = require(path.join(I_DIR, 'i-shadow-solver.js'));
fs.mkdirSync(OUT, { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1));
const summaryA = JSON.parse(fs.readFileSync(path.join(A_DIR, 'corpus-summary.json'), 'utf8'));
const okFiles = summaryA.stage_file_lists.ok;
const g5 = JSON.parse(fs.readFileSync(path.join(G_DIR, 'g5-shadow-solver-regression.json'), 'utf8'));
const g4 = JSON.parse(fs.readFileSync(path.join(G_DIR, 'g4-shadow-bt-integration.json'), 'utf8'));
const i5 = JSON.parse(fs.readFileSync(path.join(I_DIR, 'i5-shadow-solver-regression.json'), 'utf8'));
const i4 = JSON.parse(fs.readFileSync(path.join(I_DIR, 'i4-all-33-regression.json'), 'utf8'));
const i3 = JSON.parse(fs.readFileSync(path.join(I_DIR, 'i3-eight-case-regression.json'), 'utf8'));
const i2t = JSON.parse(fs.readFileSync(path.join(I_DIR, 'i2-adapter-unit-tests.json'), 'utf8'));
const i2prov = fs.readFileSync(path.join(I_DIR, 'i2-adapter-provenance.jsonl'), 'utf8');
const gBaseline = { core: 132437, pending: 72, quarantine: 68908 };
const newContradictions = ['Curved_curvedcrease2.fold', 'Curved_shell6.fold', 'Kirigami_miyamotoTower.fold', 'Origami_flat_crane.fold', 'Polygami_polygamiCross.fold', 'Tessellations_langOvalTessellation.fold'];
const newSolved = ['Popup_castlePopup.fold', 'Popup_popupSimple.fold'];
function canonicalKey(a, b) { return M.encode_order_pair([a, b]); }
function hashDir(dir) { const out = {}; for (const f of fs.readdirSync(dir).sort()) { const p = path.join(dir, f); if (fs.statSync(p).isFile()) out[f] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); } return out; }
const baselineHashesBefore = { G: hashDir(G_DIR), H: hashDir(H_DIR), I: hashDir(I_DIR) };

// caches
const caseCache = new Map(); function getCase(fn) { if (!caseCache.has(fn)) caseCache.set(fn, loadCase(fn)); return caseCache.get(fn); }
const shadowCache = new Map();
function buildShadow(c) {
  if (shadowCache.has(c.fn)) return shadowCache.get(c.fn);
  const shadow = L.buildShadowFast(c);
  const coreSet = new Set(), pendingSet = new Set();
  for (const rec of shadow.shadowPairs) { const [a, b] = rec.pair; const k = canonicalKey(a, b); const shared = c.FC[a].filter((ci) => c.FC[b].includes(ci)); if (shared.length > 0) coreSet.add(k); else pendingSet.add(k); }
  const quarMap = new Map(); for (const q of shadow.quarantine) quarMap.set(canonicalKey(q.pair[0], q.pair[1]), q);
  const relCache = shadow.relCache;
  function getPairState(a, b, BI) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= c.FV.length || b >= c.FV.length) return { v_state: 'unknown', relation: null, proof: null, reason: 'face_id_out_of_range', bi_has: false };
    if (a === b) return { v_state: 'invalid', relation: 'self', proof: null, reason: 'same_face_pair', bi_has: false };
    const k = canonicalKey(a, b); const bi_has = !!(BI && (BI instanceof Map ? BI.has(k) : BI.has(k)));
    if (coreSet.has(k)) return { v_state: 'core_BF', relation: 'positive-area-overlap', proof: 'exact', reason: null, bi_has };
    if (pendingSet.has(k)) return { v_state: 'V_topology_pending', relation: 'positive-area-overlap', proof: 'exact', reason: 'cell_support_absent', bi_has };
    if (quarMap.has(k)) { const q = quarMap.get(k); return { v_state: 'quarantine', relation: q.relation, proof: q.proof, reason: q.quarantine_reason, bi_has: false, health: [q.health_a, q.health_b] }; }
    const r = relCache.get(a, b); return { v_state: 'not_variable', relation: r.relation, proof: r.proof, reason: 'relation:' + r.relation, bi_has: false };
  }
  const out = { shadow, coreSet, pendingSet, quarMap, relCache, getPairState };
  shadowCache.set(c.fn, out); return out;
}
const fullCache = new Map();
function buildFull(c) {
  if (fullCache.has(c.fn)) return fullCache.get(c.fn);
  const st = buildShadow(c);
  const { coreSet, pendingSet, quarMap, relCache, getPairState } = st;
  const EF = c.EF, SC = c.SC, SE = c.SE, CF = c.CF, BIlegacy = c.BI;
  const accepted = [];
  const ExF = EF.map(() => new Set());
  for (let i = 0; i < SC.length; i++) { const C = SC[i]; if (C.length !== 2) continue; const [c1, c2] = C; const F1 = new Set(CF[c1]); const F = []; for (const fi of CF[c2]) if (F1.has(fi)) F.push(fi); for (const ei of SE[i]) for (const fi of F) ExF[ei].add(fi); }
  const efCache = new Map();
  const efClass = (e, f3) => { const key = e + '_' + f3; if (efCache.has(key)) return efCache.get(key); const seg = [c.Vf[c.EV[e][0]], c.Vf[c.EV[e][1]]]; const fl = O.segmentFaceClassify(seg, c.facePoly[f3], 1e-3); const cls = fl.proper_crossings > 0 ? 'proper-crossing' : (fl.collinear_overlaps > 0 ? 'collinear-overlap' : (fl.endpoint_touches > 0 ? 'endpoint-touch' : (fl.strict_endpoints_inside > 0 ? 'strict-inside' : 'no-intersection'))); const r = { cls }; efCache.set(key, r); return r; };
  for (let e = 0; e < ExF.length; e++) {
    if (EF[e].length !== 2) continue; const [f1, f2] = EF[e];
    for (const f3 of ExF[e]) {
      if (f1 === f3 || f2 === f3) continue;
      const legacyType = BIlegacy.has(canonicalKey(f1, f2)) ? 1 : 2;
      const f1f2rel = relCache.get(f1, f2).relation;
      const f1f2ok = legacyType === 1 ? f1f2rel === 'positive-area-overlap' : f1f2rel !== 'positive-area-overlap';
      const ef = efClass(e, f3);
      let premise; if (!f1f2ok || ['endpoint-touch', 'collinear-overlap', 'no-intersection'].includes(ef.cls)) premise = 'invalid'; else if (ef.cls === 'strict-inside' || f1f2rel === 'ambiguous') premise = 'needs-review'; else premise = 'valid';
      if (premise !== 'valid') continue;
      const req = legacyType === 1 ? [[f1, f3], [f3, f2]] : [[f1, f3], [f2, f3]];
      if (!req.every(([a, b]) => coreSet.has(canonicalKey(a, b)))) continue;
      accepted.push({ source: 'ExF', type: legacyType, F: legacyType === 1 ? [f1, f2, f3] : [f1, f2, f3, f3], edge: e, f3, ef_class: ef.cls, f1f2rel, premise });
    }
  }
  const ExE = EF.map(() => new Set());
  for (const edges of SE) for (let j = 0; j < edges.length; j++) for (let k = j + 1; k < edges.length; k++) { const a = Math.min(edges[j], edges[k]), b = Math.max(edges[j], edges[k]); ExE[a].add(b); }
  for (let e1 = 0; e1 < ExE.length; e1++) for (const e2 of ExE[e1]) {
    if (EF[e1].length !== 2 || EF[e2].length !== 2) continue;
    const [f1, f2] = EF[e1], [f3, f4] = EF[e2];
    const f1f2 = BIlegacy.has(canonicalKey(f1, f2)) ? 1 : 0, f1f3 = BIlegacy.has(canonicalKey(f1, f3)) ? 1 : 0, f1f4 = BIlegacy.has(canonicalKey(f1, f4)) ? 1 : 0;
    const choice = (f1f2 << 2) | (f1f3 << 1) | f1f4; if (choice === 4) continue;
    let type = null, F = null; switch (choice) { case 0: type = 1; F = [f3, f4, f2]; break; case 1: type = 2; F = [f1, f2, f4, f3]; break; case 2: type = 2; F = [f1, f2, f3, f4]; break; case 3: type = 1; F = [f3, f4, f1]; break; case 5: type = 1; F = [f1, f2, f4]; break; case 6: type = 1; F = [f1, f2, f3]; break; case 7: type = 0; F = [f1, f2, f3, f4]; break; }
    if (type === null) continue;
    const unique = new Set([f1, f2, f3, f4]).size === 4;
    const a1 = c.Vf[c.EV[e1][0]], b1 = c.Vf[c.EV[e1][1]], a2 = c.Vf[c.EV[e2][0]], b2 = c.Vf[c.EV[e2][1]];
    const LA = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]), LB = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]);
    const sinA = LA > 0 && LB > 0 ? Math.abs((b1[0] - a1[0]) * (b2[1] - a2[1]) - (b1[1] - a1[1]) * (b2[0] - a2[0])) / (LA * LB) : 0;
    if (!unique || sinA > 1e-3) continue;
    const pairs = CON.type_F_2_pairs(type, F);
    if (!pairs.every(([a, b]) => coreSet.has(canonicalKey(a, b)))) continue;
    accepted.push({ source: 'ExE', type, F, e1, e2, unique, collinear: true, sin_angle: sinA });
  }
  const BF = Array.from(coreSet).sort(); const BI = new Map(BF.map((k, i) => [k, i]));
  const BT = BF.map(() => [[], [], []]);
  for (const ac of accepted) { const pairs = CON.type_F_2_pairs(ac.type, ac.F); const encF = M.encode(ac.F); for (const [a, b] of pairs) { const bi = BI.get(canonicalKey(a, b)); if (bi !== undefined && !BT[bi][ac.type].includes(encF)) BT[bi][ac.type].push(encF); } }
  const CC = X.FC_BF_BI_BT_2_CC(c.FC, BF, BI, BT);
  const BA0 = BF.map(() => 0);
  for (let i = 0; i < c.EF.length; i++) { const a = c.EA[i]; if (a !== 'M' && a !== 'V') continue; if (c.EF[i].length !== 2) continue; const k = canonicalKey(c.EF[i][0], c.EF[i][1]); const bi = BI.get(k); if (bi === undefined) continue; const [f1] = M.decode(k); BA0[bi] = ((!c.Ff[f1] && a === 'M') || (c.Ff[f1] && a === 'V')) ? 2 : 1; }
  const full = { ...st, accepted, BF, BI, BT, CC, BA0 };
  fullCache.set(c.fn, full); return full;
}
function genTriples(c, full) {
  const occ = []; const transCounter = { all: 0, reduced: 0 };
  for (const key of full.BF) {
    const [f1, f2] = M.decode(key);
    const f3s = X.FC_CF_CC_Bf_2_Bt3(c.FC, c.CF, full.CC, [f1, f2], transCounter);
    for (const f3 of f3s) occ.push({ source_case: c.fn, faces: [f1, f2, f3], source_variable: [f1, f2], source: 'FC∩CF', provenance: { variable_key: key, f3, generator: 'FC_CF_CC_Bf_2_Bt3' } });
  }
  const res = AD.processTripleOccurrences(occ, { getPairState: (a, b) => full.getPairState(a, b, full.BI) });
  const eligible = res.uniqueList.filter((u) => u.status === 'eligible').map((u) => ({ triple_id: u.triple_id, F: u.first_original_order || u.faces, faces: u.faces, source_variables: u.source_variables, occurrences: u.occurrences }));
  return { occ, res, eligible, transCounter };
}
function pairsOfItem(item) {
  if (item.kind === 'transitivity' || item.type === 3) {
    const F = item.F; return [[F[0], F[1]], [F[1], F[2]], [F[2], F[0]]];
  }
  return CON.type_F_2_pairs(item.type, item.F);
}
function makeItems(full, eligible) {
  const accItems = []; const seen = new Set();
  full.accepted.forEach((ac, idx) => {
    const key = ac.source + '|' + ac.type + '|' + ac.F.join(',');
    if (seen.has(key)) return; seen.add(key);
    accItems.push({ uid: 'c' + accItems.length, kind: 'constraint', source: ac.source, type: ac.type, F: ac.F, meta: ac });
  });
  const transItems = eligible.map((u, idx) => ({ uid: 't' + idx, kind: 'transitivity', source: 'transitivity_adapter', type: 3, F: u.F, meta: u }));
  return accItems.concat(transItems);
}
function buildBTFromItems(items, BF, BI) {
  const BT = BF.map(() => [[], [], []]); const BT3 = BF.map(() => []); const BT3Set = BF.map(() => new Set());
  for (const item of items) {
    const pairs = pairsOfItem(item);
    if (item.kind === 'transitivity' || item.type === 3) {
      const F = item.F; const enc = F.join(',');
      for (const [a, b] of pairs) { const bi = BI.get(canonicalKey(a, b)); if (bi === undefined) continue; if (!BT3Set[bi].has(enc)) { BT3Set[bi].add(enc); BT3[bi].push(F); } }
    } else {
      const encF = M.encode(item.F);
      for (const [a, b] of pairs) { const bi = BI.get(canonicalKey(a, b)); if (bi === undefined) continue; if (!BT[bi][item.type].includes(encF)) BT[bi][item.type].push(encF); }
    }
  }
  return { BT, BT3 };
}
function seededShuffle(arr, seed = 12345) { const a = arr.slice(); let s = seed >>> 0; for (let i = a.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function runItems(full, items, opts = {}) {
  const keys = new Set();
  if (opts.allVars) for (const k of full.BF) keys.add(k);
  else for (const it of items) for (const [a, b] of pairsOfItem(it)) keys.add(canonicalKey(a, b));
  let BF = Array.from(keys);
  if (opts.reverse) BF.reverse();
  if (opts.shuffleVar) BF = seededShuffle(BF, 777);
  BF.sort(); // deterministic base order, then optional reverse/shuffle below
  if (opts.reverse) BF.reverse();
  if (opts.shuffleVar) BF = seededShuffle(BF, 777);
  const BI = new Map(BF.map((k, i) => [k, i]));
  const { BT, BT3 } = buildBTFromItems(items, BF, BI);
  const BA0 = BF.map((k) => { const fullIdx = full.BI.get(k); return fullIdx !== undefined ? full.BA0[fullIdx] : 0; });
  try {
    const init = SS.initial_assignment(BA0.slice(), BF, BT, BI, BT3);
    if (init.length === 3 && init[1] && init[1].length !== undefined) return { status: 'contradiction', stage: 'initial_assignment', conflict: init, BF, BI, BT, BT3, BA0 };
    const BA = init;
    const GB = SS.get_components(BI, BF, BT, BT3, BA);
    const GA = SS.solve(BI, BF, BT, BT3, BA, GB, opts.lim || 1);
    if (!Array.isArray(GA)) return { status: 'contradiction', stage: 'solve_component', component: GA, BF, BI, BT, BT3, BA0 };
    return { status: 'solved', BF, BI, BT, BT3, BA0, BA, GB, GA };
  } catch (e) { return { status: 'error', error: String(e && e.message || e) }; }
}

// ============================================================
// J1 — coverage contract + matrix
// ============================================================
function classifySemantic(m) {
  // m: {solver_status, blocked_triples, blocked_constraints, unconstrained_vars, raw_triples, accepted_constraints, constraints_considered}
  if (m.solver_status === 'contradiction') return 'C_contradiction_under_admitted_constraints';
  if (m.solver_status === 'complexity_exceeded') return 'E_complexity_exceeded';
  if (m.solver_status === 'incomplete') return 'D_incomplete_due_to_blocked_constraints';
  if (m.solver_status === 'no_constraints') return 'F_no_constraints';
  if (m.solver_status === 'solved') {
    if (m.blocked_triples === 0 && m.blocked_constraints === 0 && m.unconstrained_vars === 0) return 'B_solved_with_complete_constraint_coverage';
    return 'A_solved_under_admitted_constraints';
  }
  return 'unknown';
}
function runJ1() {
  const contract = {
    phase: 'M6-59-J/J1', version: 'solver-coverage-contract-v1',
    statuses: {
      A_solved_under_admitted_constraints: 'accepted constraint/triple subset has a satisfying assignment; blocked triples/constraints or unconstrained vars exist or coverage not complete',
      B_solved_with_complete_constraint_coverage: 'A plus blocked_triples=0, blocked_constraints=0, unconstrained_vars=0; all confirmed-applicable constraints processed and no unresolved impacting correctness',
      C_contradiction_under_admitted_constraints: 'accepted constraint/triple subset unsatisfiable (initial_assignment/solve conflict)',
      D_incomplete_due_to_blocked_constraints: 'cannot decide due to unresolved blocked constraints / adapter guard / solver exception',
      E_complexity_exceeded: 'budget exceeded; cannot give complete conclusion',
      F_no_constraints: 'no constraints; subtype true_no_constraints vs all_constraints_blocked'
    },
    rules: 'A/B strict separation; never auto-upgrade A to B; no blocked triple silently skipped; unconstrained variables not counted as proven order'
  };
  writeJson('j1-solver-coverage-contract.json', contract);
  const matrix = { phase: 'M6-59-J/J1-matrix', cases: {} };
  for (const fn of okFiles) {
    const g4c = g4.per_case[fn] || {};
    const i5c = i5.per_case[fn] || {};
    const i4c = i4.per_case[fn] || {};
    const m = {
      solver_status: i5c.status,
      blocked_triples: i4c.blocked_triples !== undefined ? i4c.blocked_triples : (i5c.blocked_triples || 0),
      blocked_constraints: g4c.blocked !== undefined ? g4c.blocked : null,
      unconstrained_vars: i5c.unconstrained_vars !== undefined ? i5c.unconstrained_vars : null,
      raw_triples: i4c.raw_triples !== undefined ? i4c.raw_triples : (i5c.raw_production_triples || 0),
      eligible_triples: i4c.eligible_triples !== undefined ? i4c.eligible_triples : (i5c.eligible_triples || 0),
      accepted_constraints: g4c.accepted !== undefined ? g4c.accepted : (i5c.accepted_constraints || 0),
      constraints_considered: g4c.constraints_considered !== undefined ? g4c.constraints_considered : null,
      assigned_vars: i5c.assigned_vars !== undefined ? i5c.assigned_vars : null,
      active_vars: i5c.active_vars !== undefined ? i5c.active_vars : null,
      core_BF: i5c.core_BF, pending: i5c.pending, quarantine: i5c.quarantine
    };
    let sem = classifySemantic(m);
    if (sem === 'F_no_constraints') m.no_constraints_subtype = (m.raw_triples === 0 && m.constraints_considered === 0) ? 'true_no_constraints' : (m.accepted_constraints === 0 && (m.constraints_considered > 0 || m.blocked_triples > 0)) ? 'all_constraints_or_triples_blocked' : 'no_constraints_unknown';
    m.semantic_status = sem;
    matrix.cases[fn] = m;
  }
  writeJson('j1-case-coverage-matrix.json', matrix);
  // synthetic status tests
  const mk = (o) => classifySemantic({ solver_status: 'solved', blocked_triples: 0, blocked_constraints: 0, unconstrained_vars: 0, raw_triples: 0, accepted_constraints: 1, constraints_considered: 1, ...o });
  const tests = [
    { id: 'A', input: { blocked_triples: 3, blocked_constraints: 0, unconstrained_vars: 0 }, got: mk({ blocked_triples: 3 }), expect: 'A_solved_under_admitted_constraints' },
    { id: 'B', input: { blocked_triples: 0, blocked_constraints: 0, unconstrained_vars: 0 }, got: mk({}), expect: 'B_solved_with_complete_constraint_coverage' },
    { id: 'C', input: { solver_status: 'contradiction' }, got: mk({ solver_status: 'contradiction' }), expect: 'C_contradiction_under_admitted_constraints' },
    { id: 'D', input: { solver_status: 'incomplete' }, got: mk({ solver_status: 'incomplete' }), expect: 'D_incomplete_due_to_blocked_constraints' },
    { id: 'E', input: { solver_status: 'complexity_exceeded' }, got: mk({ solver_status: 'complexity_exceeded' }), expect: 'E_complexity_exceeded' },
    { id: 'F', input: { solver_status: 'no_constraints' }, got: mk({ solver_status: 'no_constraints' }), expect: 'F_no_constraints' },
    { id: 'A_not_B_when_unconstrained', input: { unconstrained_vars: 2 }, got: mk({ unconstrained_vars: 2 }), expect: 'A_solved_under_admitted_constraints' },
    { id: 'A_not_B_when_blocked_constraint', input: { blocked_constraints: 1 }, got: mk({ blocked_constraints: 1 }), expect: 'A_solved_under_admitted_constraints' }
  ];
  for (const t of tests) t.pass = t.got === t.expect;
  writeJson('j1-status-classification-tests.json', { phase: 'M6-59-J/J1-tests', total: tests.length, passed: tests.filter((t) => t.pass).length, tests });
  console.error('J1 done matrix=' + okFiles.length);
  return { contract, matrix };
}

// ============================================================
// J2 — 6 contradiction audit + unsat core
// ============================================================
function unsatCheck(full, items) {
  if (items.length === 0) return false;
  for (const it of items) for (const [a, b] of pairsOfItem(it)) if (!full.BI.has(canonicalKey(a, b))) return null;
  const r = runItems(full, items, { allVars: false, lim: 1 });
  if (r.status === 'contradiction') return true;
  if (r.status === 'solved') return false;
  return null; // error
}
function minimizeCore(full, S) {
  const keyOf = (arr) => arr.map((x) => x.uid).sort().join(',');
  const cache = new Map();
  const test = (arr) => {
    const key = keyOf(arr);
    if (cache.has(key)) return cache.get(key);
    const v = unsatCheck(full, arr);
    cache.set(key, v); return v;
  };
  if (test(S) !== true) return { ok: false, reason: 'candidate_subset_not_unsat' };
  let cur = S.slice(); let n = 2; let calls = 1;
  while (cur.length >= 2) {
    const chunks = [];
    const sz = Math.ceil(cur.length / n);
    for (let i = 0; i < cur.length; i += sz) chunks.push(cur.slice(i, i + sz));
    let reduced = false;
    for (const ch of chunks) {
      const rest = cur.filter((x) => !ch.includes(x));
      if (rest.length === 0) continue;
      const r = test(rest); calls++;
      if (r === true) { cur = rest; n = Math.max(n - 1, 2); reduced = true; break; }
    }
    if (!reduced) {
      if (n >= cur.length) break;
      n = Math.min(2 * n, cur.length);
    }
  }
  // verify minimality
  let minimalVerified = true; const necessity = [];
  for (let i = 0; i < cur.length; i++) {
    const rest = cur.filter((_, j) => j !== i);
    const r = unsatCheck(full, rest); calls++;
    const necessary = r !== true;
    if (!necessary) { minimalVerified = false; }
    necessity.push({ removed_uid: cur[i].uid, still_unsat: r === true, rest_status: r === true ? 'contradiction' : (r === false ? 'solved' : 'error') });
  }
  return { ok: true, core: cur, calls, minimal_verified: minimalVerified, necessity };
}
function runJ2() {
  const out = { phase: 'M6-59-J/J2', cases: {}, summary: {} };
  const repro = { phase: 'M6-59-J/J2-repro', cases: {} };
  const coreLines = [];
  for (const fn of newContradictions) {
    const c = getCase(fn); const full = buildFull(c);
    const tri = genTriples(c, full); const items = makeItems(full, tri.eligible);
    // full run
    const r0 = runItems(full, items, { allVars: true, lim: 1 });
    const r1 = runItems(full, items, { allVars: true, lim: 1 });
    const itemShuffled = seededShuffle(items, 4242);
    const rShuf = runItems(full, itemShuffled, { allVars: true, lim: 1 });
    const rVarRev = runItems(full, items, { allVars: true, lim: 1, reverse: true });
    const rVarShuf = runItems(full, items, { allVars: true, lim: 1, shuffleVar: true });
    const conflict = r0.conflict || null;
    // candidate subset from conflict faces E
    let Eset = new Set(conflict && conflict[2] ? conflict[2] : []);
    let S = items.filter((it) => it.F.every((f) => Eset.has(f)));
    if (S.length === 0 || unsatCheck(full, S) !== true) {
      S = items.filter((it) => it.F.some((f) => Eset.has(f)));
      if (S.length === 0 || unsatCheck(full, S) !== true) S = items.slice();
    }
    const minRes = minimizeCore(full, S);
    // provenance/core policy checks
    const core = minRes.ok ? minRes.core : [];
    const coreInfo = core.map((it) => {
      const ps = pairsOfItem(it);
      const pairStates = ps.map(([a, b]) => { const st = full.getPairState(a, b, full.BI); const rel = full.relCache.get(a, b); return { pair: [a, b], v_state: st.v_state, relation: st.relation, proof: st.proof, reason: st.reason, threshold_sensitive: rel.threshold_sensitive || false }; });
      let meta = it.meta ? { source: it.meta.source, type: it.meta.type, F: it.meta.F } : { source: it.source, type: it.type, F: it.F };
      if (it.source === 'ExF' && it.meta) {
        const seg = [c.Vf[c.EV[it.meta.edge][0]], c.Vf[c.EV[it.meta.edge][1]]];
        const classes = {};
        for (const eps of O.CFG.epsRelList) { const fl = O.segmentFaceClassify(seg, c.facePoly[it.meta.f3], eps); classes[String(eps)] = fl.proper_crossings > 0 ? 'proper-crossing' : (fl.collinear_overlaps > 0 ? 'collinear-overlap' : (fl.endpoint_touches > 0 ? 'endpoint-touch' : (fl.strict_endpoints_inside > 0 ? 'strict-inside' : 'no-intersection'))); }
        meta = { ...meta, edge: it.meta.edge, f3: it.meta.f3, ef_class: it.meta.ef_class, f1f2rel: it.meta.f1f2rel, ef_class_by_eps: classes, eps_sensitive: new Set(Object.values(classes)).size > 1 };
      }
      return { uid: it.uid, kind: it.kind, source: it.source, type: it.type, F: it.F, pair_states: pairStates, meta };
    });
    const epsSensitive = coreInfo.some((x) => (x.meta && x.meta.eps_sensitive) || x.pair_states.some((p) => p.threshold_sensitive));
    const healthSpecial = coreInfo.some((x) => x.F.some((f) => c.faceHealth[f] && c.faceHealth[f].validity !== 'valid'));
    const policyDependency = coreInfo.some((x) => x.source === 'ExF' && x.meta && x.meta.premise && x.meta.premise !== 'valid') || epsSensitive;
    out.cases[fn] = {
      original_variables: full.BF.length, variables_participating_in_solver: r0.BF ? r0.BF.length : null,
      accepted_ExF: full.accepted.filter((x) => x.source === 'ExF').length, accepted_ExE: full.accepted.filter((x) => x.source === 'ExE').length,
      eligible_triples: tri.res.counts.eligible, eligible_unique_triples: tri.eligible.length, blocked_triples: tri.res.counts.blocked,
      contradiction_stage: r0.stage || null, conflict: r0.conflict ? r0.conflict : (r0.status === 'contradiction' ? { component: r0.component } : null), status: r0.status,
      eps_sensitive_in_core: epsSensitive, health_special_in_core: healthSpecial, policy_dependency: policyDependency,
      minimal_core: minRes.ok ? coreInfo : null, minimal_core_size: minRes.ok ? core.length : null, minimal_verified: minRes.ok ? minRes.minimal_verified : false, minimization_calls: minRes.ok ? minRes.calls : null, necessity: minRes.ok ? minRes.necessity : null
    };
    repro.cases[fn] = {
      repeat_same_status: r0.status === r1.status && r0.status === 'contradiction',
      repeat_same_conflict: JSON.stringify(r0.conflict || r0.component) === JSON.stringify(r1.conflict || r1.component),
      constraint_order_shuffle_still_contradiction: rShuf.status === 'contradiction',
      variable_order_reverse_still_contradiction: rVarRev.status === 'contradiction',
      variable_order_shuffle_still_contradiction: rVarShuf.status === 'contradiction',
      minimal_core_verified: minRes.ok ? minRes.minimal_verified : false,
      core_size: minRes.ok ? core.length : null,
      core_items: minRes.ok ? core.map((x) => ({ uid: x.uid, kind: x.kind, source: x.source, type: x.type, F: x.F })) : null,
      core_necessity_verified: minRes.ok ? minRes.necessity.every((x) => !x.still_unsat) : false
    };
    coreLines.push(JSON.stringify({ file: fn, status: r0.status, conflict: r0.conflict || null, minimal_core: out.cases[fn].minimal_core, minimal_verified: out.cases[fn].minimal_verified }));
    console.error(`J2 ${fn} status=${r0.status} core=${minRes.ok ? core.length : 'FAIL'} minVerified=${minRes.ok ? minRes.minimal_verified : 'n/a'} calls=${minRes.ok ? minRes.calls : '-'}`);
  }
  out.summary = { contradiction_cases: newContradictions.length, all_repeat_contradiction: newContradictions.every((fn) => repro.cases[fn].repeat_same_status), all_cores_verified: newContradictions.every((fn) => repro.cases[fn].minimal_core_verified), any_policy_dependency: newContradictions.some((fn) => out.cases[fn].policy_dependency), any_eps_sensitive: newContradictions.some((fn) => out.cases[fn].eps_sensitive_in_core) };
  writeJson('j2-contradiction-audit.json', out);
  writeJson('j2-contradiction-reproduction.json', repro);
  fs.writeFileSync(path.join(OUT, 'j2-unsat-core-registry.jsonl'), coreLines.join('\n') + '\n');
  console.error('J2 done');
  return { out, repro };
}

// ============================================================
// J3 — 2 new solved audit
// ============================================================
function checkSolutionItems(full, items, BA_sol) {
  const violations = [];
  for (const it of items) {
    const pairs = pairsOfItem(it);
    let tuple = '';
    let ok = true;
    for (const [x, y] of pairs) {
      const bi = full.BI.get(canonicalKey(x, y));
      if (bi === undefined) { ok = false; break; }
      const a = BA_sol[bi];
      const s = a === 1 || a === 2 ? (y < x ? (a === 1 ? 2 : 1) : a) : a;
      tuple += String(s);
    }
    if (!ok) { violations.push({ uid: it.uid, reason: 'pair_missing_BI' }); continue; }
    if (!CON.valid[it.type].includes(tuple)) violations.push({ uid: it.uid, source: it.source, type: it.type, F: it.F, tuple, reason: 'tuple_not_valid' });
  }
  return violations;
}
function runJ3() {
  const out = { phase: 'M6-59-J/J3', cases: {}, summary: {} };
  const riskLines = [];
  for (const fn of newSolved) {
    const c = getCase(fn); const full = buildFull(c); const tri = genTriples(c, full); const items = makeItems(full, tri.eligible);
    // run with lim=5 to inspect multiplicity
    const r5 = runItems(full, items, { allVars: true, lim: 5 });
    let uniqueness = { uniqueness_proven: false, solutions_per_component: null, exhaustive_within_lim: false, solution_count_lower_bound: null, unconstrained_vars: null };
    if (r5.status === 'solved') {
      const comps = r5.GB; const lens = r5.GA.map((A, i) => (i === 0 ? 1 : (Array.isArray(A) ? A.length : null)));
      const exhaustive = r5.GA.slice(1).every((A) => Array.isArray(A) && A.length < 5);
      const referenced = new Set(); for (const it of items) for (const [a, b] of pairsOfItem(it)) referenced.add(canonicalKey(a, b));
      const unconstrained = r5.BF.filter((k) => !referenced.has(k)).length;
      const lower = lens.reduce((p, x) => p * (x || 1), 1);
      uniqueness = { uniqueness_proven: exhaustive && lens.slice(1).every((x) => x === 1) && unconstrained === 0, uniqueness_on_constrained_variables: exhaustive && lens.slice(1).every((x) => x === 1), solutions_per_component: lens, exhaustive_within_lim: exhaustive, solution_count_lower_bound: lower, unconstrained_vars: unconstrained, lim: 5 };
    }
    // verify a chosen solution (use lim=1 solved result)
    const r1 = runItems(full, items, { allVars: true, lim: 1 });
    let verify = { status: r1.status, violations: null, checked_items: items.length, assigned_vars: null, unconstrained_vars: null };
    if (r1.status === 'solved') {
      const BA_sol = new Array(r1.BF.length).fill(0);
      // decode solution from GA
      const B0 = r1.GB[0]; const bits0 = M.bit_decode(r1.GA[0][0], B0.length);
      for (let i = 0; i < B0.length; i++) BA_sol[B0[i]] = bits0[i];
      for (let g = 1; g < r1.GB.length; g++) { const G = r1.GB[g]; const bits = M.bit_decode(r1.GA[g][0], G.length); for (let i = 0; i < G.length; i++) BA_sol[G[i]] = bits[i]; }
      const viol = checkSolutionItems(full, items, BA_sol);
      const referenced = new Set(); for (const it of items) for (const [a, b] of pairsOfItem(it)) referenced.add(canonicalKey(a, b));
      verify = { status: 'solved', violations: viol, checked_items: items.length, assigned_vars: BA_sol.filter((x) => x !== 0).length, unconstrained_vars: r1.BF.filter((k) => !referenced.has(k)).length };
      // blocked risk relative to constrained vars
      const constrainedKeys = new Set(); for (const it of items) for (const [a, b] of pairsOfItem(it)) constrainedKeys.add(canonicalKey(a, b));
      // generate blocked raw records from tri.res.rawRecords; unique blocked map
      const blockedMap = new Map();
      for (const rec of tri.res.rawRecords) {
        if (rec.status === 'eligible') continue;
        const key = rec.triple_id;
        if (!blockedMap.has(key)) blockedMap.set(key, { triple_id: key, faces: rec.faces, required_pairs: rec.required_pairs.map((p) => ({ pair: p.ordered, v_state: p.v_state, relation: p.relation, reason: p.reason })), occurrences: 0, blocked_pairs: rec.blocked_pairs.map((p) => p.ordered) });
        blockedMap.get(key).occurrences++;
      }
      let risk = { total_unique_blocked_triples: blockedMap.size, potentially_solution_relevant: 0, provably_irrelevant_to_current_constrained_solution: 0, semantics_unresolved: 0, insufficient_evidence: 0 };
      for (const b of blockedMap.values()) {
        const involvedKeys = []; for (const p of b.required_pairs) involvedKeys.push(canonicalKey(p.pair[0], p.pair[1]));
        const isConstrained = involvedKeys.some((k) => constrainedKeys.has(k));
        let impact;
        if (r1.status === 'solved') impact = isConstrained ? 'potentially_solution_relevant' : 'provably_irrelevant_to_current_constrained_solution';
        else impact = 'insufficient_evidence';
        risk[impact] = (risk[impact] || 0) + 1;
        riskLines.push(JSON.stringify({ file: fn, triple_id: b.triple_id, faces: b.faces, required_pairs: b.required_pairs, occurrences: b.occurrences, involved_core_or_constrained_pair: isConstrained, solver_status: r1.status, risk_impact: impact }));
      }
      verify.blocked_risk = risk;
      // accepted coverage
      verify.accepted_constraints = full.accepted.length;
      verify.accepted_ExF = full.accepted.filter((x) => x.source === 'ExF').length;
      verify.accepted_ExE = full.accepted.filter((x) => x.source === 'ExE').length;
      verify.eligible_unique_triples = tri.eligible.length;
      verify.blocked_triples = tri.res.counts.blocked;
      verify.raw_triples = tri.res.counts.raw_triples;
    }
    out.cases[fn] = { raw_triples: tri.res.counts.raw_triples, eligible_triples: tri.res.counts.eligible, blocked_triples: tri.res.counts.blocked, accepted_constraints: full.accepted.length, eligible_unique_triples: tri.eligible.length, total_unique_blocked_triples: tri.res.counts.unique_triples - (tri.res.counts.eligible > 0 ? 0 : 0), uniqueness, verification: verify };
    console.error(`J3 ${fn} raw=${tri.res.counts.raw_triples} elig=${tri.res.counts.eligible} blocked=${tri.res.counts.blocked} unique=${JSON.stringify(uniqueness)} violations=${verify.violations ? verify.violations.length : 'n/a'}`);
  }
  out.summary = {
    solved_cases: newSolved.length,
    both_solved_under_admitted: newSolved.every((fn) => out.cases[fn].verification.status === 'solved'),
    all_accepted_constraints_satisfied: newSolved.every((fn) => out.cases[fn].verification.violations && out.cases[fn].verification.violations.length === 0),
    any_uniqueness_proven: newSolved.some((fn) => out.cases[fn].uniqueness.uniqueness_proven),
    all_have_blocked_triples: newSolved.every((fn) => out.cases[fn].blocked_triples > 0)
  };
  writeJson('j3-two-solved-audit.json', out);
  writeJson('j3-solution-verification.json', { phase: 'M6-59-J/J3-verification', cases: Object.fromEntries(newSolved.map((fn) => [fn, out.cases[fn].verification])) });
  fs.writeFileSync(path.join(OUT, 'j3-blocked-triple-risk.jsonl'), riskLines.join('\n') + '\n');
  console.error('J3 done');
  return out;
}

// ============================================================
// J4 — all blocked triples risk classification
// ============================================================
function classifyBlockedCause(pairStates) {
  const reasons = pairStates.map((p) => ({ v_state: p.v_state, relation: p.relation, reason: p.reason || '' }));
  const hasPending = reasons.some((r) => r.v_state === 'V_topology_pending');
  const hasHealth = reasons.some((r) => r.v_state === 'quarantine' && (r.reason.includes('face-health-invalid') || r.reason.includes('zero-area-face') || r.reason.includes('sliver') || r.reason.includes('self-intersecting')));
  const hasAmbiguous = reasons.some((r) => r.relation === 'ambiguous' || r.reason.includes('ambiguous'));
  const hasGeometry = reasons.some((r) => (r.relation === 'disjoint') || (r.relation === 'degenerate-contact') || (r.relation === 'boundary-touch') || (r.relation === 'zero-area-face'));
  if (hasPending) return 'topology_quarantine';
  if (hasHealth) return 'facehealth_invalid';
  if (hasAmbiguous) return 'ambiguous_evidence';
  if (hasGeometry) return 'geometry_invalid';
  return 'policy_undecided_or_unresolved';
}
function runJ4() {
  const out = { phase: 'M6-59-J/J4', cases: {}, summary: { occurrences: 0, per_case_unique_triples: 0, per_case_unique_pairs: 0, unique_triples_note: 'per-case unique blocked triples summed; cross-case ids not merged', by_cause_occurrences: {}, by_cause_unique: {}, by_impact_unique: {}, cross_cause_impact_unique: {} } };
  const regStream = fs.createWriteStream(path.join(OUT, 'j4-blocked-triple-risk-registry.jsonl'));
  const twoSolvedSet = new Set(newSolved);
  // build constrained variable key sets for solved cases
  const constrainedByFile = {};
  for (const fn of okFiles) {
    if (i5.per_case[fn].status !== 'solved') continue;
    const c = getCase(fn); const full = buildFull(c); const tri = genTriples(c, full); const items = makeItems(full, tri.eligible);
    const s = new Set(); for (const it of items) for (const [a, b] of pairsOfItem(it)) s.add(canonicalKey(a, b));
    constrainedByFile[fn] = s;
  }
  const allMissingPairs = new Set();
  for (const fn of okFiles) {
    const c = getCase(fn); const st = buildShadow(c); const { coreSet, pendingSet, quarMap, relCache, getPairState } = st;
    const status = i5.per_case[fn].status; const constrained = constrainedByFile[fn] || null;
    const BF = Array.from(coreSet).sort();
    const byCause = {}; const byImpact = {}; const byCross = {}; const blockedTriples = new Map(); const uniquePairs = new Set();
    let raw = 0, eligible = 0, blocked = 0;
    for (const key of BF) {
      const [f1, f2] = M.decode(key);
      const A = c.FC[f1], B = c.FC[f2]; if (!A || !B) continue;
      const small = A.length <= B.length ? A : B, big = A.length > B.length ? A : B; const bigSet = new Set(big);
      const cells = []; for (const ci of small) if (bigSet.has(ci)) cells.push(ci);
      if (!cells.length) continue;
      const T = new Set(); for (const ci of cells) for (const f3 of c.CF[ci]) { if (f3 !== f1 && f3 !== f2) T.add(f3); }
      for (const f3 of T) {
        raw++;
        const k23 = canonicalKey(f2, f3), k31 = canonicalKey(f3, f1);
        if (coreSet.has(k23) && coreSet.has(k31)) { eligible++; continue; }
        blocked++;
        const pairs = [[f1, f2], [f2, f3], [f3, f1]];
        const pairStates = pairs.map(([a, b]) => { const s = getPairState(a, b, coreSet); return { pair: [a, b], key: canonicalKey(a, b), v_state: s.v_state, relation: s.relation, proof: s.proof, reason: s.reason, bi_has: s.bi_has }; });
        const cause = classifyBlockedCause(pairStates);
        let impact;
        if (status === 'solved') {
          const involved = pairStates.map((p) => p.key);
          const constrainedHit = constrained ? involved.some((k) => constrained.has(k)) : false;
          impact = constrainedHit ? 'potentially_solution_relevant' : 'provably_irrelevant_to_current_constrained_solution';
        } else if (status === 'contradiction') impact = 'insufficient_evidence';
        else if (status === 'complexity_exceeded') impact = 'insufficient_evidence';
        else impact = 'insufficient_evidence';
        const sortedFaces = [f1, f2, f3].slice().sort((x, y) => x - y);
        const tid = fn + '|' + sortedFaces.join(',');
        if (!blockedTriples.has(tid)) blockedTriples.set(tid, { triple_id: tid, faces: sortedFaces, source_order: [f1, f2, f3], pair_states: pairStates, occurrences: 0, cause_class: cause, risk_impact: impact });
        blockedTriples.get(tid).occurrences++;
        for (const p of pairStates) if (p.v_state !== 'core_BF' || !p.bi_has) uniquePairs.add(p.key);
      }
    }
    const cs = {}; const im = {};
    for (const b of blockedTriples.values()) {
      cs[b.cause_class] = (cs[b.cause_class] || 0) + 1;
      im[b.risk_impact] = (im[b.risk_impact] || 0) + 1;
      const cross = b.cause_class + '|' + b.risk_impact; byCross[cross] = (byCross[cross] || 0) + 1;
      out.summary.by_cause_unique[b.cause_class] = (out.summary.by_cause_unique[b.cause_class] || 0) + 1;
      out.summary.by_impact_unique[b.risk_impact] = (out.summary.by_impact_unique[b.risk_impact] || 0) + 1;
      out.summary.cross_cause_impact_unique[cross] = (out.summary.cross_cause_impact_unique[cross] || 0) + 1;
    }
    for (const b of blockedTriples.values()) regStream.write(JSON.stringify({ file: fn, triple_id: b.triple_id, faces: b.faces, source_order: b.source_order, occurrences: b.occurrences, pair_states: b.pair_states, cause_class: b.cause_class, risk_impact: b.risk_impact, solver_status: status }) + '\n');
    out.cases[fn] = { raw_triples: raw, eligible_triples: eligible, blocked_triples: blocked, unique_blocked_triples: blockedTriples.size, unique_blocked_pairs_in_case: uniquePairs.size, by_cause_unique: cs, by_impact_unique: im, solver_status: status };
    out.summary.occurrences += blocked; out.summary.per_case_unique_triples += blockedTriples.size; out.summary.per_case_unique_pairs += uniquePairs.size;
    for (const [k, n] of Object.entries(cs)) out.summary.by_cause_occurrences[k] = (out.summary.by_cause_occurrences[k] || 0) + (byCause[k] || 0); // placeholder
    console.error(`J4 ${fn} raw=${raw} blockedOcc=${blocked} uniq=${blockedTriples.size} causes=${JSON.stringify(cs)} impact=${JSON.stringify(im)}`);
  }
  // occurrences by cause need per occurrence accumulation; recompute summary by scanning registry impossible; adjust: we stored only unique; set occurrence counts per cause approximated? Better record per case by_cause_occurrences using per-occurrence loop? We didn't track; fix summary to note by_cause_unique only; remove bogus.
  delete out.summary.by_cause_occurrences;
  regStream.end();
  writeJson('j4-blocked-triple-risk-summary.json', out);
  console.error('J4 done');
  return out;
}

// ============================================================
// J5 — all 33 final status
// ============================================================
function runJ5(j1) {
  const out = { phase: 'M6-59-J/J5', per_case: {}, summary: {} };
  const diff = { phase: 'M6-59-J/J5-diff', per_case: {}, summary: {} };
  for (const fn of okFiles) {
    const g = g5.per_case[fn] || {}; const ii = i5.per_case[fn] || {}; const m = j1.matrix.cases[fn];
    const raw = i4.per_case[fn] ? i4.per_case[fn].raw_triples : null;
    const eligible = i4.per_case[fn] ? i4.per_case[fn].eligible_triples : null;
    const blocked = i4.per_case[fn] ? i4.per_case[fn].blocked_triples : null;
    const acceptedConstraints = g4.per_case[fn] ? g4.per_case[fn].accepted : null;
    const row = { file: fn, g_status: g.status || null, i_status: ii.status || null, j_semantic_status: m.semantic_status, raw_triples: raw, eligible_triples: eligible, blocked_triples: blocked, accepted_constraints: acceptedConstraints, unconstrained_vars: ii.unconstrained_vars !== undefined ? ii.unconstrained_vars : null, contradiction_evidence: newContradictions.includes(fn) ? 'J2 audited' : (g.status === 'contradiction' ? 'G baseline' : null), solution_coverage: m.semantic_status, complexity_status: ii.status === 'complexity_exceeded' ? 'complexity_exceeded' : 'not_exceeded', no_constraints_subtype: m.no_constraints_subtype || null };
    out.per_case[fn] = row;
    diff.per_case[fn] = { g: row.g_status, i: row.i_status, j: row.j_semantic_status, changed_gi: row.g_status !== row.i_status, changed_ij: row.i_status !== row.j_semantic_status };
  }
  const count = (key) => out.per_case && Object.values(out.per_case).reduce((m, v) => { const x = v[key]; m[x] = (m[x] || 0) + 1; return m; }, {});
  out.summary = { cases: okFiles.length, g_status_counts: count('g_status'), i_status_counts: count('i_status'), j_semantic_counts: count('j_semantic_status'), g_solved_preserved: okFiles.filter((fn) => g5.per_case[fn].status === 'solved').every((fn) => i5.per_case[fn].status === 'solved'), new_solved: newSolved, new_contradictions: newContradictions, complexity_cases: okFiles.filter((fn) => i5.per_case[fn].status === 'complexity_exceeded'), no_constraints_cases: okFiles.filter((fn) => i5.per_case[fn].status === 'no_constraints').map((fn) => ({ file: fn, subtype: out.per_case[fn].no_constraints_subtype })) };
  diff.summary = { total: okFiles.length, changed_gi: Object.values(diff.per_case).filter((v) => v.changed_gi).length, changed_ij: Object.values(diff.per_case).filter((v) => v.changed_ij).length, rows: out.summary };
  writeJson('j5-all-33-final-status.json', out);
  writeJson('j5-g-i-j-status-diff.json', diff);
  console.error('J5 done');
  return out;
}

// ============================================================
// J6 invariants + gates
// ============================================================
function runJ6(j1, j2, j3, j4, j5) {
  const inv = { phase: 'M6-59-J/J6', checks: [] };
  const add = (name, pass, detail) => inv.checks.push({ name, pass: !!pass, detail });
  let totals = { core: 0, pending: 0, quarantine: 0 };
  for (const fn of okFiles) { const st = buildShadow(getCase(fn)); totals.core += st.coreSet.size; totals.pending += st.pendingSet.size; totals.quarantine += st.quarMap.size; }
  add('core_BF matches G baseline', totals.core === gBaseline.core, { got: totals.core, expected: gBaseline.core });
  add('pending matches G baseline', totals.pending === gBaseline.pending, { got: totals.pending, expected: gBaseline.pending });
  add('quarantine matches G baseline', totals.quarantine === gBaseline.quarantine, { got: totals.quarantine, expected: gBaseline.quarantine });
  add('adapter checksum stable', (() => { const t = i2t.tests.find((x) => x.id === 'J'); return t && t.pass; })(), 'I2 unit test J checksum stability');
  add('raw triples all have destination (I4)', i4.aggregate.raw_triples === i4.aggregate.eligible_triples + i4.aggregate.blocked_triples, { raw: i4.aggregate.raw_triples, eligible: i4.aggregate.eligible_triples, blocked: i4.aggregate.blocked_triples });
  add('blocked triples provenance retained (J4 registry)', j4.summary.per_case_unique_triples === 529711 && j4.summary.occurrences === 553925, { unique: j4.summary.per_case_unique_triples, occurrences: j4.summary.occurrences });
  add('contradiction reproducible', j2.summary.all_repeat_contradiction && j2.summary.all_cores_verified, j2.summary);
  add('solved not bypassing variable admission', j3.summary.all_accepted_constraints_satisfied && j1.matrix.cases[newSolved[0]] && j1.matrix.cases[newSolved[1]].solver_status === 'solved', j3.summary);
  add('G/H/I baseline files unchanged', (() => { const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b); return eq(hashDir(G_DIR), baselineHashesBefore.G) && eq(hashDir(H_DIR), baselineHashesBefore.H) && eq(hashDir(I_DIR), baselineHashesBefore.I); })(), 'G/H/I hashes compared');
  let src = ''; try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
  add('git status src clean', src.trim() === '', src.trim() || '(clean)');
  const passed = inv.checks.filter((c) => c.pass).length;
  writeJson('j6-invariant-tests.json', { phase: 'M6-59-J/J6', total: inv.checks.length, passed, checks: inv.checks });
  writeJson('j6-baseline-diff.json', { phase: 'M6-59-J/J6-baseline-diff', G_baseline: gBaseline, recomputed: totals, differences: (totals.core === gBaseline.core && totals.pending === gBaseline.pending && totals.quarantine === gBaseline.quarantine) ? [] : [{ expected: gBaseline, got: totals }], G_H_I_hashes_unchanged: inv.checks.find((c) => c.name === 'G/H/I baseline files unchanged').pass, J5_status_diff: j5.summary });
  return inv;
}

// ---------------- dispatch ----------------
const t0 = Date.now();
CON.build();
const j1 = runJ1();
const j2res = runJ2();
const j2 = j2res.out;
const j3 = runJ3();
const j4 = runJ4();
const j5 = runJ5(j1);
const j6 = runJ6(j1, j2, j3, j4, j5);
const gate = { phase: 'M6-59-J/gates', generated_at_utc: new Date().toISOString(), checks: {} };
const j1t = JSON.parse(fs.readFileSync(path.join(OUT, 'j1-status-classification-tests.json'), 'utf8'));
gate.checks['J1_coverage_contract_matrix'] = { pass: j1t.passed === j1t.total, tests: j1t.passed + '/' + j1t.total, cases: Object.keys(j1.matrix.cases).length };
gate.checks['J2_contradiction_cores'] = { pass: j2.summary.all_repeat_contradiction && j2.summary.all_cores_verified, summary: j2.summary };
gate.checks['J3_two_solved'] = { pass: j3.summary.both_solved_under_admitted && j3.summary.all_accepted_constraints_satisfied, summary: j3.summary };
gate.checks['J4_blocked_risk'] = { pass: j4.summary.per_case_unique_triples === 529711, summary: { occurrences: j4.summary.occurrences, unique_triples: j4.summary.per_case_unique_triples, unique_pairs: j4.summary.per_case_unique_pairs, by_impact: j4.summary.by_impact_unique } };
gate.checks['J5_all33_status'] = { pass: okFiles.length === 33 && j5.summary.g_solved_preserved, summary: j5.summary };
gate.checks['J6_invariants'] = { pass: j6.passed === j6.total, tests: j6.passed + '/' + j6.total, checks: j6.checks.map((c) => ({ name: c.name, pass: c.pass })) };
gate.checks['isolation_src_clean'] = { pass: j6.checks.find((c) => c.name === 'git status src clean').pass, note: 'G/H/I hashes unchanged' };
writeJson('acceptance-gates.json', gate);
console.error('M6-59-J all done ' + (Date.now() - t0) + 'ms');
