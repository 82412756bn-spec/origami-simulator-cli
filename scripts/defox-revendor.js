#!/usr/bin/env node
/**
 * defox-revendor — 从上游 defox 源码重转 `src/solver/defox/` 的 9 个 vendored 文件
 *
 * 当初是手工 ESM→CJS 机械转换；上游更新时跑这个脚本重转（可重放）。
 *
 *   node scripts/defox-revendor.js                 # 只对比（dry-run），列出不同
 *   node scripts/defox-revendor.js --write         # 写回
 *   node scripts/defox-revendor.js --src <dir>     # 上游目录（默认 ~/文档/defox-source/src/flatfolder）
 *
 * 转换规则（与当初一致）：
 *   import { X } from "./y.js";   → const { X } = require('./y.js');
 *   export const X = ...          → const X = ...          + 末尾 module.exports = { X };
 *   export class X { ... }        → class X { ... }        + 末尾 module.exports = { X };
 *   文件头：`// @ts-nocheck` + `// vendored …`（MIT © 2022 Jason S. Ku）
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DST = path.join(ROOT, 'src/solver/defox');
const FILES = ['math.js', 'note.js', 'constraints.js', 'avl.js', 'parallel.js', 'solver.js', 'conversion.js', 'svg.js', 'io.js'];

const argv = process.argv.slice(2);
const write = argv.includes('--write');
const si = argv.indexOf('--src');
const SRC = si >= 0 ? argv[si + 1] : path.join(os.homedir(), '文档', 'defox-source', 'src', 'flatfolder');

/**
 * 本地补丁（vendor 之后改的，重转时必须重新打上）：
 *   1. DEFOX_DEBUG_T —— L_eps_2_V_EV_EL 的 T.length != 0 分支倒出残留段（诊断用，env 开关）
 *   2. V_FV_2_VV 的 visited guard —— malformed faces → prev/next 图成环 → 无限 push（v2.149.0）
 */
const LOCAL_PATCHES = {
  'conversion.js': [
    [
      '            if (Math.abs(dj) < eps) {               // so can order locally\n                const pi = SV[si][1];\n                if ((pi != undefined) && on_line(pi, sj)) { return 0; }\n                return (SA[sj] - SA[si] > 0) ? 1 : -1;\n            }',
      '            if (Math.abs(dj) < eps) {               // so can order locally\n                if (si === sj) { return 0; }\n                const pi = SV[si][1];\n                if ((pi != null) && on_line(pi, sj)) { return 0; }\n                return (SA[sj] - SA[si] > 0) ? 1 : -1;\n            }',
    ],

    [
      '        if (T.length != 0) { return [[], [], []]; }',
      [
        '        if (T.length != 0) {',
        '            if (process.env.DEFOX_DEBUG_T) {',
        '                const left = [];',
        '                while (T.length > 0) {',
        '                    const si = T.remove_next(0);',
        '                    if (si == undefined) { break; }',
        '                    const ep = SV[si];',
        '                    left.push({ si, ep, SA: SA[si], SL: SL[si],',
        '                        v0: (ep && ep[0] != undefined) ? V[ep[0]] : null,',
        '                        v1: (ep && ep[1] != undefined) ? V[ep[1]] : null });',
        '                }',
        "                console.error('[DEFOX_DEBUG_T] leftover ' + left.length + ' ' + JSON.stringify(left.slice(0, 20)));",
        '            }',
        '            return [[], [], []];',
        '        }',
      ].join('\n'),
    ],
    [
      '                while ((v_ != undefined) && (v_ != v0)) {\n                    [v, v_] = [v_, prev[i].get(v_)];\n                }',
      [
        '                // 防死循环（本地补丁）：malformed faces（朝向不一致）会让 prev 图成环 → 无限 push',
        '                const seenPrev = new Set([v]);',
        '                while ((v_ != undefined) && (v_ != v0) && !seenPrev.has(v_)) {',
        '                    seenPrev.add(v_);',
        '                    [v, v_] = [v_, prev[i].get(v_)];',
        '                }',
      ].join('\n'),
    ],
    [
      '            while ((v != undefined) && (v != start)) {\n                Adj.push(v);\n                v = next[i].get(v);\n            }',
      [
        '            const seenWalk = new Set([start]);',
        '            while ((v != undefined) && (v != start) && !seenWalk.has(v)) {',
        '                seenWalk.add(v);',
        '                Adj.push(v);',
        '                v = next[i].get(v);',
        '            }',
      ].join('\n'),
    ],
  ],
};

function applyLocalPatches(name, text) {
  const patches = LOCAL_PATCHES[name];
  if (!patches) return text;
  let out = text;
  for (const [findStr, replStr] of patches) {
    if (!out.includes(findStr)) {
      throw new Error(`local patch anchor not found in ${name}: ${JSON.stringify(findStr.slice(0, 60))}`);
    }
    out = out.split(findStr).join(replStr);
  }
  return out;
}

function convert(name, raw) {
  let s = raw;
  s = s.replace(/^import \{ (\w+) \} from "\.\/([a-z0-9]+)\.js";/gm,
    (m, sym, file) => `const { ${sym} } = require('./${file}.js');`);

  const constExports = [];
  s = s.replace(/^export const (\w+) = /gm, (m, sym) => { constExports.push(sym); return `const ${sym} = `; });

  const classExports = [];
  s = s.replace(/^export class (\w+) \{/gm, (m, sym) => { classExports.push(sym); return `class ${sym} {`; });

  const ex = [...constExports, ...classExports];
  if (ex.length !== 1) throw new Error(`${name}: unexpected export count ${JSON.stringify(ex)}`);
  if (/^export /m.test(s)) throw new Error(`${name}: leftover export`);
  if (/^import /m.test(s)) throw new Error(`${name}: leftover import`);

  const header = `// @ts-nocheck\n`
    + `// vendored from defox (step-folder) src/flatfolder/${name} — MIT, (c) 2022 Jason S. Ku\n`
    + `// ESM -> CJS mechanical conversion (import/export only; no logic change).\n`;
  return header + s + `\nmodule.exports = { ${ex[0]} };\n`;
}

function main() {
  if (!fs.existsSync(SRC)) {
    console.error(`❌ upstream dir not found: ${SRC}`);
    console.error('   用 --src <dir> 指定 defox 的 src/flatfolder 目录');
    process.exit(1);
  }
  let same = 0, diff = 0, missing = 0;
  for (const f of FILES) {
    const sp = path.join(SRC, f), dp = path.join(DST, f);
    if (!fs.existsSync(sp)) { console.log('MISSING upstream', f); missing++; continue; }
    const out = applyLocalPatches(f, convert(f, fs.readFileSync(sp, 'utf8')));
    const cur = fs.existsSync(dp) ? fs.readFileSync(dp, 'utf8') : null;
    if (cur === out) { same++; console.log('same   ', f); continue; }
    diff++;
    console.log(cur === null ? 'NEW    ' : 'DIFF   ', f, cur ? `(cur ${cur.length} B → ${out.length} B)` : `(${out.length} B)`);
    if (write) fs.writeFileSync(dp, out);
  }
  console.log(`\nsame ${same} · diff ${diff} · missing ${missing}${write ? ' · written' : ' · (dry-run, add --write to apply)'}`);
  if (!write && diff) process.exitCode = 2;   // CI 可用来报警
}

main();
