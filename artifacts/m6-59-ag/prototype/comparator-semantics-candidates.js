'use strict';
/**
 * M6-59-AG — Candidate semantics for ordering, geometric merge equivalence and representative selection.
 * Pure analysis prototypes; no production change.
 */
function currentPointComp(a, b, eps) {
  const dx = a[0] - b[0], dy = a[1] - b[1];
  if (Math.abs(dy) > eps) return dy < 0 ? -1 : 1;
  if (Math.abs(dx) > eps) return dx < 0 ? -1 : 1;
  return 0;
}
function pointCompWithIdTieBreak(A, B, eps) {
  const c = currentPointComp(A.coord, B.coord, eps);
  if (c !== 0) return c;
  return A.id < B.id ? -1 : A.id > B.id ? 1 : 0;
}
function exactCoordOrder(A, B) {
  if (A.coord[1] !== B.coord[1]) return A.coord[1] < B.coord[1] ? -1 : 1;
  if (A.coord[0] !== B.coord[0]) return A.coord[0] < B.coord[0] ? -1 : 1;
  return A.id < B.id ? -1 : A.id > B.id ? 1 : 0;
}
function gridOrder(A, B, eps) {
  const ax = Math.floor(A.coord[0] / eps), ay = Math.floor(A.coord[1] / eps);
  const bx = Math.floor(B.coord[0] / eps), by = Math.floor(B.coord[1] / eps);
  if (ay !== by) return ay < by ? -1 : 1;
  if (ax !== bx) return ax < bx ? -1 : 1;
  return A.id < B.id ? -1 : A.id > B.id ? 1 : 0;
}
function orderCounterexamples(eps) {
  // Current point_comp equality non-transitive A~B, B~C, A !~ C.
  const A = [0, 0], B = [eps * 0.9, 0], C = [eps * 1.8, 0];
  // point_comp + id tie-break ordering cycle: choose ids A=1,B=2,C=3 and coords A=.9eps,B=0,C=-.9eps
  const X = { id: 1, coord: [eps * 0.9, 0] };
  const Y = { id: 2, coord: [0, 0] };
  const Z = { id: 3, coord: [-eps * 0.9, 0] };
  return {
    current_equality_nontransitive: {
      A, B, C,
      cmp_AB: currentPointComp(A, B, eps), cmp_BC: currentPointComp(B, C, eps), cmp_AC: currentPointComp(A, C, eps),
      violated: currentPointComp(A, B, eps) === 0 && currentPointComp(B, C, eps) === 0 && currentPointComp(A, C, eps) !== 0
    },
    point_comp_id_tiebreak_ordering_cycle: {
      X, Y, Z,
      cmp_XY: pointCompWithIdTieBreak(X, Y, eps),
      cmp_YZ: pointCompWithIdTieBreak(Y, Z, eps),
      cmp_ZX: pointCompWithIdTieBreak(Z, X, eps),
      note: 'X<Y and Y<Z (by id tie-break) while Z<X by primary coordinate -> ordering transitivity violates if coords saturate chain, demonstrating tie-break is not a fix by itself',
      violated: pointCompWithIdTieBreak(X, Y, eps) < 0 && pointCompWithIdTieBreak(Y, Z, eps) < 0 && pointCompWithIdTieBreak(Z, X, eps) < 0
    }
  };
}
function epsilonClosureStats(points, eps) {
  const parent = points.map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[b] = a; };
  const cell = eps, grid = new Map(); const gkey = (x, y) => Math.floor(x / cell) + ':' + Math.floor(y / cell);
  for (const p of points) { const k = gkey(p.coord[0], p.coord[1]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  let pairs = 0;
  for (const p of points) {
    const gx = Math.floor(p.coord[0] / cell), gy = Math.floor(p.coord[1] / cell);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const q of grid.get((gx + dx) + ':' + (gy + dy)) || []) {
      if (q.id <= p.id) continue;
      if (Math.abs(q.coord[0] - p.coord[0]) <= eps && Math.abs(q.coord[1] - p.coord[1]) <= eps) { pairs++; uni(p.id, q.id); }
    }
  }
  const sizes = new Map();
  for (let i = 0; i < points.length; i++) { const r = find(i); sizes.set(r, (sizes.get(r) || 0) + 1); }
  const vals = [...sizes.values()].sort((a, b) => b - a);
  return { point_count: points.length, epsilon_pairs: pairs, component_count: vals.length, max_component_size: vals[0] || 0, top_sizes: vals.slice(0, 10) };
}
function gridBucketStats(points, eps) {
  const buckets = new Map();
  for (const p of points) {
    const k = Math.floor(p.coord[0] / eps) + ':' + Math.floor(p.coord[1] / eps);
    buckets.set(k, (buckets.get(k) || 0) + 1);
  }
  const vals = [...buckets.values()].sort((a, b) => b - a);
  return { point_count: points.length, bucket_count: buckets.size, max_bucket_size: vals[0] || 0, top_sizes: vals.slice(0, 10) };
}
function candidateRepresentative(candidates, rule) {
  const c = candidates.slice();
  if (rule === 'min_coord') return c.sort((a, b) => a.coord[1] - b.coord[1] || a.coord[0] - b.coord[0] || a.id - b.id)[0];
  if (rule === 'min_id') return c.sort((a, b) => a.id - b.id)[0];
  return null;
}
module.exports = { currentPointComp, pointCompWithIdTieBreak, exactCoordOrder, gridOrder, orderCounterexamples, epsilonClosureStats, gridBucketStats, candidateRepresentative };
