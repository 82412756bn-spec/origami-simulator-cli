/**
 * Unit tests for src/utils/piece-match.js — OrigamiPieceFinder 的「轮廓→相似形状」移植
 *
 * 判据：解析 db 文本 / 归一化、旋转、点在多边形内 / 自匹配=0 / 排序把最像的排第一。
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const pm = require('../../src/utils/piece-match');

const SAMPLE = 'v 100.0 100.0\nv -100.0 100.0\nv -100.0 -100.0\nv -100.0 100.0\n3 2 3 0\n3 0 1 2\n';
const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];

describe('piece-match · 解析 / 几何小工具', () => {
  test('parsePieceData: v 行 + n 行 → vertices / faces', () => {
    const p = pm.parsePieceData(SAMPLE);
    expect(p.vertices).toHaveLength(4);
    expect(p.faces).toEqual([[2, 3, 0], [0, 1, 2]]);
    expect(p.vertices[0]).toEqual([100, 100]);
  });

  test('parsePieceData: 空串不崩', () => {
    expect(pm.parsePieceData('')).toEqual({ vertices: [], faces: [] });
    expect(pm.parsePieceData(null)).toEqual({ vertices: [], faces: [] });
  });

  test('normalizeShape: 外接框最大边归一 → 落在 [-0.5, 0.5]', () => {
    const n = pm.normalizeShape([[10, 10], [30, 10], [30, 20], [10, 20]]);
    const xs = n.map((p) => p[0]), ys = n.map((p) => p[1]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(1, 9);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(0.5, 9);
    expect((Math.max(...xs) + Math.min(...xs)) / 2).toBeCloseTo(0, 9);
  });

  test('rotatePolygon: 90° 把 [1,0] 转到 [0,1]', () => {
    const r = pm.rotatePolygon([[1, 0]], 90);
    expect(r[0][0]).toBeCloseTo(0, 9);
    expect(r[0][1]).toBeCloseTo(1, 9);
  });

  test('pointInPolygon: 中心在里、外面不在里', () => {
    expect(pm.pointInPolygon(SQUARE, 0.5, 0.5)).toBe(true);
    expect(pm.pointInPolygon(SQUARE, 2, 2)).toBe(false);
  });
});

describe('piece-match · similarity / rankCandidates', () => {
  test('自匹配 score = 0（同形状直接命中）', () => {
    const r = pm.similarity(SQUARE, [SQUARE]);
    expect(r.score).toBe(0);
    expect(r.angle).toBe(0);
  });

  test('旋转 90° 仍匹配（角度可在 0..360/step 里找到）', () => {
    const r = pm.similarity(SQUARE, [pm.rotatePolygon(SQUARE, 90)]);
    expect(r.score).toBe(0);
  });

  test('不相似的形状 score 明显 > 0（正方形 vs 细长条）', () => {
    const thin = [[0, 0], [10, 0], [10, 1], [0, 1]];
    const r = pm.similarity(SQUARE, [thin]);
    expect(r.score).toBeGreaterThan(0.3);
  });

  test('rankCandidates: 最像的排第一，top 截断', () => {
    const thin = [[0, 0], [10, 0], [10, 1], [0, 1]];
    const tri = [[0, 0], [1, 0], [0, 1]];
    const lib = [
      { id: 'thin', faces: [thin] },
      { id: 'sq', faces: [SQUARE] },
      { id: 'tri', faces: [tri] },
    ];
    const rows = pm.rankCandidates(SQUARE, lib, { top: 2 });
    expect(rows).toHaveLength(2);
    expect(rows[0].id).toBe('sq');
    expect(rows[0].score).toBe(0);
  });

  test('rankCandidates 接受 {id, data}（opfinder db 文本行）', () => {
    const rows = pm.rankCandidates([[0, 0], [100, 0], [100, 100], [0, 100]], [{ id: 1, data: SAMPLE }], { top: 1 });
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(1);
  });
});

describe('CLI: piece-match', () => {
  const originalLog = console.log;
  const originalErr = console.error;
  beforeAll(() => { console.log = jest.fn(); console.error = jest.fn(); });
  afterAll(() => { console.log = originalLog; console.error = originalErr; });

  function makeFakeProgram() {
    const captured = {};
    return {
      captured,
      command(name) {
        const cmd = { name, options: [], _action: null, description: '',
          option(f) { this.options.push(f); return this; },
          description(d) { this.description = d; return this; },
          action(fn) { this._action = fn; return this; } };
        captured[name] = cmd;
        return cmd;
      },
    };
  }

  test('注册命令名与选项', () => {
    const { registerPieceMatchCommand } = require('../../src/commands/piece-match');
    const prog = makeFakeProgram();
    registerPieceMatchCommand(prog);
    const cmd = prog.captured['piece-match <outline>'];
    expect(cmd).toBeDefined();
    expect(cmd.options).toEqual(expect.arrayContaining(['--library <file>', '--top <n>', '--angle-step <deg>', '--grid <n>', '--json']));
  });

  test('端到端：outline.json + library.json → JSON 结果', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-'));
    const outlineFile = path.join(dir, 'outline.json');
    const libFile = path.join(dir, 'lib.json');
    fs.writeFileSync(outlineFile, JSON.stringify(SQUARE));
    fs.writeFileSync(libFile, JSON.stringify([{ id: 'sq', faces: [SQUARE] }]));

    const { registerPieceMatchCommand } = require('../../src/commands/piece-match');
    const prog = makeFakeProgram();
    registerPieceMatchCommand(prog);
    prog.captured['piece-match <outline>']._action(outlineFile, { library: libFile, json: true });

    const payload = JSON.parse(console.log.mock.calls.map((c) => c[0]).join('\n'));
    expect(payload.results[0].id).toBe('sq');
    expect(payload.results[0].score).toBe(0);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
