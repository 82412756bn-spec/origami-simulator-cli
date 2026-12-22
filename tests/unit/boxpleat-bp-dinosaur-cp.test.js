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
  const fixed = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../../src/boxpleat/bp/dinosaur-cp.maekawa-fixed.fold'), 'utf8')
  );

  test('213 vertices / 385 edges; assignments M 100 / V 90 / B 4 / U 191', () => {
    expect(cp.vertices_coords.length).toBe(213);
    expect(cp.edges_vertices.length).toBe(385);
    const counts = {};
    for (const a of cp.edges_assignment) counts[a] = (counts[a] || 0) + 1;
    expect(counts).toEqual({ M: 100, V: 90, B: 4, U: 191 });
  });

  test('faces_vertices present (173 planar faces — face 173 bbox removed, 0 overlaps)', () => {
    expect(cp.faces_vertices.length).toBe(173);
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

  test('maekawa-fixed variant: 12 flipped edges, all-M/V interior vertices satisfy |M-V|=2', () => {
    expect(fixed.vertices_coords.length).toBe(cp.vertices_coords.length);
    expect(fixed.edges_vertices.length).toBe(cp.edges_vertices.length);
    let diff = 0;
    for (let i = 0; i < cp.edges_assignment.length; i++) {
      if (cp.edges_assignment[i] !== fixed.edges_assignment[i]) diff++;
    }
    expect(diff).toBe(12);

    const V = fixed.vertices_coords.length;
    const adj = Array.from({ length: V }, () => []);
    fixed.edges_vertices.forEach(([a, b], i) => { adj[a].push(i); adj[b].push(i); });
    let checked = 0, bad = 0;
    for (let v = 0; v < V; v++) {
      if (adj[v].length < 2) continue;
      const [x, y] = fixed.vertices_coords[v];
      if (Math.abs(x) === 16 || Math.abs(y) === 16) continue;
      const inc = adj[v].map((e) => fixed.edges_assignment[e]);
      if (inc.some((a) => a === 'U' || a === 'B')) continue;
      checked++;
      const m = inc.filter((a) => a === 'M').length;
      const vv = inc.length - m;
      if (Math.abs(m - vv) !== 2) bad++;
    }
    expect(checked).toBe(44);
    expect(bad).toBe(0);
  });

  test('our computed device drawRidges + axisParallels (40 lines) are all covered by BP CP', () => {
    const { Line, Point } = require('../../src/boxpleat/bp/geometry');
    const { buildTree } = require('../../src/boxpleat/bp/tree');
    const JT = require('../../src/boxpleat/bp/junctionTask');
    const C = require('../../src/boxpleat/bp/configuration');
    const S = require('../../src/boxpleat/bp/stretch');

    const cpEdges = cp.edges_vertices.map(
      ([i, j]) => new Line(new Point(...cp.vertices_coords[i]), new Point(...cp.vertices_coords[j]))
    );
    const covered = (line) => {
      const pts = [line.p1, line.p2,
        new Point((line.p1.x + line.p2.x) / 2, (line.p1.y + line.p2.y) / 2)];
      return pts.every((p) => cpEdges.some((e) => e.$lineContains(p) && e.$contains(p, true)));
    };

    const radii = [3, 5, 4, 4, 4, 4];
    const pos = [{ x: 0, y: 0 }, { x: -6, y: -9 }, { x: 11, y: 1 }, { x: 1, y: -3 }, { x: 5, y: -5 }, { x: 4, y: 8 }];
    const t = buildTree(
      pos.map((p, i) => ({ n1: 0, n2: i + 1, length: radii[i] })),
      pos.map((p, i) => ({ id: i + 1, x: p.x, y: p.y, width: 0, height: 0 }))
    );
    const js = JT.computeJunctions(t).filter((j) => j.$valid);
    let tot = 0, hit = 0;
    for (const st of S.buildStretches(js)) {
      const repo = new C.Repository(st.junctions, t);
      repo.$complete();
      const pat = repo.$configurations[0].$patterns[0];
      for (const d of pat.$devices) {
        for (const [p1, p2] of [...d.$drawRidges, ...d.$axisParallels]) {
          tot++;
          if (covered(new Line(new Point(p1.x, p1.y), new Point(p2.x, p2.y)))) hit++;
        }
      }
    }
    expect(tot).toBe(40);
    expect(hit).toBe(40);
  });
});
