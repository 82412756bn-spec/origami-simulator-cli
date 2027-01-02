'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { AVL } = require(path.join(REPO, 'src/solver/defox/avl.js'));
const SNAP = require('./sweep-active-snapshot.js');
const SW = require(path.join(ART, 'm6-59-af', 'prototype', 'sweep-order-replay.js'));
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const af2 = fs.readFileSync(path.join(ART, 'm6-59-af', 'af2-nontransitive-merge-events.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const targetSeqs = af2.map((e) => e.seq);
const replay = SNAP.replaySweepWithLogging(c.L, eps, { targetSeqs });
const snapBySeq = new Map(replay.log.target_snapshots.map((s) => [s.seq, s]));
console.log('snapshots', replay.log.target_snapshots.length, 'seqs', targetSeqs.length, 'status', replay.status);

class PNode {
  constructor(id, coord) { this.id = id; this.coord = coord; }
  toString() { return String(this.id); }
}
function shuffle(arr, seed) {
  const a = arr.slice(); let s = seed >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function candidateOrders(active, seq) {
  const base = active.slice();
  const byKey = (fn) => base.slice().sort((a, b) => {
    const ka = fn(a), kb = fn(b);
    if (ka < kb) return -1; if (ka > kb) return 1;
    return a.id - b.id;
  });
  const n = base.length;
  const rotate = (k) => base.slice(k).concat(base.slice(0, k));
  const list = [
    { name: 'base', arr: base },
    { name: 'reverse', arr: base.slice().reverse() },
    { name: 'by_id_asc', arr: byKey((x) => x.id) },
    { name: 'by_id_desc', arr: byKey((x) => -x.id) },
    { name: 'by_x_asc_then_y', arr: byKey((x) => x.coord[0]) },
    { name: 'by_y_asc_then_x', arr: byKey((x) => x.coord[1]) },
    { name: 'rotate_half', arr: rotate(Math.floor(n / 2)) },
    { name: 'rotate_quarter', arr: rotate(Math.floor(n / 4)) },
    { name: 'rotate_3quarter', arr: rotate(Math.floor(3 * n / 4)) }
  ];
  for (let k = 1; k <= 16; k++) list.push({ name: 'shuffle_' + k, arr: shuffle(base, (seq * 2654435761 + k * 40503) >>> 0) });
  // dedupe by id sequence
  const seen = new Set(), out = [];
  for (const x of list) {
    const key = x.arr.map((p) => p.id).join(',');
    if (seen.has(key)) continue;
    seen.add(key); out.push(x);
  }
  return out;
}
function evalOrder(snapshot, order, pendingId, pendingCoord, zIds, survivor, expectedIds, prodHash) {
  const comp = (a, b) => SNAP.pointComp(a.coord, b.coord, eps);
  const t = new AVL(comp);
  let collision = null;
  for (const p of order) {
    const node = new PNode(p.id, p.coord);
    const ex = t.insert(node);
    if (ex !== undefined) { collision = { inserted: p.id, merged_into: ex.id }; break; }
  }
  const ids = collision ? [] : t.iter().map((x) => x.id);
  const sorted = ids.slice().sort((a, b) => a - b);
  const exactSet = !collision && t.length === expectedIds.length && sorted.every((v, i) => v === expectedIds[i]);
  let treeHash = null, result = null;
  if (exactSet) {
    treeHash = crypto.createHash('sha256').update(t.str()).digest('hex');
    const res = t.insert(new PNode(pendingId, pendingCoord));
    result = res === undefined ? 'NEW_VERTEX' : res.id;
  }
  const differentTree = exactSet && treeHash !== prodHash;
  return { exactSet, collision, treeHash, differentTree, result };
}
const summary = [];
for (const ev of af2) {
  const snap = snapBySeq.get(ev.seq);
  if (!snap) throw new Error('no snapshot ' + ev.seq);
  if (snap.vertex !== ev.vertex) throw new Error('vertex mismatch ' + ev.seq);
  const expectedIds = snap.active_before.map((x) => x.id).sort((a, b) => a - b);
  const zIds = ev.active_triples.map((t) => t.z);
  const orders = candidateOrders(snap.active_before, ev.seq);
  const outcomes = [];
  for (const o of orders) {
    const r = evalOrder(snap, o.arr, ev.vertex, ev.coord, zIds, ev.merged_into, expectedIds, snap.prod_tree_hash);
    // only record aggregate; examples later
    outcomes.push({ name: o.name, ...r });
  }
  const valid = outcomes.filter((x) => x.exactSet);
  const validDiff = valid.filter((x) => x.differentTree);
  const zHits = validDiff.filter((x) => x.result !== null && zIds.includes(x.result));
  const nonBaseZHits = zHits.filter((x) => x.name !== 'base');
  const changed = validDiff.filter((x) => x.result !== null && x.result !== ev.merged_into);
  const otherHits = validDiff.filter((x) => x.result !== null && x.result !== ev.merged_into && !zIds.includes(x.result));
  const newHits = validDiff.filter((x) => x.result === 'NEW_VERTEX');
  const sameHits = validDiff.filter((x) => x.result === ev.merged_into);
  const base = outcomes.find((x) => x.name === 'base');
  summary.push({
    seq: ev.seq, active_size: snap.active_before.length, active_size_expected: ev.active_size,
    prod_tree_hash: snap.prod_tree_hash, orders_tried: orders.length,
    valid_exact_set_count: valid.length, valid_different_tree_count: validDiff.length,
    base_exact_set: base.exactSet, base_different_tree: base.differentTree, base_result: base.result,
    z_hit_count: zHits.length, nonbase_z_hit_count: nonBaseZHits.length,
    changed_target_count: changed.length, other_hit_count: otherHits.length, new_vertex_count: newHits.length,
    same_survivor_count: sameHits.length,
    z_example: (nonBaseZHits[0] || zHits[0]) ? { name: (nonBaseZHits[0] || zHits[0]).name, result: (nonBaseZHits[0] || zHits[0]).result } : null,
    changed_example: changed[0] ? { name: changed[0].name, result: changed[0].result } : null,
    collision_orders: outcomes.filter((x) => !x.exactSet).length,
    collision_sample: outcomes.find((x) => !x.exactSet) || null
  });
}
const zReach = summary.filter((s) => s.z_hit_count > 0);
const changed = summary.filter((s) => s.changed_target_count > 0);
const anyValidDiff = summary.filter((s) => s.valid_different_tree_count > 0);
console.log(JSON.stringify({
  events: summary.length,
  active_size_match_all: summary.every((s) => s.active_size === s.active_size_expected),
  events_with_valid_different_tree: anyValidDiff.length,
  events_with_z_hit: zReach.length,
  events_with_nonbase_z_hit: summary.filter((s) => s.nonbase_z_hit_count > 0).length,
  events_with_any_target_change: changed.length,
  totals: {
    valid_exact_set: summary.reduce((a, s) => a + s.valid_exact_set_count, 0),
    valid_different_tree: summary.reduce((a, s) => a + s.valid_different_tree_count, 0),
    z_hits: summary.reduce((a, s) => a + s.z_hit_count, 0),
    nonbase_z_hits: summary.reduce((a, s) => a + s.nonbase_z_hit_count, 0),
    changed_targets: summary.reduce((a, s) => a + s.changed_target_count, 0),
    other_hits: summary.reduce((a, s) => a + s.other_hit_count, 0),
    new_vertex: summary.reduce((a, s) => a + s.new_vertex_count, 0),
    same_survivor: summary.reduce((a, s) => a + s.same_survivor_count, 0)
  },
  samples: summary.slice(0, 5)
}, null, 1));
