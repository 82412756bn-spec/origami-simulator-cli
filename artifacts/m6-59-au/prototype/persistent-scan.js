'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const R = require('./persistent-tree-replay.js');
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const ar3 = fs.readFileSync(path.join(ART, 'm6-59-ar', 'ar3-counterfactual-decision-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const base = R.replayPersistent(c.L, eps);
console.log('base', base.status, eq(base.P, c.P), eq(base.SP, c.SP), eq(base.SE, c.SE), base.insertCount, base.removeOrder.length);
function pDiff(alt) {
  let idxdiff = 0, maxd = 0, first = null;
  const n = Math.max(alt.P.length, c.P.length);
  for (let i = 0; i < n; i++) {
    const a = alt.P[i], b = c.P[i];
    if (!a || !b || JSON.stringify(a) !== JSON.stringify(b)) { idxdiff++; if (first === null) first = i; if (a && b) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > maxd) maxd = d; } }
  }
  const key = (p) => p[0] + ',' + p[1];
  const sa = new Set(alt.P.map(key)), sb = new Set(c.P.map(key));
  let setdiff = 0;
  for (const k of sa) if (!sb.has(k)) setdiff++;
  for (const k of sb) if (!sa.has(k)) setdiff++;
  return { idxdiff, maxd, first, setdiff };
}
function diffSeq(a, b) {
  const n = Math.max(a.length, b.length); let cnt = 0, first = null;
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) { cnt++; if (first === null) first = i; }
  return { cnt, first, lenA: a.length, lenB: b.length };
}
const rows = [];
for (const ev of ar3) {
  const alt = R.replayPersistent(c.L, eps, { seq: ev.seq, expectedSurvivor: ev.production_actual_result, expectedTarget: ev.competing_z, orderIds: ev.witness.order_ids });
  const pEq = alt.status === 'ok' && eq(alt.P, c.P), spEq = alt.status === 'ok' && eq(alt.SP, c.SP), seEq = alt.status === 'ok' && eq(alt.SE, c.SE);
  const pd = alt.status === 'ok' ? pDiff(alt) : null;
  const cd = diffSeq(alt.categories || [], base.categories);
  const rd = diffSeq(alt.removeOrder || [], base.removeOrder);
  rows.push({ seq: ev.seq, status: alt.status, applied: alt.interventionApplied, activeSetMatched: alt.activeSetMatched, altPre: alt.altPrecheckResult, P_eq: pEq, SP_eq: spEq, SE_eq: seEq, P_len: alt.P && alt.P.length, SP_len: alt.SP && alt.SP.length, SE_len: alt.SE && alt.SE.length, pDiff: pd, catDiff: cd, remDiff: rd, insertCount: alt.insertCount });
}
const count = (fn) => rows.filter(fn).length;
console.log(JSON.stringify({
  total: rows.length,
  status_ok: count((r) => r.status === 'ok'), applied: count((r) => r.applied), activeSetMatched: count((r) => r.activeSetMatched),
  P_eq: count((r) => r.P_eq), SP_eq: count((r) => r.SP_eq), SE_eq: count((r) => r.SE_eq),
  P_changed: count((r) => !r.P_eq), SP_changed: count((r) => !r.SP_eq), SE_changed: count((r) => !r.SE_eq),
  cat_changed_events: count((r) => r.catDiff.cnt > 0), rem_changed_events: count((r) => r.remDiff.cnt > 0),
  p_idxdiff_minmax: [Math.min(...rows.filter(r => r.pDiff).map(r => r.pDiff.idxdiff)), Math.max(...rows.filter(r => r.pDiff).map(r => r.pDiff.idxdiff))],
  p_maxd_max: Math.max(...rows.filter(r => r.pDiff).map(r => r.pDiff.maxd)),
  p_setdiff_max: Math.max(...rows.filter(r => r.pDiff).map(r => r.pDiff.setdiff)),
  sample_changed: rows.filter((r) => !r.P_eq || !r.SP_eq || !r.SE_eq).slice(0, 10)
}, null, 1));
fs.writeFileSync('/tmp/au-persistent-scan.json', JSON.stringify(rows, null, 1));
