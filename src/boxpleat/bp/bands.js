// @ts-nocheck
'use strict';

/**
 * Port of BP contour/bands.ts: a region bounded by axis-aligned edges,
 * represented as horizontal bands of x-intervals.
 */

function sortedUnique(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.filter((v, i) => i === 0 || v !== sorted[i - 1]);
}

function sameIntervals(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function normalize(bands) {
  const result = [];
  for (const band of bands) {
    if (!band.xs.length || band.y1 >= band.y2) continue;
    const last = result[result.length - 1];
    if (last && last.y2 === band.y1 && sameIntervals(last.xs, band.xs)) {
      result[result.length - 1] = { ...last, y2: band.y2 };
    } else {
      result.push(band);
    }
  }
  return result;
}

function contains(xs, x) {
  for (let i = 0; i < xs.length; i += 2) {
    if (xs[i] <= x && x <= xs[i + 1]) return true;
  }
  return false;
}

function combineIntervals(a, b, op) {
  const points = sortedUnique([...a, ...b]);
  const result = [];
  for (let k = 0; k + 1 < points.length; k++) {
    const x1 = points[k];
    const x2 = points[k + 1];
    const m = (x1 + x2) / 2;
    if (!op(contains(a, m), contains(b, m))) continue;
    const l = result.length;
    if (l && result[l - 1] === x1) result[l - 1] = x2;
    else result.push(x1, x2);
  }
  return result;
}

function crossSection(edges, y, winding) {
  const crossings = edges
    .map(({ p, q, w }) => [p.x + ((y - p.y) * (q.x - p.x)) / (q.y - p.y), w])
    .sort((a, b) => a[0] - b[0]);
  const result = [];
  let count = 0;
  for (const [x, w] of crossings) {
    const before = winding ? count > 0 : count % 2 === 1;
    count += winding ? w : 1;
    const after = winding ? count > 0 : count % 2 === 1;
    if (before === after) continue;
    const l = result.length;
    if (after) {
      if (l && result[l - 1] === x) result.pop();
      else result.push(x);
    } else {
      result.push(x);
    }
  }
  return result;
}

class Bands {
  constructor(bands) {
    this.bands = normalize(bands);
  }

  static fromRects(rects) {
    const sorted = rects
      .filter((r) => r.x1 < r.x2 && r.y1 < r.y2)
      .sort((a, b) => a.y1 - b.y1);
    const ys = sortedUnique(sorted.flatMap((r) => [r.y1, r.y2]));
    const bands = [];
    let active = [];
    let next = 0;
    for (let k = 0; k + 1 < ys.length; k++) {
      const y1 = ys[k];
      const y2 = ys[k + 1];
      while (next < sorted.length && sorted[next].y1 <= y1) active.push(sorted[next++]);
      active = active.filter((r) => r.y2 > y1);
      active.sort((a, b) => a.x1 - b.x1);
      const xs = [];
      for (const { x1, x2 } of active) {
        const l = xs.length;
        if (l && x1 <= xs[l - 1]) xs[l - 1] = Math.max(xs[l - 1], x2);
        else xs.push(x1, x2);
      }
      bands.push({ y1, y2, xs });
    }
    return new Bands(bands);
  }

  static fromPaths(paths, winding, extra = [], window) {
    const edges = [];
    const vertices = [];
    for (const path of paths) {
      const l = path.length;
      for (let k = 0; k < l; k++) {
        const p = path[k];
        const q = path[(k + 1) % l];
        vertices.push(p.y);
        if (p.y === q.y) continue;
        const up = q.y > p.y;
        edges.push({
          p,
          q,
          lo: up ? p.y : q.y,
          hi: up ? q.y : p.y,
          w: up ? -1 : 1,
        });
      }
    }
    edges.sort((a, b) => a.lo - b.lo);
    let ys = sortedUnique([...vertices, ...extra]);
    if (window) {
      ys = sortedUnique([...ys, window.y1, window.y2]).filter(
        (y) => y >= window.y1 && y <= window.y2
      );
    }
    const bands = [];
    let active = [];
    let next = 0;
    for (let k = 0; k + 1 < ys.length; k++) {
      const y1 = ys[k];
      const y2 = ys[k + 1];
      const y = (y1 + y2) / 2;
      while (next < edges.length && edges[next].lo < y) active.push(edges[next++]);
      active = active.filter((e) => e.hi > y);
      let xs = crossSection(active, y, winding);
      if (window) {
        xs = combineIntervals(xs, [window.x1, window.x2], (a, b) => a && b);
      }
      bands.push({ y1, y2, xs });
    }
    return new Bands(bands);
  }

  get isEmpty() {
    return this.bands.length === 0;
  }

  union(other) {
    return this._combine(other, (a, b) => a || b);
  }

  subtract(other) {
    return this._combine(other, (a, b) => a && !b);
  }

  intersect(other) {
    return this._combine(other, (a, b) => a && b);
  }

  transpose() {
    return Bands.fromRects(
      this.toRects().map(({ x1, y1, x2, y2 }) => ({ x1: y1, y1: x1, x2: y2, y2: x2 }))
    );
  }

  erodeX(r) {
    return new Bands(
      this.bands.map(({ y1, y2, xs }) => {
        const result = [];
        for (let i = 0; i < xs.length; i += 2) {
          if (xs[i + 1] - xs[i] <= 2 * r) continue;
          result.push(xs[i] + r, xs[i + 1] - r);
        }
        return { y1, y2, xs: result };
      })
    );
  }

  erode(r) {
    return this.erodeX(r).transpose().erodeX(r).transpose();
  }

  toRects() {
    const result = [];
    for (const { y1, y2, xs } of this.bands) {
      for (let i = 0; i < xs.length; i += 2) {
        result.push({ x1: xs[i], y1, x2: xs[i + 1], y2 });
      }
    }
    return result;
  }

  get boundingBox() {
    const bands = this.bands;
    return {
      x1: Math.min(...bands.map((b) => b.xs[0])),
      y1: bands[0].y1,
      x2: Math.max(...bands.map((b) => b.xs[b.xs.length - 1])),
      y2: bands[bands.length - 1].y2,
    };
  }

  get ys() {
    return this.bands.flatMap((b) => [b.y1, b.y2]);
  }

  static *zip(...all) {
    const ys = sortedUnique(all.flatMap((b) => b.ys));
    const cursors = all.map(() => 0);
    for (let k = 0; k + 1 < ys.length; k++) {
      const y1 = ys[k];
      const y2 = ys[k + 1];
      const xs = all.map((b, i) => {
        const bands = b.bands;
        while (cursors[i] < bands.length && bands[cursors[i]].y2 <= y1) {
          cursors[i]++;
        }
        const band = bands[cursors[i]];
        return band && band.y1 <= y1 ? band.xs : [];
      });
      yield [y1, y2, xs];
    }
  }

  _combine(other, op) {
    const bands = [];
    for (const [y1, y2, [a, b]] of Bands.zip(this, other)) {
      bands.push({ y1, y2, xs: combineIntervals(a, b, op) });
    }
    return new Bands(bands);
  }
}
Bands.EMPTY = new Bands([]);

module.exports = { Bands };
