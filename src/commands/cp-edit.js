/**
 * cp Command — 最小 CP 编辑器（GOALS G-INPUT）
 *
 *   origami cp new [--size 1] [-o out.fold]
 *   origami cp line <file> --from x,y --to x,y [--assign M|V|B] [-o out.fold]
 *   origami cp bisector <file> --vertex n --edges a,b [--assign V] [-o out.fold]
 *   origami cp finalize <file> [-o out.fold]
 *
 * 导出的是完整 FOLD（faces_vertices 由 extractPlanarFaces 补）。
 */

'use strict';

const fs = require('fs');
const path = require('path');

const { newSquareCP, addLine, angleBisector, finalizeCP } = require('../utils/cp-editor');

function readCP(file) {
  const full = path.resolve(file);
  if (!fs.existsSync(full)) throw new Error(`file not found: ${file}`);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function writeCP(fold, out) {
  if (!out) return null;
  const p = path.resolve(out);
  fs.writeFileSync(p, JSON.stringify(fold, null, 2));
  return p;
}

function parseXY(s) {
  const [x, y] = String(s).split(',').map(Number);
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`bad coordinate "${s}" (want x,y)`);
  return [x, y];
}

function registerCpCommand(program) {
  const cp = program
    .command('cp')
    .description('CP 编辑器（G-INPUT）：画折线 → 自动 CP → 导出 .fold（new / line / bisector / finalize）');

  cp.command('new')
    .description('新建正方形 CP（4 顶点 / 4 条 B 边）')
    .option('--size <n>', '边长', (v) => Number(v), 1)
    .option('-o, --output <file>', '写 .fold')
    .option('--json', 'machine-readable output')
    .action((options) => {
      try {
        const f = finalizeCP(newSquareCP(options.size || 1));
        const out = writeCP(f, options.output);
        if (options.json) console.log(JSON.stringify({ ok: true, vertices: f.vertices_coords.length, edges: f.edges_vertices.length, faces: f.faces_vertices.length, out }, null, 2));
        else console.log(`✅ cp new — ${f.vertices_coords.length}V / ${f.edges_vertices.length}E / ${f.faces_vertices.length}F${out ? ' → ' + out : ''}`);
      } catch (e) { console.error(`❌ ${e.message}`); process.exit(1); }
    });

  cp.command('line <file>')
    .description('加一条折痕（端点吸附到已有顶点，或新建顶点）')
    .requiredOption('--from <x,y>', '起点')
    .requiredOption('--to <x,y>', '终点')
    .option('--assign <type>', 'B | M | V', 'M')
    .option('-o, --output <file>', '写 .fold')
    .option('--json', 'machine-readable output')
    .action((file, options) => {
      try {
        const [x1, y1] = parseXY(options.from);
        const [x2, y2] = parseXY(options.to);
        const r = addLine(readCP(file), x1, y1, x2, y2, options.assign || 'M');
        if (!r.ok) throw new Error(r.reason);
        const f = finalizeCP(r.cp);
        const out = writeCP(f, options.output);
        if (options.json) console.log(JSON.stringify({ ok: true, vertices: f.vertices_coords.length, edges: f.edges_vertices.length, faces: f.faces_vertices.length, out }, null, 2));
        else console.log(`✅ cp line — ${f.vertices_coords.length}V / ${f.edges_vertices.length}E / ${f.faces_vertices.length}F${out ? ' → ' + out : ''}`);
      } catch (e) { console.error(`❌ ${e.message}`); process.exit(1); }
    });

  cp.command('bisector <file>')
    .description('在顶点处按两条边做角平分线（射线与别的边求交并切边）')
    .requiredOption('--vertex <n>', '顶点下标', (v) => Number(v))
    .requiredOption('--edges <a,b>', '两条关联的边下标')
    .option('--assign <type>', 'B | M | V', 'V')
    .option('-o, --output <file>', '写 .fold')
    .option('--json', 'machine-readable output')
    .action((file, options) => {
      try {
        const [e1, e2] = String(options.edges).split(',').map(Number);
        const r = angleBisector(readCP(file), options.vertex, e1, e2, options.assign || 'V');
        if (!r.ok) throw new Error(r.reason);
        const f = finalizeCP(r.cp);
        const out = writeCP(f, options.output);
        if (options.json) console.log(JSON.stringify({ ok: true, hit: r.hit, vertices: f.vertices_coords.length, edges: f.edges_vertices.length, faces: f.faces_vertices.length, out }, null, 2));
        else console.log(`✅ cp bisector — hit ${JSON.stringify(/** @type {any} */ (r.hit).point)} → ${f.vertices_coords.length}V / ${f.edges_vertices.length}E / ${f.faces_vertices.length}F${out ? ' → ' + out : ''}`);
      } catch (e) { console.error(`❌ ${e.message}`); process.exit(1); }
    });

  cp.command('finalize <file>')
    .description('重算 T-split / 面 / 邻接表（导出完整 FOLD）')
    .option('-o, --output <file>', '写 .fold')
    .option('--json', 'machine-readable output')
    .action((file, options) => {
      try {
        const f = finalizeCP(readCP(file));
        const out = writeCP(f, options.output);
        if (options.json) console.log(JSON.stringify({ ok: true, vertices: f.vertices_coords.length, edges: f.edges_vertices.length, faces: f.faces_vertices.length, out }, null, 2));
        else console.log(`✅ cp finalize — ${f.vertices_coords.length}V / ${f.edges_vertices.length}E / ${f.faces_vertices.length}F${out ? ' → ' + out : ''}`);
      } catch (e) { console.error(`❌ ${e.message}`); process.exit(1); }
    });
}

module.exports = { registerCpCommand };
