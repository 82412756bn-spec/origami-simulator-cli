/**
 * layer-order Command — DEFOX flat-folder 求面层顺序 faceOrders
 *
 * `origami layer-order <file.fold>` 会：
 *   1. 用 src/solver/defox（DEFOX/step-folder 的 flat-folder 核心，vendored MIT）求 faceOrders
 *   2. 有 faces_vertices 时把 face id 映射回**输入的面号**（DEFOX 内部按面积排序会打乱）
 *   3. 可选 `--out` 写回 FOLD（fold.faceOrders = [[f, g, ±1], ...]）
 *
 * 前置条件：折痕图几何合法（Kawasaki 成立）、M/V 已赋好（先跑 `origami solve-mv`）。
 * 不满足时 DEFOX 会在 presolve 阶段报 assign_error（打印约束类型与涉及的面）。
 *
 * 退出码：
 *   0 = 找到至少一个有效层序
 *   1 = 无法求解（import / cell / presolve / solve 各阶段失败）
 */

'use strict';

const fs = require('fs');
const path = require('path');

const { runWithFold } = require('./fold-helpers');
const { computeFaceOrders } = require('../solver/defox');

function registerLayerOrderCommand(program) {
  program
    .command('layer-order <file>')
    .description('Solve face layer order (faceOrders) for a crease pattern via DEFOX flat-folder')
    .option('--json', 'Output machine-readable JSON')
    .option('--out <file>', 'Write .fold with faceOrders')
    .option('--limit <n>', 'Max solutions per component (default: all)', (v) => Number(v))
    .option('--side <sign>', 'DEFOX side (+/-)', '+')
    .action((file, options) => {
      runWithFold(file, options, (analyzer, fullPath, foldData) => {
        const side = String(options.side || '+') !== '-';
        const limit = options.limit === undefined ? Infinity : options.limit;

        const r = computeFaceOrders(foldData, { side, limit });

        if (options.out && r.ok) {
          const outPath = path.resolve(options.out);
          fs.writeFileSync(outPath, JSON.stringify({ ...foldData, faceOrders: r.faceOrders }, null, 2));
          r.out = outPath;
        }

        if (options.json) {
          console.log(JSON.stringify({ file: fullPath, ...r }, null, 2));
        } else {
          console.log('📚 face layer order (DEFOX flat-folder)');
          console.log(`   File: ${fullPath}`);
          if (!r.ok) {
            console.log(`   ❌ ${r.stage}: ${r.error}${r.constraint ? ` (${r.constraint})` : ''}`);
            if (r.faces) console.log(`      faces: ${JSON.stringify(r.faces)}`);
            if (r.detail) console.log(`      ${r.detail}`);
          } else {
            console.log(`   faces: ${r.facesUsed}   faceOrders: ${r.faceOrders.length}   solutions: ${r.numSolutions}`);
            for (const [f, g, s] of r.faceOrders.slice(0, 10)) {
              console.log(`      ${f} ${s === 1 ? 'above' : (s === -1 ? 'below' : '?')} ${g}`);
            }
            if (r.faceOrders.length > 10) console.log(`      … (${r.faceOrders.length - 10} more)`);
            if (r.faceMap) console.log(`   face id remapped to input faces_vertices (unmapped: ${r.unmapped})`);
          }
          if (options.out && r.ok) console.log(`   Written: ${path.resolve(options.out)}`);
        }

        if (!r.ok) process.exit(1);
      });
    });
}

module.exports = { registerLayerOrderCommand };
