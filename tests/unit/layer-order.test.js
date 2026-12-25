/**
 * Unit tests for DEFOX flat-folder vendored module + `layer-order` CLI (v2.137.4)
 *
 * 判据：
 *   - computeFaceOrders(sample-crane, 经 M/V 求解后) → faceOrders 6 条，face id 映射回输入面号
 *   - 原始 sample-crane（2M2V 非法）→ presolve assign-error（不是静默成功）
 *   - compose 出的层序无自相矛盾（同一对 [f,g] 不出现两个符号）
 *   - CLI 注册名 / --json / --out 写回 / 失败 exit 1
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const { computeFaceOrders, inferFaceOrders } = require('../../src/solver/defox');
const { solveAssignment, applyAssignment } = require('../../src/boxpleat/assignment');
const { registerLayerOrderCommand } = require('../../src/commands/layer-order');

const ROOT = path.resolve(__dirname, '../..');
const CRANE = path.join(ROOT, 'examples/sample-crane.fold');

const originalLog = console.log;
const originalError = console.error;
beforeAll(() => {
  console.log = jest.fn();
  console.error = jest.fn();
});
afterAll(() => {
  console.log = originalLog;
  console.error = originalError;
});
beforeEach(() => {
  console.log.mockClear();
  console.error.mockClear();
});

function resolvedCrane() {
  const fold = JSON.parse(fs.readFileSync(CRANE, 'utf8'));
  const res = solveAssignment(fold, { relaxUnsatisfiable: true });
  return applyAssignment(fold, res);
}

function makeFakeProgram() {
  const captured = {};
  return {
    captured,
    command(name) {
      const cmd = {
        name, options: [], _action: null, description: '',
        option(flag) { this.options.push(flag); return this; },
        description(desc) { this.description = desc; return this; },
        action(fn) { this._action = fn; return this; },
      };
      captured[name] = cmd;
      return cmd;
    },
  };
}

describe('src/solver/defox · computeFaceOrders', () => {
  test('sample-crane（经 M/V 求解后）→ faceOrders 6 条，face id 映射回输入面号', () => {
    const fold = resolvedCrane();
    const r = computeFaceOrders(fold);
    expect(r.ok).toBe(true);
    expect(r.facesUsed).toBe(4);
    expect(r.faceOrders).toHaveLength(6);
    // face id 全部落在输入 faces_vertices 范围（0..3）
    for (const [f, g, s] of r.faceOrders) {
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(4);
      expect(g).toBeGreaterThanOrEqual(0);
      expect(g).toBeLessThan(4);
      expect([-1, 0, 1]).toContain(s);
    }
    expect(r.faceMap).not.toBeNull();
    expect(r.unmapped).toBe(0);
  });

  test('层序不自相矛盾：同一对面不出现两个符号', () => {
    const r = computeFaceOrders(resolvedCrane());
    const seen = new Map();
    for (const [f, g, s] of r.faceOrders) {
      const k = f < g ? `${f}-${g}` : `${g}-${f}`;
      const sign = f < g ? s : -s;
      if (seen.has(k)) expect(seen.get(k)).toBe(sign);
      seen.set(k, sign);
    }
    expect(seen.size).toBe(r.faceOrders.length);
  });

  test('原始 sample-crane（2M2V 非法）→ presolve assign-error', () => {
    const fold = JSON.parse(fs.readFileSync(CRANE, 'utf8'));
    const r = computeFaceOrders(fold);
    expect(r.ok).toBe(false);
    expect(r.stage).toBe('presolve');
    expect(r.error).toBe('assign-error');
    expect(r.constraint).toBe('taco-taco');
  });
});

describe('src/solver/defox · inferFaceOrders（部分 FO → CSP 校验/补全）', () => {
  test('给定完好的 FO → 一致（ok）', () => {
    const fold = resolvedCrane();
    const fo = computeFaceOrders(fold).faceOrders;
    const r = inferFaceOrders(fold, fo);
    expect(r.ok).toBe(true);
    expect(r.faceOrders).toHaveLength(6);
  });

  test('翻一个符号 → presolve assign-error（CSP 认出来了）', () => {
    const fold = resolvedCrane();
    const fo = computeFaceOrders(fold).faceOrders;
    const bad = fo.map(([f, g, s], i) => (i === 0 ? [f, g, -s] : [f, g, s]));
    const r = inferFaceOrders(fold, bad);
    expect(r.ok).toBe(false);
    expect(r.stage).toBe('presolve');
    expect(r.error).toBe('assign-error');
  });

  test('部分 FO（3 条）→ 补全为 6 条', () => {
    const fold = resolvedCrane();
    const fo = computeFaceOrders(fold).faceOrders;
    const r = inferFaceOrders(fold, fo.slice(0, 3));
    expect(r.ok).toBe(true);
    expect(r.faceOrders).toHaveLength(6);
  });
});

describe('CLI: layer-order', () => {
  test('注册命令名与选项', () => {
    const program = makeFakeProgram();
    registerLayerOrderCommand(program);
    const cmd = program.captured['layer-order <file>'];
    expect(cmd).toBeDefined();
    expect(cmd.options).toEqual(expect.arrayContaining(['--json', '--out <file>', '--limit <n>', '--side <sign>', '--from-fo <json>', '--verify <json>']));
  });

  test('--out：写出的 fold 带 faceOrders（6 条）', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lo-'));
    const inTmp = path.join(dir, 'crane-solved.fold');
    const outTmp = path.join(dir, 'crane-fo.fold');
    fs.writeFileSync(inTmp, JSON.stringify(resolvedCrane()));

    const program = makeFakeProgram();
    registerLayerOrderCommand(program);
    program.captured['layer-order <file>']._action(inTmp, { json: true, out: outTmp });

    const written = JSON.parse(fs.readFileSync(outTmp, 'utf8'));
    expect(written.faceOrders).toHaveLength(6);
    const payload = JSON.parse(console.log.mock.calls.map((c) => c[0]).join('\n'));
    expect(payload.ok).toBe(true);
    expect(payload.out).toBe(outTmp);

    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('非法 M/V 输入 → exit code 1', () => {
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {});
    const program = makeFakeProgram();
    registerLayerOrderCommand(program);
    program.captured['layer-order <file>']._action(CRANE, { json: true });
    expect(exitSpy).toHaveBeenCalledWith(1);
    const payload = JSON.parse(console.log.mock.calls.map((c) => c[0]).join('\n'));
    expect(payload.ok).toBe(false);
    exitSpy.mockRestore();
  });
});
