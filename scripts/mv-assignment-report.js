#!/usr/bin/env node
/**
 * M/V 赋值求解器效果报告（数字判据用）
 *
 * 对每个样本：
 *   before   = 用原文件/生成器自带的 M/V，跑 FoldAnalyzer 的 Maekawa / Kawasaki
 *   after    = 用 src/boxpleat/assignment.js 求解出的 M/V，再跑 FoldAnalyzer
 *   survivor = before 图，但把**求解器实际判为 'U'/'F'/'B' 的边**置成同样的值，
 *              其余边保留 before 原始 M/V，再跑 FoldAnalyzer ——
 *              这是"只剩活下来的顶点"的求解前基线（检查集与 after 完全一致）
 *
 *   真修复   = survivor 的违规数（活下来的顶点里，求解前的违规 → 求解后归零）
 *   随分母退出消失 = before 违规 − survivor 违规（违规落在被放松的顶点上，
 *              求解后那些顶点不再进入检查集 → 违规"消失"但**没被修**）
 *
 * ⚠️ 口径修正（第十二轮大副复核后，第十二轮整改）：
 *   旧版的 survivor 基线把 infeasible 顶点的**所有**关联边置 'U'，比求解器**宽**：
 *   求解器只把**两端都不可行**的边留成 'U'，可行顶点 ↔ 不可行顶点之间的边照样赋 M/V，
 *   那些顶点**留在**检查集里、也**真被修好**。宽化把它们误清出 survivor 基线
 *   ⇒ 真修复被少算、随分母消失被多算。
 *   现改为**镜像求解器的边标记**（U/F/B 照抄，其余保留 before 的 M/V），
 *   并在报告里打印 survivor/after 的分母对账，两者必须相等。
 *
 * ⚠️ 三条口径（务必读，勿读成假完成）：
 *   1. after 的分母 = **仍可赋值的顶点**。infeasible 顶点（几何/度数本身不可行）
 *      不写 M/V ⇒ 边为 'U' ⇒ analyzer 排除含 'U' 边的顶点 ⇒ 分母缩小。
 *      "after = 0/N" 意为「只剩 N 个顶点可比，且它们合规」，**不是**「整图平折合规」。
 *   2. Kawasaki 是**几何**判据，赋值改不了几何 ⇒ Kawasaki 违规归零**只可能**是
 *      分母假象（几何本身破裂的顶点退出检查集），不是"修好了"。
 *   3. Maekawa 有两套口径：solver 用**经典式** |M−V|=2（只对偶价顶点），
 *      FoldAnalyzer 对**奇价**顶点用**推广式** |M−V|=1 ⇒ 奇价顶点上两者
 *      不同口径，**不构成互相独立复核**；只有偶价顶点上是同判据。
 *
 * 用法：node scripts/mv-assignment-report.js
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { FoldAnalyzer } = require(path.join(ROOT, 'src/utils/fold-analyzer.js'));
const { solveAssignment, applyAssignment } = require(path.join(ROOT, 'src/boxpleat/assignment.js'));
const {
  deepCopyPreservingSignedZero,
  neutralizeToSolverCheckSet,
} = require(path.join(ROOT, 'src/boxpleat/survivor-baseline.js'));
const RadialOrigamiGenerator = require(path.join(ROOT, 'src/radial-origami-generator.js'));

function score(fold) {
  const a = new FoldAnalyzer(fold);
  const m = a.analyzeMaekawa(5);
  const k = a.strictKawasaki(5);
  return {
    maekawaChecked: m.totalChecked,
    maekawaBad: m.outOfTolerance,
    kawasakiChecked: k.totalChecked,
    kawasakiBad: k.outOfTolerance,
  };
}

/**
 * 深拷贝 / 基线构造已抽到 src/boxpleat/survivor-baseline.js（供 jest 回归锁定）：
 *   deepCopyPreservingSignedZero —— 保 -0（JSON round-trip 会把 -0 变成 0）
 *   neutralizeToSolverCheckSet  —— 镜像求解器边标记的求解前基线（口径 B）
 */

function run(name, fold) {
  const before = score(fold);
  const res = solveAssignment(fold);
  const after = score(applyAssignment(fold, res));
  const droppedVerts = res.infeasibleVertices.map((v) => v.vertex);
  const survivor = score(neutralizeToSolverCheckSet(fold, res.assignments));

  // 对账：survivor 基线的检查集必须与 after 逐顶点一致（否则口径不成立）
  const denomMatch =
    survivor.maekawaChecked === after.maekawaChecked &&
    survivor.kawasakiChecked === after.kawasakiChecked;

  const fixedMaekawa = Math.max(0, survivor.maekawaBad - after.maekawaBad);
  const goneMaekawa = before.maekawaBad - survivor.maekawaBad; // 随分母退出而"消失"
  const fixedKawasaki = Math.max(0, survivor.kawasakiBad - after.kawasakiBad);
  const goneKawasaki = before.kawasakiBad - survivor.kawasakiBad;

  const graphVerdict = (res.infeasibleVertices.length === 0 &&
    after.maekawaBad === 0 && after.kawasakiBad === 0 &&
    after.maekawaChecked === before.maekawaChecked) ? 'PASS' : 'FAIL';

  const row = {
    name,
    V: fold.vertices_coords.length,
    E: fold.edges_vertices.length,
    feasible: res.feasible,
    reason: res.reason,
    before,
    after,
    survivor,
    denomMatch,
    dropped: droppedVerts.length,
    fixedMaekawa,
    goneMaekawa,
    fixedKawasaki,
    goneKawasaki,
    assigned: res.stats.edgesAssigned,
    selfCheckFail: res.selfCheck.filter((s) => !s.maekawaOK).length,
    graphVerdict,
    reasons: [...new Set(res.infeasibleVertices.map((v) => v.reason))],
  };
  console.log(
    `| ${name} | ${row.V}/${row.E} | ${before.maekawaBad}/${before.maekawaChecked} | ` +
    `${before.kawasakiBad}/${before.kawasakiChecked} | ${row.feasible ? 'ok' : res.reason} | ` +
    `${after.maekawaBad}/${after.maekawaChecked} | ${after.kawasakiBad}/${after.kawasakiChecked} | ` +
    `${row.dropped} | ${row.fixedMaekawa} | ${row.goneMaekawa} | ${row.goneKawasaki} | ` +
    `${row.assigned}/${row.E} | ${row.graphVerdict} | ${row.denomMatch ? 'ok' : 'MISMATCH'} |`
  );
  return row;
}

console.log('| sample | V/E | Maekawa before bad/checked | Kawasaki before bad/checked | solve | Maekawa after bad/checked | Kawasaki after bad/checked | dropped V | Maekawa 真修复 | Maekawa 随分母消失 | Kawasaki 随分母消失 | assigned/E | 局部必要条件结论 | 分母对账 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');

const rows = [];

const crane = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/sample-crane.fold'), 'utf8'));
rows.push(run('sample-crane', crane));

const gen = new RadialOrigamiGenerator();
const cases = [
  ['radialStar10', () => gen.generateRadialStar({ arms: 10, layers: 3 })],
  ['radialStar8', () => gen.generateRadialStar({ arms: 8, layers: 3 })],
  ['urchin10', () => gen.generateUrchin({ arms: 10 })],
  ['snowflake6', () => gen.generateSnowflake({ arms: 6 })],
  ['simpleCrane', () => gen.generateSimpleCrane()],
  ['rings8', () => gen.generateRings8({ arms: 8, rings: 5 })],
];
for (const [name, fn] of cases) {
  try {
    rows.push(run(name, fn()));
  } catch (e) {
    console.log(`| ${name} | ERROR ${e.message} | | | | | | | | | | | | |`);
  }
}

const sum = (arr, f) => arr.reduce((a, b) => a + f(b), 0);
const beforeM = sum(rows, (r) => r.before.maekawaBad);
const fixedM = sum(rows, (r) => r.fixedMaekawa);
const goneM = sum(rows, (r) => r.goneMaekawa);
const beforeK = sum(rows, (r) => r.before.kawasakiBad);
const fixedK = sum(rows, (r) => r.fixedKawasaki);
const goneK = sum(rows, (r) => r.goneKawasaki);
const beforeDen = sum(rows, (r) => r.before.maekawaChecked);
const afterDen = sum(rows, (r) => r.after.maekawaChecked);
const droppedTotal = sum(rows, (r) => r.dropped);

console.log('\n=== summary ===');
console.log(`samples=${rows.length} 求解器判定 fully-feasible=${rows.filter((r) => r.feasible).length}` +
  ` 几何/度数不可行=${rows.filter((r) => !r.feasible).length}`);
console.log(`Maekawa: before 违规 ${beforeM} → after 违规 ${sum(rows, (r) => r.after.maekawaBad)}` +
  `（= 真修复 ${fixedM} + 随分母退出消失 ${goneM}）`);
console.log(`Maekawa 检查分母: before ${beforeDen} → after ${afterDen}（退出 ${droppedTotal} 个顶点）`);
console.log(`Kawasaki: before 违规 ${beforeK} → after 违规 ${sum(rows, (r) => r.after.kawasakiBad)}` +
  `（= 真修复 ${fixedK} + 随分母退出消失 ${goneK}；几何判据，赋值改不了几何 ⇒ 真修复必为 0）`);
console.log(`求解器自检失败=${sum(rows, (r) => r.selfCheckFail)}`);
const denomMismatch = rows.filter((r) => !r.denomMatch);
console.log(`survivor/after 分母对账：${rows.length - denomMismatch.length}/${rows.length} 一致` +
  (denomMismatch.length ? `（不一致：${denomMismatch.map((r) => r.name).join(', ')}）` : ''));
console.log(`局部必要条件结论（≠ 可平折）：${rows.filter((r) => r.graphVerdict === 'PASS').length}/${rows.length} PASS` +
  `（判定式：infeasible 顶点 = 0 且 after 违规 = 0 且 after 分母 = before 分母）`);
console.log(`**本批（${rows.length} 样本）局部必要条件结论 = 不通过**：不可行顶点 ${droppedTotal} > 0，` +
  `且 after 分母 ${afterDen} < before 分母 ${beforeDen} ⇒ 「Maekawa before ${beforeM} → after 0」` +
  `在整图层面**不成立**（只对活下来的 ${afterDen} 个顶点成立）。` +
  `（此判定式只覆盖局部必要条件 Maekawa/Kawasaki/BLB/T 型，**不等于**可平折。）`);
console.log(`不可行顶点按原因：`);
for (const r of rows) {
  if (r.dropped > 0) console.log(`  - ${r.name}: ${r.dropped} 个顶点（${r.reasons.join('; ')}）`);
}
console.log('\n=== caveat（读结论前必读）===');
console.log(`- after 分母 ${beforeDen} → ${afterDen}：${droppedTotal} 个顶点因不可行被放松，退出检查集。`);
console.log(`- "Maekawa before ${beforeM} → after 0" 拆开是：真修复 ${fixedM} + 随分母退出消失 ${goneM}。`);
console.log(`  被"消失"的那 ${goneM} 个违规**没有被修**，它们只是不再被统计。`);
console.log(`- Kawasaki before ${beforeK} → after 0 全部来自"随分母退出消失"（${goneK}），几何本身未改。`);
console.log('- 本报告只覆盖**局部必要条件**（Maekawa / Kawasaki / BLB / T 型），');
console.log('  **不验证全局平折**（面重叠 / 层序 / 刚体运动可行性）。');
console.log('- solver 用经典式 |M−V|=2，analyzer 对奇价顶点用推广式 |M−V|=1 ⇒ 奇价顶点上');
console.log('  两者不是同一判据，不构成互相独立复核（只有偶价顶点上同判据）。');
