'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const bc3 = fs.readFileSync(path.join(ART, 'm6-59-bc', 'bc3-identity-node-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const bc4 = JSON.parse(fs.readFileSync(path.join(ART, 'm6-59-bc', 'bc4-component-registry.json'), 'utf8'));
const byId = new Map(bc3.map((n) => [n.id, n]));
const out = [];
for (const comp of bc4.components) {
  const nodes = comp.nodes.map((id) => byId.get(id));
  const overlaps = [];
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j];
    const common = a.source_lines.filter((l) => b.source_lines.includes(l));
    overlaps.push({ a: a.id, b: b.id, common_source_lines: common, same_source_line_set: a.source_lines.slice().sort().join(',') === b.source_lines.slice().sort().join(','), same_phase: a.phase === b.phase });
  }
  out.push({
    component: comp.component_index, event_count: comp.event_count, nodes: nodes.map((n) => ({ id: n.id, phase: n.phase, creation_seq: n.creation_seq, source_lines: n.source_lines, final_P: n.final_P, s: n.survivor_events.length, z: n.z_events.length, both: n.both_roles })),
    pair_overlaps: overlaps,
    any_source_overlap: overlaps.some((x) => x.common_source_lines.length > 0),
    all_pairs_source_overlap: overlaps.every((x) => x.common_source_lines.length > 0),
    same_source_line_set_pairs: overlaps.filter((x) => x.same_source_line_set),
    same_phase_pairs: overlaps.filter((x) => x.same_phase).length
  });
}
console.log(JSON.stringify(out, null, 1));
fs.writeFileSync('/tmp/bd-scan.json', JSON.stringify(out, null, 1));
