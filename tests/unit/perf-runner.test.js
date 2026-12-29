/**
 * Unit tests for scripts/run-perf-regression.js (M6-30)
 */
const path = require('path');
const fs = require('fs');
const os = require('os');
const { buildConfigData, loadBaseline, updateBaseline, median } = require(path.join(__dirname, '../../scripts/run-perf-regression.js'));

describe('run-perf-regression helpers', () => {
  test('median handles odd/even/empty', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2])).toBe(1.5);
    expect(median([])).toBe(0);
  });

  test('buildConfigData aggregates rounds × files', () => {
    const rows = [
      { file: 'a', ms: 100, tSplitTotal: 5, tSplit2Total: 1, repairTiesPasses: 2, repairTiesSplits: 1 },
      { file: 'b', ms: 50, tSplitTotal: 7, tSplit2Total: 2, repairTiesPasses: 3, repairTiesSplits: 0 },
      { file: 'a', ms: 120, tSplitTotal: 5, tSplit2Total: 1, repairTiesPasses: 2, repairTiesSplits: 1 },
      { file: 'b', ms: 60, tSplitTotal: 7, tSplit2Total: 2, repairTiesPasses: 3, repairTiesSplits: 0 },
    ];
    const d = buildConfigData(rows, '0');
    expect(d.success).toBe(2);
    expect(d.total_ms_median).toBe(165); // (150 + 180)/2
    expect(d.tSplitTotal).toBe(12);
    expect(d.tSplit2Total).toBe(3);
    expect(d.per_file.a.ms_median).toBe(110);
  });

  test('buildConfigData counts err rows as not success', () => {
    const rows = [{ file: 'a', ms: 10 }, { file: 'b', ms: 20, err: 'boom' }];
    expect(buildConfigData(rows, '0').success).toBe(1);
  });

  test('loadBaseline returns nulls for missing dir', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-bl-'));
    const b = loadBaseline(tmp);
    expect(b['0']).toBeNull();
    expect(b['1']).toBeNull();
  });

  test('updateBaseline copies latest → baseline and backs up the old baseline', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-up-'));
    const latest = path.join(tmp, 'latest'); const base = path.join(tmp, 'baseline'); const hist = path.join(tmp, 'history');
    fs.mkdirSync(latest); fs.mkdirSync(base);
    fs.writeFileSync(path.join(base, 'rule4-0.json'), JSON.stringify({ v: 'old0' }));
    fs.writeFileSync(path.join(latest, 'rule4-0.json'), JSON.stringify({ v: 'new0' }));
    fs.writeFileSync(path.join(latest, 'rule4-1.json'), JSON.stringify({ v: 'new1' }));
    const bak = updateBaseline(latest, base, hist, 'ts1');
    expect(JSON.parse(fs.readFileSync(path.join(base, 'rule4-0.json'))).v).toBe('new0');
    expect(JSON.parse(fs.readFileSync(path.join(base, 'rule4-1.json'))).v).toBe('new1');
    expect(JSON.parse(fs.readFileSync(path.join(bak, 'rule4-0.json'))).v).toBe('old0');
  });

  test('baseline is read-only unless updateBaseline is explicitly called', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-ro-'));
    const base = path.join(tmp, 'baseline'); fs.mkdirSync(base);
    fs.writeFileSync(path.join(base, 'rule4-0.json'), JSON.stringify({ v: 'keep' }));
    // loadBaseline 只读
    const b = loadBaseline(base);
    expect(b['0'].v).toBe('keep');
    expect(JSON.parse(fs.readFileSync(path.join(base, 'rule4-0.json'))).v).toBe('keep');
  });
});
