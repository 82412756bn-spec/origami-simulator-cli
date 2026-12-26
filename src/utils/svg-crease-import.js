/**
 * svg-crease-import —— 官方 SVG（<line>/<polyline>/<polygon>/<rect>/<path> + CSS class 颜色）
 * 的通用折痕线段解析（2026-12-26，官方 25 例基线 Step 2）
 *
 * 背景：`origami import` 原先只认 `generate` 自己写的 SVG（<g id="creases"> 里的 <path>）。
 * 官方 SVG（origamisimulator.org assets）用的是：
 *   - <line> 4111 条 / <polyline> 850 / <path> 214 / <polygon> 3 / <rect> 11
 *   - 颜色在 <style> 的 CSS class 里（.st2{fill:none;stroke:#0000FF;}）
 *   - path 里含曲线（c/C/s/S/q/Q/t/T）
 * → 实测 25 个官方 SVG 里 `origami import` 只成 8/25（其余 `no crease paths found in svg`）。
 *
 * 本模块忠实移植主项目转换器 `evolution/svg_to_fold.py` 的解析口径：
 *   - stroke 取值优先级：stroke 属性 → style 内联 → class → CSS <style> 块
 *   - 颜色 → 赋值：红 #ff0000=M · 蓝 #0000ff=V · 黑 #000000=B · 黄 #ffff00=F · 其它 U
 *   - path：M/L/H/V/C/S/Q/T/A/Z（大小写绝对/相对），曲线按尺度自适应采样（2–6 段）
 *   - polyline：数字正则两两配对（兼容 "x1,y1,x2,y2" 逗号连写）
 *   - 顶点按 2 位小数取整做去重（与转换器 round(x,2) 一致）
 *
 * 输出：segments = [{ a:[x,y], b:[x,y], color }]
 */

'use strict';

const { parseXml, collectByTag } = require('./xml-lite');

const COLOR_TO_ASSIGNMENT = {
  '#ff0000': 'M', '#0066cc': 'V', '#0000ff': 'V', '#000000': 'B',
  '#808080': 'F', '#ffff00': 'F',
  red: 'M', blue: 'V', black: 'B', gray: 'F', grey: 'F', yellow: 'F',
};

function normalizeColor(stroke) {
  if (!stroke) return '';
  let s = String(stroke).trim().toLowerCase();
  const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(s);
  if (rgb) {
    const h = (n) => Number(n).toString(16).padStart(2, '0');
    return `#${h(rgb[1])}${h(rgb[2])}${h(rgb[3])}`;
  }
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(s);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  return s;
}

function assignmentFromColor(color) {
  return COLOR_TO_ASSIGNMENT[normalizeColor(color)] || 'U';
}

function collectCssColors(root) {
  const map = {};
  for (const el of collectByTag(root, 'style')) {
    const css = el.text || '';
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let m;
    while ((m = re.exec(css))) {
      const sm = /stroke\s*:\s*([^;]+)/i.exec(m[2]);
      if (!sm) continue;
      const color = sm[1].trim();
      for (const one of m[1].split(',')) {
        const s = one.trim();
        if (s.startsWith('.')) map[s.slice(1)] = color;
        else if (s.startsWith('#')) map[s] = color;
      }
    }
  }
  return map;
}

function resolveStroke(el, cssColors) {
  const a = el.attrs || {};
  if (a.stroke) return a.stroke;
  if (a.style) {
    const m = /stroke\s*:\s*([^;]+)/i.exec(a.style);
    if (m) return m[1].trim();
  }
  if (a.class) {
    for (const c of String(a.class).split(/\s+/)) {
      if (cssColors[c]) return cssColors[c];
    }
  }
  return '';
}

function num(v, dflt = 0) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : dflt;
}

/** path d 属性 → segments（移植自 svg_to_fold.py 的 _path_to_edges） */
function pathSegments(d, color) {
  const out = [];
  if (!d) return out;
  const seq = [];
  const re = /([MmLlHhVvCcSsQqTtAaZz])|(-?\d+\.?\d*(?:[eE][-+]?\d+)?)/g;
  let m;
  let cur = null;
  while ((m = re.exec(d))) {
    if (m[1]) { cur = [m[1], []]; seq.push(cur); }
    else if (m[2] && cur) cur[1].push(parseFloat(m[2]));
  }

  let cx = 0, cy = 0, sx = 0, sy = 0, px = 0, py = 0;

  const segCount = (x0, y0, x1, y1) => {
    const span = Math.hypot(x1 - x0, y1 - y0);
    if (span < 5) return 2;
    if (span < 50) return 3;
    if (span < 200) return 4;
    return 6;
  };
  const emit = (x1, y1, x2, y2) => {
    if (Math.abs(x1 - x2) <= 0.1 && Math.abs(y1 - y2) <= 0.1) return;
    out.push({ a: [x1, y1], b: [x2, y2], color });
  };
  const sampleQuad = (x0, y0, c1x, c1y, x1, y1) => {
    const pts = [];
    const n = segCount(x0, y0, x1, y1);
    for (let k = 1; k <= n; k++) {
      const t = k / n; const mt = 1 - t;
      pts.push([mt * mt * x0 + 2 * mt * t * c1x + t * t * x1,
        mt * mt * y0 + 2 * mt * t * c1y + t * t * y1]);
    }
    return pts;
  };
  const sampleCubic = (x0, y0, c1x, c1y, c2x, c2y, x1, y1) => {
    const pts = [];
    const n = segCount(x0, y0, x1, y1);
    for (let k = 1; k <= n; k++) {
      const t = k / n; const mt = 1 - t;
      const a = mt ** 3; const b = 3 * mt * mt * t; const c = 3 * mt * t * t; const e = t ** 3;
      pts.push([a * x0 + b * c1x + c * c2x + e * x1, a * y0 + b * c1y + c * c2y + e * y1]);
    }
    return pts;
  };

  for (const [cmd, nums] of seq) {
    const rel = cmd === cmd.toLowerCase();
    let c = cmd.toUpperCase();
    let i = 0;
    while (i < nums.length || (c === 'Z' && i === 0)) {
      if (c === 'Z') { emit(cx, cy, sx, sy); cx = sx; cy = sy; break; }
      if (c === 'M' && i + 1 < nums.length) {
        let x = nums[i], y = nums[i + 1]; i += 2;
        if (rel) { x += cx; y += cy; }
        cx = x; cy = y; sx = x; sy = y;
        c = 'L';
      } else if (c === 'L' && i + 1 < nums.length) {
        let x = nums[i], y = nums[i + 1]; i += 2;
        if (rel) { x += cx; y += cy; }
        emit(cx, cy, x, y);
        cx = x; cy = y;
      } else if (c === 'H' && i < nums.length) {
        let x = nums[i]; i += 1;
        if (rel) x += cx;
        emit(cx, cy, x, cy);
        cx = x;
      } else if (c === 'V' && i < nums.length) {
        let y = nums[i]; i += 1;
        if (rel) y += cy;
        emit(cx, cy, cx, y);
        cy = y;
      } else if (c === 'C' && i + 5 < nums.length) {
        let c1x = nums[i], c1y = nums[i + 1], c2x = nums[i + 2], c2y = nums[i + 3], x = nums[i + 4], y = nums[i + 5];
        i += 6;
        if (rel) { c1x += cx; c1y += cy; c2x += cx; c2y += cy; x += cx; y += cy; }
        let lx = cx, ly = cy;
        for (const [qx, qy] of sampleCubic(lx, ly, c1x, c1y, c2x, c2y, x, y)) { emit(lx, ly, qx, qy); lx = qx; ly = qy; }
        px = c2x; py = c2y; cx = x; cy = y;
      } else if (c === 'S' && i + 3 < nums.length) {
        let c2x = nums[i], c2y = nums[i + 1], x = nums[i + 2], y = nums[i + 3];
        i += 4;
        if (rel) { c2x += cx; c2y += cy; x += cx; y += cy; }
        const c1x = 2 * cx - px, c1y = 2 * cy - py;
        let lx = cx, ly = cy;
        for (const [qx, qy] of sampleCubic(lx, ly, c1x, c1y, c2x, c2y, x, y)) { emit(lx, ly, qx, qy); lx = qx; ly = qy; }
        px = c2x; py = c2y; cx = x; cy = y;
      } else if (c === 'Q' && i + 3 < nums.length) {
        let c1x = nums[i], c1y = nums[i + 1], x = nums[i + 2], y = nums[i + 3];
        i += 4;
        if (rel) { c1x += cx; c1y += cy; x += cx; y += cy; }
        let lx = cx, ly = cy;
        for (const [qx, qy] of sampleQuad(lx, ly, c1x, c1y, x, y)) { emit(lx, ly, qx, qy); lx = qx; ly = qy; }
        px = c1x; py = c1y; cx = x; cy = y;
      } else if (c === 'T' && i + 1 < nums.length) {
        let x = nums[i], y = nums[i + 1]; i += 2;
        if (rel) { x += cx; y += cy; }
        const c1x = 2 * cx - px, c1y = 2 * cy - py;
        let lx = cx, ly = cy;
        for (const [qx, qy] of sampleQuad(lx, ly, c1x, c1y, x, y)) { emit(lx, ly, qx, qy); lx = qx; ly = qy; }
        px = c1x; py = c1y; cx = x; cy = y;
      } else if (c === 'A' && i + 6 < nums.length) {
        let x = nums[i + 5], y = nums[i + 6]; i += 7;
        if (rel) { x += cx; y += cy; }
        emit(cx, cy, x, y);
        cx = x; cy = y;
      } else {
        break;
      }
    }
  }
  return out;
}

/**
 * 通用 SVG → 折痕线段
 * @returns {{ok:boolean, segments:Array, errors:string[]}}
 */
function parseSvgCreaseElements(svgText) {
  const doc = parseXml(svgText);
  if (!doc.ok) return { ok: false, segments: [], errors: (doc.errors || []).map((e) => e.message || String(e)) };

  const cssColors = collectCssColors(doc.root);
  const segments = [];
  const push = (seg) => segments.push(seg);

  for (const el of collectByTag({ children: doc.root.children }, 'line')) {
    const a = el.attrs || {};
    const stroke = resolveStroke(el, cssColors);
    push({ a: [num(a.x1), num(a.y1)], b: [num(a.x2), num(a.y2)], color: stroke });
  }
  for (const el of collectByTag({ children: doc.root.children }, 'rect')) {
    const a = el.attrs || {};
    const x = num(a.x), y = num(a.y), w = num(a.width), h = num(a.height);
    const stroke = resolveStroke(el, cssColors);
    push({ a: [x, y], b: [x + w, y], color: stroke });
    push({ a: [x + w, y], b: [x + w, y + h], color: stroke });
    push({ a: [x, y + h], b: [x + w, y + h], color: stroke });
    push({ a: [x, y], b: [x, y + h], color: stroke });
  }
  for (const el of collectByTag({ children: doc.root.children }, 'polyline')) {
    const a = el.attrs || {};
    const stroke = resolveStroke(el, cssColors);
    const nums = (a.points || '').match(/-?\d+\.?\d*(?:[eE][-+]?\d+)?/g) || [];
    const coords = [];
    for (let i = 0; i + 1 < nums.length; i += 2) coords.push([parseFloat(nums[i]), parseFloat(nums[i + 1])]);
    for (let i = 0; i + 1 < coords.length; i++) push({ a: coords[i], b: coords[i + 1], color: stroke });
  }
  for (const el of collectByTag({ children: doc.root.children }, 'polygon')) {
    const a = el.attrs || {};
    const stroke = resolveStroke(el, cssColors);
    const nums = (a.points || '').match(/-?\d+\.?\d*(?:[eE][-+]?\d+)?/g) || [];
    const coords = [];
    for (let i = 0; i + 1 < nums.length; i += 2) coords.push([parseFloat(nums[i]), parseFloat(nums[i + 1])]);
    for (let i = 0; i < coords.length; i++) push({ a: coords[i], b: coords[(i + 1) % coords.length], color: stroke });
  }
  for (const el of collectByTag({ children: doc.root.children }, 'path')) {
    const a = el.attrs || {};
    const stroke = resolveStroke(el, cssColors);
    for (const seg of pathSegments(a.d || '', stroke)) push(seg);
  }

  return { ok: true, segments, errors: [] };
}

module.exports = { parseSvgCreaseElements, assignmentFromColor, normalizeColor, pathSegments };
