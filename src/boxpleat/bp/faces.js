// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's planar FaceMap / resolveAxes (core/design/cp/faces.ts).
 * All computations are exact (Fraction).
 */

const { Fraction } = require('./fraction');
const { Vector, Line } = require('./geometry');
const { subdivide } = require('./subdivide');

function parity(n) {
  return Math.abs(n) % 2;
}

function createHalfEdge(from, to, kind) {
  const vector = to.p.$sub(from.p);
  return { from, to, vector, ...kind };
}

class FaceMap {
  constructor(segments) {
    this._vertices = new Map();
    this._edges = [];

    for (const edge of subdivide(segments)) this._addEdge(edge);

    const vertices = [...this._vertices.values()];
    for (const v of vertices) {
      v.out.sort((a, b) => a.vector.$compareAngle(b.vector));
    }
    for (const h of vertices.flatMap((v) => v.out)) {
      const out = h.to.out;
      const i = out.indexOf(h.twin);
      h.next = out[(i - 1 + out.length) % out.length];
    }

    const visited = new Set();
    const boundaries = new Map();
    for (const start of vertices.flatMap((v) => v.out)) {
      if (visited.has(start)) continue;
      const [face, edges] = createFace(start, visited);
      boundaries.set(face, edges);
    }
    resolveAxes(boundaries);
  }

  $faceBeside(m, f) {
    let hit = null;
    let edge = null;
    let min = null;
    for (const h of this._edges) {
      const p = verticalHit(h, m, f);
      if (!p) continue;
      const d = p._y.sub(m._y).f(f);
      if (!min || d.lt(min)) {
        min = d;
        hit = p;
        edge = h;
      }
    }
    if (!hit || !edge || !min) return null;

    const d = new Vector(0, min.numerator === 0 ? f : -f);
    const vertex = this._vertices.get(hit.toString());
    if (vertex) return sectorFace(vertex, d);
    const onLeft = edge.vector.$cross(d).numerator > 0;
    return onLeft ? edge.face : edge.twin.face;
  }

  _getVertex(p) {
    const key = p.toString();
    let v = this._vertices.get(key);
    if (!v) {
      v = { p, out: [] };
      this._vertices.set(key, v);
    }
    return v;
  }

  _addEdge(edge) {
    const v1 = this._getVertex(edge.p1);
    const v2 = this._getVertex(edge.p2);
    const depths = edge.sources.map((s) => s.item.depth).filter((d) => d !== undefined);
    const kind = {
      hinge: edge.sources.some((s) => s.item.hinge),
      ridge: edge.sources.some((s) => s.item.ridge),
      depth: depths.length ? Math.max(...depths) : undefined,
    };
    const side = (forward) => {
      const s = edge.sources.find((x) => x.forward === forward && x.item.left);
      return s ? s.item.left : undefined;
    };
    const h1 = createHalfEdge(v1, v2, { ...kind, left: side(true) });
    const h2 = createHalfEdge(v2, v1, { ...kind, left: side(false) });
    h1.twin = h2;
    h2.twin = h1;
    v1.out.push(h1);
    v2.out.push(h2);
    this._edges.push(h1);
  }
}

function createFace(start, visited) {
  const face = { $horizontalHinge: false, $verticalHinge: false };
  const edges = [];
  let h = start;
  do {
    visited.add(h);
    edges.push(h);
    h.face = face;
    if (h.hinge && h.vector._y.numerator === 0) face.$horizontalHinge = true;
    if (h.hinge && h.vector._x.numerator === 0) face.$verticalHinge = true;
    if (h.left) face.$interior = h.left;
    h = h.next;
  } while (h !== start);
  return [face, edges];
}

function getPhase(axis, edges) {
  let result;
  for (const h of edges) {
    if (!h.hinge || h.depth === undefined) continue;
    const k = axis === 'horizontal'
      ? (h.vector._x.numerator === 0 && h.from.p._x)
      : (h.vector._y.numerator === 0 && h.from.p._y);
    if (!k || !k.isIntegral) continue;
    const phase = parity(k.value + h.depth);
    if (result === undefined) result = phase;
    else if (result !== phase) return undefined;
  }
  return result;
}

function diagonalConstant(h) {
  const v = h.vector;
  const p = h.from.p;
  let c;
  if (v._x.eq(v._y)) c = p._x.sub(p._y);
  else if (v._x.eq(v._y.neg)) c = p._x.add(p._y);
  else return undefined;
  return c.isIntegral ? parity(c.value) : undefined;
}

function resolveAxes(boundaries) {
  const queue = [];
  for (const [face, edges] of boundaries) {
    if (face.$interior || face.$horizontalHinge === face.$verticalHinge) continue;
    face.$axis = face.$verticalHinge ? 'horizontal' : 'vertical';
    face.$phase = getPhase(face.$axis, edges);
    queue.push(face);
  }
  for (let i = 0; i < queue.length; i++) {
    const face = queue[i];
    const reflected = face.$axis === 'horizontal' ? 'vertical' : 'horizontal';
    for (const h of boundaries.get(face)) {
      const c = h.ridge ? diagonalConstant(h) : undefined;
      if (c === undefined) continue;
      const other = h.twin.face;
      const hasHinge = other.$horizontalHinge || other.$verticalHinge;
      if (other.$axis || other.$interior || hasHinge) continue;
      other.$axis = reflected;
      if (face.$phase !== undefined) other.$phase = (face.$phase + c) % 2;
      queue.push(other);
    }
  }
}

function sectorFace(vertex, d) {
  const out = vertex.out;
  let result = out[out.length - 1];
  for (const h of out) {
    if (h.vector.$compareAngle(d) < 0) result = h;
    else break;
  }
  return result.face;
}

function verticalHit(h, m, f) {
  const a = h.from.p;
  const b = h.to.p;
  const da = a._y.sub(m._y).f(f);
  const db = b._y.sub(m._y).f(f);
  if (h.vector._x.numerator === 0) {
    if (!a._x.eq(m._x)) return null;
    if (da.lt(Fraction.ZERO) && db.lt(Fraction.ZERO)) return null;
    if (da.lt(Fraction.ZERO) || db.lt(Fraction.ZERO)) return m;
    return da.lt(db) ? a : b;
  }
  const [left, right] = a._x.lt(b._x) ? [a, b] : [b, a];
  if (m._x.lt(left._x) || m._x.gt(right._x)) return null;
  const p = new Line(a, b).$xIntersection(m._x);
  return p._y.sub(m._y).f(f).lt(Fraction.ZERO) ? null : p;
}

module.exports = { FaceMap, resolveAxes, parity };
