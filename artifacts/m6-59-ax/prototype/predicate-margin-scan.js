'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const oracle = require(path.join(ART, 'm6-59-d', 'oracle.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const av3 = fs.readFileSync(path.join(ART, 'm6-59-av', 'av3-candidate-downstream-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const buf = new ArrayBuffer(8), dv = new DataView(buf);
function floatParts(x) { if (x === 0) return { n: 0n, e: 0 }; dv.setFloat64(0, x, false); const hi = dv.getUint32(0, false), lo = dv.getUint32(4, false); const sign = (hi >>> 31) ? -1n : 1n; const expBits = (hi >>> 20) & 0x7ff; let mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo); let exp; if (expBits === 0) exp = -1074; else { mant |= (1n << 52n); exp = expBits - 1023 - 52; } return { n: sign * mant, e: exp }; }
function sub(a, b) { const e = Math.min(a.e, b.e); return { n: (a.n << BigInt(a.e - e)) - (b.n << BigInt(b.e - e)), e }; }
function mul(a, b) { return { n: a.n * b.n, e: a.e + b.e }; }
function subR(a, b) { const e = Math.min(a.e, b.e); return { n: (a.n << BigInt(a.e - e)) - (b.n << BigInt(b.e - e)), e }; }
function exactOrient(a, b, c) { const ax = floatParts(a[0]), ay = floatParts(a[1]), bx = floatParts(b[0]), by = floatParts(b[1]), cx = floatParts(c[0]), cy = floatParts(c[1]); const r = subR(mul(sub(bx, ax), sub(cy, ay)), mul(sub(by, ay), sub(cx, ax))); return r.n > 0n ? 1 : (r.n < 0n ? -1 : 0); }
function orientSignThreshold(o, thr) { return o > thr ? 1 : (o < -thr ? -1 : 0); }
function convexFor(poly, signFn) { const s = new Set(); for (let i = 0; i < poly.length; i++) s.add(signFn(poly[(i - 1 + poly.length) % poly.length], poly[i], poly[(i + 1) % poly.length])); s.delete(0); return s.size <= 1; }
const affected = [9319, 10470, 11144];
const rows = [];
for (const row of av3) {
  const diff = row.P_diff[0];
  const Pc = c.P.map((p, i) => i === 1959 ? diff.candidate : p);
  for (const ci of affected) {
    const C = c.CP[ci]; const polyB = C.map((pi) => c.P[pi]); const polyC = C.map((pi) => Pc[pi]);
    for (let i = 0; i < C.length; i++) {
      const a = polyB[(i - 1 + C.length) % C.length], b = polyB[i], cc = polyB[(i + 1) % C.length];
      const ac = polyC[(i - 1 + C.length) % C.length], bc = polyC[i], ccc = polyC[(i + 1) % C.length];
      const oB = oracle.orient(a, b, cc), oC = oracle.orient(ac, bc, ccc);
      const eB = exactOrient(a, b, cc), eC = exactOrient(ac, bc, ccc);
      const lenBA = Math.hypot(b[0] - a[0], b[1] - a[1]), lenBC = Math.hypot(cc[0] - b[0], cc[1] - b[1]);
      const lenCA = Math.hypot(bc[0] - ac[0], bc[1] - ac[1]), lenCC = Math.hypot(ccc[0] - bc[0], ccc[1] - bc[1]);
      rows.push({ seq: row.seq, cell: ci, pos: i, vertex: C[i], oB, oC, eB, eC, sgnB: orientSignThreshold(oB, 1e-12), sgnC: orientSignThreshold(oC, 1e-12), exactFlip: eB !== eC, thresholdFlip: orientSignThreshold(oB, 1e-12) !== orientSignThreshold(oC, 1e-12), exactVsDoubleMismatch: (eB > 0 ? 1 : (eB < 0 ? -1 : 0)) !== (oB > 0 ? 1 : (oB < 0 ? -1 : 0)) || (eC > 0 ? 1 : (eC < 0 ? -1 : 0)) !== (oC > 0 ? 1 : (oC < 0 ? -1 : 0)), minAbs: Math.min(Math.abs(oB), Math.abs(oC)) });
    }
  }
}
const summary = {
  turns: rows.length,
  exactSignFlips: rows.filter((x) => x.exactFlip).length,
  thresholdSignFlips: rows.filter((x) => x.thresholdFlip).length,
  exactVsDoubleMismatches: rows.filter((x) => x.exactVsDoubleMismatch).length,
  exactFlipEvents: rows.filter((x) => x.exactFlip),
  minAbsByCell: Object.fromEntries(affected.map((ci) => [ci, {
    minAbsBase: Math.min(...rows.filter((x) => x.cell === ci).map((x) => Math.abs(x.oB))),
    minAbsCand: Math.min(...rows.filter((x) => x.cell === ci).map((x) => Math.abs(x.oC)))
  }])),
  convexDouble: {}, convexExact: {}, convexChangesThreshold: {}, convexChangesExact: {}
};
for (const ci of affected) {
  let db = 0, dc = 0, eb = 0, ec = 0;
  for (const row of av3) {
    const diff = row.P_diff[0]; const Pc = c.P.map((p, i) => i === 1959 ? diff.candidate : p);
    const C = c.CP[ci]; const polyB = C.map((pi) => c.P[pi]); const polyC = C.map((pi) => Pc[pi]);
    const dbv = convexFor(polyB, (a, b, cc) => orientSignThreshold(oracle.orient(a, b, cc), 1e-12));
    const dcv = convexFor(polyC, (a, b, cc) => orientSignThreshold(oracle.orient(a, b, cc), 1e-12));
    const ebv = convexFor(polyB, exactOrient);
    const ecv = convexFor(polyC, exactOrient);
    if (dbv !== dcv) db++;
    if (ebv !== ecv) eb++;
    summary.convexDouble[ci] = { baseline: dbv, candidate: dcv }; // last
    summary.convexExact[ci] = { baseline: ebv, candidate: ecv };
    if (dbv !== dcv) summary.convexChangesThreshold[ci] = (summary.convexChangesThreshold[ci] || 0) + 1;
    if (ebv !== ecv) summary.convexChangesExact[ci] = (summary.convexChangesExact[ci] || 0) + 1;
  }
}
// threshold sweep on cell 9319 seq2746 vertex4
const seq = 2746; const row = av3.find((r) => r.seq === seq); const Pc = c.P.map((p, i) => i === 1959 ? row.P_diff[0].candidate : p);
const C = c.CP[9319]; const polyB = C.map((pi) => c.P[pi]); const polyC = C.map((pi) => Pc[pi]);
const thresholds = [1e-12, 1e-11, 2.4e-11, 5e-11, 1e-10, 4e-10, 4.5e-10, 1e-9];
summary.thresholdSweep = thresholds.map((thr) => ({
  threshold: thr,
  baselineConvex: convexFor(polyB, (a, b, cc) => orientSignThreshold(oracle.orient(a, b, cc), thr)),
  candidateConvex: convexFor(polyC, (a, b, cc) => orientSignThreshold(oracle.orient(a, b, cc), thr))
}));
console.log(JSON.stringify(summary, null, 1));
