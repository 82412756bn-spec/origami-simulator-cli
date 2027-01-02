'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const { M } = require(path.join(REPO, 'src/solver/defox/math.js'));
const { AVL } = require(path.join(REPO, 'src/solver/defox/avl.js'));
const { loadCase } = require(path.join(REPO, 'artifacts/m6-59-d/pipeline.js'));
class PNode { constructor(id, coord) { this.id = id; this.coord = coord; } toString() { return String(this.id); } }
function pointComp(a, b, eps) { const dx = a[0] - b[0], dy = a[1] - b[1]; if (Math.abs(dy) > eps) return dy < 0 ? -1 : 1; if (Math.abs(dx) > eps) return dx < 0 ? -1 : 1; return 0; }
function snapshotLineEndpoints(L, eps) {
  const V = [[-Infinity, -Infinity]], VL = [[]];
  const point_comp = ([x1, y1], [x2, y2]) => pointComp([x1, y1], [x2, y2], eps);
  const Q = new AVL((vi, vj) => point_comp(V[vi], V[vj]));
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
    if (point_comp(p, q) > 0) [p, q] = [q, p];
    const [vi, vj] = [p, q].map((v) => {
      const vn = V.length; V.push(v); VL.push([]);
      const j = qInsert(vn);
      if (j == undefined) return vn;
      V.pop(); VL.pop(); return j;
    });
    // no need geometry for line endpoint audit
  }
  return snapshots;
}
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const snaps = snapshotLineEndpoints(c.L, eps);
console.log('snaps', snaps.length, 'merges', snaps.filter((s) => s.result !== null).length, 'news', snaps.filter((s) => s.result === null).length);
const merges = snaps.filter((s) => s.result !== null);
let altEquivEvents = 0, altEquivTotal = 0;
for (const s of merges) {
  const alts = s.activeBefore.filter((x) => x.id !== s.result && pointComp(s.coord, x.coord, eps) === 0);
  if (alts.length) { altEquivEvents++; altEquivTotal += alts.length; }
}
console.log('altEquivEvents', altEquivEvents, 'altEquivTotal', altEquivTotal);
function shuffle(arr, seed) { const a = arr.slice(); let s = seed >>> 0; for (let i = a.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function candidateOrders(active, seq) {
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
function testOrders(s, orders) {
  const expected = s.activeBefore.map((x) => x.id).sort((a, b) => a - b);
  const results = [];
  for (const o of orders) {
    const t = new AVL((a, b) => pointComp(a.coord, b.coord, eps));
    let collision = null;
    for (const p of o.arr) { const ex = t.insert(new PNode(p.id, p.coord)); if (ex !== undefined) { collision = { inserted: p.id, merged_into: ex.id }; break; } }
    const ids = collision ? [] : t.iter().map((x) => x.id);
    const sorted = ids.slice().sort((a, b) => a - b);
    const exactSet = !collision && t.length === expected.length && sorted.every((v, i) => v === expected[i]);
    let result = null;
    if (exactSet) { const r = t.insert(new PNode(s.vertex, s.coord)); result = r === undefined ? 'NEW_VERTEX' : r.id; }
    results.push({ name: o.name, exactSet, result, collision });
  }
  return results;
}
const orderSummary = { events_tested: 0, valid_events: 0, events_changed_target: 0, events_new_vertex: 0, events_same: 0, result_counts: {}, details: [] };
for (const s of merges) {
  const orders = candidateOrders(s.activeBefore, s.seq);
  const res = testOrders(s, orders);
  orderSummary.events_tested++;
  const valid = res.filter((r) => r.exactSet);
  if (!valid.length) continue;
  orderSummary.valid_events++;
  const changed = valid.filter((r) => r.result !== null && r.result !== s.result);
  const newv = valid.filter((r) => r.result === 'NEW_VERTEX');
  const same = valid.filter((r) => r.result === s.result);
  if (changed.length) orderSummary.events_changed_target++;
  if (newv.length) orderSummary.events_new_vertex++;
  if (same.length) orderSummary.events_same++;
  for (const r of valid) { const k = r.result === null ? 'null' : (r.result === 'NEW_VERTEX' ? 'NEW_VERTEX' : (r.result === s.result ? 'same_survivor' : 'other_existing')); orderSummary.result_counts[k] = (orderSummary.result_counts[k] || 0) + 1; }
  if ((changed.length || newv.length) && orderSummary.details.length < 20) orderSummary.details.push({ seq: s.seq, survivor: s.result, active_size: s.activeBefore.length, outcomes: valid.map((r) => ({ name: r.name, result: r.result })) });
}
console.log(JSON.stringify({ line_endpoint_inserts: snaps.length, merges: merges.length, news: snaps.length - merges.length, altEquivEvents, altEquivTotal, orderSummary }, null, 1));
fs.writeFileSync('/tmp/at-line-endpoint-audit.json', JSON.stringify({ snaps: snaps.map((s) => ({ seq: s.seq, vertex: s.vertex, coord: s.coord, result: s.result, active_size: s.activeBefore.length })), altEquivEvents, altEquivTotal, orderSummary }, null, 1));
