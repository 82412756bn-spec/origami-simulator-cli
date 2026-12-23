'use strict';

/**
 * Fan parity corpus + JS driver — the durable half of the BP parity check.
 *
 * ## Why this file exists
 *
 * The 23-fan × 24-permutation × 2-sign × 2-transpose corpus (2208 cases) is
 * the regression net for the BoxPleating Studio port. It compares our
 * `Repository` against BP Studio's own output.
 *
 * BP's source is NOT vendored here (it lives in a separate upstream checkout,
 * see `docs/BOXPLEAT-PORT-PLAN.md`). Instead we keep:
 *
 *   · this file  — the corpus + our side of the comparison
 *   · `golden.txt` — the expected output, generated from BP (see README)
 *
 * so the check runs offline, in CI, forever.
 *
 * ## The ILine trap (read before touching the geometry comparison)
 *
 * BP's `ILine` is `[IPoint, IPoint]` — an array of two `{x, y}` points —
 * **not** `{x1, y1, x2, y2}`. An earlier version of the comparison harness
 * read `l.x1 / l.y1`, which is `undefined` on an array, and therefore
 * serialized *every* ridge as `NaN,NaN`. Both sides did it, so the harness
 * was blind to geometry and only ever compared counts. Fixing it (see
 * `normLine` below) revealed that the parity numbers quoted at the time
 * (47.8%) came from that degenerate instrument and are **void**; the
 * comparable pre-fix number is 30.4% (672/2208), measured with this
 * harness against this golden.
 *
 * If you ever regenerate `golden.txt`, use this `normLine` — reading
 * `l.x1` silently turns the whole check into a count-only check again.
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const S = require('../../src/boxpleat/bp/stretch');
const { Repository } = require('../../src/boxpleat/bp/configuration');

/** The 23 fan layouts (BP `test/parity_fans.ts`). */
const FANS = [
  { label: 'F01', flaps: [[0, 0, 14], [6, 14, 1], [11, 12, 1], [14, 7, 1]] },
  { label: 'F02', flaps: [[0, 0, 17], [11, 16, 1], [16, 11, 1], [17, 6, 1]] },
  { label: 'F03', flaps: [[0, 0, 9], [5, 9, 1], [7, 8, 1], [9, 6, 1]] },
  { label: 'F04', flaps: [[0, 0, 10], [5, 10, 1], [7, 9, 1], [10, 6, 1]] },
  { label: 'F05', flaps: [[0, 0, 12], [8, 11, 1], [11, 8, 1], [12, 5, 1]] },
  { label: 'F06', flaps: [[0, 0, 14], [6, 14, 1], [11, 11, 1], [14, 7, 1]] },
  { label: 'F07', flaps: [[0, 0, 10], [5, 10, 1], [7, 9, 1], [10, 7, 1]] },
  { label: 'F08', flaps: [[0, 0, 10], [5, 10, 1], [9, 8, 1], [11, 5, 2]] },
  { label: 'F09', flaps: [[0, 0, 9], [5, 9, 1], [7, 8, 1], [8, 7, 1]] },
  { label: 'F10', flaps: [[0, 0, 9], [5, 9, 1], [7, 8, 1], [8, 6, 1]] },
  { label: 'F11', flaps: [[0, 0, 10], [6, 10, 1], [7, 9, 1], [9, 7, 1]] },
  { label: 'F12', flaps: [[0, 0, 11], [5, 11, 1], [9, 10, 1], [11, 7, 1]] },
  { label: 'F13', flaps: [[0, 0, 11], [5, 11, 1], [8, 10, 1], [9, 8, 1]] },
  { label: 'F14', flaps: [[0, 0, 15], [15, 8, 2], [10, 15, 2], [13, 11, 1]] },
  { label: 'F15', flaps: [[0, 0, 12], [6, 12, 1], [9, 11, 2], [12, 8, 2]] },
  { label: 'F16', flaps: [[0, 0, 10], [7, 9, 1], [9, 9, 2], [11, 5, 2]] },
  { label: 'F17', flaps: [[0, 0, 12], [7, 12, 1], [10, 10, 1], [11, 8, 1]] },
  { label: 'F18', flaps: [[0, 0, 12], [5, 12, 1], [10, 10, 1], [11, 7, 1]] },
  { label: 'F19', flaps: [[0, 0, 12], [5, 12, 1], [10, 12, 3], [11, 8, 1]] },
  { label: 'F20', flaps: [[0, 0, 19], [21, 9, 3], [19, 12, 3], [13, 19, 1]] },
  { label: 'F21', flaps: [[0, 0, 12], [7, 11, 1], [10, 10, 1], [11, 8, 1]] },
  { label: 'F22', flaps: [[0, 0, 12], [5, 12, 1], [8, 11, 1], [11, 7, 1]] },
  { label: 'F23', flaps: [[0, 0, 16], [10, 14, 1], [14, 10, 1], [12, 14, 2]] },
];

const JOIN_CODES = {
  PERFECT: 'P',
  SIMPLE: 'S',
  BASE_JOIN: 'B',
  STANDARD_JOIN: 'T',
};
const GADGET_CODES = { HALFINTEGRAL: 'H', UNIVERSAL: 'U' };

/** All permutations of [1, 2, 3, 4]. */
function permute(list) {
  if (list.length <= 1) return [list];
  return list.flatMap((x, i) =>
    permute(list.slice(0, i).concat(list.slice(i + 1))).map((p) => [x, ...p])
  );
}
const PERMS = permute([1, 2, 3, 4]);

const r = (n) => Math.round(n * 1e9) / 1e9;

/**
 * Normalize one BP ILine to a canonical string.
 *
 * ILine = [IPoint, IPoint] — an array of two `{x, y}` points.
 * Reading `l.x1` (as an earlier version of this harness did) yields
 * `undefined` on an array and silently serializes every ridge as
 * `NaN,NaN`, making the whole comparison count-only. See the file header.
 */
function normLine(l) {
  const a = [r(l[0].x), r(l[0].y)];
  const b = [r(l[1].x), r(l[1].y)];
  const [p, q] =
    a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? [a, b] : [b, a];
  return `${p[0]},${p[1]}|${q[0]},${q[1]}`;
}
const ridgeSet = (lines) => lines.map(normLine).sort();

/**
 * Describe a configuration the way BP's oracle does (BP `test/parity_fans.ts`
 * `describeFan`). This is a human-readable summary of the kept/joined and
 * relayed parts of a configuration.
 */
function describeFan(config) {
  const [joined, ...relayed] = config.$partitions.map((p) => p.$overlaps);
  const junctions = config.repo.junctions;
  const widths = junctions.map((j) => j.ox).sort((a, b) => a - b);
  const gadget = (o) => (o.gadget ? GADGET_CODES[o.gadget] : '');
  const isMiddle = (o) => junctions[o.parent].ox === widths[1];
  let kept = joined.map((o) => (o.join ? JOIN_CODES[o.join] : '-') + gadget(o));
  if (!joined.some(isMiddle) && joined.length === 2) {
    const join = JOIN_CODES[joined.find((o) => o.join).join];
    const [g1, g2] = joined.map(gadget).sort();
    kept = ['-' + g1, join + g2];
  }
  const relays = relayed.map((overlaps) => {
    if (overlaps.length === 1) {
      const [o] = overlaps;
      return 'R' + gadget(o) + (isMiddle(o) ? 'm' : '');
    }
    const pair = overlaps.map((o) => (o.join ? JOIN_CODES[o.join] : '-') + gadget(o));
    return 'J(' + pair.sort().join('+') + ')';
  });
  return [kept.sort().join('+'), ...relays.sort()].join(' ');
}

/** Build the tree + Repository for one fan under one transformation. */
function runCase(label, ids, s, t) {
  const fan = FANS.find((f) => f.label === label);
  const [center, ...outer] = fan.flaps;
  const pt = (x, y) => (t ? { x: y * s, y: x * s } : { x: x * s, y: y * s });
  const tree = buildTree(
    [
      { n1: 0, n2: ids[0], length: center[2] },
      ...outer.map(([, , radius], i) => ({ n1: 0, n2: ids[i + 1], length: radius })),
    ],
    [
      { id: ids[0], width: 0, height: 0, ...pt(center[0], center[1]) },
      ...outer.map(([x, y], i) => ({ id: ids[i + 1], width: 0, height: 0, ...pt(x, y) })),
    ]
  );
  const valid = JT.computeJunctions(tree).filter((j) => j.$valid);
  // BP's oracle takes the Repository of the "1,2,3,4" stretch, not all
  // valid junctions (see `State.$stretches.get("1,2,3,4")` in
  // `test/parity_fans.ts`). Grouping matters: a junction between two
  // other flaps can belong to a different stretch, and including it would
  // change the joint's widths and hence `describeFan`'s `isMiddle`.
  const stretches = S.buildStretches(valid);
  const stretch = stretches.find((s) => s.id === '1,2,3,4');
  const junctions = stretch ? stretch.junctions : [];
  const repo = new Repository(junctions, tree);
  repo.$complete();
  const cfgs = repo.$configurations.map((c) => ({
    patterns: c.$patterns.length,
    patternRidges: c.$patterns
      .map((p) => ridgeSet(p.$devices.flatMap((d) => d.$drawRidges)))
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
    unionRidges: ridgeSet(c.$patterns.flatMap((p) => p.$devices.flatMap((d) => d.$drawRidges))),
  }));
  return {
    fan: label,
    ids: ids.join(','),
    s,
    t: !!t,
    junctions: valid.length,
    configs: repo.$configurations.length,
    structures: repo.$configurations.map(describeFan),
    cfgs,
  };
}

/**
 * Run the whole corpus and return one summary line per case.
 *
 * The line format is
 *   fan|ids|s|t|configs|structures|sha256(cfgs)
 * where `cfgs` is the order-independent digest of the configuration
 * geometry (pattern counts + normalized ridge sets). It is order
 * independent on purpose: BP's and our configuration ordering are an
 * implementation detail, the geometry is what must match.
 */
function runCorpus() {
  const rows = [];
  for (const { label } of FANS) {
    for (const s of [1, -1]) {
      for (const t of [false, true]) {
        for (const ids of PERMS) {
          const rec = runCase(label, ids, s, t);
          rows.push(summarize(rec));
        }
      }
    }
  }
  return rows;
}

/** One corpus case → one summary line (see `runCorpus`). */
function summarize(rec) {
  const cfgs = JSON.stringify(
    rec.cfgs.map((c) => ({
      p: c.patterns,
      pr: c.patternRidges.slice().sort(),
      ur: c.unionRidges.slice().sort(),
    }))
  );
  // eslint-disable-next-line global-require
  const crypto = require('crypto');
  const digest = crypto.createHash('sha256').update(cfgs).digest('hex').slice(0, 16);
  return [
    rec.fan,
    rec.ids,
    rec.s,
    rec.t ? 1 : 0,
    rec.configs,
    rec.structures.slice().sort().join(' '),
    digest,
  ].join('|');
}

module.exports = { FANS, PERMS, normLine, ridgeSet, describeFan, runCase, runCorpus, summarize };
