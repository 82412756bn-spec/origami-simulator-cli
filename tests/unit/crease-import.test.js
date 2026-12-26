/**
 * Unit tests for src/utils/crease-import.js — SVG / .cp → FOLD（G-INPUT 第一步）
 *
 * 判据：合成 SVG / CP 能导入成等价 FOLD（顶点/边/赋值/面）；生成器的 svg 能 roundtrip 回同形状。
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const { svgToFold, cpToFold, assignmentFromColor } = require('../../src/utils/crease-import');

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><g id="creases">'
  + '<path d="M 0 0 L 100 0" stroke="#000000"/>'
  + '<path d="M 100 0 L 100 100" stroke="#000000"/>'
  + '<path d="M 100 100 L 0 100" stroke="#000000"/>'
  + '<path d="M 0 100 L 0 0" stroke="#000000"/>'
  + '<path d="M 50 0 L 50 100" stroke="#0066cc"/>'
  + '</g></svg>';

const CP = '5\n1 0 0 100 0\n1 100 0 100 100\n1 100 100 0 100\n1 0 100 0 0\n3 50 0 50 100\n';

describe('crease-import · SVG / CP → FOLD', () => {
  test('svgToFold：正方形 + 一条竖谷线 → 6V / 7E / 2F，含 1 条 V', () => {
    const r = svgToFold(SVG);
    expect(r.ok).toBe(true);
    expect(r.stats).toMatchObject({ vertices: 6, edges: 7, faces: 2 });
    expect(r.foldData.edges_assignment.filter((a) => a === 'V')).toHaveLength(1);
  });

  test('cpToFold：同形状的 .cp 文本 → 同样的 6V / 7E / 2F', () => {
    const r = cpToFold(CP);
    expect(r.ok).toBe(true);
    expect(r.stats).toMatchObject({ vertices: 6, edges: 7, faces: 2 });
  });

  test('assignmentFromColor：红 M 蓝 V 黑 B', () => {
    expect(assignmentFromColor('#FF0000')).toBe('M');
    expect(assignmentFromColor('#0066cc')).toBe('V');
    expect(assignmentFromColor('#000000')).toBe('B');
  });

  test('roundtrip：generate crane 的 svg → svgToFold → 13V / 28E / 16F（与 fold 一致）', () => {
    const { generatePattern } = require('../../src/commands/generate');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ci-'));
    const res = generatePattern('crane', { outputDir: dir, format: 'both' });
    expect(res.artifacts.svg).toBeTruthy();
    const text = fs.readFileSync(res.artifacts.svg, 'utf8');
    const r = svgToFold(text);
    expect(r.ok).toBe(true);
    expect(r.stats).toMatchObject({
      vertices: res.foldData.vertices_coords.length,
      edges: res.foldData.edges_vertices.length,
      faces: res.foldData.faces_vertices.length,
    });
    fs.rmSync(dir, { recursive: true, force: true });
  });
  test('官方式 SVG（<line> + CSS class 颜色 + polyline 逗号连写）→ 通用解析能导入', () => {
    const OFFICIAL = '<svg xmlns="http://www.w3.org/2000/svg">'
      + '<style>.st2{fill:none;stroke:#0000FF;stroke-width:0.25;} .st3{fill:none;stroke:#FF0000;}</style>'
      + '<line x1="0" y1="0" x2="100" y2="0" stroke="#000000"/>'
      + '<line x1="100" y1="0" x2="100" y2="100" stroke="#000000"/>'
      + '<line x1="100" y1="100" x2="0" y2="100" stroke="#000000"/>'
      + '<line x1="0" y1="100" x2="0" y2="0" stroke="#000000"/>'
      + '<polyline points="50,0,50,100" class="st2"/>'
      + '<path d="M0,0L100,100" class="st3"/>'
      + '</svg>';
    const r = svgToFold(OFFICIAL);
    expect(r.ok).toBe(true);
    expect(r.stats.via).toBe('generic');
    expect(r.foldData.edges_assignment.filter((a) => a === 'V')).toHaveLength(1);
    expect(r.foldData.edges_assignment.filter((a) => a === 'M')).toHaveLength(1);
    // 边界 4 条边被 T 接点（50,0 / 50,100）切成 6 段 → 6 条 B
    expect(r.foldData.edges_assignment.filter((a) => a === 'B')).toHaveLength(6);
  });
});

describe('CLI: import', () => {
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
    const { registerImportCommand } = require('../../src/commands/fold-import');
    const prog = makeFakeProgram();
    registerImportCommand(prog);
    const cmd = prog.captured['import <file>'];
    expect(cmd).toBeDefined();
    expect(cmd.options).toEqual(expect.arrayContaining(['-o, --output <file>', '--json']));
  });
});
