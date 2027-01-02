'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const R = require('./single-intervention-replay.js');
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const af2 = fs.readFileSync(path.join(ART, 'm6-59-af', 'af2-nontransitive-merge-events.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const base = R.replaySweep(c.L, eps);
console.log('base', base.status, eq(base.P, c.P), eq(base.SP, c.SP), eq(base.SE, c.SE));
const rows = [];
for (const ev of af2) {
  const z = ev.active_triples[0].z;
  const alt = R.replaySweep(c.L, eps, { seq: ev.seq, expectedSurvivor: ev.merged_into, targetVertex: z });
  const P_eq = alt.status === 'ok' && eq(alt.P, c.P);
  const SP_eq = alt.status === 'ok' && eq(alt.SP, c.SP);
  const SE_eq = alt.status === 'ok' && eq(alt.SE, c.SE);
  let dp = null, dsp = null, dse = null;
  if (alt.status === 'ok' && (!P_eq || !SP_eq || !SE_eq)) {
    dp = Math.abs(alt.P.length - c.P.length);
    dsp = Math.abs(alt.SP.length - c.SP.length);
    dse = Math.abs(alt.SE.length - c.SE.length);
  }
  rows.push({ seq: ev.seq, survivor: ev.merged_into, z, status: alt.status, P_eq, SP_eq, SE_eq, p_len: alt.P && alt.P.length, sp_len: alt.SP && alt.SP.length, dp, dsp, dse });
}
const changed = rows.filter((r) => !(r.P_eq && r.SP_eq && r.SE_eq));
console.log(JSON.stringify({ total: rows.length, all_exact: rows.filter((r) => r.P_eq && r.SP_eq && r.SE_eq).length, changed: changed.length, statuses: rows.reduce((a, r) => (a[r.status] = (a[r.status] || 0) + 1, a), {}), changedRows: changed.slice(0, 30) }, null, 1));
fs.writeFileSync('/tmp/as-scan.json', JSON.stringify(rows, null, 1));
