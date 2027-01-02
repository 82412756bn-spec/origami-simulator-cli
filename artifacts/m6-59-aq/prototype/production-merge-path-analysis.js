'use strict';
const fs = require('fs');
const path = require('path');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const ART = path.join(REPO, 'artifacts');
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const SW = require(path.join(ART, 'm6-59-af', 'prototype', 'sweep-order-replay.js'));
const readJsonl = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const af2 = readJsonl(path.join(ART, 'm6-59-af', 'af2-nontransitive-merge-events.jsonl'));
const replay = SW.replaySweepWithLogging(c.L, eps);
const qBySeq = new Map(replay.log.q_insert_events.map((e) => [e.seq, e]));
const coordKey = (p) => p[0] + ',' + p[1];
const Pidx = new Map(replay.P.map((p, i) => [coordKey(p), i]));
const sfBySp = new Map();
for (let sp = 0; sp < c.SP.length; sp++) sfBySp.set(sp, c.sfMap.get(M.encode_order_pair(c.SP[sp])) || []);
const cache = new Map();
function downstreamForP(pi) {
  if (cache.has(pi)) return cache.get(pi);
  const sps = [], ses = new Set(), sfPairs = new Set(), faces = new Set(), cells = new Set();
  for (let sp = 0; sp < replay.SP.length; sp++) {
    const pair = replay.SP[sp];
    if (pair[0] !== pi && pair[1] !== pi) continue;
    sps.push(sp);
    for (const line of replay.SE[sp] || []) ses.add(line);
    const fs_ = sfBySp.get(sp) || [];
    for (const f of fs_) {
      faces.add(f); sfPairs.add(sp + ':' + f);
      for (const cell of c.FC[f] || []) cells.add(cell);
    }
  }
  const out = { p: pi, incident_SP_indices: sps, incident_SE_line_ids: [...ses], incident_SF_pairs: sfPairs.size, faces: [...faces], face_count: faces.size, cells: [...cells], cell_count: cells.size };
  cache.set(pi, out);
  return out;
}
const rows = [];
for (const ev of af2) {
  const q = qBySeq.get(ev.seq);
  if (!q) throw new Error('missing q seq ' + ev.seq);
  const trace = q.comparator_trace;
  const pathNodes = [];
  const pathComps = [];
  for (const t of trace) {
    const node = t.b;
    if (pathNodes.length === 0 || pathNodes[pathNodes.length - 1] !== node) pathNodes.push(node);
    pathComps.push(t.result);
  }
  // unique consecutive path; trace may contain duplicate terminal comp0
  const terminal = pathNodes[pathNodes.length - 1];
  const z = ev.active_triples.map((t) => t.z);
  const pathSet = new Set(pathNodes);
  const zOnPath = z.filter((x) => pathSet.has(x));
  const comp0 = trace.filter((t) => t.result === 0).map((t) => t.b);
  const terminalTraceResults = trace.slice(-2).map((t) => t.result);
  const pi = Pidx.get(coordKey(ev.merged_coord));
  rows.push({
    seq: ev.seq, inserted_vertex: ev.vertex, inserted_coord: ev.coord,
    merged_into: ev.merged_into, merged_coord: ev.merged_coord,
    path_nodes: pathNodes, path_comp_results: pathComps, path_length: pathNodes.length,
    terminal_node: terminal, terminal_is_merged_into: terminal === ev.merged_into,
    terminal_trace_results: terminalTraceResults,
    comp0_nodes: [...new Set(comp0)],
    competing_z: z,
    competing_z_on_path: zOnPath,
    competing_z_off_path: zOnPath.length === 0,
    active_triple: ev.active_triples[0],
    active_size: ev.active_size,
    survivor_final_P: pi === undefined ? null : pi,
    downstream: pi === undefined ? null : downstreamForP(pi)
  });
}
const exposed = rows.filter((r) => r.survivor_final_P !== null);
const unionSP = new Set(), unionSE = new Set(), unionSF = new Set(), unionFaces = new Set(), unionCells = new Set(), unionP = new Set();
for (const r of exposed) {
  unionP.add(r.survivor_final_P);
  for (const sp of r.downstream.incident_SP_indices) unionSP.add(sp);
  for (const line of r.downstream.incident_SE_line_ids) unionSE.add(line);
  for (const f of r.downstream.faces) { unionFaces.add(f); for (const cell of c.FC[f] || []) unionCells.add(cell); }
  // recompute SF pairs at union SP level later
}
// union SF pairs based on unionSP
for (const sp of unionSP) for (const f of sfBySp.get(sp) || []) unionSF.add(sp + ':' + f);
console.log(JSON.stringify({
  q_len: replay.log.q_insert_events.length,
  af2_rows: af2.length,
  path_len_min: Math.min(...rows.map((r) => r.path_length)),
  path_len_max: Math.max(...rows.map((r) => r.path_length)),
  terminal_is_merged_into_all: rows.every((r) => r.terminal_is_merged_into),
  terminal_trace_last2_zero_all: rows.every((r) => r.terminal_trace_results.every((x) => x === 0)),
  competing_z_on_path_count: rows.filter((r) => r.competing_z_on_path.length > 0).length,
  competing_z_off_path_count: rows.filter((r) => r.competing_z_off_path).length,
  exposed_event_count: exposed.length,
  unique_survivor_vertices: new Set(rows.map((r) => r.merged_into)).size,
  unique_exposed_P: unionP.size,
  union_SP: unionSP.size, union_SE: unionSE.size, union_SF: unionSF.size, union_faces: unionFaces.size, union_cells: unionCells.size,
  sample_row: rows[0]
}, null, 1));
// P11006/P11007 checks
for (const pi of [11006, 11007]) console.log('P' + pi, JSON.stringify(downstreamForP(pi)));
