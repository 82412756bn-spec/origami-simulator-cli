'use strict';
/**
 * M6-59-AE — Relative-area planar cell traversal to recover zero-area / near-degenerate production cells.
 */
function relativeSignedArea(poly) {
  if (!poly || poly.length < 3) return 0;
  const p0 = poly[0];
  let s = 0;
  for (let i = 1; i + 1 < poly.length; i++) {
    const a = poly[i], b = poly[i + 1];
    s += (a[0] - p0[0]) * (b[1] - p0[1]) - (a[1] - p0[1]) * (b[0] - p0[0]);
  }
  return s / 2;
}
function absoluteSignedArea(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    s += a[0] * b[1] - a[1] * b[0];
  }
  return s / 2;
}
function recoverCells(P, geometric_segments, options) {
  options = options || {};
  const areaThreshold = options.areaThreshold !== undefined ? options.areaThreshold : 0;
  const vAdj = new Map();
  for (const g of geometric_segments) {
    const cu = P[g.u], cv = P[g.v];
    const aUV = Math.atan2(cv[1] - cu[1], cv[0] - cu[0]), aVU = Math.atan2(cu[1] - cv[1], cu[0] - cv[0]);
    if (!vAdj.has(g.u)) vAdj.set(g.u, []); if (!vAdj.has(g.v)) vAdj.set(g.v, []);
    vAdj.get(g.u).push({ to: g.v, seg: g.gs_id, angle: aUV });
    vAdj.get(g.v).push({ to: g.u, seg: g.gs_id, angle: aVU });
  }
  for (const arr of vAdj.values()) arr.sort((a, b) => a.angle - b.angle || a.to - b.to);
  const visited = new Set(), allCycles = [], cells = [];
  for (const g of geometric_segments) {
    for (const [su, sv] of [[g.u, g.v], [g.v, g.u]]) {
      const key0 = `${su}>${sv}`;
      if (visited.has(key0)) continue;
      const verts = [], segs = [];
      let u = su, v = sv, guard = 0;
      while (guard++ < 100000) {
        const k = `${u}>${v}`;
        if (visited.has(k)) break;
        visited.add(k);
        const e = (vAdj.get(u) || []).find((x) => x.to === v);
        verts.push(u); if (e) segs.push(e.seg);
        const arr = vAdj.get(v) || []; const idx = arr.findIndex((x) => x.to === u);
        if (idx < 0) break;
        const nx = arr[(idx - 1 + arr.length) % arr.length];
        u = v; v = nx.to;
        if (u === su && v === sv) break;
      }
      if (verts.length >= 3) {
        const poly = verts.map((id) => P[id]);
        const relArea = relativeSignedArea(poly), absArea = absoluteSignedArea(poly);
        const cycle = { key: verts.slice().sort((a, b) => a - b).join(','), vertices: verts.slice(), segments: segs.slice(), rel_area: relArea, abs_area: absArea };
        allCycles.push(cycle);
        if (relArea > areaThreshold) {
          cells.push({ cell_id: cells.length, vertices: verts.slice(), segments: segs.slice(), polygon: poly, area: relArea, abs_area_formula: absArea, vertex_key: cycle.key });
        }
      }
    }
  }
  return {
    all_cycles: allCycles,
    cells,
    cell_count: cells.length,
    area_formula: 'relative coordinates (p_i - p0) for signed area; threshold >0',
    recovered_zero_abs_area_cells: cells.filter((x) => x.abs_area_formula === 0 && x.area > 0).map((x) => ({ cell_id: x.cell_id, vertex_key: x.vertex_key, area: x.area }))
  };
}
module.exports = { relativeSignedArea, absoluteSignedArea, recoverCells };
