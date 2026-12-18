'use strict';

/**
 * Box-pleat solving — step 1: the packing crease pattern (COrigami Fig. 5 step (1)).
 *
 * From a packing (GxG label grid, every cell -> flap id) build:
 *   - ridge creases: the straight skeleton of every rectangular region
 *     (45-degree diagonals from the 4 corners + the centre ridge line)
 *   - hinge creases: unit boundary segments between different regions
 *
 * Still MISSING (next steps): pleat construction (F.1.1) and the M/V
 * assignment (F.2/F.3 + greedy hinge solver). So edges here have no
 * assignment yet.
 */

/**
 * Straight skeleton of an axis-aligned rectangle.
 * @param {{x:number,y:number,w:number,h:number}} r
 * @returns {{segments:Array<[[number,number],[number,number]]>, ridgeEnds:Array<[number,number]>}}
 */
function rectangleStraightSkeleton(r) {
  const { x, y, w, h } = r;
  const segments = [];
  const corners = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
  if (w === h) {
    const c = [x + w / 2, y + h / 2];
    for (const p of corners) segments.push([p, c]);
    return { segments, ridgeEnds: [c] };
  }
  if (w < h) {
    const a = [x + w / 2, y + w / 2];
    const b = [x + w / 2, y + h - w / 2];
    segments.push([[x, y], a], [[x + w, y], a], [[x, y + h], b], [[x + w, y + h], b], [a, b]);
    return { segments, ridgeEnds: [a, b] };
  }
  // w > h
  const a = [x + h / 2, y + h / 2];
  const b = [x + w - h / 2, y + h / 2];
  segments.push([[x, y], a], [[x, y + h], a], [[x + w, y], b], [[x + w, y + h], b], [a, b]);
  return { segments, ridgeEnds: [a, b] };
}

/** Recover the grown rectangles (bounding box per label) from a label grid. */
function regionsFromLabels(labels) {
  const map = new Map();
  const G = labels.length;
  for (let y = 0; y < G; y++) {
    for (let x = 0; x < G; x++) {
      const id = labels[y][x];
      if (!id) continue;
      if (!map.has(id)) map.set(id, { id, minX: x, maxX: x, minY: y, maxY: y });
      const b = map.get(id);
      b.minX = Math.min(b.minX, x);
      b.maxX = Math.max(b.maxX, x);
      b.minY = Math.min(b.minY, y);
      b.maxY = Math.max(b.maxY, y);
    }
  }
  return [...map.values()].map((b) => ({
    id: b.id,
    x: b.minX,
    y: b.minY,
    w: b.maxX - b.minX + 1,
    h: b.maxY - b.minY + 1,
  }));
}

/**
 * Build the un-assigned packing crease pattern:
 *   ridges (straight skeletons) + hinges (region boundaries) + paper border.
 *
 * Returns { vertices_coords, edges_vertices, edges_assignment, edge_kind }
 * in FOLD-like shape. All edge assignments are 'U' (unassigned) for now.
 */
function buildPackingCP(labels) {
  const G = labels.length;
  const vIndex = new Map();
  const vertices = [];
  const getV = (p) => {
    const key = `${p[0]},${p[1]}`;
    if (vIndex.has(key)) return vIndex.get(key);
    const i = vertices.length;
    vertices.push([p[0], p[1], 0]);
    vIndex.set(key, i);
    return i;
  };
  const edges = [];
  const kinds = [];
  const seen = new Set();
  const addEdge = (a, b, kind) => {
    const ia = getV(a);
    const ib = getV(b);
    if (ia === ib) return;
    const key = ia < ib ? `${ia}-${ib}` : `${ib}-${ia}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push([ia, ib]);
    kinds.push(kind);
  };

  const regions = regionsFromLabels(labels);
  for (const r of regions) {
    const sk = rectangleStraightSkeleton(r);
    for (const [a, b] of sk.segments) addEdge(a, b, 'ridge');
  }

  // hinges: unit boundary segments between different regions
  for (let y = 0; y < G; y++) {
    for (let x = 0; x < G; x++) {
      const l = labels[y][x];
      if (!l) continue;
      if (x + 1 < G && labels[y][x + 1] && labels[y][x + 1] !== l) {
        addEdge([x + 1, y], [x + 1, y + 1], 'hinge');
      }
      if (y + 1 < G && labels[y + 1][x] && labels[y + 1][x] !== l) {
        addEdge([x, y + 1], [x + 1, y + 1], 'hinge');
      }
    }
  }

  // paper border
  addEdge([0, 0], [G, 0], 'border');
  addEdge([G, 0], [G, G], 'border');
  addEdge([G, G], [0, G], 'border');
  addEdge([0, G], [0, 0], 'border');

  return {
    vertices_coords: vertices,
    edges_vertices: edges,
    edges_assignment: edges.map(() => 'U'),
    edge_kind: kinds,
    regions,
  };
}

module.exports = {
  rectangleStraightSkeleton,
  regionsFromLabels,
  buildPackingCP,
};
