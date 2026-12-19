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
const { Gadget, universalGPS, kamiyaHalfIntegral } = require('./gadget');
const { Point } = require('./geometry');
const { distTriple } = require('./tree');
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

/** Convert a ValidJunction (our port) to BP's JJunction JSON */
function junctionToJSON(j) {
  const opp = (j.$dir + 2) % 4;
  return {
    c: [
      { type: CornerType.flap, e: j.$a.id, q: j.$dir },
      { type: CornerType.side },
      { type: CornerType.flap, e: j.$b.id, q: opp },
      { type: CornerType.side },
    ],
    f: j.$f,
    ox: j.$o.x,
    oy: j.$o.y,
    sx: j.$s.x,
    tip: j.$tip,
  };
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
  }

  /** first outward connection point */
  get $displacementReference() {
    return this.$overlaps[0].c[0];
  }
}

class Device {
  constructor(pattern, partition, data) {
    this.$pattern = pattern;
    this.$partition = partition;
    this.$gadgets = data.gadgets.map((g) => (g instanceof Gadget ? g : new Gadget(g)));
    this.$addOns = [];
    this.$location = { x: 0, y: 0 };
  }

  /** BP Device.$offset setter */
  set $offset(v) {
    const { x, y } = this.$pattern.$config.repo.f;
    this.$location = { x: v * x, y: v * y };
  }
  get $offset() { return this.$location.x; }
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
    // _setupSlackForOverlap: only corners of type `internal` matter (cuts);
    // single-overlap configs have flap/side corners only -> no-op.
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
  // the 2-device single-junction case and >=4 are not ported yet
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
  }

  _position() {
    const context = new PositioningContext(this);
    if (!context.$checkJunctions(this.$config.$singleMode)) return false;
    const isJoint = !this.$config.$singleMode && this.$config.repo.junctions.length > 1;
    if (!isJoint) return singleJunctionPositioner(context);
    return jointPositioner(context);
  }
}

function* patternGenerator(config, proto) {
  const buffer = new Array(config.$partitions.length);
  yield* recGen(config.$partitions, 0, buffer);
  function* recGen(partitions, depth, buf) {
    const partition = partitions[depth];
    for (const device of partition.$devices.values()) {
      buf[depth] = device;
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
  // (only the odd-area early-return path is needed for the single-junction oracle)
  const j = context.repo.junctions[index];
  if ((j.ox * j.oy) % 2) return;
  // even-area double relay not ported yet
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
    this.junctions = junctions;
    this.tree = tree || null;
    this.f = junctions[0].f;
    this.origin = { x: junctions[0].tip.x, y: junctions[0].tip.y };
    this._joinerCache = new Map();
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
