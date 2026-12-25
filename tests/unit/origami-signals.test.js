/**
 * origami-signals 采集失败路径回归（2026-12-23 事故）
 *
 * 事故：GitHub issues 列表 fetch failed 时，collectGithub 的 items 仍为 []，
 * 结果 issues_total / issues_asking / artifact_leads / prs 被写成 0（编造数字），
 * 判据 3 还会判成「不成立」。
 *
 * 契约（脚本头注释原文）：网络失败写 null + note，不编造数字。
 */
const os = require('os');
const path = require('path');
const fs = require('fs');

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'origami-signals-test-'));

function jsonResponse(status, body) {
  return { status, ok: status >= 200 && status < 300, json: async () => body };
}

describe('origami-signals：issues 列表不可达时写 null，不写 0', () => {
  const ORIGINAL_ENV = { ...process.env };
  let realFetch;

  beforeEach(() => {
    process.env.ORIGAMI_SIGNALS_DIR = TMP;
    process.env.GH_TOKEN = 'x'.repeat(40);
    realFetch = global.fetch;
  });

  afterEach(() => {
    global.fetch = realFetch;
    process.env = { ...ORIGINAL_ENV };
  });

  function stubFetch({ issuesFails }) {
    let issuesCalls = 0;
    global.fetch = async (url) => {
      const u = String(url);
      if (u.includes('/issues')) {
        issuesCalls++;
        if (issuesFails) throw new TypeError('fetch failed');
        return jsonResponse(200, []);
      }
      if (u.includes('/releases/latest')) {
        return jsonResponse(200, { tag_name: 'v2.71.5' });
      }
      if (u.includes('registry.npmjs.org')) {
        return jsonResponse(404, null);
      }
      return jsonResponse(200, { stargazers_count: 1, forks_count: 0 });
    };
    return () => issuesCalls;
  }

  test('issues fetch failed → issues_*/artifact_leads/prs 为 null，note 记录原因', async () => {
    delete require.cache[require.resolve('../../scripts/origami-signals.js')];
    const signals = require('../../scripts/origami-signals.js');
    const calls = stubFetch({ issuesFails: true });

    const collected = await signals.collect();
    const { row, github } = collected;

    expect(row.issues_total).toBeNull();
    expect(row.issues_asking).toBeNull();
    expect(row.artifact_leads).toBeNull();
    expect(row.prs).toBeNull();
    expect(row.note).toContain('issues 列表不可达：fetch failed');
    // forks/stars 来自 repo 端点，仍应保留
    expect(row.stars).toBe(1);
    expect(row.forks).toBe(0);
    // 重试一次
    expect(calls()).toBe(2);

    const verdicts = signals.buildVerdicts({
      registry: { published: false, registry_version: null, notes: ['registry 返回 404：包尚未发布'] },
      github,
      distribution: { published: true, tag: 'v2.71.5', notes: ['GitHub Release v2.71.5'] },
      calls: { count: 0 },
    });
    const v3 = verdicts.find((v) => v.id === 3);
    expect(v3.state).toBe(signals.INSUFFICIENT);
  });

  test('issues 正常返回 [] → 四个字段为 0，非 null', async () => {
    delete require.cache[require.resolve('../../scripts/origami-signals.js')];
    const signals = require('../../scripts/origami-signals.js');
    const calls = stubFetch({ issuesFails: false });

    const collected = await signals.collect();
    const { row } = collected;

    expect(row.issues_total).toBe(0);
    expect(row.issues_asking).toBe(0);
    expect(row.artifact_leads).toBe(0);
    expect(row.prs).toBe(0);
    expect(row.note).not.toContain('issues 列表');
    expect(calls()).toBe(1);
  });
});

describe('origami-signals：daily.jsonl 同日 upsert（2026-12-25 修）', () => {
  test('同一天重跑 → 覆盖当天那行，不追加第二行；新日期才追加', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'origami-signals-upsert-'));
    const ORIG = process.env.ORIGAMI_SIGNALS_DIR;
    process.env.ORIGAMI_SIGNALS_DIR = dir;
    try {
      jest.resetModules();
      const signals = require('../../scripts/origami-signals.js');
      const log = path.join(dir, 'daily.jsonl');

      signals.appendDailyRow({ date: '2026-12-24', note: 'first' });
      signals.appendDailyRow({ date: '2026-12-24', note: 'second' });
      signals.appendDailyRow({ date: '2026-12-25', note: 'next' });

      const rows = fs.readFileSync(log, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
      expect(rows.map((r) => r.date)).toEqual(['2026-12-24', '2026-12-25']);
      expect(rows[0].note).toBe('second');
    } finally {
      if (ORIG === undefined) delete process.env.ORIGAMI_SIGNALS_DIR;
      else process.env.ORIGAMI_SIGNALS_DIR = ORIG;
    }
  });
});
