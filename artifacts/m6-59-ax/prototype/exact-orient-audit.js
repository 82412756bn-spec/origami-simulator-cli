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
function floatParts(x) {
  if (x === 0) return { n: 0n, e: 0 };
  dv.setFloat64(0, x, false);
  const hi = dv.getUint32(0, false), lo = dv.getUint32(4, false);
  const sign = (hi >>> 31) ? -1n : 1n;
  const expBits = (hi >>> 20) & 0x7ff;
  const mantHi = BigInt(hi & 0xfffff);
  const mantLo = BigInt(lo);
  let mant = (mantHi << 32n) | mantLo;
  let exp;
  if (expBits === 0) { exp = -1074; }
  else { mant |= (1n << 52n); exp = expBits - 1023 - 52; }
  return { n: sign * mant, e: exp };
}
function sub(a, b) {
  const e = Math.min(a.e, b.e);
  const n = (a.n << BigInt(a.e - e)) - (b.n << BigInt(b.e - e));
  return { n, e };
}
function mul(a, b) { return { n: a.n * b.n, e: a.e + b.e }; }
function subR(a, b) {
  const e = Math.min(a.e, b.e);
  const n = (a.n << BigInt(a.e - e)) - (b.n << BigInt(b.e - e));
  return { n, e };
}
function exactOrient(a, b, c) {
  const ax = floatParts(a[0]), ay = floatParts(a[1]);
  const bx = floatParts(b[0]), by = floatParts(b[1]);
  const cx = floatParts(c[0]), cy = floatParts(c[1]);
  const dx1 = sub(bx, ax), dy1 = sub(by, ay);
  const dx2 = sub(cx, ax), dy2 = sub(cy, ay);
  const p = mul(dx1, dy2), q = mul(dy1, dx2);
  const r = subR(p, q);
  return r.n > 0n ? 1 : (r.n < 0n ? -1 : 0);
}
function doubleOrient(a, b, c) { return oracle.orient(a, b, c); }
function convexByThreshold(poly, thr = 1e-12) {
  const s = new Set();
  for (let i = 0; i < poly.length; i++) {
    const o = doubleOrient(poly[(i - 1 + poly.length) % poly.length], poly[i], poly[(i + 1) % poly.length]);
    s.add(o > thr ? '+' : (o < -thr ? '-' : '0'));
  }
  s.delete('0');
  return s.size <= 1;
}
function convexByExact(poly) {
  const s = new Set();
  for (let i = 0; i < poly.length; i++) {
    const o = exactOrient(poly[(i - 1 + poly.length) % poly.length], poly[i], poly[(i + 1) % poly.length]);
    s.add(o > 0 ? '+' : (o < 0 ? '-' : '0'));
  }
  s.delete('0');
  return s.size <= 1;
}

const ci = 9319;
const C = c.CP[ci];
for (const seq of [2746, 4334]) {
  const row = av3.find((r) => r.seq === seq);
  const diff = row.P_diff[0];
  const Pc = c.P.map((p, i) => i === 1959 ? diff.candidate : p);
  const polyB = C.map((pi) => c.P[pi]);
  const polyC = C.map((pi) => Pc[pi]);
  console.log('seq', seq, 'doubleConvex B/C', convexByThreshold(polyB), convexByThreshold(polyC), 'exactConvex B/C', convexByExact(polyB), convexByExact(polyC));
  for (let i = 0; i < C.length; i++) {
    const a = polyB[(i - 1 + C.length) % C.length], b = polyB[i], cc = polyB[(i + 1) % C.length];
    const ac = polyC[(i - 1 + C.length) % C.length], bc = polyC[i], ccc = polyC[(i + 1) % C.length];
    console.log(' v', i, 'idx', C[i], 'B', doubleOrient(a, b, cc).toPrecision(17), exactOrient(a, b, cc), 'C', doubleOrient(ac, bc, ccc).toPrecision(17), exactOrient(ac, bc, ccc));
  }
}
