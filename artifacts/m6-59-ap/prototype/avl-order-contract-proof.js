'use strict';
/**
 * M6-59-AP — point_comp ordering contract & AVL path-sensitivity proof helpers.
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
function contractCounterexamples(eps) {
  const eqA = [-2.5 * eps, -2.5 * eps], eqB = [-2.5 * eps, -1.5 * eps], eqC = [-2.5 * eps, -0.5 * eps];
  const cycA = [-2.5 * eps, -0.5 * eps], cycB = [-0.5 * eps, -1.5 * eps], cycC = [1.5 * eps, -2.5 * eps];
  return {
    eps,
    equality_nontransitive: {
      A: eqA, B: eqB, C: eqC,
      cmp_AB: pointComp(eqA, eqB, eps), cmp_BC: pointComp(eqB, eqC, eps), cmp_AC: pointComp(eqA, eqC, eps),
      violated: pointComp(eqA, eqB, eps) === 0 && pointComp(eqB, eqC, eps) === 0 && pointComp(eqA, eqC, eps) !== 0
    },
    ordering_cycle_nontransitive: {
      A: cycA, B: cycB, C: cycC,
      cmp_AB: pointComp(cycA, cycB, eps), cmp_BC: pointComp(cycB, cycC, eps), cmp_CA: pointComp(cycC, cycA, eps),
      cycle: pointComp(cycA, cycB, eps) < 0 && pointComp(cycB, cycC, eps) < 0 && pointComp(cycC, cycA, eps) < 0,
      violated: pointComp(cycA, cycB, eps) < 0 && pointComp(cycB, cycC, eps) < 0 && pointComp(cycC, cycA, eps) < 0
    }
  };
}
function runInsertionOrder(points, eps) {
  const comp = (a, b) => pointComp(a.coord, b.coord, eps);
  const t = new AVL(comp);
  const groups = new Map();
  const events = [];
  for (const p of points) {
    const ex = t.insert(p);
    events.push({ insert: p.id, merged_into: ex ? ex.id : null });
    if (ex) {
      const key = ex.id;
      if (!groups.has(key)) groups.set(key, [key]);
      groups.get(key).push(p.id);
    } else groups.set(p.id, [p.id]);
  }
  const items = t.iter();
  return { size: t.length, groups: [...groups.values()], items: items.map((x) => x.id), events };
}
function permutationAnalysis(points, eps) {
  function gen(a) { if (a.length <= 1) return [a]; const out = []; for (let i = 0; i < a.length; i++) { for (const p of gen(a.slice(0, i).concat(a.slice(i + 1)))) out.push([a[i], ...p]); } return out; }
  const all = gen(points);
  let distinct = new Map();
  for (const order of all) {
    const r = runInsertionOrder(order, eps);
    const key = r.groups.map((g) => g.slice().sort().join(',')).sort().join('|');
    if (!distinct.has(key)) distinct.set(key, { count: 0, sample_order: order.map((p) => p.id), groups: r.groups, size: r.size });
    distinct.get(key).count++;
  }
  return { permutations: all.length, distinct_outcome_count: distinct.size, outcomes: [...distinct.entries()].map(([k, v]) => ({ group_key: k, ...v })) };
}
module.exports = { pointComp, contractCounterexamples, runInsertionOrder, permutationAnalysis };
