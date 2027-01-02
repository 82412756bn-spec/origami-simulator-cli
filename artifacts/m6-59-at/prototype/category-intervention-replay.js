'use strict';
/**
 * M6-59-AT — Persistent single-category intervention replay.
 * Derived from single-intervention-replay.js. At one target seq, rebuild Q from the
 * exact active node set in a qualified witness construction order, then insert the
 * pending vertex so production AVL returns undefined (NEW_VERTEX); continue sweep.
 */
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const { M } = require(path.join(REPO, 'src/solver/defox/math.js'));
const { AVL } = require(path.join(REPO, 'src/solver/defox/avl.js'));

function pointComp(a, b, eps) {
  const dx = a[0] - b[0], dy = a[1] - b[1];
  if (Math.abs(dy) > eps) return dy < 0 ? -1 : 1;
  if (Math.abs(dx) > eps) return dx < 0 ? -1 : 1;
  return 0;
}
function replayCategoryIntervention(L, eps, intervention) {
  const V = [[-Infinity, -Infinity]], VL = [[]];
  const LV = [], LU = [], LA = [], LD = [];
  const point_comp = ([x1, y1], [x2, y2]) => {
    const dx = x1 - x2, dy = y1 - y2;
    return ((Math.abs(dy) > eps) ? ((dy < 0) ? -1 : 1) : ((Math.abs(dx) > eps) ? ((dx < 0) ? -1 : 1) : 0));
  };
  const comparator = (vi, vj) => point_comp(V[vi], V[vj]);
  let Q = new AVL(comparator);
  let insertSeq = 0;
  let interventionApplied = false;
  let prodPrecheckSurvivor = null;
  let altPrecheckResult = null;
  function qInsert(vi) {
    insertSeq++;
    let res;
    if (intervention && insertSeq === intervention.seq) {
      prodPrecheckSurvivor = Q.insert(vi);
      if (prodPrecheckSurvivor !== intervention.expectedSurvivor) {
        throw new Error(`seq ${intervention.seq}: production precheck expected survivor ${intervention.expectedSurvivor}, got ${prodPrecheckSurvivor}`);
      }
      const alt = new AVL(comparator);
      for (const id of intervention.orderIds) {
        const r = alt.insert(id);
        if (r !== undefined) throw new Error(`seq ${intervention.seq}: witness order collision at ${id} -> ${r}`);
      }
      Q = alt;
      res = Q.insert(vi);
      altPrecheckResult = res === undefined ? 'NEW_VERTEX' : res;
      if (res !== undefined) throw new Error(`seq ${intervention.seq}: expected NEW_VERTEX, got ${res}`);
      interventionApplied = true;
      return undefined;
    }
    res = Q.insert(vi);
    return res;
  }
  function qRemoveNext() { return Q.remove_next(0); }
  const line_intersect = ([x1, y1], [x2, y2], [x3, y3], [x4, y4]) => {
    const dx12 = x1 - x2, dx34 = x3 - x4, dy12 = y1 - y2, dy34 = y3 - y4;
    const denom = dx12 * dy34 - dx34 * dy12;
    if (Math.abs(denom) < eps * eps) return undefined;
    const x = ((x1 * y2 - y1 * x2) * dx34 - (x3 * y4 - y3 * x4) * dx12) / denom;
    const y = ((x1 * y2 - y1 * x2) * dy34 - (x3 * y4 - y3 * x4) * dy12) / denom;
    return [x, y];
  };
  for (let li = 0; li < L.length; ++li) {
    let [p, q] = L[li];
    if (point_comp(p, q) > 0) [p, q] = [q, p];
    const [vi, vj] = [p, q].map((v) => {
      const vn = V.length; V.push(v); VL.push([]);
      const j = qInsert(vn);
      if (j == undefined) return vn;
      V.pop(); VL.pop(); return j;
    });
    LV.push([vi, vj]);
    const d = M.sub(V[vj], V[vi]);
    const u = M.unit(d);
    LU.push(u); LA.push((d[1] < eps) ? 0 : M.angle(d)); LD.push(M.dot(M.perp(u), V[vj]));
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
    const vi = qRemoveNext(); curr = vi; const v = V[vi];
    const S1 = []; SV[0][0] = vi; SD[0] = M.dot(M.perp(SU[0]), v);
    if (SA[T.prev(0)] == 0) S1.push(T.remove_prev(0));
    while (true) { const si = T.next(0); if ((si == undefined) || !on_line(curr, si)) break; S1.push(T.remove_next(0)); }
    if ((VL[vi].length == 0) && (S1.length < 2)) {
      if (S1.length == 0) continue;
      const si = S1[0]; let ends = false;
      for (const li of SL[si]) if (point_comp(V[LV[li][1]], V[vi]) <= 0) { ends = true; break; }
      if (!ends) { T.insert(si); continue; }
    }
    if (S1.length == 1) {
      const s0 = S1[0]; let all_parallel = true;
      for (const ll of VL[vi]) if (!on_line(LV[ll][1], s0)) { all_parallel = false; break; }
      if (all_parallel) { T.insert(s0); for (const ll of VL[vi]) SL[s0].push(ll); continue; }
    }
    VP[vi] = P.length; P.push(v);
    for (const si of S1) { SV[si][1] = vi; for (const li of SL[si]) if (point_comp(V[LV[li][1]], V[vi]) > 0) VL[vi].push(li); }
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
      const vx = V.length; V.push(x);
      const vj = qInsert(vx);
      if (vj != undefined) V.pop(); else VL.push([]);
    }
  }
  if (T.length != 0) return { status: 'leftover_segments', P: null, SP: null, SE: null, interventionApplied, prodPrecheckSurvivor, altPrecheckResult };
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
  return { status: 'ok', P, SP, SE, interventionApplied, prodPrecheckSurvivor, altPrecheckResult };
}
module.exports = { pointComp, replayCategoryIntervention };
