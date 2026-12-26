// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's GeneralConfigGeneratorContext (single-joint case only).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/generators/{generalConfigGenerator,
 *           generalConfigGeneratorContext}.ts (MIT)
 *
 * Ported: joint grouping, $rankCombination, $search (single joint),
 * _makePlan / _applyPlan (no relayedJoin), _joinOverlaps, _searchRelayJoin.
 * Not ported: _searchBridged (2 joints / bridge), _searchSplitJoin,
 *             fan (3-item) plans beyond createPlans, base/standard joins.
 */

const {
  ConfigGeneratorContext,
  Configuration,
  CornerType,
  singleConfigGenerator,
  cleanUp,
} = require('./configuration');
const PL = require('./plan');
const { relayOntoKept } = require('./relay');
const SJ = require('./splitJoin');

const MAX_CONNECTION_RANK = PL.MAX_CONNECTION_RANK;
const RELAY_RANK = PL.RELAY_RANK;
const FAN_SIZE = 3;
const Direction = { UR: 0, UL: 1, LL: 2, LR: 3 };
const opposite = (d) => (d + 2) % 4;
const convertIndex = (c) => -c - 1;
const makeQuadrantCode = (id, q) => (id << 2) | q;
const getNodeId = (code) => code >>> 2;
const getQuadrant = (code) => code & 3;

function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

class GeneralConfigGeneratorContext extends ConfigGeneratorContext {
  constructor(repo) {
    super(repo);
    this.singleMode = true;

    const junctionMap = new Map();
    const configs = [];
    for (let i = 0; i < repo.junctions.length; i++) {
      const junction = repo.junctions[i];
      const c1 = junction.c[0];
      const c2 = junction.c[2];
      const code1 = makeQuadrantCode(c1.e, c1.q);
      const code2 = makeQuadrantCode(c2.e, c2.q);
      if (!junctionMap.has(code1)) junctionMap.set(code1, []);
      junctionMap.get(code1).push(i);
      if (!junctionMap.has(code2)) junctionMap.set(code2, []);
      junctionMap.get(code2).push(i);
      configs[i] = [...singleConfigGenerator(this, i)];
    }

    const joints = [];
    let maxRank = 0;
    for (const [code, junctionIndices] of junctionMap) {
      if (junctionIndices.length > 1) {
        const max = (junctionIndices.length - 1) * MAX_CONNECTION_RANK;
        const nodeId = getNodeId(code);
        joints.push({
          nodeId,
          q: getQuadrant(code),
          max,
          items: junctionIndices.map((i) => {
            const j = repo.junctions[i];
            const oppositeId = j.c[0].e === nodeId ? j.c[2].e : j.c[0].e;
            return {
              index: i,
              junction: j,
              oppositeNodeId: oppositeId,
              configs: configs[i],
              split: Boolean(configs[i][0] && configs[i][0].$partitions.length > 1),
            };
          }),
        });
        maxRank += max;
      }
    }
    this._joints = joints;
    this.maxRank = maxRank;
  }

  $checkPreconditions() {
    if (this._joints.length > 2) return false;
    const sizes = this._joints.map((j) => j.items.length);
    if (sizes.some((n) => n !== 2 && n !== FAN_SIZE)) return false;
    // Documented deviation from BP (2026-12-23, oracle_multi_joints0.ts):
    // BP crashes here — findBridge([]) destructures `const [j1, j2] = joints`
    // then reads `j1.items` on undefined. In BP's own pipeline this is
    // unreachable (stretch grouping unions quadrant codes, so any
    // multi-junction stretch has >= 1 shared code -> >= 1 joint), but a
    // Repository built directly from JJunction JSON can hit it. BP's clear
    // intent is to reject non-foldable setups, so degrade gracefully:
    // 0 joints => preconditions false => 0 configs, no crash.
    if (this._joints.length === 0) return false;
    return this._joints.length === 1 || findBridge(this._joints) !== undefined;
  }

  *$rankCombination(targetRank, ranks = []) {
    if (targetRank < 0) return;
    const depth = ranks.length;
    const joint = this._joints[depth];
    if (depth === this._joints.length - 1) {
      if (targetRank <= joint.max) yield ranks.concat(targetRank);
    } else {
      for (let rank = 0; rank <= joint.max && rank <= targetRank; rank++) {
        yield* this.$rankCombination(targetRank - rank, ranks.concat(rank));
      }
    }
  }

  *$search(ranks) {
    if (this._joints.length > 1) {
      yield* this._searchBridged(ranks);
      return;
    }
    const joint = this._joints[0];
    const rank = ranks[0];

    if (!joint.plans) joint.plans = PL.createJointPlans(sortItems(joint.items, joint));
    for (const plan of joint.plans) {
      if (plan.rank === rank) {
        const cfg = this._makePlan(joint, plan);
        if (cfg) yield cfg;
      }
    }
    if (joint.items.length === FAN_SIZE) return;

    const splitCount = joint.items.filter((item) => item.split).length;
    if (splitCount === 0) {
      if (rank <= RELAY_RANK) return;
      const overlaps = this._itemsToOverlaps(joint.items);
      for (const partition of this._searchRelayJoin(overlaps, rank - 1)) {
        yield this.$make([partition]);
      }
    } else if (rank >= splitCount) {
      yield* this._searchSplitJoin(joint, rank - splitCount);
    }
  }

  *_searchBridged(ranks) {
    const bridge = findBridge(this._joints);
    if (bridge === undefined) return;
    const choices = this._joints.map((joint, k) => {
      if (!joint.plans) joint.plans = PL.createJointPlans(sortItems(joint.items, joint));
      const sortedItems = sortItems(joint.items, joint);
      const i = sortedItems.findIndex((item) => item.index === bridge);
      return filterBridgePlans(joint.plans, i, ranks[k]);
    });
    for (const plans of PL.product(choices)) {
      const overlaps = this.repo.junctions.map((j, i) => this.$toOverlap(j, i));
      const partitions = [];
      let ok = true;
      for (const [k, joint] of this._joints.entries()) {
        const list = joint.items.map((item) => overlaps[item.index]);
        const applied = this._applyPlan(joint, plans[k], list);
        if (!applied) { ok = false; break; }
        partitions.push(...applied);
      }
      if (!ok) continue;
      const rest = overlaps[bridge];
      if (rest.ox <= 0 || rest.oy <= 0 || PL.isOddArea(rest)) continue;
      yield this.$make(mergePartitions(overlaps, partitions));
    }
  }

  _makePlan(joint, plan) {
    const overlaps = this._itemsToOverlaps(joint.items);
    const partitions = this._applyPlan(joint, plan, overlaps);
    if (!partitions) return null;
    return this.$make(partitions.map((o) => ({ overlaps: o })));
  }

  _itemsToOverlaps(items) {
    return items.map((item) => {
      const o = this.$toOverlap(item.junction, item.index);
      o.junction = item.junction; // needed by sortItems / createJointPlans
      return o;
    });
  }

  _applyPlan(joint, plan, overlaps) {
    const sorted = sortItems(overlaps, joint);
    for (const [i, gadget] of plan.gadgets.entries()) {
      if (gadget) sorted[i].gadget = gadget;
    }
    const kept = plan.kept.map((i) => sorted[i]);
    const fan = joint.items.length > 2;
    const s = getJointCorner(joint);

    if (plan.relayedJoin) {
      const join = plan.joins[plan.joins.length - 1];
      const pair = plan.relayedJoin.map((i) => sorted[i]);
      return this._makeRelayedJoin(s, kept[0], pair, join);
    }

    for (const [i, join] of plan.joins.entries()) {
      let [o1, o2] = [kept[i], kept[i + 1]];
      const reverse = fan ? o2 === sorted[1] : overlaps.indexOf(o1) > overlaps.indexOf(o2);
      if (reverse) [o1, o2] = [o2, o1];
      this._joinOverlaps(o1, o2, join);
    }

    const relayed = sorted.filter((o) => !kept.includes(o));
    const relays = PL.getRelays(sorted.length, plan);
    const at = (i) => (i === undefined ? undefined : sorted[i]);
    const farFlap = (o) => this.repo.junctions[o.parent].c[opposite(s)].e;
    for (const { index, narrow, wide } of relays) {
      relayOntoKept(sorted[index], s, at(narrow), at(wide), farFlap);
    }

    if (!fan) {
      if (relayed.length === 0) return [overlaps];
      return sorted.map((o) => [o]);
    }
    const middle = kept.filter((o) => o === sorted[1]);
    const joined = [...middle, ...kept.filter((o) => o !== sorted[1])];
    return [joined, ...relayed.map((o) => [o])];
  }

  /**
   * Port of BP's _makeRelayedJoin. The two overlaps not kept (pair, sorted
   * by width) are cut by the kept one, joined to each other, and the join is
   * relayed onto the side corner of the kept one. The middle one is the one
   * being joined onto (as in the fans), so it is the one connecting to the
   * kept one.
   *
   * @param s      The joint corner.
   * @param kept   The single kept overlap.
   * @param pair   The two relayed overlaps, sorted by width (pair[0] narrower).
   * @param join   The JoinStrategy for the pair.
   */
  _makeRelayedJoin(s, kept, pair, join) {
    const keptIsNarrow = kept.ox < pair[0].ox;
    const [middle, outer] = keptIsNarrow ? pair : [pair[1], pair[0]];

    // Join first, as the orientation is decided by the joint corners
    this._joinOverlaps(middle, outer, join);
    const narrow = keptIsNarrow ? kept : undefined;
    const wide = keptIsNarrow ? undefined : kept;
    const farFlap = (o) => this.repo.junctions[o.parent].c[opposite(s)].e;
    relayOntoKept(middle, s, narrow, wide, farFlap);

    // The outer one is cut in the same way, and its connection to the kept
    // one goes through the middle one in the join.
    if (keptIsNarrow) outer.ox -= kept.ox;
    else outer.oy -= kept.oy;
    if (s === Direction.UR) outer.shift = middle.shift;

    return [[kept], [middle, outer]];
  }

  *_searchJoinPartitions(factory, rank) {
    yield* this._searchJoin(factory(), rank);
    if (rank > 2) yield* this._searchRelayJoin(factory(), rank - 1);
  }

  *_searchJoin(overlaps, rank) {
    const strategy = PL.resolveJoinRank(rank);
    if (!strategy) return;
    const [o1, o2] = overlaps;
    this._joinOverlaps(o1, o2, strategy);
    yield { overlaps };
  }

  *_searchSplitJoin(joint, rank) {
    if (!joint.splitItems) {
      joint.splitItems = joint.items.map((i) => SJ.toSplitItems(i, joint.nodeId));
    }
    for (const item1 of joint.splitItems[0]) {
      for (const item2 of joint.splitItems[1]) {
        if (item1.split && item1.split.isHorizontal === (item2.split && item2.split.isHorizontal)) {
          continue;
        }
        if (!item1.split && !item2.split) continue;
        const o1 = item1.overlap;
        const o2 = item2.overlap;
        if (SJ.cover(o1, o2) || SJ.cover(o2, o1)) continue;
        if (SJ.isRelayedOntoJoin(item1, item2) && SJ.isRelayedOntoJoin(item2, item1)) continue;
        const joins = this._searchJoinPartitions(() => clone([o1, o2]), rank);
        for (const join of joins) {
          const partitions = [join];
          const remain1 = SJ.getExposedPart(item1, item2, join);
          const remain2 = SJ.getExposedPart(item2, item1, join);
          if (remain1) partitions.push(remain1);
          if (remain2) partitions.push(remain2);
          yield this.$make(partitions);
        }
      }
    }
  }

  * _searchRelayJoin(overlaps, rank) {
    const strategy = PL.resolveJoinRank(rank);
    if (!strategy) return;

    const [o1, o2] = overlaps;
    const oriented = o1.c[0].e === o2.c[0].e;
    const o1x = o2.ox > o1.ox;
    const x = (o1x ? o1 : o2).ox;
    const y = (o1x ? o2 : o1).oy;

    for (let n = 1; n < x; n++) {
      const [o1p, o2p] = clone([o1, o2]);
      const o = this._joinOverlaps(o1p, o2p, strategy, !o1x);
      o.ox -= n;
      if (oriented) o.shift = { x: n, y: 0 };
      yield { overlaps: [o1p, o2p] };
    }

    for (let n = 1; n < y; n++) {
      const [o1p, o2p] = clone([o1, o2]);
      const o = this._joinOverlaps(o1p, o2p, strategy, o1x);
      o.oy -= n;
      if (oriented) o.shift = { x: 0, y: n };
      yield { overlaps: [o1p, o2p] };
    }
  }

  _joinOverlaps(o1, o2, join, reverse = false) {
    if (reverse) [o1, o2] = [o2, o1];
    const oriented = o1.c[0].e === o2.c[0].e;
    const c = oriented ? Direction.UR : Direction.LL;
    const offset = o2.ox > o1.ox ? 3 : 1; // previousQuadrantOffset : nextQuadrantOffset
    const q = (offset + c) % 4;
    o2.c[c] = { type: CornerType.coincide, e: o1.id, q: c };
    const other = this.repo.junctions[o1.parent].c[opposite(c)].e;
    o2.c[q] = { type: CornerType.intersection, e: other };
    o1.c[opposite(q)] = { type: CornerType.coincide, e: o2.id, q };
    o2.join = join;
    return o2;
  }
}

/** BP findBridge: the single junction index shared by two joints */
function findBridge(joints) {
  const [j1, j2] = joints;
  const indices = j1.items
    .map((item) => item.index)
    .filter((i) => j2.items.some((item) => item.index === i));
  return indices.length === 1 ? indices[0] : undefined;
}

/** BP mergePartitions */
function mergePartitions(overlaps, partitions) {
  const result = partitions.filter((p) => p.length > 1).map((p) => p.slice());
  for (const o of overlaps) {
    if (!result.some((p) => p.includes(o))) result.push([o]);
  }
  return result.map((p) => ({ overlaps: p }));
}

/** BP filterBridgePlans */
function filterBridgePlans(plans, index, rank) {
  return plans.filter((plan) =>
    plan.rank === rank && !plan.relayedJoin &&
    !plan.kept.includes(index) && plan.gadgets[index] === undefined);
}

function getJointCorner(joint) {
  const j = joint.items[0].junction;
  return j.c[0].e === joint.nodeId ? Direction.UR : Direction.LL;
}

function sortItems(list, joint) {
  return PL.sortByWidth(list, joint.items.map((item) => item.junction));
}

/** BP generalConfigGenerator */
function* generalConfigGenerator(repo) {
  const context = new GeneralConfigGeneratorContext(repo);
  if (!context.$checkPreconditions()) return;

  for (let rank = 0; rank <= context.maxRank; rank++) {
    let found = false;
    for (const combination of context.$rankCombination(rank)) {
      for (const config of context.$search(combination)) {
        if (config.$pattern != null) {
          yield config;
          found = true;
        }
      }
    }
    if (found) return;
  }
}

module.exports = {
  GeneralConfigGeneratorContext,
  generalConfigGenerator,
  getJointCorner,
  sortItems,
  convertIndex,
  findBridge,
  mergePartitions,
  filterBridgePlans,
};
