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
    const out = convert(f, fs.readFileSync(sp, 'utf8'));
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
