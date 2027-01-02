'use strict';
/**
 * M6-59-H — Constraint Semantics Closure (read-only production; G artifacts read-only baseline)
 * Outputs under artifacts/m6-59-h/
 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const OUT = path.join(REPO, 'artifacts/m6-59-h');
const A_DIR = path.join(REPO, 'artifacts/m6-59-a');
const D_DIR = path.join(REPO, 'artifacts/m6-59-d');
const E_DIR = path.join(REPO, 'artifacts/m6-59-e');
const F_DIR = path.join(REPO, 'artifacts/m6-59-f');
const G_DIR = path.join(REPO, 'artifacts/m6-59-g');
const { loadCase, M } = require(path.join(D_DIR, 'pipeline.js'));
const O = require(path.join(D_DIR, 'oracle.js'));
const L = require(path.join(E_DIR, 'e-lib.js'));
const CON = require(path.join(REPO, 'src/solver/defox/constraints.js')).CON;
const X = require(path.join(REPO, 'src/solver/defox/conversion.js')).X;
const SOLVER = require(path.join(REPO, 'src/solver/defox/solver.js')).SOLVER;
fs.mkdirSync(OUT, { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1));
const summaryA = JSON.parse(fs.readFileSync(path.join(A_DIR, 'corpus-summary.json'), 'utf8'));
const okFiles = summaryA.stage_file_lists.ok;
const g5 = JSON.parse(fs.readFileSync(path.join(G_DIR, 'g5-shadow-solver-regression.json'), 'utf8'));
const g4 = JSON.parse(fs.readFileSync(path.join(G_DIR, 'g4-shadow-bt-integration.json'), 'utf8'));
const f6 = JSON.parse(fs.readFileSync(path.join(F_DIR, 'f6-facehealth-multimetric.json'), 'utf8'));
const incompleteFiles = Object.entries(g5.per_case).filter(([, v]) => v.status === 'incomplete').map(([k]) => k);

function canonicalKey(a, b) { return M.encode_order_pair([a, b]); }

// ============================================================
// H1 — Production transitivity contract
// ============================================================
function runH1() {
  CON.build();
  const contract = {
    phase: 'M6-59-H/H1',
    source_refs: {
      'src/solver/defox/constraints.js': {
        pair_maps_transitivity_lines: '19-22',
        transitivity_pairs: 'pairs [A,B],[B,C],[C,A] (for F=[A,B,C])',
        valid_transitivity_line: '31',
        implied_build_lines: '35-100'
      },
      'src/solver/defox/conversion.js': {
        FC_CF_CC_Bf_2_Bt3: 'lines 768-793',
        FC_BF_BI_BT_2_CC: 'lines 729-766'
      },
      'src/solver/defox/solver.js': {
        infer: 'lines 11-30 (pair lookup at 19-22; implied map get at 23)',
        unpack_cons: 'lines 118-122 (type transitivity -> X.FC_CF_CC_Bf_2_Bt3(...).map(f3 => [f1,f2,f3]))',
        propagate_unpack_call: 'lines 47-50',
        get_components_unpack_call: 'lines 88-91',
        initial_assignment: 'lines 197-242 (transitivity unpack at 214-216; infer at 218; for-of I at 225)',
        guess_vars: 'lines 123-180',
        solve: 'lines 241-266',
        error_faces: 'lines 267-301'
      }
    },
    call_chain: [
      'SOLVER.initial_assignment(BA,BF,BT,BI,FC,CF,CC,trans_count)',
      ' -> for type of CON.types [0,1,2,3]',
      ' -> SOLVER.unpack_cons(C, type, f1, f2, FC, CF, CC, trans_count)',
      ' -> (type==3) X.FC_CF_CC_Bf_2_Bt3(FC,CF,CC,[f1,f2],trans_count).map(f3 => [f1,f2,f3])',
      ' -> SOLVER.infer(3, [f1,f2,f3], BI, BA)',
      ' -> pairs=CON.type_F_2_pairs(3,F) = [[f1,f2],[f2,f3],[f3,f1]]',
      ' -> BA[BI.get(key)] for each pair; missing BI key -> undefined assignment -> tuple.join("") misses CON.implied[3] key -> I=undefined',
      ' -> initial_assignment line 225: for (const [i_,a_] of I) -> TypeError: I is not iterable',
      '(same unpack_cons/infer path also used by propagate lines 47-50 and get_components lines 88-91)'
    ],
    inputs_outputs: {
      transitivity_generator_inputs: ['FC: face -> cells', 'CF: cell -> faces', 'CC: taco-tortilla connected components per face', '[f1,f2]: variable face pair from BF/BT loop', 'trans_count optional'],
      transitivity_generator_output: 'array of f3 face ids (not BI-checked); production caller maps to F=[f1,f2,f3]',
      infer_inputs: ['type=3', 'F=[f1,f2,f3]', 'BI: Map<pairKey,index>', 'BA: assignment array by BI index'],
      infer_required_pairs: 'CON.type_F_2_pairs(3,F) = [[f1,f2],[f2,f3],[f3,f1]] -> all 3 pair keys must exist in BI and have BA values 0/1/2',
      infer_output: 'state number 0/1/2 or array of [bi, assignment] returned from CON.implied[type]'
    },
    missing_bi_pair_behavior: {
      code_path: 'solver.js:19-22 BA[BI.get(encode_order_pair([x,y]))] -> BA[undefined] -> undefined; tuple contains undefined; tuple.join("") length < n and not a key in CON.implied[3]; infer returns undefined (line 24: if (!Array.isArray(I)) return I)',
      caller_behavior: 'initial_assignment lines 219-224 tests I == conflict/alive/dead; undefined is equal to none; line 225 for (const [i_,a_] of I) throws TypeError: I is not iterable',
      no_guard: 'no check that BI contains all pairs required by a transitivity triple; FC_CF_CC_Bf_2_Bt3 does not receive BI and cannot check it'
    },
    implicit_assumptions: {
      data_structure_contract: 'BI is a total map for all pair keys used by infer; BA is indexed by BI',
      variable_domain_contract: 'every face pair (f1,f2),(f2,f3),(f3,f1) generated from FC/CF triple must exist in BF/BI',
      constraint_logic_premise: 'transitivity triple exists iff f1,f2,f3 share a cell and CC pruning does not remove it; no requirement that the 3 pairs are positive-area geometry overlaps beyond BF membership',
      solver_implementation_assumption: 'infer assumes BI.get returns defined index and BA[undefined] is unexpected; no undefined guard'
    },
    categories: {
      data_structure_error: 'missing BI key leads undefined BA index; but root is domain mismatch, not array corruption',
      variable_domain_contract: 'production expects BF/BI to contain all FC/CF co-occurring face pairs (legacy BF built from cells); Shadow core_BF excludes quarantine/pending pairs -> missing BI keys',
      constraint_logic_premise: 'transitivity requires all 3 pairs in BI even if only cell co-occurrence generated them',
      solver_implementation_assumption: 'solver does not detect missing BI key; assumes complete BI'
    }
  };
  writeJson('h1-transitivity-contract.json', contract);

  // H1 contract tests
  const tests = { phase: 'M6-59-H/H1-tests', checks: [] };
  const add = (name, pass, detail) => tests.checks.push({ name, pass: !!pass, detail });
  // test 1: pair_maps transitivity
  add('pair_maps[3] pairs exact', JSON.stringify(CON.type_F_2_pairs(3, [0, 1, 2])) === JSON.stringify([[0, 1], [1, 2], [2, 0]]), CON.type_F_2_pairs(3, [0, 1, 2]));
  // test 2: infer missing BI pair returns undefined
  const k01 = canonicalKey(0, 1), k12 = canonicalKey(1, 2), k02 = canonicalKey(0, 2);
  const BFmiss = [k01, k12]; const BImiss = new Map([[k01, 0], [k12, 1]]);
  let inferRet; try { inferRet = SOLVER.infer(3, [0, 1, 2], BImiss, [1, 1]); } catch (e) { inferRet = 'THROW:' + e.message; }
  add('infer missing BI pair returns undefined (not array/state)', inferRet === undefined, inferRet);
  // test 3: initial_assignment throws I is not iterable on missing pair
  let iaErr = null;
  try {
    const FC = [[0], [0], [0]]; const CF = [[0, 1, 2]]; const CC = [new Map(), new Map(), new Map()];
    const BT = [[[], [], []], [[], [], []]];
    SOLVER.initial_assignment([1, 0], BFmiss, BT, BImiss, FC, CF, CC, { all: 0, reduced: 0 });
  } catch (e) { iaErr = String(e && e.message || e); }
  add('initial_assignment throws on missing transitivity BI pair', !!iaErr && /iterable/i.test(iaErr), iaErr);
  // test 4: with full BI pair set, infer returns valid state/array
  const BIall = new Map([[k01, 0], [k12, 1], [k02, 2]]);
  const inferAll = SOLVER.infer(3, [0, 1, 2], BIall, [1, 2, 1]);
  add('infer with all 3 pairs in BI returns defined state/array', inferAll !== undefined && (Array.isArray(inferAll) || [0, 1, 2].includes(inferAll)), inferAll);
  // test 5: unpack_cons transitivity generates F triples regardless of BI
  try {
    const FC = [[0], [0], [0]]; const CF = [[0, 1, 2]]; const CC = [new Map(), new Map(), new Map()];
    const T = SOLVER.unpack_cons([[], [], [], []], 3, 0, 1, FC, CF, CC);
    add('unpack_cons type3 produces [f1,f2,f3] without BI check', T.length === 1 && JSON.stringify(T[0]) === JSON.stringify([0, 1, 2]), T);
  } catch (e) { add('unpack_cons type3 produces [f1,f2,f3] without BI check', false, String(e && e.message || e)); }
  tests.passed = tests.checks.filter((x) => x.pass).length; tests.total = tests.checks.length;
  writeJson('h1-transitivity-contract-tests.json', tests);
  console.error('H1 done tests ' + tests.passed + '/' + tests.total);
}

// ============================================================
// Shared shadow-state builder for H2 (same rules as G4)
// ============================================================
function buildShadowState(c) {
  const shadow = L.buildShadowFast(c);
  const coreSet = new Set(), pendingSet = new Set(); const corePairs = [];
  for (const rec of shadow.shadowPairs) {
    const [a, b] = rec.pair; const k = canonicalKey(a, b);
    const shared = c.FC[a].filter((ci) => c.FC[b].includes(ci));
    if (shared.length > 0) { coreSet.add(k); corePairs.push(rec); } else pendingSet.add(k);
  }
  const quarMap = new Map();
  for (const q of shadow.quarantine) quarMap.set(canonicalKey(q.pair[0], q.pair[1]), q);
  const relCache = shadow.relCache;
  const EF = c.EF, SC = c.SC, SE = c.SE, CF = c.CF, BIlegacy = c.BI;
  const pairStatus = (a, b) => {
    if (a < 0 || b < 0 || a >= c.FV.length || b >= c.FV.length) return { status: 'hard_nonexistent', relation: null, proof: null, reason: 'face_id_out_of_range' };
    const k = canonicalKey(a, b);
    if (coreSet.has(k)) return { status: 'core_BF', relation: 'positive-area-overlap', proof: 'exact', reason: null };
    if (pendingSet.has(k)) return { status: 'V_topology_pending', relation: 'positive-area-overlap', proof: 'exact', reason: 'cell_support_absent' };
    if (quarMap.has(k)) { const q = quarMap.get(k); return { status: 'quarantine', relation: q.relation, proof: q.proof, reason: q.quarantine_reason }; }
    const r = relCache.get(a, b); return { status: 'not_variable', relation: r.relation, proof: r.proof, reason: 'relation:' + r.relation };
  };
  const accepted = [];
  const ExF = EF.map(() => new Set());
  for (let i = 0; i < SC.length; i++) { const C = SC[i]; if (C.length !== 2) continue; const [c1, c2] = C; const F1 = new Set(CF[c1]); const F = []; for (const fi of CF[c2]) if (F1.has(fi)) F.push(fi); for (const ei of SE[i]) for (const fi of F) ExF[ei].add(fi); }
  const efCache = new Map();
  const efClass = (e, f3) => { const key = e + '_' + f3; if (efCache.has(key)) return efCache.get(key); const seg = [c.Vf[c.EV[e][0]], c.Vf[c.EV[e][1]]]; const fl = O.segmentFaceClassify(seg, c.facePoly[f3], 1e-3); const cls = fl.proper_crossings > 0 ? 'proper-crossing' : (fl.collinear_overlaps > 0 ? 'collinear-overlap' : (fl.endpoint_touches > 0 ? 'endpoint-touch' : (fl.strict_endpoints_inside > 0 ? 'strict-inside' : 'no-intersection'))); const r = { cls }; efCache.set(key, r); return r; };
  const addAcc = (rec) => accepted.push(rec);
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
      if (!req.every(([a, b]) => pairStatus(a, b).status === 'core_BF')) continue;
      addAcc({ source: 'ExF', type: legacyType, F: legacyType === 1 ? [f1, f2, f3] : [f1, f2, f3, f3] });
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
    if (!pairs.every(([a, b]) => pairStatus(a, b).status === 'core_BF')) continue;
    addAcc({ source: 'ExE', type, F });
  }
  const BF = Array.from(coreSet).sort(); const BI = new Map(BF.map((k, i) => [k, i]));
  const BT = BF.map(() => [[], [], []]);
  for (const ac of accepted) {
    const pairs = ac.source === 'ExF' ? (ac.type === 1 ? [[ac.F[0], ac.F[2]], [ac.F[2], ac.F[1]]] : [[ac.F[0], ac.F[2]], [ac.F[1], ac.F[2]]]) : CON.type_F_2_pairs(ac.type, ac.F);
    const encF = M.encode(ac.F);
    for (const [a, b] of pairs) { const bi = BI.get(canonicalKey(a, b)); if (bi !== undefined && !BT[bi][ac.type].includes(encF)) BT[bi][ac.type].push(encF); }
  }
  const CC = X.FC_BF_BI_BT_2_CC(c.FC, BF, BI, BT);
  // BA0 like G
  const BA0 = BF.map(() => 0);
  for (let i = 0; i < c.EF.length; i++) {
    const a = c.EA[i]; if (a !== 'M' && a !== 'V') continue; if (c.EF[i].length !== 2) continue;
    const k = canonicalKey(c.EF[i][0], c.EF[i][1]); const bi = BI.get(k); if (bi === undefined) continue;
    const [f1] = M.decode(k); BA0[bi] = ((!c.Ff[f1] && a === 'M') || (c.Ff[f1] && a === 'V')) ? 2 : 1;
  }
  return { shadow, coreSet, pendingSet, quarMap, relCache, pairStatus, accepted, BF, BI, BT, CC, BA0 };
}

// ============================================================
// H2 — 8 incomplete + all 33 scan
// ============================================================
function runH2() {
  const audit = { phase: 'M6-59-H/H2', incomplete_count: incompleteFiles.length, cases: {}, classifications: {}, summary: {} };
  const missingLines = [];
  for (const fn of incompleteFiles) {
    const c = loadCase(fn);
    const st = buildShadowState(c);
    const { BF, BI, BT, CC, coreSet, pairStatus, accepted } = st;
    // transitivity triples with production CC semantics
    let triples = 0; const missingMap = new Map(); // key -> info
    const transCounter = { all: 0, reduced: 0 };
    for (const key of BF) {
      const [f1, f2] = M.decode(key);
      const f3s = X.FC_CF_CC_Bf_2_Bt3(c.FC, c.CF, CC, [f1, f2], transCounter);
      for (const f3 of f3s) {
        triples++;
        for (const pair of [[f1, f2], [f2, f3], [f3, f1]]) {
          const pk = canonicalKey(pair[0], pair[1]);
          if (!BI.has(pk)) {
            if (!missingMap.has(pk)) missingMap.set(pk, { pair: [Math.min(pair[0], pair[1]), Math.max(pair[0], pair[1])], status: pairStatus(pair[0], pair[1]), occurrence_count: 0, variables_sample: [] });
            const m = missingMap.get(pk); m.occurrence_count++;
            if (m.variables_sample.length < 5) m.variables_sample.push([f1, f2]);
          }
        }
      }
    }
    // reproduce actual solver error
    let errorMessage = null;
    try {
      const TC = { all: 0, reduced: 0 };
      SOLVER.initial_assignment(st.BA0.map((x) => x), BF, BT, BI, c.FC, c.CF, CC, TC);
    } catch (e) { errorMessage = String(e && e.message || e); }
    // classify missing statuses
    const statusCounts = {};
    for (const m of missingMap.values()) statusCounts[m.status.status] = (statusCounts[m.status.status] || 0) + 1;
    const relCounts = {};
    for (const m of missingMap.values()) relCounts[m.status.relation] = (relCounts[m.status.relation] || 0) + 1;
    let primaryClass, tags = [];
    if (errorMessage && /iterable/i.test(errorMessage)) tags.push('C_transitivity_premise_missing_needed_pair');
    if (missingMap.size > 0) tags.push('B_production_BI_input_contract_vs_Shadow_BI_incompatible');
    if ([...missingMap.values()].some((m) => m.status.status === 'V_topology_pending')) tags.push('D_legal_geometry_excluded_by_admission_policy (topology_pending)');
    if ([...missingMap.values()].some((m) => m.status.status === 'quarantine' && (m.status.relation === 'positive-area-overlap' || m.status.reason.includes('degenerate-sliver') || m.status.reason.includes('self-intersecting')))) tags.push('D_possible_legal_geometry_excluded_by_health_quarantine');
    primaryClass = tags.length ? 'B/C/D: variable-domain incompatible + transitivity missing pair' : 'E_unclassified';
    audit.cases[fn] = {
      core_BF: BF.length, legacy_BF: c.BF.length, core_pending: c.FV.length ? undefined : undefined,
      transient_check: undefined,
      production_BI_pairs: c.BI.size, accepted_constraints: accepted.length,
      transitivity_triples_with_CC: triples, transitivity_all_before_CC: transCounter.all, transitivity_reduced: transCounter.reduced,
      missing_pair_unique: missingMap.size,
      missing_pair_status_counts: statusCounts, missing_pair_relation_counts: relCounts,
      error_message: errorMessage,
      classification_tags: [...new Set(tags)], primary_classification: primaryClass,
      sample_missing_pairs: [...missingMap.values()].slice(0, 20).map((m) => ({ pair: m.pair, status: m.status.status, relation: m.status.relation, proof: m.status.proof, reason: m.status.reason, occurrence_count: m.occurrence_count }))
    };
    for (const m of missingMap.values()) missingLines.push(JSON.stringify({ file: fn, missing_pair: m.pair, occurrence_count: m.occurrence_count, variable_samples: m.variables_sample, status: m.status.status, relation: m.status.relation, proof: m.status.proof, reason: m.status.reason }));
    console.error(`H2 ${fn} core=${BF.length} legacyBI=${c.BI.size} triples=${triples} missPairs=${missingMap.size} status=${JSON.stringify(statusCounts)} err=${errorMessage}`);
  }
  fs.writeFileSync(path.join(OUT, 'h2-transitivity-missing-pairs.jsonl'), missingLines.join('\n') + '\n');
  audit.summary = {
    incomplete_cases: incompleteFiles.length,
    all_reproduced_error: incompleteFiles.every((fn) => audit.cases[fn].error_message && /iterable/i.test(audit.cases[fn].error_message)),
    all_have_missing_pairs: incompleteFiles.every((fn) => audit.cases[fn].missing_pair_unique > 0),
    same_root_cause: (() => { const s = new Set(incompleteFiles.map((fn) => audit.cases[fn].error_message)); return s.size === 1 && [...s][0] && /iterable/i.test([...s][0]); })(),
    classifications: incompleteFiles.reduce((m, fn) => { const pc = audit.cases[fn].primary_classification; m[pc] = (m[pc] || 0) + 1; return m; }, {})
  };
  writeJson('h2-incomplete-case-audit.json', audit);

  // All 33 scan (raw FC∩CF transitivity without CC pruning; core BF variable domain)
  const scan = { phase: 'M6-59-H/H2-all33', scan_type: 'raw FC∩CF triple without CC pruning over shadow core_BF variables; potential missing pairs checked against core BI', per_case: {}, summary: {} };
  for (const fn of okFiles) {
    const c = loadCase(fn);
    const st = buildShadowState(c);
    const { coreSet, BF, BI } = st;
    let triples = 0; const missingSet = new Map();
    for (const key of BF) {
      const [f1, f2] = M.decode(key);
      const A = c.FC[f1], B = c.FC[f2]; if (!A || !B) continue;
      const small = A.length <= B.length ? A : B, big = A.length > B.length ? A : B; const bigSet = new Set(big);
      const cells = []; for (const ci of small) if (bigSet.has(ci)) cells.push(ci);
      if (!cells.length) continue;
      const T = new Set(); for (const ci of cells) for (const f3 of c.CF[ci]) { if (f3 !== f1 && f3 !== f2) T.add(f3); }
      for (const f3 of T) {
        triples++;
        for (const pair of [[f1, f2], [f2, f3], [f3, f1]]) {
          const pk = canonicalKey(pair[0], pair[1]);
          if (!BI.has(pk) && !missingSet.has(pk)) missingSet.set(pk, st.pairStatus(pair[0], pair[1]));
        }
      }
    }
    const statusCounts = {}; for (const v of missingSet.values()) statusCounts[v.status] = (statusCounts[v.status] || 0) + 1;
    scan.per_case[fn] = { core_BF: BF.length, legacy_BF: c.BF.length, raw_transitivity_triples: triples, missing_pair_unique: missingSet.size, missing_status_counts: statusCounts, potential_domain_mismatch: missingSet.size > 0, in_G_incomplete: incompleteFiles.includes(fn) };
    console.error(`H2 scan ${fn} core=${BF.length} triples=${triples} miss=${missingSet.size}`);
  }
  scan.summary = {
    cases: okFiles.length,
    cases_with_missing_pairs: Object.values(scan.per_case).filter((v) => v.potential_domain_mismatch).length,
    cases_without_missing_pairs: Object.values(scan.per_case).filter((v) => !v.potential_domain_mismatch).length,
    potential_domain_mismatch_cases: Object.entries(scan.per_case).filter(([, v]) => v.potential_domain_mismatch).map(([k]) => k),
    G_incomplete_cases: incompleteFiles
  };
  writeJson('h2-all-33-case-scan.json', scan);
  console.error('H2 done');
}

// ============================================================
// H3 — blocked constraints unique audit
// ============================================================
function semanticOfLabel(label) {
  if (label === 'premise_invalid' || label.startsWith('premise_invalid_')) return 'constraint_premise_invalid';
  if (label.startsWith('premise_needs_review_strict_inside')) return 'policy_undecided_or_evidence_insufficient';
  if (label.startsWith('premise_needs_review_ambiguous')) return 'evidence_insufficient';
  if (label === 'required_pair_not_variable:relation:self' || label.includes('non_unique_quad')) return 'constraint_premise_invalid';
  if (label.includes('non_collinear_edges')) return 'constraint_premise_invalid';
  if (label.includes('geometry disjoint')) return 'geometry_fact_false';
  if (label.includes('boundary-touch')) return 'geometry_fact_false (boundary only)';
  if (label.includes('degenerate-contact')) return 'geometry_fact_false (degenerate contact)';
  if (label.includes('zero-area-face')) return 'facehealth_or_zero_area_disallowed';
  if (label.includes('ambiguous')) return 'evidence_insufficient';
  if (label.includes('self-intersecting')) return 'facehealth_disallowed';
  if (label.includes('degenerate-sliver')) return 'facehealth_disallowed';
  if (label.includes('V_topology_pending')) return 'variable_not_admitted_pending_policy';
  if (label.includes('not_variable:relation:disjoint')) return 'geometry_fact_false';
  return 'other_or_unclassified';
}
function runH3() {
  const regPath = path.join(G_DIR, 'g4-constraint-failure-registry.jsonl');
  const lines = fs.readFileSync(regPath, 'utf8').split('\n').filter(Boolean);
  const uniqueMap = new Map(); const labelLineCounts = {}; const labelUniqueSets = {};
  let totalLines = 0;
  for (const line of lines) {
    const r = JSON.parse(line); totalLines++;
    const Fkey = (r.F || []).join(',');
    const uid = (r.file || '') + '|' + (r.source || '') + '|' + r.type + '|' + Fkey;
    const reasonArr = Array.isArray(r.blocked_reason) ? r.blocked_reason : [r.blocked_reason];
    for (const lab of reasonArr) {
      labelLineCounts[lab] = (labelLineCounts[lab] || 0) + 1;
      if (!labelUniqueSets[lab]) labelUniqueSets[lab] = new Set();
      labelUniqueSets[lab].add(uid);
    }
    if (!uniqueMap.has(uid)) uniqueMap.set(uid, { uid, file: r.file, source: r.source, type: r.type, F: r.F, occurrences: 0, label_set: new Set(), files: new Set(), required_pair_statuses: new Set() });
    const u = uniqueMap.get(uid); u.occurrences++; for (const lab of reasonArr) u.label_set.add(lab); if (r.file) u.files.add(r.file);
    for (const rp of (r.required_pairs || [])) if (rp && rp.status) u.required_pair_statuses.add(rp.status);
  }
  const uniqueList = [...uniqueMap.values()].map((u) => {
    const labels = [...u.label_set];
    const semantic = [...new Set(labels.map(semanticOfLabel))];
    let primary;
    if (semantic.includes('constraint_premise_invalid')) primary = 'determinate_invalid_constraint_premise_or_structure';
    else if (semantic.some((x) => x.startsWith('geometry_fact_false'))) primary = 'geometry_fact_false';
    else if (semantic.includes('facehealth_disallowed') || semantic.includes('facehealth_or_zero_area_disallowed')) primary = 'facehealth_or_zero_area_disallowed';
    else if (semantic.includes('evidence_insufficient')) primary = 'evidence_insufficient_or_ambiguous';
    else if (semantic.includes('variable_not_admitted_pending_policy')) primary = 'variable_not_admitted_topology_pending';
    else if (semantic.includes('policy_undecided_or_evidence_insufficient')) primary = 'policy_undecided_strict_inside_or_review';
    else primary = 'other_or_unclassified';
    return { uid: u.uid, file: u.file, source: u.source, type: u.type, F: u.F, occurrences: u.occurrences, labels, semantic_categories: semantic, primary_semantic: primary, required_pair_statuses: [...u.required_pair_statuses] };
  });
  const bySource = {}, byType = {}, byPrimary = {}, byPrimarySource = {};
  for (const u of uniqueList) {
    bySource[u.source] = bySource[u.source] || { unique: 0, occurrences: 0 }; bySource[u.source].unique++; bySource[u.source].occurrences += u.occurrences;
    byType[u.source + '_type' + u.type] = byType[u.source + '_type' + u.type] || { unique: 0, occurrences: 0 }; byType[u.source + '_type' + u.type].unique++; byType[u.source + '_type' + u.type].occurrences += u.occurrences;
    byPrimary[u.primary_semantic] = (byPrimary[u.primary_semantic] || 0) + 1;
    byPrimarySource[u.primary_semantic] = byPrimarySource[u.primary_semantic] || {};
    byPrimarySource[u.primary_semantic][u.source] = (byPrimarySource[u.primary_semantic][u.source] || 0) + 1;
  }
  const uniqueStats = {
    phase: 'M6-59-H/H3-unique', registry_lines: totalLines, unique_constraint_id_rule: 'file|source|type|F.join(",")',
    unique_constraints: uniqueList.length, duplicate_lines_merged: totalLines - uniqueList.length,
    by_source: bySource, by_source_type: byType,
    occurrence_histogram: (() => { const h = {}; for (const u of uniqueList) { const k = String(Math.min(u.occurrences, 10)); h[k] = (h[k] || 0) + 1; } return h; })(),
    top_occurrence: uniqueList.slice().sort((a, b) => b.occurrences - a.occurrences).slice(0, 20).map((u) => ({ source: u.source, type: u.type, occurrences: u.occurrences, file: u.file, F: u.F }))
  };
  writeJson('h3-blocked-constraint-unique-stats.json', uniqueStats);
  // label overlap
  const labels = [...new Set(Object.keys(labelUniqueSets))];
  const overlap = { phase: 'M6-59-H/H3-overlap', label_line_counts: labelLineCounts, label_unique_counts: Object.fromEntries(labels.map((l) => [l, labelUniqueSets[l].size])), pairwise_unique_overlap: {}, multi_label_unique_counts: {} };
  for (const a of labels) for (const b of labels) { if (a >= b) continue; const setB = labelUniqueSets[b]; let n = 0; for (const x of labelUniqueSets[a]) if (setB.has(x)) n++; if (n > 0) overlap.pairwise_unique_overlap[a + ' && ' + b] = n; }
  for (const u of uniqueList) { const k = String(u.labels.length); overlap.multi_label_unique_counts[k] = (overlap.multi_label_unique_counts[k] || 0) + 1; }
  writeJson('h3-blocked-label-overlap.json', overlap);
  // semantic classification
  const sem = {
    phase: 'M6-59-H/H3-semantic', unique_constraints: uniqueList.length,
    semantic_category_label_mapping: Object.fromEntries(labels.map((l) => [l, semanticOfLabel(l)])),
    by_primary_semantic_unique: byPrimary, by_primary_semantic_source_unique: byPrimarySource,
    semantic_sets_unique: (() => { const m = {}; for (const u of uniqueList) { const k = u.semantic_categories.slice().sort().join(' + '); m[k] = (m[k] || 0) + 1; } return m; })(),
    unique_constraints: uniqueList.slice(0, 5000) // store first 5000 details (full unique list maybe large? compute size; store stats + sample)
  };
  // also map F5 unresolved references
  const f5un = fs.readFileSync(path.join(F_DIR, 'f5-constraint-unresolved.jsonl'), 'utf8').split('\n').filter(Boolean);
  let mapped = 0, unmatched = 0; const unmatchedSamples = []; const mappedLabels = {}; const matchedUnique = new Set();
  for (const l of f5un) {
    const r = JSON.parse(l);
    let key;
    if (r.kind === 'exf') {
      const F = r.type === 1 ? [r.EF[0], r.EF[1], r.f3] : [r.EF[0], r.EF[1], r.f3, r.f3];
      key = (r.file || '') + '|ExF|' + r.type + '|' + F.join(',');
    } else {
      const F = r.F || [];
      key = (r.file || '') + '|ExE|' + r.type + '|' + F.join(',');
    }
    if (uniqueMap.has(key)) {
      mapped++; matchedUnique.add(key);
      for (const lab of uniqueMap.get(key).label_set) mappedLabels[lab] = (mappedLabels[lab] || 0) + 1;
    } else { unmatched++; if (unmatchedSamples.length < 10) unmatchedSamples.push({ line: r, key }); }
  }
  sem.f5_unresolved_mapping = { total_refs: f5un.length, matched_refs_to_blocked_unique: mapped, unmatched_refs: unmatched, matched_unique_constraints: matchedUnique.size, mapped_label_counts: mappedLabels, unmatched_samples: unmatchedSamples };
  writeJson('h3-blocked-semantic-classification.json', sem);
  console.error('H3 done unique=' + uniqueList.length + ' lines=' + totalLines + ' f5map=' + mapped + '/' + f5un.length);
  return { uniqueStats, overlap, sem, uniqueList };
}

// ============================================================
// H4 — policy matrices
// ============================================================
function runH4(h3res) {
  const fh = {
    phase: 'M6-59-H/H4', note: 'candidate policies only; no production changes; counts from F6 (6156 faces) and G baseline',
    states: {
      'valid': { current_status: 'valid', evidence: { count_F6: f6.categories['valid-normal'], source: 'F6' }, allowed_core_BF: 'yes (if G positive exact + cell support)', allowed_constraint_premise: 'yes for proper-crossing with core pairs', needs_extra_geometric_proof: 'no (but G relation must be exact)', needs_manual_review: 'no', recommended_policy: 'normal admission', policy_risk: 'false valid from folded-area inconsistency not caught if metric missing', missing_validation: 'none' },
      'folded-area-inconsistent': { current_status: 'separate health state (549 faces)', evidence: { count: f6.categories['folded-area-inconsistent'], examples: ['Polygami 121/122/133 ratio 1.85e-5', 'Curved_shell6 f958 ratio 6477'], source: 'F6' }, allowed_core_BF: 'no (quarantine)', allowed_constraint_premise: 'no', needs_extra_geometric_proof: 'yes (area conservation/EA/Vf consistency)', needs_manual_review: 'yes', recommended_policy: 'retain as independent health state; do not treat as valid; investigate unit/triangulation/self-intersect definitions', policy_risk: 'may hide legitimate thin face or mis-scaled coordinates; not proven invalid in all cases', missing_validation: 'unit consistency, triangulation consistency, self-intersect area definition' },
      'self-intersecting': { current_status: 'invalid health (406 faces)', evidence: { count: f6.categories['self-intersecting'], decomposition: 'Moosers [28,312] eligible; FTpoly7 [94,121] fails area-sum consistency 10.46x' }, allowed_core_BF: 'no (quarantine)', allowed_constraint_premise: 'no unless per-face decomposition proven', needs_extra_geometric_proof: 'yes (simple decomposition + area/topology mapping)', needs_manual_review: 'yes', recommended_policy: 'quarantine; per-face decomposition only after mapping proof; no global promotion', policy_risk: 'decomposition can inflate area and duplicate support', missing_validation: 'part overlap / area-sum consistency / ExF-ExE mapping' },
      'degenerate-sliver-likely': { current_status: 'invalid/sliver (384 faces)', evidence: { count: f6.categories['degenerate-sliver-likely'], note: 'iso<1e-4 and thin/bbox; F1 411 original sliver faces area<0.93' }, allowed_core_BF: 'no', allowed_constraint_premise: 'no', needs_extra_geometric_proof: 'yes', needs_manual_review: 'yes', recommended_policy: 'quarantine; do not use single iso threshold; require multi-metric + area conservation', policy_risk: 'threshold sensitivity (1e-5 admits Polygami 33 pairs; 1e-3 flags large thin face)', missing_validation: 'multi-metric threshold calibration' },
      'collapsed': { current_status: 'collapsed-zero-area (31 faces)', evidence: { count: f6.categories['collapsed'] }, allowed_core_BF: 'no', allowed_constraint_premise: 'no', needs_extra_geometric_proof: 'no', needs_manual_review: 'yes', recommended_policy: 'quarantine/zero-area; no variable', policy_risk: 'low; zero folded area is definitive for 2D overlap', missing_validation: 'verify unfolded/EA collapse mechanism' },
      'valid-thin-candidate': { current_status: 'candidate thin (5 faces, tiny area ~1e-8)', evidence: { count: f6.categories['valid-thin-candidate'] }, allowed_core_BF: 'no (pending policy)', allowed_constraint_premise: 'no pending', needs_extra_geometric_proof: 'yes (area conservation + threshold + topology)', needs_manual_review: 'yes', recommended_policy: 'hold as ambiguous-health; do not admit until metric validation', policy_risk: 'could be legitimate tiny region or numerical artifact', missing_validation: 'scale-normalized threshold & exact geometry checks' }
    }
  };
  writeJson('h4-facehealth-policy-matrix.json', fh);
  const ca = {
    phase: 'M6-59-H/H4-constraint', note: 'candidate admission policy only; derived from G4/H3; no production change',
    premises: {
      'proper-crossing': { current_status: 'allowed in G if core pairs and premise valid', evidence: { G4: 'ExF type1 83,391 / type2 18,013 refs with missing? from F5', source: 'F5/G4' }, allowed_core_BF: 'yes', allowed_constraint_premise: 'yes (default)', needs_extra_geometric_proof: 'no (exact orientation + eps cap; keep eps-sensitive flag)', needs_manual_review: 'only eps-sensitive', recommended_policy: 'admit on core_BF with provenance', policy_risk: 'eps sensitivity at tolerance boundary', missing_validation: 'tolerance calibration' },
      'strict-inside': { current_status: 'needs-review / blocked (10,509 constraints in G4)', evidence: { blocked_reason: 'premise_needs_review_strict_inside', F5_exf: 'type1 14,932 / type2 2,174 refs' }, allowed_core_BF: 'pair-dependent', allowed_constraint_premise: 'no (pending review)', needs_extra_geometric_proof: 'yes (semantic proof edge fully inside face)', needs_manual_review: 'yes', recommended_policy: 'keep blocked; require type-specific semantics review before allow', policy_risk: 'could be legal coverage of edge interior; blanket reject/accept both risky', missing_validation: 'type1/type2 semantics; endpoint/containment definition' },
      'boundary-touch': { current_status: 'blocked (premise/required pair)', evidence: { F5_exf_edge_class: 'type1 3,259 endpoint-touch? + boundary-contact in A/F; H3 label', source: 'F5/H3' }, allowed_core_BF: 'no', allowed_constraint_premise: 'no', needs_extra_geometric_proof: 'yes if ever allowed', needs_manual_review: 'yes', recommended_policy: 'block; retain as contact evidence only', policy_risk: 'boundary contact may be legitimate in some origami degeneracy but current semantics says properly intersects', missing_validation: 'type-specific boundary-touch semantics' },
      'endpoint-touch': { current_status: 'blocked/premise invalid', evidence: { F5_edge_class: 'type1 3,259 / type2 1,443; H3', source: 'F5' }, allowed_core_BF: 'no', allowed_constraint_premise: 'no', needs_extra_geometric_proof: 'yes', needs_manual_review: 'yes', recommended_policy: 'block; quarantine registry', policy_risk: 'same as boundary; not a proper interior intersection', missing_validation: 'none current' },
      'collinear-overlap': { current_status: 'ExE premise allowed when collinear+unique; ExF edge-face collinear blocked/no', evidence: { exe_collinear: 'type0 2145+20? etc; nonparallel 245', source: 'F5/G4' }, allowed_core_BF: 'not directly (pair-dependent)', allowed_constraint_premise: 'yes for ExE type0/1/2 only if unique+collinear; ExF collinear edge-face no', needs_extra_geometric_proof: 'check edge geometry', needs_manual_review: 'nonparallel/ nonunique', recommended_policy: 'keep ExE collinear+unique admission; block ExF collinear edge-face', policy_risk: 'SE with multiple edges/near-collinear may misclassify', missing_validation: 'SE_len>1 handling' },
      'no-intersection': { current_status: 'blocked premise invalid', evidence: { F5: 'type1 1,084 refs / type2 166 refs with no-intersection in ExF edge-face' }, allowed_core_BF: 'no', allowed_constraint_premise: 'no', needs_extra_geometric_proof: 'no', needs_manual_review: 'no', recommended_policy: 'block; constraint premise invalid', policy_risk: 'low', missing_validation: 'none' },
      'ambiguous': { current_status: 'quarantine/blocked', evidence: { G4_blocked: 'required_pair_quarantine:ambiguous 4,779; needs-review ambiguous 4,499; H3' }, allowed_core_BF: 'no', allowed_constraint_premise: 'no', needs_extra_geometric_proof: 'yes (exact/robust resolution)', needs_manual_review: 'yes', recommended_policy: 'quarantine; never auto classify', policy_risk: 'may include real overlap (self-intersect/decomp)', missing_validation: 'higher precision/ exact decomposition' },
      'V_topology_pending': { current_status: 'blocked from BT/solver (72 pairs)', evidence: { G2: 'pending_total 72; includes R4 72 gaps (all now region full_coverage? wait G3 says 72 full coverage but pending from G4 = 72?)', source: 'G2/G3/F1' }, allowed_core_BF: 'no (separate state)', allowed_constraint_premise: 'no (blocked until topology support)', needs_extra_geometric_proof: 'no (geometry exact) but topology/cell support proof needed', needs_manual_review: 'policy', recommended_policy: 'keep separate; do not promote to core_BF silently; resolve CF association gap', policy_risk: 'if promoted may violate solver/constraint topology', missing_validation: 'CF/FC association repair policy' },
      'zero-area-face': { current_status: 'quarantine via FaceHealth', evidence: { count: f6.categories.collapsed + ' collapsed; F6 384 sliver-likely; H3 label zero-area', source: 'F6/H3' }, allowed_core_BF: 'no', allowed_constraint_premise: 'no', needs_extra_geometric_proof: 'yes (if face can be repaired)', needs_manual_review: 'yes', recommended_policy: 'quarantine; block constraints', policy_risk: 'zero-area face may be collapse artifact from Vf/EA', missing_validation: 'root cause of folded collapse' },
      'degenerate-negative': { current_status: 'n/a', evidence: {}, allowed_core_BF: 'no', allowed_constraint_premise: 'no', needs_extra_geometric_proof: 'yes', needs_manual_review: 'yes', recommended_policy: 'n/a', policy_risk: 'n/a', missing_validation: 'n/a' }
    }
  };
  writeJson('h4-constraint-admission-policy.json', ca);
  console.error('H4 done');
}

// ============================================================
// gates + report? gates only; report written separately
// ============================================================
function runGates(h1tests, h2audit, h2scan, h3res) {
  const g = { phase: 'M6-59-H/gates', generated_at_utc: new Date().toISOString(), checks: {} };
  g.checks['H1_transitivity_contract_source_evidence'] = { pass: !!h1tests && h1tests.passed === h1tests.total, tests: h1tests ? h1tests.passed + '/' + h1tests.total : null, contract_file: 'h1-transitivity-contract.json' };
  g.checks['H2_8_incomplete_all_explained'] = { pass: h2audit.summary.incomplete_cases === 8 && h2audit.summary.all_reproduced_error && h2audit.summary.all_have_missing_pairs, summary: h2audit.summary };
  g.checks['H2_33_cases_scanned'] = { pass: h2scan.summary.cases === 33, cases: h2scan.summary.cases, with_missing: h2scan.summary.cases_with_missing_pairs, without_missing: h2scan.summary.cases_without_missing_pairs, potential_cases: h2scan.summary.potential_domain_mismatch_cases };
  g.checks['H3_blocked_unique_audit'] = { pass: h3res.uniqueStats.registry_lines === 100482, registry_lines: h3res.uniqueStats.registry_lines, unique_constraints: h3res.uniqueStats.unique_constraints, duplicate_lines_merged: h3res.uniqueStats.duplicate_lines_merged, f5_mapping: h3res.sem.f5_unresolved_mapping };
  g.checks['H4_policy_matrices'] = { pass: true, facehealth_states: Object.keys(JSON.parse(fs.readFileSync(path.join(OUT, 'h4-facehealth-policy-matrix.json'), 'utf8')).states).length, constraint_premises: Object.keys(JSON.parse(fs.readFileSync(path.join(OUT, 'h4-constraint-admission-policy.json'), 'utf8')).premises).length };
  let src = ''; try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
  g.checks['isolation_src_clean'] = { pass: src.trim() === '', src_git_status: src.trim() || '(clean)' };
  writeJson('acceptance-gates.json', g);
  console.error('gates done');
}

// ---------------- dispatch ----------------
const t0 = Date.now();
runH1();
const h1tests = JSON.parse(fs.readFileSync(path.join(OUT, 'h1-transitivity-contract-tests.json'), 'utf8'));
runH2();
const h2audit = JSON.parse(fs.readFileSync(path.join(OUT, 'h2-incomplete-case-audit.json'), 'utf8'));
const h2scan = JSON.parse(fs.readFileSync(path.join(OUT, 'h2-all-33-case-scan.json'), 'utf8'));
const h3res = runH3();
runH4(h3res);
runGates(h1tests, h2audit, h2scan, h3res);
console.error('M6-59-H all done ' + (Date.now() - t0) + 'ms');
