/**
 * 批次 / 单样本结论 —— **由数据算出**，不得硬编码。
 *
 * 背景（第十二轮大副复核整改点 5 + 第十三轮 R3）：
 *   旧版报告脚本里，批次结论那一行是**写死的字符串**
 *   （`不可行顶点 X > 0，且 after 分母 < before 分母`），
 *   数字是上一轮手算后填进去的 —— 量具和结论**没有绑在一起**，
 *   样本集一变结论不会跟着变。
 *   本模块把结论做成纯函数：输入样本行 → 输出 PASS/FAIL + 失败条件，
 *   报告脚本只能**打印**它的输出，不能自己编。
 *
 * 结论口径（= 实现的判定式，三条**全部**要满足才 PASS）：
 *   1) 不可行顶点 = 0
 *   2) after 的 Maekawa/Kawasaki 违规 = 0
 *   3) after 检查分母 = before 检查分母
 *
 * ⚠️ 措辞纪律：这是**局部必要条件**结论，**不是**「整图平折合规」。
 *   （第十三轮大副复核 R5：文档/报告里所有「整图结论」措辞一律收紧。）
 */

/**
 * 单样本局部必要条件判定。
 *
 * @param {{infeasibleCount:number, afterBad:number, beforeDen:number, afterDen:number, conflicts?:number}} s
 * @returns {{verdict:'PASS'|'FAIL', conditions:string[]}} conditions = 未通过的条件的可读描述
 */
function computeSampleVerdict(s) {
  const conditions = [];
  if (s.infeasibleCount > 0) conditions.push(`不可行顶点 ${s.infeasibleCount}`);
  if (s.afterBad > 0) conditions.push(`after 违规 ${s.afterBad}`);
  if (s.afterDen !== s.beforeDen) conditions.push(`检查分母 ${s.beforeDen} → ${s.afterDen}`);
  if ((s.conflicts || 0) > 0) conditions.push(`口径不闭合(${s.conflicts}条冲突边)`);
  return { verdict: conditions.length === 0 ? 'PASS' : 'FAIL', conditions };
}

/**
 * 批次结论：由各样本结论聚合而来。
 *
 * @param {Array<{name:string, graphVerdict:string, infeasibleCount:number, afterBad:number, beforeDen:number, afterDen:number, conflicts?:number}>} samples
 * @returns {{verdict:'PASS'|'FAIL', total:number, passCount:number, failedSamples:string[], reasons:string[], counts:object}}
 */
function computeBatchVerdict(samples) {
  const list = samples || [];
  const total = list.length;
  const failed = list.filter((s) => s.graphVerdict !== 'PASS');
  const infeasibleSamples = list.filter((s) => s.infeasibleCount > 0);
  const afterBadSamples = list.filter((s) => s.afterBad > 0);
  const denDiffSamples = list.filter((s) => s.afterDen !== s.beforeDen);
  const conflictSamples = list.filter((s) => (s.conflicts || 0) > 0);
  const infeasibleTotal = infeasibleSamples.reduce((acc, s) => acc + s.infeasibleCount, 0);

  const reasons = [];
  if (infeasibleSamples.length) {
    reasons.push(`存在不可行顶点（${infeasibleSamples.length} 样本，共 ${infeasibleTotal} 个顶点）`);
  }
  if (afterBadSamples.length) {
    reasons.push(`after 仍有 Maekawa/Kawasaki 违规（${afterBadSamples.length} 样本）`);
  }
  if (denDiffSamples.length) {
    reasons.push(`after 检查分母 ≠ before 检查分母（${denDiffSamples.length} 样本）`);
  }
  if (conflictSamples.length) {
    reasons.push(`口径不闭合（${conflictSamples.length} 样本）`);
  }

  return {
    verdict: failed.length === 0 ? 'PASS' : 'FAIL',
    total,
    passCount: total - failed.length,
    failedSamples: failed.map((s) => s.name),
    reasons,
    counts: {
      infeasibleSamples: infeasibleSamples.length,
      infeasibleTotal,
      afterBadSamples: afterBadSamples.length,
      denDiffSamples: denDiffSamples.length,
      conflictSamples: conflictSamples.length,
    },
  };
}

/**
 * 把批次结论渲染成报告里那一行（**不得**在调用方手写结论字符串）。
 *
 * @param {ReturnType<typeof computeBatchVerdict>} v
 * @param {{scopeLabel?:string}} [opts]
 * @returns {string}
 */
function formatBatchVerdictLine(v, opts) {
  const scopeLabel = (opts && opts.scopeLabel) || '局部必要条件结论';
  const head = `**本批（${v.total} 样本）${scopeLabel} = ${v.verdict === 'PASS' ? '通过' : '不通过'}**`;
  const detail = v.verdict === 'PASS'
    ? `${v.passCount}/${v.total} 样本 PASS；无失败条件`
    : `${v.passCount}/${v.total} 样本 PASS；不通过样本 = ${v.failedSamples.join('、') || '（无）'}；失败条件 = ${v.reasons.join('、') || '（无）'}`;
  return `${head}：${detail}`;
}

module.exports = {
  computeSampleVerdict,
  computeBatchVerdict,
  formatBatchVerdictLine,
};
