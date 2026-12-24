#!/usr/bin/env node
/**
 * Measure the three metrics against the BP golden, for a given source tree.
 *
 *   node scripts/metric_check.js [SOURCE_TREE]
 *
 * With no argument it measures the current checkout. Pass a path to measure
 * another tree that has `tests/parity/` present (e.g. a git worktree of an
 * older revision) — that is how the "before the fixes" numbers are produced:
 *
 *   git worktree add --detach /tmp/t088_base 77888ef
 *   mkdir -p /tmp/t088_base/tests && cp -r tests/parity /tmp/t088_base/tests/
 *   node scripts/metric_check.js /tmp/t088_base
 *
 * The measured tree's `tests/parity/fanParity.js` sha256 is printed so the
 * measurement can be tied to a specific file content.
 *
 * Metrics (group = one `(fan, sign, transpose)` cell, 24 flap-id permutations;
 * 92 groups total):
 *
 *   A  cases matching the BP golden
 *   B  groups whose 24 permutations ALL match the BP golden
 *   C  groups whose 24 permutations yield ONE geometry digest
 *      (this is the real permutation-invariance test: the output must not
 *       depend on the order the flaps were given in)
 */
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const TREE = process.argv[2] || path.join(__dirname, '..');
const fanParityPath = path.join(TREE, 'tests', 'parity', 'fanParity.js');
const goldenPath = path.join(TREE, 'tests', 'parity', 'golden.txt');

const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const { runCorpus } = require(fanParityPath);
const GOLDEN = fs.readFileSync(goldenPath, 'utf8').trim().split('\n');

// group key = fan|s|t (ids excluded); geometry digest = last field
const groupOf = (line) => {
  const f = line.split('|');
  return f[0] + '|' + f[2] + '|' + f[3];
};
const geomOf = (line) => line.split('|')[6];

function analyse(lines) {
  const groups = new Map();
  for (let i = 0; i < GOLDEN.length; i++) {
    const k = groupOf(GOLDEN[i]);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push({ match: lines[i] === GOLDEN[i], geom: geomOf(lines[i]) });
  }
  let match = 0;
  let allMatch = 0;
  let oneGeom = 0;
  const rows = [];
  for (const [k, items] of [...groups.entries()].sort()) {
    const m = items.filter((x) => x.match).length;
    match += m;
    if (m === 24) allMatch++;
    const dist = new Set(items.map((x) => x.geom)).size;
    if (dist === 1) oneGeom++;
    rows.push(`${k}  cases=24  match_golden=${m}  distinct_geom_digests=${dist}`);
  }
  return {
    match,
    total: GOLDEN.length,
    allMatch,
    oneGeom,
    groups: groups.size,
    rows,
  };
}

const lines = runCorpus();
const r = analyse(lines);

console.log(`TREE              = ${TREE}`);
console.log(`fanParity.js      = ${fanParityPath}`);
console.log(`fanParity sha256  = ${sha(fanParityPath)}`);
console.log(`golden.txt sha256 = ${sha(goldenPath)}`);
console.log(`metric A (cases matching golden)   = ${r.match}/${r.total} = ${(100 * r.match / r.total).toFixed(1)}%`);
console.log(`metric B (groups all-24 match)     = ${r.allMatch}/${r.groups}`);
console.log(`metric C (groups one geom digest) = ${r.oneGeom}/${r.groups}`);
console.log('--- per-group ---');
for (const row of r.rows) console.log(row);
