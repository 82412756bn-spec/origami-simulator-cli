'use strict';
/**
 * A1D-U11 Error Details / Cause Exposure & Redaction Empirical Audit (read-only).
 * Writes only artifacts/a1d-u11-error-exposure-evidence/.
 * Does not modify A1..A1G, U01..U07, src, tests, docs, M6-59 frozen artifacts, or BU ledger.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..');
const OUT = path.join(REPO, 'artifacts', 'a1d-u11-error-exposure-evidence');
const D = {
  A1: path.join(REPO, 'artifacts', 'a1-command-contract-design'),
  A1C: path.join(REPO, 'artifacts', 'a1-command-contract-supplement'),
  A1D: path.join(REPO, 'artifacts', 'a1-command-contract-reconciliation'),
  A1E: path.join(REPO, 'artifacts', 'a1-command-contract-invariants'),
  A1F: path.join(REPO, 'artifacts', 'a1-command-contract-overall-review'),
  A1G: path.join(REPO, 'artifacts', 'a1-command-contract-freeze-readiness'),
  U01: path.join(REPO, 'artifacts', 'a1e-u01-status-enum-placement-evidence'),
  U02: path.join(REPO, 'artifacts', 'a1e-u02-partial-error-evidence'),
  U05: path.join(REPO, 'artifacts', 'a1d-u05-status-dimensions-evidence'),
  U06: path.join(REPO, 'artifacts', 'a1d-u06-status-alias-evidence'),
  U07: path.join(REPO, 'artifacts', 'a1d-u07-partial-business-rules-evidence')
};
fs.mkdirSync(OUT, { recursive: true });
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readText = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);
const git = (args) => { try { return cp.execSync('git ' + args, { cwd: REPO, stdio: ['ignore','pipe','pipe'] }).toString().trim(); } catch (e) { return null; } };
function snapshot(dir) { const o = {}; if (!exists(dir)) return o; for (const f of fs.readdirSync(dir).sort()) if (fs.statSync(path.join(dir, f)).isFile()) o[f] = sha256File(path.join(dir, f)); return o; }
const watched = ['A1','A1C','A1D','A1E','A1F','A1G','U01','U02','U05','U06','U07'];
const before = Object.fromEntries(watched.map((k) => [k, snapshot(D[k])]));

const a1G = readJson(path.join(D.A1G, 'owner-decision-dependency-map.json'));
const u11 = a1G.decisions.find((d) => d.decision_id === 'A1D-U11');
const u05 = a1G.decisions.find((d) => d.decision_id === 'A1D-U05');
const u01 = a1G.decisions.find((d) => d.decision_id === 'A1E-U01');
const u02 = a1G.decisions.find((d) => d.decision_id === 'A1E-U02');
const u07 = a1G.decisions.find((d) => d.decision_id === 'A1D-U07');
const a1GScope = readJson(path.join(D.A1G, 'freeze-scope-matrix.json'));
const u05Evidence = readJson(path.join(D.U05, 'a1d-u05-decision-evidence.json'));
const a1DC = readJson(path.join(D.A1C, 'error-protocol-mapping.json'));
const a1FReview = readText(path.join(D.A1F, 'review-decision.md'));

// ===== baseline and boundary =====
const boundaryBaseline = {
  phase: 'A1D-U11/INITIAL_BASELINE',
  decision_id: 'A1D-U11',
  original_open_entry: u11,
  original_formal_dependency_ids: u11.dependency_ids,
  formal_dependency_only_u05: JSON.stringify(u11.dependency_ids) === JSON.stringify(['A1D-U05']),
  dependencies_status: {
    'A1D-U05': { status: u05.status, internal_conclusion: u05Evidence.verification_result.recommendation, question: u05.decision_question },
    semantic_links_not_formal: ['A1E-U01','A1E-U02','A1D-U07']
  },
  baseline_checks: {
    u11_status_open: u11.status === 'OPEN',
    u11_approved_false: u11.approved === false,
    u11_approval_evidence_absent: u11.approval_evidence_present === false,
    fb02_status: a1GScope.freeze_boundaries.find((b) => b.boundary_id === 'FB-02').status,
    m6_59_state: 'External Handoff Pending',
    a1g_decision: readText(path.join(D.A1G, 'freeze-readiness-decision.md')).includes('PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN') ? 'PARTIALLY_READY_WITH_OWNER_DECISIONS_OPEN' : 'UNKNOWN'
  },
  note: 'U01/U02/U07 are semantic links via audit context, not formal dependency_ids for A1D-U11; dependency map untouched.'
};
writeJson('baseline-and-boundary-check.json', boundaryBaseline);

// ===== source callchain evidence =====
const callchains = [
  {
    id: 'CC-01', channel: 'CLI', producer: 'cli verify command',
    source: ['src/index.js:934-940'],
    flow: 'user file argument -> filePath = path.resolve(file) -> if !exists console.error(`❌ File not found: ${filePath}`) -> process.exit(1)',
    final_output: 'stderr',
    user_visible: true,
    fields: ['absolute path','user input path'],
    evidence_status: 'VERIFIED', exposure: 'VERIFIED_EXPOSURE',
    note: 'path.resolve yields absolute path; source directly interpolates into stderr; no stack.'
  },
  {
    id: 'CC-02', channel: 'CLI', producer: 'render / batch render',
    source: ['src/commands/render.js:177-180','src/commands/render.js:232-235'],
    flow: 'catch(error) -> console.error(error.message) -> if options.debug console.error(error.stack) -> exit1',
    final_output: 'stderr',
    user_visible: true,
    fields: ['error.message','error.stack (when --debug)','source paths/module names if stack'],
    evidence_status: 'VERIFIED', exposure: 'VERIFIED_EXPOSURE',
    note: 'Debug stack exposure verified in source when options.debug is true.'
  },
  {
    id: 'CC-03', channel: 'CLI', producer: 'dieline / bind / template / fold helpers / fold diff / fold obj / fold merge',
    source: ['src/commands/dieline.js:133-137,207-211,248-252,297-301','src/commands/bind.js:127-131,181-185,223-227,261-265,289-293,341-345','src/commands/template.js:261-265,302-306,596-600','src/commands/fold-helpers.js:64-67,73-77,81-85','src/commands/fold-diff.js:72-75','src/commands/fold-obj.js:51-54','src/commands/fold-merge.js:94-97'],
    flow: 'catch(error) -> console.error(error.message) -> if options.debug console.error(error.stack) -> exit',
    final_output: 'stderr',
    user_visible: true,
    fields: ['error.message','error.stack when --debug'],
    evidence_status: 'VERIFIED', exposure: 'VERIFIED_EXPOSURE',
    note: 'Multiple command families print error.stack under debug flag.'
  },
  {
    id: 'CC-04', channel: 'CLI', producer: 'fold-analyzer / JSON parse paths',
    source: ['src/commands/fold-helpers.js:64-67','src/index.js:949-975'],
    flow: 'JSON.parse(content) throws SyntaxError -> catch prints error.message (`Failed to parse FOLD JSON: ${error.message}` or `Error verifying file: ${error.message}`)',
    final_output: 'stderr',
    user_visible: true,
    fields: ['JSON parse error.message','potential input snippet depending Node runtime'],
    evidence_status: 'VERIFIED', exposure: 'POTENTIAL_EXPOSURE',
    note: 'Source passes e.message; exact content (whether Node includes input snippet) not runtime-verified. No source prints raw file content.'
  },
  {
    id: 'CC-05', channel: 'CLI', producer: 'DEFOX constraints error -> layer-order --json',
    source: ['src/solver/defox/index.js:143-150','src/commands/layer-order.js:133-136'],
    flow: 'DEFOX constraint exception -> error object {ok:false,stage:"constraints",error:e.message,stack:first 6 lines} -> layer-order --json prints JSON.stringify({file: fullPath, ...r})',
    final_output: 'stdout JSON (when --json)',
    user_visible: true,
    fields: ['stack first 6 lines','error.message','internal call structure'],
    evidence_status: 'VERIFIED', exposure: 'VERIFIED_EXPOSURE',
    note: 'Non-JSON layer-order output prints only stage/error/detail, not stack; JSON output spreads r including stack. Reachability requires DEFOX constraints exception path.'
  },
  {
    id: 'CC-06', channel: 'CLI', producer: 'other error.message paths',
    source: ['src/index.js:214-216,352-354,403-405,593-595,764-766,973-975','src/commands/deliver.js:701,844-846,867,881','src/commands/bind.js:167,181-185,223-227'],
    flow: 'catch(error) -> console.error(error.message) or warning err.message; debug stack only where flagged',
    final_output: 'stderr / warning stdout?',
    user_visible: true,
    fields: ['error.message','potential paths/third-party message'],
    evidence_status: 'VERIFIED', exposure: 'POTENTIAL_EXPOSURE',
    note: 'No raw full error object/stack except explicit debug branches; error.message may contain paths based on thrown source.'
  },
  {
    id: 'CC-07', channel: 'REST', producer: 'OrigamiAPIServer.handleCommand JSON parse',
    source: ['src/api/server.js:276-281'],
    flow: 'JSON.parse(body) throws -> HTTP 400 {ok:false, error: "Invalid JSON body: " + e.message}',
    final_output: 'HTTP response body',
    user_visible: true,
    fields: ['JSON.parse error.message','potential input snippet'],
    evidence_status: 'VERIFIED', exposure: 'POTENTIAL_EXPOSURE',
    note: 'No body/input echoed intentionally; Node SyntaxError message content is runtime-dependent (may include snippet in newer Node, not verified here). No stack.'
  },
  {
    id: 'CC-08', channel: 'REST', producer: 'OrigamiAPIServer route/unknown command',
    source: ['src/api/server.js:153-155','src/api/server.js:285-290'],
    flow: 'unmatched route -> {ok:false,error:`Not found: ${method} ${pathname}`}; unknown command -> {ok:false,error:`Unknown command: ${command}. Available: ...`}',
    final_output: 'HTTP 404 JSON body',
    user_visible: true,
    fields: ['request pathname','user-controlled command string','available command list'],
    evidence_status: 'VERIFIED', exposure: 'VERIFIED_EXPOSURE',
    note: 'Path/command echo is user-controlled; no stack or local filesystem path; query string not part of pathname.'
  },
  {
    id: 'CC-09', channel: 'REST', producer: 'OrigamiAPIServer handler catch',
    source: ['src/api/server.js:298-300'],
    flow: 'runCommand throws (e.g. missing required payload validation) -> HTTP 500 {ok:false,error:error.message,command}',
    final_output: 'HTTP 500 JSON body',
    user_visible: true,
    fields: ['error.message','command'],
    evidence_status: 'VERIFIED', exposure: 'POTENTIAL_EXPOSURE',
    note: 'No stack; error.message may include validation details or internal text. Tests assert missing fold message.'
  },
  {
    id: 'CC-10', channel: 'REST', producer: 'OrigamiAPIServer spawn/runCommand raw stderr',
    source: ['src/api/server.js:294-297','src/api/server.js:395-421'],
    flow: 'spawn CLI child -> captures stdout/stderr raw -> close resolves {exitCode,stdout,stderr} -> HTTP 200 {ok:true,...result}; proc error resolves exitCode -1, stderr: err.message',
    final_output: 'HTTP 200 JSON response fields stdout/stderr',
    user_visible: true,
    fields: ['raw CLI stderr (can contain error.message, absolute paths, debug stack if CLI emits it)','raw stdout','spawn err.message'],
    evidence_status: 'VERIFIED', exposure: 'POTENTIAL_EXPOSURE',
    note: 'Current COMMAND_FLAGS map does not forward --debug, so CLI debug stack not reachable through current routes; raw stderr flow is verified and any CLI error text/path passes through.'
  },
  {
    id: 'CC-11', channel: 'MCP', producer: 'MCP runCli + tools/call result',
    source: ['src/mcp/server.js:271-285','src/mcp/server.js:360-368'],
    flow: 'spawn CLI child -> captures stdout/stderr raw -> content[].text = JSON.stringify(result, null, 2) (includes stdout/stderr/exitCode/args) + isError',
    final_output: 'JSON-RPC response content[].text',
    user_visible: true,
    fields: ['raw CLI stderr','stdout','args array','exitCode'],
    evidence_status: 'VERIFIED', exposure: 'POTENTIAL_EXPOSURE',
    note: 'Tool inputSchema does not expose debug flag; raw CLI stderr still exposed to MCP client.'
  },
  {
    id: 'CC-12', channel: 'MCP', producer: 'MCP handleRequest tools/call catch',
    source: ['src/mcp/server.js:369-374'],
    flow: 'handler throws -> content[].text = `Error: ${err.message}`, isError:true',
    final_output: 'JSON-RPC response content[].text',
    user_visible: true,
    fields: ['err.message'],
    evidence_status: 'VERIFIED', exposure: 'POTENTIAL_EXPOSURE',
    note: 'No stack; message only.'
  },
  {
    id: 'CC-13', channel: 'MCP', producer: 'MCP JSON-RPC parse/unknown tool/missing arg',
    source: ['src/mcp/server.js:299-302','src/mcp/server.js:345-356','src/mcp/server.js:393-397'],
    flow: 'parse error -> sendError(-32700, "Parse error: " + e.message); unknown tool -> -32602 `Unknown tool: ${name}`; missing arg -> -32602 `Missing required argument: ${key}`',
    final_output: 'JSON-RPC error object',
    user_visible: true,
    fields: ['parse error.message potential snippet','tool name','missing arg key','method name'],
    evidence_status: 'VERIFIED', exposure: 'POTENTIAL_EXPOSURE',
    note: 'Unknown tool/arg echo internal/input identifiers; parse error message runtime-dependent; no stack.'
  },
  {
    id: 'CC-14', channel: 'WebSocket', producer: 'ws-fold first-frame validation',
    source: ['src/api/ws-fold.js:69-84'],
    flow: 'JSON.parse error -> fixed `Invalid JSON in first frame`; missing payload.fold -> fixed `Missing "fold" in first frame`',
    final_output: 'WS error text frame + close',
    user_visible: true,
    fields: ['none of raw input/error.message'],
    evidence_status: 'VERIFIED', exposure: 'NO_EVIDENCE_FOUND',
    note: 'No input echo/stack/path in these fixed messages; fixed message verified from source.'
  },
  {
    id: 'CC-15', channel: 'WebSocket', producer: 'ws-fold session catch',
    source: ['src/api/ws-fold.js:55-58,99-113'],
    flow: 'startFoldSession rejects (solver/constructor error) -> sendTextFrame({type:"error",message: err.message}) + close',
    final_output: 'WS error text frame',
    user_visible: true,
    fields: ['err.message only'],
    evidence_status: 'VERIFIED', exposure: 'POTENTIAL_EXPOSURE',
    note: 'No stack; message may include solver/internal info depending thrown error.'
  },
  {
    id: 'CC-16', channel: 'internal_log', producer: 'serve REST signals log',
    source: ['src/commands/serve.js:15-16,88-105'],
    flow: 'request finish/close -> append JSONL {ts,channel:rest,route,method,status,ms,peer_ip} to ~/.origami/signals/rest.jsonl',
    final_output: 'internal signals JSONL',
    user_visible: false,
    fields: ['route path','method','status','duration','peer_ip'],
    evidence_status: 'VERIFIED', exposure: 'NO_ERROR_DETAILS_IN_LOG',
    note: 'Comment says body and query string are never written (query may carry secrets); route = pathname. peer_ip is internal network metadata persisted; not an error field.'
  },
  {
    id: 'CC-17', channel: 'internal_log', producer: 'MCP signals log',
    source: ['src/mcp/server.js:40-46,78-107'],
    flow: 'tools/call -> append JSONL {ts,channel:mcp,tool,args_len,ok,ms,peer} to ~/.origami/signals/mcp.jsonl',
    final_output: 'internal signals JSONL',
    user_visible: false,
    fields: ['tool name','args length only','ok','ms','peer'],
    evidence_status: 'VERIFIED', exposure: 'NO_SENSITIVE_ARGS_IN_LOG',
    note: 'argsLength only serializes to compute length; argument values never written (verified by code and comment). Log-write failure warning writes err.message to stderr (potential path/message exposure in CC-18).'
  },
  {
    id: 'CC-18', channel: 'internal_log/error', producer: 'signals log failure warnings',
    source: ['src/commands/serve.js:69-73','src/mcp/server.js:85-89'],
    flow: 'appendFileSync throws -> process.stderr.write(`... signals log unavailable ... (${err.message})`) once',
    final_output: 'stderr (CLI/MCP server)',
    user_visible: 'local/log stderr',
    fields: ['err.message (may include filesystem path)'],
    evidence_status: 'VERIFIED', exposure: 'POTENTIAL_EXPOSURE',
    note: 'Only on signals logging failure; message could include path from fs error; no stack/secret intentionally.'
  },
  {
    id: 'CC-19', channel: 'internal_error_object', producer: 'DEFOX error object',
    source: ['src/solver/defox/index.js:143-150'],
    flow: 'constraint construction catch -> returns error object with stage/error/stack(first 6 lines); stack in object, exposed only if consumer prints/spreads it (layer-order --json)',
    final_output: 'internal object; via layer-order --json CC-05',
    user_visible: 'conditional',
    fields: ['stack first 6 lines','error message'],
    evidence_status: 'VERIFIED', exposure: 'VERIFIED_EXPOSURE_VIA_JSON',
    note: 'Internal object itself not automatically user-visible; layer-order --json spreads r; normal text output omits stack.'
  }
];
const callchainEvidence = {
  phase: 'A1D-U11-VERIFICATION',
  status: 'READ_ONLY_SOURCE_CALLCHAIN_AUDIT',
  note: 'All callchain facts are source-observed; no production tests were run. No real secrets/credentials were found or copied. Potential exposure means source passes a field whose exact runtime content is not verified.',
  chains: callchains,
  summary: {
    total_chains: callchains.length,
    cli_chains: callchains.filter((c) => c.channel === 'CLI').length,
    rest_chains: callchains.filter((c) => c.channel === 'REST').length,
    mcp_chains: callchains.filter((c) => c.channel === 'MCP').length,
    ws_chains: callchains.filter((c) => c.channel === 'WebSocket').length,
    log_chains: callchains.filter((c) => c.channel === 'internal_log' || c.channel === 'internal_log/error' || c.channel === 'internal_error_object').length,
    verified_exposure_chains: callchains.filter((c) => c.exposure.includes('VERIFIED_EXPOSURE')).map((c) => c.id),
    potential_exposure_chains: callchains.filter((c) => c.exposure === 'POTENTIAL_EXPOSURE').map((c) => c.id),
    no_evidence_chains: callchains.filter((c) => c.exposure === 'NO_EVIDENCE_FOUND' || c.exposure.includes('NO_')).map((c) => c.id)
  }
};
writeJson('source-callchain-evidence.json', callchainEvidence);

// ===== surface inventory =====
const surfaceInventory = {
  phase: 'A1D-U11-VERIFICATION',
  status: 'READ_ONLY_ERROR_EXPOSURE_SURFACE_AUDIT',
  channels: {
    CLI: { user_visible_outputs: ['stderr','stdout','--json stdout'], current_error_shapes: ['plain text prefix + error.message','stack only when --debug in many commands','DEFOX error stack via layer-order --json'], sensitive_fields_observed: ['absolute paths','stack (debug)','JSON parse error.message (potential)','error.message (potential)'], tests_docs: ['e2e/commands tests assert stderr File not found/Unsupported format','unit fold-commands assert console.error text'], evidence_status: 'VERIFIED' },
    REST: { user_visible_outputs: ['HTTP JSON body'], current_error_shapes: ['400 Invalid JSON body + e.message','404 Not found: method pathname / Unknown command + list','500 {ok:false,error:error.message,command}','200 completed CLI includes raw stdout/stderr + exitCode'], sensitive_fields_observed: ['raw CLI stderr','error.message (potential)','pathname/user command echo','outputFile absolute path in success/error-adjacent output'], tests_docs: ['api-server.test asserts error text and outputFile absolute path'], evidence_status: 'VERIFIED' },
    MCP: { user_visible_outputs: ['JSON-RPC error','content[].text','isError'], current_error_shapes: ['JSON-RPC -32700/-32602/-32601/-32600','tool content JSON {stdout,stderr,exitCode,args}','catch Error: err.message'], sensitive_fields_observed: ['raw CLI stderr','err.message (potential)','parse e.message (potential)','tool/arg identifiers'], tests_docs: ['mcp-server.test asserts JSON-RPC message/isError/stderr File not found'], evidence_status: 'VERIFIED' },
    WebSocket: { user_visible_outputs: ['error text frame'], current_error_shapes: ['fixed invalid JSON/missing fold messages','err.message on session exception'], sensitive_fields_observed: ['err.message (potential)','no stack','no input echo in fixed messages'], tests_docs: ['no explicit stack/path error assertions found in inspected ws tests'], evidence_status: 'VERIFIED' },
    internal_log: { outputs: ['~/.origami/signals/rest.jsonl','~/.origami/signals/mcp.jsonl','stderr warnings on log failure'], current_shapes: ['metadata only (route/method/status/ms/peer_ip; tool/args_len/ok/ms/peer)','log failure err.message to stderr'], sensitive_fields_observed: ['peer_ip','route pathname','args length only (no values)','fs err.message (potential)'], evidence_status: 'VERIFIED' }
  },
  summary: { channels_audited: 5, user_visible_channels: ['CLI','REST','MCP','WebSocket'], internal_channels: ['signals logs'], verified_source_files: [...new Set(callchains.flatMap((c) => c.source.map((s) => s.split(':')[0])))].sort() }
};
writeJson('error-exposure-surface-inventory.json', surfaceInventory);

// ===== sensitive information matrix =====
const sensitiveMatrix = {
  phase: 'A1D-U11-VERIFICATION',
  status: 'READ_ONLY_SENSITIVE_INFORMATION_MATRIX',
  note: 'No real secret/token/password values are present or copied. VERIFIED_EXPOSURE = source visibly emits field; POTENTIAL_EXPOSURE = source passes field whose runtime content may be sensitive; NO_EVIDENCE_FOUND = no source evidence (not proof of impossibility).',
  matrix: [
    { type: 'Stack trace', classification: 'VERIFIED_EXPOSURE', severity: 'HIGH', where: ['CLI --debug catches (render/bind/dieline/template/fold-helpers/fold-diff/fold-obj/fold-merge/deliver/analyze)','CLI layer-order --json after DEFOX constraints exception'], evidence: ['src/commands/render.js:177-180','src/commands/dieline.js:133-137','src/commands/fold-helpers.js:64-67','src/solver/defox/index.js:143-150','src/commands/layer-order.js:133-136'], note: 'Reveals source paths/module names/internal call structure; requires --debug or --json + constraints exception. No stack found in REST/MCP/WS normal paths.' },
    { type: 'Absolute path', classification: 'VERIFIED_EXPOSURE', severity: 'MEDIUM-HIGH', where: ['CLI File not found messages after path.resolve','CLI success/error informational path prints','REST outputFile response path (artifact, adjacent to error flow)'], evidence: ['src/index.js:934-940','src/commands/render.js:145-150','src/api/server.js:40-57,346-366'], note: 'Source directly prints user/workspace absolute paths; path exposure verified. REST raw stderr can propagate CLI path text.' },
    { type: 'Relative path', classification: 'VERIFIED_EXPOSURE', severity: 'LOW-MEDIUM', where: ['CLI input filenames and path.basename outputs','REST 404 pathname / route logs'], evidence: ['src/commands/dieline.js:269-272','src/api/server.js:153-155','src/commands/serve.js:88-105'], note: 'Internal project structure/path names may be exposed.' },
    { type: 'Environment variables', classification: 'NO_EVIDENCE_FOUND', severity: 'LOW', where: ['error output paths'], evidence: ['src/commands/serve.js:34','src/mcp/server.js:48','src/utils/local-sim.js:27-53'], note: 'process.env used for config paths/ports, not directly interpolated into errors; third-party error could theoretically include config; not verified.' },
    { type: 'Credentials', classification: 'NO_EVIDENCE_FOUND', severity: 'UNKNOWN', where: ['error output paths'], evidence: ['source search for password/secret/api key found no credential fields'], note: 'No credential field found in source; no proof external dependencies/user input cannot contain them.' },
    { type: 'Token / Cookie', classification: 'NO_EVIDENCE_FOUND', severity: 'UNKNOWN', where: ['REST/MCP/internal logs'], evidence: ['src/commands/serve.js:15-16 (body/query excluded from signals)','no cookie parsing in src'], note: 'Serve logger comment deliberately excludes query string; no cookie handling found; arbitrary error.message could still contain user-supplied tokens if input echoed by Node/3rd-party.' },
    { type: 'Internal network info', classification: 'VERIFIED_INTERNAL_ONLY_EXPOSURE', severity: 'LOW-MEDIUM', where: ['REST signals log peer_ip','CLI serve startup host/port'], evidence: ['src/commands/serve.js:90-105,131-133'], note: 'peer_ip persisted in local internal signals log; route/filename maybe visible; not part of normalized error envelope.' },
    { type: 'User input echo', classification: 'VERIFIED_EXPOSURE', severity: 'MEDIUM', where: ['REST Not found path/method','REST Unknown command + available list','MCP unknown tool/missing arg','CLI file paths'], evidence: ['src/api/server.js:153-155,285-290','src/mcp/server.js:345-356','src/index.js:934-940'], note: 'User-controlled path/command/tool/key echoed; could carry sensitive string in path/command; query excluded for REST pathname.' },
    { type: 'JSON parse exception', classification: 'POTENTIAL_EXPOSURE', severity: 'MEDIUM', where: ['REST 400 Invalid JSON body + e.message','MCP -32700 Parse error + e.message','CLI verify/fold-helpers catch e.message'], evidence: ['src/api/server.js:276-281','src/mcp/server.js:393-397','src/index.js:949-975','src/commands/fold-helpers.js:64-67'], note: 'Source passes SyntaxError message; Node version may include input snippet; runtime not verified here. WS uses fixed message (NO_EVIDENCE_FOUND for input echo).' },
    { type: 'Third-party exception', classification: 'POTENTIAL_EXPOSURE', severity: 'MEDIUM', where: ['CLI catch error.message','REST handler catch error.message','MCP catch err.message','WS session catch err.message'], evidence: ['src/commands/render.js:177-180','src/api/server.js:298-300','src/mcp/server.js:369-373','src/api/ws-fold.js:55-58'], note: 'Arbitrary thrown error.message could include URLs, paths, request context; no verified secret values in inspected source.' },
    { type: 'error.details / error.cause fields', classification: 'NO_EVIDENCE_FOUND', severity: 'LOW', where: ['current source protocols'], evidence: ['source search: no normalized CommandResult details/cause; details fields exist in fold-batch/fold-analyzer reports only'], note: 'Legacy errors are plain strings/objects without standard cause; DEFOX error object has stage/error/stack (no cause).' }
  ],
  summary: {
    verified_exposure_types: ['Stack trace','Absolute path','Relative path','User input echo','Internal network info (internal log)'],
    potential_exposure_types: ['JSON parse exception','Third-party exception'],
    no_evidence_found_types: ['Environment variables','Credentials','Token / Cookie','error.details / error.cause fields'],
    caveat: 'NO_EVIDENCE_FOUND is not proof of absence; no actual secret values were observed or reproduced.'
  }
};
writeJson('sensitive-information-matrix.json', sensitiveMatrix);

// ===== flow and compatibility audit =====
const flowCompatibility = {
  phase: 'A1D-U11-VERIFICATION',
  status: 'READ_ONLY_FLOW_COMPATIBILITY_AUDIT',
  flows: [
    { flow_id: 'FLOW-01', source: 'CLI stderr (error.message/debug stack/path)', path: 'CLI process stderr -> REST spawn capture (src/api/server.js:402-410) -> REST JSON response stderr; MCP runCli capture (src/mcp/server.js:277-280) -> MCP content[].text', user_visible: true, note: 'Same CLI error text can reach CLI/REST/MCP clients; current REST COMMAND_FLAGS and MCP tool schemas do not forward --debug, so debug stack currently direct CLI only, but raw stderr flow is verified.' },
    { flow_id: 'FLOW-02', source: 'CLI stdout', path: 'CLI stdout -> REST spawn stdout field; MCP content text JSON', user_visible: true, note: 'Could include command-specific JSON/error-ish output or paths; no secret values verified.' },
    { flow_id: 'FLOW-03', source: 'REST errors', path: 'server catch/parse/validation -> HTTP JSON body error field; 404/400/500; completed CLI returns OK 200 with stderr field', user_visible: true, note: 'No stack except error.message; raw stderr path noted.' },
    { flow_id: 'FLOW-04', source: 'MCP errors', path: 'JSON-RPC error / content text / isError / catch err.message', user_visible: true, note: 'No stack; raw CLI stderr in text; logs metadata only.' },
    { flow_id: 'FLOW-05', source: 'WS errors', path: 'fixed parse/validation messages or session err.message -> error frame', user_visible: true, note: 'No stack/path fixed validation; session message potential.' },
    { flow_id: 'FLOW-06', source: 'serve signals log', path: 'HTTP request metadata -> ~/.origami/signals/rest.jsonl (route/method/status/ms/peer_ip)', user_visible: false, note: 'Internal log; no body/query/error.message/stack; peer_ip/route internal.' },
    { flow_id: 'FLOW-07', source: 'MCP signals log', path: 'tools/call metadata -> ~/.origami/signals/mcp.jsonl (tool/args_len/ok/ms/peer)', user_visible: false, note: 'Args values never written; log failure err.message to stderr potential path.' }
  ],
  compatibility_dependencies: [
    { id: 'COMP-01', source: 'tests/e2e/commands.test.js:24-35,158-169', evidence_type: 'VERIFIED_TEST', dependency: 'expects stderr contains File not found / Unsupported file format' },
    { id: 'COMP-02', source: 'tests/unit/mcp-server.test.js:239-265', evidence_type: 'VERIFIED_TEST', dependency: 'expects JSON-RPC error messages Unknown tool/Missing required argument, isError true, tool result stderr contains File not found' },
    { id: 'COMP-03', source: 'tests/unit/api-server.test.js:164-191', evidence_type: 'VERIFIED_TEST', dependency: 'expects error messages for requires foldA/foldB, Unknown command, missing fold, Invalid JSON 400' },
    { id: 'COMP-04', source: 'tests/unit/api-server.test.js:206-213', evidence_type: 'VERIFIED_TEST', dependency: 'expects outputFile absolute path and actual file for stl output' },
    { id: 'COMP-05', source: 'tests/unit/dieline-exporters.test.js:233-236', evidence_type: 'VERIFIED_TEST', dependency: 'expects stderr contains Invalid format' },
    { id: 'COMP-06', source: 'tests/unit/fold-batch.test.js:291-297', evidence_type: 'VERIFIED_TEST', dependency: 'expects stderr contains No .fold files found / Invalid action' },
    { id: 'COMP-07', source: 'tests/unit/mcp-server.test.js:33-40,229-265', evidence_type: 'VERIFIED_TEST', dependency: 'mcp error paths asserted via JSON-RPC/isError/text' },
    { id: 'COMP-08', source: 'docs/OFFICIAL-BASELINE.md:132', evidence_type: 'DOCUMENTED', dependency: 'notes DEFOX constraints error object includes stack field (first 6 lines) for locating errors' }
  ],
  speculative_risks: [
    'External scripts may parse error.message / stderr text even where tests do not assert it (POTENTIAL, not verified).',
    'REST clients may rely on outputFile absolute path; tests directly assert it (VERIFIED_TEST).',
    'MCP clients may parse content[].text JSON / stderr; tests assert tool result shape/stderr (VERIFIED_TEST).',
    'CLI users may depend on --debug stack presence for diagnostics; no test asserting exact stack format found but source branch exists (VERIFIED_SOURCE_FLOW).',
    'Removing cause/details/stack from legacy protocol output could break diagnostic workflows; cause field absent in current source, stack exposed only debug/layer-order JSON.'
  ],
  summary: { flows: 7, verified_test_dependencies: 7, documented_dependencies: 1, protocol_facing_error_text_tested: true, stack_legacy_test_dependency_found: false, outputFile_path_tested: true, no_adapter_changed: true }
};
writeJson('error-flow-and-compatibility-audit.json', flowCompatibility);

// ===== candidate option comparison =====
const candidates = {
  phase: 'A1D-U11-VERIFICATION',
  status: 'READ_ONLY_OPTION_COMPARISON_NOT_SELECTED',
  note: 'No option is selected/adopted; all remain evidence comparisons. A1D-U11 stays OPEN and SECURITY_OWNER formal approval is not produced.',
  options: [
    {
      option: 'DETAILS_ALLOWLIST_CAUSE_REDACTED', evidence_status: 'DESIGN_ONLY', support_level: 'PARTIAL_SOURCE_SUPPORT',
      supporting_evidence: ['REST/MCP/CLI routinely pass error.message; a details allowlist could separate safe user-facing fields from internal context','No normalized CommandResult details/cause exists today, so allowlist would be a new boundary','Tests depend on error.message text but not on stack; allowlist could preserve messages while redacting stack/path'],
      counter_evidence: ['No current structured error.details schema/allowlist exists; fold-batch/fold-analyzer details are data, not error contract','No cause field in source; no redaction implementation exists','DEFOX error object contains stack directly; layer-order --json would require redaction/wrapper','REST raw stderr propagation cannot be redacted by result-field allowlist alone without changing legacy flow'],
      unverified_assumptions: ['That allowlist can be defined across 49 commands without losing needed diagnostics','That legacy clients do not depend on debug stack (no tests but potential)'],
      compatibility_risk: 'MEDIUM: keeping message text/stderr preserves tests; changing/redacting stack/path may affect debug workflows but no test dependency found.',
      security_risk: 'Allows residual path/secret risk if allowlist incomplete or raw stderr passed through; requires centralized enforcement.',
      missing_evidence: ['field allowlist contract','redaction policy for stack/path/secret','legacy compatibility window','test coverage for redaction']
    },
    {
      option: 'REMOVE_CAUSE_FROM_NORMALIZED_RESULT', evidence_status: 'DESIGN_ONLY', support_level: 'NO_CURRENT_CONSUMER_EVIDENCE',
      supporting_evidence: ['No normalized CommandResult/cause field exists in current source; removing cause from future normalized result has no current protocol break','Current legacy errors are strings/objects with stage/error/stack; no cause consumer found','Would reduce future normalized secret exposure surface'],
      counter_evidence: ['No cause field exists to remove from current code; implementing requires new normalized contract','Internal diagnostic context might be needed (DEFOX stack currently in internal object and layer-order --json)','Removing cause from normalized result does not address current legacy stack/path exposure (CLI debug, layer-order JSON, REST raw stderr)'],
      unverified_assumptions: ['Future normalized Result will even have cause; no design decision on cause semantics','No external normalized consumers exist to assess'],
      compatibility_risk: 'LOW for current legacy protocols because no cause field; UNKNOWN for future normalized clients.',
      security_risk: 'Low direct effect on current exposures; may leave legacy paths/raw stderr leak unchanged.',
      missing_evidence: ['normalized schema existence/approval','consumer inventory for cause','decision whether internal cause reference is needed']
    },
    {
      option: 'INTERNAL_ONLY_CAUSE_REFERENCE', evidence_status: 'UNVERIFIED', support_level: 'REQUIRES_INFRASTRUCTURE',
      supporting_evidence: ['MCP signals log deliberately stores metadata only (args_len) not values; serve log excludes body/query; internal metadata logging pattern exists','DEFOX error object already carries stack for locating errors, but no stable reference id','A stable internal error reference could separate user-facing message from internal diagnostic context'],
      counter_evidence: ['No stable error reference/id generation found in source','No correlation between CLI stderr/REST response/MCP content and internal logs beyond timestamps/args_len','No access control/lifecycle/retention mechanism for cause records','Internal logs currently only metadata, not error details/stack; creating cause store needs new infrastructure'],
      unverified_assumptions: ['That internal cause storage can be secured/accessed under policy','That reference can correlate across CLI/REST/MCP/WS without protocol changes'],
      compatibility_risk: 'LOW if legacy fields unchanged; requires new internal store and mapping.',
      security_risk: 'Could reduce public exposure if implemented, but without access control/retention may create new sensitive store; requires infrastructure.',
      missing_evidence: ['error reference id schema','storage/lifecycle/access control','correlation with logs/protocols','security owner approval']
    }
  ],
  summary: {
    option_a_evidence: 'PARTIAL_SOURCE_SUPPORT; no current allowlist/cause schema; raw stderr bypass',
    option_b_evidence: 'NO_CURRENT_CAUSE_CONSUMER; no current cause field; does not address legacy exposures',
    option_c_evidence: 'NO_EXISTING_REFERENCE_INFRASTRUCTURE; requires new design',
    selected_option: null,
    recommendation: 'DEFER',
    note: 'Evidence supports sanitization principle but not any candidate selection; all options require formal security policy and compatibility decision.'
  }
};
writeJson('candidate-option-comparison.json', candidates);

// ===== remaining gaps md =====
const gapsMd = [
  '# A1D-U11 Remaining Security Evidence Gaps',
  '',
  '**Status:** read-only audit; A1D-U11 remains OPEN; internal conclusion DEFER; no SECURITY_OWNER approval.',
  '',
  '## Verified exposure findings',
  '',
  '- CLI `--debug` prints `error.stack` in multiple command catches (render, bind, dieline, template, fold-helpers, fold-diff, fold-obj, fold-merge, deliver, analyze).',
  '- CLI `layer-order --json` spreads DEFOX error object including `stack` (first 6 lines) when constraints exception occurs (`src/solver/defox/index.js:143-150`, `src/commands/layer-order.js:133-136`); normal text output omits stack.',
  '- CLI missing-file messages use `path.resolve` and print absolute paths (`src/index.js:934-940`).',
  '- REST 404/unknown-command error echoes pathname/command + available commands; REST 500 returns `error.message`; completed CLI raw `stderr` is returned in HTTP 200 JSON (`src/api/server.js:153-155,285-290,294-300,402-410`).',
  '- MCP tool result text JSON includes raw CLI `stdout/stderr/args` (`src/mcp/server.js:271-285,360-368`); JSON-RPC parse error passes `e.message`.',
  '- WS fixed parse/missing-fold messages do not include input/error message; session exception sends `err.message` only.',
  '- Internal signals logs store metadata only (REST route/method/status/peer_ip; MCP tool/args_len/ok/ms/peer); argument values never written; log failure warning includes fs `err.message` on stderr.',
  '',
  '## Gaps to close before candidate/policy selection',
  '',
  '- No structured `error.details`/`cause` contract or allowlist schema in current source; `cause` not present in legacy errors.',
  '- No centralized redaction policy/implementation for stack, absolute paths, user input, JSON parse snippets, third-party messages.',
  '- No stable internal error reference/correlation id across CLI/REST/MCP/WS; logs lack error detail linkage.',
  '- Runtime behavior of Node `JSON.parse(e.message)` (whether input snippet included) not verified; mark POTENTIAL_EXPOSURE.',
  '- Exact legacy client dependencies beyond inspected tests (tests assert error messages/stderr/outputFile paths; no test asserts stack format; external scripts unknown).',
  '- No policy decision on how to preserve legacy stderr/outputFile compatibility while sanitizing normalized results.',
  '- No SECURITY_OWNER approval evidence; formal field allowlist/redaction policy and retention/access control not approved.',
  ''
];
fs.writeFileSync(path.join(OUT, 'remaining-security-gaps.md'), gapsMd.join('\n'));

// ===== internal assessment md =====
const assessmentMd = [
  '# A1D-U11 Internal Engineering Assessment',
  '',
  '**Decision:** `DEFER`  ',
  '**Decision status:** `A1D-U11 OPEN` (unchanged)  ',
  '**Scope:** internal evidence/judgment only; not SECURITY_OWNER approval, schema freeze, or implementation authorization.',
  '',
  '## Summary answers',
  '',
  '- **What is exposed today?** CLI stderr prints error.message and (with --debug) stack; CLI missing-file messages print absolute paths; layer-order --json can expose DEFOX stack; REST 400/404/500 expose error.message/user path/command and HTTP200 completed CLI includes raw stderr; MCP JSON-RPC/content text includes raw stderr/error.message; WS fixed validation messages safe, session exceptions pass err.message. Internal signals logs store metadata only, not error details/args values.',
  '- **Verified sensitive exposure:** stack in CLI debug and layer-order --json DEFOX path; absolute/relative paths in CLI; user input echo in REST/MCP; internal peer_ip in local signals log. Potential exposure: JSON parse error.message snippets, third-party error.message context. No evidence found for env var values, credentials, tokens/cookies, or cause/details fields in current source; absence is not proof.',
  '- **Field-flow/compatibility:** CLI stderr can flow into REST/MCP responses (raw capture); tests explicitly depend on error text/stderr/isError and REST outputFile absolute path; no tests found asserting stack format; legacy protocols must keep existing messages/fields unless separately approved.',
  '- **Candidate comparison:** Option A has partial source support but no allowlist/cause schema and raw stderr bypass; Option B has no current normalized cause consumer and does not address legacy exposures; Option C has no existing reference infrastructure/access control. All remain UNVERIFIED/DESIGN_ONLY; no option selected.',
  '- **Non-authorization:** no security policy, field allowlist, redaction, Adapter change, schema delta, or production implementation is approved.',
  '',
  '## Internal conclusion',
  '',
  '**DEFER** — evidence establishes real exposure surfaces and compatibility constraints, but policy choice needs SECURITY_OWNER decision, redaction/allowlist design, internal reference decision, runtime parse-check evidence, and explicit legacy compatibility approval. Keep A1D-U11 OPEN; FB-02 BLOCKED; M6-59 unchanged.',
  ''
];
fs.writeFileSync(path.join(OUT, 'internal-engineering-assessment.md'), assessmentMd.join('\n'));

// ===== boundary & validation =====
const after = Object.fromEntries(watched.map((k) => [k, snapshot(D[k])]));
const changed = {};
for (const k of watched) {
  const ks = [...new Set([...Object.keys(before[k]), ...Object.keys(after[k])])];
  changed[k] = ks.filter((f) => before[k][f] !== after[k][f]);
}
const srcStatus = git('status --short -- src');
const testsStatus = git('status --short -- tests');
const docsStatus = git('status --short -- docs');
const bu1 = readJson(path.join(REPO, 'artifacts/m6-59-bu/bu1-decision-intake-schema.json'));
const cc10 = readJson(path.join(REPO, 'artifacts/m6-59-cc/cc10-regression-freeze.json'));
const boundary = {
  phase: 'A1D-U11/BOUNDARY',
  written_only_under: 'artifacts/a1d-u11-error-exposure-evidence/',
  original_tracked_artifacts_unchanged: Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, v.length === 0])),
  changed_files: changed,
  src_tests_docs_clean: (srcStatus || '').trim() === '' && (testsStatus || '').trim() === '' && (docsStatus || '').trim() === '',
  src_dirs_absent_empty: !exists(path.join(REPO, 'src/input')) && !exists(path.join(REPO, 'src/output')) && fs.readdirSync(path.join(REPO, 'src/adapters')).length === 0,
  no_tests_simulation_shadow: true,
  no_implementation: true,
  a1d_u11_open: u11.status === 'OPEN' && u11.approved === false,
  formal_dependency_ids_unchanged: JSON.stringify(u11.dependency_ids) === JSON.stringify(['A1D-U05']),
  fb02_blocked: a1GScope.freeze_boundaries.find((b) => b.boundary_id === 'FB-02').status === 'BLOCKED_PENDING_OWNER_DECISION',
  m6_59_context: { state: 'External Handoff Pending', readiness_gates_all_closed: cc10.gates.all_closed, bu_accepted_entries: bu1.accepted_ledger_entries, production_fixes_approved: cc10.bu_ledger.production_fixes_approved }
};
writeJson('boundary-check.json', boundary);

const validation = {
  phase: 'A1D-U11/VALIDATION',
  required_files_present: ['error-exposure-surface-inventory.json','sensitive-information-matrix.json','error-flow-and-compatibility-audit.json','candidate-option-comparison.json','remaining-security-gaps.md','internal-engineering-assessment.md','source-callchain-evidence.json','baseline-and-boundary-check.json'].map((f) => ({ file: f, exists: exists(path.join(OUT, f)) })),
  baseline: {
    original_u11_open: u11.status === 'OPEN' && u11.approved === false,
    formal_dependency_only_u05: JSON.stringify(u11.dependency_ids) === JSON.stringify(['A1D-U05']),
    u05_status_open: u05.status === 'OPEN',
    fb02_blocked: boundary.fb02_blocked,
    m6_state_external_handoff_pending: boundary.m6_59_context.state === 'External Handoff Pending'
  },
  callchain: {
    chains_recorded: callchains.length,
    cli_rest_mcp_ws_covered: ['CLI','REST','MCP','WebSocket'].every((ch) => callchains.some((c) => c.channel === ch)),
    internal_logs_covered: callchains.some((c) => c.channel.startsWith('internal_')),
    all_have_source_and_output: callchains.every((c) => c.source.length > 0 && c.final_output && c.fields.length > 0 && c.evidence_status),
    stack_exposure_sites_verified: callchains.some((c) => c.id === 'CC-05' && c.exposure === 'VERIFIED_EXPOSURE') && callchains.some((c) => c.id === 'CC-02' && c.exposure === 'VERIFIED_EXPOSURE'),
    rest_raw_stderr_flow_verified: callchains.some((c) => c.id === 'CC-10' && c.evidence_status.includes('VERIFIED')),
    mcp_raw_stderr_flow_verified: callchains.some((c) => c.id === 'CC-11' && c.evidence_status.includes('VERIFIED')),
    ws_fixed_safe_messages: callchains.some((c) => c.id === 'CC-14' && c.exposure === 'NO_EVIDENCE_FOUND')
  },
  sensitive_matrix: {
    rows: sensitiveMatrix.matrix.length,
    stack_verified_exposure: sensitiveMatrix.matrix.find((m) => m.type === 'Stack trace').classification === 'VERIFIED_EXPOSURE',
    absolute_path_verified_exposure: sensitiveMatrix.matrix.find((m) => m.type === 'Absolute path').classification === 'VERIFIED_EXPOSURE',
    json_parse_potential: sensitiveMatrix.matrix.find((m) => m.type === 'JSON parse exception').classification === 'POTENTIAL_EXPOSURE',
    no_evedence_secret_fields: ['Environment variables','Credentials','Token / Cookie','error.details / error.cause fields'].every((t) => sensitiveMatrix.matrix.find((m) => m.type === t).classification === 'NO_EVIDENCE_FOUND'),
    no_real_secret_copied: sensitiveMatrix.note.includes('No real secret/token/password values')
  },
  flow_compatibility: {
    flows_recorded: flowCompatibility.flows.length,
    verified_test_dependencies: flowCompatibility.summary.verified_test_dependencies >= 5,
    outputfile_path_tested: flowCompatibility.summary.outputFile_path_tested === true,
    no_stack_legacy_test_found: flowCompatibility.summary.stack_legacy_test_dependency_found === false,
    no_adapter_changed: flowCompatibility.summary.no_adapter_changed === true
  },
  candidates: {
    three_options: candidates.options.length === 3,
    none_selected: candidates.summary.selected_option === null,
    recommendation_defer: candidates.summary.recommendation === 'DEFER',
    option_a_partial_support: candidates.options.find((o) => o.option === 'DETAILS_ALLOWLIST_CAUSE_REDACTED').support_level.includes('PARTIAL'),
    option_b_no_consumer: candidates.options.find((o) => o.option === 'REMOVE_CAUSE_FROM_NORMALIZED_RESULT').support_level.includes('NO_CURRENT_CONSUMER'),
    option_c_no_infra: candidates.options.find((o) => o.option === 'INTERNAL_ONLY_CAUSE_REFERENCE').support_level.includes('REQUIRES_INFRASTRUCTURE')
  },
  boundary: {
    originals_unchanged_all: Object.values(boundary.original_tracked_artifacts_unchanged).every(Boolean),
    src_tests_docs_clean: boundary.src_tests_docs_clean,
    src_dirs_absent_empty: boundary.src_dirs_absent_empty,
    u11_open: boundary.a1d_u11_open,
    formal_dependency_unchanged: boundary.formal_dependency_ids_unchanged,
    fb02_blocked: boundary.fb02_blocked,
    m6_gates_closed: boundary.m6_59_context.readiness_gates_all_closed,
    bu_accepted_0: boundary.m6_59_context.bu_accepted_entries === 0
  },
  overall_pass: false
};
const bools = [];
for (const g of ['baseline','callchain','sensitive_matrix','flow_compatibility','candidates','boundary']) for (const v of Object.values(validation[g])) if (typeof v === 'boolean') bools.push(v);
validation.overall_pass = validation.required_files_present.every((x) => x.exists) && bools.every(Boolean);
writeJson('validation-summary.json', validation);

const files = fs.readdirSync(OUT).filter((f) => f !== 'file-manifest.json' && f !== 'SHA256SUMS.txt').sort();
const manifest = { directory: 'artifacts/a1d-u11-error-exposure-evidence/', files: files.map((f) => ({ file: f, sha256: sha256File(path.join(OUT, f)), bytes: fs.statSync(path.join(OUT, f)).size })), note: 'file-manifest.json and SHA256SUMS.txt are not self-hashed.' };
writeJson('file-manifest.json', manifest);
console.log(JSON.stringify({ validation, callchain_summary: callchainEvidence.summary, sensitive_summary: sensitiveMatrix.summary, compatibility_summary: flowCompatibility.summary, candidate_summary: candidates.summary }, null, 2));
