/**
 * 回归锁定：第十三轮大副复核 R3（量具弱于主张）+ 第十二轮整改点 5（批次判定行硬编码）。
 *
 * 1. 批次结论必须**由数据算出** —— 纯函数 + 合成数据钉死，
 *    含「全 PASS」的合成用例（硬编码「不通过」的实现会被这条直接打穿）。
 * 2. 报告脚本里不得再出现写死的结论字符串。
 */
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const {
  computeSampleVerdict,
  computeBatchVerdict,
  formatBatchVerdictLine,
} = require(path.join(ROOT, 'src/boxpleat/report-verdict.js'));

const PASS_ROW = {
  name: 'ok', graphVerdict: 'PASS', infeasibleCount: 0, afterBad: 0, beforeDen: 10, afterDen: 10,
};
const FAIL_ROW = {
  name: 'bad', graphVerdict: 'FAIL', infeasibleCount: 3, afterBad: 0, beforeDen: 10, afterDen: 7,
};

describe('computeSampleVerdict —— 三条判定式全满足才 PASS', () => {
  test('全满足 → PASS，conditions 为空', () => {
    const v = computeSampleVerdict({ infeasibleCount: 0, afterBad: 0, beforeDen: 10, afterDen: 10 });
    expect(v.verdict).toBe('PASS');
    expect(v.conditions).toEqual([]);
  });

  test('不可行顶点 > 0 → FAIL 并点名条件', () => {
    const v = computeSampleVerdict({ infeasibleCount: 2, afterBad: 0, beforeDen: 10, afterDen: 10 });
    expect(v.verdict).toBe('FAIL');
    expect(v.conditions).toEqual(['不可行顶点 2']);
  });

  test('after 违规 > 0 → FAIL', () => {
    const v = computeSampleVerdict({ infeasibleCount: 0, afterBad: 1, beforeDen: 10, afterDen: 10 });
    expect(v.verdict).toBe('FAIL');
    expect(v.conditions).toEqual(['after 违规 1']);
  });

  test('分母不等 → FAIL', () => {
    const v = computeSampleVerdict({ infeasibleCount: 0, afterBad: 0, beforeDen: 10, afterDen: 7 });
    expect(v.verdict).toBe('FAIL');
    expect(v.conditions).toEqual(['检查分母 10 → 7']);
  });
});

describe('computeBatchVerdict —— 结论由数据算出，不写死', () => {
  test('全 PASS → PASS（写死「不通过」的实现会被这条打穿）', () => {
    const v = computeBatchVerdict([PASS_ROW, PASS_ROW]);
    expect(v.verdict).toBe('PASS');
    expect(v.passCount).toBe(2);
    expect(v.total).toBe(2);
    expect(v.failedSamples).toEqual([]);
    expect(v.reasons).toEqual([]);
  });

  test('有 FAIL → FAIL，并按**实际**失败条件聚合原因', () => {
    const v = computeBatchVerdict([PASS_ROW, FAIL_ROW]);
    expect(v.verdict).toBe('FAIL');
    expect(v.passCount).toBe(1);
    expect(v.failedSamples).toEqual(['bad']);
    expect(v.reasons).toEqual([
      '存在不可行顶点（1 样本，共 3 个顶点）',
      'after 检查分母 ≠ before 检查分母（1 样本）',
    ]);
    expect(v.counts.infeasibleTotal).toBe(3);
  });

  test('空批次 → PASS（无失败条件）', () => {
    const v = computeBatchVerdict([]);
    expect(v.verdict).toBe('PASS');
    expect(v.total).toBe(0);
  });
});

describe('formatBatchVerdictLine —— 渲染的数字必须来自 verdict 对象', () => {
  test('渲染行里的计数 = verdict 里的计数', () => {
    const v = computeBatchVerdict([PASS_ROW, FAIL_ROW, FAIL_ROW]);
    const line = formatBatchVerdictLine(v);
    expect(line).toContain(`${v.passCount}/${v.total} 样本 PASS`);
    expect(line).toContain('不通过');
    expect(line).toContain('bad');
  });

  test('措辞是「局部必要条件结论」，**不出现**「整图结论」', () => {
    const line = formatBatchVerdictLine(computeBatchVerdict([FAIL_ROW]));
    expect(line).toContain('局部必要条件结论');
    expect(line).not.toContain('整图');
  });
});

describe('报告脚本：结论行必须算出来，不能写死', () => {
  const script = path.join(ROOT, 'scripts', 'mv-assignment-report.js');

  test('脚本源码里没有写死的批次结论字符串', () => {
    const src = fs.readFileSync(script, 'utf8');
    // 旧版把结论写死成 "不可行顶点 X > 0，且 after 分母 < before 分母" 这类字符串
    expect(src).not.toMatch(/不可行顶点 \$\{?[a-zA-Z]/);
    expect(src).toContain('formatBatchVerdictLine');
    expect(src).toContain('computeBatchVerdict');
  });

  test('实跑脚本：批次结论行与逐样本 PASS/FAIL 一致', () => {
    const out = execFileSync('node', [script], { cwd: ROOT, encoding: 'utf8' });
    const rows = out.split('\n')
      .filter((l) => /^\| [a-zA-Z]/.test(l) && /\| (PASS|FAIL) \|/.test(l));
    const passCount = rows.filter((l) => /\| PASS \|/.test(l)).length;
    const failCount = rows.length - passCount;
    expect(rows.length).toBe(7);

    const line = out.split('\n').find((l) => l.includes('本批（'));
    expect(line).toBeDefined();
    const m = line.match(/(\d+)\/(\d+) 样本 PASS/);
    expect(m).not.toBeNull();
    expect(Number(m[1])).toBe(passCount);
    expect(Number(m[2])).toBe(rows.length);
    // 结论必须与逐样本结论一致：全 PASS ⇒ 通过；有 FAIL ⇒ 不通过
    expect(line.includes('= 通过')).toBe(failCount === 0);
    expect(line.includes('= 不通过')).toBe(failCount > 0);
  });

  test('实跑脚本：报告带归因（口径产物 / 真几何破裂），不再只给总数', () => {
    const out = execFileSync('node', [script], { cwd: ROOT, encoding: 'utf8' });
    expect(out).toContain('不可行顶点按归因');
    expect(out).toContain('口径产物');
    expect(out).toContain('真几何破裂');
    expect(out).toContain('随分母退出而"消失"的违规顶点的归因');
  });

  test('实跑脚本：逐顶点检查集对账 + 口径闭合性都被打印', () => {
    const out = execFileSync('node', [script], { cwd: ROOT, encoding: 'utf8' });
    expect(out).toContain('survivor/after 检查集对账（逐顶点）');
    expect(out).toContain('口径闭合性');
  });

  test('实跑脚本：几何保真探针抓 -0 污染（rings8 必须被判为敏感）', () => {
    const out = execFileSync('node', [script], { cwd: ROOT, encoding: 'utf8' });
    expect(out).toContain('几何保真探针');
    expect(out).toContain('对 -0 敏感');
    // | rings8 | 6 | 0 | 1 | **是** |
    expect(out).toMatch(/\|\s*rings8\s*\|\s*6\s*\|\s*0\s*\|\s*1\s*\|\s*\*\*是\*\*/);
    // 大副 M1 变异（深拷贝毁 -0）若发生 ⇒ 保 -0 列 == JSON 列 ⇒ 这行会变成「否」⇒ 本测试打穿
  });
});
