/**
 * Unit tests for box-fold.js (3D folded box mockup helper, 2026-12-15)
 */

const {
  generateFoldingCarton,
  generateMailerBox,
  generatePizzaBox,
  generateAircraftBox,
  generateTube,
} = require('../../src/templates/packaging/box-templates');
const { foldBoxTo3D, normalizeWinding, supports3DBox, signedArea } = require('../../src/utils/box-fold');

function bbox(fold) {
  const xs = fold.vertices_coords.map((v) => v[0]);
  const ys = fold.vertices_coords.map((v) => v[1]);
  const zs = fold.vertices_coords.map((v) => v[2]);
  return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), Math.max(...zs) - Math.min(...zs)];
}

describe('box-fold · normalizeWinding', () => {
  test('all faces end up with positive signed area', () => {
    const d = generateMailerBox({ width: 120, height: 80, depth: 40 });
    const n = normalizeWinding(d);
    for (const f of n.faces_vertices) {
      expect(signedArea(n.vertices_coords, f)).toBeGreaterThan(0);
    }
  });
});

describe('box-fold · foldBoxTo3D', () => {
  test('folding-carton 100×60×30 folds to 100×60×30', () => {
    const f = foldBoxTo3D(generateFoldingCarton({ width: 100, height: 60, depth: 30 }));
    const b = bbox(f);
    expect(b[0]).toBeCloseTo(100, 0);
    expect(b[1]).toBeCloseTo(60, 0);
    expect(b[2]).toBeCloseTo(30, 0);
  });

  test('mailer 120×80×40 folds to 120×40×80', () => {
    const f = foldBoxTo3D(generateMailerBox({ width: 120, height: 80, depth: 40 }));
    const b = bbox(f);
    expect(b[0]).toBeCloseTo(120, 0);
    expect(b[1]).toBeCloseTo(40, 0);
    expect(b[2]).toBeCloseTo(80, 0);
  });

  test('pizza 300×300×40 folds to 300×40×300', () => {
    const f = foldBoxTo3D(generatePizzaBox({ width: 300, height: 300, depth: 40 }));
    const b = bbox(f);
    expect(b[0]).toBeCloseTo(300, 0);
    expect(b[1]).toBeCloseTo(40, 0);
    expect(b[2]).toBeCloseTo(300, 0);
  });

  test('aircraft 200×100×60 folds to 200×100×60', () => {
    const f = foldBoxTo3D(generateAircraftBox({ width: 200, height: 100, depth: 60 }));
    const b = bbox(f);
    expect(b[0]).toBeCloseTo(200, 0);
    expect(b[1]).toBeCloseTo(100, 0);
    expect(b[2]).toBeCloseTo(60, 0);
  });

  test('tube is not supported (curved body)', () => {
    const t = generateTube({ width: 50, height: 120, diameter: 30 });
    expect(supports3DBox(t)).toBe(false);
    expect(() => foldBoxTo3D(t)).toThrow(/unsupported/);
  });
});
