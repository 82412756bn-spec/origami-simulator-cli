const { recognizeIntent } = require('../../src/utils/intent-recognize');

describe('intent-recognize (v2.71)', () => {
  test('千纸鹤 / crane → Origami flat_crane', () => {
    for (const t of ['千纸鹤', 'crane', '折纸：纸鹤']) {
      const r = recognizeIntent(t);
      expect(r.ok).toBe(true);
      expect(r.family).toBe('Origami');
      expect(r.template).toBe('flat_crane');
    }
  });
  test('天鹅 → flappingBird template', () => {
    const r = recognizeIntent('白天鹅折纸');
    expect(r.ok).toBe(true);
    expect(r.template).toBe('flappingBird');
  });
  test('三浦 / miura → Tessellations miura-ori', () => {
    const r = recognizeIntent('三浦折');
    expect(r.ok).toBe(true);
    expect(r.template).toBe('miura-ori');
  });
  test('恐龙 / 虎 → recognized keyword but unsupported template (ok:false)', () => {
    for (const t of ['恐龙', '折纸老虎']) {
      const r = recognizeIntent(t);
      expect(r.ok).toBe(false);
      expect(r.reason).toMatch(/不在该族候选模板里/);
      expect(r.candidateTemplates.length).toBeGreaterThan(0);
    }
  });
  test('garbage → no keyword matched', () => {
    const r = recognizeIntent('随便说点什么xyz');
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/no keyword matched/);
  });
});
