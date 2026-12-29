'use strict';
const fs = require('fs');
const path = require('path');
const REPO = '/home/rayna/文档/origami-simulator-cli/';
const { X } = require(REPO + 'src/solver/defox/conversion.js');
const { M } = require(REPO + 'src/solver/defox/math.js');
const PIPE_MOD = process.env.PIPE_MOD || 'src/solver/defox/planarize-pipeline.js';
const pipeline = require(REPO + PIPE_MOD);
const { normalizeFaces } = require(REPO + 'src/utils/normalize-faces');

const dir = '/tmp/hw84';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.fold')).sort();
const outPath = process.env.OUT_JSONL || '/tmp/hw84_result.jsonl';
fs.writeFileSync(outPath, '');
for (const fn of files) {
  const t0 = Date.now();
  let rec = { file: fn };
  try {
    const fold = normalizeFaces(JSON.parse(fs.readFileSync(path.join(dir, fn), 'utf8'))).foldData;
    const L = pipeline.foldToLines(fold);
    const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
    const { P, SP, report } = pipeline.planarizeFull(L, eps);
    const adj = P.map(() => []);
    for (const [a, b] of SP) { adj[a].push(b); adj[b].push(a); }
    const used = new Set(); for (const [a, b] of SP) { used.add(a); used.add(b); }
    const VV = pipeline.buildRotation(P, SP);
    const prev = (l, x) => { const i = l.indexOf(x); return l[(i - 1 + l.length) % l.length]; };
    const darts = []; for (const [a, b] of SP) { darts.push([a, b]); darts.push([b, a]); }
    const vis = new Set(); let orbits = 0;
    for (const [a, b] of darts) { if (vis.has(a + '>' + b)) continue; orbits++; let i = a, j = b; while (!vis.has(i + '>' + j)) { vis.add(i + '>' + j); const w = prev(VV[j], i); i = j; j = w; } }
    const par = new Int32Array(P.length); for (let i = 0; i < P.length; i++) par[i] = i; const find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }; for (const [a, b] of SP) { const ra = find(a), rb = find(b); if (ra !== rb) par[ra] = rb; } const roots = new Set(); for (const v of used) roots.add(find(v)); const C = roots.size; const genus = (2 * C - (used.size - SP.length + orbits)) / 2; // ADD_COMP
    rec = { file: fn, C, genus, V_eff: used.size, E: SP.length, orbits, euler: used.size - SP.length + orbits,
      ties: pipeline.collectAngTies(P, SP).length, inter: report.inter, contracted: report.contracted, deleted: report.deleted,
      tSplitTotal: report.tSplitTotal, tSplit2Total: report.tSplit2Total, repairTiesPasses: report.repairTiesPasses, repairTiesSplits: report.repairTiesSplits,
      ms: Date.now() - t0 };
  } catch (e) {
    rec.err = String(e && e.message || e).slice(0, 200); rec.ms = Date.now() - t0;
  }
  fs.appendFileSync(outPath, JSON.stringify(rec) + '\n');
  console.log(JSON.stringify(rec));
}
