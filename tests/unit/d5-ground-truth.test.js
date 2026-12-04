/**
 * D5 ground truth 回归（2026-11-28）
 *
 * 锁定**已测出的事实**，防止有人再打开 `fixArtificialBoundaryEdges` 而不知道它会误伤：
 *   - 正样本（模拟官方裁剪）：抓到 8/8、**漏 0**（检出能力好）
 *   - 正样本的**误伤**：miura 26 / tiger 8 / fish 4 / unit 5 / crane 4 / star 1
 *   - 负样本（未裁剪的我们的图，期望 0 改写）：**tiger 8 / unit 5 / modular 30 被改写**
 *   - 几何逐位未改（fix 只改标签 B→M）
 *
 * 结论：「内部 B 边 = 裁剪造成的人造边」这个假设**在我们的数据上不成立**
 * → 该功能**默认关且语料侧也不启用**（v2.58.1）。
 *
 * 本测试不要求 fix 变准；它要求：**若有人再启用它，这些误伤数字会被立刻看到**。
 */
const path = require('path');
const { generate, applyFix, geometryUnchanged } = require('../../scripts/d5-ground-truth');

const GENERATORS = ['star', 'radial', 'miura', 'crane', 'tiger', 'fish', 'unit', 'modular'];

describe('D5 ground truth：真纸边来源的可判定性', () => {
  const report = { negative: [], positive: [], geometryUnchanged: true };

  beforeAll(() => {
    for (const name of GENERATORS) {
      let base;
      try { base = generate(name); } catch (e) { continue; }
      const neg = applyFix(base);
      report.geometryUnchanged = report.geometryUnchanged && geometryUnchanged(neg.off, neg.on);
      report.negative.push({ generator: name, rewrites: neg.changed.length });

      const deg = new Map();
      base.edges_vertices.forEach((e) => { for (const v of e) deg.set(v, (deg.get(v) || 0) + 1); });
      const cands = [];
      for (let i = 0; i < base.edges_assignment.length; i++) {
        if (base.edges_assignment[i] === 'B') continue;
        const [a, b] = base.edges_vertices[i];
        if ((deg.get(a) || 0) > 2 && (deg.get(b) || 0) > 2) cands.push(i);
      }
      const K = Math.min(3, cands.length);
      if (K === 0) continue;
      const cropped = JSON.parse(JSON.stringify(base));
      const planted = cands.slice(0, K);
      for (const i of planted) cropped.edges_assignment[i] = 'B';
      cropped.edges_foldAngle = cropped.edges_assignment.map((a) => (a === 'M' ? 180 : a === 'V' ? -180 : 0));
      const pos = applyFix(cropped);
      const ps = new Set(planted);
      report.positive.push({
        generator: name, planted: K,
        caught: pos.changed.filter((c) => ps.has(c.edge)).length,
        falsePositives: pos.changed.filter((c) => !ps.has(c.edge)).length,
      });
    }
  }, 600000);

  test('几何逐位未改（fix 只改标签 B→M）', () => {
    expect(report.geometryUnchanged).toBe(true);
  });

  test('正样本：人造边**全部抓到**（检出能力，漏 0）', () => {
    for (const p of report.positive) {
      expect(p.caught).toBe(p.planted);
    }
  });

  test('负样本：未裁剪的图会被误伤（这就是它默认关的理由）', () => {
    // 锁住事实：tiger / unit / modular 的 B 边会被改写
    const hit = report.negative.filter((n) => n.rewrites > 0).map((n) => n.generator);
    expect(hit).toContain('tiger');
    expect(hit).toContain('unit');
    expect(hit).toContain('modular');
    // 至少一半的生成器是干净的（star/radial/miura/crane/fish）
    const clean = report.negative.filter((n) => n.rewrites === 0).length;
    expect(clean).toBeGreaterThanOrEqual(5);
  });

  test('正样本的误伤存在（检出 ≠ 可用）', () => {
    const fp = report.positive.filter((p) => p.falsePositives > 0).length;
    expect(fp).toBeGreaterThan(0);
  });
});
