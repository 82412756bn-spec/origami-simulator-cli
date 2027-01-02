'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const S = require('./sweep-source-context.js');
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const af2 = fs.readFileSync(path.join(ART, 'm6-59-af', 'af2-nontransitive-merge-events.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const ctxRes = S.replaySweepWithLogging(c.L, eps, { targetSeqs: af2.map((e) => e.seq) });
const ctxBySeq = new Map(ctxRes.log.source_contexts.map((x) => [x.seq, x]));
function lineDist(point, line) {
  const [a, b] = line;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  return Math.abs(dx * (point[1] - a[1]) - dy * (point[0] - a[0])) / len;
}
const rows = [];
for (const ev of af2) {
  const ctx = ctxBySeq.get(ev.seq);
  const z = ev.active_triples[0];
  const lineIds = [...new Set([...(ctx.left_line_ids || []), ...(ctx.right_line_ids || [])])];
  function metrics(point) {
    const dists = lineIds.map((li) => ({ line: li, distance: lineDist(point, c.L[li]) }));
    return {
      line_distances: dists,
      max_line_distance: Math.max(...dists.map((x) => x.distance)),
      dist_to_exact_x: Math.hypot(point[0] - ctx.x[0], point[1] - ctx.x[1])
    };
  }
  const s = metrics(ev.merged_coord), zz = metrics(z.z_coord);
  const onLinesS = s.max_line_distance < eps, onLinesZ = zz.max_line_distance < eps;
  const nearXS = s.dist_to_exact_x < eps, nearXZ = zz.dist_to_exact_x < eps;
  let cls;
  if (onLinesS && onLinesZ) cls = 'BOTH_CONFORMANT';
  else if (onLinesS) cls = 'SURVIVOR_ONLY_CONFORMANT';
  else if (onLinesZ) cls = 'Z_ONLY_CONFORMANT';
  else cls = 'NEITHER_CONFORMANT';
  rows.push({ seq: ev.seq, source_line_ids: lineIds, left_line_ids: ctx.left_line_ids, right_line_ids: ctx.right_line_ids, source_x: ctx.x, inserted_coord: ev.coord, survivor_id: ev.merged_into, survivor_coord: ev.merged_coord, z_id: z.z, z_coord: z.z_coord, survivor: s, z: zz, on_lines_survivor: onLinesS, on_lines_z: onLinesZ, near_exact_x_survivor: nearXS, near_exact_x_z: nearXZ, conformance_primary: cls });
}
const byClass = rows.reduce((a, r) => (a[r.conformance_primary] = (a[r.conformance_primary] || 0) + 1, a), {});
const vals = (fn) => rows.map(fn);
console.log(JSON.stringify({
  events: rows.length,
  eps,
  source_line_id_counts: [...new Set(rows.map((r) => r.source_line_ids.length))],
  classes: byClass,
  survivor_max_line_dist: Math.max(...vals((r) => r.survivor.max_line_distance)),
  z_max_line_dist: Math.max(...vals((r) => r.z.max_line_distance)),
  survivor_dist_to_x_max: Math.max(...vals((r) => r.survivor.dist_to_exact_x)),
  z_dist_to_x_max: Math.max(...vals((r) => r.z.dist_to_exact_x)),
  survivor_line_gt_eps_events: rows.filter((r) => !r.on_lines_survivor).length,
  z_line_gt_eps_events: rows.filter((r) => !r.on_lines_z).length,
  survivor_x_gt_eps_events: rows.filter((r) => !r.near_exact_x_survivor).length,
  z_x_gt_eps_events: rows.filter((r) => !r.near_exact_x_z).length,
  sample: rows.slice(0, 3)
}, null, 1));
fs.writeFileSync('/tmp/ay-conformance-scan.json', JSON.stringify({ eps, rows }, null, 1));
