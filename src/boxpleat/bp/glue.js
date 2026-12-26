// @ts-nocheck
'use strict';

/**
 * Port of BP contour/glue.ts: union of non-overlapping paths with rects
 * meeting only along axis-aligned grid edges.
 */

const { isClockwise } = require('./path');

const EPSILON = 1e-9;

function getOrCreate(map, key) {
  let result = map.get(key);
  if (!result) {
    result = [];
    map.set(key, result);
  }
  return result;
}

function gridLine(p, q) {
  const onGrid = (v) => Math.abs(v - Math.round(v)) < EPSILON;
  if (p.x === q.x && onGrid(p.x)) return 'x' + Math.round(p.x);
  if (p.y === q.y && onGrid(p.y)) return 'y' + Math.round(p.y);
  return undefined;
}

function cancel(edges) {
  const vertical = edges[0].p.x === edges[0].q.x;
  const along = (p) => (vertical ? p.y : p.x);
  const points = new Map();
  for (const { p, q } of edges) {
    points.set(along(p), p);
    points.set(along(q), q);
  }
  const sorted = [...points.keys()].sort((a, b) => a - b);
  const index = new Map(sorted.map((v, i) => [v, i]));

  const net = new Array(sorted.length).fill(0);
  const count = new Array(sorted.length).fill(0);
  for (const { p, q } of edges) {
    const a = index.get(along(p));
    const b = index.get(along(q));
    const sign = a < b ? 1 : -1;
    for (let i = Math.min(a, b); i < Math.max(a, b); i++) {
      net[i] += sign;
      count[i]++;
    }
  }
  const result = [];
  for (let i = 0; i + 1 < sorted.length; i++) {
    if (count[i] > 2 || Math.abs(net[i]) > 1) return null;
    if (net[i] === 0) continue;
    const a = points.get(sorted[i]);
    const b = points.get(sorted[i + 1]);
    result.push(net[i] > 0 ? { p: a, q: b } : { p: b, q: a });
  }
  return result;
}

function leftmost(edge, candidates) {
  const dx = edge.q.x - edge.p.x;
  const dy = edge.q.y - edge.p.y;
  let best;
  let bestTurn = Number.NEGATIVE_INFINITY;
  for (const c of candidates) {
    const ex = c.q.x - c.p.x;
    const ey = c.q.y - c.p.y;
    const turn = Math.atan2(dx * ey - dy * ex, dx * ex + dy * ey);
    if (turn > bestTurn) {
      best = c;
      bestTurn = turn;
    }
  }
  return best;
}

function chain(edges) {
  const key = (p) => p.x + ',' + p.y;
  const outgoing = new Map();
  for (const edge of edges) getOrCreate(outgoing, key(edge.p)).push(edge);
  const used = new Set();
  const result = [];
  for (const start of edges) {
    if (used.has(start)) continue;
    const path = [];
    const end = key(start.p);
    let edge = start;
    for (;;) {
      used.add(edge);
      path.push(edge.p);
      if (key(edge.q) === end) break;
      const candidates = (outgoing.get(key(edge.q)) || []).filter((e) => !used.has(e));
      const next = leftmost(edge, candidates);
      if (!next) return null;
      edge = next;
    }
    path.isHole = isClockwise(path);
    result.push(path);
  }
  return result;
}

function glue(paths, rects) {
  const kept = [];
  const lines = new Map();
  const add = (p, q) => {
    const key = gridLine(p, q);
    if (key === undefined) kept.push({ p, q });
    else getOrCreate(lines, key).push({ p, q });
  };
  for (const path of paths) {
    const l = path.length;
    for (let k = 0; k < l; k++) add(path[k], path[(k + 1) % l]);
  }
  for (const { x1, y1, x2, y2 } of rects) {
    const corners = [
      { x: x1, y: y1 },
      { x: x2, y: y1 },
      { x: x2, y: y2 },
      { x: x1, y: y2 },
    ];
    const l = corners.length;
    for (let k = 0; k < l; k++) add(corners[k], corners[(k + 1) % l]);
  }
  for (const edges of lines.values()) {
    const remaining = cancel(edges);
    if (!remaining) return null;
    kept.push(...remaining);
  }
  return chain(kept);
}

module.exports = { glue };
