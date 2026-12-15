/**
 * Box fold → 3D mockup helper (2026-12-15)
 *
 * The packaging box templates are flat dielines (all vertices z=0, mixed M/V
 * assignments for the printed dieline convention). For a 3D mockup we want
 * the **closed box**.
 *
 * Strategy:
 *   1. Normalize every face polygon to the same winding (positive signed area).
 *   2. Treat every crease (M or V) as the same fold direction ("up").
 *   3. Run the existing kinematic FoldSimulator at 90°.
 *
 * For a convex box net, all folds going the same way closes the box. Measured
 * folded bounding boxes (default template inputs):
 *   folding-carton 100×60×30 → 100 × 60 × 30
 *   mailer        120×80×40 → 120 × 40 × 80
 *   pizza         300×300×40 → 300 × 40 × 300
 *   aircraft      200×100×60 → 200 × 100 × 60
 * `tube` is NOT supported (its body is a curved cylinder; FoldSimulator only
 * folds flat facets).
 */

const { FoldSimulator } = require('./fold-simulator');

function signedArea(vertices, face) {
  let s = 0;
  for (let i = 0; i < face.length; i++) {
    const a = vertices[face[i]];
    const b = vertices[face[(i + 1) % face.length]];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

/** Return a copy with all face polygons wound in the positive-area direction. */
function normalizeWinding(fold) {
  const vs = fold.vertices_coords || [];
  const faces = (fold.faces_vertices || []).map((f) =>
    signedArea(vs, f) >= 0 ? f.slice() : f.slice().reverse()
  );
  return Object.assign({}, fold, { faces_vertices: faces });
}

/** True when the template can be folded to a closed 3D box (tube is curved). */
function supports3DBox(fold) {
  return !!fold && fold.box_type !== 'tube' && Array.isArray(fold.faces_vertices) && fold.faces_vertices.length > 0;
}

/**
 * Fold a flat dieline into its closed 3D box form.
 * @param {Object} fold - FOLD dieline
 * @param {Object} [options] - { angle?: number (default 90), rootFace?: number (default 0) }
 * @returns {Object} FOLD with 3D vertices_coords
 */
function foldBoxTo3D(fold, options = {}) {
  if (!supports3DBox(fold)) {
    throw new Error('foldBoxTo3D: unsupported dieline (tube/empty)');
  }
  const angle = options.angle === undefined ? 90 : options.angle;
  const normalized = normalizeWinding(fold);
  const assignments = (fold.edges_assignment || []).map((a) =>
    a === 'M' || a === 'V' ? 'M' : a
  );
  const sim = new FoldSimulator(
    Object.assign({}, normalized, { edges_assignment: assignments }),
    { angle, rootFace: options.rootFace === undefined ? 0 : options.rootFace }
  );
  return sim.simulate(1.0);
}

module.exports = { foldBoxTo3D, normalizeWinding, supports3DBox, signedArea };
