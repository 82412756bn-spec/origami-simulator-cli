/**
 * piece-match Command — 给轮廓找最像的折纸形状（OrigamiPieceFinder 移植）
 *
 * `origami piece-match <outline.json> --library <candidates.json>`：
 *   outline.json     = 轮廓多边形：`[[x,y],[x,y],...]` 或 `{ "points": [...] }`
 *   candidates.json  = 候选：`[{ id, data }, ...]`（OrigamiPieceFinder db 的 `v x y` / `n i j k` 文本）
 *                      或 `[{ id, vertices, faces }, ...]`
 *
 * 输出：top-N（按相似度排序；score 越小越像 —— XOR/union 的栅格近似值，0 = 完全重合）。
 *
 * 来源：OrigamiPieceFinder 1.0（作者 2026-12-26 授权可自由使用）→ 见 src/utils/piece-match.js
 */

'use strict';

const fs = require('fs');
const path = require('path');

const { rankCandidates, DEFAULTS } = require('../utils/piece-match');

function readJson(file) {
  const full = path.resolve(file);
  if (!fs.existsSync(full)) throw new Error(`file not found: ${file}`);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function outlinePoints(v) {
  if (Array.isArray(v)) return v;
  if (v && Array.isArray(v.points)) return v.points;
  throw new Error('outline json must be [[x,y],...] or {points:[...]}');
}

function registerPieceMatchCommand(program) {
  program
    .command('piece-match <outline>')
    .description('Match an outline against origami piece shapes (OrigamiPieceFinder port)')
    .option('--library <file>', 'candidates JSON: [{id, data}|{id, vertices, faces}]')
    .option('--top <n>', 'top N results (default 20)', (v) => Number(v))
    .option('--angle-step <deg>', 'rotation step (default 10)', (v) => Number(v))
    .option('--grid <n>', 'raster grid size (default 64)', (v) => Number(v))
    .option('--json', 'machine-readable output')
    .action((outlineFile, options) => {
      try {
        const outline = outlinePoints(readJson(outlineFile));
        const libFile = options.library;
        if (!libFile) throw new Error('--library <file> is required');
        const library = readJson(libFile);
        if (!Array.isArray(library)) throw new Error('library must be a JSON array');

        const opts = {
          top: options.top || DEFAULTS.top,
          stepDeg: options.angleStep || DEFAULTS.stepDeg,
          grid: options.grid || DEFAULTS.grid,
        };
        const rows = rankCandidates(outline, library, opts);

        if (options.json) {
          console.log(JSON.stringify({ outline: path.resolve(outlineFile), library: path.resolve(libFile), options: opts, count: rows.length, results: rows }, null, 2));
        } else {
          console.log('🔎 piece-match — outline → 最像的折纸形状（OrigamiPieceFinder 移植）');
          console.log(`   outline: ${path.resolve(outlineFile)}   candidates: ${library.length}`);
          for (const r of rows) {
            console.log(`   #${String(rows.indexOf(r) + 1).padStart(2)}  id=${r.id}  score=${r.score.toFixed(4)}  angle=${r.angle}°`);
          }
          if (!rows.length) console.log('   (no candidates)');
        }
      } catch (e) {
        console.error(`❌ ${e.message}`);
        process.exit(1);
      }
    });
}

module.exports = { registerPieceMatchCommand };
