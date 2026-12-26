// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's Piece / Gadget + the "universal GPS" fallback gadget.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/pattern/{piece,gadget}.ts
 *         src/core/design/layout/generators/universalGPS.ts (MIT)
 *
 * Only the parts needed for the two-flap oracle are ported
 * (no RationalPath / detour substitution / contour boolean ops yet).
 */

const { generate, rank } = require('./gops');
const { Point, Vector, Line, getIntersection } = require('./geometry');
const { toLines, join } = require('./path');

/** Direction enum ordering in BP Studio: UR=0, UL=1, LL=2, LR=3 */
const Direction = { UR: 0, UL: 1, LL: 2, LR: 3 };

class Piece {
  constructor(data) {
    this.ox = data.ox;
    this.oy = data.oy;
    this.u = data.u;
    this.v = data.v;
    this.detours = data.detours;
    this.shift = data.shift;
    this._offset = { x: 0, y: 0 };
    this._pointsCache = null;
    this._shapeCache = null;
  }

  _clearCaches() {
    this._pointsCache = null;
    this._shapeCache = null;
  }

  get sx() { return this.oy + this.u + this.v; }
  get sy() { return this.ox + this.u + this.v; }

  /** BP Piece.$offset(o): the gadget-level offset (mutable) */
  $offset(o) {
    this._offset = o || { x: 0, y: 0 };
    this._clearCaches();
  }

  /** BP Piece.$direction: direction vector of axis-parallel creases */
  get $direction() {
    const { ox, oy, u, v } = this;
    return new Vector(oy * (ox + u), ox * (oy + v));
  }

  $clearDetour() {
    this.detours = undefined;
    this._clearCaches();
  }

  $addDetour(detour) {
    if (!this.detours) this.detours = [];
    this.detours.push(detour);
    this._clearCaches();
  }

  get $isDetourValid() {
    const contour = this.$points.concat();
    const ridges = toLines(contour);
    return (this.detours || []).every((d) => this._processDetour(ridges, contour, d));
  }

  /** BP Piece.$originalContour: points without the gadget offset (shift kept) */
  get $originalContour() {
    const { ox, oy, u, v } = this;
    const sh = this.shift || { x: 0, y: 0 };
    return [
      new Point(0 + sh.x, 0 + sh.y),
      new Point(u + sh.x, ox + u + sh.y),
      new Point(oy + u + v + sh.x, ox + u + v + sh.y),
      new Point(oy + v + sh.x, v + sh.y),
    ];
  }

  /** 4 contour points (BP Piece._points: cached, same Point objects) */
  get $points() {
    if (this._pointsCache) return this._pointsCache;
    const { ox, oy, u, v } = this;
    const sh = this.shift || { x: 0, y: 0 };
    const off = this._offset || { x: 0, y: 0 };
    const dx = sh.x + off.x;
    const dy = sh.y + off.y;
    const add = (p) => new Point(p.x + dx, p.y + dy);
    this._pointsCache = [
      add({ x: 0, y: 0 }),
      add({ x: u, y: ox + u }),
      add({ x: oy + u + v, y: ox + u + v }),
      add({ x: oy + v, y: v }),
    ];
    return this._pointsCache;
  }

  /** BP Piece.$shape: contour + ridges after applying detours (cached) */
  get $shape() {
    if (this._shapeCache) return this._shapeCache;
    const contour = this.$points.concat();
    const ridges = toLines(contour);
    if (this.detours) {
      for (const detour of this.detours) this._processDetour(ridges, contour, detour);
    }
    this._shapeCache = { contour, ridges };
    return this._shapeCache;
  }

  /** anchors: 1 and 3 exist only if the contour still contains those points (reference, as BP) */
  get $anchors() {
    const p = this.$points;
    const { contour } = this.$shape;
    return [
      p[0],
      contour.includes(p[1]) ? p[1] : null,
      p[2],
      contour.includes(p[3]) ? p[3] : null,
    ];
  }

  /** BP Piece._processDetour */
  _processDetour(ridges, contour, _detour) {
    // BP: detour points are given before the shift; add this._shift (shift + offset)
    const sh = this.shift || { x: 0, y: 0 };
    const off = this._offset || { x: 0, y: 0 };
    const dx = sh.x + off.x;
    const dy = sh.y + off.y;
    const detour = _detour.map((p) => new Point(p.x + dx, p.y + dy));
    const start = detour[0];
    const end = detour[detour.length - 1];

    const lines = [];
    for (let i = 0; i < detour.length - 1; i++) {
      lines.push(new Line(detour[i], detour[i + 1]));
    }

    const l = ridges.length;
    for (let i = 0; i < l; i++) {
      const eq = ridges[i].p1.eq(start);
      if (!eq && !ridges[i].$contains(start)) continue;

      for (let j = 1; j < l; j++) {
        const k = (j + i) % l;
        if (!ridges[k].p1.eq(end) && !ridges[k].$contains(end)) continue;

        const tail = k < i ? l - i : j + 1;
        const head = j + 1 - tail;
        const pts = detour.concat();
        lines.push(new Line(end, ridges[k].p2));
        if (!eq) {
          pts.unshift(ridges[i].p1);
          lines.unshift(new Line(ridges[i].p1, start));
        }
        contour.splice(i, tail, ...pts);
        ridges.splice(i, tail, ...lines);
        contour.splice(0, head);
        ridges.splice(0, head);
        return true;
      }
    }
    return false;
  }

  $shrink(by) {
    this.ox /= by;
    this.oy /= by;
    this.u /= by;
    this.v /= by;
    this._clearCaches();
    return this;
  }

  /** BP Piece.$reverse(tx, ty) */
  $reverse(tx, ty) {
    const { detours, sx, sy } = this;
    const shift = this.shift || { x: 0, y: 0 };
    this.shift = { x: tx - sx - shift.x, y: ty - sy - shift.y };
    if (detours) {
      this.detours = detours.map((c) =>
        c.map((p) => ({ x: sx - p.x, y: sy - p.y }))
      );
    }
    this._clearCaches();
  }

  toJSON() {
    const r = { ox: this.ox, oy: this.oy, u: this.u, v: this.v };
    if (this.detours) r.detours = this.detours;
    if (this.shift) r.shift = this.shift;
    return r;
  }
}

class Gadget {
  constructor(data) {
    // always copy (BP: data.pieces.map(p => new Piece(p))) — pieces carry mutable state
    this.pieces = data.pieces.map((p) => new Piece(p));
    this.offset = data.offset;
    // BP Gadget constructor: the gadget-level offset applies to every piece,
    // so the piece contours (and hence the region contours used for the
    // connection-slack collision tests) are placed correctly.
    if (this.offset) {
      this.pieces.forEach((p) => p.$offset(this.offset));
    }
    this.anchors = data.anchors
      ? data.anchors.map((a) => (a ? { ...a } : a))
      : undefined;
    this._contourCache = null;
  }

  /** anchor per quadrant; from anchors override or from the pieces */
  get $anchorMap() {
    const out = [null, null, null, null];
    for (let q = 0; q < 4; q++) {
      if (this.anchors && this.anchors[q] && this.anchors[q].location) {
        let p = new Point(this.anchors[q].location.x, this.anchors[q].location.y);
        if (this.offset) p = p.$add(new Vector(this.offset.x, this.offset.y));
        out[q] = [p, null];
      } else if (this.pieces.length === 1) {
        out[q] = [this.pieces[0].$anchors[q], 0];
      } else {
        for (let i = 0; i < this.pieces.length; i++) {
          if (this.pieces[i].$anchors[q]) {
            out[q] = [this.pieces[i].$anchors[q], i];
            break;
          }
        }
      }
    }
    return out;
  }

  /** BP Gadget.$contour: join the piece contours (cached, like BP Cache) */
  get $contour() {
    if (this._contourCache) return this._contourCache;
    const p = this.pieces;
    let contour = p[0].$shape.contour;
    for (let i = 1; i < p.length; i++) {
      contour = join(contour, p[i].$shape.contour);
    }
    this._contourCache = contour;
    return contour;
  }

  /** BP Gadget.rx(q1, q2): remaining x-component between two anchors */
  rx(q1, q2) {
    const map = this.$anchorMap;
    return Math.ceil(Math.abs(map[q1][0].x - map[q2][0].x));
  }

  get widthSpan() {
    const m = this.$anchorMap;
    return Math.ceil(m[2][0].x) - Math.floor(m[0][0].x);
  }

  get heightSpan() {
    const m = this.$anchorMap;
    return Math.ceil(m[2][0].y) - Math.floor(m[0][0].y);
  }

  _getSlack(q) {
    return (this.anchors && this.anchors[q] && this.anchors[q].slack) || 0;
  }

  /** BP Gadget.$slack: [0,0,0,0] when no explicit anchors */
  get $slack() {
    if (!this.anchors) return [0, 0, 0, 0];
    const out = [0, 0, 0, 0];
    for (let q = 0; q < 4; q++) out[q] = this._getSlack(q);
    return out;
  }

  $addSlack(q, slack) {
    if (slack !== 0) {
      if (!this.anchors) this.anchors = [];
      if (!this.anchors[q]) this.anchors[q] = {};
      this.anchors[q].slack = (this.anchors[q].slack || 0) + slack;
    }
    return this;
  }

  /** BP Gadget.$reverseGPS */
  $reverseGPS() {
    const g = new Gadget(this);
    const [p1, p2] = g.pieces;
    const sx = Math.ceil(Math.max(p1.sx, p2.sx));
    const sy = Math.ceil(Math.max(p1.sy, p2.sy));
    p1.$reverse(sx, sy);
    p2.$reverse(sx, sy);
    return g;
  }

  /** BP Gadget.$setupConnectionSlack */
  $setupConnectionSlack(g, q1, q2, obstacles, companions = []) {
    this.$addSlack(q1, this.$getConnectionSlack(g, q1, q2, obstacles, companions));
  }

  /** BP Gadget.$getConnectionSlack */
  $getConnectionSlack(g, q1, q2, obstacles, companions = []) {
    const { pathsOverlap } = require('./path');
    const { Fraction } = require('./fraction');
    const f = q1 === 0 ? 1 : -1;
    const step = new Vector(f, f);
    const slackF = new Fraction(this._getSlack(q1) + g._getSlack(q2));
    const v = g.$anchorMap[q2][0].$sub(Point.ZERO).$add(step.$scale(slackF));
    const c0_shift = v.$add(Point.ZERO.$sub(this.$anchorMap[q1][0]));
    const shiftPath = (path, vec) => path.map((p) => p.$add(vec));
    let c1 = shiftPath(this.$contour, c0_shift);
    let others = companions.map((c) => shiftPath(c, c0_shift));
    const collides = (c) => obstacles.some((o) => pathsOverlap(c, o));
    let s = 0;
    while (collides(c1) || others.some(collides)) {
      c1 = shiftPath(c1, step);
      others = others.map((c) => shiftPath(c, step));
      s++;
      if (s > 1000) break;
    }
    return s;
  }

  /** BP Gadget.$intersects(p, v): does the ray from p in direction v hit contour */
  $intersects(p, v) {
    const lines = toLines(this.$contour);
    for (const line of lines) {
      const r = getIntersection(line, p, v, true);
      if (r && !r.point.eq(p)) return true;
    }
    return false;
  }

  toJSON() {
    const r = { pieces: this.pieces.map((p) => p.toJSON()) };
    if (this.offset) r.offset = this.offset;
    if (this.anchors) r.anchors = this.anchors;
    return r;
  }
}

/**
 * BP Studio's "universal GPS" strategy: guaranteed to find a pattern
 * in a single overlap (yields a pair: gadget + its reverse).
 * @param {{ox:number, oy:number}} o overlap
 * @param {number} sx  the junction's sx bound
 */
function* universalGPS(o, sx) {
  let d = 2;
  let found = false;
  while (!found) {
    const bigO = { ox: o.ox * d, oy: o.oy * d };
    for (const p of generate(bigO.ox, bigO.oy, sx * d)) {
      const p1 = new Piece(p).$shrink(d);
      if (!Number.isInteger(p1.v)) continue;
      const { ox, oy, u, v } = p1;
      const p2 = { ox, oy, u: v, v: u };
      const pt1 = { x: 0, y: 0 };
      const pt2 = { x: oy + u + v, y: ox + u + v };
      p1.detours = [[pt1, pt2]];
      p2.detours = [[pt2, pt1]];
      const x = p1.oy + p1.u + p1.v;
      const s = Math.ceil(x) - x;
      const g = new Gadget({ pieces: [p1, p2] });
      const gr = g.$reverseGPS();
      yield g.$addSlack(Direction.LL, s);
      yield gr.$addSlack(Direction.UR, s);
      found = true;
    }
    d += 2;
  }
}

/**
 * BP Studio's "kamiya half-integral" strategy (both sides Kamiya patterns).
 * Source: src/core/math/kamiya.ts
 */
const KAMIYA_SLOPE = 3;
const KAMIYA_SLACK = 0.5;

function* kamiyaHalfIntegral(o, sx) {
  if (o.ox % 2 === 0 || o.oy % 2 === 0) return;
  const doubleO = { ox: o.ox * 2, oy: o.oy * 2 };
  for (const p of generate(doubleO.ox, doubleO.oy, sx * 2)) {
    if (rank(p) > KAMIYA_SLOPE) continue;
    const p1 = new Piece(p);
    const vEven = p1.v % 2 === 0;
    if (p1.ox === p1.oy && vEven) continue;

    p1.$shrink(2);
    const { ox, oy, u, v } = p1;
    const diff = Math.abs(ox - oy) / 2;
    const sm = Math.min(ox, oy);
    const corner = sm + u + v - diff;
    let p2;

    if (vEven && ox >= oy) {
      p1.detours = [[
        { x: diff, y: KAMIYA_SLOPE * diff },
        { x: oy + u + v, y: ox + u + v },
      ]];
      p2 = {
        ox: sm, oy: sm, u: v, v: u - diff,
        detours: [[{ x: corner, y: corner }, { x: 0, y: 0 }]],
        shift: { x: diff, y: KAMIYA_SLOPE * diff },
      };
    } else if (!vEven && oy >= ox) {
      p1.detours = [[
        { x: oy + u + v, y: ox + u + v },
        { x: diff * KAMIYA_SLOPE, y: diff },
      ]];
      p2 = {
        ox: sm, oy: sm, u: v - diff, v: u,
        detours: [[{ x: 0, y: 0 }, { x: corner, y: corner }]],
        shift: { x: diff * KAMIYA_SLOPE, y: diff },
      };
    } else {
      continue;
    }

    const g = new Gadget({ pieces: [p1, p2] });
    const gr = g.$reverseGPS();
    yield g.$addSlack(Direction.LL, KAMIYA_SLACK);
    yield gr.$addSlack(Direction.UR, KAMIYA_SLACK);
  }
}

/** BP AddOn: a Region in a Device produced by standard joins */
class AddOn {
  constructor(data) {
    this.contour = (data.contour || []).map((p) => ({ x: p.x, y: p.y }));
    this.dir = { x: data.dir.x, y: data.dir.y };
  }
  get $shape() {
    const contour = this.contour.map((p) => new Point(p.x, p.y));
    return { contour, ridges: toLines(contour) };
  }
  get $direction() {
    return new Vector(this.dir).$reduceToInt();
  }
  toJSON() {
    return {
      contour: this.contour.map((p) => ({ x: p.x, y: p.y })),
      dir: { x: this.dir.x, y: this.dir.y },
    };
  }
}

module.exports = { Piece, Gadget, AddOn, universalGPS, kamiyaHalfIntegral, Direction };
