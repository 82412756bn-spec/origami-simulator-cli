/**
 * 求解前基线（survivor baseline）—— "Maekawa 违规到底修好了没有"的量具。
 *
 * 背景：一个 M/V 赋值求解器跑完后，"before 51 违规 → after 0 违规"这句话本身
 * 是**误导**的 —— after 的**检查分母**也变了（不可行顶点不再进入检查集），
 * 违规是「被修好」还是「跟着分母一起退出」，必须拆开数。
 *
 * 本模块提供拆开数所需的两件东西：
 *   1) deepCopyPreservingSignedZero —— 保 -0 的深拷贝
 *   2) neutralizeToSolverCheckSet  —— 镜像求解器边标记的求解前基线
 *
 * 口径（口径 B，2026-12-25 第十二轮大副复核后确立，三种独立方法逐位一致）：
 *   survivor = before 图，把**求解器实际判为 'U'/'F'/'B' 的边**照抄成同样的值，
 *              其余边保留 before 原始的 M/V。
 *   → survivor 的检查集与 after 的检查集**逐顶点一致**
 *   → fixed = survivor.bad − after.bad（活下来的顶点里真被修的）
 *   → gone  = before.bad − survivor.bad（跟着分母退出、**没被修**的）
 */

/**
 * 深拷贝，**保留 -0 符号**。
 *
 * 为什么不能用 `JSON.parse(JSON.stringify(x))`：它会把 `-0` 变成 `0`。
 *
 * 【实测机制（2026-12-25，Node/V8 实跑 + rings8 端到端复现）】
 * 折叠器算射线角用的是 `Math.atan2(oy - vy, ox - vx)`（dy = y 差，dx = x 差）。
 * -0 咬人的**唯一**情形是 **dx 与 dy 同时为 ±0**（两个顶点的坐标数值完全相同、
 * 只有零的符号不同 —— rings8 里 v0 / v1 / v5 的邻居就是这种重合点）：
 *     atan2(+0, -0) = +π   vs   atan2(+0, +0) = +0   ⇒ 该射线整整差 180°
 *     atan2(-0, -0) = -π   vs   atan2(-0, +0) = -0   ⇒ 同上
 * 其余情形，**±0 不产生任何几何差异**（V8 实测）：
 *     dy ≠ 0：atan2(dy, -0) === atan2(dy, +0) === ±π/2   ← **完全相同**
 *     dx ≠ 0：atan2(-0, dx) 与 atan2(+0, dx) 同角（0 或 ±π，差别仅在 ±0 的符号，
 *               归一化 `angle < 0 → += 2π` 之后完全相同）
 *
 * ⚠️ 口径更正史（别再写错，这是第三版）：
 *   ① 旧注释：「Math.atan2(-0, x) 与 Math.atan2(0, x) 不同（-π vs 0）」—— **错**：
 *      -0 落在**第一个**参数（dy）上，dx ≠ 0 时不产生几何差异；
 *      且数值断言也不对：atan2(-0, x>0) = -0（不是 -π）。
 *   ② 第十三轮大副 R2：「差异发生在**第二个**参数（ox−vx）：atan2(dy,−0)=±π vs
 *      atan2(dy,+0)=0 ⇒ 翻转 180°」—— **方向对、公式缺条件**：
 *      atan2(dy,±0)=±π/2（不是 ±π）；只有 dy 也是 ±0 时才退化成 ±π vs 0。
 *   ③ 本版 = V8 实测口径，并用 rings8 端到端复现：
 *      保留 -0 → Kawasaki 违规 40；JSON 往返（-0 → 0）→ 违规 41。
 * 实测（rings8 样本）：顶点坐标里有 6 个 -0（1:1 2:1 6:0 7:0 8:0 8:1）。
 *
 * @param {*} v 任意可 JSON 化的值
 * @returns {*} 深拷贝结果（-0 保留）
 */
function deepCopyPreservingSignedZero(v) {
  if (typeof v === 'number') return Object.is(v, -0) ? -0 : v;
  if (Array.isArray(v)) return v.map(deepCopyPreservingSignedZero);
  if (v && typeof v === 'object') {
    const out = {};
    for (const key of Object.keys(v)) out[key] = deepCopyPreservingSignedZero(v[key]);
    return out;
  }
  return v;
}

/**
 * 构造「只剩活下来的顶点」的求解前基线（口径 B）。
 *
 * 只把**求解器实际判为 'U'/'F'/'B' 的边**在 before 图里置成同样的值，
 * 其余边保留 before 原始的 M/V。
 *
 * ⚠️ 反面教材（旧版口径 A）：把 infeasible 顶点的**所有**关联边都置 'U'。
 * 求解器只把**两端都不可行**的边留成 'U'；可行顶点 ↔ 不可行顶点之间的边
 * 照样被赋 M/V，那些顶点**留在**检查集里、也**真被修好**。
 * 口径 A 会把它们误清出基线 ⇒ 真修复被少算、随分母消失被多算
 * （实测 41+10 vs 正确的 43+8）。
 *
 * @param {Object} fold before 折痕图（不修改原对象）
 * @param {string[]} solverAssignments solveAssignment() 返回的 assignments 数组
 * @returns {Object} 镜像求解器检查集的 before 图副本
 */
function neutralizeToSolverCheckSet(fold, solverAssignments) {
  const copy = deepCopyPreservingSignedZero(fold);
  const asg = (copy.edges_assignment || []).slice();
  (solverAssignments || []).forEach((a, i) => {
    if (a === 'U' || a === 'F' || a === 'B') asg[i] = a;
  });
  copy.edges_assignment = asg;
  return copy;
}

/**
 * 构造「求解前基线」并**同时报告冲突边**（口径 B+，第十三轮大副复核 R1）。
 *
 * 口径 B（neutralizeToSolverCheckSet）有一个**没有被实现保证**的前提：
 *   survivor 的检查集 == after 的检查集。
 * 目前之所以成立，是因为「before 自己的边标记是 U/F/B，而求解器却给它赋了 M/V」
 * 这类**冲突边**在本批样本里恰好为 0 条 —— 是**巧合**，不是**保证**。
 *
 * 冲突边一旦存在：
 *   - before 值是 U/F/B ⇒ before 侧该顶点**不在**检查集；
 *   - 求解器给它 M/V       ⇒ after  侧该顶点**在**  检查集；
 *   ⇒ 两个检查集不再逐顶点一致，「真修复 / 随分母消失」的拆分就失去分母基础。
 *
 * 本函数做两件事：
 *   1) 把冲突边的值改成求解器的 M/V ⇒ 检查集**由实现保证**与 after 一致；
 *   2) 返回冲突边清单 —— 报告必须**显式打印**它；冲突数 > 0 时，
 *      该样本的拆分数字要标「口径不闭合」（因为那条边的 M/V 已不是 before 的原值）。
 *
 * @param {Object} fold before 折痕图（不修改原对象）
 * @param {string[]} solverAssignments solveAssignment() 返回的 assignments 数组
 * @returns {{fold: Object, conflicts: Array<{edge:number, beforeValue:string, solverValue:string}>}}
 */
function buildSurvivorBaseline(fold, solverAssignments) {
  const copy = deepCopyPreservingSignedZero(fold);
  const asg = (copy.edges_assignment || []).slice();
  const conflicts = [];
  (solverAssignments || []).forEach((a, i) => {
    if (a === 'U' || a === 'F' || a === 'B') { asg[i] = a; return; }
    if (a !== 'M' && a !== 'V') return;      // 求解器没给出的边：不动
    const b = asg[i];
    if (b === 'M' || b === 'V') return;      // before 已有 M/V：口径 B 原样保留
    conflicts.push({ edge: i, beforeValue: b, solverValue: a });
    asg[i] = a;                               // 严格模式：跟求解器一致 ⇒ 检查集逐顶点相等
  });
  copy.edges_assignment = asg;
  return { fold: copy, conflicts };
}

module.exports = {
  deepCopyPreservingSignedZero,
  neutralizeToSolverCheckSet,
  buildSurvivorBaseline,
};
