#!/usr/bin/env node
/**
 * doc-check — 文档同步检查（工程化，无外部依赖）
 *
 * 出口统一规则：现状只写在 docs/STATUS.md；本脚本校验它与磁盘一致。
 *
 * 检查项：
 *   1. docs/STATUS.md「关键数字」表的 version  == package.json.version
 *   2. 同表 commands == `origami --help` 的顶层命令数
 *   3. 同表 srcFiles / srcLines == src/**\/*.js 实测
 *   4. docs/INDEX.md 里 markdown 链接的目标文件都存在
 *   5. 活跃文档（非历史快照）里不得残留 "N suites / M tests" 类会过期的数字
 *   6. README.md 必须链到 docs/STATUS.md
 *   7. 孤儿文档：docs/**\/*.md（除 INDEX.md）必须被 docs/INDEX.md 提到
 *   8. docs/research/*.md 必须有 frontmatter（date / source）
 *   9. docs/GOALS.md 存在；G-* 行的 status ∈ {done, partial, todo}
 *  10. docs/INDEX.md 里的外部路径存在性（仅 warn）
 *
 * 用法：node scripts/doc-check.js   （exit 0 通过 / 1 失败）
 */

'use strict';

const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const STATUS = path.join(ROOT, 'docs/STATUS.md');
const INDEX = path.join(ROOT, 'docs/INDEX.md');
const README = path.join(ROOT, 'README.md');

const errors = [];
const notes = [];

function fail(msg) { errors.push(msg); }

function readStatusTable() {
  const src = fs.readFileSync(STATUS, 'utf8');
  const out = {};
  for (const line of src.split('\n')) {
    const m = line.match(/^\|\s*([A-Za-z][A-Za-z0-9]*)\s*\|\s*([^|]+?)\s*\|\s*$/);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

function countCommands() {
  // 顶层命令 = --help 里 Commands: 段下、两空格缩进的命令行首词
  const out = cp.execFileSync(process.execPath, [path.join(ROOT, 'src/index.js'), '--help'], { encoding: 'utf8' });
  const lines = out.split('\n');
  let inCmds = false;
  const cmds = [];
  for (const ln of lines) {
    if (/^Commands:/.test(ln)) { inCmds = true; continue; }
    if (!inCmds) continue;
    const m = ln.match(/^  ([a-zA-Z][\w-]*)/);
    if (m) cmds.push(m[1]);
  }
  return cmds;
}

function walkSrc() {
  let files = 0, lines = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.js')) { files++; lines += fs.readFileSync(p, 'utf8').split('\n').length; }
    }
  })(path.join(ROOT, 'src'));
  return { files, lines };
}

function checkIndexLinks() {
  const src = fs.readFileSync(INDEX, 'utf8');
  const links = [...src.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  for (const l of links) {
    if (/^https?:/.test(l) || l.startsWith('#')) continue;
    const target = path.resolve(path.dirname(INDEX), l);
    if (!fs.existsSync(target)) fail(`docs/INDEX.md link broken: ${l}`);
  }
  notes.push(`docs/INDEX.md links checked: ${links.length}`);
}

function checkStaleNumbers() {
  const files = ['README.md', ...fs.readdirSync(path.join(ROOT, 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`)];
  for (const rel of files) {
    if (rel === 'docs/STATUS.md' || rel === 'CHANGELOG.md' || rel === 'docs/BOXPLEAT-PORT-PLAN.md') continue;
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    if (src.includes('历史快照')) continue;               // 已标注历史，跳过
    const m = src.match(/\b\d+\s*suites\b|\b\d+\s*tests\b/i);
    if (m) fail(`${rel} 残留过期数字 "${m[0]}"（数字只写在 docs/STATUS.md）`);
  }
}

function listMd(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listMd(p));
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out;
}

/** 7. 孤儿文档：docs/**\/*.md（除 INDEX）必须被 docs/INDEX.md 提到 */
function checkOrphans() {
  const indexSrc = fs.readFileSync(INDEX, 'utf8');
  const files = listMd(path.join(ROOT, 'docs'));
  for (const f of files) {
    const rel = path.relative(ROOT, f);
    if (rel === 'docs/INDEX.md') continue;
    const base = path.basename(f);
    if (!indexSrc.includes(base)) fail(`孤儿文档（INDEX.md 未登记）: ${rel}`);
  }
  notes.push(`docs orphan check: ${files.length} md`);
}

/** 8. docs/research/*.md 必须有 frontmatter（date / source） */
function checkResearchFrontmatter() {
  const dir = path.join(ROOT, 'docs/research');
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md');
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = src.match(/^---\n([\s\S]*?)\n---/);
    if (!m) { fail(`docs/research/${f} 缺 frontmatter（--- date/source ---）`); continue; }
    if (!/^date:/m.test(m[1])) fail(`docs/research/${f} frontmatter 缺 date`);
    if (!/^source:/m.test(m[1])) fail(`docs/research/${f} frontmatter 缺 source`);
  }
  notes.push(`docs/research frontmatter checked: ${files.length}`);
}

/** 9. docs/GOALS.md 存在；G-* 行的 status ∈ {done, partial, todo} */
function checkGoals() {
  const p = path.join(ROOT, 'docs/GOALS.md');
  if (!fs.existsSync(p)) { fail('missing docs/GOALS.md'); return; }
  const src = fs.readFileSync(p, 'utf8');
  const allowed = new Set(['done', 'partial', 'todo']);
  let n = 0;
  for (const line of src.split('\n')) {
    if (!/^\|\s*\*\*G-/.test(line)) continue;
    n++;
    const cells = line.split('|').map((s) => s.trim());
    const status = cells[cells.length - 2];
    if (!allowed.has(status)) fail(`GOALS G-* status 非法 "${status}"（应为 done|partial|todo）`);
  }
  if (n === 0) fail('GOALS.md 没找到 G-* 行');
  notes.push(`GOALS G-* rows checked: ${n}`);
}

/** 10. INDEX.md 里的外部路径存在性（warn only，/tmp 等易失） */
function checkExternalPaths() {
  const src = fs.readFileSync(INDEX, 'utf8');
  const seen = new Set();
  for (const m of src.matchAll(/`((?:~\/|\/tmp\/|\/home\/)[^`]+)`/g)) {
    const p = m[1];
    if (/[\{…*?]/.test(p)) continue; // 占位/通配 → 跳过
    if (seen.has(p)) continue;
    seen.add(p);
    const abs = p.startsWith('~/') ? path.join(process.env.HOME || '', p.slice(2)) : p;
    if (!fs.existsSync(abs)) notes.push(`warn 外部路径不存在: ${p}`);
  }
}

function main() {
  if (!fs.existsSync(STATUS)) { console.error('❌ missing docs/STATUS.md'); process.exit(1); }
  const t = readStatusTable();
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

  if (t.version !== pkg.version) fail(`STATUS version=${t.version} ≠ package.json ${pkg.version}`);

  const cmds = countCommands();
  if (String(cmds.length) !== String(t.commands)) {
    fail(`STATUS commands=${t.commands} ≠ --help ${cmds.length}`);
  }

  const { files, lines } = walkSrc();
  if (String(files) !== String(t.srcFiles)) fail(`STATUS srcFiles=${t.srcFiles} ≠ disk ${files}`);
  if (String(lines) !== String(t.srcLines)) fail(`STATUS srcLines=${t.srcLines} ≠ disk ${lines}`);

  checkIndexLinks();
  checkStaleNumbers();
  checkOrphans();
  checkResearchFrontmatter();
  checkGoals();
  checkExternalPaths();

  if (!fs.readFileSync(README, 'utf8').includes('docs/STATUS.md')) {
    fail('README.md 没有链到 docs/STATUS.md');
  }

  if (!t.unitSuites || !t.unitTests) notes.push('STATUS 缺 unitSuites/unitTests');
  notes.push(`unitSuites/unitTests 是记录值，未自动重跑（跑 npm test 后手工更新）`);
  notes.push(`commands=${cmds.length} srcFiles=${files} srcLines=${lines}`);

  for (const n of notes) console.log('ℹ️ ', n);
  if (errors.length) {
    for (const e of errors) console.error('❌', e);
    console.error(`\n${errors.length} 项不一致 — 改 docs/STATUS.md 或对应文档`);
    process.exit(1);
  }
  console.log('✅ doc-check passed');
}

main();
