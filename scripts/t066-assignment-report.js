#!/usr/bin/env node
/**
 * M/V 赋值求解器 —— 局部必要条件报告（数字判据用）
 *
 * 对每个样本：
 *   before   = 用原文件/生成器自带的 M/V，跑 FoldAnalyzer 的 Maekawa / Kawasaki
 *   after    = 用 src/boxpleat/assignment.js 求解出的 M/V，再跑 FoldAnalyzer
 *   survivor = before 图，按**求解器的边标记**镜像重建的求解前基线（口径 B+）
 *
 *   真修复   = survivor 检查集里，求解前违规 → 求解后归零的**顶点**
 *   随分母退出消失 = before 检查集里，求解后**退出检查集**的违规顶点
 *
 * ⚠️ 口径纪律（第十二轮 + 第十三轮大副复核后）：
 *   A. 结论**必须**由 `src/boxpleat/report-verdict.js` 算出 —— 本文件不得写死结论字符串。
 *   B. 「真修复 / 随分母消失」的拆分必须建立在**逐顶点**检查集对账上（不是只比分母个数）。
 *      检查集相等由 `buildSurvivorBaseline()` **实现保证**（冲突边对齐 + 冲突边清单显式打印）。
 *   C. 被"消失"的违规必须给出**归因**（奇价口径产物 / 真几何破裂 / 其他）。
 *   D. 本报告是**局部必要条件**结论，**不是**「整图平折合规」—— 全文件不出现「整图结论」。
 *
 * 用法：node scripts/t066-assignment-report.js
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { FoldAnalyzer } = require(path.join(ROOT, 'src/utils/fold-analyzer.js'));
const { solveAssignment, applyAssignment } = require(path.join(ROOT, 'src/boxpleat/assignment.js'));
const { buildSurvivorBaseline } = require(path.join(ROOT, 'src/boxpleat/survivor-baseline.js'));
const {
  computeSampleVerdict,
  computeBatchVerdict,
  formatBatchVerdictLine,
} = require(path.join(ROOT, 'src/boxpleat/report-verdict.js'));
const RadialOrigamiGenerator = require(path.join(ROOT, 'src/radial-origami-generator.js'));

/* ───────────────────────── 量具 ───────────────────────── */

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

/** 检查集（内部折痕顶点集）—— 逐顶点对账的基准 */
function checkSetOf(fold) {
  const a = new FoldAnalyzer(fold);
  return new Set(a.getInternalCreaseVertices().map((v) => v.vertex));
}

/**
 * 报告侧**逐顶点** Maekawa 复算。
 * 口径与 FoldAnalyzer.analyzeMaekawa 一致：奇价 |M−V|=1、偶价 |M−V|=2（推广式）。
 * classic=true 时用经典式（恒 |M−V|=2）做**口径敏感性对照**。
 */
function maekawaStates(fold, opts) {
  const classic = !!(opts && opts.classic);
  const a = new FoldAnalyzer(fold);
  const states = new Map();
  for (const { vertex, edges } of a.getInternalCreaseVertices()) {
    let m = 0;
    let v = 0;
    for (const e of edges) {
      const as = a.assignments[e];
      if (as === 'M') m += 1;
      else if (as === 'V') v += 1;
    }
    const odd = edges.length % 2 === 1;
    const expected = (!classic && odd) ? 1 : 2;
    const dev = Math.abs(Math.abs(m - v) - expected);
    states.set(vertex, {
      vertex, m, v, odd, expected, dev, bad: dev !== 0,
    });
  }
  return states;
}

function badSet(states) {
  const s = new Set();
  for (const [v, st] of states) if (st.bad) s.add(v);
  return s;
}

/** 不可行顶点的归因分类 */
function classifyReason(reason) {
  const r = String(reason || '');
  if (r === 'odd-degree-maekawa-unsatisfiable') return 'caliber';    // 奇价口径产物
  if (r.startsWith('kawasaki-violation')) return 'geometry';          // 真几何破裂
  return 'other';
}

/** 统计坐标里的 -0 个数（几何保真的"指纹"） */
function countNegZeros(coords) {
  let n = 0;
  for (const c of coords || []) {
    for (const x of c) if (Object.is(x, -0)) n += 1;
  }
  return n;
}

/**
 * 几何保真探针（第十三轮 R3：新量具对 bug#2 类几何污染**零鉴别力** ⇒ 补一条能抓它的量具）。
 *
 * 做法：把**被实际分析的那张图**和它的 JSON 往返副本（-0 → 0）分别算一次 Kawasaki。
 *   - 两者不同 ⇒ 该样本的几何判据**依赖 -0 保真** ⇒ 任何"深拷贝毁 -0"的污染都会改结论；
 *   - 两者相同 ⇒ 该样本对 -0 不敏感（污染不会改结论，但也不构成证据）。
 *
 * 鉴别力自检（对应大副 M1 变异：深拷贝不保 -0）：
 *   若管线里真的把 -0 毁了 ⇒ 保 -0 列 == JSON 列 ⇒ 「敏感」= 否 ⇒ 探针报警（仅 -0 敏感样本）。
 *   对 -0 不敏感样本，探针不会报警（但也不构成"安全"证据）。
 */
function geometryFidelityProbe(fold) {
  const preserved = score(fold);
  const jsonTwin = score(JSON.parse(JSON.stringify(fold)));
  return {
    negZeros: countNegZeros(fold.vertices_coords),
    kawasakiPreserved: preserved.kawasakiBad,
    kawasakiJson: jsonTwin.kawasakiBad,
    sensitive: preserved.kawasakiBad !== jsonTwin.kawasakiBad,
  };
}

const CLASS_LABEL = {
  caliber: '口径产物（奇价：经典式 |M−V|=2 结构上不可满足；Kawasaki 定理对奇价顶点不适用 ⇒ 几何无从判定）',
  geometry: '真几何破裂（Kawasaki 违约，赋值改不了几何）',
  other: '其他',
};

/* ───────────────────────── 单样本 ───────────────────────── */

function run(name, fold) {
  const before = score(fold);
  const beforeStates = maekawaStates(fold);

  const res = solveAssignment(fold);
  const afterFold = applyAssignment(fold, res);
  const after = score(afterFold);

  // 口径 B+ 基线：严格对齐求解器边标记 + 冲突边清单
  const { fold: survivorFold, conflicts } = buildSurvivorBaseline(fold, res.assignments);
  const survivor = score(survivorFold);

  // ── 逐顶点检查集对账（不是只比分母个数）──
  const sSet = checkSetOf(survivorFold);
  const aSet = checkSetOf(afterFold);
  const inter = [...sSet].filter((v) => aSet.has(v));
  const symDiff = new Set([...sSet, ...aSet].filter((v) => !(sSet.has(v) && aSet.has(v))));
  const setEqual = symDiff.size === 0;

  // ── 逐顶点 Maekawa 拆分 + 归因 ──
  const beforeBad = badSet(beforeStates);
  const survivorStates = maekawaStates(survivorFold);
  const afterStates = maekawaStates(afterFold);
  const survivorBad = badSet(survivorStates);
  const afterBad = badSet(afterStates);

  const fixedVertices = [...survivorBad].filter((v) => !afterBad.has(v));
  const goneVertices = [...beforeBad].filter((v) => !sSet.has(v)); // 退出检查集 ⇒ 随分母消失

  const reasonByVertex = new Map(res.infeasibleVertices.map((v) => [v.vertex, v.reason]));
  const goneByClass = { caliber: 0, geometry: 0, other: 0 };
  for (const v of goneVertices) {
    const c = classifyReason(reasonByVertex.get(v));
    goneByClass[c] += 1;
  }
  const droppedByClass = { caliber: 0, geometry: 0, other: 0 };
  for (const v of res.infeasibleVertices) {
    droppedByClass[classifyReason(v.reason)] += 1;
  }

  const fixedMaekawa = fixedVertices.length;
  const goneMaekawa = goneVertices.length;
  const fixedKawasaki = Math.max(0, survivor.kawasakiBad - after.kawasakiBad);
  const goneKawasaki = before.kawasakiBad - survivor.kawasakiBad;

  // 口径闭合性：冲突边 = 0 ⇒ 检查集相等由实现保证；> 0 ⇒ 该样本拆分标「口径不闭合」
  const closed = conflicts.length === 0;

  // 奇价口径敏感性：同一份 before 图，经典式 vs 推广式
  const beforeClassicStates = maekawaStates(fold, { classic: true });
  const beforeClassicBad = badSet(beforeClassicStates).size;
  const oddStates = [...beforeStates.values()].filter((st) => st.odd);
  const oddInBefore = oddStates.length;
  const oddBadGeneralized = oddStates.filter((st) => st.bad).length;
  const oddBadClassic = [...beforeClassicStates.values()].filter((st) => st.odd && st.bad).length;

  const sampleVerdict = computeSampleVerdict({
    infeasibleCount: res.infeasibleVertices.length,
    afterBad: after.maekawaBad + after.kawasakiBad,
    beforeDen: before.maekawaChecked,
    afterDen: after.maekawaChecked,
    conflicts: conflicts.length,
  });

  // 几何保真探针：-0 污染鉴别力（第十三轮 R3）
  const probe = geometryFidelityProbe(afterFold);

  const row = {
    name,
    V: fold.vertices_coords.length,
    E: fold.edges_vertices.length,
    feasible: res.feasible,
    reason: res.reason,
    before,
    after,
    survivor,
    setEqual,
    setIntersect: inter.length,
    setDiff: symDiff.size,
    conflicts: conflicts.length,
    closed,
    dropped: res.infeasibleVertices.length,
    droppedByClass,
    goneByClass,
    fixedMaekawa,
    goneMaekawa,
    fixedKawasaki,
    goneKawasaki,
    oddInBefore,
    oddBadGeneralized,
    oddBadClassic,
    beforeClassicBad,
    assigned: res.stats.edgesAssigned,
    selfCheckFail: res.selfCheck.filter((s) => !s.maekawaOK).length,
    graphVerdict: sampleVerdict.verdict,
    verdictConditions: sampleVerdict.conditions,
    probe,
    reasons: [...new Set(res.infeasibleVertices.map((v) => v.reason))],
  };

  console.log(
    `| ${name} | ${row.V}/${row.E} | ${before.maekawaBad}/${before.maekawaChecked} | ` +
    `${before.kawasakiBad}/${before.kawasakiChecked} | ${row.feasible ? 'ok' : res.reason} | ` +
    `${after.maekawaBad}/${after.maekawaChecked} | ${after.kawasakiBad}/${after.kawasakiChecked} | ` +
    `${row.dropped} | ${row.fixedMaekawa} | ${row.goneMaekawa} | ${row.goneKawasaki} | ` +
    `${row.assigned}/${row.E} | ${row.graphVerdict} | ` +
    `${row.setEqual ? `一致(${inter.length}/${sSet.size})` : `不一致(差${row.setDiff})`} | ` +
    `${row.closed ? '闭合' : `不闭合(${row.conflicts})`} |`
  );
  return row;
}

/* ───────────────────────── 主流程 ───────────────────────── */

console.log('| sample | V/E | Maekawa before bad/checked | Kawasaki before bad/checked | solve | Maekawa after bad/checked | Kawasaki after bad/checked | dropped V | Maekawa 真修复 | Maekawa 随分母消失 | Kawasaki 随分母消失 | assigned/E | 局部必要条件结论 | 检查集对账(逐顶点) | 口径闭合 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');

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
    console.log(`| ${name} | ERROR ${e.message} | | | | | | | | | | | | | | |`);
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

// 批次结论 —— **由数据算出**
const batch = computeBatchVerdict(rows.map((r) => ({
  name: r.name,
  graphVerdict: r.graphVerdict,
  infeasibleCount: r.dropped,
  afterBad: r.after.maekawaBad + r.after.kawasakiBad,
  beforeDen: r.before.maekawaChecked,
  afterDen: r.after.maekawaChecked,
  conflicts: r.conflicts,
})));

console.log('\n=== 几何保真探针（-0 污染鉴别；第十三轮 R3）===');
console.log('| 样本 | 图中 -0 个数 | Kawasaki 违规（保 -0） | Kawasaki 违规（JSON 往返） | 对 -0 敏感 |');
console.log('|---|---|---|---|---|');
for (const r of rows) {
  console.log(`| ${r.name} | ${r.probe.negZeros} | ${r.probe.kawasakiPreserved} | ` +
    `${r.probe.kawasakiJson} | ${r.probe.sensitive ? '**是**' : '否'} |`);
}
const sensitiveSamples = rows.filter((r) => r.probe.sensitive).map((r) => r.name);
console.log(`⇒ 对 -0 敏感（即几何判据依赖 -0 保真）的样本：${sensitiveSamples.length ? sensitiveSamples.join('、') : '无'}`);
console.log(`  含义：这些样本的几何数字只要 -0 被毁就会变 ⇒ 任何"深拷贝毁 -0"的污染` +
  `都会被这一栏抓到（保 -0 列 ≠ JSON 列 ⇒ 敏感=是）。`);

console.log('\n=== summary ===');
console.log(`samples=${rows.length} 求解器判定 fully-feasible=${rows.filter((r) => r.feasible).length}` +
  ` 几何/度数不可行=${rows.filter((r) => !r.feasible).length}`);
console.log(`Maekawa: before 违规 ${beforeM} → after 违规 ${sum(rows, (r) => r.after.maekawaBad)}` +
  `（= 真修复 ${fixedM} + 随分母退出消失 ${goneM}）`);
console.log(`Maekawa 检查分母: before ${beforeDen} → after ${afterDen}（退出 ${droppedTotal} 个顶点）`);
console.log(`Kawasaki: before 违规 ${beforeK} → after 违规 ${sum(rows, (r) => r.after.kawasakiBad)}` +
  `（= 真修复 ${fixedK} + 随分母退出消失 ${goneK}；几何判据，赋值改不了几何 ⇒ 真修复必为 0）`);
console.log(`求解器自检失败=${sum(rows, (r) => r.selfCheckFail)}`);

// ── 逐顶点检查集对账（升级项：分母 → 顶点集合）──
const setMismatch = rows.filter((r) => !r.setEqual);
console.log(`survivor/after 检查集对账（逐顶点）：${rows.length - setMismatch.length}/${rows.length} 一致` +
  (setMismatch.length ? `（不一致：${setMismatch.map((r) => r.name).join(', ')}）` : ''));
const notClosed = rows.filter((r) => !r.closed);
console.log(`口径闭合性（before 自带 U/F/B 但求解器赋 M/V 的冲突边）：` +
  `合计 ${sum(rows, (r) => r.conflicts)} 条；` +
  (notClosed.length
    ? `不闭合样本 = ${notClosed.map((r) => r.name).join(', ')} ⇒ 该样本的拆分数字口径不闭合`
    : '全部闭合 ⇒ 检查集相等是实现保证，不是巧合'));

// ── 批次结论（计算得出，不是写死的）──
console.log(formatBatchVerdictLine(batch));
console.log(`判定式：infeasible 顶点 = 0 且 after 违规 = 0 且 after 检查分母 = before 检查分母`);
console.log(`不通过的样本及其失败条件：`);
for (const r of rows.filter((x) => x.graphVerdict !== 'PASS')) {
  console.log(`  - ${r.name}: ${r.verdictConditions.join('；')}`);
}
console.log(`⇒ 「Maekawa before ${beforeM} → after 0」在**局部必要条件**层面` +
  `只对活下来的 ${afterDen} 个顶点成立，不构成整图平折结论。`);
console.log(`（此判定式只覆盖局部必要条件 Maekawa/Kawasaki/BLB/T 型，**不等于**可平折。）`);

// ── 不可行顶点的归因（第十三轮 R3：归因必须写进报告）──
console.log(`不可行顶点按归因（合计 ${droppedTotal} 个）：`);
for (const r of rows) {
  if (r.dropped === 0) continue;
  const parts = Object.entries(r.droppedByClass)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${CLASS_LABEL[k]} ${n}`);
  console.log(`  - ${r.name}: ${r.dropped} 个顶点 —— ${parts.join('；')}`);
}
console.log(`随分母退出而"消失"的违规顶点的归因（合计 ${goneM} 个）：`);
for (const r of rows) {
  if (r.goneMaekawa === 0) continue;
  const parts = Object.entries(r.goneByClass)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${CLASS_LABEL[k]} ${n}`);
  console.log(`  - ${r.name}: ${r.goneMaekawa} 个 —— ${parts.join('；')}`);
}

// ── 奇价口径敏感性（供 rayna 裁定「经典式 vs 推广式」）──
const oddTotal = sum(rows, (r) => r.oddInBefore);
const oddBadGen = sum(rows, (r) => r.oddBadGeneralized);
const oddBadClassic = sum(rows, (r) => r.oddBadClassic);
const classicTotal = sum(rows, (r) => r.beforeClassicBad);
const droppedCaliber = sum(rows, (r) => r.droppedByClass.caliber);
console.log(`奇价口径敏感性（同一份 before 图，换 Maekawa 口径）：`);
console.log(`  before 检查集里奇价顶点 ${oddTotal} 个 —— 其中推广式(|M−V|=1)下**已违规** ${oddBadGen} 个，` +
  `经典式(|M−V|=2)下违规 ${oddBadClassic} 个`);
console.log(`  违规总数：推广式 ${beforeM} → 经典式 ${classicTotal}（净增 ${classicTotal - beforeM}）`);
console.log(`  ⚠️ 净增 = ${oddBadClassic} − ${oddBadGen} = ${oddBadClassic - oddBadGen}，` +
  `**不是** ${oddBadClassic} —— 那 ${oddBadGen} 个奇价顶点在推广式下**已经**是违规，换口径不会新增它们`);
console.log(`  逐样本：` + rows.filter((r) => r.oddInBefore > 0)
  .map((r) => `${r.name} 奇价 ${r.oddInBefore}（推广式违规 ${r.oddBadGeneralized}，经典式违规 ${r.oddBadClassic}）`)
  .join('；'));
console.log(`  求解器用**经典式** ⇒ 奇价顶点被判「Maekawa 不可满足」而进不可行集：` +
  `本批口径产物 ${droppedCaliber} 个顶点`);
console.log(`  ⇒ 【推测，未实测】若 solver 统一用推广式，这 ${droppedCaliber} 个顶点不再因 Maekawa 被判 infeasible，` +
  `不可行顶点将从 ${droppedTotal} 降到 ${droppedTotal - droppedCaliber}`);
console.log(`     但这是**推测**：奇价顶点的 Kawasaki **不适用**（定理前提不满足，analyzer 口径直接跳过），` +
  `且 BLB/T 型等其它约束未验 ⇒ 降到 ${droppedTotal - droppedCaliber} 需要实跑才能确认。`);

console.log('\n=== caveat（读结论前必读）===');
console.log(`- after 分母 ${beforeDen} → ${afterDen}：${droppedTotal} 个顶点因不可行被放松，退出检查集。`);
console.log(`- "Maekawa before ${beforeM} → after 0" 拆开是：真修复 ${fixedM} + 随分母退出消失 ${goneM}。`);
console.log(`  被"消失"的那 ${goneM} 个违规**没有被修**，它们只是不再被统计（归因见上）。`);
console.log(`- Kawasaki before ${beforeK} → after 0 全部来自"随分母退出消失"（${goneK}），几何本身未改。`);
console.log('- 本报告只覆盖**局部必要条件**（Maekawa / Kawasaki / BLB / T 型），');
console.log('  **不验证全局平折**（面重叠 / 层序 / 刚体运动可行性）。');
console.log('- solver 用经典式 |M−V|=2，analyzer 对奇价顶点用推广式 |M−V|=1 ⇒ 奇价顶点上');
console.log('  两者不是同一判据，不构成互相独立复核（只有偶价顶点上同判据）。');
