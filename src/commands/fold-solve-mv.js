/**
 * solve-mv Command — 求解折痕图的 Mountain/Valley 赋值（v2.137.0）
 *
 * `origami solve-mv <file.fold>` 会：
 *   1. 用 src/boxpleat/assignment.js 求 M/V（Maekawa + Kawasaki + 全局一致性）
 *   2. 用 FoldAnalyzer 独立复核求解前后的 Maekawa / Kawasaki 违规数
 *   3. 可选写回 FOLD（--out）
 *
 * 退出码：
 *   0 = 全部内部顶点满足局部平折必要条件
 *   1 = 存在不可行顶点（几何不满足 Kawasaki / 度数无法满足 Maekawa）
 *   2 = 回溯超限，未收敛（罕见）
 */

'use strict';

const fs = require('fs');
const path = require('path');

const { runWithFold } = require('./fold-helpers');
const { solveAssignment, applyAssignment } = require('../boxpleat/assignment');
const { normalizeFaces } = require('../utils/normalize-faces');

function scoreWithAnalyzer(fold) {
  // 用 analyzer 的独立实现复核（analyzer 自己算角度，与求解器互不依赖）
  const { FoldAnalyzer } = require('../utils/fold-analyzer');
  const a = new FoldAnalyzer(fold);
  const m = a.analyzeMaekawa(5);
  const k = a.strictKawasaki(5);
  return {
    maekawaChecked: m.totalChecked,
    maekawaViolations: m.outOfTolerance,
    kawasakiChecked: k.totalChecked,
    kawasakiViolations: k.outOfTolerance,
  };
}

function registerSolveMvCommand(program) {
  program
    .command('solve-mv <file>')
    .description('Solve Mountain/Valley assignment for a crease pattern (Maekawa + Kawasaki + global consistency)')
    .option('--json', 'Output machine-readable JSON')
    .option('--out <file>', 'Write solved .fold file')
    .option('--strict', 'Fail if any vertex is infeasible instead of relaxing it')
    .action((file, options) => {
      runWithFold(file, options, (analyzer, fullPath, foldData) => {
        // faces 不一致（官方 SVG 转换产物常见）→ 重建面（与 pipeline / layer-order 一致）
        const nf = normalizeFaces(foldData);
        if (nf.changed) foldData = nf.foldData;
        const before = scoreWithAnalyzer(foldData);
        const result = solveAssignment(foldData, {
          relaxUnsatisfiable: !options.strict,
        });
        const solvedFold = applyAssignment(foldData, result);
        const after = scoreWithAnalyzer(solvedFold);

        if (options.out) {
          const outPath = path.resolve(options.out);
          fs.writeFileSync(outPath, JSON.stringify(solvedFold, null, 2));
        }

        if (options.json) {
          console.log(JSON.stringify({
            file: fullPath,
            feasible: result.feasible,
            reason: result.reason,
            before,
            after,
            infeasibleVertices: result.infeasibleVertices,
            stats: result.stats,
            out: options.out ? path.resolve(options.out) : null,
          }, null, 2));
        } else {
          console.log('🔀 M/V assignment solver (Maekawa + Kawasaki + global consistency)');
          console.log(`   File: ${fullPath}`);
          console.log(`   Vertices: ${result.stats.verticesTotal}   Edges: ${result.stats.edgesTotal}   Assigned: ${result.stats.edgesAssigned}`);
          console.log(`   Before  Maekawa violations: ${before.maekawaViolations}/${before.maekawaChecked}   Kawasaki violations: ${before.kawasakiViolations}/${before.kawasakiChecked}`);
          console.log(`   After   Maekawa violations: ${after.maekawaViolations}/${after.maekawaChecked}   Kawasaki violations: ${after.kawasakiViolations}/${after.kawasakiChecked}`);
          if (result.infeasibleVertices.length > 0) {
            console.log(`   ⚠️  Infeasible vertices: ${result.infeasibleVertices.length}`);
            for (const iv of result.infeasibleVertices.slice(0, 10)) {
              console.log(`      - vertex ${iv.vertex}: ${iv.reason}`);
            }
          }
          if (options.out) console.log(`   Written: ${path.resolve(options.out)}`);
          console.log(result.feasible ? '   ✅ All constrained vertices satisfy local flat-foldability conditions' : `   ❌ Not fully feasible: ${result.reason}`);
          console.log('   ℹ️  Local conditions only — global flat-foldability (face overlap / layer order) is NOT verified here.');
        }

        if (result.reason === 'search-limit') process.exit(2);
        if (!result.feasible) process.exit(1);
      });
    });
}

module.exports = { registerSolveMvCommand };
