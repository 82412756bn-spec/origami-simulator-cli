'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const ay3 = fs.readFileSync(path.join(ART, 'm6-59-ay', 'ay3-conformance-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
function segMetrics(point, seg) {
  const [a, b] = seg;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L2 = dx * dx + dy * dy;
  const t = L2 > 0 ? ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / L2 : 0;
  const tc = Math.max(0, Math.min(1, t));
  const foot = [a[0] + t * dx, a[1] + t * dy];
  const clamped = [a[0] + tc * dx, a[1] + tc * dy];
  return {
    t,
    t_clamped: tc,
    foot_inside_segment: t >= 0 && t <= 1,
    perpendicular_distance: Math.hypot(point[0] - foot[0], point[1] - foot[1]),
    segment_distance: Math.hypot(point[0] - clamped[0], point[1] - clamped[1]),
    t_margin_to_inside: Math.min(t, 1 - t)
  };
}
function evalPoint(point, lineIds) {
  const per = lineIds.map((li) => ({ line_id: li, ...segMetrics(point, c.L[li]) }));
  return {
    per_line: per,
    all_foot_inside: per.every((x) => x.foot_inside_segment),
    outside_line_ids: per.filter((x) => !x.foot_inside_segment).map((x) => x.line_id),
    max_perpendicular_distance: Math.max(...per.map((x) => x.perpendicular_distance)),
    max_segment_distance: Math.max(...per.map((x) => x.segment_distance)),
    strict_on_all_finite_segments: per.every((x) => x.foot_inside_segment && x.perpendicular_distance < eps),
    segment_distance_within_eps_all: per.every((x) => x.segment_distance < eps)
  };
}
const rows = [];
for (const r of ay3) {
  const s = evalPoint(r.survivor_coord, r.source_line_ids);
  const z = evalPoint(r.z_coord, r.source_line_ids);
  const x = evalPoint(r.source_exact_x, r.source_line_ids);
  rows.push({
    seq: r.seq, source_line_ids: r.source_line_ids,
    survivor: s, z, exact_x: x,
    primary_finite_strict_class: s.strict_on_all_finite_segments && z.strict_on_all_finite_segments ? 'BOTH_CONFORMANT' : (s.strict_on_all_finite_segments ? 'SURVIVOR_ONLY_CONFORMANT' : (z.strict_on_all_finite_segments ? 'Z_ONLY_CONFORMANT' : 'NEITHER_CONFORMANT')),
    primary_segment_distance_class: s.segment_distance_within_eps_all && z.segment_distance_within_eps_all ? 'BOTH_CONFORMANT' : (s.segment_distance_within_eps_all ? 'SURVIVOR_ONLY_CONFORMANT' : (z.segment_distance_within_eps_all ? 'Z_ONLY_CONFORMANT' : 'NEITHER_CONFORMANT')),
    exact_x_inside_all_finite_segments: x.all_foot_inside,
    exact_x_segment_distance_within_eps: x.segment_distance_within_eps_all
  });
}
const countBy = (fn) => rows.reduce((a, r) => { const k = fn(r); a[k] = (a[k] || 0) + 1; return a; }, {});
console.log(JSON.stringify({
  events: rows.length,
  primary_finite_strict_class: countBy((r) => r.primary_finite_strict_class),
  primary_segment_distance_class: countBy((r) => r.primary_segment_distance_class),
  exact_x_inside_all_finite_segments: countBy((r) => String(r.exact_x_inside_all_finite_segments)),
  exact_x_segment_distance_within_eps: countBy((r) => String(r.exact_x_segment_distance_within_eps)),
  survivor_foot_outside_events: rows.filter((r) => !r.survivor.all_foot_inside).length,
  z_foot_outside_events: rows.filter((r) => !r.z.all_foot_inside).length,
  survivor_strict_events: rows.filter((r) => r.survivor.strict_on_all_finite_segments).length,
  z_strict_events: rows.filter((r) => r.z.strict_on_all_finite_segments).length,
  survivor_segdist_eps_events: rows.filter((r) => r.survivor.segment_distance_within_eps_all).length,
  z_segdist_eps_events: rows.filter((r) => r.z.segment_distance_within_eps_all).length,
  sample_outside: rows.filter((r) => !r.survivor.all_foot_inside || !r.z.all_foot_inside).slice(0, 5)
}, null, 1));
fs.writeFileSync('/tmp/az-scan.json', JSON.stringify({ eps, rows }, null, 1));
