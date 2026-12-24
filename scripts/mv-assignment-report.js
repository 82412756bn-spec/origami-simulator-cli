#!/usr/bin/env node
/**
 * M/V 赋值求解器效果报告（数字判据用）
 *
 * 对每个样本：
 *   before = 用原文件/生成器自带的 M/V，跑 FoldAnalyzer 的 Maekawa / Kawasaki
 *   after  = 用 src/boxpleat/assignment.js 求解出的 M/V，再跑 FoldAnalyzer
 *
 * 两边独立实现（求解器自己算角度，analyzer 自己算角度），
 * 所以 after 一栏是真正的外部复核，不是自证。
 *
 * ⚠️ 口径警告（务必读）：
 *   after 的分母 = **仍可赋值的顶点**（内部顶点、非纸边、奇偶度合法）。
 *   几何本身不可行的顶点（Kawasaki 破裂 / 奇数度）被标为 infeasible，
 *   不写 M/V，因而**不在 after 的分母里**。
 *   所以 "after = 0/1" 意思是「只剩 1 个顶点可比，且它合规」，
 *   **不是**「整张图平折合规」。整图结论要读 infeasible 列。
 *
 * 用法：node scripts/mv-assignment-report.js
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { FoldAnalyzer } = require(path.join(ROOT, 'src/utils/fold-analyzer.js'));
const { solveAssignment, applyAssignment } = require(path.join(ROOT, 'src/boxpleat/assignment.js'));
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

function run(name, fold) {
  const before = score(fold);
  const res = solveAssignment(fold);
  const after = score(applyAssignment(fold, res));
  const row = {
    name,
    V: fold.vertices_coords.length,
    E: fold.edges_vertices.length,
    feasible: res.feasible,
    reason: res.reason,
    before,
    after,
    assigned: res.stats.edgesAssigned,
    infeasible: res.infeasibleVertices.length,
    selfCheckFail: res.selfCheck.filter((s) => !s.maekawaOK).length,
    // after 分母缩水多少（= 求解后仍可检查的顶点数）
    shrunk: before.maekawaChecked - after.maekawaChecked,
  };
  console.log(
    `| ${name} | ${row.V}/${row.E} | ${before.maekawaBad}/${before.maekawaChecked} | ` +
    `${before.kawasakiBad}/${before.kawasakiChecked} | ${row.feasible ? 'ok' : res.reason} | ` +
    `${after.maekawaBad}/${after.maekawaChecked} | ${after.kawasakiBad}/${after.kawasakiChecked} | ` +
    `${row.infeasible} | ${row.assigned}/${row.E} |`
  );
  return row;
}

console.log('| sample | V/E | Maekawa before bad/checked | Kawasaki before bad/checked | solve | Maekawa after bad/checked | Kawasaki after bad/checked | infeasible V | assigned/E |');
console.log('|---|---|---|---|---|---|---|---|---|');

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
    console.log(`| ${name} | ERROR ${e.message} | | | | | | | |`);
  }
}

const solved = rows.filter((r) => r.feasible);
const sum = (arr, f) => arr.reduce((a, b) => a + f(b), 0);
console.log('\n=== summary ===');
console.log(`samples=${rows.length} fully-solved=${solved.length} partial=${rows.length - solved.length}`);
console.log(`Maekawa violations before=${sum(rows, (r) => r.before.maekawaBad)} ` +
  `after=${sum(rows, (r) => r.after.maekawaBad)} (after 分母只含已赋值顶点)`);
console.log(`Kawasaki violations before=${sum(rows, (r) => r.before.kawasakiBad)} ` +
  `after=${sum(rows, (r) => r.after.kawasakiBad)} (after 分母只含已赋值顶点)`);
console.log(`vertices dropped from after denominator=${sum(rows, (r) => r.shrunk)}`);
console.log(`self-check failures (solver internal)=${sum(rows, (r) => r.selfCheckFail)}`);
console.log(`geometry-infeasible samples (Kawasaki broken / odd degree)=` +
  `${rows.filter((r) => r.infeasible > 0).map((r) => r.name).join(', ') || 'none'}`);
console.log('\n=== caveat ===');
console.log('- after 分母 = 求解后仍可赋值的顶点；infeasible 顶点（几何本身不可平折）不参与 after 统计。');
console.log('- 因此 "after = 0/N" 只代表「可比的那 N 个顶点全部合规」，不代表整图平折合规。');
console.log('- 整图是否平折合规 = infeasible 列全为 0 且 after 违规为 0，两条同时成立才算通过。');
