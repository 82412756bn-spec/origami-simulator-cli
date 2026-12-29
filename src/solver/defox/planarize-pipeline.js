/**
 * planarize-pipeline —— 暴力平面化的完整流水线（实验，不接入主流程）
 *
 * 阶段：
 *   1. mergeCollinear  共线重叠合并（按方向桶 + rho 聚类 + 区间贪心合并，保留原始端点）
 *   2. planarizeLines  暴力平面化（见 planarize-bruteforce.js）
 *   3. repairSnap      proper 交点吸附到最近端点（< τ）并切分另一条边，迭代到 interior=0
 *   4. tSplit          T 型接点：顶点落在边上（< τ）→ 切边，迭代到 0
 *   5. dedupeEdges     去重（无序端点对）
 *   6. validate        验收：interior=0 · deg0/deg1/zero=0 · euler==c · halfedge == CP + 1
 *
 * 每个阶段返回计数（report），断言失败即 throw。
 */

'use strict';

const { planarizeLines } = require('./planarize-bruteforce');
const { X } = require('./conversion');
const { M } = require('./math');

// fold → 线段列表（Vf 的 undefined 在源头补全；无 face 的 fold 直接用原始坐标）
function foldToLines(fold) {
  const V2 = fold.vertices_coords.map((q) => [q[0], q[1]]);
  let Vf;
  if (!fold.faces_vertices || fold.faces_vertices.length === 0) {
    Vf = V2.slice();
  } else {
    [Vf] = X.V_FV_EV_EA_2_Vf_Ff(V2, fold.faces_vertices, fold.edges_vertices, fold.edges_assignment);
    for (let i = 0; i < Vf.length; i++) if (Vf[i] === undefined) Vf[i] = V2[i];
  }
  return fold.edges_vertices.map((e) => M.expand(e, Vf));
}

function mergeCollinear(L, eps) {
  const groups = new Map();
  for (let i = 0; i < L.length; i++) {
    const [a, b] = L[i];
    const ang = Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) * 1e6);
    if (!groups.has(ang)) groups.set(ang, []);
    groups.get(ang).push(i);
  }
  const out = [];
  for (const via of groups.values()) {
    const [a0, b0] = L[via[0]];
    let ux = b0[0] - a0[0], uy = b0[1] - a0[1];
    const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
    const nx = -uy, ny = ux;
    const rows = via.map((i) => {
      const [a, b] = L[i];
      const rho = a[0] * nx + a[1] * ny;
      const ta = a[0] * ux + a[1] * uy, tb = b[0] * ux + b[1] * uy;
      return { rho, ta, tb, a, b };
    });
    rows.sort((x, y) => x.rho - y.rho);
    let cl = [rows[0]];
    const flush = (c) => {
      const iv = c.map((r) => (r.ta <= r.tb
        ? { lo: r.ta, hi: r.tb, pLo: r.a, pHi: r.b }
        : { lo: r.tb, hi: r.ta, pLo: r.b, pHi: r.a })).sort((x, y) => x.lo - y.lo);
      let cur = Object.assign({}, iv[0]);
      for (let q = 1; q < iv.length; q++) {
        if (iv[q].lo <= cur.hi + eps) { if (iv[q].hi > cur.hi) { cur.hi = iv[q].hi; cur.pHi = iv[q].pHi; } }
        else { out.push([cur.pLo, cur.pHi]); cur = Object.assign({}, iv[q]); }
      }
      out.push([cur.pLo, cur.pHi]);
    };
    for (let q = 1; q < rows.length; q++) {
      if (rows[q].rho - cl[cl.length - 1].rho <= eps) cl.push(rows[q]);
      else { flush(cl); cl = [rows[q]]; }
    }
    flush(cl);
  }
  return out;
}

function bboxScale(L) {
  let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
  for (const [a, b] of L) for (const q of [a, b]) {
    if (q[0] < xmin) xmin = q[0]; if (q[0] > xmax) xmax = q[0];
    if (q[1] < ymin) ymin = q[1]; if (q[1] > ymax) ymax = q[1];
  }
  return Math.hypot(xmax - xmin, ymax - ymin);
}

const orient2 = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
const sgn = (v) => (Math.abs(v) < 1e-12 ? 0 : (v > 0 ? 1 : -1));

/** grid-based proper interior intersections */
function interiorIntersections(P, SP, eps, scale) {
  const cell = Math.max(scale / 128, eps);
  const grid = new Map();
  for (let e = 0; e < SP.length; e++) {
    const [a, b] = SP[e];
    const x0 = Math.floor(Math.min(P[a][0], P[b][0]) / cell), x1 = Math.floor(Math.max(P[a][0], P[b][0]) / cell);
    const y0 = Math.floor(Math.min(P[a][1], P[b][1]) / cell), y1 = Math.floor(Math.max(P[a][1], P[b][1]) / cell);
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > 200) continue;
    for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
      const kk = gx + ':' + gy; if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(e);
    }
  }
  const stamp = new Int32Array(SP.length).fill(-1);
  const out = [];
  let pairs = 0;
  const test = (i, j) => {
    const [a, b] = SP[i], [c, d] = SP[j];
    if (a === c || a === d || b === c || b === d) return;
    const A = P[a], B = P[b], C = P[c], D = P[d];
    const o1 = orient2(A[0], A[1], B[0], B[1], C[0], C[1]);
    const o2 = orient2(A[0], A[1], B[0], B[1], D[0], D[1]);
    const o3 = orient2(C[0], C[1], D[0], D[1], A[0], A[1]);
    const o4 = orient2(C[0], C[1], D[0], D[1], B[0], B[1]);
    if (!(sgn(o1) * sgn(o2) < 0 && sgn(o3) * sgn(o4) < 0)) return;
    const den = (B[0] - A[0]) * (D[1] - C[1]) - (D[0] - C[0]) * (B[1] - A[1]);
    const t = ((C[0] - A[0]) * (D[1] - C[1]) - (C[1] - A[1]) * (D[0] - C[0])) / den;
    out.push({ i, j, p: [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])] });
  };
  for (let i = 0; i < SP.length; i++) {
    const [a, b] = SP[i];
    const x0 = Math.floor(Math.min(P[a][0], P[b][0]) / cell), x1 = Math.floor(Math.max(P[a][0], P[b][0]) / cell);
    const y0 = Math.floor(Math.min(P[a][1], P[b][1]) / cell), y1 = Math.floor(Math.max(P[a][1], P[b][1]) / cell);
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > 200) continue;
    for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
      const arr = grid.get(gx + ':' + gy);
      if (!arr) continue;
      for (const j of arr) {
        if (j <= i) continue;
        if (stamp[j] === i) continue;
        stamp[j] = i; pairs++;
        test(i, j);
      }
    }
  }
  interiorIntersections.lastPairs = pairs;
  return out;
}

function dedupeEdges(SP) {
  const seen = new Set(); const out = []; let dup = 0;
  for (const [a, b] of SP) {
    const kk = a < b ? a + '_' + b : b + '_' + a;
    if (seen.has(kk)) { dup++; continue; }
    seen.add(kk); out.push([a, b]);
  }
  return { SP: out, dup };
}

function angleOfEdges(P, e1, e2) {
  const dx1 = P[e1[1]][0] - P[e1[0]][0], dy1 = P[e1[1]][1] - P[e1[0]][1];
  const dx2 = P[e2[1]][0] - P[e2[0]][0], dy2 = P[e2[1]][1] - P[e2[0]][1];
  const m = Math.hypot(dx1, dy1) * Math.hypot(dx2, dy2);
  if (!m) return 0;
  const c = Math.min(1, Math.abs(dx1 * dx2 + dy1 * dy2) / m);
  return Math.acos(c) * 180 / Math.PI;
}

function overlapCheck(P, e1, e2, tol) {
  const [a, b] = e1, [c, d] = e2;
  const ux = P[d][0] - P[c][0], uy = P[d][1] - P[c][1];
  const L = Math.hypot(ux, uy); if (!L) return false;
  const d1 = Math.abs((P[a][0] - P[c][0]) * uy - (P[a][1] - P[c][1]) * ux) / L;
  const d2 = Math.abs((P[b][0] - P[c][0]) * uy - (P[b][1] - P[c][1]) * ux) / L;
  if (Math.max(d1, d2) > tol) return false;
  const t1 = (P[a][0] - P[c][0]) * ux + (P[a][1] - P[c][1]) * uy;
  const t2 = (P[b][0] - P[c][0]) * ux + (P[b][1] - P[c][1]) * uy;
  const lo = Math.max(0, Math.min(t1, t2)), hi = Math.min(L, Math.max(t1, t2));
  return hi - lo > tol;
}

function pointNearOtherEdge(P, SP, v, excludeSet, eps) {
  const p = P[v];
  for (let e = 0; e < SP.length; e++) {
    if (excludeSet.has(e)) continue;
    const [a, b] = SP[e];
    if (a === v || b === v) continue;
    const dx = P[b][0] - P[a][0], dy = P[b][1] - P[a][1];
    const L2 = dx * dx + dy * dy;
    if (L2 === 0) continue;
    const t = ((p[0] - P[a][0]) * dx + (p[1] - P[a][1]) * dy) / L2;
    if (t <= 0 || t >= 1) continue;
    const px = P[a][0] + t * dx, py = P[a][1] + t * dy;
    if (Math.hypot(p[0] - px, p[1] - py) <= eps) return e;
  }
  return -1;
}

function nearOverlapAny(P, SP, seg, excludeSet, eps) {
  const [a, b] = seg;
  for (let e = 0; e < SP.length; e++) {
    if (excludeSet.has(e)) continue;
    const [c, d] = SP[e];
    if (a === c || a === d || b === c || b === d) continue;
    if (overlapCheck(P, seg, SP[e], eps)) return e;
  }
  return -1;
}

function repairSnap(P, SP, eps, scale, maxIter = 10) {
  let hits0 = -1; let skippedNearParallel = 0; let rejected = 0;
  for (let it = 0; it < maxIter && it < 99; it++) {
    const hits = interiorIntersections(P, SP, eps, scale);
    if (hits.length === 0) return { SP, iters: it, hits0, skippedNearParallel, rejected };
    if (hits0 < 0) hits0 = hits.length;
    const toRemove = new Set(); const toAdd = [];
    let changed = 0;
    for (const h of hits) {
      if (toRemove.has(h.i) || toRemove.has(h.j)) continue;
      const [a, b] = SP[h.i], [c, d] = SP[h.j];
      let best = -1, bestD = Infinity;
      for (const e of [a, b, c, d]) {
        const dd = Math.hypot(P[e][0] - h.p[0], P[e][1] - h.p[1]);
        if (dd < bestD) { bestD = dd; best = e; }
      }
      if (bestD > eps * 2.5) continue;
      const endOfI = (best === a || best === b);
      const endOfJ = (best === c || best === d);
      let other = null, otherIdx = -1;
      if (endOfI && !endOfJ) { other = [c, d]; otherIdx = h.j; }
      else if (endOfJ && !endOfI) { other = [a, b]; otherIdx = h.i; }
      if (!other) continue;
      const excludeSet = new Set([h.i, h.j]);
      if (process.env.DFG_RULE4 !== '0') { const candEdge = pointNearOtherEdge(P, SP, best, excludeSet, eps / 2); if (candEdge >= 0) { rejected++; continue; } }
      if (process.env.DFG_OVL === '1' && (nearOverlapAny(P, SP, [other[0], best], excludeSet, eps) >= 0 || nearOverlapAny(P, SP, [best, other[1]], excludeSet, eps) >= 0)) { rejected++; continue; }
      toRemove.add(otherIdx);
      if (process.env.DFG_LOG && (other.includes(11990) || other.includes(15432) || best === 11990 || best === 15432)) { console.error('[DFG_LOG] it=' + it + ' hit=(' + h.i + ',' + h.j + ') best=' + best + ' other=' + JSON.stringify(other) + ' p=' + JSON.stringify(h.p)); console.error('[DFG_LOG] hitEdges=' + JSON.stringify([SP[h.i], SP[h.j]]) + ' hitCoords=' + JSON.stringify([SP[h.i], SP[h.j]].map((e) => [P[e[0]], P[e[1]]])) + ' overlaps=' + JSON.stringify([overlapCheck(P, [other[0], best], (otherIdx === h.j) ? SP[h.i] : SP[h.j], eps), overlapCheck(P, [best, other[1]], (otherIdx === h.j) ? SP[h.i] : SP[h.j], eps)])); }
      toAdd.push([other[0], best], [best, other[1]]);
      changed++;
    }
    if (changed === 0) return { SP, iters: it, hits0, stuck: hits.length, rejected };
    SP = SP.filter((_, k) => !toRemove.has(k)).concat(toAdd);
  }
  throw new Error('repairSnap: max iterations reached');
}

function tSplit(P, SP, eps, scale, maxIter = 10) {
  let total = 0; let prevSplits = Infinity;
  for (let it = 0; it < maxIter; it++) {
    const cell = Math.max(scale / 256, eps);
    const vgrid = new Map();
    for (let v = 0; v < P.length; v++) {
      const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell);
      const kk = gx + ':' + gy;
      if (!vgrid.has(kk)) vgrid.set(kk, []);
      vgrid.get(kk).push(v);
    }
    const toRemove = new Set(); const toAdd = [];
    let splits = 0;
    for (let e = 0; e < SP.length; e++) {
      if (toRemove.has(e)) continue;
      const [a, b] = SP[e];
      const ax = P[a][0], ay = P[a][1], bx = P[b][0], by = P[b][1];
      const dx = bx - ax, dy = by - ay; const L2e = dx * dx + dy * dy;
      if (L2e === 0) continue;
      const x0 = Math.floor((Math.min(ax, bx) - eps) / cell), x1 = Math.floor((Math.max(ax, bx) + eps) / cell);
      const y0 = Math.floor((Math.min(ay, by) - eps) / cell), y1 = Math.floor((Math.max(ay, by) + eps) / cell);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > 200) continue;
      let hitV = -1;
      for (let gx = x0; gx <= x1 && hitV < 0; gx++) for (let gy = y0; gy <= y1 && hitV < 0; gy++) {
        const arr = vgrid.get(gx + ':' + gy); if (!arr) continue;
        for (const v of arr) {
          if (v === a || v === b) continue;
          const t = ((P[v][0] - ax) * dx + (P[v][1] - ay) * dy) / L2e;
          if (t <= 1e-9 || t >= 1 - 1e-9) continue;
          const px = ax + t * dx, py = ay + t * dy;
          if (Math.hypot(P[v][0] - px, P[v][1] - py) <= eps) { hitV = v; break; }
        }
      }
      if (hitV >= 0) { toRemove.add(e); toAdd.push([a, hitV], [hitV, b]); splits++; }
    }
    if (splits === 0) return { SP, iters: it, total };
    if (splits >= prevSplits) throw new Error('tSplit divergent: it ' + it + ' splits ' + splits + ' prev ' + prevSplits);
    prevSplits = splits;
    total += splits;
    SP = SP.filter((_, k) => !toRemove.has(k)).concat(toAdd);
  }
  throw new Error('tSplit: not converged after ' + maxIter + ' iterations (last total ' + total + ')');
}

function sliverCollapse(P, SP, eps, scale, tolMul = 2) {
  const hits = interiorIntersections(P, SP, eps, scale);
  const log = [];
  let edges = SP.map((e) => e.slice());
  const lenOf = (e) => Math.hypot(P[e[1]][0] - P[e[0]][0], P[e[1]][1] - P[e[0]][1]);
  let collapsed = 0, skippedW = 0, skippedEndContact = 0;
  for (const h of hits) {
    const i = h.i, j = h.j;
    const e1 = edges[i], e2 = edges[j];
    if (!e1 || !e2) continue;
    const l1 = lenOf(e1), l2 = lenOf(e2);
    const longIdx = l1 <= l2 ? j : i;
    const shortE = l1 <= l2 ? e1 : e2;
    const longE = l1 <= l2 ? e2 : e1;
    const [a, b] = shortE, [c, d] = longE;
    const dx = P[d][0] - P[c][0], dy = P[d][1] - P[c][1];
    const L2 = dx * dx + dy * dy;
    if (L2 === 0) continue;
    const distToLine = (p) => Math.abs((p[0] - P[c][0]) * dy - (p[1] - P[c][1]) * dx) / Math.sqrt(L2);
    const w = Math.max(distToLine(P[a]), distToLine(P[b]));
    const tA0 = ((P[a][0] - P[c][0]) * dx + (P[a][1] - P[c][1]) * dy) / L2;
    const tB0 = ((P[b][0] - P[c][0]) * dx + (P[b][1] - P[c][1]) * dy) / L2;
    if (tA0 < 0 || tA0 > 1 || tB0 < 0 || tB0 > 1) { skippedEndContact++; log.push({ hit: [i, j], skipped: 'end-contact', tA: +tA0.toFixed(4), tB: +tB0.toFixed(4), w_eps: +(w / eps).toFixed(2) }); continue; }
    if (w > tolMul * eps) { skippedW++; log.push({ hit: [i, j], skipped: 'w', w_eps: +(w / eps).toFixed(2) }); continue; }
    const tA = ((P[a][0] - P[c][0]) * dx + (P[a][1] - P[c][1]) * dy) / L2;
    const tB = ((P[b][0] - P[c][0]) * dx + (P[b][1] - P[c][1]) * dy) / L2;
    // 把短边端点投影到长边直线上
    P[a] = [P[c][0] + tA * dx, P[c][1] + tA * dy];
    P[b] = [P[c][0] + tB * dx, P[c][1] + tB * dy];
    // 在投影点处切分长边
    const items = [[tA, a], [tB, b]].sort((x, y) => x[0] - y[0]);
    edges[longIdx] = null;
    for (let k = 0; k + 1 <= 3; k++) {
      const chain = [c, items[0][1], items[1][1], d];
      const u = chain[k], v = chain[k + 1];
      if (u !== v) edges.push([u, v]);
    }
    collapsed++;
    log.push({ hit: [i, j], collapsed: true, w_eps: +(w / eps).toFixed(2), tA: +tA.toFixed(4), tB: +tB.toFixed(4) });
  }
  edges = edges.filter((e) => e !== null);
  const dd = dedupeEdges(edges);
  return { SP: dd.SP, dup: dd.dup, collapsed, skippedW, skippedEndContact, log };
}

function tSplit2(P, SP, eps, scale, maxIter = 10, T) {
  const TT = T === undefined ? 2 * eps : T;
  let total = 0, merged = 0, rejected = 0;
  for (let it = 0; it < maxIter; it++) {
    const cell = Math.max(TT, eps);
    const vgrid = new Map();
    for (let v = 0; v < P.length; v++) {
      const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell);
      const kk = gx + ':' + gy;
      if (!vgrid.has(kk)) vgrid.set(kk, []);
      vgrid.get(kk).push(v);
    }
    // find candidates [edgeIdx, vertex]
    const cands = [];
    for (let e = 0; e < SP.length; e++) {
      const [a, b] = SP[e];
      const ax = P[a][0], ay = P[a][1], bx = P[b][0], by = P[b][1];
      const dx = bx - ax, dy = by - ay; const L2e = dx * dx + dy * dy;
      if (L2e === 0) continue;
      const x0 = Math.floor((Math.min(ax, bx) - eps) / cell), x1 = Math.floor((Math.max(ax, bx) + eps) / cell);
      const y0 = Math.floor((Math.min(ay, by) - eps) / cell), y1 = Math.floor((Math.max(ay, by) + eps) / cell);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > 200) continue;
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
        const arr = vgrid.get(gx + ':' + gy); if (!arr) continue;
        for (const v of arr) {
          if (v === a || v === b) continue;
          const t = ((P[v][0] - ax) * dx + (P[v][1] - ay) * dy) / L2e;
          if (t <= 1e-9 || t >= 1 - 1e-9) continue;
          const px = ax + t * dx, py = ay + t * dy;
          if (Math.hypot(P[v][0] - px, P[v][1] - py) <= eps) { cands.push([e, v]); }
        }
      }
    }
    if (cands.length === 0) return { SP, iters: it, total, merged, rejected };

    let changed = false;
    // pass 1: merge snapped vertices (nearest other vertex within TT)
    const mergedInto = new Map();
    for (const [e, v] of cands) {
      if (mergedInto.has(v)) continue;
      const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell);
      let bestW = -1, bestD = TT;
      for (let dx2 = -1; dx2 <= 1; dx2++) for (let dy2 = -1; dy2 <= 1; dy2++) {
        const arr = vgrid.get((gx + dx2) + ':' + (gy + dy2)); if (!arr) continue;
        for (const w of arr) {
          if (w === v) continue;
          const dd = Math.hypot(P[v][0] - P[w][0], P[v][1] - P[w][1]);
          if (dd <= bestD) { bestD = dd; bestW = w; }
        }
      }
      if (bestW >= 0) mergedInto.set(v, bestW);
    }
    if (mergedInto.size > 0) {
      SP = SP.map(([a, b]) => [mergedInto.has(a) ? mergedInto.get(a) : a, mergedInto.has(b) ? mergedInto.get(b) : b])
        .filter(([a, b]) => a !== b);
      SP = dedupeEdges(SP).SP;
      merged += mergedInto.size;
      changed = true;
      continue;
    }

    // pass 2: split remaining candidates; reject those producing sub-edge < TT
    const toRemove = new Set(); const toAdd = [];
    let splits = 0;
    const candSet = new Set(cands.map(([, v]) => v));
    for (const [e, v] of cands) {
      if (mergedInto.has(v)) continue;
      if (toRemove.has(e)) continue;
      const [a, b] = SP[e];
      if (v === a || v === b) continue;
      const l1 = Math.hypot(P[v][0] - P[a][0], P[v][1] - P[a][1]);
      const l2 = Math.hypot(P[b][0] - P[v][0], P[b][1] - P[v][1]);
      if (Math.min(l1, l2) < TT) { rejected++; continue; }
      toRemove.add(e); toAdd.push([a, v], [v, b]); splits++;
    }
    if (splits > 0) {
      SP = SP.filter((_, i) => !toRemove.has(i)).concat(toAdd);
      SP = dedupeEdges(SP).SP;
      total += splits;
      changed = true;
    }
    if (!changed) return { SP, iters: it, total, merged, rejected };
  }
  throw new Error('tSplit2: not converged; total ' + total + ' merged ' + merged + ' rejected ' + rejected);
}

function tSplit3(P, SP, eps, scale, maxIter = 10, T) {
  const TT = T === undefined ? 2 * eps : T;
  let total = 0, merged = 0, rejected = 0;
  const cat = { A: 0, B: 0, C: 0 };
  for (let it = 0; it < maxIter; it++) {
    const cell = Math.max(TT, eps);
    const vgrid = new Map();
    for (let v = 0; v < P.length; v++) {
      const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell);
      const kk = gx + ':' + gy;
      if (!vgrid.has(kk)) vgrid.set(kk, []);
      vgrid.get(kk).push(v);
    }
    const cands = [];
    for (let e = 0; e < SP.length; e++) {
      const [a, b] = SP[e];
      const ax = P[a][0], ay = P[a][1], bx = P[b][0], by = P[b][1];
      const dx = bx - ax, dy = by - ay; const L2e = dx * dx + dy * dy;
      if (L2e === 0) continue;
      const x0 = Math.floor((Math.min(ax, bx) - eps) / cell), x1 = Math.floor((Math.max(ax, bx) + eps) / cell);
      const y0 = Math.floor((Math.min(ay, by) - eps) / cell), y1 = Math.floor((Math.max(ay, by) + eps) / cell);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > 200) continue;
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
        const arr = vgrid.get(gx + ':' + gy); if (!arr) continue;
        for (const v of arr) {
          if (v === a || v === b) continue;
          const t = ((P[v][0] - ax) * dx + (P[v][1] - ay) * dy) / L2e;
          if (t <= 1e-9 || t >= 1 - 1e-9) continue;
          const px = ax + t * dx, py = ay + t * dy;
          if (Math.hypot(P[v][0] - px, P[v][1] - py) <= eps) cands.push([e, v]);
        }
      }
    }
    if (cands.length === 0) return { SP, iters: it, total, merged, rejected, cat };

    // adjacency (for shared-edge test)
    const adj = new Map();
    for (const [a, b] of SP) {
      if (!adj.has(a)) adj.set(a, new Set());
      if (!adj.has(b)) adj.set(b, new Set());
      adj.get(a).add(b); adj.get(b).add(a);
    }

    // pass 1: merge only to non-adjacent vertices (and not the edge's own endpoints)
    const mergedInto = new Map();
    for (const [e, v] of cands) {
      if (mergedInto.has(v)) continue;
      const [a, b] = SP[e];
      const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell);
      let bestW = -1, bestD = TT;
      for (let dx2 = -1; dx2 <= 1; dx2++) for (let dy2 = -1; dy2 <= 1; dy2++) {
        const arr = vgrid.get((gx + dx2) + ':' + (gy + dy2)); if (!arr) continue;
        for (const w of arr) {
          if (w === v || w === a || w === b) continue;
          if (adj.get(v) && adj.get(v).has(w)) continue;     // 共享边 → 不走 merge
          const dd = Math.hypot(P[v][0] - P[w][0], P[v][1] - P[w][1]);
          if (dd <= bestD) { bestD = dd; bestW = w; }
        }
      }
      if (bestW >= 0) { mergedInto.set(v, bestW); cat.A++; }
    }
    if (mergedInto.size > 0) {
      SP = SP.map(([a, b]) => [mergedInto.has(a) ? mergedInto.get(a) : a, mergedInto.has(b) ? mergedInto.get(b) : b])
        .filter(([a, b]) => a !== b);
      SP = dedupeEdges(SP).SP;
      merged += mergedInto.size;
      continue;
    }

    // pass 2: split or reject (B) if sub-edge < TT
    const toRemove = new Set(); const toAdd = [];
    let splits = 0;
    for (const [e, v] of cands) {
      if (toRemove.has(e)) continue;
      const [a, b] = SP[e];
      if (v === a || v === b) continue;
      const l1 = Math.hypot(P[v][0] - P[a][0], P[v][1] - P[a][1]);
      const l2 = Math.hypot(P[b][0] - P[v][0], P[b][1] - P[v][1]);
      if (Math.min(l1, l2) < TT) { rejected++; cat.B++; continue; }
      toRemove.add(e); toAdd.push([a, v], [v, b]); splits++; cat.C++;
    }
    if (splits === 0 && rejected === 0) return { SP, iters: it, total, merged, rejected, cat };
    if (splits > 0) {
      SP = SP.filter((_, i) => !toRemove.has(i)).concat(toAdd);
      SP = dedupeEdges(SP).SP;
      total += splits;
    }
    if (splits === 0) return { SP, iters: it, total, merged, rejected, cat };
  }
  throw new Error('tSplit3: not converged; total ' + total + ' merged ' + merged + ' rejected ' + rejected + ' cat ' + JSON.stringify(cat));
}

function tSplit4(P, SP, eps, scale, maxIter = 20, T) {
  const TT = T === undefined ? 2 * eps : T;
  let total = 0, rejected = 0;
  for (let it = 0; it < maxIter; it++) {
    const cell = Math.max(scale / 256, eps);
    const vgrid = new Map();
    for (let v = 0; v < P.length; v++) {
      const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell);
      const kk = gx + ':' + gy;
      if (!vgrid.has(kk)) vgrid.set(kk, []);
      vgrid.get(kk).push(v);
    }
    const toRemove = new Set(); const toAdd = [];
    let splits = 0;
    // S1: fresh 边（本轮前序候选新增）在本轮跳过，下一轮重新扫描
    const freshPairs = new Set(); const pKey = (x, y) => (x < y ? x + '_' + y : y + '_' + x);
    for (let e = 0; e < SP.length; e++) {
      if (toRemove.has(e)) continue;
      const [a, b] = SP[e];
      const ax = P[a][0], ay = P[a][1], bx = P[b][0], by = P[b][1];
      const dx = bx - ax, dy = by - ay; const L2e = dx * dx + dy * dy;
      if (L2e === 0) continue;
      const x0 = Math.floor((Math.min(ax, bx) - eps) / cell), x1 = Math.floor((Math.max(ax, bx) + eps) / cell);
      const y0 = Math.floor((Math.min(ay, by) - eps) / cell), y1 = Math.floor((Math.max(ay, by) + eps) / cell);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > 200) continue;
      let hitV = -1;
      for (let gx = x0; gx <= x1 && hitV < 0; gx++) for (let gy = y0; gy <= y1 && hitV < 0; gy++) {
        const arr = vgrid.get(gx + ':' + gy); if (!arr) continue;
        for (const v of arr) {
          if (v === a || v === b) continue;
          const t = ((P[v][0] - ax) * dx + (P[v][1] - ay) * dy) / L2e;
          if (t <= 1e-9 || t >= 1 - 1e-9) continue;
          const px = ax + t * dx, py = ay + t * dy;
          if (Math.hypot(P[v][0] - px, P[v][1] - py) <= eps) { hitV = v; break; }
        }
      }
      if (hitV >= 0) {
        const l1 = Math.hypot(P[hitV][0] - ax, P[hitV][1] - ay);
        const l2 = Math.hypot(bx - P[hitV][0], by - P[hitV][1]);
        if (Math.min(l1, l2) < TT) { rejected++; continue; }
        if (freshPairs.has(pKey(a, b))) continue;
        freshPairs.add(pKey(a, hitV)); freshPairs.add(pKey(hitV, b));
        toRemove.add(e); toAdd.push([a, hitV], [hitV, b]); splits++;
      }
    }
    if (splits === 0) return { SP, iters: it, total, rejected };
    total += splits;
    SP = dedupeEdges(SP.filter((_, i) => !toRemove.has(i)).concat(toAdd)).SP;
  }
  throw new Error('tSplit4: not converged after ' + maxIter + ' iters; total ' + total + ' rejected ' + rejected);
}

function validate(P, SP, eps, scale) {
  const deg = new Array(P.length).fill(0);
  for (const [a, b] of SP) { deg[a]++; deg[b]++; }
  let deg0 = 0, deg1 = 0; for (const d of deg) { if (d === 0) deg0++; if (d === 1) deg1++; }
  let zero = 0; for (const [a, b] of SP) if (Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) < eps) zero++;
  const inter = interiorIntersections(P, SP, eps, scale).length;
  const par = Array.from({ length: P.length }, (_, i) => i);
  const find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (const [a, b] of SP) { const ra = find(a), rb = find(b); if (ra !== rb) par[rb] = ra; }
  const used = new Set(); for (const [a, b] of SP) { used.add(find(a)); used.add(find(b)); }
  const c = used.size;
  const ties = collectAngTies(P, SP).length;
  return { inter, deg0, deg1, zero, c, ties, V: P.length, E: SP.length };
}

function planarizeFull(L, eps) {
  const scale = bboxScale(L);
  const Lm = mergeCollinear(L, eps);
  let [P, SP] = planarizeLines(Lm, eps);
  const rep1 = repairSnap(P, SP, eps, scale);
  SP = rep1.SP;
  let d = dedupeEdges(SP); SP = d.SP;
  const sl = sliverCollapse(P, SP, eps, scale, 2);
  SP = sl.SP;
  d = dedupeEdges(SP); SP = d.SP;
  const t = tSplit4(P, SP.map((e) => e.slice()), eps, scale, 20, 2 * eps);
  SP = t.SP;
  d = dedupeEdges(SP); SP = d.SP;
  // proper 交叉（精确 orient2d 判出的）→ 切分（按边聚合全部交点，共点聚类，一次生成分段链）
  const sih = splitInteriorHits(P, SP, eps, scale);
  SP = sih.SP;
  // interior split 会新建顶点；新建点可能落在既有边上形成 T 型接触 → 再补一次 tSplit4
  d = dedupeEdges(SP); SP = d.SP;
  const t2 = tSplit4(P, SP.map((e) => e.slice()), eps, scale, 20, 2 * eps);
  SP = t2.SP;
  d = dedupeEdges(SP); SP = d.SP;
  const rt = repairTies(P, SP, eps);
  SP = rt.SP;
  const v = validate(P, SP, eps, scale);
  const cls = classifyShortTailCandidates(P, SP, eps, scale);
  const shortTailClasses = { trueTJunctions: cls.trueTJunctions.length, endpointNearMerge: cls.endpointNearMerge.length, validGridVertices: cls.validGridVertices.length, ambiguous: cls.ambiguous.length, isolatedVertices: cls.isolatedVertices.length };
  if (v.ties > 0) throw new Error('planarizeFull: ties ' + v.ties + ' remaining');
  const report = { scale, mergedLines: Lm.length, repairIters: rep1.iters, repairHits0: rep1.hits0,
    tSplitTotal: t.total, tSplitIters: t.iters, tSplit2Total: t2.total, tSplit2Rejected: t2.rejected, tSplit2Iters: t2.iters, dedupeDup: d.dup,
    contracted: rt.stat.contracted, deleted: rt.stat.deleted, repairTiesSplits: rt.stat.split || 0, repairTiesPasses: rt.stat.passes, shortTailClasses, ...v };
  return { P, SP, report };
}

// ---------------------------------------------------------------------------
// repairTies —— 角度 tie 修复（收缩三角环 + 删除同面边）
//   1) 角度 tie 顶点 v，相邻边 v–a / v–b 近乎共线
//      · a–b 有边且 |a–b| ≤ 2eps，公共邻居只有 v，一侧 face 长 3 → 收缩 a、b（中点）
//      · 否则如果 v–a 或 v–b 两侧同面（sameFace）→ 删掉这条长边（Euler +2, genus −1）
// ---------------------------------------------------------------------------
function buildRotation(P, SP) {
  const adj = P.map(() => []);
  for (const [a, b] of SP) { adj[a].push(b); adj[b].push(a); }
  return adj.map((nb, i) => nb.map((w) => [w, Math.atan2(P[w][1] - P[i][1], P[w][0] - P[i][0])])
    .sort((x, y) => x[1] - y[1]).map((x) => x[0]));
}

function collectAngTies(P, SP) {
  const adj = P.map(() => []);
  for (const [a, b] of SP) { adj[a].push(b); adj[b].push(a); }
  const out = [];
  for (let v = 0; v < P.length; v++) {
    if (adj[v].length < 2) continue;
    const list = adj[v].map((w) => [w, Math.atan2(P[w][1] - P[v][1], P[w][0] - P[v][0])]).sort((x, y) => x[1] - y[1]);
    let bi = -1, best = Infinity;
    for (let i = 0; i + 1 < list.length; i++) {
      const d = Math.abs(list[i + 1][1] - list[i][1]);
      if (d < best) { best = d; bi = i; }
    }
    if (best < 1e-9) out.push({ v, a: list[bi][0], b: list[bi + 1][0] });
  }
  return out;
}

function faceLenOfDart(P, VV, a, b) {
  const prev = (l, x) => { const i = l.indexOf(x); return l[(i - 1 + l.length) % l.length]; };
  let i = a, j = b, n = 0; const start = a + '>' + b;
  do { n++; const w = prev(VV[j], i); i = j; j = w; } while (i + '>' + j !== start && n < 100000);
  return n;
}

function sameFaceOfDart(P, VV, u, w) {
  const prev = (l, x) => { const i = l.indexOf(x); return l[(i - 1 + l.length) % l.length]; };
  let i = u, j = w, n = 0; const start = u + '>' + w;
  do {
    if (i === w && j === u) return true;
    n++; const k = prev(VV[j], i); i = j; j = k;
  } while (i + '>' + j !== start && n < 100000);
  return false;
}

function repairTies(P, SP, eps, maxPass = 200) {
  const stat = { contracted: 0, deleted: 0, passes: 0 };
  for (let pass = 0; pass < maxPass; pass++) {
    stat.passes = pass + 1;
    const ties = collectAngTies(P, SP);
    if (!ties.length) break;
    const adjS = new Map();
    for (const [a, b] of SP) {
      if (!adjS.has(a)) adjS.set(a, new Set());
      if (!adjS.has(b)) adjS.set(b, new Set());
      adjS.get(a).add(b); adjS.get(b).add(a);
    }
    const VV = buildRotation(P, SP);
    let changed = false;
    for (const { v, a, b } of ties) {
      const hasAB = adjS.get(a) && adjS.get(a).has(b);
      if (!hasAB) continue;
      const lab = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
      if (lab <= 2 * eps) {
        const common = [...adjS.get(a)].filter((z) => adjS.get(b).has(z));
        if (common.length === 1 && common[0] === v) {
          const f1 = faceLenOfDart(P, VV, a, b), f2 = faceLenOfDart(P, VV, b, a);
          if (f1 === 3 || f2 === 3) {
            P[a] = [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2];
            SP = dedupeEdges(SP.map(([x, y]) => [x === b ? a : x, y === b ? a : y])
              .filter(([x, y]) => x !== y)).SP;
            stat.contracted++; changed = true;
            break;
          }
        }
      }
    }
    if (changed) continue;
    // deletions: long edge of tie whose two sides are the same face
    for (const { v, a, b } of ties) {
      const lva = Math.hypot(P[a][0] - P[v][0], P[a][1] - P[v][1]);
      const lvb = Math.hypot(P[b][0] - P[v][0], P[b][1] - P[v][1]);
      const longEnd = lva >= lvb ? a : b;
      if (!(adjS.get(v) && adjS.get(v).has(longEnd))) continue;
      if (!sameFaceOfDart(P, VV, v, longEnd)) continue;
      const idx = SP.findIndex(([x, y]) => (x === v && y === longEnd) || (x === longEnd && y === v));
      if (idx < 0) continue;
      SP = SP.filter((_, i) => i !== idx);
      stat.deleted++; changed = true;
      break;
    }
    if (changed) continue; // A/B 有变化就进下一 pass（重建 adjS/VV）；无变化也继续到阶段 C
    // 阶段 C: 短端点落在长边内部 → 把长边在短端点处切开
    for (const { v, a, b } of ties) {
      const lva = Math.hypot(P[a][0] - P[v][0], P[a][1] - P[v][1]);
      const lvb = Math.hypot(P[b][0] - P[v][0], P[b][1] - P[v][1]);
      const longEnd = lva >= lvb ? a : b, shortEnd = lva >= lvb ? b : a;
      if (!(adjS.get(v) && adjS.get(v).has(longEnd))) continue;
      const dx = P[longEnd][0] - P[v][0], dy = P[longEnd][1] - P[v][1];
      const L2 = dx * dx + dy * dy;
      if (L2 === 0) continue;
      const t = ((P[shortEnd][0] - P[v][0]) * dx + (P[shortEnd][1] - P[v][1]) * dy) / L2;
      if (!(t > 0 && t < 1)) continue;
      const px = P[v][0] + t * dx, py = P[v][1] + t * dy;
      if (Math.hypot(P[shortEnd][0] - px, P[shortEnd][1] - py) > eps) continue;
      const idx = SP.findIndex(([x, y]) => (x === v && y === longEnd) || (x === longEnd && y === v));
      if (idx < 0) continue;
      SP = dedupeEdges(SP.filter((_, i) => i !== idx).concat([[v, shortEnd], [shortEnd, longEnd]])).SP;
      stat.split = (stat.split || 0) + 1;
      changed = true;
      break;
    }
    if (!changed) break;
  }
  return { SP, stat, ties: collectAngTies(P, SP).length };
}

module.exports = { splitInteriorHits, classifyShortTailCandidates, collapseShortTails, foldToLines, planarizeFull, sliverCollapse, tSplit2, tSplit3, tSplit4, mergeCollinear, interiorIntersections, validate, dedupeEdges,
  repairSnap, tSplit, bboxScale, repairTies, collectAngTies, buildRotation, faceLenOfDart, sameFaceOfDart };

function collapseShortTails(P, SP, eps, scale, TT, maxIter = 20) {
  const T = TT === undefined ? 2 * eps : TT;
  const stat = { collapsed: 0, iters: 0 };
  for (let it = 0; it < maxIter; it++) {
    const cell = Math.max(scale / 256, eps);
    const vgrid = new Map();
    for (let v = 0; v < P.length; v++) {
      if (P[v] === undefined) continue;
      const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell);
      const kk = gx + ':' + gy; if (!vgrid.has(kk)) vgrid.set(kk, []);
      vgrid.get(kk).push(v);
    }
    const repl = new Map();
    for (const [a, b] of SP) {
      const ax = P[a][0], ay = P[a][1], bx = P[b][0], by = P[b][1];
      const dx = bx - ax, dy = by - ay; const L2 = dx * dx + dy * dy;
      if (L2 === 0) continue;
      const x0 = Math.floor((Math.min(ax, bx) - eps) / cell), x1 = Math.floor((Math.max(ax, bx) + eps) / cell);
      const y0 = Math.floor((Math.min(ay, by) - eps) / cell), y1 = Math.floor((Math.max(ay, by) + eps) / cell);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > 200) continue;
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
        const arr = vgrid.get(gx + ':' + gy); if (!arr) continue;
        for (const v of arr) {
          if (v === a || v === b) continue;
          const t = ((P[v][0] - ax) * dx + (P[v][1] - ay) * dy) / L2;
          if (t <= 1e-9 || t >= 1 - 1e-9) continue;
          const px = ax + t * dx, py = ay + t * dy;
          if (Math.hypot(P[v][0] - px, P[v][1] - py) > eps) continue;
          const l1 = Math.hypot(P[v][0] - ax, P[v][1] - ay);
          const l2 = Math.hypot(bx - P[v][0], by - P[v][1]);
          if (Math.min(l1, l2) >= T) continue;
          const e = l1 <= l2 ? a : b;
          if (!repl.has(v)) repl.set(v, e);
        }
      }
    }
    if (!repl.size) break;
    SP = SP.map(([a, b]) => [repl.has(a) ? repl.get(a) : a, repl.has(b) ? repl.get(b) : b])
      .filter(([a, b]) => a !== b);
    SP = dedupeEdges(SP).SP;
    stat.collapsed += repl.size;
    stat.iters = it + 1;
  }
  return { SP, stat };
}

// 只读：短尾候选分类（不改 P / SP）
function classifyShortTailCandidates(P, SP, eps, scale, options = {}) {
  const TT = options.TT === undefined ? 2 * eps : options.TT;
  const adj = new Map();
  for (const [a, b] of SP) {
    if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b); adj.get(b).push(a);
  }
  const degOf = (v) => (adj.get(v) || []).length;
  const cell = Math.max(scale / 256, eps);
  const vgrid = new Map();
  for (let v = 0; v < P.length; v++) {
    if (P[v] === undefined) continue;
    const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell);
    const kk = gx + ':' + gy; if (!vgrid.has(kk)) vgrid.set(kk, []);
    vgrid.get(kk).push(v);
  }
  const out = { trueTJunctions: [], endpointNearMerge: [], validGridVertices: [], ambiguous: [], isolatedVertices: [] };
  const seen = new Set();
  for (const [a, b] of SP) {
    const ax = P[a][0], ay = P[a][1], bx = P[b][0], by = P[b][1];
    const dx = bx - ax, dy = by - ay; const L2 = dx * dx + dy * dy;
    if (L2 === 0) continue;
    const x0 = Math.floor((Math.min(ax, bx) - eps) / cell), x1 = Math.floor((Math.max(ax, bx) + eps) / cell);
    const y0 = Math.floor((Math.min(ay, by) - eps) / cell), y1 = Math.floor((Math.max(ay, by) + eps) / cell);
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > 200) continue;
    for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
      const arr = vgrid.get(gx + ':' + gy); if (!arr) continue;
      for (const v of arr) {
        if (v === a || v === b) continue;
        const t = ((P[v][0] - ax) * dx + (P[v][1] - ay) * dy) / L2;
        if (t <= 1e-9 || t >= 1 - 1e-9) continue;
        const px = ax + t * dx, py = ay + t * dy;
        const dist = Math.hypot(P[v][0] - px, P[v][1] - py);
        if (dist > eps) continue;
        const l1 = Math.hypot(P[v][0] - ax, P[v][1] - ay);
        const l2 = Math.hypot(bx - P[v][0], by - P[v][1]);
        const k = v + '|' + (a < b ? a + '_' + b : b + '_' + a);
        if (seen.has(k)) continue; seen.add(k);
        const deg = degOf(v);
        const ux = dx / Math.sqrt(L2), uy = dy / Math.sqrt(L2);
        let alignMax = 0;
        for (const w of (adj.get(v) || [])) {
          const wx = P[w][0] - P[v][0], wy = P[w][1] - P[v][1];
          const wn = Math.hypot(wx, wy); if (wn === 0) continue;
          const dot = Math.abs((wx * ux + wy * uy) / wn);
          if (dot > alignMax) alignMax = dot;
        }
        const cand = { v, a, b, deg, t, dist, l1, l2, alignMax };
        if (deg === 0) out.isolatedVertices.push(cand);
        else if (Math.min(l1, l2) >= TT) out.trueTJunctions.push(cand);
        else if (deg === 2 && alignMax > 0.9999) out.endpointNearMerge.push(cand);
        else if (deg >= 3) out.validGridVertices.push(cand);
        else out.ambiguous.push(cand);
      }
    }
  }
  return out;
}

// interior split 的完整版：按边聚合全部交点 → 共点聚类 → 按 t 排序 → 一次生成分段链
function splitInteriorHits(P, SP, eps, scale) {
  const hits = interiorIntersections(P, SP, eps, scale);
  if (!hits.length) return { SP, clusters: 0, hitPairs: 0 };
  const clusters = [];
  const clusterOf = (pt) => {
    for (const c of clusters) if (Math.hypot(c.p[0] - pt[0], c.p[1] - pt[1]) <= eps) return c;
    const c = { p: [pt[0], pt[1]] };
    clusters.push(c);
    return c;
  };
  const perEdge = new Map();
  for (const h of hits) {
    const c = clusterOf(h.p);
    if (c.id === undefined) { c.id = P.length; P.push([c.p[0], c.p[1]]); }
    for (const k of [h.i, h.j]) {
      const [a, b] = SP[k];
      const A = P[a], B = P[b];
      const dx = B[0] - A[0], dy = B[1] - A[1];
      const L2 = dx * dx + dy * dy;
      if (L2 === 0) continue;
      const t = ((c.p[0] - A[0]) * dx + (c.p[1] - A[1]) * dy) / L2;
      if (!(t > 1e-9 && t < 1 - 1e-9)) continue;
      if (!perEdge.has(k)) perEdge.set(k, new Map());
      perEdge.get(k).set(c.id, t);
    }
  }
  const out = [];
  for (let k = 0; k < SP.length; k++) {
    const [a, b] = SP[k];
    if (!perEdge.has(k)) { out.push([a, b]); continue; }
    const arr = [...perEdge.get(k)].map(([vid, t]) => ({ vid, t })).sort((x, y) => x.t - y.t);
    const chain = [a, ...arr.map((x) => x.vid), b];
    for (let i = 0; i + 1 < chain.length; i++) out.push([chain[i], chain[i + 1]]);
  }
  return { SP: dedupeEdges(out).SP, clusters: clusters.length, hitPairs: hits.length };
}
