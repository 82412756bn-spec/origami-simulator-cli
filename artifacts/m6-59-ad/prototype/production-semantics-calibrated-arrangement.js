'use strict';
/**
 * M6-59-AD — Production-semantics-calibrated arrangement prototype.
 * Implements the exact production semantics confirmed by AC:
 *  - on_line = abs(infinite-line distance) < eps (no t in [0,1] bound)
 *  - point_comp eps-lexicographic ordering
 *  - active-segment sweep / SL merge / redundant SP combine
 * Uses the instrumented production-semantics replay from Y3, but builds an independent
 * calibrated arrangement view with cells/incidence for AA-style comparison.
 */
const path = require('path');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const YPP = require(path.join(REPO, 'artifacts/m6-59-y/prototype/provenance-planarize-candidate.js'));
function pointComp(a, b, eps) {
  const dx = a[0] - b[0], dy = a[1] - b[1];
  if (Math.abs(dy) > eps) return dy < 0 ? -1 : 1;
  if (Math.abs(dx) > eps) return dx < 0 ? -1 : 1;
  return 0;
}
function pointCompTransitivityCounterexample(eps) {
  const A = [0, 0], B = [eps * 0.9, 0], C = [eps * 1.8, 0];
  return {
    A, B, C,
    cmp_AB: pointComp(A, B, eps), cmp_BC: pointComp(B, C, eps), cmp_AC: pointComp(A, C, eps),
    transitivity_violated: pointComp(A, B, eps) === 0 && pointComp(B, C, eps) === 0 && pointComp(A, C, eps) !== 0
  };
}
function signedArea(poly) {
  let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a[0] * b[1] - a[1] * b[0]; } return s / 2;
}
function buildCalibratedArrangement(c, eps) {
  const replay = YPP.replayPlanarize(c.L, eps, { onLineLimit: 0 });
  if (replay.status !== 'ok') throw new Error('calibrated replay failed: ' + replay.status);
  const P = replay.P, SP = replay.SP, SE = replay.SE;
  const provBySp = new Map(replay.provenance.final_sp_provenance.map((x) => [x.sp_index, x]));
  const geometric_segments = SP.map((seg, i) => {
    const p = provBySp.get(i);
    const lines = SE[i] || [];
    return {
      gs_id: i, key: [seg[0], seg[1]].sort((a, b) => a - b).join('-'), u: Math.min(seg[0], seg[1]), v: Math.max(seg[0], seg[1]),
      coords: [P[seg[0]], P[seg[1]]],
      leaves: (p ? p.clipped_intervals : lines.map((li) => ({ line: li, t_min: 0, t_max: 0 }))).map((x) => ({ line_id: x.line, t0: x.t_min, t1: x.t_max, EF_faces: (c.EF[x.line] || []).slice() })),
      source_edge_ids: lines.slice().sort((a, b) => a - b),
      EF_union_faces: [...new Set(lines.flatMap((li) => c.EF[li] || []))].sort((a, b) => a - b),
      length: Math.hypot(P[seg[1]][0] - P[seg[0]][0], P[seg[1]][1] - P[seg[0]][1])
    };
  });
  // Planar cells from calibrated SP/P using independent half-edge traversal
  const vAdj = new Map();
  for (const g of geometric_segments) {
    const cu = P[g.u], cv = P[g.v];
    const aUV = Math.atan2(cv[1] - cu[1], cv[0] - cu[0]), aVU = Math.atan2(cu[1] - cv[1], cu[0] - cv[0]);
    if (!vAdj.has(g.u)) vAdj.set(g.u, []); if (!vAdj.has(g.v)) vAdj.set(g.v, []);
    vAdj.get(g.u).push({ to: g.v, seg: g.gs_id, angle: aUV });
    vAdj.get(g.v).push({ to: g.u, seg: g.gs_id, angle: aVU });
  }
  for (const arr of vAdj.values()) arr.sort((a, b) => a.angle - b.angle || a.to - b.to);
  const visited = new Set(), cells = [];
  for (const g of geometric_segments) for (const [su, sv] of [[g.u, g.v], [g.v, g.u]]) {
    const key0 = `${su}>${sv}`;
    if (visited.has(key0)) continue;
    const verts = [], segs = []; let u = su, v = sv, guard = 0;
    while (guard++ < 100000) {
      const k = `${u}>${v}`; if (visited.has(k)) break; visited.add(k);
      const e = (vAdj.get(u) || []).find((x) => x.to === v); verts.push(u); if (e) segs.push(e.seg);
      const arr = vAdj.get(v) || []; const idx = arr.findIndex((x) => x.to === u); if (idx < 0) break;
      const nx = arr[(idx - 1 + arr.length) % arr.length]; u = v; v = nx.to;
      if (u === su && v === sv) break;
    }
    if (verts.length >= 3) {
      const poly = verts.map((id) => P[id]); const area = signedArea(poly);
      if (area > 1e-12) cells.push({ cell_id: cells.length, vertices: verts.slice(), segments: segs.slice(), polygon: poly, area, vertex_key: verts.slice().sort((a, b) => a - b).join(',') });
    }
  }
  const segCells = new Map(geometric_segments.map((g) => [g.gs_id, []]));
  for (const f of cells) for (const sid of f.segments) if (segCells.has(sid)) segCells.get(sid).push(f.cell_id);
  const vertex_neighborhood = {};
  for (const [vid, arr] of vAdj.entries()) vertex_neighborhood[vid] = { neighbors: arr.map((x) => x.to).sort((a, b) => a - b), incident_segments: arr.map((x) => x.seg).sort((a, b) => a - b) };
  return {
    eps, P, SP, SE, vertex_count: P.length,
    leaf_segments: geometric_segments.flatMap((g) => g.leaves.map((l) => ({ line_id: l.line_id, u: g.u, v: g.v, t0: l.t0, t1: l.t1, EF_faces: l.EF_faces }))),
    geometric_segments, cells, cell_count: cells.length,
    segment_adjacent_cells: Object.fromEntries([...segCells.entries()].map(([k, v]) => [k, v.slice().sort((a, b) => a - b)])),
    vertex_neighborhood,
    provenance: { calibrated_to: 'production on_line infinite-line + point_comp eps ordering + active sweep', replay_status: replay.status }
  };
}
module.exports = { pointComp, pointCompTransitivityCounterexample, buildCalibratedArrangement };
