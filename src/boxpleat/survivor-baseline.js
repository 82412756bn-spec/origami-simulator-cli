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
 * 而 `Math.atan2(-0, x)` 与 `Math.atan2(0, x)` 结果不同（-π vs 0）
 * ⇒ 顶点的射线角 / 扇区角会漂 ⇒ Kawasaki 判据跟着漂。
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

module.exports = {
  deepCopyPreservingSignedZero,
  neutralizeToSolverCheckSet,
};
