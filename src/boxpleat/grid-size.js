'use strict';

/**
 * COrigami Appendix E.1 — grid size initialization heuristic for box pleating.
 *
 *   G_init = max( ceil(sqrt(sum_i a_i)), D )
 *
 * where D is the weighted diameter of the stick-figure tree and each stick
 * contributes an area a_i:
 *   - four largest flaps:            a = l^2
 *   - river with only flap neighbours: a = max(k*m, k^2)  (m = max flap length there)
 *   - river with a non-flap neighbour: a = k^2
 *   - any other stick (extra flaps):  a = 2 l^2
 *
 * If the stick figure is symmetric (bilateral) and the result is odd, bump +1
 * so the grid stays even (COrigami E.1).
 *
 * Reference: arXiv:2606.26299 Appendix E.1, eqs (1)-(5).
 */

const { StickFigure } = require('./stickfigure');

function riverNeighbours(fig, stick) {
  const adj = fig.adjacency();
  const out = [];
  for (const n of [stick.from, stick.to]) {
    for (const s of adj.get(n)) {
      if (s.id !== stick.id) out.push(s);
    }
  }
  return out;
}

/**
 * Compute per-stick area contributions + final grid size.
 * @param {InstanceType<typeof StickFigure>} fig  validated stick figure
 * @returns {{gridSize:number, areaSum:number, diameter:number, contributions:Array, bumpedForSymmetry?:boolean}}
 */
function computeGridSize(fig) {
  const check = fig.validate();
  if (!check.ok) {
    throw new Error(`invalid stick figure: ${check.errors.join('; ')}`);
  }
  const classified = fig.classify();
  const flapList = classified.filter((s) => s.type === 'flap');
  const sortedFlapIds = [...flapList]
    .sort((a, b) => b.length - a.length)
    .slice(0, 4)
    .map((s) => s.id);
  const top4 = new Set(sortedFlapIds);

  const contributions = classified.map((s) => {
    let a;
    let rule;
    if (s.type === 'flap') {
      if (top4.has(s.id)) {
        a = s.length * s.length;
        rule = 'flap-top4';
      } else {
        a = 2 * s.length * s.length;
        rule = 'flap-other';
      }
    } else {
      const nb = riverNeighbours(fig, s);
      const nbClassified = classified.filter((x) => nb.some((n) => n.id === x.id));
      const hasNonFlap = nbClassified.some((x) => x.type !== 'flap');
      if (!hasNonFlap && nbClassified.length > 0) {
        const m = Math.max(...nbClassified.map((x) => x.length));
        a = Math.max(s.length * m, s.length * s.length);
        rule = 'river-flap-neighbours';
      } else {
        a = s.length * s.length;
        rule = 'river-other';
      }
    }
    return { id: s.id, type: s.type, length: s.length, area: a, rule };
  });

  const areaSum = contributions.reduce((sum, c) => sum + c.area, 0);
  const diameter = fig.diameter();
  let gridSize = Math.max(Math.ceil(Math.sqrt(areaSum)), Math.ceil(diameter));
  const bumpedForSymmetry = fig.symmetry && gridSize % 2 === 1;
  if (bumpedForSymmetry) gridSize += 1;

  return {
    gridSize,
    areaSum,
    diameter,
    bumpedForSymmetry,
    contributions,
  };
}

module.exports = { computeGridSize, riverNeighbours };
