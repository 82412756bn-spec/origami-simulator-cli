/**
 * import Command — 把 `.svg` / `.cp` 折痕图导入成 FOLD（GOALS G-INPUT 第一步）
 *
 *   origami import <file.svg|file.cp> [-o out.fold] [--json]
 *
 * `.svg`：`generate` 写的那种（<g id="creases"> + 彩色 stroke；红=M 蓝=V 黑=B 灰=F）
 * `.cp`：ORIPA/DEFOX 文本格式（`type x1 y1 x2 y2`，type 0=U 1=B 2=M 3=V 4=F）
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { importCreaseFile } = require('../utils/crease-import');

function registerImportCommand(program) {
  program
    .command('import <file>')
    .description('Import an SVG / .cp crease pattern into FOLD (G-INPUT)')
    .option('-o, --output <file>', 'write .fold file')
    .option('--json', 'machine-readable output')
    .action((file, options) => {
      try {
        const full = path.resolve(file);
        if (!fs.existsSync(full)) throw new Error(`file not found: ${file}`);
        const text = fs.readFileSync(full, 'utf8');
        const r = importCreaseFile(full, text, {});
        if (!r.ok) throw new Error(((/** @type {any} */ (r)).errors || ['import failed']).join('; '));

        let out = null;
        if (options.output) {
          out = path.resolve(options.output);
          fs.writeFileSync(out, JSON.stringify(r.foldData, null, 2));
        }

        if (options.json) {
          console.log(JSON.stringify({ file: full, ok: true, stats: r.stats, out }, null, 2));
        } else {
          console.log('📥 import — SVG/.cp → FOLD');
          console.log(`   ${full}`);
          console.log(`   V ${/** @type {any} */ (r.stats).vertices} · E ${/** @type {any} */ (r.stats).edges} · F ${/** @type {any} */ (r.stats).faces}`);
          if (out) console.log(`   Written: ${out}`);
        }
      } catch (e) {
        console.error(`❌ ${e.message}`);
        process.exit(1);
      }
    });
}

module.exports = { registerImportCommand };
