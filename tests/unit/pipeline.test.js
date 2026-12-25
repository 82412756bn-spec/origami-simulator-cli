const fs = require('fs');
const os = require('os');
const path = require('path');
const { runPipeline } = require('../../src/commands/pipeline');
const { generatePattern } = require('../../src/commands/generate');

const TEMPLATE = path.resolve(__dirname, '../../templates/birdBase.fold');

describe('pipeline · runPipeline (v2.72.0)', () => {
  const dirs = [];
  afterAll(() => { for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} } });

  test('crane (generate) → all 6 gates PASS', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-pass-'));
    dirs.push(dir);
    const res = generatePattern('crane', { outputDir: dir, format: 'both' });
    const r = await runPipeline(res.foldData, res.artifacts.fold, { outputDir: dir, frames: 2, steps: 1 });
    expect(r.verdict).toBe('PASS');
    expect(r.gates.map((g) => g.name)).toEqual(['G1 input', 'G2 analyze', 'G3 kawasaki', 'G4 maekawa', 'G5 faces', 'G5b overlap', 'G5c faceOrders', 'G6 deliver']);
    expect(r.gates.every((g) => g.ok)).toBe(true);
    expect(fs.existsSync(r.artifacts.animation)).toBe(true);
    expect(fs.existsSync(r.artifacts.steps)).toBe(true);
    expect(fs.existsSync(r.artifacts.preview)).toBe(true);
  });

  test('G5c faceOrders: valid layer order passes, malformed fails', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-fo-'));
    dirs.push(dir);
    const res = generatePattern('crane', { outputDir: dir, format: 'both' });
    const okFold = { ...res.foldData, faceOrders: [[0, 1, 1]] };
    const rOk = await runPipeline(okFold, res.artifacts.fold, { outputDir: dir, frames: 2, steps: 1 });
    expect(rOk.gates.find((g) => g.name === 'G5c faceOrders').ok).toBe(true);

    const badFold = { ...res.foldData, faceOrders: [[0, 999, 1]] };
    const rBad = await runPipeline(badFold, res.artifacts.fold, { outputDir: dir, frames: 2, steps: 1 });
    expect(rBad.gates.find((g) => g.name === 'G5c faceOrders').ok).toBe(false);
    expect(rBad.verdict).toBe('FAIL');

    // 自洽：同对矛盾
    const conflictFold = { ...res.foldData, faceOrders: [[0, 1, 1], [0, 1, -1]] };
    const rConflict = await runPipeline(conflictFold, res.artifacts.fold, { outputDir: dir, frames: 2, steps: 1 });
    const gConflict = rConflict.gates.find((g) => g.name === 'G5c faceOrders');
    expect(gConflict.ok).toBe(false);
    expect(gConflict.detail).toMatch(/conflict 1/);

    // 自洽：成环 0>1>2>0
    const cycleFold = { ...res.foldData, faceOrders: [[0, 1, 1], [1, 2, 1], [2, 0, 1]] };
    const rCycle = await runPipeline(cycleFold, res.artifacts.fold, { outputDir: dir, frames: 2, steps: 1 });
    const gCycle = rCycle.gates.find((g) => g.name === 'G5c faceOrders');
    expect(gCycle.ok).toBe(false);
    expect(gCycle.detail).toMatch(/cyclic true/);
  });

  test('missing faces_vertices → FAIL (faces gate + deliver)', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-fail-'));
    dirs.push(dir);
    const fold = JSON.parse(fs.readFileSync(TEMPLATE, 'utf8'));
    delete fold.faces_vertices;
    const r = await runPipeline(fold, path.join(dir, 'bad.fold'), { outputDir: dir, frames: 2, steps: 1 });
    expect(r.verdict).toBe('FAIL');
    expect(r.gates.find((g) => g.name === 'G5 faces').ok).toBe(false);
  });
});

describe('pipeline · detectCurved (geometry-derived, 2026-12-18 fix)', () => {
  const { detectCurved } = require('../../src/commands/pipeline');
  test('birdBase is straight → curved:false', () => {
    const f = JSON.parse(fs.readFileSync(TEMPLATE, 'utf8'));
    expect(detectCurved(f).curved).toBe(false);
  });
  test('flag-only cannot fake curved (moved vertex does not make deg2 turns)', () => {
    const f = JSON.parse(fs.readFileSync(TEMPLATE, 'utf8'));
    f.metadata = { curved: true };
    expect(detectCurved(f).curved).toBe(false);
  });
  test('a polyline with turns → curved:true', () => {
    const f = { vertices_coords: [[0,0],[1,1],[2,0],[3,1],[4,0]], edges_vertices: [[0,1],[1,2],[2,3],[3,4]] };
    expect(detectCurved(f).curved).toBe(true);
  });
});
