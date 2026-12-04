#!/usr/bin/env node
/**
 * D5 ground truth：真纸边来源的**可判定性**
 * ===========================================
 *
 * 为什么需要（2026-11-28，大副复核 D5）
 * -------------------------------------
 * `fixArtificialBoundaryEdges` 的假设是「**内部**的 'B' 边 = 裁剪造成的人造边」。
 * 但官方语料**没有未裁剪的对照版本** → 这条假设**无法用官方语料验证**。
 *
 * 而我们的**生成器**能提供 ground truth：它们的 'B' 边由**构造**给出
 * （外轮廓 / 组装示意线 / 预折痕）→ **哪些是真纸边、哪些是人造边，我们知道**。
 *
 * 两组样本
 * --------
 * **负样本**（8 个内置生成器的产物）
 *   期望：fix 改写 **0** 条 —— 它们没有裁剪造成的 B 边，
 *   任何改写都是**误伤真纸边**。
 *
 * **正样本**（负样本的复制 + 模拟官方裁剪）
 *   做法：把若干条**内部 M/V 边**改成 'B'（这正是官方语料裁剪时的做法）
 *   期望：① 改写**恰好**这 K 条（抓到人造边）
 *         ② **不动**其余 'B' 边（不误伤真纸边）
 *
 * 前置事实（已实测）
 * ------------------
 * fix **只改标签**（B→M），**几何逐位未改**（vertices_coords / edges_vertices 的 sha256
 * 改写前后完全相同）→ 所以「几何干净」/Euler/面重叠这些**几何判据仍然独立**，
 * 只有 Maekawa 是标签依赖的。
 *
 * 用法
 * ----
 *   node scripts/d5-ground-truth.js [--json]
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const REPO = path.join(__dirname, '..');

const { normalizeCreasePattern } = require(path.join(REPO, 'src/utils/crease-pattern-normalizer'));
const { FoldAnalyzer } = require(path.join(REPO, 'src/utils/fold-analyzer'));

const GENERATORS = ['star', 'radial', 'miura', 'crane', 'tiger', 'fish', 'unit', 'modular'];

/** 跑一个内置生成器，返回其规范化产物（fix 关 = 我们自己的语义） */
function generate(name) {
  const dir = fs.mkdtempSync('/tmp/d5-gen-');
  execFileSync('node', [path.join(REPO, 'src/index.js'), 'generate', name, '--output-dir', dir],
    { cwd: REPO, stdio: 'ignore', timeout: 300000 });
  const f = path.join(dir, `${name}.fold`);
  const raw = JSON.parse(fs.readFileSync(f, 'utf8'));
  // 先按「我们自己的语义」规范化（fix 关），得到最终形态
  return normalizeCreasePattern(JSON.parse(JSON.stringify(raw)),
    { fixArtificialBoundary: false }).foldData;
}

/** 对一份图跑 fix 开/关，比较哪些边的标签被改 */
function applyFix(foldData) {
  const off = normalizeCreasePattern(JSON.parse(JSON.stringify(foldData)),
    { fixArtificialBoundary: false }).foldData;
  const on = normalizeCreasePattern(JSON.parse(JSON.stringify(foldData)),
    { fixArtificialBoundary: true }).foldData;
  const changed = [];
  for (let i = 0; i < off.edges_assignment.length; i++) {
    if (off.edges_assignment[i] !== on.edges_assignment[i]) {
      changed.push({ edge: i, from: off.edges_assignment[i], to: on.edges_assignment[i] });
    }
  }
  return { changed, off, on };
}

/** 几何是否逐位未改（fix 只改标签的证据） */
function geometryUnchanged(a, b) {
  const h = (x) => require('crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
  return h(a.vertices_coords) === h(b.vertices_coords)
    && h(a.edges_vertices) === h(b.edges_vertices);
}

function main() {
  const asJson = process.argv.includes('--json');
  const report = { negative: [], positive: [], geometryUnchanged: true };

  for (const name of GENERATORS) {
    let base;
    try { base = generate(name); } catch (e) {
      report.negative.push({ generator: name, error: String(e.message).slice(0, 120) });
      continue;
    }

    // ── ② 负样本：期望 0 改写 ──
    const neg = applyFix(base);
    report.geometryUnchanged = report.geometryUnchanged && geometryUnchanged(neg.off, neg.on);
    report.negative.push({
      generator: name,
      bEdges: base.edges_assignment.filter((a) => a === 'B').length,
      rewrites: neg.changed.length,
      expected: 0,
      ok: neg.changed.length === 0,
      rewroteEdges: neg.changed.slice(0, 5),
    });

    // ── ③ 正样本：复制 + 模拟官方裁剪（内部 M/V 边 → 'B'）──
    const n = base.edges_assignment.length;
    // 挑「内部」的边：两端点都在顶点集里、且不是外轮廓（粗略：两端都不是 degree 1 的角点）
    const deg = new Map();
    base.edges_vertices.forEach((e) => {
      for (const v of e) deg.set(v, (deg.get(v) || 0) + 1);
    });
    const candidates = [];
    for (let i = 0; i < n; i++) {
      if (base.edges_assignment[i] === 'B') continue;
      const [a, b] = base.edges_vertices[i];
      const da = deg.get(a) || 0, db = deg.get(b) || 0;
      if (da > 2 && db > 2) candidates.push(i);   // 两端都不是纸角 → 内部折痕
    }
    const K = Math.min(3, candidates.length);
    if (K === 0) {
      report.positive.push({ generator: name, skipped: '无内部折痕可裁剪' });
      continue;
    }
    const cropped = JSON.parse(JSON.stringify(base));
    const planted = candidates.slice(0, K);
    for (const i of planted) cropped.edges_assignment[i] = 'B';   // ← 模拟裁剪：内部折痕被换成 'B'
    cropped.edges_foldAngle = cropped.edges_assignment.map((a) =>
      (a === 'M' ? 180 : a === 'V' ? -180 : 0));

    const pos = applyFix(cropped);
    report.geometryUnchanged = report.geometryUnchanged && geometryUnchanged(pos.off, pos.on);
    const plantedSet = new Set(planted);
    const caught = pos.changed.filter((c) => plantedSet.has(c.edge)).length;
    const falsePositives = pos.changed.filter((c) => !plantedSet.has(c.edge)).length;
    report.positive.push({
      generator: name,
      planted: K,
      caught,
      missed: K - caught,
      falsePositives,
      ok: caught === K && falsePositives === 0,
      changedEdges: pos.changed.map((c) => c.edge),
    });
  }

  const negOk = report.negative.filter((r) => r.ok).length;
  const negTotal = report.negative.filter((r) => r.expected !== undefined).length;
  const posOk = report.positive.filter((r) => r.ok).length;
  const posTotal = report.positive.filter((r) => r.expected !== undefined || r.planted !== undefined).length;

  if (asJson) {
    console.log(JSON.stringify({
      ...report,
      summary: {
        negative: `${negOk}/${negTotal} 期望 0 改写`,
        positive: `${posOk}/${posTotal} 期望「抓到全部人造边 + 0 误伤」`,
        geometryUnchanged: report.geometryUnchanged,
      },
    }, null, 2));
    return;
  }

  console.log('═'.repeat(92));
  console.log('D5 ground truth：真纸边来源的可判定性');
  console.log('═'.repeat(92));
  console.log('\n② 负样本（8 个内置生成器的产物）—— 期望：改写 0 条');
  console.log('─'.repeat(92));
  for (const r of report.negative) {
    if (r.error) { console.log(`  ${r.generator.padEnd(10)} 错误: ${r.error}`); continue; }
    console.log(`  ${r.generator.padEnd(10)} B 边 ${String(r.bEdges).padStart(3)}  改写 ${String(r.rewrites).padStart(3)}  `
      + `${r.ok ? '✅ 未误伤真纸边' : '❌ 误伤了 ' + r.rewrites + ' 条'}`);
  }
  console.log('\n③ 正样本（复制 + 模拟官方裁剪：内部折痕 → B）—— 期望：抓到全部人造边 + 0 误伤');
  console.log('─'.repeat(92));
  for (const r of report.positive) {
    if (r.skipped) { console.log(`  ${r.generator.padEnd(10)} 跳过（${r.skipped}）`); continue; }
    console.log(`  ${r.generator.padEnd(10)} 植入 ${r.planted}  抓到 ${r.caught}  漏 ${r.missed}  `
      + `误伤 ${r.falsePositives}  ${r.ok ? '✅' : '❌'}`);
  }
  console.log('\n' + '─'.repeat(92));
  console.log(`  负样本: ${negOk}/${negTotal} 符合期望（0 改写）`);
  console.log(`  正样本: ${posOk}/${posTotal} 符合期望（抓到全部 + 0 误伤）`);
  console.log(`  几何逐位未改（fix 只改标签）: ${report.geometryUnchanged ? '✅ 是' : '❌ 否'}`);
  console.log('\n  官方语料那一侧：**只报应用后结果，不报误伤率**（无 ground truth）');
}

if (require.main === module) main();
module.exports = { generate, applyFix, geometryUnchanged };
