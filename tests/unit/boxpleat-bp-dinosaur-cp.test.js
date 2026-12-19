'use strict';

/**
 * Dinosaur CP produced by BP Studio's own engine (oracle) for the
 * dinosaur-layout.json, converted to FOLD.
 *   BP oracle: LayoutController.getCP(square [-16,16]^2)
 *   - 378 CP lines: border 4, mountain 87, valley 86, auxiliary 201 (incl. 148 hinges)
 *   - our `origami kawasaki`: 40/40 vertices within tolerance
 *   - our `origami maekawa`: 37/40 (3 vertices with M=5/V=5 — auxiliary lines unassigned)
 */

const fs = require('fs');
const path = require('path');

describe('BP dinosaur CP artifact (dinosaur-cp.fold)', () => {
  const cp = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../../src/boxpleat/bp/dinosaur-cp.fold'), 'utf8')
  );

  test('213 vertices / 385 edges; assignments M 100 / V 90 / B 4 / U 191', () => {
    expect(cp.vertices_coords.length).toBe(213);
    expect(cp.edges_vertices.length).toBe(385);
    const counts = {};
    for (const a of cp.edges_assignment) counts[a] = (counts[a] || 0) + 1;
    expect(counts).toEqual({ M: 100, V: 90, B: 4, U: 191 });
  });

  test('faces_vertices present (174 planar faces) — pipeline PASS', () => {
    expect(cp.faces_vertices.length).toBe(174);
  });

  test('border edges span the square [-16,16]^2', () => {
    const borders = cp.edges_vertices.filter((_, i) => cp.edges_assignment[i] === 'B');
    expect(borders.length).toBe(4);
    const xs = cp.vertices_coords.map((p) => p[0]);
    const ys = cp.vertices_coords.map((p) => p[1]);
    expect(Math.min(...xs)).toBe(-16);
    expect(Math.max(...xs)).toBe(16);
    expect(Math.min(...ys)).toBe(-16);
    expect(Math.max(...ys)).toBe(16);
  });
});
