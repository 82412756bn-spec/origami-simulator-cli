'use strict';
// Correct permutation-invariance metric: within a group (fan|s|t), how many
// DISTINCT GEOMETRY DIGESTS do the 24 permutations produce?
// (the old metric counted distinct output LINES, which always contain the
//  permutation ids and therefore was always 24 -- zero information)
const fs = require('fs');
const { runCorpus } = require('/home/rayna/文档/origami-simulator-cli/tests/parity/fanParity');

const GOLDEN = fs.readFileSync('/home/rayna/文档/origami-simulator-cli/tests/parity/golden.txt', 'utf8')
  .trim().split('\n');

// group key = fan|s|t  (ids excluded); geometry digest = last field
const groupOf = (line) => { const f = line.split('|'); return f[0] + '|' + f[2] + '|' + f[3]; };
const geomOf = (line) => line.split('|')[6];

function analyse(label, lines) {
  const groups = new Map();
  for (let i = 0; i < GOLDEN.length; i++) {
    const k = groupOf(GOLDEN[i]);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push({ match: lines[i] === GOLDEN[i], geom: geomOf(lines[i]) });
  }
  let match = 0;
  const rows = [];
  let distOne = 0, distMulti = 0;
  for (const [k, items] of [...groups.entries()].sort()) {
    const m = items.filter((x) => x.match).length;
    match += m;
    const dist = new Set(items.map((x) => x.geom)).size;
    if (dist === 1) distOne++; else distMulti++;
    rows.push(`${k}  cases=24  match_golden=${m}  distinct_geom_digests=${dist}`);
  }
  console.log(`--- ${label} ---`);
  console.log(`  metric A (cases matching golden) = ${match}/${GOLDEN.length} = ${(100 * match / GOLDEN.length).toFixed(1)}%`);
  console.log(`  metric B (groups whose 24 perms ALL match golden) = ${[...groups.values()].filter((v) => v.filter((x) => x.match).length === 24).length}/${groups.size}`);
  console.log(`  metric C (groups whose 24 perms give ONE geometry digest) = ${distOne}/${groups.size}  (multi=${distMulti})`);
  return rows;
}

const after = runCorpus();
const dAfter = analyse('AFTER (v2.132.0, HEAD)', after);

process.chdir('/tmp/t088_base');
delete require.cache[require.resolve('/tmp/t088_base/tests/parity/fanParity')];
const { runCorpus: runOld } = require('/tmp/t088_base/tests/parity/fanParity');
const before = runOld();
const dBefore = analyse('BEFORE (v2.128.1, in-repo harness)', before);

fs.writeFileSync('/tmp/m_after.txt', dAfter.join('\n') + '\n');
fs.writeFileSync('/tmp/m_before.txt', dBefore.join('\n') + '\n');
console.log('\nwrote /tmp/m_after.txt, /tmp/m_before.txt');
