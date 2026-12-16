/**
 * likeness.js — 「像不像」验收的纯函数核心 (2026-12-16)
 *
 * 把两张图（模型折后渲染 vs 参考图）都压成「剪影 mask」→ 归一化到 48×48 →
 * 在 8 种旋转/镜像里取 Dice 最大值，作为相似的分数（0..1）。
 *
 * 说明（诚实边界）：
 *   - 剪影相似只看「轮廓」，不看内部纹理/颜色/细节。
 *   - 背景估计用图片边缘像素均值；如果参考图背景复杂（照片），分数会偏噪。
 *   - 这只是「像不像」的一个可执行代理指标 —— 不是人眼审美判定。
 */
'use strict';

/** RGBA -> binary foreground mask. Background = mean colour of border pixels. */
function rgbaToMask(rgba, w, h, opts = {}) {
  const thresh = opts.threshold === undefined ? 60 : opts.threshold;
  let sr = 0, sg = 0, sb = 0, n = 0;
  const stepX = Math.max(1, Math.floor(w / 50));
  const stepY = Math.max(1, Math.floor(h / 50));
  for (let y = 0; y < h; y += stepY) {
    for (let x = 0; x < w; x += stepX) {
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        const i = (y * w + x) * 4;
        sr += rgba[i]; sg += rgba[i + 1]; sb += rgba[i + 2]; n++;
      }
    }
  }
  if (n === 0) return new Uint8Array(w * h);
  const br = sr / n, bg = sg / n, bb = sb / n;
  const m = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j++) {
    const dr = rgba[i] - br, dg = rgba[i + 1] - bg, db = rgba[i + 2] - bb;
    m[j] = Math.sqrt(dr * dr + dg * dg + db * db) > thresh ? 1 : 0;
  }
  return m;
}


/** Flood-fill background from image borders (local tolerance) — better than global mean for photos. */
function floodBackground(rgba, w, h, tol = 30) {
  const bg = new Uint8Array(w * h);
  const stack = [];
  const push = (i) => { if (!bg[i]) { bg[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) {
    const p = stack.pop();
    const x = p % w, y = (p / w) | 0, i = p * 4;
    const nb = [];
    if (x > 0) nb.push(p - 1);
    if (x < w - 1) nb.push(p + 1);
    if (y > 0) nb.push(p - w);
    if (y < h - 1) nb.push(p + w);
    for (const q of nb) {
      if (bg[q]) continue;
      const j = q * 4;
      const d = Math.abs(rgba[i] - rgba[j]) + Math.abs(rgba[i + 1] - rgba[j + 1]) + Math.abs(rgba[i + 2] - rgba[j + 2]);
      if (d < tol) { bg[q] = 1; stack.push(q); }
    }
  }
  return bg;
}

/** Foreground mask = not-flooded background. */
function silhouetteMask(rgba, w, h, opts = {}) {
  const tol = opts.tol === undefined ? 30 : opts.tol;
  const bg = floodBackground(rgba, w, h, tol);
  const m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = bg[i] ? 0 : 1;
  return m;
}

/** Keep only the largest 4-connected component. */
function largestComponent(mask, w, h) {
  const seen = new Uint8Array(w * h);
  let best = null, bestSize = 0;
  const stack = [];
  for (let start = 0; start < w * h; start++) {
    if (!mask[start] || seen[start]) continue;
    const comp = [];
    stack.length = 0; stack.push(start); seen[start] = 1;
    while (stack.length) {
      const p = stack.pop();
      comp.push(p);
      const x = p % w, y = (p / w) | 0;
      if (x > 0) { const q = p - 1; if (mask[q] && !seen[q]) { seen[q] = 1; stack.push(q); } }
      if (x < w - 1) { const q = p + 1; if (mask[q] && !seen[q]) { seen[q] = 1; stack.push(q); } }
      if (y > 0) { const q = p - w; if (mask[q] && !seen[q]) { seen[q] = 1; stack.push(q); } }
      if (y < h - 1) { const q = p + w; if (mask[q] && !seen[q]) { seen[q] = 1; stack.push(q); } }
    }
    if (comp.length > bestSize) { bestSize = comp.length; best = comp; }
  }
  const out = new Uint8Array(w * h);
  if (best) for (const p of best) out[p] = 1;
  return out;
}

function bboxOf(mask, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Crop to bbox and scale (aspect-preserving, centred) into a size×size grid. */
function normalizeMask(mask, w, h, size = 48) {
  const bb = bboxOf(mask, w, h);
  if (!bb) return { grid: new Uint8Array(size * size), aspect: 1, empty: true };
  const scale = size / Math.max(bb.w, bb.h);
  const dw = Math.max(1, Math.round(bb.w * scale));
  const dh = Math.max(1, Math.round(bb.h * scale));
  const ox = Math.floor((size - dw) / 2);
  const oy = Math.floor((size - dh) / 2);
  const grid = new Uint8Array(size * size);
  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const sx = bb.x0 + Math.min(bb.w - 1, Math.floor(x / scale));
      const sy = bb.y0 + Math.min(bb.h - 1, Math.floor(y / scale));
      if (mask[sy * w + sx]) grid[(oy + y) * size + (ox + x)] = 1;
    }
  }
  return { grid, aspect: bb.w / bb.h, empty: false };
}

function dice(a, b) {
  let inter = 0, sa = 0, sb = 0;
  for (let i = 0; i < a.length; i++) { sa += a[i]; sb += b[i]; if (a[i] && b[i]) inter++; }
  return (sa + sb) === 0 ? 0 : (2 * inter) / (sa + sb);
}

function rot90(g, size) {
  const o = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) o[x * size + (size - 1 - y)] = g[y * size + x];
  return o;
}
function flipH(g, size) {
  const o = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) o[y * size + (size - 1 - x)] = g[y * size + x];
  return o;
}

/** Dice over the 8 dihedral transforms (4 rotations × mirror). */
function bestDice(a, b, size) {
  let best = -1, bestK = 0, bestFlip = false;
  let cur = b;
  for (let k = 0; k < 4; k++) {
    let t = cur;
    let d = dice(a, t);
    if (d > best) { best = d; bestK = k; bestFlip = false; }
    t = flipH(cur, size);
    d = dice(a, t);
    if (d > best) { best = d; bestK = k; bestFlip = true; }
    cur = rot90(cur, size);
  }
  return { score: best, rotation: bestK * 90, mirrored: bestFlip };
}


/** boundary points of a binary grid. */
function boundaryOf(grid, size) {
  const out = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (!grid[y * size + x]) continue;
    const inside = x > 0 && y > 0 && x < size - 1 && y < size - 1 &&
      grid[(y - 1) * size + x] && grid[(y + 1) * size + x] && grid[y * size + x - 1] && grid[y * size + x + 1];
    if (!inside) out.push([x, y]);
  }
  return out;
}
function meanNearest(a, b) {
  if (!a.length || !b.length) return Infinity;
  let s = 0;
  for (const [x, y] of a) {
    let m = Infinity;
    for (const [u, v] of b) { const d = (x - u) * (x - u) + (y - v) * (y - v); if (d < m) m = d; }
    s += Math.sqrt(m);
  }
  return s / a.length;
}
/** symmetric chamfer distance between two grids' boundaries (grid units). */
function chamferDistance(a, b, size) {
  const ba = boundaryOf(a, size), bb = boundaryOf(b, size);
  const d = (meanNearest(ba, bb) + meanNearest(bb, ba)) / 2;
  return Number.isFinite(d) ? d : null;
}

function aspectPenalty(a1, a2) {
  if (!a1 || !a2) return 0;
  return Math.sqrt(Math.min(a1, a2) / Math.max(a1, a2));
}
function compositeSimilarity(silhouetteDice, aspectA, aspectB) {
  return silhouetteDice * aspectPenalty(aspectA, aspectB);
}

module.exports = { rgbaToMask, floodBackground, silhouetteMask, largestComponent, bboxOf, normalizeMask, dice, rot90, flipH, bestDice, boundaryOf, chamferDistance, aspectPenalty, compositeSimilarity };
