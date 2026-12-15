/**
 * Unit tests for `origami template deliver` (v2.62.0+)
 *
 * One-shot packaging deliverable: fold + dieline SVG/DXF/PDF (+ optional
 * render.png) + preview.html.
 *
 * Black-box tests via the real CLI (spawnSync); the render test launches
 * Playwright inside the child process (not inside Jest).
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const CLI = path.resolve(__dirname, '../../src/index.js');

function tmpDir(tag) {
  return fs.mkdtempSync(path.join(os.tmpdir(), `origami-tdeliver-${tag}-`));
}

function runCli(args) {
  const res = spawnSync('node', [CLI, ...args], {
    encoding: 'utf8',
    timeout: 120000,
    env: Object.assign({}, process.env, { ORIGAMI_INTERNAL_TEST: '1' }),
  });
  return { status: res.status, stdout: res.stdout || '', stderr: res.stderr || '' };
}

function parseJson(stdout) {
  const s = stdout.indexOf('{');
  const e = stdout.lastIndexOf('}');
  if (s === -1 || e === -1) throw new Error('no JSON in stdout: ' + stdout.slice(0, 300));
  return JSON.parse(stdout.slice(s, e + 1));
}

describe('template deliver', () => {
  const dirs = [];
  afterAll(() => {
    for (const d of dirs) {
      try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) { /* ignore */ }
    }
  });

  test('produces fold + dieline svg/dxf/pdf + preview (--no-render)', () => {
    const dir = tmpDir('noc');
    dirs.push(dir);
    const res = runCli(['template', 'deliver', 'mailer', '--output-dir', dir, '--no-render', '--json']);
    expect(res.status).toBe(0);
    const report = parseJson(res.stdout);

    expect(report.command).toBe('template-deliver');
    expect(report.template).toBe('mailer');
    expect(report.artifacts.render).toBeNull();
    expect(report.artifacts.preview).toBeTruthy();

    for (const k of ['fold', 'svg', 'dxf', 'pdf', 'preview']) {
      expect(fs.existsSync(report.artifacts[k])).toBe(true);
    }

    const fold = JSON.parse(fs.readFileSync(report.artifacts.fold, 'utf8'));
    expect(fold.faces_vertices.length).toBe(9);

    const svg = fs.readFileSync(report.artifacts.svg, 'utf8');
    expect(svg).toContain('<svg');
    expect(svg).toContain('mountain-line');

    const dxf = fs.readFileSync(report.artifacts.dxf, 'utf8');
    expect(dxf).toContain('SECTION');
    expect(dxf).toContain('ENTITIES');

    const pdf = fs.readFileSync(report.artifacts.pdf);
    expect(pdf.slice(0, 5).toString()).toBe('%PDF-');

    const preview = fs.readFileSync(report.artifacts.preview, 'utf8');
    expect(preview).toContain('mailer.dieline.svg');
    expect(preview).toContain('mailer.dieline.dxf');
    expect(preview).toContain('mailer.dieline.pdf');
  });

  test('--material sets thickness from the material preset', () => {
    const dir = tmpDir('mat');
    dirs.push(dir);
    const res = runCli(['template', 'deliver', 'folding-carton', '--material', 'cardboard-2mm', '--output-dir', dir, '--no-render', '--json']);
    expect(res.status).toBe(0);
    const report = parseJson(res.stdout);
    expect(report.material).toBe('cardboard-2mm');
    expect(report.thickness).toBe(2);
  });

  test('renders a PNG mockup when render is enabled', () => {
    const dir = tmpDir('render');
    dirs.push(dir);
    const res = runCli([
      'template', 'deliver', 'folding-carton',
      '--output-dir', dir, '--render-width', '320', '--render-height', '240', '--json',
    ]);
    expect(res.status).toBe(0);
    const report = parseJson(res.stdout);
    expect(report.artifacts.render).toBeTruthy();
    expect(fs.existsSync(report.artifacts.render)).toBe(true);
    expect(report.bytes.render).toBeGreaterThan(1000);

    // 3D folded mockup (2026-12-15)
    expect(report.artifacts.folded).toBeTruthy();
    expect(report.artifacts.foldedRender).toBeTruthy();
    expect(fs.existsSync(report.artifacts.folded)).toBe(true);
    expect(fs.existsSync(report.artifacts.foldedRender)).toBe(true);

    const folded = JSON.parse(fs.readFileSync(report.artifacts.folded, 'utf8'));
    const zs = folded.vertices_coords.map((v) => v[2]);
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(5); // has depth in Z
  });

  test('tube skips the 2D-folded mockup (curved body unsupported)', () => {
    const dir = tmpDir('tube-nofold');
    dirs.push(dir);
    const res = runCli(['template', 'deliver', 'tube', '--output-dir', dir, '--json']);
    expect(res.status).toBe(0);
    const report = parseJson(res.stdout);
    expect(report.artifacts.folded).toBeNull();
    expect(report.artifacts.foldedRender).toBeNull();
    expect(report.foldedError).toBeUndefined();
    expect(fs.existsSync(report.artifacts.render)).toBe(true);
  });

  test('all 5 box templates produce the deliverable set (--no-render)', () => {
    const dirs = [];
    for (const t of ['folding-carton', 'mailer', 'pizza', 'aircraft', 'tube']) {
      const d = tmpDir('all5-' + t);
      dirs.push(d);
      const res = runCli(['template', 'deliver', t, '--output-dir', d, '--no-render', '--json']);
      expect(res.status).toBe(0);
      const r = parseJson(res.stdout);
      expect(r.template).toBe(t);
      for (const k of ['fold', 'svg', 'dxf', 'pdf', 'preview']) {
        expect(fs.existsSync(r.artifacts[k])).toBe(true);
      }
    }
    dirs.forEach((d) => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} });
  });

  test('rejects an unknown template', () => {
    const dir = tmpDir('bad');
    dirs.push(dir);
    const res = runCli(['template', 'deliver', 'no-such-box', '--output-dir', dir, '--no-render']);
    expect(res.status).not.toBe(0);
    expect(res.stderr + res.stdout).toMatch(/Unknown template/);
  });
});
