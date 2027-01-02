'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { AVL } = require(path.join(REPO, 'src/solver/defox/avl.js'));
const SNAP = require(path.join(ART, 'm6-59-ar', 'prototype', 'sweep-active-snapshot.js'));
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const af2 = fs.readFileSync(path.join(ART, 'm6-59-af', 'af2-nontransitive-merge-events.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const targetSeqs = af2.map((e) => e.seq);
const replay = SNAP.replaySweepWithLogging(c.L, eps, { targetSeqs });
const snapBySeq = new Map(replay.log.target_snapshots.map((s) => [s.seq, s]));
class PNode { constructor(id, coord) { this.id = id; this.coord = coord; } toString() { return String(this.id); } }
function shuffle(arr, seed) { const a = arr.slice(); let s = seed >>> 0; for (let i = a.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function candidateOrders(active, seq) {
  const base = active.slice();
  const byKey = (fn) => base.slice().sort((a, b) => { const ka = fn(a), kb = fn(b); if (ka < kb) return -1; if (ka > kb) return 1; return a.id - b.id; });
  const n = base.length; const rotate = (k) => base.slice(k).concat(base.slice(0, k));
  const list = [
    { name: 'base', arr: base }, { name: 'reverse', arr: base.slice().reverse() },
    { name: 'by_id_asc', arr: byKey((x) => x.id) }, { name: 'by_id_desc', arr: byKey((x) => -x.id) },
    { name: 'by_x_asc_then_y', arr: byKey((x) => x.coord[0]) }, { name: 'by_y_asc_then_x', arr: byKey((x) => x.coord[1]) },
    { name: 'rotate_half', arr: rotate(Math.floor(n / 2)) }, { name: 'rotate_quarter', arr: rotate(Math.floor(n / 4)) }, { name: 'rotate_3quarter', arr: rotate(Math.floor(3 * n / 4)) }
  ];
  for (let k = 1; k <= 16; k++) list.push({ name: 'shuffle_' + k, arr: shuffle(base, (seq * 2654435761 + k * 40503) >>> 0) });
  const seen = new Set(), out = [];
  for (const x of list) { const key = x.arr.map((p) => p.id).join(','); if (seen.has(key)) continue; seen.add(key); out.push(x); }
  return out;
}
function evalOrder(order, pendingId, pendingCoord, expectedIds, prodHash) {
  const t = new AVL((a, b) => SNAP.pointComp(a.coord, b.coord, eps));
  let collision = null;
  for (const p of order) { const ex = t.insert(new PNode(p.id, p.coord)); if (ex !== undefined) { collision = { inserted: p.id, merged_into: ex.id }; break; } }
  const ids = collision ? [] : t.iter().map((x) => x.id);
  const sorted = ids.slice().sort((a, b) => a - b);
  const exactSet = !collision && t.length === expectedIds.length && sorted.every((v, i) => v === expectedIds[i]);
  let treeHash = null, result = null;
  if (exactSet) { treeHash = crypto.createHash('sha256').update(t.str()).digest('hex'); const res = t.insert(new PNode(pendingId, pendingCoord)); result = res === undefined ? 'NEW_VERTEX' : res.id; }
  return { exactSet, collision, treeHash, differentTree: exactSet && treeHash !== prodHash, result };
}
const out = [];
for (const ev of af2) {
  const snap = snapBySeq.get(ev.seq);
  if (!snap) throw new Error('no snap ' + ev.seq);
  const expectedIds = snap.active_before.map((x) => x.id).sort((a, b) => a - b);
  const orders = candidateOrders(snap.active_before, ev.seq);
  const news = [];
  for (const o of orders) {
    const r = evalOrder(o.arr, ev.vertex, ev.coord, expectedIds, snap.prod_tree_hash);
    if (r.exactSet && r.differentTree && r.result === 'NEW_VERTEX') news.push({ name: o.name, order_ids: o.arr.map((p) => p.id), order_ids_sha256: crypto.createHash('sha256').update(o.arr.map((p) => p.id).join(',')).digest('hex'), tree_hash: r.treeHash });
  }
  if (news.length) out.push({ seq: ev.seq, vertex: ev.vertex, coord: ev.coord, survivor: ev.merged_into, z: ev.active_triples[0].z, active_size: snap.active_before.length, active_before_ids: snap.active_before.map((x) => x.id), new_vertex_orders: news });
}
console.log(JSON.stringify({ totalEventsWithNew: out.length, totalNewOutcomes: out.reduce((a, x) => a + x.new_vertex_orders.length, 0), events: out.map((x) => ({ seq: x.seq, survivor: x.survivor, z: x.z, active_size: x.active_size, new_orders: x.new_vertex_orders.length, witness: x.new_vertex_orders[0].name })) }, null, 1));
fs.writeFileSync('/tmp/at-new-vertex-scan.json', JSON.stringify(out, null, 1));
