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

/** BP ConfigGeneratorContext.$toOverlap (single overlap, id -> 0) */
function toOverlap(j, parentIndex, id = 0) {
  return {
    id,
    c: j.c.map((c) => ({ ...c })),
    ox: j.ox,
    oy: j.oy,
    parent: parentIndex,
  };
}

/** BP deviceGenerator (single overlap only) */
function* deviceGenerator(data, config) {
  const junctions = config.repo.junctions;
  const overlaps = data.overlaps;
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
  }

  /** BP PositioningContext.$checkJunctions (trivial single-junction case only) */
  $checkJunctions() {
    if (this.junctions.length === 1 && this.gadgets.length === 1) return true;
    return false; // general chains not ported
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
    if (!context.$checkJunctions()) return false;
    const isJoint = this.$config.repo.junctions.length > 1;
    if (!isJoint) return singleJunctionPositioner(context);
    return false; // jointPositioner not ported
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
  constructor(repo, config) {
    this.repo = repo;
    this.$partitions = config.partitions.map((p) => new Partition(this, p));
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

function* singleGadget(repo, index, gadget) {
  const j = repo.junctions[index];
  const overlap = toOverlap(j, index, 0);
  if (gadget) overlap.gadget = gadget;
  yield new Configuration(repo, { partitions: [{ overlaps: [overlap] }] });
}

function* doubleRelay(repo, index) {
  // (only the odd-area early-return path is needed for the two-flap oracle)
  const j = repo.junctions[index];
  if ((j.ox * j.oy) % 2) return;
  // even-area double relay not ported yet
}

function* singleConfigGenerator(repo, index) {
  yield* firstGen(
    [
      singleGadget(repo, index),
      doubleRelay(repo, index),
      singleGadget(repo, index, GadgetStrategy.halfIntegral),
      singleGadget(repo, index, GadgetStrategy.universal),
    ],
    configFilter()
  );
}

function* configGenerator(repo) {
  if (repo.junctions.length === 1) {
    yield* singleConfigGenerator(repo, 0);
  } else {
    throw new Error('general (multi-junction) config generator not ported');
  }
}

class Repository {
  constructor(junctions) {
    this.junctions = junctions;
    this.f = junctions[0].f;
    this.origin = { x: junctions[0].tip.x, y: junctions[0].tip.y };
    this._configurations = new Store(configGenerator(this));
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
}

module.exports = {
  CornerType,
  GadgetStrategy,
  Store,
  junctionToJSON,
  Partition,
  Device,
  PositioningContext,
  Pattern,
  Configuration,
  Repository,
  singleJunctionPositioner,
  deviceGenerator,
};
