/**
 * Unit tests for scripts/perf-regression.js (M6-29)
 */
const path = require('path');
const { compareConfig, compareAll, TH } = require(path.join(__dirname, '../../scripts/perf-regression.js'));

const mk = (over = {}) => Object.assign({
  rule4: '0', success: 82, total_ms_median: 200000, tSplitTotal: 4504, tSplit2Total: 11,
  repairTiesPasses: 176, repairTiesSplits: 7,
  per_file: { 'a.fold': { ms_median: 1000, tSplitTotal: 10 }, 'b.fold': { ms_median: 500, tSplitTotal: 5 } },
  memory: { 'miura-ori': 90 },
}, over);

describe('perf-regression compareConfig', () => {
  test('identical data → PASS', () => {
    const r = compareConfig(mk(), mk());
    expect(r.status).toBe('PASS');
    expect(r.issues).toEqual([]);
  });

  test('total_ms_median degradation just over 5% → WARNING; at exactly 5% → PASS', () => {
    const r1 = compareConfig(mk(), mk({ total_ms_median: 200000 * 1.051 }));
    expect(r1.status).toBe('WARNING');
    const r2 = compareConfig(mk(), mk({ total_ms_median: 200000 * 1.05 }));
    expect(r2.status).toBe('PASS');
  });

  test('per-file degradation over 15% → WARNING', () => {
    const r = compareConfig(mk(), mk({ per_file: { 'a.fold': { ms_median: 1160 }, 'b.fold': { ms_median: 500 } } }));
    expect(r.status).toBe('WARNING');
    expect(r.perFile.degraded.length).toBe(1);
  });

  test('tSplitTotal change → ALGORITHM_CHANGE', () => {
    const r = compareConfig(mk(), mk({ tSplitTotal: 4503 }));
    expect(r.status).toBe('ALGORITHM_CHANGE');
    expect(r.issues.join(' ')).toMatch(/ALGORITHM_CHANGE/);
  });

  test('memory growth over 10% → MEMORY_WARNING', () => {
    const r = compareConfig(mk(), mk({ memory: { 'miura-ori': 90 * 1.11 } }));
    expect(r.status).toBe('MEMORY_WARNING');
    expect(r.issues.join(' ')).toMatch(/MEMORY_WARNING/);
  });

  test('success below 82 → FAIL', () => {
    const r = compareConfig(mk(), mk({ success: 81 }));
    expect(r.status).toBe('FAIL');
  });

  test('missing current → UNKNOWN', () => {
    expect(compareConfig(mk(), null).status).toBe('UNKNOWN');
  });

  test('missing per-file entry → listed as unknown, not silently PASS', () => {
    const r = compareConfig(mk(), mk({ per_file: { 'a.fold': { ms_median: 1000 } } }));
    expect(r.perFile.unknown).toEqual(['b.fold']);
    expect(r.issues.join(' ')).toMatch(/UNKNOWN/);
  });

  test('missing memory key → UNKNOWN issue', () => {
    const r = compareConfig(mk(), mk({ memory: {} }));
    expect(r.issues.join(' ')).toMatch(/UNKNOWN memory/);
  });

  test('missing total_ms_median → UNKNOWN issue', () => {
    const r = compareConfig(mk(), mk({ total_ms_median: undefined }));
    expect(r.issues.join(' ')).toMatch(/UNKNOWN: total_ms_median missing/);
  });
});

describe('perf-regression compareAll', () => {
  test('rule4 configs are evaluated independently (no cross-talk)', () => {
    const b = { '0': mk(), '1': mk({ rule4: '1', total_ms_median: 220000 }) };
    const c = { '0': mk(), '1': mk({ rule4: '1', total_ms_median: 220000, tSplitTotal: 1 }) };
    const r = compareAll(b, c);
    expect(r['rule4=0'].status).toBe('PASS');
    expect(r['rule4=1'].status).toBe('ALGORITHM_CHANGE');
  });

  test('thresholds are exposed and numeric', () => {
    expect(TH.totalMs).toBe(0.05);
    expect(TH.perFile).toBe(0.15);
    expect(TH.memory).toBe(0.10);
    expect(TH.minSuccess).toBe(82);
  });
});
