/**
 * layer-order Command — DEFOX flat-folder 求面层顺序 faceOrders
 *
 * `origami layer-order <file.fold>` 会：
 *   1. 用 src/solver/defox（DEFOX/step-folder 的 flat-folder 核心，vendored MIT）求 faceOrders
 *   2. 有 faces_vertices 时把 face id 映射回**输入的面号**（DEFOX 内部按面积排序会打乱）
 *   3. 可选 `--out` 写回 FOLD（fold.faceOrders = [[f, g, ±1], ...]）
 *
 * 变体：
 *   --from-fo <json>  ：不用 EA 定初始序，而是给一份**部分** faceOrders（JSON 数组/文件）→ CSP 补全
 *   --verify  <json>  ：用 CSP 校验给定的 faceOrders 是否与约束一致（矛盾 → exit 1）
 *
 * 前置条件：折痕图几何合法（Kawasaki 成立）、M/V 已赋好（先跑 `origami solve-mv`）。
 * 不满足时 DEFOX 会在 presolve 阶段报 assign_error（打印约束类型与涉及的面）。
 *
 * 退出码：
 *   0 = 有解 / 校验一致
 *   1 = 无法求解（import / cell / presolve / solve 各阶段失败）或校验不一致
 */

'use strict';

const fs = require('fs');
const path = require('path');

const { runWithFold } = require('./fold-helpers');
const { computeFaceOrders, inferFaceOrders, dropFacetEdges } = require('../solver/defox');
const { findFlatFoldableAssignment } = require('../solver/global-flatfold');
const { normalizeFaces } = require('../utils/normalize-faces');

/** 解析 faceOrders 参数：直接 JSON 串 / JSON 文件路径 / 带 faceOrders 的 .fold */
function parseFOArg(arg) {
  let v;
  try { v = JSON.parse(arg); } catch (_) { /* not inline JSON */ }
  if (v === undefined) {
    if (!fs.existsSync(arg)) throw new Error(`cannot parse faceOrders (not JSON, not a file): ${String(arg).slice(0, 60)}`);
    v = JSON.parse(fs.readFileSync(arg, 'utf8'));
  }
  if (Array.isArray(v)) return v;
  if (v && Array.isArray(v.faceOrders)) return v.faceOrders;   // .fold 文件：取其中的 faceOrders
  throw new Error('faceOrders JSON must be an array [[f,g,s],...] or a .fold with faceOrders');
}

function registerLayerOrderCommand(program) {
  program
    .command('layer-order <file>')
    .description('Solve face layer order (faceOrders) for a crease pattern via DEFOX flat-folder')
    .option('--json', 'Output machine-readable JSON')
    .option('--out <file>', 'Write .fold with faceOrders')
    .option('--limit <n>', 'Max solutions per component (default: 1; use a big number to enumerate all)', (v) => Number(v))
    .option('--side <sign>', 'DEFOX side (+/-)', '+')
    .option('--from-fo <json>', 'Infer faceOrders from a partial faceOrders JSON (array or file path)')
    .option('--verify <json>', 'Verify a faceOrders JSON against the CSP (conflict → exit 1)')
    .option('--search', 'when layer-order fails, search alternative M/V assignments (global flat-foldability)')
    .option('--search-limit <n>', 'max consistent assignments to try with --search (default 200)', (v) => Number(v))
    .option('--search-time <sec>', 'time budget for --search in seconds (default 30)', (v) => Number(v))
    .option('--drop-f', 'drop F (facet) edges before solving (DEFOX does not handle F lines)')
    .option('--rebuild-faces', 'when faces are incomplete (vf-undefined): prune dangling + rebuild faces, then retry')
    .action((file, options) => {
      runWithFold(file, options, (analyzer, fullPath, foldData) => {
        const side = String(options.side || '+') !== '-';
        // 默认只取首解（limit=1）—— 枚举「全部解」在大图上会爆炸（honeycombKiri：Infinity 卡死 >260s，limit=1 只要 8.7s）
      const limit = options.limit === undefined ? 1 : options.limit;
        if (options.dropF) foldData = dropFacetEdges(foldData);

        // faces 不一致（面边不在 edges_vertices）→ 重建面（官方 SVG 转换产物常见）
        const nf = normalizeFaces(foldData);
        if (nf.changed) foldData = nf.foldData;

        let r;
        const foArg = options.verify || options.fromFo;
        if (foArg) {
          let fo;
          try { fo = parseFOArg(foArg); } catch (e) { console.error(`❌ ${e.message}`); process.exit(1); }
          r = inferFaceOrders(foldData, fo, { side, limit });
          r.mode = options.verify ? 'verify' : 'from-fo';
        } else {
          r = computeFaceOrders(foldData, { side, limit });
        }

        // --search：layer-order 失败时，在本地合法 M/V 赋值里找能过 DEFOX CSP 的那个（G-SOLVER-GLOBAL）
        let searchedFold = null;

        // --rebuild-faces：faces 不完整（vf-undefined 等）→ 剪悬挂点 + 重建面再试
        if (!r.ok && options.rebuildFaces) {
          const { rebuildFaces } = require('../utils/rebuild-faces');
          const f2 = rebuildFaces(foldData);
          const r2 = computeFaceOrders(f2, { side, limit });
          if (r2.ok) {
            searchedFold = f2;
            r = { ...r2, rebuiltFaces: true };
          } else {
            r = { ...r, rebuiltFacesTried: true, rebuiltStage: /** @type {any} */ (r2).stage, rebuiltError: /** @type {any} */ (r2).error };
          }
        }

        // 自动修复链（v2.158.0，官方 25 例基线）：
        //   vf-undefined → rebuildFaces（剪悬挂点+重建面）→ 仍不行且有 F 线 → dropFacetEdges 再试
        //   只对 vf-undefined 触发（不改其它失败路径）
        if (!r.ok && !options.rebuildFaces && /** @type {any} */ (r).error === 'vf-undefined') {
          const { rebuildFaces: rebuildFacesAuto } = require('../utils/rebuild-faces');
          const f2 = rebuildFacesAuto(foldData);
          const r2 = computeFaceOrders(f2, { side, limit });
          if (r2.ok) {
            searchedFold = f2;
            r = { ...r2, rebuiltFaces: true, autoRepaired: 'rebuild' };
          } else if ((foldData.edges_assignment || []).includes('F')) {
            const f3 = dropFacetEdges(f2);
            const r3 = computeFaceOrders(f3, { side, limit });
            if (r3.ok) {
              searchedFold = f3;
              r = { ...r3, rebuiltFaces: true, autoRepaired: 'rebuild+dropF' };
            }
          }
        }

        if (!r.ok && options.search) {
          const s = findFlatFoldableAssignment(foldData, { limitSolutions: options.searchLimit || 200,
            timeLimitMs: (options.searchTime !== undefined ? Number(options.searchTime) : 30) * 1000 });
          if (s.ok) {
            searchedFold = s.foldData;
            r = { ok: true, faceOrders: s.faceOrders, numSolutions: 'search', searched: true, tried: s.tried };
          } else {
            r = { ...r, search: { tried: s.tried, reason: /** @type {any} */ (s).reason } };
          }
        }

        if (options.out && r.ok) {
          const outPath = path.resolve(options.out);
          fs.writeFileSync(outPath, JSON.stringify(searchedFold || { ...foldData, faceOrders: r.faceOrders }, null, 2));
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
            if (r.mode === 'verify') console.log('   verify: given faceOrders consistent with the CSP');
            if (r.searched) console.log(`   searched: tried ${r.tried} consistent M/V assignment(s) → found`);
            console.log(`   faces: ${r.facesUsed === undefined ? '?' : r.facesUsed}   faceOrders: ${r.faceOrders.length}   solutions: ${r.numSolutions}`);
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
