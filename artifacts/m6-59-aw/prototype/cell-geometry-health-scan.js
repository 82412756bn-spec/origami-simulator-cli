'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const oracle = require(path.join(ART, 'm6-59-d', 'oracle.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const av3 = fs.readFileSync(path.join(ART, 'm6-59-av', 'av3-candidate-downstream-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const affectedCells = [9319, 10470, 11144];
const cellAudit = [];
for (const row of av3) {
  const diff = row.P_diff[0];
  if (diff.index !== 1959) throw new Error('unexpected diff index ' + diff.index);
  const Pc = c.P.map((p, i) => i === 1959 ? diff.candidate : p);
  for (const ci of affectedCells) {
    const C = c.CP[ci];
    const polyBase = C.map((pi) => c.P[pi]);
    const polyCand = C.map((pi) => Pc[pi]);
    const hBase = oracle.polygonHealth(polyBase);
    const hCand = oracle.polygonHealth(polyCand);
    const positions = C.map((pi, pos) => pi === 1959 ? pos : -1).filter((x) => x >= 0);
    let edgeDeltaMax = 0;
    for (let i = 0; i < C.length; i++) {
      const a = polyBase[i], b = polyBase[(i + 1) % C.length];
      const ac = polyCand[i], bc = polyCand[(i + 1) % C.length];
      const d = Math.abs(Math.hypot(bc[0] - ac[0], bc[1] - ac[1]) - Math.hypot(b[0] - a[0], b[1] - a[1]));
      if (d > edgeDeltaMax) edgeDeltaMax = d;
    }
    const areaDelta = Math.abs(hCand.area - hBase.area);
    cellAudit.push({
      seq: row.seq, cell: ci, vertex_count: C.length,
      boundary_order_identical: eq(C, C.map((pi) => pi)),
      p1959_positions: positions,
      p1959_reference_count: positions.length,
      vertex_displacement: diff.distance,
      vertex_displacement_over_eps: diff.distance / eps,
      baseline_area: hBase.area, candidate_area: hCand.area, area_delta: areaDelta,
      area_relative_delta: hBase.area > 0 ? areaDelta / hBase.area : null,
      edge_length_delta_max: edgeDeltaMax,
      baseline_health: hBase, candidate_health: hCand,
      health_equal: eq(hBase, hCand),
      validity_equal: hBase.validity === hCand.validity,
      simple_equal: hBase.simple === hCand.simple,
      convex_equal: hBase.convex === hCand.convex,
      self_intersections_equal: eq(hBase.self_intersection_pairs, hCand.self_intersection_pairs),
      iso_ratio_delta: Math.abs(hCand.isoperimetric_ratio - hBase.isoperimetric_ratio)
    });
  }
}
const faceHealthRecomputed = c.FV.map((_, f) => oracle.faceHealth(f, c.FV, c.Vf, c.V));
const faceHealthEqual = faceHealthRecomputed.every((h, i) => eq(h, c.faceHealth[i]));
const validityDist = {};
for (const h of faceHealthRecomputed) validityDist[h.validity] = (validityDist[h.validity] || 0) + 1;
const maxRel = Math.max(...cellAudit.map((x) => x.area_relative_delta || 0));
const maxDispEps = Math.max(...cellAudit.map((x) => x.vertex_displacement_over_eps));
const maxAreaDelta = Math.max(...cellAudit.map((x) => x.area_delta));
console.log(JSON.stringify({
  runs: av3.length,
  cellRuns: cellAudit.length,
  affectedCells,
  boundaryOrderIdenticalAll: cellAudit.every((x) => x.boundary_order_identical),
  p1959_ref_counts: [...new Set(cellAudit.map((x) => x.p1959_reference_count))],
  p1959_positions: [...new Set(cellAudit.map((x) => JSON.stringify(x.p1959_positions)))],
  vertexDisplacementMax: Math.max(...cellAudit.map((x) => x.vertex_displacement)),
  vertexDisplacementOverEpsMax: maxDispEps,
  areaDeltaMax: maxAreaDelta,
  areaRelativeDeltaMax: maxRel,
  areaRelativeDeltaMin: Math.min(...cellAudit.map((x) => x.area_relative_delta || 0)),
  edgeLengthDeltaMax: Math.max(...cellAudit.map((x) => x.edge_length_delta_max)),
  healthChanges: {
    healthEqualCount: cellAudit.filter((x) => x.health_equal).length,
    validityChanges: cellAudit.filter((x) => !x.validity_equal).length,
    simpleChanges: cellAudit.filter((x) => !x.simple_equal).length,
    convexChanges: cellAudit.filter((x) => !x.convex_equal).length,
    selfIntChanges: cellAudit.filter((x) => !x.self_intersections_equal).length,
    isoDeltaMax: Math.max(...cellAudit.map((x) => x.iso_ratio_delta))
  },
  cellHealthBaseline: Object.fromEntries(affectedCells.map((ci) => [ci, { health: cellAudit.find((x) => x.cell === ci).baseline_health, area: c.cellArea[ci] }],)),
  faceHealth: { total: c.FV.length, equal: faceHealthEqual, validityDist, baselineValidityDist: c.faceHealth.reduce((a, h) => (a[h.validity] = (a[h.validity] || 0) + 1, a), {}) },
  scales: { eps, bboxArea: c.bboxArea, scale: c.scale, eps2: eps * eps }
}, null, 1));
fs.writeFileSync('/tmp/aw-scan.json', JSON.stringify({ cellAudit, faceHealthEqual, validityDist, scales: { eps, bboxArea: c.bboxArea, scale: c.scale } }, null, 1));
