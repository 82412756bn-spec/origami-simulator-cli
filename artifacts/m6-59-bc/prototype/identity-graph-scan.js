'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const rows = fs.readFileSync(path.join(ART, 'm6-59-bb', 'bb3-provenance-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const ids = new Map();
function touch(obj, role, seq) {
  if (!ids.has(obj.id)) ids.set(obj.id, { id: obj.id, phase: obj.phase, creation_seq: obj.creation_seq, source_lines: obj.source_lines, final_P: obj.final_P, survivor_events: [], z_events: [] });
  const n = ids.get(obj.id);
  if (role === 'survivor') n.survivor_events.push(seq); else n.z_events.push(seq);
  if (n.final_P === null && obj.final_P !== null) n.final_P = obj.final_P; // safety
}
const pairs = [];
for (const r of rows) {
  touch(r.survivor, 'survivor', r.seq);
  touch(r.z, 'z', r.seq);
  pairs.push([r.survivor.id, r.z.id].sort((a, b) => a - b).join('|'));
}
const pairCounts = {};
for (const p of pairs) pairCounts[p] = (pairCounts[p] || 0) + 1;
const nodes = [...ids.values()];
for (const n of nodes) { n.total_events = n.survivor_events.length + n.z_events.length; n.both_roles = n.survivor_events.length > 0 && n.z_events.length > 0; }
// connected components over identity nodes using event edges
const adj = new Map(nodes.map((n) => [n.id, new Set()]));
const edgeByPair = new Map();
for (const r of rows) {
  const a = r.survivor.id, b = r.z.id;
  adj.get(a).add(b); adj.get(b).add(a);
  if (!edgeByPair.has(a + '|' + b)) edgeByPair.set(a + '|' + b, []);
  edgeByPair.get(a + '|' + b).push(r.seq);
}
const seen = new Set(), comps = [];
for (const n of nodes) {
  if (seen.has(n.id)) continue;
  const stack = [n.id], comp = [];
  seen.add(n.id);
  while (stack.length) { const x = stack.pop(); comp.push(x); for (const y of adj.get(x)) if (!seen.has(y)) { seen.add(y); stack.push(y); } }
  const compSet = new Set(comp);
  const evs = rows.filter((r) => compSet.has(r.survivor.id) || compSet.has(r.z.id)).map((r) => r.seq);
  comps.push({ nodes: comp, event_count: evs.length, events: evs, survivor_events: rows.filter((r) => compSet.has(r.survivor.id)).length, z_events: rows.filter((r) => compSet.has(r.z.id)).length });
}
comps.sort((a, b) => b.event_count - a.event_count);
const byP = new Map();
for (const n of nodes) { if (n.final_P !== null) { if (!byP.has(n.final_P)) byP.set(n.final_P, []); byP.get(n.final_P).push(n.id); } }
const pGroups = [...byP.entries()].map(([p, ids_]) => ({ final_P: p, identity_ids: ids_, count: ids_.length, roles: ids_.map((id) => { const n = ids.get(id); return { id, survivor_events: n.survivor_events.length, z_events: n.z_events.length, creation_seq: n.creation_seq, phase: n.phase }; }) }));
console.log(JSON.stringify({
  events: rows.length,
  unique_identities: nodes.length,
  survivor_ids: new Set(rows.map((r) => r.survivor.id)).size,
  z_ids: new Set(rows.map((r) => r.z.id)).size,
  both_role_ids: nodes.filter((n) => n.both_roles).map((n) => ({ id: n.id, s: n.survivor_events, z: n.z_events, creation_seq: n.creation_seq, phase: n.phase, final_P: n.final_P })),
  identity_event_reuse: nodes.map((n) => ({ id: n.id, total: n.total_events, s: n.survivor_events.length, z: n.z_events.length })).sort((a, b) => b.total - a.total).slice(0, 30),
  reuse_dist: nodes.reduce((a, n) => { const k = String(n.total_events); a[k] = (a[k] || 0) + 1; return a; }, {}),
  repeated_pairs: Object.entries(pairCounts).filter(([, c]) => c > 1).map(([p, c]) => ({ pair: p, count: c })),
  distinct_pairs: Object.keys(pairCounts).length,
  components: comps.map((c) => ({ n_nodes: c.nodes.length, nodes: c.nodes, event_count: c.event_count, s_events: c.survivor_events, z_events: c.z_events })),
  identity_P_groups: pGroups,
  identity_final_P_present: nodes.filter((n) => n.final_P !== null).length,
  unique_final_P: byP.size
}, null, 1));
fs.writeFileSync('/tmp/bc-scan.json', JSON.stringify({ rows, nodes, comps, pGroups, pairCounts, edgeByPair: [...edgeByPair.entries()] }, null, 1));
