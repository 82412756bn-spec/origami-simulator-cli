// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's Configuration / Partition / Device / Pattern pipeline
 * for the **single-junction (two-flap)** case.
 * Source: https://github.com/bp-studio/box-pleating-studio (MIT)
 *   src/core/design/layout/{configuration,partition,store}.ts
 *   src/core/design/layout/generators/{patternGenerator,deviceGenerator,
 *     configGenerator,singleConfigGenerator}.ts
 *   src/core/design/layout/pattern/pattern.ts + device.ts
 *   src/core/design/layout/pattern/positioners/{positioningContext,singleJunctionPositioner}.ts
 *   src/core/utils/generator.ts (GeneratorUtil.$first)
 *
 * Not ported yet: multi-junction (jointPositioner), joiners, contour tracing,
 * addOns, device initialization ($init), general (non-single) config generator.
 */

const { generate } = require('./gops');
const { Gadget, AddOn, universalGPS, kamiyaHalfIntegral } = require('./gadget');
const { Point, Vector, Line } = require('./geometry');
const { pathsOverlap } = require('./path');
const { distTriple } = require('./tree');
const { checkValidity } = require('./validity');
const { NodeSet } = require('./nodeSet');
const { SlashDirection, makeQuadrantCode } = require('./direction');
const { Quadrant, minQuadrantWeightComparator } = require('./quadrant');
const { jointPositioner } = require('./jointPositioner');
const { Joiner } = require('./joiner');

/** BP CornerType enum */
const CornerType = {
  socket: 0,
  internal: 1,
  side: 2,
  intersection: 3,
  flap: 4,
  coincide: 5,
};

/** BP GadgetStrategy enum values */
const GadgetStrategy = { halfIntegral: 'HALFINTEGRAL', universal: 'UNIVERSAL' };

function distToFlap(p, flap) {
  const [t, r, b, l] = flap.$AABB.$toValues();
  return Math.max(l - p.x, p.x - r, b - p.y, p.y - t, 0);
}

class Store {
  constructor(generator) {
    this._generator = generator;
    this._entries = [];
    this._done = false;
  }
  get done() { return this._done; }
  get entries() { return this._entries; }
  next() {
    const r = this._generator.next();
    if (r.done) { this._done = true; return undefined; }
    this._entries.push(r.value);
    return r.value;
  }
  rest() { while (!this._done) this.next(); }
  *values() {
    for (const e of this._entries) yield e;
    while (!this._done) {
      const e = this.next();
      if (e) yield e;
    }
  }
}

/** Convert a ValidJunction (our port) to BP's JJunction JSON.
 * BP shape ({c, f, ox, oy, sx} via ValidJunction.toJSON) plus a `tip`
 * extension consumed by our lightweight Repository/ConfigGeneratorContext
 * scaffolding (BP derives its origin elsewhere). */
function junctionToJSON(j) {
  return { ...j.toJSON(), tip: j.$tip };
}

/** BP convertIndex: overlap index <-> negative temporary code */
function convertIndex(code) {
  return -code - 1;
}

/** BP cleanUp(partitions): replace negative temporary overlap ids by codes */
function cleanUp(partitions) {
  const idMap = new Map();
  const overlaps = partitions.flatMap((p) => p.overlaps);
  for (let i = 0; i < overlaps.length; i++) {
    if (overlaps[i].id !== undefined) {
      idMap.set(overlaps[i].id, convertIndex(i));
      delete overlaps[i].id;
    }
  }
  const corners = overlaps.flatMap((o) => o.c);
  for (const corner of corners) {
    if (corner.e !== undefined && corner.e < 0) {
      corner.e = idMap.get(corner.e);
    }
  }
  return partitions;
}

/** BP ConfigGeneratorContext (overlap creation + cut + make) */
class ConfigGeneratorContext {
  constructor(repo) {
    this.repo = repo;
    this.singleMode = false;
    this._junctions = repo.junctions;
    this._nextId = -1;
  }

  /** BP $cut: cut a junction into two overlaps, vertically (x>0) or horizontally (y>0) */
  $cut(j, index, x, y) {
    const o1 = this.$toOverlap(j, index);
    const o2 = this.$toOverlap(j, index);

    if (x > 0) {
      o1.c[2] = { type: CornerType.internal, e: o2.id, q: 3 };
      o1.c[1] = { type: CornerType.socket, e: o2.id, q: 0 };
      o1.ox = x;
      o2.c[3] = { type: CornerType.socket, e: o1.id, q: 2 };
      o2.c[0] = { type: CornerType.internal, e: o1.id, q: 1 };
      o2.ox = j.ox - x;
      o2.shift = { x, y: 0 };
    } else {
      o1.c[2] = { type: CornerType.internal, e: o2.id, q: 1 };
      o1.c[3] = { type: CornerType.socket, e: o2.id, q: 0 };
      o1.oy = y;
      o2.c[1] = { type: CornerType.socket, e: o1.id, q: 2 };
      o2.c[0] = { type: CornerType.internal, e: o1.id, q: 3 };
      o2.oy = j.oy - y;
      o2.shift = { x: 0, y };
    }
    return [o1, o2];
  }

  /** BP $toOverlap */
  $toOverlap(j, parentIndex) {
    return {
      id: this._nextId--,
      c: j.c.map((c) => ({ ...c })),
      ox: j.ox,
      oy: j.oy,
      parent: parentIndex,
    };
  }

  /** BP $make(partitions, single): clean up ids and build a Configuration */
  $make(partitions, single) {
    if (single && this.singleMode) {
      return new Configuration(this.repo, { partitions, raw: true }, true);
    }
    cleanUp(partitions);
    return new Configuration(this.repo, { partitions });
  }
}

/** BP deviceGenerator (single overlap, and 2-overlap join via Joiner) */
function* deviceGenerator(data, config) {
  const junctions = config.repo.junctions;
  const overlaps = data.overlaps;
  if (overlaps.length === 3) {
    yield* require('./joiner').fanJoin(overlaps, config.repo);
    return;
  }
  if (overlaps.length === 2) {
    const joiner = config.repo.$getJoiner(overlaps);
    const joined = overlaps.find((o) => o.join);
    if (!joined) return;
    yield* joiner.$join(joined.join);
    return;
  }
  if (overlaps.length !== 1) return; // other cases not ported
  const overlap = overlaps[0];
  const { ox, oy } = overlap;
  const sx = junctions[overlap.parent].sx;
  if (overlap.gadget === GadgetStrategy.halfIntegral) {
    for (const g of kamiyaHalfIntegral(overlap, sx)) yield { gadgets: [g] };
  } else if (overlap.gadget === GadgetStrategy.universal) {
    for (const g of universalGPS(overlap, sx)) yield { gadgets: [g] };
  } else {
    for (const piece of generate(ox, oy, sx)) {
      yield { gadgets: [{ pieces: [piece] }] };
    }
  }
}

class Partition {
  constructor(config, data) {
    this.$configuration = config;
    this.$overlaps = data.overlaps;
    this.$devices = new Store(deviceGenerator(data, config));
    const map = [];
    for (const [i, o] of data.overlaps.entries()) {
      for (const [j, c] of o.c.entries()) {
        map.push({ corner: c, overlapIndex: i, anchorIndex: j });
      }
    }
    this.$cornerMap = map;
  }

  /** first outward connection point */
  get $displacementReference() {
    const found = this.$overlaps.find((o) => o.c[0].type !== CornerType.coincide);
    return found.c[0];
  }

  /** BP Partition.$constraints: corners that constrain dragging */
  get $constraints() {
    return this.$cornerMap.filter((m) => {
      const t = m.corner.type;
      return t === CornerType.socket || t === CornerType.internal || t === CornerType.flap;
    });
  }

  /** BP Partition.$getDisplacement */
  $getDisplacement(pattern) {
    const connection = this.$displacementReference;
    return pattern.$getConnectionTarget(connection).$sub(new Point(pattern.$config.repo.origin));
  }

  get $externalCornerMaps() {
    return this.$cornerMap.filter(
      (m) => m.corner.type === CornerType.side || m.corner.type === CornerType.intersection
    );
  }

  _getParent(ov) { return this.$configuration.repo.junctions[ov.parent]; }

  _findOverlapForFlap(id) {
    for (const ov of this.$overlaps) {
      for (const corner of ov.c) {
        if (corner.type === CornerType.flap && corner.e === id) return ov;
      }
    }
    return undefined;
  }

  _getExposedOverlap(ov, overlaps) {
    if (overlaps.length === 1) return ov;
    const result = JSON.parse(JSON.stringify(ov));
    const parent = this._getParent(ov);
    let shift = result.shift || { x: 0, y: 0 };
    for (const o of overlaps) {
      if (o !== ov) {
        const p = this._getParent(o);
        const w = result.ox + shift.x;
        const h = result.oy + shift.y;
        if (p.c[0].e === parent.c[0].e) {
          if (p.ox < parent.ox) {
            const x = Math.max(shift.x, p.ox);
            shift = { x, y: shift.y };
            result.ox = w - x;
          }
          if (p.oy < parent.oy) {
            const y = Math.max(shift.y, p.oy);
            shift = { x: shift.x, y };
            result.oy = h - y;
          }
        }
        if (p.c[2].e === parent.c[2].e) {
          if (p.ox < parent.ox) {
            result.ox = parent.ox - Math.max(p.ox, parent.ox - w) - shift.x;
          }
          if (p.oy < parent.oy) {
            result.oy = parent.oy - Math.max(p.oy, parent.oy - h) - shift.y;
          }
        }
      }
    }
    result.shift = shift;
    return result;
  }

  $getExternalConnectionTargets(map) {
    const repo = this.$configuration.repo;
    const tree = repo.tree;

    let ov = this.$overlaps[map.overlapIndex];
    const parent = this._getParent(ov);
    const c1 = parent.c[0];
    const c2 = parent.c[2];
    const n1 = c1.e;
    const n2 = c2.e;
    const f1 = tree.nodes.get(n1);
    const f2 = tree.nodes.get(n2);

    const quad1 = repo.quadrants.get((n1 << 2) | c1.q);
    const quad2 = repo.quadrants.get((n2 << 2) | c2.q);
    let d1 = 0;
    let d2 = 0;

    const overlaps = this.$overlaps.concat();
    if (map.corner.type === CornerType.intersection) {
      const oriented = ov.c[0].e < 0;
      const n3 = map.corner.e;
      const t = distTriple(tree, n1, n2, n3);
      if (oriented) d2 = t.d2 - f2.$length;
      else d1 = t.d1 - f1.$length;

      if (!this._findOverlapForFlap(n3)) {
        for (const p of this.$configuration.$partitions) {
          if (p === this) continue;
          const find = p._findOverlapForFlap(n3);
          if (find) overlaps.push(find);
        }
      }
    }

    ov = this._getExposedOverlap(ov, overlaps);
    const p1 = quad1.$getOverlapCorner(ov, parent, map.anchorIndex, d1);
    const p2 = quad2.$getOverlapCorner(ov, parent, (map.anchorIndex + 2) % 4, d2);
    return [p1, p2];
  }

  $getExternalConnectionTarget(point, map, tracing = false) {
    let [p1, p2] = this.$getExternalConnectionTargets(map);
    if (p1._x.gt(p2._x)) [p1, p2] = [p2, p1];
    if (tracing && map.corner.type === CornerType.intersection) {
      const flap = this.$configuration.repo.tree.nodes.get(map.corner.e);
      return distToFlap(p1, flap) <= distToFlap(p2, flap) ? p1 : p2;
    }
    if (point._x.le(p1._x)) return p1;
    if (point._x.ge(p2._x)) return p2;
    return null;
  }

  $resolveDivision(map) {
    const ov = this.$overlaps[map.overlapIndex];
    const parent = this.$configuration.repo.junctions[ov.parent];
    const n1 = parent.c[0].e;
    const n2 = parent.c[2].e;
    const n3 = map.corner.e;

    let [a, b] = [n1, n3];
    if (a > b) [a, b] = [b, a];
    const fromN1 = this.$configuration.repo.junctions.some(
      (j) => j.c[0].e === a && j.c[2].e === b
    );
    [a, b] = [fromN1 ? n2 : n1, n3];
    if (a > b) [a, b] = [b, a];
    return [a, b];
  }
}


/** BP Region.$axisParallels (region.ts): grid lines across a region */
function computeAxisParallels(shape, direction) {
  const { Fraction } = require('./fraction');
  const { Line } = require('./geometry');
  const ref = shape.contour.find((p) => p.$isIntegral);
  if (!ref) return [];
  const dir = direction;
  const step = dir.$rotate90().$normalize();
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const p of shape.contour) {
    const units = p.$sub(ref).$dot(step);
    if (units > max) max = units;
    if (units < min) min = units;
  }
  const ap = [];
  for (let i = Math.ceil(min); i <= Math.floor(max); i++) {
    const p = ref.$add(step.$scale(new Fraction(i)));
    const intersections = [];
    for (const r of shape.ridges) {
      const j = r.$intersection(p, dir);
      if (j && !(intersections[0] && j.eq(intersections[0]))) intersections.push(j);
      if (intersections.length === 2) {
        ap.push(new Line(intersections[0], intersections[1]));
        break;
      }
    }
  }
  return ap;
}

class Device {
  constructor(pattern, partition, data) {
    this.$pattern = pattern;
    this.$partition = partition;
    this.$gadgets = data.gadgets.map((g) => (g instanceof Gadget ? g : new Gadget(g)));
    this.$addOns = (data.addOns || []).map((a) => new AddOn(a));
    this.$location = { x: 0, y: 0 };
    this.$anchors = null;
    this._delta = null;
    this._originalDisplacement = null;
    if (data.offset !== undefined) this.$offset = data.offset;
  }

  /** BP Device.$offset setter */
  set $offset(v) {
    const { x, y } = this.$pattern.$config.repo.f;
    this.$location = { x: v * x, y: v * y };
  }
  get $offset() {
    let dx = this.$partition.$getDisplacement(this.$pattern).x;
    dx -= this._originalDisplacement.x;
    return (this.$location.x - dx) * this.$pattern.$config.repo.f.x;
  }

  get $initialized() { return Boolean(this._originalDisplacement); }

  /** BP Device.$init */
  $init() {
    this._originalDisplacement = this.$partition.$getDisplacement(this.$pattern);
    this.$updatePosition();
  }

  /** BP Device.$updatePosition */
  $updatePosition() {
    const repo = this.$pattern.$config.repo;
    const origin = new Point(repo.origin).$add(this._originalDisplacement);
    this._delta = origin.$add(new Vector(this.$location)).$sub(Point.ZERO);
    const result = [];
    for (const g of this.$gadgets) {
      result.push(g.$anchorMap.map((m) => this._transform(m[0])));
    }
    this.$anchors = result;
    this._ridgeCache = undefined;
    this._rawRidgeCache = undefined;
    this._innerRidgesCache = undefined;
    this._neighborsCache = undefined;
  }

  _transform(obj) {
    const f = this.$pattern.$config.repo.f;
    return obj.$transform(f.x, f.y).$add(this._delta);
  }

  $resolveCornerMap(map) {
    return this.$anchors[map.overlapIndex][map.anchorIndex];
  }

  get $isBridge() {
    const c = this.$partition.$overlaps[0].c;
    return c[0].type === CornerType.internal && c[2].type === CornerType.internal;
  }

  get $regionPaths() {
    const regions = this.$gadgets.flatMap((g) => g.pieces).concat(this.$addOns);
    return regions.map((r) => r.$shape.contour.map((p) => this._transform(p)));
  }

  /** BP Device.$axisParallelLines */
  get $axisParallelLines() {
    const result = [];
    const regions = this.$gadgets.flatMap((g) => g.pieces).concat(this.$addOns);
    for (const r of regions) {
      for (const l of computeAxisParallels(r.$shape, r.$direction)) {
        result.push(this._transform(l));
      }
    }
    return result;
  }

  /** BP Device.$axisParallels */
  get $axisParallels() {
    return this.$axisParallelLines.map((l) => l.$toILine());
  }

  get _regions() {
    return this.$gadgets.flatMap((g) => g.pieces).concat(this.$addOns);
  }

  get _innerRidges() {
    if (this._innerRidgesCache) return this._innerRidgesCache;
    const result = [];
    const regions = this._regions;
    for (const region of regions) {
      const parallelRegions = regions.filter(
        (q) => q !== region && q.$direction.$parallel(region.$direction)
      );
      const lines = parallelRegions.flatMap((q) =>
        q.$shape.ridges.filter((l) => !l.$perpendicular(q.$direction))
      );
      result.push(...Line.$subtract(region.$shape.ridges, lines));
    }
    this._innerRidgesCache = Line.$distinct(result);
    return this._innerRidgesCache;
  }

  get _neighbors() {
    if (this._neighborsCache) return this._neighborsCache;
    const result = new Set();
    for (const o of this.$partition.$overlaps) {
      for (const corner of o.c) {
        const type = corner.type;
        if (type === CornerType.socket || type === CornerType.internal) {
          const map = this.$partition.$configuration.overlapMap;
          const [i] = map.get(corner.e);
          result.add(this.$pattern.$devices[i]);
        }
      }
    }
    this._neighborsCache = [...result];
    return this._neighborsCache;
  }

  $getConnectionRidges(internalOnly) {
    const result = [];
    for (const [i, ov] of this.$partition.$overlaps.entries()) {
      for (const [q, c] of ov.c.entries()) {
        const includeFlap = c.type === CornerType.flap && !internalOnly;
        if (includeFlap || c.type === CornerType.internal) {
          result.push(new Line(this.$anchors[i][q], this.$pattern.$getConnectionTarget(c)));
        }
      }
    }
    return result;
  }

  _getOuterRidges() {
    const result = this.$getConnectionRidges(false);
    for (const map of this.$partition.$externalCornerMaps) {
      const from = this.$resolveCornerMap(map);
      const to = this.$partition.$getExternalConnectionTarget(from, map, true);
      if (to) {
        const ridge = new Line(from, to);
        ridge.$type = map.corner.type;
        if (map.corner.type === CornerType.intersection) {
          ridge.$division = this.$partition.$resolveDivision(map);
        }
        result.push(ridge);
      }
    }
    return result;
  }

  get _rawRidges() {
    if (this._rawRidgeCache) return this._rawRidgeCache;
    const selfRidges = this._innerRidges.map((l) => this._transform(l));
    const outerRidges = this._getOuterRidges();
    this._rawRidgeCache = selfRidges.concat(outerRidges);
    return this._rawRidgeCache;
  }

  get _ridges() {
    if (this._ridgeCache) return this._ridgeCache;
    const neighborRidges = this._neighbors.flatMap((g) => g._rawRidges);
    this._ridgeCache = Line.$subtract(this._rawRidges, neighborRidges);
    return this._ridgeCache;
  }

  get $ridgeLines() {
    const ridges = this._ridges.filter((r) => r.$type !== CornerType.intersection);
    for (const map of this.$partition.$externalCornerMaps) {
      if (map.corner.type !== CornerType.intersection) continue;
      const from = this.$resolveCornerMap(map);
      const to = this.$partition.$getExternalConnectionTarget(from, map);
      if (to) ridges.push(new Line(from, to));
    }
    return ridges;
  }

  get $drawRidges() {
    return this.$ridgeLines.map((l) => l.$toILine());
  }

  /** BP Device.$traceRidges — side ridges are handled separately by the
   *  tracing algorithm (Configuration.$sideDiagonals), so they are excluded. */
  get $traceRidges() {
    return this._ridges.filter((r) => r.$type !== CornerType.side);
  }

  get $contour() {
    return this.$regionPaths.map((path) => ({ outer: path }));
  }

  $getDraggingRange() {
    const repo = this.$pattern.$config.repo;
    const fx = repo.f.x;
    const result = [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY];
    for (const c of this.$partition.$constraints) {
      const isOut = c.corner.type !== CornerType.socket;
      const q = isOut ? c.anchorIndex : (c.corner.q + 2) % 4;
      const f = fx * (q === 0 ? -1 : 1);
      const target = this.$pattern.$getConnectionTarget(c.corner);
      const selfSlack = this.$gadgets[c.overlapIndex].$slack[c.anchorIndex];
      const targetSlack = c.corner.e !== undefined && c.corner.e < 0
        ? this.$pattern.$gadgets[convertIndex(c.corner.e)].$slack[c.corner.q] : 0;
      const slack = isOut && c.corner.type !== CornerType.internal ? selfSlack : targetSlack + selfSlack;
      const bound = target.x - this.$resolveCornerMap(c).x - slack * f;
      if (f > 0 && result[1] > bound) result[1] = bound;
      else if (f < 0 && result[0] < bound) result[0] = bound;
    }
    return result;
  }

  $center() {
    const [lo, hi] = this.$getDraggingRange();
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return;
    const dx = Math.floor((lo + hi) / 2);
    if (dx === 0) return;
    const { x, y } = this.$pattern.$config.repo.f;
    const location = this.$location;
    this.$location = { x: location.x + dx, y: location.y + dx * x * y };
    this.$updatePosition();
  }
}

/**
 * BP getRegions(device): the contours of all regions (gadgets and add-ons)
 * of the device. Used for the connection-slack collision tests.
 */
function getDeviceRegions(device) {
  const gadgets = device.$gadgets.map((g) => g.$contour);
  const addOns = (device.$addOns || []).map((a) => new AddOn(a).$shape.contour);
  return [...gadgets, ...addOns];
}

class PositioningContext {
  constructor(pattern) {
    this.repo = pattern.$config.repo;
    this.junctions = this.repo.junctions;
    this.devices = pattern.$devices;
    this.overlaps = pattern.$config.$overlaps;
    this.gadgets = pattern.$gadgets;
    this._slackMap = new Map();
    this._spanCache = { 0: new Map(), 2: new Map() };
    for (let i = 0; i < this.overlaps.length; i++) {
      this._setupSlackForOverlap(i);
    }
  }

  /** BP PositioningContext._setupSlackForOverlap */
  _setupSlackForOverlap(index) {
    const overlap = this.overlaps[index];
    const id = convertIndex(index);
    for (let q = 0; q < 4; q++) {
      const corner = overlap.c[q];
      if (corner.type !== CornerType.internal) continue;
      const targetIndex = convertIndex(corner.e);
      const targetOverlap = this.overlaps[targetIndex];
      const oppositeCorner = targetOverlap.c[2 - q];
      const mutual = oppositeCorner.type === CornerType.internal && oppositeCorner.e === id;

      const g1 = this.gadgets[index];
      const g2 = this.gadgets[targetIndex];
      const device = this.devices.find((d) => d.$gadgets.includes(g2));
      // BP getRegions(device): the contours of all regions (gadgets and
      // add-ons) of the device.
      const obstacles = getDeviceRegions(device);

      if (!mutual) {
        const own = this.devices.find((d) => d.$gadgets.includes(g1));
        const g1Contour = g1.$contour;
        const companions = getDeviceRegions(own).filter((c) => c !== g1Contour);
        g1.$setupConnectionSlack(g2, q, corner.q, obstacles, companions);
      } else {
        const tx1 = g1.widthSpan + g2.rx(q, corner.q);
        const tx2 = g2.widthSpan + g1.rx(2 - q, (corner.q + 2) % 4);
        if (tx2 > tx1) this._slackMap.set(corner, tx2 - tx1);
        if (device.$gadgets.length > 1) {
          g1.$setupConnectionSlack(g2, q, corner.q, obstacles);
        }
      }
    }
  }

  /** BP PositioningContext.$checkJunctions(singleMode) */
  $checkJunctions(singleMode) {
    if (this.junctions.length === 1 && this.gadgets.length === 1) return true;
    if (singleMode) {
      const index = this.overlaps[0].parent;
      return this._checkJunction(index);
    }
    let ok = true;
    for (let i = 0; i < this.junctions.length; i++) {
      if (!this._checkJunction(i)) ok = false;
    }
    return ok;
  }

  /** BP _checkJunction: every gadget chain of the junction must fit in sx */
  _checkJunction(index) {
    const junction = this.junctions[index];
    const overlapIndices = new Set();
    for (let i = 0; i < this.overlaps.length; i++) {
      if (this.overlaps[i].parent === index) overlapIndices.add(i);
    }
    let maxSpan = 0;
    while (overlapIndices.size > 0) {
      const first = overlapIndices.values().next().value;
      overlapIndices.delete(first);
      const result = this.gadgets[first].widthSpan +
        this._getSpan(first, 0, (i) => overlapIndices.delete(i)) +
        this._getSpan(first, 2, (i) => overlapIndices.delete(i));
      if (result > maxSpan) maxSpan = result;
    }
    return junction.sx >= maxSpan;
  }

  _getSpan(index, q, callback) {
    if (this._spanCache[q].has(index)) return this._spanCache[q].get(index);
    let result = 0;
    const next = this._getNextIndex(index, q);
    if (next !== null) {
      if (callback) callback(next);
      const corner = this.overlaps[index].c[q];
      if (corner.type === CornerType.internal) {
        const nextGadget = this.gadgets[next];
        const slack = this._getSlack(index, q);
        result += nextGadget.rx(q, corner.q) + slack;
      }
      result += this._getSpan(next, q, callback);
    }
    this._spanCache[q].set(index, result);
    return result;
  }

  _getSlack(index, q) {
    const corner = this.overlaps[index].c[q];
    const gadget = this.gadgets[index];
    const slack = Math.floor(gadget.$slack[q]);
    return Math.max(this._slackMap.get(corner) || 0, slack);
  }

  _getNextIndex(index, q) {
    const corner = this.overlaps[index].c[q];
    if (corner.type === CornerType.flap) return null;
    return convertIndex(corner.e);
  }

  /** BP $getSpan(gadget, q, withSlack) */
  $getSpan(g, q, withSlack = false) {
    const index = this.gadgets.indexOf(g);
    const span = this._getSpan(index, q);
    if (withSlack) return span;
    return span - this._getSlack(index, q);
  }

  /** BP $getJunctions(device) */
  $getJunctions(device) {
    return device.$partition.$overlaps.map((o) => this.junctions[o.parent]);
  }

  /** BP $getRelativeDelta(j1, j2, g) */
  $getRelativeDelta(j1, j2, g) {
    const oriented = j1.c[0].e === j2.c[0].e;
    const r = this.repo.$getMaxIntersectionDistance
      ? this.repo.$getMaxIntersectionDistance(j1, j2, oriented)
      : 0;
    if (j2.ox > j1.ox) [j1, j2] = [j2, j1];
    let p = { x: r - j2.ox, y: r - j1.oy };
    if (!oriented) {
      p = { x: g.widthSpan - p.x, y: g.heightSpan - p.y };
    }
    return new Point(p.x, p.y);
  }
}

/** BP singleJunctionPositioner (1-device case) */
function singleJunctionPositioner(context) {
  const devices = context.devices;
  const overlap = devices[0].$partition.$overlaps[0];
  const junction = context.junctions[overlap.parent];
  const sx = junction.sx;

  if (devices.length === 1) {
    const width = devices[0].$gadgets[0].widthSpan;
    devices[0].$offset = Math.floor((sx - width) / 2);
    return true;
  }

  if (devices.length === 2) {
    const [g1, g2] = devices.map((d) => d.$gadgets[0]);
    const o2 = devices[1].$partition.$overlaps[0];
    const tx = g2.widthSpan + g1.rx(o2.c[0].q, 0);
    devices[1].$offset = sx - tx;
    return true;
  }
  // >=4 devices at a single junction not ported
  return false;
}

class Pattern {
  constructor(config, devices) {
    this.$config = config;
    this.$devices = devices.map(
      (d, i) => new Device(this, config.$partitions[i], d)
    );
    this.$gadgets = this.$devices.flatMap((d) => d.$gadgets);
    this.$valid = this._position();
    if (!this.$valid) return;

    // initialize devices (BP Pattern constructor)
    const toInit = new Set(this.$devices);
    while (toInit.size > 0) {
      for (const device of toInit) {
        const c = device.$partition.$displacementReference;
        if (c.e >= 0 || this._getDeviceOfConnection(c).$initialized) {
          device.$init();
          toInit.delete(device);
        }
      }
    }

    for (const device of this.$devices) {
      if (device.$isBridge) device.$center();
    }

    if (this._isJoint && hasOverlappingDevices(this.$devices)) {
      this.$valid = false;
    }
  }

  get _isJoint() {
    return !this.$config.$singleMode && this.$config.repo.junctions.length > 1;
  }

  _getDeviceOfConnection(c) {
    const [i] = this.$config.overlapMap.get(c.e);
    return this.$devices[i];
  }

  $getConnectionTarget(c) {
    if (c.e >= 0) {
      const node = this.$config.repo.tree.nodes.get(c.e);
      return new Point(node.$AABB.$points[c.q]);
    }
    const [i, j] = this.$config.overlapMap.get(c.e);
    return this.$devices[i].$anchors[j][c.q];
  }

  _position() {
    const context = new PositioningContext(this);
    if (!context.$checkJunctions(this.$config.$singleMode)) return false;
    const isJoint = !this.$config.$singleMode && this.$config.repo.junctions.length > 1;
    if (!isJoint) return singleJunctionPositioner(context);
    return jointPositioner(context);
  }
}

/** BP hasOverlappingDevices: any two device region contours overlap */
function hasOverlappingDevices(devices) {
  const contours = devices.map((d) => d.$contour.map((c) => c.outer));
  for (let i = 0; i < contours.length; i++) {
    for (let j = i + 1; j < contours.length; j++) {
      for (const p1 of contours[i]) {
        for (const p2 of contours[j]) {
          // BP uses Overlap.$test (sweep-line), which detects area overlap
          // only: boundary-only contact (shared vertex/edge) is NOT an
          // overlap. The `edgeContact` option was counting it as such,
          // which rejected valid configurations.
          if (pathsOverlap(p1, p2)) return true;
        }
      }
    }
  }
  return false;
}

function* patternGenerator(config, proto) {
  const { createSpanBounds, checkSpanBounds } = require('./spanBound');
  const buffer = new Array(config.$partitions.length);
  const bounds = createSpanBounds(config);
  yield* recGen(config.$partitions, 0, buffer);
  function* recGen(partitions, depth, buf) {
    const partition = partitions[depth];
    for (const device of partition.$devices.values()) {
      buf[depth] = device;
      if (!checkSpanBounds(bounds, depth, buf)) continue;
      if (depth + 1 < partitions.length) {
        yield* recGen(partitions, depth + 1, buf);
      } else {
        const pattern = new Pattern(config, buf.concat());
        if (pattern.$valid) yield pattern;
      }
    }
  }
}

class Configuration {
  constructor(repo, config, singleMode = false) {
    this.repo = repo;
    this.$singleMode = singleMode;
    let parts = config.partitions;
    if (config.raw) {
      this._rawPartitions = parts;
      // shallow clone + cleanUp like BP (avoid mutating the raw array)
      parts = cleanUp(parts.map((p) => ({ overlaps: p.overlaps.map((o) => ({ ...o, c: o.c.map((c) => ({ ...c })) })) })));
    }
    this.$partitions = parts.map((p) => new Partition(this, p));
    const overlaps = [];
    for (const p of this.$partitions) overlaps.push(...p.$overlaps);
    this.$overlaps = overlaps;
    this.overlapMap = new Map();
    let k = -1;
    for (const [i, p] of this.$partitions.entries()) {
      for (const [j] of p.$overlaps.entries()) {
        this.overlapMap.set(k--, [i, j]);
      }
    }
    this._index = 0;
    this._patterns = new Store(patternGenerator(this, config));
    if (typeof config.index === 'number') {
      this._patterns.rest();
      this._index = config.index;
    } else {
      this._patterns.next();
    }
  }

  get $patterns() { return this._patterns.entries; }
  get $pattern() {
    const ps = this.$patterns;
    return ps.length ? ps[this._index] : null;
  }

  /** BP Configuration.$overlapMap alias (field built in constructor, k-- numbering). */
  get $overlapMap() { return this.overlapMap; }

  /** BP Configuration.$freeCorners — corners of type side/intersection,
   *  resolved to device coordinates. Cached (BP _freeCornerCache). */
  get $freeCorners() {
    if (this._freeCornerCache) return this._freeCornerCache;
    const result = [];
    for (const [i, partition] of this.$partitions.entries()) {
      for (const map of partition.$cornerMap) {
        const type = map.corner.type;
        if (type === CornerType.side || type === CornerType.intersection) {
          const device = this.$pattern.$devices[i];
          const corner = device.$resolveCornerMap(map);
          result.push({ map, corner, partition });
        }
      }
    }
    return (this._freeCornerCache = result);
  }

  /** BP Configuration.$sideDiagonals — side corners extended toward their
   *  external connection target (or to the corner itself when the line
   *  degenerates), tagged with the parent junction's c[0]/c[2] quadrant codes. */
  get $sideDiagonals() {
    const result = [];
    for (const { map, corner, partition } of this.$freeCorners) {
      if (map.corner.type !== CornerType.side) continue;
      const targets = partition.$getExternalConnectionTargets(map);
      let diagonal = new Line(targets[0], targets[1]);
      if (diagonal.$isDegenerated) {
        diagonal = new Line(diagonal.p1, corner);
      }
      // BP SideDiagonal.p0 — extra field carrying the side corner itself
      // (Line keeps its original p1/p2 endpoints).
      diagonal.p0 = corner;
      const overlap = partition.$overlaps[map.overlapIndex];
      const { c } = this.repo.$junctions[overlap.parent];
      diagonal.$quadrants = [c[0], c[2]].map((end) =>
        makeQuadrantCode(end.e, end.q)
      );
      result.push(diagonal);
    }
    return result;
  }
  get $length() { return this._patterns.done ? this.$patterns.length : undefined; }
  $complete() { this._patterns.rest(); }

  get $signature() { return JSON.stringify(this.toJSON()); }
  toJSON() {
    return {
      partitions: this.$partitions.map((p) => ({ overlaps: p.$overlaps })),
    };
  }
}

/** BP GeneratorUtil.$first */
function* firstGen(generators, filter) {
  for (const gen of generators) {
    let found = false;
    for (const value of gen) {
      const check = filter(value);
      if (check) yield value;
      if (check !== false) found = true;
    }
    if (found) return;
  }
}

function configFilter() {
  return (config) => config.$pattern != null;
}

function* singleGadget(context, index, gadget) {
  const j = context.repo.junctions[index];
  const overlap = context.$toOverlap(j, index);
  if (gadget) overlap.gadget = gadget;
  yield context.$make([{ overlaps: [overlap] }], true);
}

function* doubleRelay(context, index) {
  const j = context.repo.junctions[index];
  const make = (overlaps) => context.$make(overlaps.map((o) => ({ overlaps: [o] })), true);

  if ((j.ox * j.oy) % 2) return; // Odd area won't work
  if (j.ox < j.oy) {
    for (let y = 1; y <= j.oy / 2; y++) {
      const c = make(context.$cut(j, index, 0, y));
      if (c.$pattern) {
        yield c;
        yield make(context.$cut(j, index, 0, j.oy - y));
      }
    }
  } else {
    for (let x = 1; x <= j.ox / 2; x++) {
      const c = make(context.$cut(j, index, x, 0));
      if (c.$pattern) {
        yield c;
        yield make(context.$cut(j, index, j.ox - x, 0));
      }
    }
  }
}

function* singleConfigGenerator(context, index) {
  yield* firstGen(
    [
      singleGadget(context, index),
      doubleRelay(context, index),
      singleGadget(context, index, GadgetStrategy.halfIntegral),
      singleGadget(context, index, GadgetStrategy.universal),
    ],
    configFilter()
  );
}

function* configGenerator(repo) {
  // BP configGenerator.ts:43 — `if(!repo.$isValid) return; // No need to
  // search`. Without this gate an invalid repo (failed delta-point / nested
  // overlap / crossing checks) still produced configurations, while BP skips
  // the search altogether ($pattern = null → patternNotFound notification).
  if (!repo.$isValid) return;
  if (repo.junctions.length === 1) {
    const context = new ConfigGeneratorContext(repo);
    yield* singleConfigGenerator(context, 0);
  } else {
    const { generalConfigGenerator } = require('./generalContext');
    yield* generalConfigGenerator(repo);
  }
}

class Repository {
  constructor(junctions, tree) {
    this.tree = tree || null;
    const j0 = junctions[0];
    const tip = j0.tip || j0.$tip;
    // BP-faithful (repository.ts:108):
    //   this.$f = junctions[0].$f;
    //   this.$junctions = junctions.map(j => j.$toOrientedJSON(this.$f));
    // Orient every junction to the first junction's f.x (swap c[0]<->c[2] when
    // that junction's own f.x differs), setting f to the reference. This makes
    // c[0] the consistent "left" flap across the repo, independent of the
    // per-junction id ordering of a/b. Without it, the config generator's
    // joint-corner branch (UR/LL) flips under id permutation.
    const f = j0.f || j0.$f || null;
    this.f = f;
    this.junctions = f
      ? junctions.map((j) => {
          const base =
            typeof j.toJSON === 'function' ? junctionToJSON(j) : Object.assign({}, j);
          if (j.$tip && !base.tip) base.tip = j.$tip;
          const jf = base.f || (j.$f ? { x: j.$f.x, y: j.$f.y } : f);
          if (jf.x !== f.x) {
            base.f = { x: f.x, y: f.y };
            const c = base.c.slice();
            [c[0], c[2]] = [c[2], c[0]];
            base.c = c;
          } else {
            base.f = { x: jf.x, y: jf.y };
          }
          return base;
        })
      : junctions;
    this.origin = { x: tip.x, y: tip.y };
    // BP createQuadrants: oppositeMap[a] ||= []).push(b) per junction.
    this.$oppositeMap = {};
    for (const j of junctions) {
      const a = j.c[0].e;
      const b = j.c[2].e;
      (this.$oppositeMap[a] ||= []).push(b);
      (this.$oppositeMap[b] ||= []).push(a);
    }
    // BP Repository._index (current configuration index; prototype-based
    // switching not ported — stays 0).
    this._index = 0;
    this._joinerCache = new Map();
    this.quadrants = new Map();
    this.directionalQuadrants = [[], [], [], []];
    if (tree) {
      // BP createQuadrants: group junctions by their two corner codes
      // ($q1/$q2), build one Quadrant per code, then group by direction
      // and sort by weight (minQuadrantWeightComparator).
      const quadrantCodes = new Map();
      for (const j of junctions) {
        for (const c of [j.c[0], j.c[2]]) {
          const code = (c.e << 2) | c.q;
          if (!quadrantCodes.has(code)) quadrantCodes.set(code, []);
          quadrantCodes.get(code).push(j);
        }
      }
      for (const [code, relevant] of quadrantCodes) {
        const quadrant = new Quadrant(code, relevant, tree);
        this.quadrants.set(code, quadrant);
        this.directionalQuadrants[quadrant.q].push(quadrant);
      }
      for (let q = 0; q < 4; q++) {
        this.directionalQuadrants[q].sort(minQuadrantWeightComparator);
      }
    }
    // BP: this.$nodeSet = new NodeSet(junctions, map) right after
    // createQuadrants. Without a tree there are no nodes to cover, so
    // $nodeSet stays null (documented deviation, same as $isValid).
    this.$nodeSet = tree
      ? new NodeSet(this.junctions, this.quadrants, tree)
      : null;
    // BP Repository.$isValid = Boolean(prototype?.pattern) || _checkValidity().
    // No prototype loading here; without a tree the structural checks cannot
    // run, so validity defaults to true (documented deviation).
    this.$isValid = tree ? checkValidity(this.junctions, tree) : true;
    this._configurations = new Store(configGenerator(this));
  }

  /** BP Repository.$getJoiner */
  $getJoiner(overlaps) {
    const key = JSON.stringify(overlaps, (k, v) => (k === 'join' ? undefined : v));
    let j = this._joinerCache.get(key);
    if (!j) {
      j = new Joiner(overlaps, this);
      this._joinerCache.set(key, j);
    }
    return j;
  }
  get $configurations() { return this._configurations.entries; }

  /** BP alias — repoTrace/patternContour read repo.$junctions. */
  get $junctions() { return this.junctions; }

  /** BP Repository.$configuration: configurations[this._index] or null. */
  get $configuration() {
    const configs = this.$configurations;
    if (configs.length === 0) return null;
    return configs[this._index] || null;
  }

  /** BP Repository.$pattern: $configuration?.$pattern ?? null. */
  get $pattern() {
    const c = this.$configuration;
    return c ? c.$pattern : null;
  }

  /** BP Repository.$direction: FW when $f.x == $f.y, else BW. */
  get $direction() {
    return this.f.x == this.f.y ? SlashDirection.FW : SlashDirection.BW;
  }
  get $configuration() {
    const c = this.$configurations;
    return c.length ? c[0] : null;
  }
  get $pattern() { return this.$configuration ? this.$configuration.$pattern : null; }
  $complete() {
    this._configurations.rest();
    for (const c of this.$configurations) c.$complete();
  }

  /** BP Repository.$getMaxIntersectionDistance (via NodeSet.$distTriple) */
  $getMaxIntersectionDistance(r1, r2, oriented) {
    if (!this.tree) return 0;
    const q = oriented ? 2 : 0;
    const n1 = r1.c[q].e;
    const n2 = r2.c[q].e;
    const n3 = r1.c[2 - q].e;
    return distTriple(this.tree, n1, n2, n3).d3;
  }
}

module.exports = {
  CornerType,
  GadgetStrategy,
  Store,
  cleanUp,
  ConfigGeneratorContext,
  junctionToJSON,
  Partition,
  Device,
  PositioningContext,
  Pattern,
  Configuration,
  Repository,
  singleJunctionPositioner,
  singleConfigGenerator,
  deviceGenerator,
};
