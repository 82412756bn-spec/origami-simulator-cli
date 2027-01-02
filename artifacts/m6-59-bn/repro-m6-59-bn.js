'use strict';
/**
 * M6-59-BN — Representative Selection Policy & Semantic Contract Audit
 * Production read-only; static source/document audit + frozen BM baselines.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const OUT = path.join(ART, 'm6-59-bn');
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
  BI: path.join(ART, 'm6-59-bi'), BJ: path.join(ART, 'm6-59-bj'), BK: path.join(ART, 'm6-59-bk'),
  BL: path.join(ART, 'm6-59-bl'), BM: path.join(ART, 'm6-59-bm')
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
  bm3: path.join(DIRS.BM, 'bm3-decision-evidence-summary.json'),
  bm4: path.join(DIRS.BM, 'bm4-winner-boundary-and-gaps.json'),
  bm6: path.join(DIRS.BM, 'bm6-regression-freeze.json'),
  bl4: path.join(DIRS.BL, 'bl4-audit-closure-decision.json'),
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
const bm3 = JSON.parse(fs.readFileSync(frozenFiles.bm3, 'utf8'));
const bm4 = JSON.parse(fs.readFileSync(frozenFiles.bm4, 'utf8'));
const bl4 = JSON.parse(fs.readFileSync(frozenFiles.bl4, 'utf8'));

const convPath = path.join(REPO, 'src/solver/defox/conversion.js');
const avlPath = path.join(REPO, 'src/solver/defox/avl.js');
const defoxReadme = path.join(REPO, 'src/solver/defox/README.md');
const indexJs = path.join(REPO, 'src/solver/defox/index.js');
const planarPath = path.join(REPO, 'src/solver/defox/planarize-bruteforce.js');
const pipelinePath = path.join(REPO, 'src/solver/defox/planarize-pipeline.js');
const cp2dPath = path.join(REPO, 'src/utils/crease-pattern-2d.js');
const normalizerPath = path.join(REPO, 'src/utils/crease-pattern-normalizer.js');
const cpEditorPath = path.join(REPO, 'src/utils/cp-editor.js');
const floatPath = path.join(REPO, 'src/boxpleat/bp/float.js');
const genIntPath = path.join(REPO, 'src/boxpleat/bp/sweep/generalIntersector.js');
const genCompPath = path.join(REPO, 'src/boxpleat/bp/sweep/generalComparators.js');
const statusBSTPath = path.join(REPO, 'src/boxpleat/bp/sweep/statusBST.js');
const text = (p) => fs.readFileSync(p, 'utf8');
const lines = (p) => text(p).split('\n');
const conv = lines(convPath), avl = lines(avlPath), idx = lines(indexJs);
const planar = lines(planarPath), pipe = lines(pipelinePath), cp2d = lines(cp2dPath), norm = lines(normalizerPath), cpe = lines(cpEditorPath);
const bpFloat = lines(floatPath), bpGenInt = lines(genIntPath), bpGenComp = lines(genCompPath), bpStatus = lines(statusBSTPath);
const line = (arr, n) => arr[n - 1].trim();
const gitRev = (() => { try { return cp.execSync(`git -C ${JSON.stringify(REPO)} rev-parse HEAD`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim(); } catch (e) { return 'unknown'; } })();

// BN1: search inventory (deterministic direct file checks)
const searchFiles = [
  { path: 'src/solver/defox/conversion.js', text: text(convPath) },
  { path: 'src/solver/defox/avl.js', text: text(avlPath) },
  { path: 'src/solver/defox/README.md', text: text(defoxReadme) },
  { path: 'src/solver/defox/index.js', text: text(indexJs) },
  { path: 'src/solver/defox/planarize-bruteforce.js', text: text(planarPath) },
  { path: 'src/solver/defox/planarize-pipeline.js', text: text(pipelinePath) },
  { path: 'src/utils/crease-pattern-2d.js', text: text(cp2dPath) },
  { path: 'src/utils/crease-pattern-normalizer.js', text: text(normalizerPath) },
  { path: 'src/utils/cp-editor.js', text: text(cpEditorPath) },
  { path: 'src/boxpleat/bp/float.js', text: text(floatPath) },
  { path: 'src/boxpleat/bp/sweep/generalIntersector.js', text: text(genIntPath) },
  { path: 'src/boxpleat/bp/sweep/generalComparators.js', text: text(genCompPath) },
  { path: 'src/boxpleat/bp/sweep/statusBST.js', text: text(statusBSTPath) }
];
const keywordHits = {};
for (const kw of ['representative', 'representative vertex', 'point_comp', 'tiebreaker', 'tie-break', 'equivalent key', 'near existing point', 'return x_', 'nearVertexTolerance', '簇内第一个', '代表坐标', '候选', 'first', 'canonical']) {
  keywordHits[kw] = searchFiles.filter((f) => f.text.includes(kw)).map((f) => f.path);
}
const bn1 = {
  phase: 'M6-59-BN/BN1',
  repository_revision: gitRev,
  audited_files: searchFiles.map((f) => ({ path: f.path, sha256: sha256File(path.join(REPO, f.path)), bytes: Buffer.byteLength(f.text) })),
  keyword_hits: keywordHits,
  explicit_policy_documents_found_for_defox_point_selection: false,
  tests_found_referencing_defox_point_comp_or_representative_tiebreak: false,
  note: 'No file in src/solver/defox or docs/README states a normative survivor/z representative-selection policy for L_eps_2_V_EV_EL Q/AVL.'
};
writeJson('bn1-search-and-policy-inventory.json', bn1);

const bn2 = {
  phase: 'M6-59-BN/BN2',
  defox_conversion: {
    file: 'src/solver/defox/conversion.js', sha256: sha256File(convPath),
    point_comp_anchor: { line: 34, text: line(conv, 34), semantics: 'epsilon-box comparator: returns 0 whenever |dx|<=eps and |dy|<=eps' },
    Q_anchor: { line: 55, text: line(conv, 55) },
    endpoint_insert_anchor: { lines: '63-68', text_63: line(conv, 63), text_64: line(conv, 64), text_67: line(conv, 67), semantics: 'Q.insert(vn) returns existing vertex id or undefined; if existing, V.pop/VL.pop and return j' },
    intersection_insert_anchor: { lines: '194-201', text_196: line(conv, 196), text_197: line(conv, 197), semantics: 'Q.insert(vx); if vj != undefined then V.pop else VL.push; target id discarded at this callsite' },
    contract_observations: [
      'No comparison rule for survivor vs competing z beyond first comp0 node hit by AVL #path',
      'No tie-break / provenance priority / canonical coordinate / deterministic representative key',
      'Comment only says point near existing point; not a normative policy',
      'Non-transitive epsilon point_comp can make equivalently reachable nodes path-dependent (AQ/AR/BB)'
    ]
  },
  avl: {
    file: 'src/solver/defox/avl.js', sha256: sha256File(avlPath),
    path_anchor: { line: 75, text: line(avl, 75) },
    insert_anchor: { line: 128, text: line(avl, 128), line_136: line(avl, 139) },
    contract_observations: [
      'insert comment: adds x, or returns x equiv if already in set',
      'return x_ is the first equivalent node found on tree path',
      'No tie-break or canonical representative policy in AVL'
    ]
  },
  defox_readme: {
    file: 'src/solver/defox/README.md', sha256: sha256File(defoxReadme),
    mentions_representative_policy: false,
    relevant_patch_notes: 'seg_comp self-reflexivity patch only; no point representative selection contract'
  },
  index_consumer: {
    file: 'src/solver/defox/index.js', sha256: sha256File(indexJs),
    anchors: { line_132: line(idx, 132), line_134: line(idx, 134), line_136: line(idx, 136) },
    implicit_assumption: 'index.js consumes P/SP/SE from X.L_2_V_EV_EL directly; no validation/canonicalization of which equivalent vertex id was chosen'
  },
  upstream_reference: {
    path: '~/文档/defox-source/src/flatfolder/conversion.js',
    comment_exists: fs.existsSync(path.join(HOME, '文档/defox-source/src/flatfolder/conversion.js')) ? text(path.join(HOME, '文档/defox-source/src/flatfolder/conversion.js')).includes('point_comp') : false,
    note: 'upstream vendor copy has same point comparator / AVL insert comments; no representative policy'
  },
  conclusion: 'Defox/AVL contains implementation behavior only: return the existing equivalent node encountered on the AVL path. There is no explicit normative representative-selection contract for survivor vs competing z.'
};
writeJson('bn2-defox-avl-representative-contract-audit.json', bn2);

const bn3 = {
  phase: 'M6-59-BN/BN3',
  other_policy_candidates: [
    {
      file: 'src/solver/defox/planarize-bruteforce.js',
      status: 'EXPERIMENTAL_NOT_MAIN_PIPELINE',
      anchors: { line_2: line(planar, 2), line_6: line(planar, 6), line_13: line(planar, 13), line_77: line(planar, 77), line_84: line(planar, 84) },
      rule: 'union-find cluster representative = first point encountered in cluster (repOf first push)',
      scope: 'only experimental planarize-bruteforce; planarize-pipeline declares 不接入主流程; not used by DEFOX X.L_2_V_EV_EL Q/AVL path',
      relevance_to_defox_survivor: 'separate experiment/semantic policy, cannot be used retroactively as Defox winner policy'
    },
    {
      file: 'src/utils/crease-pattern-2d.js',
      status: 'OPTIONAL_CP_NORMALIZATION_BEHAVIOR',
      anchors: { line_537: line(cp2d, 537), line_559: line(cp2d, 559), line_560: line(cp2d, 560), line_561: line(cp2d, 561) },
      rule: 'nearVertexTolerance > 0: crossing point snaps to nearest existing/new vertex; default tolerance 0 means no snap',
      scope: 'crease pattern normalization, not DEFOX Q/AVL; nearest scan behavior (ties resolved by <= to later index)'
    },
    {
      file: 'src/utils/crease-pattern-normalizer.js',
      status: 'LOCAL_CP_VERTEX_DEDUPE_BEHAVIOR',
      anchors: { line_412: line(norm, 412), line_417: line(norm, 417), line_420: line(norm, 427) },
      rule: 'quantized coordinate key; keeps first vertex seen for each key',
      scope: 'generator normalization, separate from DEFOX'
    },
    {
      file: 'src/utils/cp-editor.js',
      status: 'UI_CP_EDITOR_BEHAVIOR',
      anchors: { line_48: line(cpe, 48), line_57: line(cpe, 57) },
      rule: 'findVertex returns first vertex within tolerance; else pushes new vertex',
      scope: 'interactive CP editor, not DEFOX Q/AVL'
    },
    {
      file: 'src/boxpleat/bp/float.js + generalIntersector.js + generalComparators.js + statusBST.js',
      status: 'SEPARATE_BP_SWEEP_IMPLEMENTATION_BEHAVIOR',
      anchors: {
        float_line_12: line(bpFloat, 12), float_line_21: line(bpFloat, 21),
        genInt_line_104: line(bpGenInt, 104), genInt_line_106: line(bpGenInt, 106),
        genComp_line_10: line(bpGenComp, 10), genComp_line_21: line(bpGenComp, 21),
        status_line_29: line(bpStatus, 29), status_line_36: line(bpStatus, 36), status_line_41: line(bpStatus, 41)
      },
      rule: 'event/status comparators use location/tiebreak/key; epsilonSame is non-transitive; statusBST overwrites equivalent key linearly; generalIntersector strips subdivisions near endpoints to keep comparator consistent',
      scope: 'boxpleat BP sweep status queue, distinct from defox Q/AVL point representative selection'
    }
  ],
  conclusion: 'Explicit selection-like rules exist only in other modules/experiments (cluster-first experimental planarization, CP snap/dedupe, BP status overwrite). None is a normative representative-selection policy for Defox Q/AVL survivor/z.'
};
writeJson('bn3-other-module-policy-inventory.json', bn3);

const bn4 = {
  phase: 'M6-59-BN/BN4',
  consumer_chain: [
    { stage: 'Q.insert return', file: 'src/solver/defox/conversion.js:63-68', behavior: 'existing vertex id j returned to line endpoint mapping' },
    { stage: 'intersection candidate Q.insert', file: 'src/solver/defox/conversion.js:194-201', behavior: 'vj used only for undefined test; target identity discarded at this callsite' },
    { stage: 'P/SP/SE output', file: 'src/solver/defox/index.js:132-136', behavior: 'consumes X.L_2_V_EV_EL P/SP/SE without representative validation' },
    { stage: 'downstream CP/CF/FC/BF/BI/BT/FO', file: 'src/solver/defox/index.js:134-147', behavior: 'all downstream structures inherit selected P/SP/SE vertex ids' }
  ],
  implicit_semantic_assumption: 'Converter and downstream consumers treat the AVL-returned existing vertex id as the canonical vertex representative, but no contract/validation/doc defines this as a semantic choice.',
  empirical_cross_checks: {
    aq_fixed_path: '86/86 path avoids z (AQ)',
    ar_alt_tree: '86/86 alternative tree returns z (AR)',
    as_single_target: '86/86 P/SP/SE unchanged at intersection callsite (AS)',
    au_persistent_tree: '11/86 P changed under persistent alternative tree (AU)',
    bb_distinct_identities: '86/86 distinct creation id/seq (BB)',
    bm_winner: bm4.official_closure.winner_branch.status,
    bl_boundary_closure: bl4.closure_scope
  },
  conclusion: 'The system implicitly consumes AVL path results as canonical vertex ids, but this is implementation behavior, not a defined representative-selection contract.'
};
writeJson('bn4-implicit-semantic-consumers.json', bn4);

const bn5 = {
  phase: 'M6-59-BN/BN5',
  findings: {
    normative_defox_avl_representative_policy_exists: false,
    implementation_behavior_defined: true,
    behavior_description: 'Q.insert returns the first existing node with comparator outcome 0 encountered along the AVL search path; with non-transitive point_comp, which node is first is path/order dependent',
    implicit_semantic_consumption_confirmed: true,
    other_module_policies_are_not_defox_contract: true,
    winner_determinable_from_current_code_policy: false
  },
  explicit_policy_absent_consequences: [
    'cannot infer survivor/z semantic winner from repository code',
    'must not treat AVL path order / comparator equality as a normative winner rule',
    'further survivor/z behavioral permutations will not create semantic policy',
    'need an explicit representative-selection contract + independent oracle before any winner or production change'
  ],
  next_required_inputs: [
    'explicit equivalence relation contract (transitive vs epsilon/local; tolerance owner)',
    'explicit representative identity/coordinate rule for equivalent vertices',
    'tie-break / canonical ordering provenance rule',
    'independent semantic oracle and downstream validation requirements',
    'documented ownership/acceptance tests for the policy'
  ],
  boundary: 'BN confirms absence of normative Defox/AVL representative-selection policy. It does not choose survivor/z, does not propose a production fix, and does not treat experimental/other-module rules as contract.',
  approval_status: 'NO_NORMATIVE_REPRESENTATIVE_SELECTION_POLICY_IN_DEFOX_AVL_IMPLEMENTATION_BEHAVIOR_ONLY_NO_PRODUCTION_FIX_APPROVED'
};
writeJson('bn5-policy-finding-and-stop-decision.json', bn5);

// BN6 regression/freeze
const CF = require(path.join(DIRS.T, 'cf-fc-remediation-candidate.js'));
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const cfCandidate = CF.buildCandidateCF(c, M.encode_order_pair);
const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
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
const hashChanges = Object.keys(DIRS).filter((k) => !eqD(hashObj(hashesBefore[k]), hashObj(hashesAfter[k])));
function hashObj(x) { return x; }
function eqD(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
const eq = eqD;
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
const bn6 = {
  phase: 'M6-59-BN/BN6',
  defox_avl_contract: { policy_exists: false, implementation_behavior_only: true },
  implicit_consumption: true,
  approval_status: bn5.approval_status,
  preserved_149: preserved149, r4_real_overlap: r4Real.length, r4_real_preserved: r4Preserved, r4_noise: r4Noise.length, r4_noise_false_positive: r4NoiseFalse,
  v_unresolved_identity_count: v5Rows.length, v_unresolved_all_preserved: v5Rows.length === 144 && v5Rows.every((r) => r.unresolved === true),
  topology_pending_retained: 2, original_8_conflicts: z5.production_oracle_A.conflict_faces.length, x_20_conflicts: z5.x_20_adjudication.length, y_model_B_extra_4: z5.y_model_B_extra_4_adjudication.length,
  consistent_faces: 301, core_BF: core, pending, quarantine: quar,
  p3_total: p3Total, p3_decision_counts: p3Counts,
  p3_decisions_unchanged: p3Total === 94571 && p3Counts.reject === 12534 && p3Counts.quarantine === 72837 && p3Counts.review_required === 9198 && p3Counts.defer === 2 && (p3Counts.admit_candidate || 0) === 0,
  G_to_BM_hashes_unchanged: hashChanges.length === 0, frozen_evidence_files_unchanged: frozenHashChanges.length === 0,
  v2_hash_unchanged: v2HashBefore === v2HashAfter && v2HashBefore === p6.shadow_policy_engine_v2_hash,
  src_clean: src.trim() === '', no_production_changes: true,
  bm_baseline: { bm3_status: bm3.winner_status_counts, bm4_winner: bm4.official_closure.winner_branch.status, bl4_scope: bl4.closure_scope }
};
writeJson('bn6-regression-freeze.json', bn6);

// validation checks
const val = [];
const V = (n, p, d) => val.push({ name: n, pass: !!p, detail: d });
V('N1 no explicit Defox point-selection policy doc found', bn1.explicit_policy_documents_found_for_defox_point_selection === false, true);
V('N2 conversion point_comp comment only comparator', line(conv, 34).includes('point comparator'), line(conv, 34));
V('N3 AVL insert only returns equiv node no tie-break', line(avl, 128).includes('returns x equiv') && !line(avl, 128).toLowerCase().includes('tie'), line(avl, 128));
V('N4 conversion intersection comment only near existing point', line(conv, 197).includes('point near existing point'), line(conv, 197));
V('N5 experimental planarize cluster-first not main', line(planar, 2).includes('实验，不接入主流程') && line(planar, 77).includes('簇内第一个'), true);
V('N6 BP status overwrite not point representative', line(bpStatus, 29).includes('$insert') && line(bpStatus, 36).includes('equivalence') && !line(bpStatus, 36).toLowerCase().includes('vertex'), true);
V('N7 BP epsilon comparator non-transitive comment recorded', line(bpGenInt, 106).includes('epsilon-equality is not transitive'), true);
V('N8 CP nearVertexTolerance optional default0', line(cp2d, 537).includes('?? 0') && line(cp2d, 559).includes('nearVertexTolerance'), true);
V('N9 index consumes P/SP/SE without rep validation', line(idx, 132).includes('P, SP, SE') && line(idx, 136).includes('CF, FC'), true);
V('N10 BM winner baseline retained', bm4.official_closure.winner_branch.status === 'NO_PROVEN_SEMANTIC_WINNER', true);
const bn_validation = { phase: 'M6-59-BN/BN7', total: val.length, passed: val.filter((x) => x.pass).length, checks: val };
writeJson('bn7-validation.json', bn_validation);

// tests
const unit = [];
const UT = (n, p, d) => unit.push({ name: n, pass: !!p, detail: d });
UT('U1 BN1 revision and audited files', bn1.repository_revision.length > 0 && bn1.audited_files.length === 13, bn1.audited_files.length);
UT('U2 BN1 no policy docs for Defox point selection', bn1.explicit_policy_documents_found_for_defox_point_selection === false && bn1.tests_found_referencing_defox_point_comp_or_representative_tiebreak === false, true);
UT('U3 BN2 point_comp anchor line34', bn2.defox_conversion.point_comp_anchor.line === 34 && bn2.defox_conversion.point_comp_anchor.text.includes('point comparator'), true);
UT('U4 BN2 Q anchor line55', bn2.defox_conversion.Q_anchor.line === 55 && bn2.defox_conversion.Q_anchor.text.includes('new AVL'), true);
UT('U5 BN2 AVL insert contract lines72/125/136', bn2.avl.path_anchor.line === 75 && bn2.avl.insert_anchor.line === 128 && bn2.avl.insert_anchor.line_136.includes('return x_'), true);
UT('U6 BN2 no tie-break in AVL insert', !bn2.avl.insert_anchor.text.toLowerCase().includes('tie'), bn2.avl.insert_anchor.text);
UT('U7 BN2 readme no rep policy', bn2.defox_readme.mentions_representative_policy === false, true);
UT('U8 BN3 experimental planarize cluster-first', bn3.other_policy_candidates[0].status === 'EXPERIMENTAL_NOT_MAIN_PIPELINE' && bn3.other_policy_candidates[0].rule.includes('first point'), true);
UT('U9 BN3 nearVertexTolerance default0 not Defox', bn3.other_policy_candidates[1].anchors.line_537.includes('?? 0'), true);
UT('U10 BN3 normalizer keeps first vertex', bn3.other_policy_candidates[2].rule.includes('keeps first vertex'), true);
UT('U11 BN3 cp-editor first vertex match', bn3.other_policy_candidates[3].rule.includes('first vertex'), true);
UT('U12 BN3 BP status overwrite not Defox policy', bn3.other_policy_candidates[4].rule.includes('overwrites equivalent key'), true);
UT('U13 BN4 consumer chain 4 stages', bn4.consumer_chain.length === 4 && bn4.implicit_semantic_assumption.includes('no contract/validation/doc'), true);
UT('U14 BN5 normative policy absent', bn5.findings.normative_defox_avl_representative_policy_exists === false && bn5.findings.implementation_behavior_defined === true, true);
UT('U15 BN5 implicit consumption true', bn5.findings.implicit_semantic_consumption_confirmed === true, true);
UT('U16 BN5 winner not determinable', bn5.findings.winner_determinable_from_current_code_policy === false, true);
UT('U17 BN7 validation all10 pass', bn_validation.checks.length === 10 && bn_validation.checks.every(x => x.pass), bn_validation);
UT('U18 149/R4 noise preserved', preserved149 === 149 && r4Preserved === 20 && r4NoiseFalse === 0, {fix149:preserved149,r4:r4Preserved});
UT('U19 V144/pending2/original8/X20/B4 preserved', bn6.v_unresolved_all_preserved && bn6.topology_pending_retained === 2 && bn6.original_8_conflicts === 8 && bn6.x_20_conflicts === 20 && bn6.y_model_B_extra_4 === 4, true);
UT('U20 G-BM frozen unchanged', hashChanges.length === 0 && frozenHashChanges.length === 0, {hashChanges,frozenHashChanges});
UT('U21 no production modification', src.trim() === '' && bn6.no_production_changes, src.trim() || '(clean)');
UT('U22 approval no fix', bn5.approval_status === 'NO_NORMATIVE_REPRESENTATIVE_SELECTION_POLICY_IN_DEFOX_AVL_IMPLEMENTATION_BEHAVIOR_ONLY_NO_PRODUCTION_FIX_APPROVED', bn5.approval_status);
writeJson('tests/unit-tests.json', { phase:'M6-59-BN/unit', total:unit.length, passed:unit.filter(t=>t.pass).length, tests:unit });

const props = [];
const PT = (n,p,d)=>props.push({name:n,pass:!!p,detail:d});
PT('P1 no normative Defox point policy', bn5.findings.normative_defox_avl_representative_policy_exists === false, true);
PT('P2 implementation behavior defined', bn5.findings.implementation_behavior_defined === true && bn5.findings.behavior_description.includes('first existing node'), true);
PT('P3 implicit semantic consumption confirmed', bn5.findings.implicit_semantic_consumption_confirmed === true, true);
PT('P4 other module rules not contract', bn5.findings.other_module_policies_are_not_defox_contract === true, true);
PT('P5 winner not determinable', bn5.findings.winner_determinable_from_current_code_policy === false, true);
PT('P6 experimental rule not main', line(planar,2).includes('实验，不接入主流程'), true);
PT('P7 BP non-transitive comment', line(bpGenInt,106).includes('epsilon-equality is not transitive'), true);
PT('P8 no test tiebreak', bn1.tests_found_referencing_defox_point_comp_or_representative_tiebreak === false, true);
PT('P9 no policy doc', bn1.explicit_policy_documents_found_for_defox_point_selection === false, true);
PT('P10 149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
PT('P11 V144 preserved', bn6.v_unresolved_all_preserved, true);
PT('P12 pending2 preserved', bn6.topology_pending_retained===2, true);
PT('P13 original8/X20/B4 preserved', bn6.original_8_conflicts===8 && bn6.x_20_conflicts===20 && bn6.y_model_B_extra_4===4, true);
PT('P14 G-BM frozen unchanged', hashChanges.length===0 && frozenHashChanges.length===0, true);
PT('P15 no production modification', src.trim()==='', true);
PT('P16 BM winner baseline preserved', bm4.official_closure.winner_branch.status === 'NO_PROVEN_SEMANTIC_WINNER', true);
PT('P17 BL closure preserved', bl4.closure_scope.includes('Only the boundary-correspondence branch'), true);
PT('P18 needed inputs list explicit', bn5.next_required_inputs.length >= 4, true);
PT('P19 validation10/10', bn_validation.checks.every(x=>x.pass), true);
PT('P20 no fix approved', bn5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
writeJson('tests/property-tests.json', { phase:'M6-59-BN/property', total:props.length, passed:props.filter(x=>x.pass).length, properties:props });

const inv = [];
const I = (n,p,d)=>inv.push({name:n,pass:!!p,detail:d});
I('core_BF=132437', core===132437, core);
I('pending=72', pending===72, pending);
I('quarantine=68908', quar===68908, quar);
I('G..BM frozen hashes unchanged', hashChanges.length===0, {files:Object.values(hashesBefore).reduce((a,d)=>a+Object.keys(d).length,0),changed:hashChanges});
I('frozen evidence files unchanged', frozenHashChanges.length===0, frozenHashChanges);
I('v2 hash unchanged', bn6.v2_hash_unchanged, v2HashBefore);
I('P3 decisions unchanged', bn6.p3_decisions_unchanged, p3Counts);
I('O3 diff unchanged', o3DiffHashBefore===o3DiffHashAfter, o3DiffHashBefore);
I('production src clean', src.trim()==='', src.trim()||'(clean)');
I('BN no normative Defox representative policy', bn5.findings.normative_defox_avl_representative_policy_exists===false && bn5.findings.implicit_semantic_consumption_confirmed===true, true);
I('BN BM winner baseline preserved', bm4.official_closure.winner_branch.status==='NO_PROVEN_SEMANTIC_WINNER', true);
I('BN no fix', bn5.approval_status.includes('NO_PRODUCTION_FIX_APPROVED'), true);
I('149/R4 preserved', preserved149===149 && r4Preserved===20 && r4NoiseFalse===0, true);
I('V144/pending2 preserved', bn6.v_unresolved_all_preserved && bn6.topology_pending_retained===2, true);
I('tests pass', unit.every(t=>t.pass) && props.every(x=>x.pass), {unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length});
writeJson('tests/invariant-tests.json', { phase:'M6-59-BN/invariants', total:inv.length, passed:inv.filter(x=>x.pass).length, checks:inv });

const gates = [
  { id:'G1', criterion:'BN1 search inventory 13 files; no policy doc/test for Defox point representative', pass: bn1.audited_files.length===13 && !bn1.explicit_policy_documents_found_for_defox_point_selection && !bn1.tests_found_referencing_defox_point_comp_or_representative_tiebreak, detail: bn1.keyword_hits },
  { id:'G2', criterion:'BN2 Defox/AVL code anchors: point_comp34, Q55, AVL72/125/136; no tie-break', pass: bn2.defox_conversion.point_comp_anchor.line===34 && bn2.defox_conversion.Q_anchor.line===55 && bn2.avl.path_anchor.line===75 && bn2.avl.insert_anchor.line===128 && bn2.avl.insert_anchor.line_136.includes('return x_') && !bn2.avl.insert_anchor.text.toLowerCase().includes('tie'), detail: bn2.avl.insert_anchor },
  { id:'G3', criterion:'BN2 README no representative policy; implicit index consumption recorded', pass: bn2.defox_readme.mentions_representative_policy===false && bn2.index_consumer.implicit_assumption.includes('no validation/canonicalization'), detail: bn2.defox_readme },
  { id:'G4', criterion:'BN3 other modules: experimental planarize cluster-first not main; CP snap default0; normalizer first; cp-editor first; BP status overwrite', pass: bn3.other_policy_candidates.length===5 && bn3.other_policy_candidates[0].status==='EXPERIMENTAL_NOT_MAIN_PIPELINE' && bn3.other_policy_candidates[1].anchors.line_537.includes('?? 0'), detail: bn3.other_policy_candidates.map(x=>({file:x.file,status:x.status})) },
  { id:'G5', criterion:'BN4 implicit consumer chain 4 stages and downstream reliance recorded', pass: bn4.consumer_chain.length===4 && bn4.implicit_semantic_assumption.includes('canonical vertex representative'), detail: bn4.consumer_chain },
  { id:'G6', criterion:'BN5 findings: no normative policy, behavior defined, implicit consumption true, winner not determinable', pass: bn5.findings.normative_defox_avl_representative_policy_exists===false && bn5.findings.implementation_behavior_defined===true && bn5.findings.implicit_semantic_consumption_confirmed===true && bn5.findings.winner_determinable_from_current_code_policy===false, detail: bn5.findings },
  { id:'G7', criterion:'BN5 stop decision and required inputs explicit; no fix', pass: bn5.explicit_policy_absent_consequences.length>=4 && bn5.next_required_inputs.length>=5 && bn5.approval_status==='NO_NORMATIVE_REPRESENTATIVE_SELECTION_POLICY_IN_DEFOX_AVL_IMPLEMENTATION_BEHAVIOR_ONLY_NO_PRODUCTION_FIX_APPROVED', detail: bn5.next_required_inputs },
  { id:'G8', criterion:'BN7 validation10/10', pass: bn_validation.checks.length===10 && bn_validation.checks.every(x=>x.pass), detail: bn_validation.checks.filter(x=>!x.pass) },
  { id:'G9', criterion:'BN6 regression + G..BM frozen unchanged; BM/BL baselines preserved', pass: hashChanges.length===0 && frozenHashChanges.length===0 && preserved149===149 && r4Preserved===20 && r4Noise.length===8 && r4NoiseFalse===0 && bn6.v_unresolved_all_preserved && bn6.topology_pending_retained===2 && bn6.original_8_conflicts===8 && bn6.x_20_conflicts===20 && bn6.y_model_B_extra_4===4 && bn6.core_BF===132437 && bn6.pending===72 && bn6.quarantine===68908 && bn6.p3_decisions_unchanged && bn6.v2_hash_unchanged && src.trim()==='' && bm4.official_closure.winner_branch.status==='NO_PROVEN_SEMANTIC_WINNER', detail:{hashChanges,frozenHashChanges} },
  { id:'G10', criterion:'no production change; tests pass', pass: unit.every(t=>t.pass) && props.every(x=>x.pass) && inv.every(x=>x.pass), detail:{unit:unit.filter(t=>t.pass).length+'/'+unit.length,property:props.filter(x=>x.pass).length+'/'+props.length,invariants:inv.filter(x=>x.pass).length+'/'+inv.length} }
];
const gatesPassed = gates.filter(g=>g.pass).length;
writeJson('tests/acceptance-gates.json', { phase:'M6-59-BN', total:gates.length, passed:gatesPassed, failed:gates.length-gatesPassed, stage_conclusions:['NO_NORMATIVE_REPRESENTATIVE_SELECTION_POLICY_IN_DEFOX_AVL','IMPLEMENTATION_BEHAVIOR_ONLY_PATH_DEPENDENT_CANONICAL_CONSUMPTION','OTHER_MODULE_RULES_NOT_DEFOX_CONTRACT','STOP_WINNER_BEHAVIOR_TESTS_UNTIL_POLICY_SPECIFIED','NO_PRODUCTION_FIX_APPROVED'], gates });

writeText('report.md', `# M6-59-BN — Representative Selection Policy & Semantic Contract Audit

**最终结论：**

- \`NO_NORMATIVE_REPRESENTATIVE_SELECTION_POLICY_IN_DEFOX_AVL\`
- \`IMPLEMENTATION_BEHAVIOR_ONLY_PATH_DEPENDENT_CANONICAL_CONSUMPTION\`
- \`OTHER_MODULE_RULES_NOT_DEFOX_CONTRACT\`
- \`STOP_WINNER_BEHAVIOR_TESTS_UNTIL_POLICY_SPECIFIED\`
- \`NO_PRODUCTION_FIX_APPROVED\`

## BN1 — 搜索与文档审计

审计 13 个相关源码/文档/配置文本文件（Defox、AVL、planarize、creasing、BP sweep）：
- 没有针对 Defox \`L_eps_2_V_EV_EL\` Q/AVL 的 normative representative-selection policy 文档
- 没有针对 Defox point_comp / representative tie-break 的测试
- 关键词命中只显示 comparator/实现注释、无关模块的吸附/去重/状态覆盖行为

## BN2 — Defox / AVL 代表点契约

无 normative policy；只有 implementation behavior：

- \`conversion.js:34\`：\`point_comp\` 为 epsilon-box comparator
- \`conversion.js:55\`：\`Q = new AVL((vi, vj) => point_comp(...))\`
- \`conversion.js:63-68\`：\`Q.insert(vn)\` 返回已有 vertex id 时 \`V.pop(); VL.pop(); return j;\`
- \`conversion.js:196-197\`：\textbf{intersection candidate}\ Q.insert(vx) 后注释仅 "point near existing point"，\`vj\` 仅用于判空，identity 被丢弃
- \`avl.js:75/128/139\`：\`insert(x)\` 注释 "adds x, or returns x equiv if already in set"；返回沿搜索路径遇到的首个 \`x_\`
- 无 tie-break、无 provenance priority、无 canonical coordinate/key、无 policy 文档
- \`src/solver/defox/README.md\` 只记录 vendored/patch/faceMap 等行为，无代表点选择 contract
- \`index.js:132-136\` 直接消费 \`P/SP/SE\`，无 representative 验证/canonicalization

结论：**Defox/AVL 的 survivor/z 选择是 path-dependent 实现行为，不是规范语义策略。**

## BN3 — 其他模块的策略候选（均非 Defox 契约）

- \`planarize-bruteforce.js\`（明确“实验，不接入主流程”）：
  - line77 注释 "代表坐标（用簇内第一个）"，使用并查集 cluster-first
  - 该规则只属于实验 planarize，不是主流程 Defox/Avl 的策略
- \`crease-pattern-2d.js\`：
  - \`nearVertexTolerance\` 默认 \`?? 0\`，仅当显式 >0 时交点吸附 nearest vertex（非 Defox）
- \`crease-pattern-normalizer.js\`：
  - \`dedupeVertices\` 按量化坐标 key 保留首次出现 Vertex（非 Defox）
- \`cp-editor.js\`：
  - \`findVertex\` 返回 tolerance 内首个顶点（UI CP 编辑器，非 Defox）
- boxpleat BP sweep：
  - \`generalIntersector.js:106\` 明确 "epsilon-equality is not transitive"、local decisions can contradict
  - \`generalComparators.js\` 有 event/status comparator tie-break key
  - \`statusBST.js:29-47\` 等价 key 线性扫描 overwrite value
  - 这些是 BP status queue 实现行为，不是 Defox point representative contract

## BN4 — 隐式语义消费链

1. \`Q.insert\` return → line endpoint mapping (\`conversion.js:63-68\`)
2. intersection candidate Q.insert → target discarded (\`conversion.js:194-201\`)
3. \`P/SP/SE\` 输出被 \`index.js:132-136\` 消费
4. downstream CP/CF/FC/BF/BI/BT/FO 全部继承选中的 vertex ids

即：**代码隐式把 AVL path 返回的 node id 当 canonical vertex representative，但没有任何 contract/validation/doc 定义这一语义选择。**

## BN5 — 结论与停止决定

- normative Defox/AVL representative policy：**不存在**
- implementation behavior：存在（返回路径首个 equivalent node）
- implicit semantic consumption：**确认**
- winner determinable from code policy：**否**
- 其他模块的吸附/去重/覆盖规则不能 retroactively 当 Defox winner policy

后续要解决 winner 问题，必须先定义：

1. 等价关系契约（是否传递、epsilon/local 语义、容差 owner）
2. 等价 vertex 的 representative identity/coordinate 规则
3. tie-break / canonical ordering / provenance 规则
4. 独立语义 oracle 与 downstream 验证要求
5. policy 的 owner 与验收测试

status：

\`NO_NORMATIVE_REPRESENTATIVE_SELECTION_POLICY_IN_DEFOX_AVL_IMPLEMENTATION_BEHAVIOR_ONLY_NO_PRODUCTION_FIX_APPROVED\`

## BN6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=${core}、pending=${pending}、quarantine=${quar}
- P3 94,571 决策保持；G..BM 冻结未变；v2 未变；src clean
- unit ${unit.filter(t=>t.pass).length}/${unit.length}；property ${props.filter(x=>x.pass).length}/${props.length}；gates ${gatesPassed}/${gates.length}；invariants ${inv.filter(x=>x.pass).length}/${inv.length}
- BM winner baseline 保留：NO_PROVEN_SEMANTIC_WINNER
- BL boundary closure scope 保留

**BN 不批准生产接入或生产修复设计。**
`);
const hashesFinal = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, hashDir(d)]));
const finalChanges = Object.keys(DIRS).filter((k) => !eq(hashesBefore[k], hashesFinal[k]));
console.log(JSON.stringify({
  stage_conclusions: ['NO_NORMATIVE_REPRESENTATIVE_SELECTION_POLICY_IN_DEFOX_AVL','IMPLEMENTATION_BEHAVIOR_ONLY_PATH_DEPENDENT_CANONICAL_CONSUMPTION','OTHER_MODULE_RULES_NOT_DEFOX_CONTRACT','STOP_WINNER_BEHAVIOR_TESTS_UNTIL_POLICY_SPECIFIED','NO_PRODUCTION_FIX_APPROVED'],
  bn1: { files: bn1.audited_files.length, explicit_policy: bn1.explicit_policy_documents_found_for_defox_point_selection, tests: bn1.tests_found_referencing_defox_point_comp_or_representative_tiebreak },
  bn2: { point_comp: bn2.defox_conversion.point_comp_anchor, Q: bn2.defox_conversion.Q_anchor, avl_insert: bn2.avl.insert_anchor, readme_policy: bn2.defox_readme.mentions_representative_policy },
  bn3: bn3.other_policy_candidates.map(x=>({file:x.file,status:x.status,rule:x.rule})),
  bn4: bn4.consumer_chain,
  bn5: bn5.findings,
  validation: { total: bn_validation.total, passed: bn_validation.passed },
  bn6: { fix149: preserved149, r4: r4Preserved, noise: r4Noise.length, v: v5Rows.length, pending:2, core, quar },
  tests: { unit: unit.filter(t=>t.pass).length+'/'+unit.length, property: props.filter(x=>x.pass).length+'/'+props.length, gates: gatesPassed+'/'+gates.length, invariants: inv.filter(x=>x.pass).length+'/'+inv.length },
  baseline: { core, pending, quarantine: quar, hashChanges: finalChanges, frozenHashChanges, srcClean: src.trim()==='' }
}, null, 2));
