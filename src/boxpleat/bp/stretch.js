// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's stretch grouping (tasks/stretch.ts).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/tasks/stretch.ts (MIT)
 *
 * Groups ValidJunctions into "stretches" (connected via shared quadrant
 * codes), after filtering geometrically covered junctions, and returns
 * junctions as oriented JSON (relative to the first junction's $f).
 */

const { junctionToJSON } = require('./configuration');
const { dist } = require('./tree');

// Quadrant code adapter: BP-faithful numeric codes pass through; the legacy
// {id, q} object form is also accepted (same dual-form as rawPiece.qOf).
const qcode = (q) => (typeof q === 'number' ? q : (q.id << 2) | q.q);

function grouping(junctions) {
  const parent = new Map();
  const find = (a) => {
    while (parent.get(a) !== a) {
      parent.set(a, parent.get(parent.get(a)));
      a = parent.get(a);
    }
    return a;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  const add = (a) => { if (!parent.has(a)) parent.set(a, a); };

  const quadrantMap = new Map();
  const pairKey = (i, j) => `${Math.min(i, j)},${Math.max(i, j)}`;
  for (const j of junctions) {
    const c1 = qcode(j.$q1);
    const c2 = qcode(j.$q2);
    add(c1); add(c2);
    union(c1, c2);
    quadrantMap.set(pairKey(j.$a.id, j.$b.id), j);
  }

  const groups = new Map();
  for (const c of parent.keys()) {
    const r = find(c);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(c);
  }

  const result = [];
  for (const group of groups.values()) {
    const groupSet = new Set(group);
    const flaps = [...new Set(group.map((code) => code >>> 2))].sort((a, b) => a - b);
    const $junctions = [];
    for (let i = 0; i < flaps.length; i++) {
      for (let j = i + 1; j < flaps.length; j++) {
        const junction = quadrantMap.get(pairKey(flaps[i], flaps[j]));
        if (junction && groupSet.has(qcode(junction.$q1))) {
          $junctions.push(junction);
        }
      }
    }
    result.push({ junctions: $junctions, flaps });
  }
  return result;
}

// ---------- covering ----------

function rectFrom(p1, p2) {
  if (p1.x > p2.x) [p1, p2] = [p2, p1];
  if (p1.y > p2.y) [p1, p2] = [{ x: p1.x, y: p2.y }, { x: p2.x, y: p1.y }];
  return { p1, p2 };
}

function rectContains(a, b) {
  return a.p1.x <= b.p1.x && a.p1.y <= b.p1.y && a.p2.x >= b.p2.x && a.p2.y >= b.p2.y;
}

function rectEq(a, b) {
  return a.p1.x === b.p1.x && a.p1.y === b.p1.y && a.p2.x === b.p2.x && a.p2.y === b.p2.y;
}

function getBaseRectangle(j, d) {
  const x = j.$tip.x + d * j.$f.x;
  const y = j.$tip.y + d * j.$f.y;
  return rectFrom(
    { x, y },
    { x: x - j.$o.x * j.$f.x, y: y - j.$o.y * j.$f.y }
  );
}

function isAncestor(p, n) {
  while (n.$dist > p.$dist) n = n.parent;
  return n === p;
}

function getPathIntersectionDistances(j1, j2) {
  const p1 = j1.$lca;
  const p2 = j2.$lca;
  if (p1 === p2) return [j1.$a.$dist - p1.$dist, j2.$a.$dist - p1.$dist];
  if (p1.$dist === p2.$dist) return undefined;
  if (isAncestor(p1, j2.$a)) return [j1.$a.$dist - p1.$dist, j2.$a.$dist - p1.$dist];
  if (isAncestor(p1, j2.$b)) return [j1.$a.$dist - p1.$dist, dist(j2.$a, p1, p2)];
  return undefined;
}

function resetCovering(junctions) {
  for (const j of junctions) {
    j._geometricallyCoveredBy = [];
    j._isCoveredCache = undefined;
  }
}

function isCorvered(j) {
  if (j._isCoveredCache === undefined) {
    j._isCoveredCache = j._geometricallyCoveredBy.some((o) => !isCorvered(o));
  }
  return j._isCoveredCache;
}

function checkGeometricalCovering(j1, j2) {
  if (j2.$lca.$dist > j1.$lca.$dist) [j1, j2] = [j2, j1];
  const n = getPathIntersectionDistances(j1, j2);
  if (!n) return;
  const r1 = getBaseRectangle(j1, n[0]);
  const r2 = getBaseRectangle(j2, n[1]);

  const j1Closer = j1.$s.x < j2.$s.x || j1.$s.y < j2.$s.y;
  const j2Closer = j2.$s.x < j1.$s.x || j2.$s.y < j1.$s.y;
  if (rectEq(r1, r2)) {
    const [a1, b1] = j1.$f.x > 0 ? [j1.$a.id, j1.$b.id] : [j1.$b.id, j1.$a.id];
    const [a2, b2] = j2.$f.x > 0 ? [j2.$a.id, j2.$b.id] : [j2.$b.id, j2.$a.id];
    if (a1 !== a2 && b1 !== b2) return;
    if (j1Closer) j2._geometricallyCoveredBy.push(j1);
    else j1._geometricallyCoveredBy.push(j2);
  } else if (j1Closer && rectContains(r1, r2)) {
    j2._geometricallyCoveredBy.push(j1);
  } else if (j2Closer && rectContains(r2, r1)) {
    j1._geometricallyCoveredBy.push(j2);
  }
}

function getUncoveredJunctions(junctions) {
  if (junctions.length === 1) return junctions;
  for (let i = 0; i < junctions.length; i++) {
    for (let j = i + 1; j < junctions.length; j++) {
      checkGeometricalCovering(junctions[i], junctions[j]);
    }
  }
  return junctions.filter((j) => !isCorvered(j));
}

/**
 * Group valid junctions into stretches.
 * @param {Array} junctions  ValidJunction instances (our junction.js)
 * @returns {Array<{id: string, junctions: Array}>}
 *   junctions are oriented JSON (via junctionToJSON + $toOrientedJSON).
 */
function buildStretches(junctions) {
  resetCovering(junctions);
  const teams = grouping(junctions);

  const stretches = [];
  for (const team of teams) {
    const uncovered = getUncoveredJunctions(team.junctions);
    let items;
    if (uncovered.length === 1) {
      const j = uncovered[0];
      items = [{ junctions: [j], flaps: [j.$a.id, j.$b.id].sort((a, b) => a - b) }];
    } else {
      items = grouping(uncovered);
    }
    for (const team2 of items) {
      const flaps = team2.flaps.slice().sort((a, b) => a - b);
      const id = flaps.join(',');
      const f = team2.junctions[0].$f;
      const json = team2.junctions.map((j) => {
        const r = junctionToJSON(j);
        if (r.f.x !== f.x) {
          r.f = f;
          [r.c[0], r.c[2]] = [r.c[2], r.c[0]];
        }
        return r;
      });
      stretches.push({ id, junctions: json });
    }
  }
  return stretches;
}

module.exports = { buildStretches, grouping, checkGeometricalCovering, getUncoveredJunctions };
