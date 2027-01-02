'use strict';
const path = require('path');
const crypto = require('crypto');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { AVL } = require(path.join(REPO, 'src/solver/defox/avl.js'));
const SNAP = require(path.join(ART, 'm6-59-ar', 'prototype', 'sweep-active-snapshot.js'));
const { pointComp } = SNAP;

class PNode { constructor(id, coord) { this.id = id; this.coord = coord; } toString() { return String(this.id); } }
function shuffle(arr, seed) {
  const a = arr.slice(); let s = seed >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]];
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
    { name: 'base', arr: base }, { name: 'reverse', arr: base.slice().reverse() },
    { name: 'by_id_asc', arr: byKey((x) => x.id) }, { name: 'by_id_desc', arr: byKey((x) => -x.id) },
    { name: 'by_x_asc_then_y', arr: byKey((x) => x.coord[0]) }, { name: 'by_y_asc_then_x', arr: byKey((x) => x.coord[1]) },
    { name: 'rotate_half', arr: rotate(Math.floor(n / 2)) }, { name: 'rotate_quarter', arr: rotate(Math.floor(n / 4)) },
    { name: 'rotate_3quarter', arr: rotate(Math.floor(3 * n / 4)) }
  ];
  for (let k = 1; k <= 16; k++) list.push({ name: 'shuffle_' + k, arr: shuffle(base, (seq * 2654435761 + k * 40503) >>> 0) });
  const seen = new Set(), out = [];
  for (const x of list) { const key = x.arr.map((p) => p.id).join(','); if (seen.has(key)) continue; seen.add(key); out.push(x); }
  return out;
}
function findNewVertexOutcomes(c, eps, af2) {
  const targetSeqs = af2.map((e) => e.seq);
  const replay = SNAP.replaySweepWithLogging(c.L, eps, { targetSeqs });
  const snapBySeq = new Map(replay.log.target_snapshots.map((s) => [s.seq, s]));
  const out = [];
  for (const ev of af2) {
    const snap = snapBySeq.get(ev.seq);
    if (!snap) throw new Error('no snap ' + ev.seq);
    const expectedIds = snap.active_before.map((x) => x.id).sort((a, b) => a - b);
    const orders = candidateOrders(snap.active_before, ev.seq);
    const news = [];
    for (const o of orders) {
      const t = new AVL((a, b) => pointComp(a.coord, b.coord, eps));
      let collision = null;
      for (const p of o.arr) { const ex = t.insert(new PNode(p.id, p.coord)); if (ex !== undefined) { collision = { inserted: p.id, merged_into: ex.id }; break; } }
      const ids = collision ? [] : t.iter().map((x) => x.id);
      const sorted = ids.slice().sort((a, b) => a - b);
      const exactSet = !collision && t.length === expectedIds.length && sorted.every((v, i) => v === expectedIds[i]);
      if (!exactSet) continue;
      const treeHash = crypto.createHash('sha256').update(t.str()).digest('hex');
      if (treeHash === snap.prod_tree_hash) continue;
      const res = t.insert(new PNode(ev.vertex, ev.coord));
      if (res === undefined) {
        news.push({ name: o.name, order_ids: o.arr.map((p) => p.id), order_ids_sha256: crypto.createHash('sha256').update(o.arr.map((p) => p.id).join(',')).digest('hex'), tree_hash: treeHash });
      }
    }
    if (news.length) out.push({ seq: ev.seq, vertex: ev.vertex, coord: ev.coord, survivor: ev.merged_into, z: ev.active_triples[0].z, active_size: snap.active_before.length, active_before_ids: snap.active_before.map((x) => x.id), new_vertex_orders: news });
  }
  return { replay, snapshots: replay.log.target_snapshots.length, out };
}
function snapshotLineEndpoints(L, eps) {
  const V = [[-Infinity, -Infinity]], VL = [[]];
  const Q = new AVL((vi, vj) => pointComp(V[vi], V[vj], eps));
  const activeSet = new Set();
  const snapshots = [];
  let insertSeq = 0;
  function qInsert(vi) {
    insertSeq++;
    const activeBefore = [...activeSet].map((id) => ({ id, coord: [V[id][0], V[id][1]] }));
    const res = Q.insert(vi);
    if (res === undefined) activeSet.add(vi);
    snapshots.push({ seq: insertSeq, vertex: vi, coord: [V[vi][0], V[vi][1]], activeBefore, result: res === undefined ? null : res });
    return res;
  }
  for (let li = 0; li < L.length; ++li) {
    let [p, q] = L[li];
    if (pointComp(p, q, eps) > 0) [p, q] = [q, p];
    [p, q].map((v) => {
      const vn = V.length; V.push(v); VL.push([]);
      const j = qInsert(vn);
      if (j == undefined) return vn;
      V.pop(); VL.pop(); return j;
    });
    // line geometry not needed for endpoint insert audit
  }
  return snapshots;
}
function lineEndpointOrders(active, seq) {
  const base = active.slice();
  const byKey = (fn) => base.slice().sort((a, b) => { const ka = fn(a), kb = fn(b); if (ka < kb) return -1; if (ka > kb) return 1; return a.id - b.id; });
  const n = base.length; const rotate = (k) => base.slice(k).concat(base.slice(0, k));
  return [
    { name: 'reverse', arr: base.slice().reverse() },
    { name: 'by_id_desc', arr: byKey((x) => -x.id) },
    { name: 'by_x_asc_then_y', arr: byKey((x) => x.coord[0]) },
    { name: 'by_y_asc_then_x', arr: byKey((x) => x.coord[1]) },
    { name: 'rotate_half', arr: rotate(Math.floor(n / 2)) },
    { name: 'shuffle_1', arr: shuffle(base, (seq * 2654435761 + 40503) >>> 0) },
    { name: 'shuffle_2', arr: shuffle(base, (seq * 2654435761 + 81006) >>> 0) }
  ];
}
function auditLineEndpoints(c, eps) {
  const snaps = snapshotLineEndpoints(c.L, eps);
  const merges = snaps.filter((s) => s.result !== null);
  let altEquivEvents = 0, altEquivTotal = 0;
  for (const s of merges) {
    const alts = s.activeBefore.filter((x) => x.id !== s.result && pointComp(s.coord, x.coord, eps) === 0);
    if (alts.length) { altEquivEvents++; altEquivTotal += alts.length; }
  }
  const orderSummary = { events_tested: 0, valid_events: 0, events_changed_target: 0, events_new_vertex: 0, events_same: 0, result_counts: {} };
  for (const s of merges) {
    const expected = s.activeBefore.map((x) => x.id).sort((a, b) => a - b);
    const orders = lineEndpointOrders(s.activeBefore, s.seq);
    orderSummary.events_tested++;
    let validCount = 0, changed = 0, newv = 0, same = 0;
    for (const o of orders) {
      const t = new AVL((a, b) => pointComp(a.coord, b.coord, eps));
      let collision = null;
      for (const p of o.arr) { const ex = t.insert(new PNode(p.id, p.coord)); if (ex !== undefined) { collision = { inserted: p.id, merged_into: ex.id }; break; } }
      const ids = collision ? [] : t.iter().map((x) => x.id);
      const sorted = ids.slice().sort((a, b) => a - b);
      const exactSet = !collision && t.length === expected.length && sorted.every((v, i) => v === expected[i]);
      if (!exactSet) continue;
      validCount++;
      const r = t.insert(new PNode(s.vertex, s.coord));
      const result = r === undefined ? 'NEW_VERTEX' : r.id;
      if (result === 'NEW_VERTEX') { newv++; orderSummary.result_counts.NEW_VERTEX = (orderSummary.result_counts.NEW_VERTEX || 0) + 1; }
      else if (result === s.result) { same++; orderSummary.result_counts.same_survivor = (orderSummary.result_counts.same_survivor || 0) + 1; }
      else { changed++; orderSummary.result_counts.other_existing = (orderSummary.result_counts.other_existing || 0) + 1; }
    }
    if (validCount) orderSummary.valid_events++;
    if (changed) orderSummary.events_changed_target++;
    if (newv) orderSummary.events_new_vertex++;
    if (same) orderSummary.events_same++;
  }
  return { inserts: snaps.length, merges: merges.length, news: snaps.length - merges.length, altEquivEvents, altEquivTotal, orderSummary };
}
module.exports = { findNewVertexOutcomes, auditLineEndpoints, PNode, candidateOrders, lineEndpointOrders };
