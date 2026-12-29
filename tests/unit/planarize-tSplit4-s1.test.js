/**
 * Unit tests for tSplit4 S1 fresh-edge skip (M6-21~M6-25)
 *
 * 断言：S1（生产实现，fresh 边同轮跳过）与 S0（无 fresh 跳过）在小型构造图上收敛到相同边集
 */
const path = require('path');
const pipeline = require(path.join(__dirname, '../../src/solver/defox/planarize-pipeline.js'));

// local S0 replica: same as tSplit4 but without freshPairs skip
function tSplit4S0(P, SP, eps, scale, maxIter = 20, T) {
  const TT = T === undefined ? 2 * eps : T;
  for (let it = 0; it < maxIter; it++) {
    const cell = Math.max(scale / 256, eps);
    const vgrid = new Map();
    for (let v = 0; v < P.length; v++) {
      const gx = Math.floor(P[v][0] / cell), gy = Math.floor(P[v][1] / cell);
      const kk = gx + ':' + gy; if (!vgrid.has(kk)) vgrid.set(kk, []);
      vgrid.get(kk).push(v);
    }
    const toRemove = new Set(); const toAdd = []; let splits = 0;
    for (let e = 0; e < SP.length; e++) {
      if (toRemove.has(e)) continue;
      const [a, b] = SP[e];
      const ax = P[a][0], ay = P[a][1], bx = P[b][0], by = P[b][1];
      const dx = bx - ax, dy = by - ay; const L2e = dx * dx + dy * dy;
      if (L2e === 0) continue;
      const x0 = Math.floor((Math.min(ax, bx) - eps) / cell), x1 = Math.floor((Math.max(ax, bx) + eps) / cell);
      const y0 = Math.floor((Math.min(ay, by) - eps) / cell), y1 = Math.floor((Math.max(ay, by) + eps) / cell);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > 200) continue;
      let hitV = -1;
      for (let gx = x0; gx <= x1 && hitV < 0; gx++) for (let gy = y0; gy <= y1 && hitV < 0; gy++) {
        const arr = vgrid.get(gx + ':' + gy); if (!arr) continue;
        for (const v of arr) {
          if (v === a || v === b) continue;
          const t = ((P[v][0] - ax) * dx + (P[v][1] - ay) * dy) / L2e;
          if (t <= 1e-9 || t >= 1 - 1e-9) continue;
          const px = ax + t * dx, py = ay + t * dy;
          if (Math.hypot(P[v][0] - px, P[v][1] - py) <= eps) { hitV = v; break; }
        }
      }
      if (hitV < 0) continue;
      const l1 = Math.hypot(P[hitV][0] - ax, P[hitV][1] - ay);
      const l2 = Math.hypot(bx - P[hitV][0], by - P[hitV][1]);
      if (Math.min(l1, l2) < TT) continue;
      toRemove.add(e); toAdd.push([a, hitV], [hitV, b]); splits++;
    }
    if (splits === 0) return SP;
    SP = pipeline.dedupeEdges(SP.filter((_, i) => !toRemove.has(i)).concat(toAdd)).SP;
  }
  return SP;
}

const keySet = (SP) => new Set(SP.map(([a, b]) => (a < b ? a + '_' + b : b + '_' + a)));

describe('tSplit4 S1 fresh-edge skip', () => {
  test('S1 equals S0 final edge set on a small 1-D collinear case', () => {
    // A(0,0) B(10,0) C(5,0) D(7.5,0); edges (A,B) and (C,B)
    const P = [[0, 0], [10, 0], [5, 0], [7.5, 0]];
    const SP0 = [[0, 1], [2, 1]];
    const eps = 0.5;
    const scale = 10;

    const s1 = pipeline.tSplit4(P.map((p) => p.slice()), SP0.map((e) => e.slice()), eps, scale, 20, 2 * eps).SP;
    const s0 = tSplit4S0(P.map((p) => p.slice()), SP0.map((e) => e.slice()), eps, scale, 20, 2 * eps);

    expect([...keySet(s1)].sort()).toEqual([...keySet(s0)].sort());
  });

  test('S1 converges (no throw) on the small case', () => {
    const P = [[0, 0], [10, 0], [5, 0], [7.5, 0]];
    const SP0 = [[0, 1], [2, 1]];
    const eps = 0.5, scale = 10;
    const r = pipeline.tSplit4(P.map((p) => p.slice()), SP0.map((e) => e.slice()), eps, scale, 20, 2 * eps);
    expect(r.SP.length).toBeGreaterThan(0);
  });
});

describe('tSplit4 S1 fresh-edge boundary', () => {
  const P = [[0, 0], [10, 0], [5, 0], [7.5, 0]];
  const SP0 = [[0, 1], [2, 1]]; // (A,B), (C,B) — 注意 (C,B) 是反向书写

  test('final edges: skipped candidate is re-evaluated in the next iteration', () => {
    const r = pipeline.tSplit4(P.map((x) => x.slice()), SP0.map((e) => e.slice()), 0.5, 10, 20, 1.0);
    const keys = r.SP.map(([a, b]) => (a < b ? a + '_' + b : b + '_' + a)).sort();
    expect(keys).toEqual(['0_2', '1_3', '2_3']);
  });

  test('fresh skip defers the second split by one iteration (iters = 2)', () => {
    const r = pipeline.tSplit4(P.map((x) => x.slice()), SP0.map((e) => e.slice()), 0.5, 10, 20, 1.0);
    expect(r.iters).toBe(2);
    expect(r.total).toBe(2);
  });

  test('no duplicates and no self-loops after fresh-edge skip', () => {
    const r = pipeline.tSplit4(P.map((x) => x.slice()), SP0.map((e) => e.slice()), 0.5, 10, 20, 1.0);
    const set = new Set(r.SP.map(([a, b]) => (a < b ? a + '_' + b : b + '_' + a)));
    expect(set.size).toBe(r.SP.length);
    expect(r.SP.every(([a, b]) => a !== b)).toBe(true);
  });

  test('pKey normalisation: reversed endpoint pair still matches a fresh edge', () => {
    // (C,B) is written [2,1] (reversed); splitting (A,B) at C creates fresh pair (2,1)
    const r = pipeline.tSplit4(P.map((x) => x.slice()), SP0.map((e) => e.slice()), 0.5, 10, 20, 1.0);
    const has2_1 = r.SP.some(([a, b]) => (a === 2 && b === 1) || (a === 1 && b === 2));
    // the original (C,B) edge is gone (split at D in the next iteration)
    expect(has2_1).toBe(false);
  });
});
