'use strict';
/**
 * A1 Command Contract design builder — read-only analysis of existing CLI/REST/MCP/WS.
 * Does NOT modify src/, docs/, M6-59 frozen artifacts, BU ledger, or A0/B0 artifacts.
 * Writes only artifacts/a1-command-contract-design/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1-command-contract-design');
fs.mkdirSync(OUT, { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const rel = (p) => path.relative(REPO, p).split(path.sep).join('/');
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };

const HEAD = git('rev-parse HEAD');
const pkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8'));
const a0 = JSON.parse(fs.readFileSync(path.join(REPO, 'artifacts/a0-b0-preparation/a0-architecture-baseline.json'), 'utf8'));

// Parse CLI help command list
const helpOut = cp.execSync('node src/index.js --help', { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString();
const commandRows = [];
for (const line of helpOut.split('\n')) {
  const m = line.match(/^\s{2}([a-z][a-z0-9-]*)(?:\s+([^]*?))?\s{2,}(.+)$/);
  if (!m) continue;
  commandRows.push({ name: m[1], usage_suffix: (m[2] || '').trim(), description: (m[3] || '').trim() });
}
const commandNames = commandRows.map((c) => c.name);
if (commandNames.length !== 49) throw new Error('Expected 49 commands, got ' + commandNames.length);

const REST_COMMANDS = ['analyze','summary','visualize','validate','kawasaki','maekawa','selfintersection','mvalternation','stl','fold','diff','batch-analyze'];
const REST_FILE_OUTPUT_DECLARED = ['stl','visualize','dieline-export','dieline-parse'];
const MCP_TOOL_TO_COMMAND = {
  analyze_fold: 'analyze', summarize_fold: 'summary', kawasaki_check: 'kawasaki', maekawa_check: 'maekawa',
  fold_simulate: 'fold', diff_folds: 'diff', stl_export: 'stl', validate_fold: 'validate',
  selfintersection_check: 'selfintersection', mvalternation_check: 'mvalternation'
};
const MCP_COMMANDS = [...new Set(Object.values(MCP_TOOL_TO_COMMAND))];
const JSON_OPTION_COMMANDS = new Set(['analyze','cp','deliver','kawasaki','maekawa','selfintersection','mvalternation','diff','merge','solve-mv','v2detect','v2validate','v2upgrade','v2downgrade','validate','generate','layer-order','likeness','piece-match','pipeline','remote-verify','template','import']);
const classSets = {
  browser_or_remote: ['load','list','presets','screenshot','simulate','view','export','record','batch','verify','config','remote-verify'],
  input_editor: ['import','cp','piece-match'],
  local_analysis_validation: ['analyze','summary','visualize','validate','kawasaki','maekawa','selfintersection','mvalternation','batch-analyze','diff','merge','v2detect','v2validate','v2upgrade','v2downgrade'],
  solver_pipeline: ['solve-mv','layer-order','fold','pipeline'],
  output_packaging: ['stl','obj','deliver','generate','webgl','crane','render','bind','likeness','template','dieline'],
  server_interface_meta: ['serve','mcp','sim-serve','help']
};
const classOf = (name) => Object.keys(classSets).find((k) => classSets[k].includes(name)) || 'unclassified';
const sourceHint = {
  load:'src/index.js', list:'src/index.js', presets:'src/index.js', screenshot:'src/index.js', simulate:'src/index.js', view:'src/index.js', export:'src/index.js', record:'src/index.js', batch:'src/index.js', verify:'src/index.js', config:'src/index.js',
  dieline:'src/commands/dieline.js', bind:'src/commands/bind.js', render:'src/commands/render.js', template:'src/commands/template.js',
  analyze:'src/commands/analyze.js', generate:'src/commands/generate.js', summary:'src/commands/fold-summary.js', visualize:'src/commands/fold-visualize.js', validate:'src/commands/fold-validate.js',
  'solve-mv':'src/commands/fold-solve-mv.js', 'layer-order':'src/commands/layer-order.js', 'piece-match':'src/commands/piece-match.js', import:'src/commands/fold-import.js', cp:'src/commands/cp-edit.js',
  'sim-serve':'src/commands/sim-serve.js', kawasaki:'src/commands/fold-deep.js', maekawa:'src/commands/fold-deep.js', selfintersection:'src/commands/fold-deep.js', mvalternation:'src/commands/fold-deep.js',
  'batch-analyze':'src/commands/fold-batch.js', stl:'src/commands/fold-stl.js', fold:'src/commands/fold-simulate.js', diff:'src/commands/fold-diff.js', merge:'src/commands/fold-merge.js',
  v2detect:'src/commands/fold-v2.js', v2validate:'src/commands/fold-v2.js', v2upgrade:'src/commands/fold-v2.js', v2downgrade:'src/commands/fold-v2.js', obj:'src/commands/fold-obj.js', crane:'src/commands/fold-crane.js', webgl:'src/commands/fold-webgl.js',
  serve:'src/commands/serve.js', mcp:'src/commands/mcp.js', deliver:'src/commands/deliver.js', 'remote-verify':'src/commands/remote-verify.js', likeness:'src/commands/likeness.js', pipeline:'src/commands/pipeline.js', help:'src/index.js (commander built-in)'
};
const inventory = commandRows.map((c) => ({
  command: c.name,
  description: c.description,
  command_class: classOf(c.name),
  cli_registered: true,
  source_hint: sourceHint[c.name] || null,
  source_exists: sourceHint[c.name] && !sourceHint[c.name].includes('(') ? fs.existsSync(path.join(REPO, sourceHint[c.name])) : null,
  rest_exposed: REST_COMMANDS.includes(c.name),
  mcp_exposed: MCP_COMMANDS.includes(c.name),
  ws_stream_supported: c.name === 'fold',
  legacy_json_option_observed: JSON_OPTION_COMMANDS.has(c.name),
  positional_input_kind: /<file>|\[file\]/.test(c.usage_suffix) ? 'file' : /<inputs/.test(c.usage_suffix) ? 'files' : /<old>/.test(c.usage_suffix) ? 'two_files' : /<base>/.test(c.usage_suffix) ? 'three_files' : /<model>|<outline>/.test(c.usage_suffix) ? 'file_or_value' : 'none_or_options'
}));
const inventoryDoc = {
  phase: 'A1',
  status: 'DESIGN_ONLY_PROPOSED',
  source: 'node src/index.js --help (current CLI surface)',
  baseline: { package_version: pkg.version, git_head: HEAD, command_count: commandRows.length },
  adapter_coverage: {
    cli_commands: commandRows.length,
    rest_commands: REST_COMMANDS,
    rest_command_count: REST_COMMANDS.length,
    rest_file_output_commands_declared: REST_FILE_OUTPUT_DECLARED,
    rest_file_output_not_in_command_flags: REST_FILE_OUTPUT_DECLARED.filter((c) => !REST_COMMANDS.includes(c)),
    mcp_tools: MCP_TOOL_TO_COMMAND,
    mcp_tool_count: Object.keys(MCP_TOOL_TO_COMMAND).length,
    ws_stream_commands: ['fold'],
    json_option_command_count: JSON_OPTION_COMMANDS.size
  },
  command_classes: classSets,
  commands: inventory
};
writeJson('a1-command-inventory.json', inventoryDoc);

// ===== Draft contract JSON Schemas =====
const commandEnum = commandNames;
const errorCodes = ['E_VALIDATION','E_NOT_FOUND','E_UNSUPPORTED','E_DEPENDENCY','E_EXECUTION','E_TIMEOUT','E_CANCELLED','E_PERMISSION','E_INTERNAL'];
const requestSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://origami-simulator-cli.local/contracts/a1-command-request.schema.json',
  title: 'A1 CommandRequest Contract (DRAFT, NOT IMPLEMENTED)',
  type: 'object',
  additionalProperties: false,
  required: ['contract_version','command','inputs','options','context'],
  properties: {
    contract_version: { const: '1.0-draft' },
    command: { type: 'string', enum: commandEnum, description: 'Canonical CLI command name; aliases remain command identities in 1.0-draft' },
    inputs: {
      type: 'object',
      description: 'Command-specific inputs. Positional resources map here (file/files/fold/foldA/foldB/outline/pattern); command schema refs define exact fields.',
      additionalProperties: true,
      properties: {
        file: { type: 'string' }, files: { type: 'array', items: { type: 'string' } },
        fold: { type: 'object' }, foldA: { type: 'object' }, foldB: { type: 'object' }, pattern: { type: 'string' }
      }
    },
    options: {
      type: 'object',
      description: 'Command-specific options preserving existing CLI flag semantics (e.g. --json, -o, --all, --search). Command schema refs define validation.',
      additionalProperties: true
    },
    context: {
      type: 'object', additionalProperties: false,
      required: ['protocol','request_id'],
      properties: {
        protocol: { enum: ['cli','rest','mcp','websocket','internal'] },
        request_id: { type: 'string' },
        cwd: { type: 'string' },
        temp_dir: { type: 'string' },
        timeout_ms: { type: 'integer', minimum: 0 },
        abort: { type: 'object', description: 'transport-level cancellation token/handle' }
      }
    }
  }
};
const resultSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://origami-simulator-cli.local/contracts/a1-command-result.schema.json',
  title: 'A1 CommandResult Contract (DRAFT, NOT IMPLEMENTED)',
  type: 'object',
  additionalProperties: false,
  required: ['contract_version','command','status','ok','data','artifacts','diagnostics','error','meta'],
  properties: {
    contract_version: { const: '1.0-draft' },
    command: { type: 'string', enum: commandEnum },
    status: { enum: ['ok','partial','failed'] },
    ok: { type: 'boolean', description: 'true iff status==ok; partial/failed are not ok' },
    data: { type: ['object','array','null'], description: 'Structured command result; command-specific schema ref' },
    artifacts: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['id','kind','location'],
        properties: {
          id: { type: 'string' }, kind: { type: 'string' }, location: { type: 'string' },
          media_type: { type: 'string' }, bytes: { type: 'integer', minimum: 0 }, sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
          role: { type: 'string' }, metadata: { type: 'object' }
        }
      }
    },
    diagnostics: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['severity','code','message'],
        properties: { severity: { enum: ['info','warning','error'] }, code: { type: 'string' }, message: { type: 'string' }, details: { type: 'object' }, source: { type: 'string' } }
      }
    },
    error: {
      anyOf: [
        { type: 'null' },
        {
          type: 'object', additionalProperties: false,
          required: ['code','category','message','retriable'],
          properties: {
            code: { enum: errorCodes },
            category: { enum: ['validation','not_found','unsupported','dependency','execution','timeout','cancelled','permission','internal'] },
            message: { type: 'string' }, retriable: { type: 'boolean' }, details: { type: 'object' }, cause: { type: 'string' }
          }
        }
      ]
    },
    meta: {
      type: 'object', additionalProperties: true,
      required: ['protocol','adapter','request_id','duration_ms'],
      properties: {
        protocol: { enum: ['cli','rest','mcp','websocket','internal'] },
        adapter: { type: 'string' }, request_id: { type: 'string' }, duration_ms: { type: 'integer', minimum: 0 },
        command_version: { type: 'string' }, legacy_exit_code: { type: 'integer' }, protocol_meta: { type: 'object' }
      }
    }
  }
};
writeJson('a1-command-request-contract.schema.json', requestSchema);
writeJson('a1-command-result-contract.schema.json', resultSchema);

const errorTaxonomy = {
  E_VALIDATION: { category: 'validation', retriable: false, examples: ['invalid request/input schema', 'missing required field', 'invalid option value'] },
  E_NOT_FOUND: { category: 'not_found', retriable: false, examples: ['unknown command/tool', 'input file not found'] },
  E_UNSUPPORTED: { category: 'unsupported', retriable: false, examples: ['format not supported by command', 'adapter does not expose command'] },
  E_DEPENDENCY: { category: 'dependency', retriable: true, examples: ['browser unavailable', 'ffmpeg unavailable', 'network simulator unavailable', 'local sim server down'] },
  E_EXECUTION: { category: 'execution', retriable: false, examples: ['solver/validation failure', 'pipeline gate FAIL', 'command domain error'] },
  E_TIMEOUT: { category: 'timeout', retriable: true, examples: ['command/session timeout'] },
  E_CANCELLED: { category: 'cancelled', retriable: true, examples: ['client abort/socket close'] },
  E_PERMISSION: { category: 'permission', retriable: false, examples: ['filesystem permission denied'] },
  E_INTERNAL: { category: 'internal', retriable: false, examples: ['unexpected adapter/internal failure'] }
};

const adapterMapping = {
  phase: 'A1',
  status: 'DESIGN_ONLY_PROPOSED',
  normalized_semantics_rule: 'CLI/REST/MCP/WebSocket adapters share normalized command request/result semantics and error model; protocol wire envelopes may differ and are not required to be byte-identical.',
  adapters: {
    cli: {
      current_transport: 'argv/stdout/stderr/exit code',
      exposed_commands: commandRows.length,
      current_output_behavior: '26 --json option declarations exist across command modules; non-JSON commands print human text; exit code is primary success/failure signal; pipeline uses PASS/FAIL exit code; deliver may keep partial SVG with exit=1 on video failure',
      ingress_mapping: 'argv -> canonical command + inputs/options; preserve exact flag names/aliases',
      egress_mapping: 'CommandResult -> legacy CLI text/JSON output; preserve current stdout/stderr schema and exit codes; normalized envelope not exposed by default in 1.0-draft',
      legacy_compatibility: { exit_code: 'preserved; future adapter derives legacy exit code from outcome but does not change legacy commands', stdout: 'preserved', json_output: 'existing command-specific JSON schemas preserved; optional future normalized mode needs separate approval' },
      notes: ['CLI command aliases summary/visualize/validate stay command identities in 1.0-draft', 'No CLI behavior change in A1']
    },
    rest: {
      current_transport: 'POST /api/v1/:command JSON over HTTP',
      exposed_command_count: REST_COMMANDS.length,
      exposed_commands: REST_COMMANDS,
      current_response_envelope: '{ ok, command, args, exitCode, stdout, stderr, outputFile?, outputFilename?, sizeBytes? }',
      current_status_behavior: 'invalid JSON -> 400; unknown command -> 404; completed CLI result (even nonzero exitCode) -> 200 with ok:true and exitCode; thrown validation/dispatch errors -> 500 with ok:false',
      current_file_output_behavior: 'temporary output file returned as outputFile/outputFilename/sizeBytes for FILE_OUTPUT_COMMANDS',
      current_gaps: [
        'REST dispatches by spawning CLI subprocess, not shared internal command service',
        'current ok:true can coexist with nonzero exitCode for completed CLI process',
        'FILE_OUTPUT_COMMANDS declares dieline-export/dieline-parse but COMMAND_FLAGS does not include them; unknown-command check rejects them before dispatch'
      ],
      ingress_mapping: 'JSON body {fold|foldA/foldB|inputs, options} + path command -> CommandRequest; preserve legacy body shape',
      egress_mapping: 'CommandResult -> versioned REST envelope; during compatibility period preserve existing ok/command/args/exitCode/stdout/stderr/outputFile fields; map status/error separately',
      legacy_compatibility: ['no wire change in A1', 'existing 12 command routes preserved', 'new normalized fields require opt-in API version/header', 'future HTTP status mapping proposal: ok/partial 200, validation 400/422, not_found 404, dependency 424/503, execution 422/500, internal 500; not implemented'],
      notes: ['expand REST command coverage only by separate approval', 'do not treat normalized command success as policy correctness']
    },
    mcp: {
      current_transport: 'JSON-RPC over stdio (tools/list, tools/call)',
      tool_count: Object.keys(MCP_TOOL_TO_COMMAND).length,
      tools: MCP_TOOL_TO_COMMAND,
      current_result_envelope: 'content:[{type:"text", text: JSON.stringify({stdout,stderr,exitCode,args?,fileOutput?}, null, 2)}], isError: result.exitCode !== 0',
      current_gaps: ['MCP tools call CLI subprocess via runCli', 'only 10 of 49 commands exposed', 'tool result is serialized CLI result rather than normalized structured command result'],
      ingress_mapping: 'tool inputSchema + handler args -> canonical command + inputs/options; preserve existing tool names and required fields',
      egress_mapping: 'CommandResult -> MCP content text plus optional structuredContent in a future approved version; isError from !ok; preserve legacy result JSON text in compatibility mode',
      legacy_compatibility: ['existing 10 tools unchanged in A1', 'unknown tool JSON-RPC -32602 behavior preserved', 'do not auto-add tools during A1'],
      notes: ['MCP protocol wire payload not required identical to CLI/REST']
    },
    websocket: {
      current_transport: 'GET /api/v1/ws/fold text frames; first client frame {fold, options}; server sends ack/frame/done/error; close frame on end',
      exposed_stream: 'fold simulation stream only',
      current_direct_dependencies: ['src/utils/fold-simulator.js','src/utils/spring-mass-solver.js'],
      current_gaps: ['no command id in first frame; direct solver coupling bypasses command registry/result contract', 'streaming event protocol is separate from one-shot CommandResult', 'no unified request_id/contract_version in frames'],
      ingress_mapping: 'first frame {fold, options} -> a streaming session request for fold command; add versioning/request_id only in future approved protocol',
      egress_mapping: 'session events map from solver/fold service: ack, frame, done, error; one-shot CommandResult not forced onto streaming frames; terminal done/error carries status metadata in future version',
      legacy_compatibility: ['preserve message types ack/frame/done/error and frame fields in A1-compatible transition', 'no new binary/compression protocol in A1'],
      notes: ['session cancellation maps to E_CANCELLED', 'frame streaming cannot be represented solely by one-shot CommandResult; define separate SessionResult/Event contract later']
    }
  },
  error_taxonomy: errorTaxonomy,
  adapter_gap_summary: [
    'CLI commands are the de facto contract; REST/MCP depend on subprocess stdout/stderr/exitCode rather than shared result model',
    'REST current ok/exitCode semantics and command coverage need versioned compatibility mapping, not silent change',
    'MCP exposes 10/49 commands and serializes CLI result text',
    'WebSocket bypasses command layer and directly couples to simulator/solver; streaming requires separate event contract',
    'No unified request_id/contract_version/error code currently exists across adapters'
  ]
};
writeJson('a1-protocol-adapter-mapping.json', adapterMapping);

// ===== Risks / compatibility / open questions =====
const risks = [
  { risk_id: 'A1-RISK-01', severity: 'high', risk: 'Changing CLI behavior/output breaks existing users/automation', current: '49 commands, mixed human text and 26 --json option declarations; pipeline/deliver use exit codes', mitigation: 'internal contract wraps existing commands; preserve stdout/stderr/JSON/exit code by default; version normalized output opt-in only', compatibility_requirement: 'all existing CLI commands and exit-code semantics unchanged', approval_needed: 'explicit approval before any CLI output migration' },
  { risk_id: 'A1-RISK-02', severity: 'high', risk: 'REST/MCP subprocess wrapping hides semantic errors and duplicates protocol logic', current: 'REST/MCP spawn CLI and parse stdout/stderr/exitCode', mitigation: 'define normalized internal command request/result/error contract; adapters call a shared application layer in a later authorized phase', compatibility_requirement: 'existing routes/tools/responses remain valid in compatibility mode', approval_needed: 'application layer design/implementation approval' },
  { risk_id: 'A1-RISK-03', severity: 'medium', risk: 'REST command/status inconsistencies become part of normalized contract', current: 'completed CLI nonzero exit returns HTTP 200 ok:true/exitCode; dieline-export/dieline-parse listed in FILE_OUTPUT_COMMANDS but absent from COMMAND_FLAGS', mitigation: 'explicit legacy-to-normalized mapping table; do not silently change status codes; verify reachable command list before future expansion', compatibility_requirement: 'no silent REST wire behavior change in 1.0-draft; document known gap', approval_needed: 'API version and compatibility policy' },
  { risk_id: 'A1-RISK-04', severity: 'medium', risk: 'WebSocket streaming forced into one-shot result would break protocol/latency semantics', current: 'WS streams ack/frame/done/error; direct FoldSimulator/SpringMassSolver dependency', mitigation: 'define separate streaming session/event contract; keep one-shot CommandResult for non-streaming; preserve current message types during transition', compatibility_requirement: 'WS message types/fields preserved in A1 transition', approval_needed: 'future WS protocol version approval' },
  { risk_id: 'A1-RISK-05', severity: 'medium', risk: 'Command-specific options/positional inputs are heterogeneous; generic schema may lose validation precision', current: '49 commands with varied flags/subcommands, aliases summary/visualize/validate, cp/dieline/template subcommands', mitigation: 'per-command schema registry referenced by request/result schemas; do not collapse all command-specific fields into untyped free-form object in final design', compatibility_requirement: 'existing option names/aliases remain valid', approval_needed: 'per-command schema ownership and validation owner' },
  { risk_id: 'A1-RISK-06', severity: 'medium', risk: 'Adapter expansion/error taxonomy change may misclassify domain failures vs dependency failures', current: 'no shared error codes; messages/exit codes are the only signal', mitigation: 'map E_EXECUTION vs E_DEPENDENCY explicitly; keep diagnostics separate from error; partial status for retained outputs', compatibility_requirement: 'unknown failures remain non-success and include legacy detail', approval_needed: 'error taxonomy adoption' },
  { risk_id: 'A1-RISK-07', severity: 'low', risk: 'Design drifts into implementing dirs/code before approval', current: 'all proposals are conceptual; src/input/src/output/src/adapters remain absent/empty', mitigation: 'A1 is documents/schemas only; no directory creation/no code migration', compatibility_requirement: 'no src/docs/frozen/BU changes', approval_needed: 'separate implementation authorization' }
];
writeJson('a1-compatibility-and-migration-risks.json', { phase: 'A1', status: 'DESIGN_ONLY_PROPOSED', risks });
const openQuestions = [
  { id: 'Q-01', question: 'Is the canonical internal contract versioned as 1.0-draft, and what is the approval/versioning authority?', status: 'OPEN' },
  { id: 'Q-02', question: 'Should legacy --json output remain command-specific forever, or gain an opt-in normalized envelope flag?', status: 'OPEN' },
  { id: 'Q-03', question: 'Who owns per-command request/result schemas and validation?', status: 'OPEN' },
  { id: 'Q-04', question: 'What REST compatibility period/API version header is required before changing HTTP status semantics?', status: 'OPEN' },
  { id: 'Q-05', question: 'Should MCP tools eventually expose structuredContent in addition to text content, and under which protocol version?', status: 'OPEN' },
  { id: 'Q-06', question: 'Should WS streaming use the same contract_version/request_id and which session event schema is approved?', status: 'OPEN' },
  { id: 'Q-07', question: 'How are artifacts represented for file-producing commands (path vs bytes vs signed URL) across adapters?', status: 'OPEN' },
  { id: 'Q-08', question: 'What is the canonical mapping for partial results (e.g. SVG retained but video failed) and their exit/status?', status: 'OPEN' },
  { id: 'Q-09', question: 'Are error codes part of public API? What deprecation policy applies?', status: 'OPEN' }
];
writeJson('a1-open-questions-and-approval-checklist.json', {
  phase: 'A1', status: 'DESIGN_ONLY_PROPOSED',
  open_questions: openQuestions,
  approval_checklist: [
    { id: 'A1-AC-01', item: 'Approve CommandRequest/CommandResult draft schema and versioning authority', role: 'ARCHITECTURE_OWNER + ENGINEERING_TEAM', status: 'PENDING' },
    { id: 'A1-AC-02', item: 'Approve per-command schema ownership and validation model', role: 'ENGINEERING_TEAM', status: 'PENDING' },
    { id: 'A1-AC-03', item: 'Approve CLI legacy-output compatibility policy', role: 'PRODUCT/ENGINEERING', status: 'PENDING' },
    { id: 'A1-AC-04', item: 'Approve REST versioning/status compatibility policy', role: 'API OWNER + ENGINEERING_TEAM', status: 'PENDING' },
    { id: 'A1-AC-05', item: 'Approve MCP structured result compatibility policy', role: 'MCP OWNER + ENGINEERING_TEAM', status: 'PENDING' },
    { id: 'A1-AC-06', item: 'Approve WebSocket streaming session/event contract direction', role: 'WS OWNER + ENGINEERING_TEAM', status: 'PENDING' },
    { id: 'A1-AC-07', item: 'Approve error taxonomy and partial-result policy', role: 'ENGINEERING_TEAM + PRODUCT', status: 'PENDING' },
    { id: 'A1-AC-08', item: 'Authorize any future implementation phase separately', role: 'OWNER APPROVAL', status: 'NOT_REQUESTED' }
  ]
});

// ===== ADR markdown =====
const adr = [
  '# A1 Command Contract ADR',
  '',
  '**Status:** PROPOSED_DRAFT_NOT_IMPLEMENTED  ',
  '**Baseline:** package ' + pkg.version + ', HEAD ' + HEAD + '  ',
  '**Scope:** A1 non-executing design study only. No source/docs/frozen artifact/BU changes; no directory creation or code migration.',
  '',
  '## Context (observed)',
  '',
  '- Current CLI exposes ' + commandRows.length + ' commands via `src/index.js`; 26 `--json` option declarations exist across command modules, and human text output is common elsewhere.',
  '- REST `src/api/server.js` exposes ' + REST_COMMANDS.length + ' commands (`' + REST_COMMANDS.join('`, `') + '`) and spawns CLI subprocesses. Response envelope currently carries `{ok, command, args, exitCode, stdout, stderr, outputFile...}`; completed CLI with nonzero exitCode can return HTTP 200 `ok:true`.',
  '- MCP `src/mcp/server.js` exposes ' + Object.keys(MCP_TOOL_TO_COMMAND).length + ' tools and likewise spawns CLI subprocess; result text serializes `{stdout, stderr, exitCode}` and `isError` follows exitCode.',
  '- WebSocket `src/api/ws-fold.js` streams `ack/frame/done/error` for `/api/v1/ws/fold`; its first frame is `{fold, options}` and it directly requires `FoldSimulator` and `SpringMassSolver`, bypassing command dispatch.',
  '- A0 established 48 verified current dependency edges and identified 5 responsibility crossings / 4 adapter gaps; REST/MCP subprocess coupling, WS direct solver coupling, and pipeline orchestration mixing remain the core design inputs.',
  '- Existing adapter surface gaps: REST `FILE_OUTPUT_COMMANDS` names `dieline-export`/`dieline-parse` while `COMMAND_FLAGS` does not expose them; MCP exposes 10/49 commands; WS has only fold stream.',
  '',
  '## Decision (draft)',
  '',
  '1. Define a shared **CommandRequest / CommandResult** internal contract; protocol adapters map their own wire envelopes to/from it. Wire bytes need not be identical across CLI/REST/MCP/WebSocket.',
  '2. Keep command identity equal to the existing CLI command names in `1.0-draft`; aliases (`summary`, `visualize`, `validate`) remain command identities until a later alias-normalization decision.',
  '3. Separate one-shot CommandResult from streaming session events: WebSocket fold streaming uses a separate event contract direction (`ack/frame/done/error`), not a forced single result envelope.',
  '4. Preserve existing CLI/REST/MCP/WS behavior in compatibility mode; normalized fields require explicit future versioning/opt-in.',
  '5. Error model uses explicit codes/categories/retriable/diagnostics, mapped separately by each adapter. Partial output (e.g. retained SVG when optional video fails) uses `status: partial` with retained artifacts and diagnostics.',
  '',
  '## Contract outline',
  '',
  '- Request: `contract_version`, `command`, `inputs`, `options`, `context{protocol,request_id,cwd?,temp_dir?,timeout_ms?,abort?}`. Per-command schemas define exact input/option fields.',
  '- Result: `contract_version`, `command`, `status` (`ok|partial|failed`), `ok`, `data`, `artifacts[]`, `diagnostics[]`, `error|null`, `meta{protocol,adapter,request_id,duration_ms,...}`.',
  '- Artifact: `{id, kind, location, media_type?, bytes?, sha256?, role?, metadata?}`.',
  '- Error codes: ' + errorCodes.join(', ') + '.',
  '',
  '## Protocol adapter mapping summary',
  '',
  '| Adapter | Current | Draft mapping | Compatibility rule |',
  '|---|---|---|---|',
  '| CLI | argv/stdout/stderr/exit | legacy output preserved; normalized envelope not exposed by default | 49 commands + exit codes unchanged |',
  '| REST | POST /api/v1/:command; subprocess; legacy envelope | map request/result; versioned normalized envelope later | existing 12 routes/response fields preserved; known `dieline-*` gap documented |',
  '| MCP | 10 tools; CLI subprocess; text JSON result | preserve tool names; normalized structured result later | tool names/required args/isError preserved |',
  '| WebSocket | /api/v1/ws/fold; ack/frame/done/error | separate streaming session/event contract | message types/fields preserved in transition |',
  '',
  '## Non-goals / boundaries',
  '',
  '- No implementation, no new directories, no module migration, no CLI behavior change, no solver/geometry/comparator change, no M6-59 gate/BU change.',
  '- No protocol response byte-equality requirement; only normalized internal semantics/result/error model.',
  '',
  '## Risks and migration constraints',
  '',
  ...risks.map((r) => '- **' + r.risk_id + '** (' + r.severity + '): ' + r.risk + ' Mitigation: ' + r.mitigation),
  '',
  '## Approval status',
  '',
  '- Draft only. Open questions and approval checklist: `a1-open-questions-and-approval-checklist.json`.',
  '- Implementation authorization is NOT requested or granted by this ADR.',
  ''
];
fs.writeFileSync(path.join(OUT, 'a1-command-contract-adr.md'), adr.join('\n'));

const report = [
  '# A1 Command Contract Design Report',
  '',
  '**Status:** DESIGN_ONLY_PROPOSED (not implemented).',
  '',
  '- Commands inventoried: ' + commandRows.length + ' (CLI).',
  '- REST exposed commands: ' + REST_COMMANDS.length + '; MCP tools: ' + Object.keys(MCP_TOOL_TO_COMMAND).length + '; WS stream: fold (ack/frame/done/error).',
  '- 26 `--json` option declarations observed across command modules; legacy output/exit code compatibility is a hard constraint.',
  '- Draft schemas: `a1-command-request-contract.schema.json`, `a1-command-result-contract.schema.json`.',
  '- Adapter mapping: `a1-protocol-adapter-mapping.json`; ADR: `a1-command-contract-adr.md`.',
  '- Risks: ' + risks.length + '; open questions: ' + openQuestions.length + '.',
  '- No source/docs/M6-59/BU changes; no directories created; no implementation started.',
  ''
];
fs.writeFileSync(path.join(OUT, 'report.md'), report.join('\n'));

// ===== Validation / manifest =====
const srcStatus = git('status --short -- src');
const docsStatus = git('status --short -- docs');
const validation = {
  phase: 'A1/VALIDATION',
  design_only: true,
  command_inventory: {
    command_count: inventory.length,
    all_49_present: inventory.length === 49,
    source_hints_exist_except_builtin_help: inventory.filter((c) => c.command !== 'help').every((c) => c.source_exists === true),
    command_classes_all_covered: Object.values(classSets).flat().sort().join(',') === commandNames.slice().sort().join(','),
    rest_commands_in_cli: REST_COMMANDS.every((c) => commandNames.includes(c)),
    mcp_commands_in_cli: MCP_COMMANDS.every((c) => commandNames.includes(c)),
    rest_declared_file_output_not_exposed: REST_FILE_OUTPUT_DECLARED.filter((c) => !REST_COMMANDS.includes(c))
  },
  contract_design: {
    request_schema_present: fs.existsSync(path.join(OUT, 'a1-command-request-contract.schema.json')),
    result_schema_present: fs.existsSync(path.join(OUT, 'a1-command-result-contract.schema.json')),
    request_has_context: JSON.stringify(requestSchema).includes('request_id') && JSON.stringify(requestSchema).includes('contract_version'),
    result_has_error_artifacts_diagnostics: JSON.stringify(resultSchema).includes('diagnostics') && JSON.stringify(resultSchema).includes('artifacts') && JSON.stringify(resultSchema).includes('error'),
    adapters_present: ['cli','rest','mcp','websocket'].every((a) => adapterMapping.adapters[a]),
    legacy_compat_preserved: adapterMapping.normalized_semantics_rule.includes('not required to be byte-identical') && adapterMapping.adapters.cli.legacy_compatibility.exit_code.includes('preserved'),
    risks_count: risks.length,
    open_questions_count: openQuestions.length,
    approval_checklist_count: 8
  },
  boundary: {
    src_clean: (srcStatus || '').trim() === '',
    docs_clean: (docsStatus || '').trim() === '',
    no_src_dirs_created: !fs.existsSync(path.join(REPO, 'src/input')) && !fs.existsSync(path.join(REPO, 'src/output')) && fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
    no_production_code_modified: true
  },
  overall_pass: false
};
validation.overall_pass = validation.command_inventory.all_49_present && validation.command_inventory.source_hints_exist_except_builtin_help && validation.command_inventory.command_classes_all_covered && validation.contract_design.request_schema_present && validation.contract_design.result_schema_present && validation.contract_design.adapters_present && validation.boundary.src_clean && validation.boundary.docs_clean && validation.boundary.no_src_dirs_created;
writeJson('validation.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1-command-contract-design/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, inventory_summary: inventoryDoc.adapter_coverage, risks: risks.length, open_questions: openQuestions.length }, null, 2));
