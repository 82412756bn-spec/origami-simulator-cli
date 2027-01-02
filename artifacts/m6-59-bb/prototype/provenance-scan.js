'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const P = require('./sweep-provenance.js');
const c = loadCase('Tessellations_FTpoly7.fold');
const eps = Math.min(...c.L.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))) / Math.pow(2, c.eps_i);
const af2 = fs.readFileSync(path.join(ART, 'm6-59-af', 'af2-nontransitive-merge-events.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const ay3 = fs.readFileSync(path.join(ART, 'm6-59-ay', 'ay3-conformance-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const ayBySeq = new Map(ay3.map((r) => [r.seq, r]));
const res = P.replaySweepWithLogging(c.L, eps, { targetSeqs: af2.map((e) => e.seq) });
const prov = new Map(res.log.vertex_provenance.map((x) => [x.id, x]));
const coordKey = (p) => p[0] + ',' + p[1];
const Pidx = new Map(res.P.map((p, i) => [coordKey(p), i]));
function linesOf(pr) {
  if (!pr) return [];
  if (pr.phase === 'line_endpoint') return [pr.line_id];
  return [...new Set([...(pr.left_line_ids || []), ...(pr.right_line_ids || [])])];
}
const rows = [];
for (const ev of af2) {
  const s = prov.get(ev.merged_into), z = prov.get(ev.active_triples[0].z);
  const target = ayBySeq.get(ev.seq);
  const targetLines = target ? target.source_line_ids : [];
  const sLines = linesOf(s), zLines = linesOf(z);
  const sPi = Pidx.get(coordKey(ev.merged_coord)), zPi = Pidx.get(coordKey(ev.active_triples[0].z_coord));
  rows.push({
    seq: ev.seq,
    target_source_lines: targetLines,
    survivor: { id: ev.merged_into, phase: s.phase, creation_seq: s.creation_seq, source_lines: sLines, line_id: s.line_id, final_P: sPi === undefined ? null : sPi },
    z: { id: ev.active_triples[0].z, phase: z.phase, creation_seq: z.creation_seq, source_lines: zLines, line_id: z.line_id, left_line_ids: z.left_line_ids, right_line_ids: z.right_line_ids, final_P: zPi === undefined ? null : zPi },
    survivor_lines_subset_target: sLines.length > 0 && sLines.every((li) => targetLines.includes(li)),
    z_lines_equal_target: zLines.slice().sort((a, b) => a - b).join(',') === targetLines.slice().sort((a, b) => a - b).join(','),
    z_lines_subset_target: zLines.length > 0 && zLines.every((li) => targetLines.includes(li)),
    s_earlier_than_z: s.creation_seq < z.creation_seq
  });
}
const cnt = (fn) => rows.reduce((a, r) => { const k = fn(r); a[k] = (a[k] || 0) + 1; return a; }, {});
console.log(JSON.stringify({
  events: rows.length,
  phasePairs: cnt((r) => r.survivor.phase + '->' + r.z.phase),
  survivorPhases: cnt((r) => r.survivor.phase),
  zPhases: cnt((r) => r.z.phase),
  survivor_lines_subset_target: rows.filter((r) => r.survivor_lines_subset_target).length,
  z_lines_equal_target: rows.filter((r) => r.z_lines_equal_target).length,
  z_lines_subset_target: rows.filter((r) => r.z_lines_subset_target).length,
  s_earlier: rows.filter((r) => r.s_earlier_than_z).length,
  survivor_final_P_present: rows.filter((r) => r.survivor.final_P !== null).length,
  z_final_P_present: rows.filter((r) => r.z.final_P !== null).length,
  unique_survivor_P: new Set(rows.filter(r => r.survivor.final_P !== null).map((r) => r.survivor.final_P)).size,
  unique_z_P: new Set(rows.filter(r => r.z.final_P !== null).map((r) => r.z.final_P)).size,
  sample: rows.slice(0, 5)
}, null, 1));
fs.writeFileSync('/tmp/bb-scan.json', JSON.stringify(rows, null, 1));
