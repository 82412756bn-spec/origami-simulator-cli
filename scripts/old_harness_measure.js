#!/usr/bin/env node
/**
 * Measure the OLD harness (pre-v2.130.0) against the current golden.
 *
 * The old harness lived in /tmp and was never committed; it differs from the
 * committed one in two ways that matter:
 *   1. it did NOT implement `describeFan`, so its `structures` field is empty
 *   2. it did NOT group junctions into stretches, so it fed every valid
 *      junction into one Repository (BP's oracle takes the "1,2,3,4" stretch)
 *
 * This script reconstructs the old behaviour from the committed harness so the
 * numbers are reproducible rather than quoted from a vanished /tmp file.
 */
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const REPO = path.join(__dirname, '..');
const { buildTree } = require(path.join(REPO, 'src/boxpleat/bp/tree'));
const JT = require(path.join(REPO, 'src/boxpleat/bp/junctionTask'));
const { Repository } = require(path.join(REPO, 'src/boxpleat/bp/configuration'));

const FANS = require(path.join(REPO, 'tests/parity/fanParity')).FANS;
const GOLDEN = fs.readFileSync(path.join(REPO, 'tests/parity/golden.txt'), 'utf8').trim().split('\n');

const r = (n) => Math.round(n * 1e9) / 1e9;
function normLine(l) {
  const a = [r(l[0].x), r(l[0].y)];
  const b = [r(l[1].x), r(l[1].y)];
  const [p, q] = a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? [a, b] : [b, a];
  return `${p[0]},${p[1]}|${q[0]},${q[1]}`;
}
const ridgeSet = (lines) => lines.map(normLine).sort();

/** OLD behaviour: every valid junction into ONE repository, no describeFan. */
function runOld(label, ids, s, t) {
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
  const junctions = valid.map((j) => ({ ...j.toJSON(), tip: { x: j.$tip.x, y: j.$tip.y } }));
  const repo = new Repository(junctions, tree);   // OLD: no stretch grouping
  repo.$complete();
  const cfgs = repo.$configurations.map((c) => ({
    patterns: c.$patterns.length,
    patternRidges: c.$patterns
      .map((p) => ridgeSet(p.$devices.flatMap((d) => d.$drawRidges)))
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
    unionRidges: ridgeSet(c.$patterns.flatMap((p) => p.$devices.flatMap((d) => d.$drawRidges))),
  }));
  return {
    structures: [],                 // OLD: describeFan never implemented
    cfgs,
    configs: repo.$configurations.length,
    junctions: valid.length,
  };
}

function permute(list) {
  if (list.length <= 1) return [list];
  return list.flatMap((x, i) =>
    permute(list.slice(0, i).concat(list.slice(i + 1))).map((p) => [x, ...p])
  );
}
const PERMS = permute([1, 2, 3, 4]);

let withStructures = 0;
let withGeometry = 0;
let total = 0;
let cfgDiff = 0;
let structDiff = 0;
let geoDiff = 0;
let bothSame = 0;

for (const { label } of FANS) {
  for (const s of [1, -1]) {
    for (const t of [false, true]) {
      for (const ids of PERMS) {
        const rec = runOld(label, ids, s, t);
        total++;
        if (rec.structures.length > 0) withStructures++;
        if (rec.cfgs.length > 0) withGeometry++;
        const g = GOLDEN.find((line) => {
          const f = line.split('|');
          return f[0] === label && f[1] === ids.join(',') && f[2] === String(s) && f[3] === (t ? '1' : '0');
        });
        if (!g) continue;
        const gf = g.split('|');
        const cfgs = JSON.stringify(rec.cfgs.map((c) => ({
          p: c.patterns,
          pr: (c.patternRidges || []).slice().sort(),
          ur: (c.unionRidges || []).slice().sort(),
        })));
        const gd = crypto.createHash('sha256').update(cfgs).digest('hex').slice(0, 16);
        const st = (rec.structures || []).slice().sort().join(' ');
        if (rec.configs !== Number(gf[4])) cfgDiff++;
        if (gd !== gf[6]) geoDiff++;
        if (st !== gf[5]) structDiff++;
        if (gd === gf[6] && st === gf[5]) bothSame++;
      }
    }
  }
}

console.log('OLD harness (no stretch grouping, no describeFan) vs current BP golden');
console.log(`  records                                   = ${total}`);
console.log(`  records WITH a non-empty structures field = ${withStructures}   <- old harness never implemented describeFan`);
console.log(`  records with geometry produced            = ${withGeometry}`);
console.log(`  configs differ from golden                = ${cfgDiff}`);
console.log(`  geometries (digest) differ from golden    = ${geoDiff}`);
console.log(`  structures differ from golden             = ${structDiff}`);
console.log(`  records where BOTH geometry+structures match= ${bothSame}   <- 0 => old harness scores 0/2208 vs golden`);
