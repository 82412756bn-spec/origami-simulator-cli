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

describe('perf-regression protocol / modes (M6-31)', () => {
  const withProto = (over = {}) => mk(Object.assign({ measurementProtocol: { rounds: 1, aggregation: 'median', rule4: '0', mode: 'QUICK_CHECK', timestamp: 't' } }, over));

  test('QUICK_CHECK: no timing WARNING (reference only)', () => {
    const r = compareConfig(withProto(), withProto({ total_ms_median: 200000 * 1.2, per_file: { 'a.fold': { ms_median: 1500 }, 'b.fold': { ms_median: 500 } } }));
    expect(r.status).toBe('PASS');
    expect(r.issues.join(' ')).toMatch(/reference/);
  });

  test('FULL_BENCHMARK: timing thresholds still apply', () => {
    const b = mk({ measurementProtocol: { rounds: 3, aggregation: 'median', rule4: '0', mode: 'FULL_BENCHMARK', timestamp: 't' } });
    const c = mk({ measurementProtocol: { rounds: 3, aggregation: 'median', rule4: '0', mode: 'FULL_BENCHMARK', timestamp: 't' }, total_ms_median: 200000 * 1.2 });
    const r = compareConfig(b, c);
    expect(r.status).toBe('WARNING');
  });

  test('protocol mismatch (rounds) → INCOMPARABLE', () => {
    const b = mk({ measurementProtocol: { rounds: 3, aggregation: 'median', rule4: '0', mode: 'FULL_BENCHMARK', timestamp: 't' } });
    const c = mk({ measurementProtocol: { rounds: 1, aggregation: 'median', rule4: '0', mode: 'QUICK_CHECK', timestamp: 't' } });
    const r = compareConfig(b, c);
    expect(r.status).toBe('INCOMPARABLE');
  });

  test('QUICK_CHECK still checks success and tSplitTotal', () => {
    const r = compareConfig(withProto(), withProto({ success: 81 }));
    expect(r.status).toBe('FAIL');
    const r2 = compareConfig(withProto(), withProto({ tSplitTotal: 1 }));
    expect(r2.status).toBe('ALGORITHM_CHANGE');
  });

  test('attachProtocol sets rounds/mode/rule4', () => {
    const { attachProtocol } = require(path.join(__dirname, '../../scripts/run-perf-regression.js'));
    const d = attachProtocol({ rule4: '1', success: 82 }, '1', 3, 'FULL_BENCHMARK');
    expect(d.measurementProtocol.rounds).toBe(3);
    expect(d.measurementProtocol.mode).toBe('FULL_BENCHMARK');
    expect(d.measurementProtocol.rule4).toBe('1');
  });
});

describe('perf-regression fingerprints (M6-32)', () => {
  const proto = (extra = {}) => Object.assign({ rounds: 3, aggregation: 'median', rule4: '0', mode: 'FULL_BENCHMARK', timestamp: 't', corpusFingerprint: 'abc', gitCommit: 'deadbeef', maxIter: 20, node: 'v20.20.2', platform: 'linux', arch: 'x64', version: '2.181.0' }, extra);
  const withP = (extra = {}) => mk({ measurementProtocol: proto(extra) });

  test('corpusFingerprint mismatch → INCOMPARABLE', () => {
    const r = compareConfig(withP(), withP({ corpusFingerprint: 'xyz' }));
    expect(r.status).toBe('INCOMPARABLE');
    expect(r.issues.join(' ')).toMatch(/corpusFingerprint/);
  });

  test('maxIter mismatch → INCOMPARABLE', () => {
    const r = compareConfig(withP(), withP({ maxIter: 40 }));
    expect(r.status).toBe('INCOMPARABLE');
  });

  test('rule4 mismatch → INCOMPARABLE', () => {
    const r = compareConfig(withP(), withP({ rule4: '1' }));
    expect(r.status).toBe('INCOMPARABLE');
  });

  test('gitCommit / version differences are record-only (do not trigger INCOMPARABLE)', () => {
    expect(compareConfig(withP(), withP({ gitCommit: 'cafebabe' })).status).toBe('PASS');
    expect(compareConfig(withP(), withP({ version: '9.9.9' })).status).toBe('PASS');
  });

  test('gitCommit different + 6% timing degradation → WARNING', () => {
    const c = mk({ measurementProtocol: proto({ gitCommit: 'cafebabe' }), total_ms_median: 200000 * 1.06 });
    expect(compareConfig(withP(), c).status).toBe('WARNING');
  });

  test('version different + 6% timing degradation → WARNING', () => {
    const c = mk({ measurementProtocol: proto({ version: '9.9.9' }), total_ms_median: 200000 * 1.06 });
    expect(compareConfig(withP(), c).status).toBe('WARNING');
  });

  test('node / platform / arch mismatch → INCOMPARABLE', () => {
    expect(compareConfig(withP(), withP({ node: 'v18.0.0' })).status).toBe('INCOMPARABLE');
    expect(compareConfig(withP(), withP({ platform: 'darwin' })).status).toBe('INCOMPARABLE');
    expect(compareConfig(withP(), withP({ arch: 'arm64' })).status).toBe('INCOMPARABLE');
  });

  test('corpus mismatch + success 81 → FAIL (not INCOMPARABLE)', () => {
    const c = mk({ measurementProtocol: proto({ corpusFingerprint: 'x' }), success: 81 });
    expect(compareConfig(withP(), c).status).toBe('FAIL');
  });

  test('maxIter mismatch + tSplitTotal change → ALGORITHM_CHANGE', () => {
    const c = mk({ measurementProtocol: proto({ maxIter: 40 }), tSplitTotal: 1 });
    expect(compareConfig(withP(), c).status).toBe('ALGORITHM_CHANGE');
  });

  test('INCOMPARABLE must not mask FAIL / ALGORITHM_CHANGE', () => {
    const c1 = mk({ measurementProtocol: proto({ corpusFingerprint: 'x' }), success: 81 });
    expect(compareConfig(withP(), c1).status).toBe('FAIL');
    const c2 = mk({ measurementProtocol: proto({ corpusFingerprint: 'x' }), tSplitTotal: 1 });
    expect(compareConfig(withP(), c2).status).toBe('ALGORITHM_CHANGE');
  });

  test('missing protocol fields on both sides → still comparable (no crash)', () => {
    const r = compareConfig(mk(), mk());
    expect(r.status).toBe('PASS');
  });
});

describe('perf-regression tiered per-file thresholds (M6-35)', () => {
  const { fileTier, evaluatePerFileTiered } = require(path.join(__dirname, '../../scripts/perf-regression.js'));

  test('fileTier boundaries', () => {
    expect(fileTier(199).action).toBe('ignore');
    expect(fileTier(200).action).toBe('record');
    expect(fileTier(999).action).toBe('record');
    expect(fileTier(1000).action).toBe('warn2');
    expect(fileTier(4999).action).toBe('warn2');
    expect(fileTier(5000).action).toBe('warn1');
  });

  test('<200ms never alarms even with a 200% jump', () => {
    const r = evaluatePerFileTiered({ a: { ms_median: 100 } }, [{ a: 300 }, { a: 300 }]);
    expect(r.alarms.length).toBe(0);
  });

  test('200ms–1s is record-only', () => {
    const r = evaluatePerFileTiered({ a: { ms_median: 500 } }, [{ a: 700 }, { a: 700 }]);
    expect(r.alarms.length).toBe(0);
    expect(r.records.length).toBe(1);
  });

  test('1s–5s: single round >25% is not an alarm; two consecutive is', () => {
    const single = evaluatePerFileTiered({ a: { ms_median: 2000 } }, [{ a: 2600 }, { a: 2000 }]);
    expect(single.alarms.length).toBe(0);
    const two = evaluatePerFileTiered({ a: { ms_median: 2000 } }, [{ a: 2600 }, { a: 2600 }]);
    expect(two.alarms.length).toBe(1);
    expect(two.alarms[0].rule).toMatch(/2 consecutive/);
  });

  test('>=5s: single round >15% alarms', () => {
    const r = evaluatePerFileTiered({ a: { ms_median: 10000 } }, [{ a: 11600 }]);
    expect(r.alarms.length).toBe(1);
    expect(r.alarms[0].rule).toMatch(/single > 15%/);
  });
});

describe('perf-regression tiered statuses / missing rounds (M6-37)', () => {
  const { evaluatePerFileTiered } = require(path.join(__dirname, '../../scripts/perf-regression.js'));

  test('per-file status: ALARM / RECORD_ONLY / IGNORED with tier + triggerRounds', () => {
    const base = { short: { ms_median: 100 }, mid: { ms_median: 2000 }, long: { ms_median: 10000 } };
    const rounds = [
      { short: 400, mid: 2600, long: 11600 },
      { short: 400, mid: 2600, long: 11600 },
    ];
    const r = evaluatePerFileTiered(base, rounds);
    const by = Object.fromEntries(r.perFile.map((x) => [x.file, x]));
    expect(by.short.status).toBe('IGNORED');
    expect(by.mid.status).toBe('ALARM');
    expect(by.mid.triggerRounds).toEqual([1]);
    expect(by.mid.tier).toBe('1s-5s');
    expect(by.long.status).toBe('ALARM');
    expect(by.long.triggerRounds).toEqual([0, 1]);
    expect(by.long.tier).toBe('>=5s');
  });

  test('RECORD_ONLY for 200ms–1s files above 15%', () => {
    const r = evaluatePerFileTiered({ mid2: { ms_median: 500 } }, [{ mid2: 700 }, { mid2: 700 }]);
    expect(r.perFile[0].status).toBe('RECORD_ONLY');
    expect(r.alarms.length).toBe(0);
  });

  test('missing middle round breaks "2 consecutive" (null is not a hit)', () => {
    const base = { mid: { ms_median: 2000 } };
    const rounds = [{ mid: 2600 }, {}, { mid: 2600 }];
    const r = evaluatePerFileTiered(base, rounds);
    expect(r.alarms.length).toBe(0);
    expect(r.perFile[0].missingRounds).toEqual([1]);
  });

  test('extra files (in rounds, not in baseline) are reported, not silently dropped', () => {
    const r = evaluatePerFileTiered({ a: { ms_median: 1000 } }, [{ a: 1000, newf: 50 }]);
    expect(r.extraFiles).toEqual(['newf']);
  });
});

describe('perf-regression combineStatus (M6-38)', () => {
  const { combineStatus } = require(path.join(__dirname, '../../scripts/perf-regression.js'));
  const tiered = (statuses) => ({ perFile: statuses.map((s, i) => ({ file: 'f' + i, status: s })) });

  test('tiered ALARM + compare PASS → WARNING', () => {
    const r = combineStatus('PASS', tiered(['IGNORED', 'ALARM']), 'FULL_BENCHMARK');
    expect(r.status).toBe('WARNING');
  });

  test('all IGNORED / UNKNOWN → UNKNOWN (not PASS)', () => {
    expect(combineStatus('PASS', tiered(['IGNORED', 'UNKNOWN']), 'FULL_BENCHMARK').status).toBe('UNKNOWN');
    expect(combineStatus('PASS', tiered(['IGNORED', 'IGNORED']), 'FULL_BENCHMARK').status).toBe('UNKNOWN');
  });

  test('compare FAIL / ALGORITHM_CHANGE / MEMORY_WARNING not masked by tiered', () => {
    expect(combineStatus('FAIL', tiered(['ALARM']), 'FULL_BENCHMARK').status).toBe('FAIL');
    expect(combineStatus('ALGORITHM_CHANGE', tiered(['ALARM']), 'FULL_BENCHMARK').status).toBe('ALGORITHM_CHANGE');
    expect(combineStatus('MEMORY_WARNING', tiered(['ALARM']), 'FULL_BENCHMARK').status).toBe('MEMORY_WARNING');
  });

  test('QUICK_CHECK ignores tiered ALARM', () => {
    const r = combineStatus('PASS', tiered(['ALARM', 'RECORD_ONLY']), 'QUICK_CHECK');
    expect(r.status).toBe('PASS');
  });

  test('INCOMPARABLE preserved when no alarms', () => {
    expect(combineStatus('INCOMPARABLE', tiered(['RECORD_ONLY']), 'QUICK_CHECK').status).toBe('INCOMPARABLE');
  });
});

describe('perf-regression state matrix end-to-end (M6-39)', () => {
  const { compareConfig, combineStatus } = require(path.join(__dirname, '../../scripts/perf-regression.js'));

  const protocol = (over = {}) => Object.assign({ rounds: 3, aggregation: 'median', rule4: '0', mode: 'FULL_BENCHMARK', timestamp: 't',
    corpusFingerprint: 'abc', maxIter: 20, node: 'v20.20.2', platform: 'linux', arch: 'x64', gitCommit: 'c0', version: '1' }, over);
  const base = () => mk({ measurementProtocol: protocol() });
  const cur = (over = {}) => mk(Object.assign({ measurementProtocol: protocol() }, over));
  const tiered = (statuses) => ({ perFile: statuses.map((s, i) => ({ file: 'f' + i, status: s })) });

  const run = (c, t, mode = 'FULL_BENCHMARK') => combineStatus(compareConfig(base(), c), t, mode).status;

  test('1) total +6%, no per-file alarm → WARNING', () => {
    expect(run(cur({ total_ms_median: 200000 * 1.06 }), tiered(['IGNORED', 'IGNORED']))).toBe('WARNING');
  });

  test('2) total normal, long-file ALARM → WARNING', () => {
    expect(run(cur(), tiered(['ALARM', 'IGNORED']))).toBe('WARNING');
  });

  test('3) QUICK_CHECK with tiered ALARM → not WARNING', () => {
    const mode = 'QUICK_CHECK';
    const c = mk({ measurementProtocol: protocol({ round: 3, mode }) });
    const r = compareConfig(base(), c);
    expect(combineStatus(r, tiered(['ALARM']), mode).status).not.toBe('WARNING');
  });

  test('4) all IGNORED / UNKNOWN → UNKNOWN', () => {
    expect(run(cur(), tiered(['IGNORED', 'UNKNOWN']))).toBe('UNKNOWN');
  });

  test('5) effective (=0) with no alarms → UNKNOWN', () => {
    expect(run(cur(), tiered([])).status === undefined ? run(cur(), tiered([])) : run(cur(), tiered([]))).toBe('UNKNOWN');
  });

  test('6) INCOMPARABLE with no higher-priority issue → INCOMPARABLE', () => {
    const c = cur({ measurementProtocol: protocol({ corpusFingerprint: 'other' }) });
    expect(run(c, tiered(['RECORD_ONLY']))).toBe('INCOMPARABLE');
  });

  test('7) FAIL + tiered ALARM → FAIL', () => {
    expect(run(cur({ success: 81 }), tiered(['ALARM']))).toBe('FAIL');
  });

  test('8) MEMORY_WARNING + tiered ALARM → MEMORY_WARNING', () => {
    const c = cur({ memory: { 'miura-ori': 90 * 1.2 } });
    expect(run(c, tiered(['ALARM']))).toBe('MEMORY_WARNING');
  });
});

describe('perf-regression memory matrix (M6-42)', () => {
  const { compareConfig } = require(path.join(__dirname, '../../scripts/perf-regression.js'));
  const base = () => mk({ memory: { 'miura-ori': 90 } });

  test('memory +5% → no MEMORY_WARNING', () => {
    const r = compareConfig(base(), mk({ memory: { 'miura-ori': 90 * 1.05 } }));
    expect(r.status).toBe('PASS');
  });

  test('memory +11% → MEMORY_WARNING', () => {
    expect(compareConfig(base(), mk({ memory: { 'miura-ori': 90 * 1.11 } })).status).toBe('MEMORY_WARNING');
  });

  test('missing memory model → UNKNOWN (not 0-filled)', () => {
    const r = compareConfig(base(), mk({ memory: {} }));
    expect(r.issues.join(' ')).toMatch(/UNKNOWN memory/);
    expect(r.status).toBe('UNKNOWN');
  });
});
