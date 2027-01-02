'use strict';
const fs = require('fs');
const path = require('path');
const HOME = process.env.HOME || '/home/rayna';
const REPO = path.join(HOME, '文档/origami-simulator-cli');
const ART = path.join(REPO, 'artifacts');
const { loadCase, M } = require(path.join(ART, 'm6-59-d', 'pipeline.js'));
const c = loadCase('Tessellations_FTpoly7.fold');
const be3 = fs.readFileSync(path.join(ART, 'm6-59-be', 'be3-boundary-signature-registry.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const pNodes = be3.filter(x => x.boundary_signature_present);
const dups = [];
for (const n of pNodes) {
  const pi = n.final_P;
  for (let sp = 0; sp < c.SP.length; sp++) {
    const pair = c.SP[sp];
    if (pair[0] !== pi && pair[1] !== pi) continue;
    const Fs = c.sfMap.get(M.encode_order_pair(pair)) || [];
    const counts = new Map();
    for (const f of Fs) counts.set(f, (counts.get(f) || 0) + 1);
    for (const [f, cnt] of counts) {
      if (cnt <= 1) continue;
      const se = c.SE[sp] || [];
      const contrib = se.map((li) => ({ line_id: li, ef_faces: (c.EF[li] || []).slice(), ef_has_face: (c.EF[li] || []).includes(f), ef_face_count: (c.EF[li] || []).filter(x => x === f).length }));
      const contributors = contrib.filter(x => x.ef_has_face);
      dups.push({ identity: n.node_id, component: n.component, P: pi, sp, face: f, occurrence_count: cnt, se_line_ids: se, contributors, distinct_contributor_lines: new Set(contributors.map(x => x.line_id)).size, same_line_repeated: contributors.length !== new Set(contributors.map(x => x.line_id)).size });
    }
  }
}
console.log(JSON.stringify({ duplicates: dups.length, rows: dups }, null, 1));
fs.writeFileSync('/tmp/bg-sf-scan.json', JSON.stringify(dups, null, 1));
