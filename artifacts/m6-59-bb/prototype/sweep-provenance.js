'use strict';
/**
 * M6-59-AF — Production sweep-order replay with Q/AVL operation logging.
 * Port of production conversion.js L_eps_2_V_EV_EL; logs comparator calls,
 * Q insert/merge/remove events, active Q epsilon-box neighborhoods and
 * non-transitive operational events. Does not modify src/.
 */
const path = require('path');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const { M } = require(path.join(REPO, 'src/solver/defox/math.js'));
const { AVL } = require(path.join(REPO, 'src/solver/defox/avl.js'));

function pointComp(a, b, eps) {
  const dx = a[0] - b[0], dy = a[1] - b[1];
  if (Math.abs(dy) > eps) return dy < 0 ? -1 : 1;
  if (Math.abs(dx) > eps) return dx < 0 ? -1 : 1;
  return 0;
}
class ActiveGrid {
  constructor(eps) { this.eps = eps; this.grid = new Map(); }
  key(x, y) { return Math.floor(x / this.eps) + ':' + Math.floor(y / this.eps); }
  add(id, coord) { const k = this.key(coord[0], coord[1]); if (!this.grid.has(k)) this.grid.set(k, new Set()); this.grid.get(k).add(id); }
  remove(id, coord) { const k = this.key(coord[0], coord[1]); const s = this.grid.get(k); if (s) s.delete(id); }
  queryBox(coord) {
    const gx = Math.floor(coord[0] / this.eps), gy = Math.floor(coord[1] / this.eps);
    const out = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const s = this.grid.get((gx + dx) + ':' + (gy + dy));
      if (s) for (const id of s) out.push(id);
    }
    return out;
  }
}
function replaySweepWithLogging(L, eps, opts = {}) {
  const targetSeqs = new Set(opts.targetSeqs || []);
  const log = {
    eps,
    q_insert_events: [],
    q_remove_events: [],
    comparator_calls_total: 0,
    comparator_calls_sample: [],
    merge_events: 0,
    insert_new_events: 0,
    nontransitive_merge_events: [],
    missed_equivalent_active_events: [],
    source_contexts: [],
    vertex_provenance: [],
    active_size_max: 0
  };
  const V = [[-Infinity, -Infinity]];
  const VL = [[]];
  const LV = [], LU = [], LA = [], LD = [];
  const point_comp = ([x1, y1], [x2, y2]) => {
    const dx = x1 - x2, dy = y1 - y2;
    return ((Math.abs(dy) > eps) ? ((dy < 0) ? -1 : 1) :
           ((Math.abs(dx) > eps) ? ((dx < 0) ? -1 : 1) : 0));
  };
  let currentInsertCompLog = [];
  let currentInsertId = null;
  const comparisonLogger = (vi, vj) => {
    const r = point_comp(V[vi], V[vj]);
    log.comparator_calls_total++;
    if (log.comparator_calls_sample.length < 200) log.comparator_calls_sample.push({ a: vi, b: vj, result: r });
    if (currentInsertId !== null) currentInsertCompLog.push({ a: vi, b: vj, result: r });
    return r;
  };
  const Q = new AVL(comparisonLogger);
  const activeGrid = new ActiveGrid(eps);
  let insertSeq = 0;
  function qInsert(vi, ctx) {
    insertSeq++;
    if (targetSeqs.has(insertSeq) && ctx) log.source_contexts.push({ seq: insertSeq, vertex: vi, ...ctx });
    currentInsertId = insertSeq;
    currentInsertCompLog = [];
    const beforeLen = Q.length;
    const res = Q.insert(vi);
    const coord = V[vi];
    const event = {
      seq: insertSeq, vertex: vi, coord, merged_into: res === undefined ? null : res,
      active_size_before: beforeLen, comparator_calls: currentInsertCompLog.length,
      comp0_nodes: currentInsertCompLog.filter((x) => x.result === 0).map((x) => x.a === vi ? x.b : x.a),
      comparator_trace: currentInsertCompLog.slice()
    };
    log.q_insert_events.push(event);
    if (res === undefined) {
      log.insert_new_events++;
      log.vertex_provenance.push({ id: vi, creation_seq: insertSeq, phase: ctx ? ctx.phase : 'unknown', coord: [coord[0], coord[1]], line_id: ctx && ctx.line_id, endpoint_index: ctx && ctx.endpoint_index, left_line_ids: ctx && ctx.left_line_ids, right_line_ids: ctx && ctx.right_line_ids, exact_x: ctx && ctx.x, current_vertex: ctx && ctx.current_vertex });
      activeGrid.add(vi, coord);
      // Any active epsilon-box-equivalent point not encountered on path?
      const box = activeGrid.queryBox(coord).filter((id) => id !== vi && pointComp(V[id], coord, eps) === 0);
      if (box.length > 0) {
        log.missed_equivalent_active_events.push({ seq: insertSeq, vertex: vi, coord, active_equivalent_vertices: box.slice(), comparator_trace: currentInsertCompLog.slice() });
      }
    } else {
      log.merge_events++;
      // Non-transitive operational event: merged with res, but active set contains z
      // with one epsilon-box equivalence true and the other false.
      const candidates = new Set(activeGrid.queryBox(coord).concat(activeGrid.queryBox(V[res])));
      const triples = [];
      for (const z of candidates) {
        if (z === res || z === vi) continue;
        const ab = pointComp(coord, V[res], eps) === 0;
        const bc = pointComp(V[res], V[z], eps) === 0;
        const ac = pointComp(coord, V[z], eps) === 0;
        if ((ab && bc && !ac) || (ab && !bc && ac)) triples.push({ z, z_coord: V[z], ab_zero: ab, bc_zero: bc, ac_zero: ac });
      }
      if (triples.length > 0) {
        log.nontransitive_merge_events.push({ seq: insertSeq, vertex: vi, coord, merged_into: res, merged_coord: V[res], active_triples: triples.slice(0, 10), active_size: Q.length });
      }
    }
    log.active_size_max = Math.max(log.active_size_max, Q.length);
    currentInsertId = null;
    currentInsertCompLog = [];
    return res;
  }
  function qRemoveNext() {
    const v = Q.remove_next(0);
    if (v !== undefined) activeGrid.remove(v, V[v]);
    log.q_remove_events.push(v);
    return v;
  }
  const line_intersect = ([x1, y1], [x2, y2], [x3, y3], [x4, y4]) => {
    const dx12 = x1 - x2, dx34 = x3 - x4;
    const dy12 = y1 - y2, dy34 = y3 - y4;
    const denom = dx12 * dy34 - dx34 * dy12;
    if (Math.abs(denom) < eps * eps) return undefined;
    const x = ((x1 * y2 - y1 * x2) * dx34 - (x3 * y4 - y3 * x4) * dx12) / denom;
    const y = ((x1 * y2 - y1 * x2) * dy34 - (x3 * y4 - y3 * x4) * dy12) / denom;
    return [x, y];
  };
  for (let li = 0; li < L.length; ++li) {
    let [p, q] = L[li];
    if (point_comp(p, q) > 0) [p, q] = [q, p];
    const [vi, vj] = [p, q].map((v, k) => {
      const vn = V.length;
      V.push(v); VL.push([]);
      const j = qInsert(vn, { phase: 'line_endpoint', line_id: li, endpoint_index: k, coord: [v[0], v[1]] });
      if (j == undefined) return vn;
      V.pop(); VL.pop();
      return j;
    });
    LV.push([vi, vj]);
    const d = M.sub(V[vj], V[vi]);
    const u = M.unit(d);
    LU.push(u);
    LA.push((d[1] < eps) ? 0 : M.angle(d));
    LD.push(M.dot(M.perp(u), V[vj]));
    VL[vi].push(li);
  }
  const [[x_min, y_min], [x_max, y_max]] = M.bounding_box(V.slice(1));
  const HEIGHT = y_max - y_min, WIDTH = x_max - x_min;
  const SCALE = (HEIGHT < WIDTH) ? WIDTH : HEIGHT;
  const SV = [[undefined, undefined]], SU = [[-1, 0]], SA = [Infinity], SD = [undefined], SL = [[]];
  const point_seg_dist = (vi, si) => SD[si] - M.dot(M.perp(SU[si]), V[vi]);
  const on_line = (vi, si) => (Math.abs(point_seg_dist(vi, si)) < eps);
  let curr;
  const seg_comp = (si, sj) => {
    const dj = point_seg_dist(curr, sj);
    if (Math.abs(dj) < eps) {
      if (si === sj) return 0;
      const pi = SV[si][1];
      if ((pi != null) && on_line(pi, sj)) return 0;
      return (SA[sj] - SA[si] > 0) ? 1 : -1;
    }
    return ((-dj) > 0) ? 1 : -1;
  };
  const T = new AVL(seg_comp);
  const VP = Array(V).fill();
  const P = [];
  while (Q.length > 0) {
    const vi = qRemoveNext();
    curr = vi;
    const v = V[vi];
    const S1 = [];
    SV[0][0] = vi;
    SD[0] = M.dot(M.perp(SU[0]), v);
    if (SA[T.prev(0)] == 0) S1.push(T.remove_prev(0));
    while (true) {
      const si = T.next(0);
      if ((si == undefined) || !on_line(curr, si)) break;
      S1.push(T.remove_next(0));
    }
    if ((VL[vi].length == 0) && (S1.length < 2)) {
      if (S1.length == 0) continue;
      const si = S1[0];
      let ends = false;
      for (const li of SL[si]) if (point_comp(V[LV[li][1]], V[vi]) <= 0) { ends = true; break; }
      if (!ends) { T.insert(si); continue; }
    }
    if (S1.length == 1) {
      const s0 = S1[0];
      let all_parallel = true;
      for (const ll of VL[vi]) if (!on_line(LV[ll][1], s0)) { all_parallel = false; break; }
      if (all_parallel) {
        T.insert(s0);
        for (const ll of VL[vi]) SL[s0].push(ll);
        continue;
      }
    }
    VP[vi] = P.length; P.push(v);
    for (const si of S1) {
      SV[si][1] = vi;
      for (const li of SL[si]) if (point_comp(V[LV[li][1]], V[vi]) > 0) VL[vi].push(li);
    }
    VL[vi].sort((i, j) => {
      const dj = M.distsq(v, V[LV[j][1]]), di = M.distsq(v, V[LV[i][1]]);
      return (dj == di) ? (i - j) : ((dj < di) ? -1 : 1);
    });
    for (const li of VL[vi]) {
      const si = SV.length;
      SV.push([vi, LV[li][1]]); SU.push(LU[li]); SA.push(LA[li]); SD.push(LD[li]); SL.push([li]);
      const sj = T.insert(si);
      if (sj != undefined) { SV.pop(); SU.pop(); SA.pop(); SD.pop(); SL.pop(); SL[sj].push(li); }
      else SV[si][1] = undefined;
    }
    const pairs = [];
    SA[0] = -1; pairs.push([T.prev(0), T.next(0)]);
    SA[0] = Infinity; pairs.push([T.prev(0), T.next(0)]);
    for (const [l, r] of pairs) {
      if ((l == undefined) || (r == undefined)) continue;
      const vl = SV[l][0], vr = SV[r][0];
      const x = line_intersect(V[vl], M.add(V[vl], M.mul(SU[l], SCALE)), V[vr], M.add(V[vr], M.mul(SU[r], SCALE)));
      if (x == undefined) continue;
      const c = point_comp(x, v);
      if (c == 0) continue;
      if ((c < 0) && ((x[1] - v[1]) < eps)) continue;
      const vx = V.length;
      V.push(x);
      const vj = qInsert(vx, { phase: 'intersection', l, r, x: [x[0], x[1]], left_line_ids: SL[l].slice(), right_line_ids: SL[r].slice(), left_vertex_ids: SV[l].slice(), right_vertex_ids: SV[r].slice(), current_vertex: v });
      if (vj != undefined) V.pop(); else VL.push([]);
    }
  }
  if (T.length != 0) return { status: 'leftover_segments', log };
  const X = [], X_map = new Map();
  for (let si = 1; si < SV.length; ++si) {
    const pp = SV[si].map((vi) => VP[vi]);
    if (pp[1] < pp[0]) pp.reverse();
    const k = M.encode(pp);
    let xi = X_map.get(k);
    if (xi == undefined) { xi = X.length; X.push([pp, []]); X_map.set(k, xi); }
    X[xi][1].push(...SL[si]);
  }
  X.sort(([[i1, j1]], [[i2, j2]]) => (i1 == i2) ? (j1 - j2) : (i1 - i2));
  const SP = X.map((x) => x[0]);
  const SE = X.map((x) => x[1].sort((a, b) => a - b));
  return { status: 'ok', P, SP, SE, log };
}
module.exports = { pointComp, replaySweepWithLogging };
