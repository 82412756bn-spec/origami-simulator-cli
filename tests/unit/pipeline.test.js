const fs = require('fs');
const os = require('os');
const path = require('path');
const { runPipeline } = require('../../src/commands/pipeline');

const TEMPLATE = path.resolve(__dirname, '../../templates/birdBase.fold');

describe('pipeline · runPipeline (v2.72.0)', () => {
  const dirs = [];
  afterAll(() => { for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} } });

  test('birdBase → all 5 gates PASS', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-pass-'));
    dirs.push(dir);
    const fold = JSON.parse(fs.readFileSync(TEMPLATE, 'utf8'));
    const r = await runPipeline(fold, TEMPLATE, { outputDir: dir, frames: 2, steps: 1 });
    expect(r.verdict).toBe('PASS');
    expect(r.gates.map((g) => g.name)).toEqual(['G1 input', 'G2 analyze', 'G3 kawasaki', 'G4 maekawa', 'G5 deliver']);
    expect(r.gates.every((g) => g.ok)).toBe(true);
    expect(fs.existsSync(r.artifacts.animation)).toBe(true);
    expect(fs.existsSync(r.artifacts.steps)).toBe(true);
    expect(fs.existsSync(r.artifacts.preview)).toBe(true);
  });

  test('missing faces_vertices → G5 FAIL, verdict FAIL', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-fail-'));
    dirs.push(dir);
    const fold = JSON.parse(fs.readFileSync(TEMPLATE, 'utf8'));
    delete fold.faces_vertices;
    const r = await runPipeline(fold, path.join(dir, 'bad.fold'), { outputDir: dir, frames: 2, steps: 1 });
    expect(r.verdict).toBe('FAIL');
    expect(r.gates.find((g) => g.name === 'G5 deliver').ok).toBe(false);
  });
});
