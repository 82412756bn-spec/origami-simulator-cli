/**
 * Unit tests for the `origami deliver` command (v2.59.0)
 * =========================================================================
 *
 * WHAT IS UNDER TEST
 * ------------------
 * `src/commands/deliver.js` turns a `.fold` file into deliverables:
 *
 *     <base>.animation.svg   single-file CSS-keyframes folding animation
 *     <base>.steps.svg       teaching step grid (N snapshots + labels)
 *     <base>.mp4             optional (--video) — not covered here (spawns
 *                            Playwright + FFmpeg; verified manually)
 *
 * The tests exercise the command as a black box (spawn the real CLI) and
 * validate the outputs with the repository's own xml-lite parser plus
 * independent structural checks (counts / colours / labels).
 *
 * NO NETWORK / NO BROWSER.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const { parseXml } = require('../../src/utils/xml-lite');
const { pickStepIndices } = require('../../src/commands/deliver');

const CLI = path.resolve(__dirname, '../../src/index.js');
const TEMPLATE = path.resolve(__dirname, '../../examples/sample-crane.fold');

function tmpDir(tag) {
  return fs.mkdtempSync(path.join(os.tmpdir(), `origami-deliver-${tag}-`));
}

function runCli(args) {
  const res = spawnSync('node', [CLI, ...args], {
    encoding: 'utf8',
    env: Object.assign({}, process.env, { ORIGAMI_INTERNAL_TEST: '1' }),
  });
  return {
    status: res.status,
    stdout: res.stdout || '',
    stderr: res.stderr || '',
  };
}

function parseJsonReport(stdout) {
  const start = stdout.indexOf('{');
  const end = stdout.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error(`no JSON payload in CLI stdout: ${JSON.stringify(stdout.slice(0, 400))}`);
  }
  return JSON.parse(stdout.slice(start, end + 1));
}

describe('deliver command (v2.60.0)', () => {
  const dirs = [];
  afterAll(() => {
    for (const d of dirs) {
      try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) { /* ignore */ }
    }
  });

  test('`origami --help` lists the deliver command', () => {
    const res = runCli(['--help']);
    expect(res.status).toBe(0);
    expect(res.stdout).toMatch(/\bdeliver\b/);
  });

  test('produces well-formed animation + steps SVG with expected structure', () => {
    const dir = tmpDir('smoke');
    dirs.push(dir);

    const res = runCli([
      'deliver', TEMPLATE,
      '--output-dir', dir,
      '--frames', '4',
      '--steps', '2',
      '--json',
    ]);
    expect(res.status).toBe(0);
    const report = parseJsonReport(res.stdout);

    expect(report.command).toBe('deliver');
    expect(report.frames).toBe(4);
    expect(report.steps).toBe(2);
    expect(report.stepIndices).toEqual([0, 3]);
    // sample-crane 有 1 个被检查顶点（Maekawa 判不过 → failCount 1）—— 这里只要求报告完整
    expect(report.validation.checkedVertices).toBeGreaterThan(0);
    expect(report.validation.passCount + report.validation.failCount)
      .toBe(report.validation.checkedVertices);

    // Both artifacts exist on disk and report bytes match actual sizes.
    const animPath = report.artifacts.animation;
    const stepsPath = report.artifacts.steps;
    expect(fs.existsSync(animPath)).toBe(true);
    expect(fs.existsSync(stepsPath)).toBe(true);
    expect(fs.statSync(animPath).size).toBe(report.bytes.animation);
    expect(fs.statSync(stepsPath).size).toBe(report.bytes.steps);

    const anim = fs.readFileSync(animPath, 'utf8');
    const steps = fs.readFileSync(stepsPath, 'utf8');

    // Well-formed XML (repository's own parser)
    expect(parseXml(anim).ok).toBe(true);
    expect(parseXml(steps).ok).toBe(true);

    // Animation: 4 frame groups + CSS keyframes + delays + M/V colours
    expect((anim.match(/<g class="frame\b/g) || []).length).toBe(4);
    expect(anim).toContain('@keyframes deliver-cycle');
    expect((anim.match(/animation-delay:/g) || []).length).toBe(4);
    expect(anim).toContain('stroke="#cc0000"'); // M
    expect(anim).toContain('stroke="#0033cc"'); // V
    expect(anim).toContain('prefers-reduced-motion');

    // Steps SVG: 2 caption labels
    expect((steps.match(/步骤 \d+/g) || []).length).toBe(2);
    expect(steps).toContain('步骤 1');
    expect(steps).toContain('步骤 2');

    // 分步解说稿（steps.md — 文字解说，和 steps.svg 同批 stepIndices）
    expect(report.artifacts.stepsMd).toBe(path.join(dir, 'sample-crane.steps.md'));
    expect(fs.existsSync(report.artifacts.stepsMd)).toBe(true);
    expect(fs.statSync(report.artifacts.stepsMd).size).toBe(report.bytes.stepsMd);
    const md = fs.readFileSync(report.artifacts.stepsMd, 'utf8');
    expect(md).toContain('# sample-crane — 折叠步骤（文字解说）');
    expect((md.match(/^## 步骤 \d+/gm) || []).length).toBe(2);
    expect(md).toContain('目标折角');
    expect(md).toContain('折叠深度');

    // Preview page exists, matches reported bytes, and links the sibling files
    expect(report.artifacts.preview).toBe(path.join(dir, 'sample-crane.preview.html'));
    expect(fs.existsSync(report.artifacts.preview)).toBe(true);
    expect(fs.statSync(report.artifacts.preview).size).toBe(report.bytes.preview);
    const preview = fs.readFileSync(report.artifacts.preview, 'utf8');
    expect(preview).toContain('sample-crane.animation.svg');
    expect(preview).toContain('sample-crane.steps.svg');
    expect(preview).toContain('<object');
    expect(preview).not.toContain('<video');
  });

  test('is deterministic: same input + options → byte-identical SVGs', () => {
    const dirA = tmpDir('det-a');
    const dirB = tmpDir('det-b');
    dirs.push(dirA, dirB);

    const args = ['deliver', TEMPLATE, '--frames', '3', '--steps', '2', '--json'];
    const a = runCli([...args, '--output-dir', dirA]);
    const b = runCli([...args, '--output-dir', dirB]);
    expect(a.status).toBe(0);
    expect(b.status).toBe(0);

    const ra = parseJsonReport(a.stdout);
    const rb = parseJsonReport(b.stdout);
    expect(fs.readFileSync(ra.artifacts.animation, 'utf8'))
      .toEqual(fs.readFileSync(rb.artifacts.animation, 'utf8'));
    expect(fs.readFileSync(ra.artifacts.steps, 'utf8'))
      .toEqual(fs.readFileSync(rb.artifacts.steps, 'utf8'));
  });

  test('single frame (--frames 1) is a valid static SVG', () => {
    const dir = tmpDir('one');
    dirs.push(dir);
    const res = runCli(['deliver', TEMPLATE, '--output-dir', dir, '--frames', '1', '--steps', '1', '--json']);
    expect(res.status).toBe(0);
    const report = parseJsonReport(res.stdout);
    expect(report.frames).toBe(1);
    const anim = fs.readFileSync(report.artifacts.animation, 'utf8');
    expect(parseXml(anim).ok).toBe(true);
    expect((anim.match(/<g class="frame\b/g) || []).length).toBe(1);
  });

  test('rejects non-.fold input with a clear error', () => {
    const dir = tmpDir('bad');
    dirs.push(dir);
    const badFile = path.join(dir, 'not-a-fold.svg');
    fs.writeFileSync(badFile, '<svg></svg>');
    const res = runCli(['deliver', badFile, '--output-dir', dir]);
    expect(res.status).not.toBe(0);
    expect(res.stderr).toMatch(/Unsupported file format/);
  });

  test('one-shot: --pattern generates the standard pair + deliverables', () => {
    const dir = tmpDir('pattern');
    dirs.push(dir);
    const res = runCli([
      'deliver', '--pattern', 'crane',
      '--output-dir', dir,
      '--frames', '3',
      '--steps', '2',
      '--json',
    ]);
    expect(res.status).toBe(0);
    const report = parseJsonReport(res.stdout);

    expect(report.source.kind).toBe('pattern');
    expect(report.source.name).toBe('crane');
    expect(fs.existsSync(report.source.artifacts.fold)).toBe(true);
    expect(fs.existsSync(report.source.artifacts.svg)).toBe(true);
    expect(report.source.verification).toBeDefined();

    // Standard pair + deliverables live in the same directory
    expect(path.dirname(report.source.artifacts.fold)).toBe(dir);
    expect(fs.existsSync(path.join(dir, 'crane.animation.svg'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'crane.steps.svg'))).toBe(true);
    expect(report.frames).toBe(3);

    // One-shot mode also writes the crease-pattern SVG -> preview lists it
    const preview = fs.readFileSync(report.artifacts.preview, 'utf8');
    expect(preview).toContain('crane.svg');
  });

  test('one-shot: pattern params (--arms) are forwarded to the generator', () => {
    const dirA = tmpDir('arms6');
    const dirB = tmpDir('armsdef');
    dirs.push(dirA, dirB);

    const a = runCli([
      'deliver', '--pattern', 'star', '--arms', '6', '--rings', '3', '--radius', '8',
      '--frames', '2', '--steps', '1', '--output-dir', dirA, '--json',
    ]);
    const b = runCli([
      'deliver', '--pattern', 'star',
      '--frames', '2', '--steps', '1', '--output-dir', dirB, '--json',
    ]);
    expect(a.status).toBe(0);
    expect(b.status).toBe(0);

    const ra = parseJsonReport(a.stdout);
    const rb = parseJsonReport(b.stdout);
    const fa = JSON.parse(fs.readFileSync(ra.source.artifacts.fold, 'utf8'));
    const fb = JSON.parse(fs.readFileSync(rb.source.artifacts.fold, 'utf8'));

    // Different arms → different crease pattern geometry
    expect(fa.vertices_coords.length).not.toBe(fb.vertices_coords.length);
  });

  test('one-shot: rejects mixing <file> with --pattern', () => {
    const dir = tmpDir('mix');
    dirs.push(dir);
    const res = runCli(['deliver', TEMPLATE, '--pattern', 'crane', '--output-dir', dir]);
    expect(res.status).not.toBe(0);
    expect(res.stderr).toMatch(/二选一|互斥/);
  });

  test('pickStepIndices: evenly sampled, deduped when frames < steps', () => {
    const five = pickStepIndices(10, 5);
    expect(five.length).toBe(5);
    expect(five[0]).toBe(0);
    expect(five[five.length - 1]).toBe(9);
    // strictly increasing
    for (let i = 1; i < five.length; i++) expect(five[i]).toBeGreaterThan(five[i - 1]);

    const dedup = pickStepIndices(3, 5);
    expect(dedup.length).toBe(3);
    expect(new Set(dedup).size).toBe(3);
  });

  test('buildStepsMarkdown: 步骤数 = steps、含目标折角/折叠深度', () => {
    const { buildFrames, buildStepsMarkdown } = require('../../src/commands/deliver');
    const fold = JSON.parse(fs.readFileSync(TEMPLATE, 'utf8'));
    const frames = buildFrames(fold, { frames: 6 });
    const md = buildStepsMarkdown(frames, { steps: 3, title: 't' });

    expect(md).toContain('# t — 折叠步骤（文字解说）');
    expect((md.match(/^## 步骤 \d+/gm) || []).length).toBe(3);
    expect(md).toContain('目标折角');
    expect(md).toContain('折叠深度');
    expect(md).toContain('离开平面的顶点');
  });
});
