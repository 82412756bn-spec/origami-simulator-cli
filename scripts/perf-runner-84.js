'use strict';
/**
 * perf-runner-84.js —— 84 例 planarize 性能 runner（M6-30 从 /tmp/run84_var.js 收入 repo）
 *
 * env:
 *   CORPUS_DIR  默认 /tmp/hw84（84 个 .fold）
 *   DFG_RULE4   0 | 1
 *   OUT_JSONL   输出 jsonl
 *   PIPE_MOD    默认 src/solver/defox/planarize-pipeline.js
 */
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const PIPE_MOD = process.env.PIPE_MOD || 'src/solver/defox/planarize-pipeline.js';
const pipeline = require(path.join(REPO, PIPE_MOD));
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces'));

const dir = process.env.CORPUS_DIR || '/tmp/hw84';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.fold')).sort();
const outPath = process.env.OUT_JSONL || path.join(REPO, 'artifacts/performance/latest/raw.jsonl');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, '');

for (const fn of files) {
  const t0 = Date.now();
  let rec = { file: fn };
  try {
    const fold = normalizeFaces(JSON.parse(fs.readFileSync(path.join(dir, fn), 'utf8'))).foldData;
    const L = pipeline.foldToLines(fold);
    const scale = pipeline.bboxScale(L); const eps = scale * Math.pow(2, -20);
    const { P, SP, report } = pipeline.planarizeFull(L, eps);
    const used = new Set(); for (const [a, b] of SP) { used.add(a); used.add(b); }
    const VV = pipeline.buildRotation(P, SP);
    const prev = (l, x) => { const i = l.indexOf(x); return l[(i - 1 + l.length) % l.length]; };
    const vis = new Set(); let orbits = 0;
    for (const [a, b] of SP) for (const [s, t] of [[a, b], [b, a]]) { if (vis.has(s + '>' + t)) continue; orbits++; let i = s, j = t; while (!vis.has(i + '>' + j)) { vis.add(i + '>' + j); const w = prev(VV[j], i); i = j; j = w; } }
    const par = new Int32Array(P.length); for (let i = 0; i < P.length; i++) par[i] = i;
    const find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    for (const [a, b] of SP) { const ra = find(a), rb = find(b); if (ra !== rb) par[ra] = rb; }
    const roots = new Set(); for (const v of used) roots.add(find(v));
    const C = roots.size;
    const euler = used.size - SP.length + orbits;
    rec = { file: fn, C, genus: (2 * C - euler) / 2, V_eff: used.size, E: SP.length, orbits, euler,
      ties: pipeline.collectAngTies(P, SP).length, inter: report.inter, contracted: report.contracted, deleted: report.deleted,
      tSplitTotal: report.tSplitTotal, tSplit2Total: report.tSplit2Total,
      repairTiesPasses: report.repairTiesPasses, repairTiesSplits: report.repairTiesSplits,
      ms: Date.now() - t0 };
  } catch (e) {
    rec.err = String(e && e.message || e).slice(0, 200); rec.ms = Date.now() - t0;
  }
  fs.appendFileSync(outPath, JSON.stringify(rec) + '\n');
  console.log(JSON.stringify(rec));
}
