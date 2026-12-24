/**
 * Unit tests for the `solve-mv` CLI command (v2.137.0)
 *
 * Pattern (同 fold-commands.test.js)：不 spawn 子进程，
 * 用 fake Commander program 捕获注册的命令，直接调用 action handler。
 *
 * 判据：
 *   - 命令注册名 = 'solve-mv <file>'，含 --json / --out / --strict
 *   - JSON 输出 feasible 与 before/after 违规数来自 FoldAnalyzer（独立实现）
 *   - --out 写出的文件带 edges_assignment，且 Maekawa 违规归零
 *   - 几何不可行样本 → exit code 1（不是静默成功）
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const { registerSolveMvCommand } = require('../../src/commands/fold-solve-mv');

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

function makeFakeProgram() {
  const captured = {};
  return {
    captured,
    command(name) {
      const cmd = {
        name,
        options: [],
        _action: null,
        description: '',
        option(flag) { this.options.push(flag); return this; },
        description(desc) { this.description = desc; return this; },
        action(fn) { this._action = fn; return this; },
      };
      captured[name] = cmd;
      return cmd;
    },
  };
}

describe('CLI: solve-mv', () => {
  test('注册命令名与选项', () => {
    const program = makeFakeProgram();
    registerSolveMvCommand(program);
    const cmd = program.captured['solve-mv <file>'];
    expect(cmd).toBeDefined();
    expect(cmd.description).toMatch(/Mountain\/Valley/i);
    expect(cmd.options).toEqual(expect.arrayContaining(['--json', '--out <file>', '--strict']));
  });

  test('--json：sample-crane 求解可行，Maekawa 违规 1 → 0', () => {
    const program = makeFakeProgram();
    registerSolveMvCommand(program);
    const cmd = program.captured['solve-mv <file>'];
    cmd._action(CRANE, { json: true });

    const out = console.log.mock.calls.map((c) => c[0]).join('\n');
    const payload = JSON.parse(out);
    expect(payload.feasible).toBe(true);
    expect(payload.before.maekawaViolations).toBeGreaterThan(0);
    expect(payload.after.maekawaViolations).toBe(0);
    expect(payload.after.maekawaChecked).toBe(payload.before.maekawaChecked);
    expect(payload.stats.edgesAssigned).toBeGreaterThan(0);
  });

  test('--out：写回的文件带 edges_assignment 且 Maekawa 违规归零', () => {
    const tmp = path.join(os.tmpdir(), `solved-${process.pid}-${Date.now()}.fold`);
    const program = makeFakeProgram();
    registerSolveMvCommand(program);
    program.captured['solve-mv <file>']._action(CRANE, { json: true, out: tmp });

    const written = JSON.parse(fs.readFileSync(tmp, 'utf8'));
    expect(written.edges_assignment).toHaveLength(written.edges_vertices.length);
    expect(written.edges_assignment.some((a) => a === 'M' || a === 'V')).toBe(true);

    const { FoldAnalyzer } = require('../../src/utils/fold-analyzer');
    const after = new FoldAnalyzer(written).analyzeMaekawa(5);
    expect(after.outOfTolerance).toBe(0);

    fs.unlinkSync(tmp);
  });

  test('几何不可行样本 → exit code 1（不静默成功）', () => {
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {});
    // 中心点偏移 → 扇区角不均 → Kawasaki 破裂
    const broken = {
      vertices_coords: [[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.2]],
      edges_vertices: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3]],
      edges_kind: ['border', 'border', 'border', 'border', 'ridge', 'hinge', 'ridge', 'hinge'],
    };
    const tmp = path.join(os.tmpdir(), `broken-${process.pid}-${Date.now()}.fold`);
    fs.writeFileSync(tmp, JSON.stringify(broken));

    const program = makeFakeProgram();
    registerSolveMvCommand(program);
    program.captured['solve-mv <file>']._action(tmp, { json: true });

    expect(exitSpy).toHaveBeenCalledWith(1);
    const out = console.log.mock.calls.map((c) => c[0]).join('\n');
    const payload = JSON.parse(out);
    expect(payload.feasible).toBe(false);
    expect(payload.infeasibleVertices.length).toBeGreaterThan(0);

    exitSpy.mockRestore();
    fs.unlinkSync(tmp);
  });
});
