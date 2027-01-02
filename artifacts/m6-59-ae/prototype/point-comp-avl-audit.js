'use strict';
/**
 * M6-59-AE — point_comp operational semantics audit on production AVL.
 */
const path = require('path');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const { AVL } = require(path.join(REPO, 'src/solver/defox/avl.js'));
function pointComp(a, b, eps) {
  const dx = a[0] - b[0], dy = a[1] - b[1];
  if (Math.abs(dy) > eps) return dy < 0 ? -1 : 1;
  if (Math.abs(dx) > eps) return dx < 0 ? -1 : 1;
  return 0;
}
function avlOrderSensitivity(A, B, C, eps) {
  const mk = (id, coord) => ({ id, c: coord });
  const comp = (x, y) => pointComp(x.c, y.c, eps);
  function run(order) {
    const t = new AVL(comp);
    const steps = [];
    for (const p of order) {
      const eq = t.insert(p);
      steps.push({ insert: p.id, merged_into: eq ? eq.id : null, size: t.length, iter: t.iter().map((x) => x.id) });
    }
    return { final_size: t.length, final_items: t.iter().map((x) => x.id), steps };
  }
  return {
    A: mk('A', A), B: mk('B', B), C: mk('C', C),
    cmp_AB: comp(mk('A', A), mk('B', B)),
    cmp_BC: comp(mk('B', B), mk('C', C)),
    cmp_AC: comp(mk('A', A), mk('C', C)),
    order_A_B_C: run([mk('A', A), mk('B', B), mk('C', C)]),
    order_B_A_C: run([mk('B', B), mk('A', A), mk('C', C)]),
    order_A_C_B: run([mk('A', A), mk('C', C), mk('B', B)])
  };
}
function searchNonTransitiveTriples(points, eps) {
  // points: [{id, coord, cluster?}]
  const cell = eps;
  const grid = new Map();
  const gkey = (gx, gy) => gx + ':' + gy;
  for (const p of points) {
    const gx = Math.floor(p.coord[0] / cell), gy = Math.floor(p.coord[1] / cell);
    if (!grid.has(gkey(gx, gy))) grid.set(gkey(gx, gy), []);
    grid.get(gkey(gx, gy)).push(p);
  }
  const pairs = [];
  for (const p of points) {
    const gx = Math.floor(p.coord[0] / cell), gy = Math.floor(p.coord[1] / cell);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const q of grid.get(gkey(gx + dx, gy + dy)) || []) {
        if (q.id <= p.id) continue;
        if (Math.abs(q.coord[0] - p.coord[0]) <= eps && Math.abs(q.coord[1] - p.coord[1]) <= eps) pairs.push([p.id, q.id]);
      }
    }
  }
  const idMap = new Map(points.map((p) => [p.id, p]));
  const adj = new Map();
  for (const [a, b] of pairs) {
    if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b); adj.get(b).push(a);
  }
  let tripleCount = 0;
  const samples = [];
  for (const [a, b] of pairs) {
    for (const cc of adj.get(b) || []) {
      if (cc === a) continue;
      const pa = idMap.get(a), pb = idMap.get(b), pc = idMap.get(cc);
      if (Math.abs(pc.coord[0] - pa.coord[0]) > eps || Math.abs(pc.coord[1] - pa.coord[1]) > eps) {
        tripleCount++;
        if (samples.length < 10) samples.push({ A: a, B: b, C: cc, coords: [pa.coord, pb.coord, pc.coord], clusters: [pa.cluster, pb.cluster, pc.cluster] });
      }
    }
  }
  return { point_count: points.length, pair_count: pairs.length, non_transitive_triple_count: tripleCount, samples };
}
module.exports = { pointComp, avlOrderSensitivity, searchNonTransitiveTriples };
