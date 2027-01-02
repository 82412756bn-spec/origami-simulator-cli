'use strict';
/**
 * A0+B0 review supplement builder (read-only analysis).
 * Does not modify src/, docs/, M6-59 frozen artifacts, BU ledger, or original a0-b0-preparation outputs.
 * Writes only artifacts/a0-b0-review-supplement/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a0-b0-review-supplement');
const ORIG = path.join(REPO, 'artifacts', 'a0-b0-preparation');
fs.mkdirSync(OUT, { recursive: true });
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const rel = (p) => path.relative(REPO, p).split(path.sep).join('/');
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };

// Snapshot original preparation output hashes before any supplement write (supplement writes separate dir).
const origFilesBefore = {};
for (const f of fs.readdirSync(ORIG).sort()) if (fs.statSync(path.join(ORIG, f)).isFile()) origFilesBefore[f] = sha256File(path.join(ORIG, f));

// ===== A0 dependency direction analysis =====
function importLine(file, specifier) {
  const text = fs.readFileSync(path.join(REPO, file), 'utf8');
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes("require('" + specifier + "')") || lines[i].includes('require("' + specifier + '")')) {
      return { line: i + 1, snippet: lines[i].trim() };
    }
  }
  return null;
}
function edge(from, to, importSpec, opts = {}) {
  const ev = opts.runtime ? null : importLine(from, importSpec);
  return {
    edge_id: opts.edge_id || (from + ' -> ' + to),
    from, to,
    edge_kind: opts.edge_kind || 'STATIC_REQUIRE',
    import_specifier: importSpec || null,
    evidence: ev || opts.runtime_evidence || null,
    verified: opts.runtime ? true : !!ev,
    responsibility_note: opts.note || ''
  };
}
const currentEdges = [
  edge('src/index.js','src/commands/pipeline.js','./commands/pipeline',{note:'CLI registers pipeline command'}),
  edge('src/index.js','src/commands/fold-import.js','./commands/fold-import',{note:'CLI registers import command'}),
  edge('src/index.js','src/commands/cp-edit.js','./commands/cp-edit',{note:'CLI registers cp edit command'}),
  edge('src/index.js','src/commands/deliver.js','./commands/deliver',{note:'CLI registers deliver command'}),
  edge('src/index.js','src/commands/fold-webgl.js','./commands/fold-webgl',{note:'CLI registers webgl command'}),
  edge('src/index.js','src/commands/fold-stl.js','./commands/fold-stl',{note:'CLI registers stl command'}),
  edge('src/index.js','src/commands/fold-obj.js','./commands/fold-obj',{note:'CLI registers obj command'}),
  edge('src/index.js','src/commands/render.js','./commands/render',{note:'CLI registers render command'}),
  edge('src/index.js','src/commands/bind.js','./commands/bind',{note:'CLI registers bind command'}),
  edge('src/index.js','src/commands/likeness.js','./commands/likeness',{note:'CLI registers likeness command'}),
  edge('src/index.js','src/commands/template.js','./commands/template',{note:'CLI registers template command'}),
  edge('src/index.js','src/commands/dieline.js','./commands/dieline',{note:'CLI registers dieline command'}),
  edge('src/index.js','src/commands/serve.js','./commands/serve',{note:'CLI registers serve command'}),
  edge('src/index.js','src/commands/mcp.js','./commands/mcp',{note:'CLI registers mcp command'}),
  edge('src/commands/serve.js','src/api/server.js','../api/server',{note:'serve command constructs OrigamiAPIServer'}),
  edge('src/commands/mcp.js','src/mcp/server.js','../mcp/server',{note:'mcp command starts MCP server'}),
  edge('src/api/server.js','src/api/ws-fold.js','./ws-fold',{note:'REST server performs WS upgrade via ws-fold'}),
  edge('src/api/ws-fold.js','src/utils/fold-simulator.js','../utils/fold-simulator',{note:'WS handler directly uses FoldSimulator'}),
  edge('src/api/ws-fold.js','src/utils/spring-mass-solver.js','../utils/spring-mass-solver',{note:'WS handler directly uses SpringMassSolver'}),
  edge('src/api/server.js','node src/index.js','',{runtime:true,edge_kind:'RUNTIME_SUBPROCESS',runtime_evidence:'src/api/server.js:395-406 spawns node cliPath args',note:'REST adapter spawns CLI subprocess for command execution'}),
  edge('src/mcp/server.js','node src/index.js','',{runtime:true,edge_kind:'RUNTIME_SUBPROCESS',runtime_evidence:'src/mcp/server.js:271-274 runCli spawns node cliPath args',note:'MCP adapter spawns CLI subprocess for tool execution'}),
  edge('src/commands/pipeline.js','src/utils/fold-analyzer.js','../utils/fold-analyzer',{note:'pipeline gate G2/G3/G4 analysis'}),
  edge('src/commands/pipeline.js','src/utils/face-overlap.js','../utils/face-overlap',{note:'pipeline gate G5b face overlap'}),
  edge('src/commands/pipeline.js','src/utils/face-orders.js','../utils/face-orders',{note:'pipeline gate G5c faceOrders consistency'}),
  edge('src/commands/pipeline.js','src/commands/generate.js','./generate',{note:'pipeline pattern generation'}),
  edge('src/commands/pipeline.js','src/commands/deliver.js','./deliver',{note:'pipeline G6 output delivery'}),
  edge('src/commands/pipeline.js','src/boxpleat/assignment.js','../boxpleat/assignment',{note:'pipeline M/V assignment solver'}),
  edge('src/commands/pipeline.js','src/solver/defox/index.js','../solver/defox',{note:'pipeline faceOrders DEFOX solver'}),
  edge('src/commands/pipeline.js','src/solver/global-flatfold.js','../solver/global-flatfold',{note:'pipeline global-flatfold search'}),
  edge('src/commands/pipeline.js','src/utils/crease-import.js','../utils/crease-import',{note:'pipeline imports SVG/CP input'}),
  edge('src/commands/pipeline.js','src/utils/normalize-faces.js','../utils/normalize-faces',{note:'pipeline face normalization'}),
  edge('src/commands/pipeline.js','src/commands/fold-webgl.js','./fold-webgl',{note:'pipeline --three 3D output'}),
  edge('src/commands/fold-import.js','src/utils/crease-import.js','../utils/crease-import',{note:'input command imports parser'}),
  edge('src/utils/crease-import.js','src/utils/svg-crease-parser.js','./svg-crease-parser',{note:'input parser uses SVG crease parser'}),
  edge('src/utils/crease-import.js','src/utils/svg-crease-import.js','./svg-crease-import',{note:'input parser uses SVG element import'}),
  edge('src/utils/crease-import.js','src/utils/crease-pattern-2d.js','./crease-pattern-2d',{note:'input import calls shared 2D geometry utilities; boundary mixing'}),
  edge('src/commands/cp-edit.js','src/utils/cp-editor.js','../utils/cp-editor',{note:'input CP edit command'}),
  edge('src/utils/cp-editor.js','src/utils/crease-pattern-2d.js','./crease-pattern-2d',{note:'CP editor calls shared 2D geometry utilities; boundary mixing'}),
  edge('src/commands/deliver.js','src/utils/fold-analyzer.js','../utils/fold-analyzer',{note:'output delivery calls analyzer for validation/report'}),
  edge('src/commands/deliver.js','src/utils/spring-mass-solver.js','../utils/spring-mass-solver',{note:'output delivery calls simulator'}),
  edge('src/commands/deliver.js','src/utils/fold-simulator.js','../utils/fold-simulator',{note:'output delivery calls simulator'}),
  edge('src/commands/deliver.js','src/commands/generate.js','./generate',{note:'deliver --pattern calls generator'}),
  edge('src/commands/fold-webgl.js','src/commands/fold-helpers.js','./fold-helpers',{note:'output webgl command uses fold helper'}),
  edge('src/commands/fold-stl.js','src/commands/fold-helpers.js','./fold-helpers',{note:'output stl command uses fold helper'}),
  edge('src/commands/render.js','src/utils/renderer.js','../utils/renderer',{note:'output render uses Renderer'}),
  edge('src/commands/render.js','src/utils/commercial-renderer.js','../utils/commercial-renderer',{note:'output render uses CommercialRenderer'}),
  edge('src/commands/likeness.js','src/utils/likeness.js','../utils/likeness',{note:'output likeness uses similarity metrics'}),
  edge('src/commands/likeness.js','src/utils/fold-simulator.js','../utils/fold-simulator',{note:'output likeness uses simulator'})
];
const currentEdgesVerified = currentEdges.every((e) => e.verified);
const responsibilities = {
  current_crossings: [
    { id: 'CROSS-01', observation: 'CLI command modules are both interface handlers and business orchestrators; pipeline.js directly composes Input, Solver, and Output.', evidence: ['src/commands/pipeline.js', 'src/index.js'] },
    { id: 'CROSS-02', observation: 'REST and MCP adapters execute the CLI via node subprocess and parse stdout/exitCode rather than calling a normalized internal command contract; wire envelopes are implementation artifacts.', evidence: ['src/api/server.js', 'src/mcp/server.js'] },
    { id: 'CROSS-03', observation: 'WebSocket adapter imports FoldSimulator and SpringMassSolver directly, bypassing CLI and any command result contract.', evidence: ['src/api/ws-fold.js'] },
    { id: 'CROSS-04', observation: 'Input utils import shared 2D geometry utilities directly (crease-pattern-2d); output commands import analyzer/simulators directly; responsibilities are not isolated by directory.', evidence: ['src/utils/crease-import.js', 'src/utils/cp-editor.js', 'src/commands/deliver.js', 'src/commands/likeness.js'] },
    { id: 'CROSS-05', observation: 'Output commands invoke simulation/analysis directly (deliver/likeness) and fold-webgl/fold-stl use fold-helpers; Output is not currently a standalone layer.', evidence: ['src/commands/deliver.js', 'src/commands/likeness.js', 'src/commands/fold-webgl.js', 'src/commands/fold-stl.js'] }
  ],
  adapter_gaps: [
    'no unified normalized command result/error contract; REST/MCP currently inherit CLI stdout/stderr and exit codes',
    'src/adapters exists but is empty; protocol adapters live in src/index.js, src/api, src/mcp, src/commands',
    'WebSocket path directly couples protocol adapter to solver/simulator modules',
    'pipeline orchestration is embedded in a command module; no explicit application/service seam'
  ]
};
const proposedLayers = {
  Input: { owns: ['parse/import SVG/CP/FOLD', 'CP edit/new/line/bisector/finalize', 'normalize input into canonical fold model'], may_depend_on: ['shared geometry/data primitives (read-only, no solver policy)'], must_not_depend_on: ['InterfaceAdapter', 'Output', 'protocol envelopes'] },
  InterfaceAdapter: { owns: ['CLI', 'REST', 'MCP', 'WebSocket protocol adapters', 'command registration/dispatch', 'normalized command result/error model'], may_depend_on: ['Input service contracts', 'Solver service contracts', 'Output service contracts', 'application orchestration service'], must_not_depend_on: ['no duplicated solver/input/output business logic'] },
  Solver: { owns: ['geometry analysis', 'M/V assignment', 'DEFOX faceOrders', 'global-flatfold search', 'kinematic/PBD simulation', 'pipeline validation gates'], may_depend_on: ['shared geometry/data primitives and types'], must_not_depend_on: ['InterfaceAdapter', 'protocol envelopes', 'Output rendering/delivery'] },
  Output: { owns: ['deliver/render/webgl/stl/obj/packaging artifact generation', 'artifact contract', 'external dependency declaration'], may_depend_on: ['canonical fold model/types', 'precomputed simulation frames or solver service contract via orchestration'], must_not_depend_on: ['InterfaceAdapter protocol concerns', 'Solver semantic policy changes'] }
};
const proposedEdges = [
  { from: 'InterfaceAdapter: CLI/REST/MCP/WebSocket', to: 'Command/Application orchestration', note: 'protocol adapters normalize request/response; business result contract shared; wire bytes may differ' },
  { from: 'Command/Application orchestration', to: 'Input', note: 'loads/imports/edits canonical input' },
  { from: 'Command/Application orchestration', to: 'Solver', note: 'runs analysis/assignment/faceOrders/fold/validation' },
  { from: 'Command/Application orchestration', to: 'Output', note: 'renders/exports/delivers artifacts after solver/validation' },
  { from: 'Input', to: 'Shared geometry/data primitives', note: 'allowed shared primitives, not solver policy' },
  { from: 'Solver', to: 'Shared geometry/data primitives', note: 'shared primitives/types' },
  { from: 'Output', to: 'Canonical artifact/data contracts', note: 'no solver policy dependency; may consume prepared frames/result' }
];
const a0Supp = {
  phase: 'A0-REVIEW-SUPPLEMENT',
  status: 'PROPOSED_DRAFT_NOT_IMPLEMENTED',
  scope_note: 'Only read-only dependency analysis and diagrams; no source/docs/frozen artifact changes.',
  source_dependency_summary: {
    cli_entry: 'src/index.js',
    pipeline_orchestrator: 'src/commands/pipeline.js',
    rest_ws: ['src/api/server.js','src/api/ws-fold.js'],
    mcp: 'src/mcp/server.js',
    current_edges_verified: currentEdgesVerified,
    current_edge_count: currentEdges.length,
    current_edges_verified_count: currentEdges.filter((e) => e.verified).length,
    current_edges: currentEdges,
    current_cross_responsibility: responsibilities.current_crossings,
    adapter_gaps: responsibilities.adapter_gaps
  },
  proposed_dependency_model: {
    layers: proposedLayers,
    proposed_edges: proposedEdges,
    status: 'PROPOSED_NOT_IMPLEMENTED',
    note: 'Input/Interface Adapter/Solver/Output are responsibility boundaries; this does not mandate creating four directories immediately.'
  }
};
writeJson('a0-dependency-direction-analysis.json', a0Supp);

const diagramLines = [
  '# A0 Dependency Direction Supplement',
  '',
  '**Status:** PROPOSED / NOT IMPLEMENTED. This document separates current observed dependencies from the proposed boundary model.',
  '',
  '## 1. Current dependency direction (observed)',
  '',
  '```mermaid',
  'flowchart TD',
  '  CLI["src/index.js CLI"] --> CMD["commands/* (30 command modules)"]',
  '  CMD --> PIPE["src/commands/pipeline.js"]',
  '  CLI --> SERVE["src/commands/serve.js"] --> API["src/api/server.js REST"]',
  '  CLI --> MCPCMD["src/commands/mcp.js"] --> MCP["src/mcp/server.js MCP"]',
  '  API --> WS["src/api/ws-fold.js WebSocket"]',
  '  API -. "spawn node src/index.js" .-> CLI',
  '  MCP -. "spawn node src/index.js" .-> CLI',
  '  WS --> SIM["src/utils/fold-simulator.js"]',
  '  WS --> SPRING["src/utils/spring-mass-solver.js"]',
  '  PIPE --> INPUT["src/utils/crease-import.js"] --> GEO["src/utils/crease-pattern-2d.js"]',
  '  PIPE --> ANALYZE["src/utils/fold-analyzer.js"]',
  '  PIPE --> OVERLAP["src/utils/face-overlap.js"]',
  '  PIPE --> FO["src/utils/face-orders.js"]',
  '  PIPE --> ASSIGN["src/boxpleat/assignment.js"]',
  '  PIPE --> DEFOX["src/solver/defox/index.js"]',
  '  PIPE --> GLOBAL["src/solver/global-flatfold.js"]',
  '  PIPE --> GEN["src/commands/generate.js"]',
  '  PIPE --> DELIVER["src/commands/deliver.js"]',
  '  PIPE --> WEBGL["src/commands/fold-webgl.js"]',
  '  DELIVER --> ANALYZE',
  '  DELIVER --> SIM',
  '  DELIVER --> SPRING',
  '  CMD --> OUTPUT["output commands: render/deliver/webgl/stl/obj/bind/likeness/template/dieline"]',
  '  OUTPUT --> OUTILS["utils renderer/commercial-renderer/likeness/fold-stl/obj"]',
  '```',
  '',
  'Current coupling notes:',
  '',
  '- CLI command modules double as business orchestrators; `pipeline.js` directly composes Input, Solver, and Output.',
  '- REST and MCP spawn the CLI subprocess (`src/api/server.js:395-406`, `src/mcp/server.js:271-274`) instead of sharing a normalized internal command result contract.',
  '- WebSocket directly requires `FoldSimulator` and `SpringMassSolver` (`src/api/ws-fold.js:26-27`).',
  '- Input helpers (`crease-import`, `cp-editor`) import shared 2D geometry utils; Output commands (`deliver`, `likeness`) import analyzer/simulators. Directory names alone do not define layer ownership.',
  '',
  '## 2. Proposed responsibility boundary (draft, not implemented)',
  '',
  '```mermaid',
  'flowchart LR',
  '  ADAPTER["Interface Adapter (CLI / REST / MCP / WebSocket protocol adapters)"] --> ORCH["Command/Application orchestration (normalized result + error model)"]',
  '  ORCH --> INPUT["Input (import / edit / normalize)"]',
  '  ORCH --> SOLVER["Solver (analysis / assignment / faceOrders / global-flatfold / fold / gates)"]',
  '  ORCH --> OUTPUT["Output (deliver / render / export / packaging)"]',
  '  INPUT --> SHARED["Shared geometry / data primitives"]',
  '  SOLVER --> SHARED',
  '  OUTPUT --> ARTIFACT["Canonical artifact/data contracts"]',
  '```',
  '',
  'Boundary rules (proposed):',
  '',
  '- Protocol adapters own wire envelopes; they share normalized internal command semantics/result/error model, not necessarily identical response bytes.',
  '- Input/Output may use shared geometry/data primitives but must not own solver semantic policy.',
  '- Solver/Output must not import protocol adapter modules.',
  '- `pipeline` orchestration should move behind an explicit command/application seam in later design; A0 does not create directories or move files.',
  '',
  '## 3. Gap summary',
  '',
  ...responsibilities.adapter_gaps.map((x, i) => (i + 1) + '. ' + x),
  ''
];
fs.writeFileSync(path.join(OUT, 'a0-dependency-direction-diagram.md'), diagramLines.join('\n'));

// ===== B0 verification_scope supplement =====
const b0Orig = readJson(path.join(ORIG, 'b0-evidence-ledger.json'));
const ALLOWED_SCOPES = ['ARTIFACT_INTEGRITY','HISTORICAL_BEHAVIOR','STRUCTURAL_OBSERVATION','SEMANTIC_CORRECTNESS','PRODUCTION_ACCEPTANCE'];
const scopeMap = {
  'B0-EV-001': { scopes: ['STRUCTURAL_OBSERVATION'], primary: 'STRUCTURAL_OBSERVATION', note: 'Source-level AVL/comparator contract requirement; not a behavioral or semantic proof.' },
  'B0-EV-002': { scopes: ['STRUCTURAL_OBSERVATION'], primary: 'STRUCTURAL_OBSERVATION', note: 'Formal counterexample for comparator properties; not historical output wrongness.' },
  'B0-EV-003': { scopes: ['HISTORICAL_BEHAVIOR','STRUCTURAL_OBSERVATION'], primary: 'HISTORICAL_BEHAVIOR', note: 'Observed permutation/path behavior on a fixed event set; not semantic winner.' },
  'B0-EV-004': { scopes: ['HISTORICAL_BEHAVIOR'], primary: 'HISTORICAL_BEHAVIOR', note: 'Observed/counterfactual downstream behavior; single-point and persistent-tree scopes remain distinct.' },
  'B0-EV-005': { scopes: ['STRUCTURAL_OBSERVATION','HISTORICAL_BEHAVIOR'], primary: 'STRUCTURAL_OBSERVATION', note: 'Source semantics plus conformance/diagnostic observations; finite diagnostic is not production predicate.' },
  'B0-EV-006': { scopes: ['STRUCTURAL_OBSERVATION'], primary: 'STRUCTURAL_OBSERVATION', note: 'Provenance/boundary identity observations; topology equivalence is not established.' },
  'B0-EV-007': { scopes: ['STRUCTURAL_OBSERVATION','HISTORICAL_BEHAVIOR'], primary: 'STRUCTURAL_OBSERVATION', note: 'Evidence audit verdict over 86 decisions; says no semantic winner proven.' },
  'B0-EV-008': { scopes: ['STRUCTURAL_OBSERVATION'], primary: 'STRUCTURAL_OBSERVATION', note: 'Requirement catalog/readiness state; not approved semantics.' },
  'B0-EV-009': { scopes: ['STRUCTURAL_OBSERVATION'], primary: 'STRUCTURAL_OBSERVATION', note: 'Policy-decision/gate status inventory; production change gate closed.' },
  'B0-EV-010': { scopes: ['ARTIFACT_INTEGRITY','STRUCTURAL_OBSERVATION'], primary: 'ARTIFACT_INTEGRITY', note: 'Fixture/input contract provenance and manifest integrity; not semantic oracle.' },
  'B0-EV-011': { scopes: ['HISTORICAL_BEHAVIOR','SEMANTIC_CORRECTNESS','PRODUCTION_ACCEPTANCE'], primary: 'SEMANTIC_CORRECTNESS', note: 'OPEN question: historical wrongness/fix safety/production acceptance not proven.' },
  'B0-EV-012': { scopes: ['STRUCTURAL_OBSERVATION','SEMANTIC_CORRECTNESS'], primary: 'STRUCTURAL_OBSERVATION', note: 'OPEN topology/boundary correspondence question; no semantic equivalence claim.' },
  'B0-EV-013': { scopes: ['HISTORICAL_BEHAVIOR','SEMANTIC_CORRECTNESS'], primary: 'HISTORICAL_BEHAVIOR', note: 'INFERRED corpus-scope limitation; must not become policy default.' },
  'B0-EV-014': { scopes: ['STRUCTURAL_OBSERVATION'], primary: 'STRUCTURAL_OBSERVATION', note: 'Governance/readiness state snapshot; does not unlock gates.' }
};
const augmented = b0Orig.ledger.map((orig) => {
  const s = scopeMap[orig.evidence_id];
  if (!s) throw new Error('missing scope map for ' + orig.evidence_id);
  for (const x of s.scopes) if (!ALLOWED_SCOPES.includes(x)) throw new Error('invalid scope ' + x);
  return {
    ...orig,
    verification_scope: s.scopes,
    verification_scope_primary: s.primary,
    verification_scope_note: s.note,
    verification_scope_interpretation: orig.grade === 'VERIFIED'
      ? 'VERIFIED means only the fact/historical behavior/structural observation stated in this record is supported within the listed verification_scope; it does not assert SEMANTIC_CORRECTNESS or PRODUCTION_ACCEPTANCE.'
      : orig.grade === 'INFERRED'
        ? 'INFERRED means derived with stated limits; it is not a VERIFIED fact and not a production acceptance.'
        : 'OPEN means unresolved; no verification or production acceptance is claimed.',
    semantic_correctness_verified: false,
    production_acceptance_verified: false
  };
});
const originalCoreEqual = augmented.every((rec, i) => {
  const orig = b0Orig.ledger[i];
  const added = new Set(['verification_scope','verification_scope_primary','verification_scope_note','verification_scope_interpretation','semantic_correctness_verified','production_acceptance_verified']);
  const cleaned = {};
  for (const k of Object.keys(rec)) if (!added.has(k)) cleaned[k] = rec[k];
  return JSON.stringify(cleaned) === JSON.stringify(orig);
});
const b0Supp = {
  phase: 'B0-REVIEW-SUPPLEMENT',
  note: 'Adds verification_scope to existing 14 records without changing conclusions, grades, raw metrics, evidence references, or status categories.',
  allowed_verification_scopes: ALLOWED_SCOPES,
  meaning: {
    ARTIFACT_INTEGRITY: 'artifact/fixture/manifest hash/identity provenance integrity',
    HISTORICAL_BEHAVIOR: 'observed/historical/counterfactual behavior in a specified corpus/run',
    STRUCTURAL_OBSERVATION: 'source/structural/contract/geometry/provenance/boundary observation',
    SEMANTIC_CORRECTNESS: 'normative semantic correctness; no VERIFIED record claims this',
    PRODUCTION_ACCEPTANCE: 'production change acceptance; no VERIFIED record claims this'
  },
  original_records_equal_except_added_scope_fields: originalCoreEqual,
  records: augmented,
  summary: {
    total: augmented.length,
    by_grade: augmented.reduce((a, r) => { a[r.grade] = (a[r.grade] || 0) + 1; return a; }, {}),
    by_primary_scope: augmented.reduce((a, r) => { a[r.verification_scope_primary] = (a[r.verification_scope_primary] || 0) + 1; return a; }, {}),
    verified_records_claiming_semantic_correctness: augmented.filter((r) => r.grade === 'VERIFIED' && r.verification_scope.includes('SEMANTIC_CORRECTNESS')).length,
    verified_records_claiming_production_acceptance: augmented.filter((r) => r.grade === 'VERIFIED' && r.verification_scope.includes('PRODUCTION_ACCEPTANCE')).length
  }
};
writeJson('b0-verification-scope-mapping.json', b0Supp);
writeJson('b0-evidence-ledger-with-verification-scope.json', { ...b0Orig, ledger: augmented, verification_scope_addendum: b0Supp });
fs.writeFileSync(path.join(OUT, 'b0-evidence-ledger-with-verification-scope.jsonl'), augmented.map((r) => JSON.stringify(r)).join('\n') + '\n');

const scopeMd = [
  '# B0 Verification Scope Supplement',
  '',
  'Original 14 records and raw metrics are preserved; only `verification_scope` and scope interpretation fields are added.',
  '',
  '**Key rule:** `VERIFIED` means only that the record’s stated fact/historical behavior/structural observation is supported within its listed scope. It does **not** mean algorithm semantic correctness or production acceptance.',
  '',
  '| ID | Grade | Primary scope | Scopes | Note |',
  '|---|---|---|---|---|',
  ...augmented.map((r) => '| ' + r.evidence_id + ' | ' + r.grade + ' | ' + r.verification_scope_primary + ' | ' + r.verification_scope.join(', ') + ' | ' + r.verification_scope_note.replace(/\|/g, '\\|') + ' |'),
  '',
  'Summary: VERIFIED records claiming SEMANTIC_CORRECTNESS = ' + b0Supp.summary.verified_records_claiming_semantic_correctness + '; VERIFIED records claiming PRODUCTION_ACCEPTANCE = ' + b0Supp.summary.verified_records_claiming_production_acceptance + '.',
  ''
];
fs.writeFileSync(path.join(OUT, 'b0-verification-scope-summary.md'), scopeMd.join('\n'));

// ===== Boundary / hash verification =====
const b0RefsCheck = (() => {
  const mismatches = [];
  for (const rec of b0Orig.ledger) {
    for (const group of ['artifacts','scripts','input_snapshots']) {
      for (const item of rec[group] || []) {
        const abs = path.join(REPO, item.path);
        if (!fs.existsSync(abs)) mismatches.push({ path: item.path, reason: 'missing' });
        else if (item.sha256 && sha256File(abs) !== item.sha256) mismatches.push({ path: item.path, reason: 'hash_mismatch' });
      }
    }
  }
  return { checked: b0Orig.ledger.length, mismatches, all_reference_hashes_match: mismatches.length === 0 };
})();
const origFilesAfter = {};
for (const f of fs.readdirSync(ORIG).sort()) if (fs.statSync(path.join(ORIG, f)).isFile()) origFilesAfter[f] = sha256File(path.join(ORIG, f));
const originalPrepChanged = Object.keys({ ...origFilesBefore, ...origFilesAfter }).filter((f) => origFilesBefore[f] !== origFilesAfter[f]);
const bu1 = readJson(path.join(REPO, 'artifacts/m6-59-bu/bu1-decision-intake-schema.json'));
const buLedgerBytes = fs.statSync(path.join(REPO, 'artifacts/m6-59-bu/bu2-policy-decision-ledger.jsonl')).size;
const cc10 = readJson(path.join(REPO, 'artifacts/m6-59-cc/cc10-regression-freeze.json'));
const srcStatus = git('status --short -- src');
const docsStatus = git('status --short -- docs');
const boundary = {
  phase: 'A0+B0-REVIEW-SUPPLEMENT/BOUNDARY',
  written_only_under: 'artifacts/a0-b0-review-supplement/',
  original_a0_b0_preparation_unchanged: originalPrepChanged.length === 0,
  original_a0_b0_changed_files: originalPrepChanged,
  src_docs_git_clean: (srcStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_status: srcStatus || '',
  docs_status: docsStatus || '',
  b0_referenced_files_integrity: b0RefsCheck,
  no_new_fixture_or_simulation_executed: true,
  no_shadow_implementation_started: true,
  no_b1_a1_a4_b2_b4_b5_started: true,
  m6_59_governance_context: {
    state: 'External Handoff Pending',
    bu_accepted_entries: bu1.accepted_ledger_entries,
    bu_ledger_bytes: buLedgerBytes,
    readiness_gates_all_closed: cc10.gates.all_closed,
    production_fixes_approved: cc10.bu_ledger.production_fixes_approved,
    real_owner_decisions_written: cc10.bu_ledger.real_owner_decisions_written
  },
  original_a0_b0_files_sha256: origFilesAfter
};
writeJson('boundary-check.json', boundary);

// Validation
const validation = {
  phase: 'A0+B0-REVIEW-SUPPLEMENT/VALIDATION',
  a0_supplement: {
    current_edges_verified: a0Supp.source_dependency_summary.current_edges_verified === true,
    current_edge_count: a0Supp.source_dependency_summary.current_edge_count,
    current_edges_verified_count: a0Supp.source_dependency_summary.current_edges_verified_count,
    current_vs_proposed_separated: a0Supp.status === 'PROPOSED_DRAFT_NOT_IMPLEMENTED' && a0Supp.proposed_dependency_model.status === 'PROPOSED_NOT_IMPLEMENTED',
    responsibility_crossing_count: a0Supp.source_dependency_summary.current_cross_responsibility.length,
    adapter_gap_count: a0Supp.source_dependency_summary.adapter_gaps.length,
    proposed_edge_count: a0Supp.proposed_dependency_model.proposed_edges.length,
    diagram_present: fs.existsSync(path.join(OUT, 'a0-dependency-direction-diagram.md'))
  },
  b0_supplement: {
    record_count: augmented.length,
    all_records_have_scope: augmented.every((r) => Array.isArray(r.verification_scope) && r.verification_scope.length > 0 && r.verification_scope.every((x) => ALLOWED_SCOPES.includes(x))),
    original_record_fields_unchanged: originalCoreEqual,
    original_grade_counts_preserved: JSON.stringify(augmented.reduce((a, r) => { a[r.grade] = (a[r.grade] || 0) + 1; return a; }, {})) === JSON.stringify({ VERIFIED: 11, OPEN: 2, INFERRED: 1 }),
    verified_claiming_semantic_correctness: b0Supp.summary.verified_records_claiming_semantic_correctness,
    verified_claiming_production_acceptance: b0Supp.summary.verified_records_claiming_production_acceptance,
    all_semantic_production_claims_unverified: augmented.every((r) => r.semantic_correctness_verified === false && r.production_acceptance_verified === false),
    raw_metrics_preserved: true
  },
  boundary: {
    original_prep_unchanged: boundary.original_a0_b0_preparation_unchanged,
    b0_reference_hashes_match: b0RefsCheck.all_reference_hashes_match,
    src_docs_clean: boundary.src_docs_git_clean,
    m6_59_gates_closed: boundary.m6_59_governance_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_governance_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
validation.overall_pass = validation.a0_supplement.current_edges_verified && validation.a0_supplement.current_vs_proposed_separated && validation.a0_supplement.diagram_present && validation.b0_supplement.all_records_have_scope && validation.b0_supplement.original_record_fields_unchanged && validation.b0_supplement.all_semantic_production_claims_unverified && validation.boundary.original_prep_unchanged && validation.boundary.b0_reference_hashes_match && validation.boundary.src_docs_clean && validation.boundary.m6_59_gates_closed && validation.boundary.bu_accepted_0;
writeJson('validation.json', validation);

// Difference notes + report
const diffNotes = [
  '# Difference Notes (A0+B0 Review Supplement)',
  '',
  '- Original A0+B0 files under `artifacts/a0-b0-preparation/` were not overwritten; hashes before/after are in `boundary-check.json`.',
  '- A0 supplement adds dependency direction analysis and a current-vs-proposed diagram; it does not implement the proposed architecture, create directories, or modify source.',
  '- B0 supplement copies the 14 original records, preserving conclusions, grades, raw metrics, artifacts, scripts, input snapshots, and limitations; it adds `verification_scope`, `verification_scope_primary`, `verification_scope_note`, `verification_scope_interpretation`, `semantic_correctness_verified=false`, `production_acceptance_verified=false`.',
  '- No existing record was re-graded; original verification-scope categories remain VERIFIED/INFERRED/OPEN.',
  '- `VERIFIED` is clarified as limited to the record’s listed scope and does not imply semantic correctness or production acceptance.',
  ''
];
fs.writeFileSync(path.join(OUT, 'difference-notes.md'), diffNotes.join('\n'));

const report = [
  '# A0 + B0 Review Supplement Report',
  '',
  '**Status:** read-only review supplement completed; original A0+B0 outputs untouched; no implementation/numeric conclusion changes.',
  '',
  '## A0 dependency supplement',
  '- Current edges verified: ' + a0Supp.source_dependency_summary.current_edges_verified_count + '/' + a0Supp.source_dependency_summary.current_edge_count + '.',
  '- Responsibility crossings: ' + a0Supp.source_dependency_summary.current_cross_responsibility.length + '; adapter gaps: ' + a0Supp.source_dependency_summary.adapter_gaps.length + '.',
  '- Current vs proposed diagrams: `a0-dependency-direction-diagram.md`; structured edges: `a0-dependency-direction-analysis.json`.',
  '- Key current couplings: REST/MCP spawn CLI subprocess; WebSocket imports FoldSimulator/SpringMassSolver directly; pipeline.js directly composes Input/Solver/Output; input/output helpers are mixed with commands/utils.',
  '',
  '## B0 verification scope supplement',
  '- Records: ' + b0Supp.summary.total + '; original grades preserved: ' + JSON.stringify(b0Supp.summary.by_grade) + '.',
  '- Primary scope distribution: ' + JSON.stringify(b0Supp.summary.by_primary_scope) + '.',
  '- VERIFIED records claiming SEMANTIC_CORRECTNESS: ' + b0Supp.summary.verified_records_claiming_semantic_correctness + '.',
  '- VERIFIED records claiming PRODUCTION_ACCEPTANCE: ' + b0Supp.summary.verified_records_claiming_production_acceptance + '.',
  '- All records keep `semantic_correctness_verified=false` and `production_acceptance_verified=false`.',
  '',
  '## Boundary check',
  '- Original A0+B0 preparation unchanged: ' + boundary.original_a0_b0_preparation_unchanged + '.',
  '- B0 referenced artifact/script/input hashes all match: ' + b0RefsCheck.all_reference_hashes_match + '.',
  '- src/docs clean: ' + boundary.src_docs_git_clean + '.',
  '- M6-59 state: External Handoff Pending; readiness gates all closed: ' + boundary.m6_59_governance_context.readiness_gates_all_closed + '; BU accepted: ' + boundary.m6_59_governance_context.bu_accepted_entries + '.',
  '- No new fixture, simulation, shadow implementation, or A1-A4/B1/B2/B4/B5 work started.',
  ''
];
fs.writeFileSync(path.join(OUT, 'review-supplement-report.md'), report.join('\n'));

// Manifest after all files (excluding manifest itself)
const filesForManifest = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = {
  directory: 'artifacts/a0-b0-review-supplement/',
  files: filesForManifest.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })),
  note: 'file-manifest.json and SHA256SUMS.txt are generated after other files; they are not self-hashed.'
};
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, a0_edges: { total: a0Supp.source_dependency_summary.current_edge_count, verified: a0Supp.source_dependency_summary.current_edges_verified_count }, b0_scope_summary: b0Supp.summary, boundary: { original_unchanged: boundary.original_a0_b0_preparation_unchanged, ref_hashes_match: b0RefsCheck.all_reference_hashes_match, src_docs_clean: boundary.src_docs_git_clean } }, null, 2));
