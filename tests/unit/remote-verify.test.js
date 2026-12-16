/**
 * Unit tests for `origami remote-verify` (v2.68.0) — non-browser parts only.
 * (The browser path was verified manually: crane.svg accepted; animation.svg rejected.)
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const CLI = path.resolve(__dirname, '../../src/index.js');

function runCli(args) {
  const res = spawnSync('node', [CLI, ...args], { encoding: 'utf8', timeout: 30000 });
  return { status: res.status, stdout: res.stdout || '', stderr: res.stderr || '' };
}

describe('remote-verify command (v2.68.0)', () => {
  test('--help lists remote-verify', () => {
    const r = runCli(['--help']);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/remote-verify/);
  });

  test('rejects missing file before launching a browser', () => {
    const r = runCli(['remote-verify', '/tmp/does-not-exist-XXXX.fold']);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/File not found/);
  });

  test('rejects unsupported extension', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rv-ext-'));
    const f = path.join(dir, 'x.txt');
    fs.writeFileSync(f, 'hi');
    const r = runCli(['remote-verify', f]);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/Unsupported file format/);
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  });
});
