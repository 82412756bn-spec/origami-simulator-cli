/**
 * E2E: 全链（input → solver → output）
 *   1) `.fold` 输入: examples/sample-crane.fold --auto-solve --three
 *   2) `.svg` 输入 : generate crane → crane.svg → pipeline --auto-solve --three
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { cli } = require('../helpers/cli');

const CRANE_FOLD = path.join(__dirname, '../../examples/sample-crane.fold');

describe('Pipeline chain (e2e) — input → solve-mv/layer-order → deliver/3D', () => {
  test('fold 输入：sample-crane.fold --auto-solve --three → PASS + 产物齐全', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chain-fold-'));
    const r = await cli(['pipeline', CRANE_FOLD, '--auto-solve', '--three', '-o', dir]);
    expect(r.exitCode).toBe(0);
    const files = fs.readdirSync(dir);
    expect(files.some((f) => f.endsWith('.animation.svg'))).toBe(true);
    expect(files.some((f) => f.endsWith('.steps.svg'))).toBe(true);
    expect(files.some((f) => f.endsWith('.steps.md'))).toBe(true);
    expect(files.some((f) => f.endsWith('.preview.html'))).toBe(true);
    expect(files.some((f) => f.endsWith('.3d.html'))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  }, 180000);

  test('svg 输入：generate crane → crane.svg → pipeline --auto-solve --three → PASS', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chain-svg-'));
    const g = await cli(['generate', 'crane', '-o', dir]);
    expect(g.exitCode).toBe(0);
    const svg = path.join(dir, 'crane.svg');
    expect(fs.existsSync(svg)).toBe(true);

    const out = path.join(dir, 'out');
    const r = await cli(['pipeline', svg, '--auto-solve', '--three', '-o', out]);
    expect(r.exitCode).toBe(0);
    const files = fs.readdirSync(out);
    expect(files.some((f) => f.endsWith('.3d.html'))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  }, 180000);
});
