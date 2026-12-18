'use strict';

/**
 * Box-pleat solving — step 2: pleat construction (COrigami Appendix F.1.1).
 *
 * Implements the first three of the five filtering steps (the paper only
 * gives prose, no pseudo-code):
 *   1. a dense continuous orthogonal unit grid across the sheet
 *   2. split grid lines into discrete candidate segments at every
 *      intersection with hinges / ridges
 *   3. retain a segment if it is strictly perpendicular to an intersecting
 *      hinge, OR it passes through an X-shape vertex (4-ridge junction)
 *
 * Steps 4-5 (border re-introduction + iterative coverage) are NOT implemented.
 * M/V assignment is NOT implemented here.
 */

/** point -> "x,y" key (numbers rounded to 1e-6 to avoid float noise) */
function pkey(p) {
  return `${Math.round(p[0] * 1e6) / 1e6},${Math.round(p[1] * 1e6) / 1e6}`;
}

/**
 * For every integer grid line (vertical x=k and horizontal y=k, k=0..G),
 * collect the split points coming from intersecting CP edges.
 *
 * @returns {{vLines: Map<number, number[]>, hLines: Map<number, number[]>}}
 *   vLines[k] = sorted y values on x=k; hLines[k] = sorted x values on y=k
 */
function splitGridLines(cp, G) {
  const vLines = new Map();
  const hLines = new Map();
  for (let k = 0; k <= G; k++) {
    vLines.set(k, []);
    hLines.set(k, []);
  }
  const coords = cp.vertices_coords;
  for (const [ia, ib] of cp.edges_vertices) {
    const p = coords[ia];
    const q = coords[ib];
    const [x1, y1] = p;
    const [x2, y2] = q;
    const xmin = Math.min(x1, x2);
    const xmax = Math.max(x1, x2);
    const ymin = Math.min(y1, y2);
    const ymax = Math.max(y1, y2);

    // intersections with vertical grid lines x=k
    if (x1 === x2) {
      if (Number.isInteger(x1) && vLines.has(x1)) {
        vLines.get(x1).push(y1, y2);
      }
    } else {
      for (let k = Math.ceil(xmin); k <= Math.floor(xmax); k++) {
        const t = (k - x1) / (x2 - x1);
        if (t < 0 || t > 1) continue;
        const y = y1 + t * (y2 - y1);
        if (vLines.has(k)) vLines.get(k).push(y);
      }
    }

    // intersections with horizontal grid lines y=k
    if (y1 === y2) {
      if (Number.isInteger(y1) && hLines.has(y1)) {
        hLines.get(y1).push(x1, x2);
      }
    } else {
      for (let k = Math.ceil(ymin); k <= Math.floor(ymax); k++) {
        const t = (k - y1) / (y2 - y1);
        if (t < 0 || t > 1) continue;
        const x = x1 + t * (x2 - x1);
        if (hLines.has(k)) hLines.get(k).push(x);
      }
    }
  }
  const uniqSorted = (arr) => {
    const s = [...new Set(arr.map((v) => Math.round(v * 1e6) / 1e6))];
    s.sort((a, b) => a - b);
    return s;
  };
  for (const [k, arr] of vLines) vLines.set(k, uniqSorted(arr));
  for (const [k, arr] of hLines) hLines.set(k, uniqSorted(arr));
  return { vLines, hLines };
}

/**
 * Candidate segments from a sorted split-point list.
 * Returns [{axis:'v'|'h', k:number, a:number, b:number, mid:number}]
 */
function candidateSegments(vLines, hLines) {
  const out = [];
  for (const [k, ys] of vLines) {
    for (let i = 0; i + 1 < ys.length; i++) {
      if (ys[i + 1] > ys[i]) {
        out.push({ axis: 'v', k, a: ys[i], b: ys[i + 1], mid: (ys[i] + ys[i + 1]) / 2 });
      }
    }
  }
  for (const [k, xs] of hLines) {
    for (let i = 0; i + 1 < xs.length; i++) {
      if (xs[i + 1] > xs[i]) {
        out.push({ axis: 'h', k, a: xs[i], b: xs[i + 1], mid: (xs[i] + xs[i + 1]) / 2 });
      }
    }
  }
  return out;
}

/**
 * Classify candidate segments with COrigami F.1.1 step 3.
 *
 * - "strictly perpendicular to an intersecting hinge": a vertical candidate
 *   (along x=k) needs a horizontal hinge whose segment covers (k, mid);
 *   a horizontal candidate needs a vertical hinge covering (mid, k).
 * - "passes through an X-shape vertex": a vertex where 4+ ridges meet.
 *
 * @returns {{kept:Array, stats:Object}}
 */
function filterPleatCandidates(cp, vLines, hLines) {
  const coords = cp.vertices_coords;
  const hingeEdges = [];
  const ridgeDegree = new Map();

  for (let e = 0; e < cp.edges_vertices.length; e++) {
    const [ia, ib] = cp.edges_vertices[e];
    const kind = cp.edge_kind ? cp.edge_kind[e] : 'crease';
    const p = coords[ia];
    const q = coords[ib];
    if (kind === 'hinge') hingeEdges.push([p, q]);
    if (kind === 'ridge') {
      for (const idx of [ia, ib]) ridgeDegree.set(idx, (ridgeDegree.get(idx) || 0) + 1);
    }
  }
  const xVerts = [];
  for (const [idx, deg] of ridgeDegree) {
    if (deg >= 4) xVerts.push(coords[idx]);
  }

  const cands = candidateSegments(vLines, hLines);
  const kept = [];
  const stats = { candidates: cands.length, byHinge: 0, byXVertex: 0, dropped: 0 };

  for (const c of cands) {
    let ok = false;
    let why = null;
    if (c.axis === 'v') {
      // strictly perpendicular hinge crossing: horizontal hinge y=p[1] with
      // p[1] strictly inside (a,b) and x=k strictly inside the hinge span
      for (const [p, q] of hingeEdges) {
        if (p[1] === q[1] && p[1] > c.a && p[1] < c.b &&
            Math.min(p[0], q[0]) < c.k && c.k < Math.max(p[0], q[0])) {
          ok = true;
          why = 'hinge';
          break;
        }
      }
    } else {
      // vertical hinge x=p[0] with p[0] strictly inside (a,b), y=k strictly inside hinge span
      for (const [p, q] of hingeEdges) {
        if (p[0] === q[0] && p[0] > c.a && p[0] < c.b &&
            Math.min(p[1], q[1]) < c.k && c.k < Math.max(p[1], q[1])) {
          ok = true;
          why = 'hinge';
          break;
        }
      }
    }
    if (!ok) {
      for (const [vx, vy] of xVerts) {
        if (c.axis === 'v' && Math.abs(vx - c.k) < 1e-6 && vy >= c.a && vy <= c.b) {
          ok = true;
          why = 'xvertex';
          break;
        }
        if (c.axis === 'h' && Math.abs(vy - c.k) < 1e-6 && vx >= c.a && vx <= c.b) {
          ok = true;
          why = 'xvertex';
          break;
        }
      }
    }
    if (ok) {
      kept.push({ ...c, why });
      if (why === 'hinge') stats.byHinge++;
      else stats.byXVertex++;
    } else {
      stats.dropped++;
    }
  }

  return { kept, stats };
}

/**
 * Full step-2 entry point: split unit grid, filter, return pleat segments +
 * stats. Segments are returned as {axis,k,a,b,why}.
 */
function buildPleats(cp, G) {
  const { vLines, hLines } = splitGridLines(cp, G);
  const { kept, stats } = filterPleatCandidates(cp, vLines, hLines);
  return { pleats: kept, stats };
}

module.exports = {
  splitGridLines,
  candidateSegments,
  filterPleatCandidates,
  buildPleats,
  pkey,
};
