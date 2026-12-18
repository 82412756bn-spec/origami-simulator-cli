'use strict';

/**
 * Box-pleat packing (COrigami §3.2 / Appendix E).
 *
 * For now: a simplified discrete rectangle packing on a GxG integer grid:
 *   - each leaf (flap) of the stick figure becomes a rectangle
 *     (width = FLAP_WIDTH grid units, length = stick length)
 *   - a backtracking search places the rectangles non-overlapping on the grid
 *   - leftover cells are grown into adjacent flaps ("flap expansion") so the
 *     whole sheet is partitioned into flap regions.
 *
 * This is step 2 of the COrigami pipeline (stick figure -> packing -> solving).
 * The solving step (pleats / ridges + M/V) is NOT implemented here.
 */

const FLAP_WIDTH = 2;

/**
 * Build axis-aligned rectangles for every leaf stick (flap).
 * @param {StickFigure} fig
 * @param {{width?:number}} [opts]
 * @returns {Array<{id:string, length:number, w:number, h:number}>}
 */
function flapRects(fig, opts = {}) {
  const width = opts.width || FLAP_WIDTH;
  const classified = fig.classify();
  return classified
    .filter((s) => s.type === 'flap')
    .map((s) => ({
      id: s.id,
      length: s.length,
      w: width,
      h: s.length,
    }));
}

/**
 * Backtracking non-overlapping placement.
 * Returns placement list ({id,x,y,w,h,length}) or null if impossible.
 * Heuristic: largest rectangle first, scan positions row-major, try both orientations.
 */
function packRectangles(gridSize, rects, opts = {}) {
  const order = [...rects].sort((a, b) => b.w * b.h - a.w * a.h);
  const occupied = new Uint8Array(gridSize * gridSize);
  const placements = new Array(order.length);

  const fits = (x, y, w, h) => {
    if (x + w > gridSize || y + h > gridSize) return false;
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if (occupied[yy * gridSize + xx]) return false;
      }
    }
    return true;
  };

  const mark = (x, y, w, h, v) => {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        occupied[yy * gridSize + xx] = v;
      }
    }
  };

  const solve = (i) => {
    if (i === order.length) return true;
    const r = order[i];
    const orient = r.w === r.h ? [[r.w, r.h]] : [[r.w, r.h], [r.h, r.w]];
    for (let k = 0; k < orient.length; k++) {
      const [w, h] = orient[k];
      for (let y = 0; y + h <= gridSize; y++) {
        for (let x = 0; x + w <= gridSize; x++) {
          if (!fits(x, y, w, h)) continue;
          // simple symmetry break on the first rectangle: keep it within the top-left quadrant
          if (i === 0 && y === 0 && x === 0 && order.length > 1) {
            // no-op; allow
          }
          mark(x, y, w, h, 1);
          placements[i] = { id: r.id, length: r.length, x, y, w, h };
          if (solve(i + 1)) return true;
          mark(x, y, w, h, 0);
        }
      }
    }
    return false;
  };

  if (!solve(0)) return null;
  return placements;
}

/**
 * "Flap expansion" (COrigami §3.2): grow the rectangles one unit at a time,
 * keeping each one a rectangle, until every cell is covered.
 *
 * Backtracking: pick the first empty cell in row-major order, and try every
 * rectangle that could extend in one of the 4 directions to cover it.
 * Returns {labels, fill, grown} or null.
 * fill = fraction of cells covered by the initial (un-grown) rectangles.
 */
function expandPacking(gridSize, placements) {
  const rects = placements.map((p) => ({ ...p }));
  const grid = () => {
    const labels = Array.from({ length: gridSize }, () => new Array(gridSize).fill(null));
    for (const r of rects) {
      for (let yy = r.y; yy < r.y + r.h; yy++) {
        for (let xx = r.x; xx < r.x + r.w; xx++) labels[yy][xx] = r.id;
      }
    }
    return labels;
  };

  let filled = 0;
  for (const p of placements) filled += p.w * p.h;
  const fill = filled / (gridSize * gridSize);

  const occupiedBy = (r, x, y, w, h) => {
    for (const o of rects) {
      if (o.id === r.id) continue;
      if (x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + h > o.y) return true;
    }
    return false;
  };

  const solve = () => {
    // find first empty cell
    const labels = grid();
    let cy = -1;
    let cx = -1;
    outer: for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        if (!labels[y][x]) {
          cy = y;
          cx = x;
          break outer;
        }
      }
    }
    if (cy === -1) return true;

    for (const r of rects) {
      const attempts = [
        // grow right: requires cell on right column, cy within rows
        { dir: 'right', nx: r.x, ny: r.y, nw: r.w + 1, nh: r.h, ok: cx === r.x + r.w && cy >= r.y && cy < r.y + r.h },
        { dir: 'left', nx: r.x - 1, ny: r.y, nw: r.w + 1, nh: r.h, ok: cx === r.x - 1 && cy >= r.y && cy < r.y + r.h },
        { dir: 'down', nx: r.x, ny: r.y, nw: r.w, nh: r.h + 1, ok: cy === r.y + r.h && cx >= r.x && cx < r.x + r.w },
        { dir: 'up', nx: r.x, ny: r.y - 1, nw: r.w, nh: r.h + 1, ok: cy === r.y - 1 && cx >= r.x && cx < r.x + r.w },
      ];
      for (const a of attempts) {
        if (!a.ok) continue;
        if (a.nx < 0 || a.ny < 0 || a.nx + a.nw > gridSize || a.ny + a.nh > gridSize) continue;
        if (occupiedBy(r, a.nx, a.ny, a.nw, a.nh)) continue;
        const old = { x: r.x, y: r.y, w: r.w, h: r.h };
        r.x = a.nx;
        r.y = a.ny;
        r.w = a.nw;
        r.h = a.nh;
        if (solve()) return true;
        Object.assign(r, old);
      }
    }
    return false;
  };

  if (!solve()) return null;
  const labels = grid();
  return { labels, fill, grown: rects };
}

/** ASCII rendering: one char per flap id (first letter, digits differ by case) */
function packingToString(labels) {
  const sym = new Map();
  let letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const rows = [];
  for (let y = 0; y < labels.length; y++) {
    let row = '';
    for (let x = 0; x < labels[y].length; x++) {
      const id = labels[y][x] || '.';
      if (!sym.has(id)) sym.set(id, letters[sym.size % 26]);
      row += sym.get(id);
    }
    rows.push(row);
  }
  return rows.join('\n');
}

module.exports = {
  FLAP_WIDTH,
  flapRects,
  packRectangles,
  expandPacking,
  packingToString,
};
