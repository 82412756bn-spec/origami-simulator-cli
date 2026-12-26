// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's joint "plans" (combinatorial planning of how a set of
 * overlaps at a joint are kept / joined / relayed).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/generators/searchUtils/{plan,rank}.ts (MIT)
 */

const JoinStrategy = {
  simple: 'SIMPLE',
  perfect: 'PERFECT',
  baseJoin: 'BASE_JOIN',
  standardJoin: 'STANDARD_JOIN',
};

const GadgetStrategy = { halfIntegral: 'HALFINTEGRAL', universal: 'UNIVERSAL' };

const RELAY_RANK = 1;

const JOIN_RANKS = {
  [JoinStrategy.perfect]: 0,
  [JoinStrategy.simple]: 2,
  [JoinStrategy.baseJoin]: 4,
  [JoinStrategy.standardJoin]: 6,
};

const HALF_INTEGRAL_CONNECTION_RANK = JOIN_RANKS[JoinStrategy.standardJoin] + RELAY_RANK + 1;
const UNIVERSAL_CONNECTION_RANK = HALF_INTEGRAL_CONNECTION_RANK + 1;
const MAX_CONNECTION_RANK = UNIVERSAL_CONNECTION_RANK;

function resolveJoinRank(rank) {
  for (const [strategy, r] of Object.entries(JOIN_RANKS)) {
    if (r === rank) return strategy;
  }
  return undefined;
}

const STRUCTURES = {
  2: [{ kept: [0] }, { kept: [1] }, { kept: [0, 1] }],
  3: [
    { kept: [0, 1, 2] },
    { kept: [0, 1] },
    { kept: [1, 2] },
    { kept: [1] },
    { kept: [0, 2] },
    { kept: [0] },
    { kept: [2] },
    { kept: [0], relayedJoin: [1, 2] },
    { kept: [2], relayedJoin: [0, 1] },
  ],
};

/** BP getRelays */
function getRelays(count, structure) {
  const { kept, relayedJoin } = structure;
  if (relayedJoin) return [];
  const middle = (count - 1) / 2;
  const order = [...Array(count).keys()]
    .filter((i) => !kept.includes(i))
    .sort((a, b) => Math.abs(b - middle) - Math.abs(a - middle));
  const placed = kept.concat();
  return order.map((index) => {
    const narrowCandidates = placed.filter((k) => k < index);
    const wideCandidates = placed.filter((k) => k > index);
    const narrow = narrowCandidates.length ? Math.max(...narrowCandidates) : -Infinity;
    const wide = wideCandidates.length ? Math.min(...wideCandidates) : Infinity;
    placed.push(index);
    return {
      index,
      narrow: Number.isFinite(narrow) ? narrow : undefined,
      wide: Number.isFinite(wide) ? wide : undefined,
    };
  });
}

const { perfect: P, simple: S, baseJoin: B, standardJoin: T } = JoinStrategy;
const { halfIntegral: H, universal: U } = GadgetStrategy;

function isOddArea(o) { return (o.ox * o.oy) % 2 === 1; }

function* product(lists) {
  if (!lists.length) { yield []; return; }
  const [first, ...rest] = lists;
  for (const item of first) {
    for (const tail of product(rest)) yield [item, ...tail];
  }
}

function getPieceSizes(sizes, structure) {
  const result = sizes.concat();
  const { kept, relayedJoin } = structure;
  if (relayedJoin) {
    const k = sizes[kept[0]];
    for (const i of relayedJoin) {
      const { ox, oy } = sizes[i];
      result[i] = i > kept[0] ? { ox: ox - k.ox, oy } : { ox, oy: oy - k.oy };
    }
  }
  for (const { index, narrow, wide } of getRelays(sizes.length, structure)) {
    const size = sizes[index];
    result[index] = {
      ox: size.ox - (narrow === undefined ? 0 : result[narrow].ox),
      oy: size.oy - (wide === undefined ? 0 : result[wide].oy),
    };
  }
  return result;
}

function getJoinChoices(structure) {
  const count = structure.kept.length - 1 + (structure.relayedJoin ? 1 : 0);
  return Array.from({ length: count }, () => [P, S, B, T]);
}

function isJoined(structure, i) {
  const { kept, relayedJoin } = structure;
  return (kept.length > 1 && kept.includes(i)) || Boolean(relayedJoin?.includes(i));
}

function getGadgetChoices(odd, joined, fan) {
  if (!joined) return odd ? [H, U] : [undefined, U];
  if (!odd) return [undefined];
  return fan ? [H] : [H, U];
}

function getConnectionRank(base, pieces, gadgets) {
  const strategies = pieces.map((i) => gadgets[i]);
  if (strategies.includes(U)) return UNIVERSAL_CONNECTION_RANK;
  if (strategies.includes(H)) return HALF_INTEGRAL_CONNECTION_RANK;
  return base;
}

function getRank(plan) {
  const { kept, joins, gadgets, relayedJoin } = plan;
  const pairs = kept.slice(1).map((k, i) => [kept[i], k]);
  if (relayedJoin) pairs.push(relayedJoin.concat());

  let rank = 0;
  for (const [i, join] of joins.entries()) {
    rank += getConnectionRank(JOIN_RANKS[join], pairs[i], gadgets);
  }
  if (relayedJoin) rank += getConnectionRank(RELAY_RANK, kept.concat(), gadgets);

  for (const { index, narrow, wide } of getRelays(gadgets.length, plan)) {
    const single = narrow === undefined || wide === undefined;
    const pieces = single && kept.length === 1 ? [index, kept[0]] : [index];
    rank += getConnectionRank(RELAY_RANK, pieces, gadgets);
  }
  return rank;
}

function isDominated(plan, choices) {
  for (const [i, gadget] of plan.gadgets.entries()) {
    const index = choices[i].indexOf(gadget);
    for (const better of choices[i].slice(0, index)) {
      const gadgets = plan.gadgets.concat();
      gadgets[i] = better;
      if (getRank({ ...plan, gadgets }) === plan.rank) return true;
    }
  }
  return false;
}

/** BP createPlans */
function createPlans(sizes, filter) {
  const result = [];
  for (const structure of STRUCTURES[sizes.length]) {
    const pieces = getPieceSizes(sizes, structure);
    if (pieces.some((p) => p.ox <= 0 || p.oy <= 0)) continue;
    const fan = sizes.length > 2;
    const gadgetChoices = pieces.map((size, i) =>
      getGadgetChoices(isOddArea(size), isJoined(structure, i), fan)
    );
    for (const joins of product(getJoinChoices(structure))) {
      // earlier pieces become non-integral first
      for (const gadgetsReversed of product(gadgetChoices.slice().reverse())) {
        const gadgets = gadgetsReversed.slice().reverse();
        const plan = { ...structure, joins, gadgets, rank: 0 };
        plan.rank = getRank(plan);
        if (isDominated(plan, gadgetChoices)) continue;
        if (!filter || filter(plan)) result.push(plan);
      }
    }
  }
  return result;
}

function sortByWidth(list, sizes) {
  const order = sizes.map((_, i) => i);
  order.sort((a, b) => sizes[a].ox - sizes[b].ox || sizes[b].oy - sizes[a].oy);
  return order.map((i) => list[i]);
}

/** BP createJointPlans (items: [{junction, split,...}]) */
function createJointPlans(items) {
  const sizes = items.map((item) => item.junction);
  if (!items.some((item) => item.split)) return createPlans(sizes);
  if (items.length > 2) return [];
  return createPlans(sizes, (plan) => plan.kept.length === 1);
}

module.exports = {
  JoinStrategy,
  GadgetStrategy,
  RELAY_RANK,
  JOIN_RANKS,
  HALF_INTEGRAL_CONNECTION_RANK,
  UNIVERSAL_CONNECTION_RANK,
  MAX_CONNECTION_RANK,
  resolveJoinRank,
  STRUCTURES,
  getRelays,
  isOddArea,
  product,
  createPlans,
  sortByWidth,
  createJointPlans,
  getRank,
};
