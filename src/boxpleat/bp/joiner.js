// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's Joiner (joining two overlaps into one JDevice).
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 *   src/core/design/layout/joiner/{joiner,joinCandidate,joinee,joineeBuilder}.ts
 *   src/core/design/layout/joiner/logic/{joinLogic,simpleJoinLogic}.ts
 *
 * Only the simple/perfect join path is ported so far (no baseJoin /
 * standardJoin, no relay joins with shifts).
 */

const { Point, Vector, Line, triangleTransform } = require('./geometry');
const { Fraction } = require('./fraction');
const { Piece, Gadget, universalGPS, kamiyaHalfIntegral, Direction } = require('./gadget');
const { generate } = require('./gops');
const { JoinStrategy } = require('./plan');

const convertIndex = (code) => -code - 1;
const opposite = (d) => (d + 2) % 4;

/** quadrant direction vectors (quadrant.ts QV) */
const QV = [new Vector(1, 1), new Vector(-1, 1), new Vector(-1, -1), new Vector(1, -1)];

/** BP winding.isInside(point, path) */
function isInside(point, path) {
  let result = 0;
  const isLeft = (p0, p1, p2) =>
    (p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y);
  const isBetween = (p, p0, p1) =>
    (p0.x - p.x) * (p1.x - p.x) + (p0.y - p.y) * (p1.y - p.y) <= 0;
  for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
    const pi = path[i];
    const pj = path[j];
    const left = isLeft(pj, pi, point);
    if (left === 0 && isBetween(point, pj, pi)) return false;
    if (pj.y <= point.y) {
      if (pi.y > point.y && left > 0) result++;
    } else if (pi.y <= point.y && left < 0) {
      result--;
    }
  }
  return result !== 0;
}

// ---------- JoinCandidate ----------

function* getJoinCandidates(o, sx, q, edge) {
  if (o.gadget === 'HALFINTEGRAL') {
    for (const gadget of kamiyaHalfIntegral(o, sx)) {
      const c = toCandidate(gadget, q);
      if (c) yield c;
    }
  } else if (o.gadget === 'UNIVERSAL') {
    for (const gadget of universalGPS(o, sx)) {
      const c = toUniversalCandidate(gadget, q, edge);
      if (c) yield c;
    }
  } else {
    for (const piece of generate(o.ox, o.oy, sx)) yield { piece };
  }
}

function toCandidate(gadget, q) {
  const [main, ...others] = gadget.pieces;
  const { ox, oy, u, v, shift } = main;
  const corner = q === 0 ? { x: 0, y: 0 } : { x: oy + u + v, y: ox + u + v };
  const detours = main.detours || [];
  if (detours.some((d) => d.some((p) => p.x === corner.x && p.y === corner.y))) return null;
  const piece = { ox, oy, u, v };
  if (shift) piece.shift = shift;
  return { piece, rest: { detours, pieces: others, anchors: gadget.anchors } };
}

function toUniversalCandidate(gadget, q, edge) {
  const anchor = edge < Direction.LL ? Direction.UL : Direction.LR;
  const index = gadget.pieces.findIndex(
    (p) => new Piece(p).$anchors[anchor] !== null
  );
  const main = gadget.pieces[index];
  const others = gadget.pieces.filter((_, i) => i !== index);
  const { ox, oy, u, v, shift } = main;
  const corner = q === 0 ? { x: 0, y: 0 } : { x: oy + u + v, y: ox + u + v };
  const x = corner.x + (shift ? shift.x : 0);
  const y = corner.y + (shift ? shift.y : 0);
  if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
  const piece = { ox, oy, u, v };
  if (shift) piece.shift = shift;
  const detours = main.detours || [];
  return { piece, rest: { detours, pieces: others, anchors: gadget.anchors } };
}

function mergeAnchors(a1, a2) {
  const result = [];
  const n = Math.max(a1 ? a1.length : 0, a2 ? a2.length : 0);
  for (let q = 0; q < n; q++) {
    result[q] = (a1 && a1[q]) || (a2 && a2[q]);
  }
  return result;
}

function restoreCandidates(device, candidates) {
  if (candidates.every((c) => !c.rest)) return device;
  const gadgets = JSON.parse(JSON.stringify(device.gadgets));
  for (const [i, { rest }] of candidates.entries()) {
    if (!rest) continue;
    const gadget = gadgets[i];
    const [main] = gadget.pieces;
    const detours = [...(main.detours || []), ...rest.detours];
    if (!new Piece({ ...main, detours }).$isDetourValid) return null;
    const pieces = [{ ...main, detours }, ...rest.pieces];
    const anchors = mergeAnchors(gadget.anchors, rest.anchors);
    gadgets[i] = { ...gadget, pieces, anchors };
  }
  return { ...device, gadgets };
}

// ---------- Joinee / JoineeBuilder ----------

class Joinee {
  constructor(p, offset, anchors, pt, q, additionalOffset = Vector.ZERO) {
    this.p = p;
    this._offset = offset;
    this._anchors = anchors;
    this._v = new Vector(offset).$add(additionalOffset).$neg;
    this._pt = pt.$add(this._v).$toIPoint();
    this.e = p.$shape.ridges[q].$add(additionalOffset);
  }

  $setupDetour(rawDetour, reverse) {
    const shift = new Vector(this.p.shift || { x: 0, y: 0 });
    const v = this._v.$add(shift.$neg);
    const detour = rawDetour.map((p) => p.$add(v).$toIPoint());
    detour.push(new Point(this._pt).$add(shift.$neg).$toIPoint());
    if (reverse) detour.reverse();
    this.p.$clearDetour();
    this.p.$addDetour(detour);
  }

  $contains(p) {
    return isInside(p.$add(this._v), this.p.$originalContour);
  }

  $toGadget(shouldClone, oriented, offset) {
    let off = this._offset;
    if (offset) off = { x: off.x + offset.x, y: off.y + offset.y };
    if (off.x === 0 && off.y === 0) off = undefined;
    const piece = shouldClone ? new Piece(JSON.parse(JSON.stringify(this.p))) : this.p;
    const result = new Gadget({
      pieces: [piece],
      offset: off,
      anchors: this._anchors.concat(),
    });

    for (const q of [Direction.UL, Direction.LR]) {
      const p = result.$anchorMap[q][0];
      if (!p.$isIntegral) {
        const x = p.x;
        const fractionalPart = x - Math.floor(x);
        const slack = oriented ? 1 - fractionalPart : fractionalPart;
        result.$addSlack(q, slack);
      }
    }
    return result;
  }

  $isSteeperThan(that) {
    return this.p.$direction.$slope.gt(that.p.$direction.$slope);
  }

  $setupAnchor(upperLeft, anchor) {
    const q = upperLeft ? Direction.UL : Direction.LR;
    this._anchors[q] = { location: anchor.$add(this._v).$toIPoint() };
  }
}

class JoineeBuilder {
  constructor(p, q, joiner) {
    this.p = p;
    this.q = q;
    this._joiner = joiner;
    this._anchors = [];
    this._offset = { x: 0, y: 0 };
    this._additionalOffset = undefined;
  }

  $setup(that, f, shift, sx) {
    const int = this._joiner.$getRelayJoinIntersection(that.p, shift, opposite(this.q));
    if (!int || !int.$isIntegral) return NaN;

    const rx = this._joiner.$oriented ? int.x : that.p.sx - int.x;
    if (this.p.sx + rx > sx) return NaN;

    let offset;
    if (this._joiner.$oriented) {
      this._offset = offset = int.$toIPoint();
      this.p.$offset(offset);
      this._anchors[this._joiner.q] = { location: { x: -offset.x, y: -offset.y } };
      return offset.x;
    }
    const target = f === 1 ? that : this;
    target._offset = offset = {
      x: f * (that.p.sx - int.x),
      y: f * (that.p.sy - int.y),
    };
    target.p.$offset(offset);
    this._anchors[this._joiner.q] = {
      location: {
        x: this.p.sx + f * offset.x,
        y: this.p.sy + f * offset.y,
      },
    };
    return f * offset.x;
  }

  set $additionalOffset(offset) {
    this._additionalOffset = new Vector(offset);
  }

  get $anchor() {
    let a = this.p.$anchors[this._joiner.q];
    if (this._additionalOffset) a = a.$add(this._additionalOffset);
    return a;
  }

  get $jAnchor() {
    return new Point(this._anchors[this._joiner.q].location);
  }

  $build(pt) {
    return new Joinee(this.p, this._offset, this._anchors, pt, this.q, this._additionalOffset);
  }
}

// ---------- JoinLogic / SimpleJoinLogic ----------

class JoinLogic {
  constructor(joiner, p1, p2) {
    this.joiner = joiner;
    const { $oriented, s1, s2, q1, q2, w1, w2 } = joiner;
    let size = p1.sx + p2.sx;
    const builder1 = new JoineeBuilder(p1, q1, joiner);
    const builder2 = new JoineeBuilder(p2, q2, joiner);

    if (s1) size += builder1.$setup(builder2, 1, s1, w1);
    if (s2) size += builder2.$setup(builder1, -1, s2, w2);
    if (Number.isNaN(size)) return;

    let offset;
    const t1 = p1.shift || { x: 0, y: 0 };
    const t2 = p2.shift || { x: 0, y: 0 };
    if (!$oriented) {
      builder2.$additionalOffset = offset = {
        x: p1.sx - p2.sx + t1.x - t2.x,
        y: p1.sy - p2.sy + t1.y - t2.y,
      };
    }

    const pt = s1 ? builder1.$anchor : builder2.$anchor;
    const bv = new Vector(
      p1.ox * p2.u + p2.ox * p1.u + 2 * p1.u * p2.u,
      p1.ox * p2.ox + p1.ox * p2.u + p2.ox * p1.u
    );
    this.f = $oriented ? 1 : -1;

    let org = new Point(0, 0);
    if (!$oriented) org = s1 ? builder1.$jAnchor : builder1.$anchor;

    this.j1 = builder1.$build(pt);
    this.j2 = builder2.$build(pt);
    this.data = { offset, size, pt, bv, org };
  }

  get _deltaPt() {
    const { org } = this.data;
    const { j1, j2, f } = this;
    const { $isClockwise: cw, $intersectionDist: $intDist } = this.joiner;
    return new Point(
      org.x + ($intDist - (cw ? j2.p : j1.p).ox) * f,
      org.y + ($intDist - (cw ? j1.p : j2.p).oy) * f
    );
  }

  _isSimple() {
    const int = this.j1.e.$intersectLine(this.j2.e, false);
    if (!int) return false;
    return new Line(this._deltaPt, QV[0]).$lineContains(int);
  }

  _isPointingInwards() {
    const { j1, j2 } = this;
    if (j1.p.$direction.$parallel(j2.p.$direction)) return false;
    return this.joiner.$isClockwise !== j1.$isSteeperThan(j2);
  }

  _setupDetour(dt1, dt2) {
    const { j1, j2 } = this;
    const shouldReverse = this.joiner.$isClockwise;
    j1.$setupDetour(dt1, !shouldReverse);
    j2.$setupDetour(dt2, shouldReverse);
  }

  _setupAnchor(a) {
    const { j1, j2, f } = this;
    const { $oriented, $isClockwise: cw } = this.joiner;
    if (a.x * f > this._deltaPt.x * f) return false;
    j1.$setupAnchor($oriented !== cw, a);
    j2.$setupAnchor($oriented === cw, a);
    return true;
  }

  _result(shouldClone = false, extraSize = 0) {
    const { offset, size, addOns } = this.data;
    const { j1, j2 } = this;
    const oriented = this.joiner.$oriented;
    this.data.addOns = undefined;
    const g1 = j1.$toGadget(shouldClone, oriented);
    const g2 = j2.$toGadget(shouldClone, oriented, offset);
    return [{ gadgets: [g1, g2], addOns }, size + extraSize * 10];
  }
}

class SimpleJoinLogic extends JoinLogic {
  *$join() {
    if (!this.data) return;
    const { pt, bv } = this.data;
    const { j1, j2 } = this;

    const int = j1.e.$intersectLine(j2.e);
    if (!int) return;

    const parallel = j1.p.$direction.$parallel(j2.p.$direction);
    const onJoinLine = parallel
      ? int.$sub(this._deltaPt).$parallel(QV[0])
      : int.$sub(pt).$parallel(bv);
    if (!onJoinLine) return;

    if (!this._setupAnchor(int)) return;
    this._setupDetour([int], [int]);
    yield this._result();
  }
}

// ---------- BaseJoinLogic / StandardJoinLogic ----------

class BaseJoinLogic extends JoinLogic {
  *$join() {
    if (!this.data) return;
    const { D1, D2, B1, B2 } = this._baseJoinIntersections();
    const try1 = this._tryJoin(B1, D2, true, true);
    if (try1) yield try1;
    const try2 = this._tryJoin(B2, D1, false, false);
    if (try2) yield try2;
  }

  _baseJoinIntersections() {
    const { bv, pt } = this.data;
    const { j1, j2 } = this;
    const deltaPt = this._deltaPt;
    const delta = new Line(deltaPt, QV[0]);
    const D1 = j1.e.$intersection(deltaPt, QV[0]);
    const D2 = j2.e.$intersection(deltaPt, QV[0]);
    const B1 = j1.e.$intersection(pt, bv);
    const B2 = j2.e.$intersection(pt, bv);
    return { D1, D2, B1, B2, delta };
  }

  _tryJoin(B, D, Din2, shouldClone) {
    const { f } = this;
    if (!B || !D) return undefined;
    if (B.$isIntegral && D.$isIntegral && !B.eq(D)) {
      const convex = D.x * f > B.x * f;
      if (convex && this._isPointingInwards()) return undefined;
      if (!this._setupAnchor(D)) return undefined;
      if (Din2) this._setupDetour([B], [D, B]);
      else this._setupDetour([D, B], [B]);
      return this._result(shouldClone);
    }
    return undefined;
  }
}

class StandardJoinLogic extends BaseJoinLogic {
  *$join() {
    if (!this.data || this._isSimple()) return;
    const { D1, D2, B1, B2, delta } = this._baseJoinIntersections();
    const { f } = this;

    if (B1 && D2 && !B1.eq(D2)) {
      if (D2.x * f > B1.x * f) yield* this._convexStandardJoin(B1, D2, 0);
      else yield* this._concaveStandardJoin(B1, D2, 1, delta);
    }
    if (B2 && D1 && !B2.eq(D1)) {
      if (D1.x * f > B2.x * f) yield* this._convexStandardJoin(B2, D1, 1);
      else yield* this._concaveStandardJoin(B2, D1, 0, delta);
    }
  }

  *_convexStandardJoin(B, D, i) {
    if (B.$isIntegral) return;
    const { j1, j2 } = this;
    const e = i ? j2.e : j1.e;
    const p = i ? j2.p : j1.p;

    if (this._isPointingInwards()) return;
    if (!this._setupAnchor(D)) return;

    const tryResult = this._tryConvexTransform(e, B, D, i);
    if (!tryResult) return;
    const [T, R] = tryResult;

    this.data.addOns = [{
      contour: [D, T, R].map((point) => point.$toIPoint()),
      dir: new Line(T, R).$reflect(p.$direction).$toIPoint(),
    }];
    this._setupDetour([i ? D : T, R], [i ? T : D, R]);
    yield this._result(true, R.$dist(T));
  }

  _tryConvexTransform(e, B, D, i) {
    const { pt } = this.data;
    const { j1, j2, f } = this;

    const P = D.$sub(B).$slope.gt(Fraction.ONE)
      ? e.$xIntersection(D._x) : e.$yIntersection(D._y);
    const gridPoints = closestGridPoints(this._substituteEnd(e, B), D);

    for (const T of gridPoints) {
      const R = triangleTransform([D, P, B], T);
      if (R.x * f < pt.x * f) continue;
      if (!(i ? j1 : j2).$contains(R)) continue;
      return [T, R];
    }
    return null;
  }

  *_concaveStandardJoin(B, D, i, delta) {
    if (D.$isIntegral) return;
    const { j1, j2 } = this;
    const e = i ? j2.e : j1.e;
    const p = i ? j2.p : j1.p;
    const T = closestGridPoints(this._substituteEnd(e, D), B)[0];
    if (!T) return;

    const P = D.$sub(B).$slope.gt(Fraction.ONE)
      ? delta.$yIntersection(T._y) : delta.$xIntersection(T._x);
    if (T.eq(B)) return;
    const R = triangleTransform([T, D, P], B);
    if (!this._setupAnchor(R)) return;
    this.data.addOns = [{
      contour: [B, T, R].map((point) => point.$toIPoint()),
      dir: new Line(T, B).$reflect(p.$direction).$toIPoint(),
    }];
    this._setupDetour(i ? [B] : [T, B], i ? [T, B] : [B]);
    yield this._result(true, B.$dist(T));
  }

  _substituteEnd(e, p) {
    const [p1, p2] = e.$xOrient();
    return new Line(p, this.joiner.$oriented ? p2 : p1);
  }
}

function closestGridPoints(e, p) {
  const gridPoints = e.$gridPoints().map((q) => [q, q.$dist(p)]);
  gridPoints.sort((a, b) => a[1] - b[1]);
  return gridPoints.map((t) => t[0]);
}

// ---------- Joiner ----------

class Joiner {
  constructor(overlaps, repo) {
    const [o1, o2] = overlaps;
    if (o1.ox === o2.ox || o1.oy === o2.oy) return;

    const [j1, j2] = overlaps.map((o) => repo.junctions[o.parent]);
    this.$oriented = j1.c[0].e === j2.c[0].e;
    this.q = this.$oriented ? 0 : 2;

    [this.s1, this.s2] = this.$oriented
      ? [o1.shift, o2.shift]
      : [getReverseShift(o1, j1), getReverseShift(o2, j2)];

    const { s1, s2 } = this;
    if (s1 && s2 && s1.x === s2.x && s1.y === s2.y) {
      [this.s1, this.s2] = [undefined, undefined];
    }

    const x1 = o1.ox + Math.abs(this.s1 ? this.s1.x : 0);
    const x2 = o2.ox + Math.abs(this.s2 ? this.s2.x : 0);
    this.$isClockwise = x1 > x2;

    [this.q1, this.q2] = this._getQuadrantCombination();

    [this.g1, this.g2] = [o1, o2].map((o, i) =>
      Array.from(getJoinCandidates(o, [j1, j2][i].sx, this.q, [this.q1, this.q2][i]))
    );
    this.$intersectionDist = repo.$getMaxIntersectionDistance(j1, j2, this.$oriented);
    this.w1 = j1.sx;
    this.w2 = j2.sx;
  }

  get $firstCandidates() {
    return this.g1 || [];
  }

  *$join(strategy, first) {
    if (strategy === JoinStrategy.standardJoin) {
      yield* this.$standardJoin(first);
    } else if (strategy === JoinStrategy.baseJoin) {
      yield* this.$baseJoin(first);
    } else {
      yield* this.$simpleJoin(strategy, first);
    }
  }

  *$baseJoin(first) {
    yield* this._join(BaseJoinLogic, undefined, first);
  }

  *$standardJoin(first) {
    const { s1, s2 } = this;
    const shift = Boolean(s1) || Boolean(s2);
    let counter = 0;
    yield* this._join(StandardJoinLogic, (P1, P2) => shift || counter++ === 0, first);
  }

  *$simpleJoin(strategy, first) {
    const { s1, s2 } = this;
    const perfect = strategy === JoinStrategy.perfect;
    yield* this._join(
      SimpleJoinLogic,
      (P1, P2) => {
        const parallel = P1.$direction.$parallel(P2.$direction);
        if (parallel !== perfect) return false;
        return !(s1 || s2) || !parallel;
      },
      first
    );
  }

  $getRelayJoinIntersection(piece, shift, q) {
    const testVector = this.$oriented ? QV[Direction.UR] : QV[Direction.LL];
    const pt = piece.$anchors[this.q].$sub(new Vector(shift));
    return piece.$shape.ridges[q].$intersection(pt, testVector);
  }

  *_join(Logic, precondition, first) {
    const { g1, g2 } = this;
    const result = [];
    if (!g1) return;
    for (const c1 of first ? [first] : g1) {
      for (const c2 of g2) {
        const P1 = new Piece(c1.piece);
        const P2 = new Piece(c2.piece);
        if (precondition && !precondition(P1, P2)) continue;
        for (const [device, weight] of new Logic(this, P1, P2).$join()) {
          const restored = restoreCandidates(device, [c1, c2]);
          if (restored) result.push([restored, weight]);
        }
      }
    }
    result.sort((a, b) => a[1] - b[1]);
    for (const [j] of result) yield j;
  }

  _getQuadrantCombination() {
    if (this.$oriented) {
      return this.$isClockwise
        ? [Direction.LL, Direction.UL]
        : [Direction.UL, Direction.LL];
    }
    return this.$isClockwise
      ? [Direction.UR, Direction.LR]
      : [Direction.LR, Direction.UR];
  }
}

function getReverseShift(o, j) {
  const x = o.ox + (o.shift ? o.shift.x : 0);
  const y = o.oy + (o.shift ? o.shift.y : 0);
  if (x === j.ox && y === j.oy) return undefined;
  return { x: x - j.ox, y: y - j.oy };
}

// ---------- fan join (joiner/fanJoin.ts) ----------

function toJSONGadgets(gadgets) {
  return JSON.parse(JSON.stringify(gadgets));
}

function hasOverlappingRegions(device) {
  const { pathsOverlap } = require('./path');
  const contours = device.gadgets.flatMap((g) =>
    new Gadget(g).pieces.map((p) => p.$shape.contour)
  );
  for (let i = 0; i < contours.length; i++) {
    for (let j = i + 1; j < contours.length; j++) {
      if (pathsOverlap(contours[i], contours[j])) return true;
    }
  }
  return false;
}

function mergeFanJoins(d1, d2) {
  const [m1, g1] = toJSONGadgets(d1.gadgets);
  const [m2, g2] = toJSONGadgets(d2.gadgets);
  const [p1, ...rest] = m1.pieces;
  const [p2] = m2.pieces;
  const detours = [...(p1.detours || [])];
  const keys = new Set(detours.map((d) => JSON.stringify(d)));
  detours.push(...(p2.detours || []).filter((d) => !keys.has(JSON.stringify(d))));
  const piece = { ...p1, detours };
  const anchors = mergeAnchors(m1.anchors, m2.anchors);
  const middle = { ...m1, pieces: [piece, ...rest], anchors };
  const addOns = [...(d1.addOns || []), ...(d2.addOns || [])];
  const result = { gadgets: [middle, g1, g2] };
  if (addOns.length) result.addOns = addOns;
  return hasOverlappingRegions(result) ? null : result;
}

/** BP fanJoin: join three overlaps sharing the same corner (a "fan") */
function* fanJoin(overlaps, repo) {
  const [o0, o1, o2] = overlaps;
  const joiner1 = repo.$getJoiner([o0, o1]);
  const joiner2 = repo.$getJoiner([o0, o2]);
  for (const candidate of joiner1.$firstCandidates) {
    const devices = [...joiner2.$join(o2.join, candidate)];
    if (!devices.length) continue;
    for (const d1 of joiner1.$join(o1.join, candidate)) {
      for (const d2 of devices) {
        const device = mergeFanJoins(d1, d2);
        if (device) yield device;
      }
    }
  }
}

module.exports = {
  Joiner,
  Joinee,
  JoineeBuilder,
  JoinLogic,
  SimpleJoinLogic,
  getJoinCandidates,
  restoreCandidates,
  mergeAnchors,
  QV,
  isInside,
  fanJoin,
};
