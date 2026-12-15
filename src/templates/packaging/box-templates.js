/**
 * Box Template Generator v2
 * Generates packaging box dielines with PHYSICAL fold angles
 *
 * Key insight: When thickness t > 0, fold angles are constrained:
 * - Mountain: 90° < θ < 180°
 * - Valley: -180° < θ < -90°
 * - Thickness → 0: θ → ±180°
 */

const { validateDieline } = require('./validator');

// Default thickness in mm (standard cardboard ~1mm)
const DEFAULT_THICKNESS = 1.0;

/**
 * Calculate fold angle based on thickness
 * @param {number} thickness - Material thickness in mm
 * @param {string} type - 'M' (mountain) or 'V' (valley)
 * @returns {number} Fold angle in degrees
 */
function calculateFoldAngle(thickness, type = 'M') {
  // For physical material with thickness:
  // - Mountain fold angle approaches 180° as thickness → 0
  // - With actual thickness, angle is reduced
  // Typical box cardboard: fold angle ~150-170°
  const baseAngle = type === 'M' ? 180 : -180;

  if (thickness <= 0) {
    return baseAngle; // Perfect thin sheet
  }

  // With thickness, the fold angle is reduced
  // Empirical formula: angle reduction based on thickness
  const reduction = Math.min(thickness * 3, 30); // Max 30° reduction
  return type === 'M' ? (baseAngle - reduction) : (baseAngle + reduction);
}

/**
 * Generate a real tuck-end folding carton dieline (rebuilt 2026-12-15, v3)
 *
 * Previously this was a placeholder: one rectangle + two side flaps
 * (8 vertices / 10 edges / 1 face). The layout below is a real straight
 * tuck-end carton (牙膏盒式):
 *
 *           [dustL][  top tuck + tongue  ][dustR]
 *   +-------+-------+-------+-------+--------+
 *   | back  | left  | front | right | glue   |
 *   +-------+-------+-------+-------+--------+
 *           [dustL][bottom tuck+tongue][dustR]
 *
 *   - 4 wall panels: back(W) · left(D) · front(W) · right(D), height H
 *   - glue tab G  = clamp(D*0.5, 8, 20)  (on the right edge, fold = V)
 *   - dust flaps F = max(8, D*0.55)  (on the side panels, top & bottom)
 *   - tuck lid panel D + tongue TL = max(6, D*0.5) (top: front panel; bottom: back panel)
 *   - tongue corners chamfered by TC = min(W*0.08, D*0.3)
 *
 * All polygons are closed faces in the flat sheet. Shared edges become
 * creases (M, except the glue tab fold = V); outer edges are cuts (B).
 * Coordinates in mm, y grows downward; all coordinates are >= 0.
 *
 * @param {Object} options - { width, height, depth, thickness } in mm
 * @returns {Object} FOLD format dieline
 */
function generateFoldingCarton({ width = 100, height = 60, depth = 30, thickness = DEFAULT_THICKNESS }) {
  const W = width;
  const H = height;
  const D = depth;

  const G = Math.max(8, Math.min(20, D * 0.5)); // glue tab width
  const F = Math.max(8, D * 0.55);              // dust flap height
  const TL = Math.max(6, D * 0.5);              // tuck tongue length
  const TC = Math.min(W * 0.08, D * 0.3);       // tongue corner chamfer

  // x positions of the wall strip
  const X0 = 0;
  const X1 = W;
  const X2 = W + D;
  const X3 = 2 * W + D;
  const X4 = 2 * W + 2 * D;
  const X5 = X4 + G;

  // y positions (non-negative): top edge of walls = YT, bottom edge = YB
  const YT = D + TL;
  const YB = YT + H;

  // Every entry is a closed polygon (face) on the flat sheet.
  const parts = [
    // walls + glue tab
    { name: 'back',  poly: [[X0, YT], [X1, YT], [X1, YB], [X0, YB]] },
    { name: 'left',  poly: [[X1, YT], [X2, YT], [X2, YB], [X1, YB]] },
    { name: 'front', poly: [[X2, YT], [X3, YT], [X3, YB], [X2, YB]] },
    { name: 'right', poly: [[X3, YT], [X4, YT], [X4, YB], [X3, YB]] },
    { name: 'glue',  poly: [[X4, YT], [X5, YT], [X5, YB], [X4, YB]] },

    // top flaps (y < YT)
    { name: 'top-dust-l', poly: [[X1, YT], [X2, YT], [X2, YT - F], [X1, YT - F]] },
    { name: 'top-tuck',   poly: [[X2, YT], [X3, YT], [X3, YT - D], [X2, YT - D]] },
    { name: 'top-tongue', poly: [[X2, YT - D], [X3, YT - D], [X3 - TC, YT - D - TL], [X2 + TC, YT - D - TL]] },
    { name: 'top-dust-r', poly: [[X3, YT], [X4, YT], [X4, YT - F], [X3, YT - F]] },

    // bottom flaps (y > YB)
    { name: 'bottom-dust-l', poly: [[X1, YB], [X2, YB], [X2, YB + F], [X1, YB + F]] },
    { name: 'bottom-tuck',   poly: [[X0, YB], [X1, YB], [X1, YB + D], [X0, YB + D]] },
    { name: 'bottom-tongue', poly: [[X0, YB + D], [X1, YB + D], [X1 - TC, YB + D + TL], [X0 + TC, YB + D + TL]] },
    { name: 'bottom-dust-r', poly: [[X3, YB], [X4, YB], [X4, YB + F], [X3, YB + F]] },
  ];

  // Deduplicate vertices
  const vertexMap = new Map();
  const vertices = [];
  const vid = (x, y) => {
    const rx = Math.round(x * 1000) / 1000;
    const ry = Math.round(y * 1000) / 1000;
    const k = `${rx},${ry}`;
    if (!vertexMap.has(k)) {
      vertexMap.set(k, vertices.length);
      vertices.push([rx, ry, 0]);
    }
    return vertexMap.get(k);
  };

  const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const edgeMap = new Map(); // key -> {a, b, count}
  const faces_vertices = [];

  for (const part of parts) {
    const idx = part.poly.map(([x, y]) => vid(x, y));
    faces_vertices.push(idx);
    for (let i = 0; i < idx.length; i++) {
      const a = idx[i];
      const b = idx[(i + 1) % idx.length];
      if (a === b) continue;
      const k = edgeKey(a, b);
      if (!edgeMap.has(k)) {
        edgeMap.set(k, { a: Math.min(a, b), b: Math.max(a, b), count: 0 });
      }
      edgeMap.get(k).count += 1;
    }
  }

  // Glue tab fold line (x = X4, from YT to YB) is the one V crease.
  const glueFoldKey = edgeKey(vid(X4, YT), vid(X4, YB));

  const edges_vertices = [];
  const edges_assignment = [];
  const edges_foldAngle = [];

  for (const [k, e] of edgeMap) {
    const isCrease = e.count >= 2;
    const assignment = isCrease ? (k === glueFoldKey ? 'V' : 'M') : 'B';
    edges_vertices.push([e.a, e.b]);
    edges_assignment.push(assignment);
    edges_foldAngle.push(assignment === 'B' ? 0 : calculateFoldAngle(thickness, assignment));
  }

  return {
    file_spec: 1.1,
    file_creator: 'OrigamiSimulator CLI Box Template Generator v3',
    file_classes: ['singleModel'],
    frame_title: `Folding Carton ${width}×${height}×${depth}mm (t=${thickness}mm)`,
    vertices_coords: vertices,
    edges_vertices,
    faces_vertices,
    edges_assignment,
    edges_foldAngle,
    box_dimensions: { width, height, depth },
    thickness,
    box_type: 'folding-carton',
    dieline_parts: parts.map((p) => p.name),
  };
}

/**
 * Generate a real tuck-top mailer box dieline (rebuilt 2026-12-15, v3)
 *
 * Previously a placeholder: 12 vertices / 14 edges / 1 face (a rectangle with
 * two skewed flaps). The layout below is a standard tuck-top mailer box
 * (邮寄盒 / e-commerce mailer):
 *
 *                      +----------------------+
 *                      |   lid tuck (chamfer) |
 *        +------------------------------+----+------+
 *        | dust |        lid (W x D)     | dust      |
 *        +------------------------------+-----------+
 *        | left |    back wall (H)      | right     |
 *        +------+------------------------------+-----+
 *        | left |       base (W x D)       | right   |
 *        | wall |                          | wall    |
 *        +------+------------------------------+-----+
 *               |     front wall (H)        |
 *               +---------------------------+
 *
 *   - base W x D, four walls of height H (left/right attached to base sides)
 *   - back wall continues into the lid (W x D), then a tuck flap (tuckLen + chamfer)
 *   - the lid has 2 dust flaps on its left/right edges (fold = V)
 *
 * All polygons are closed faces on the flat sheet. Shared edges become
 * creases (M, except the two lid-dust folds = V); outer edges are cuts (B).
 * Coordinates in mm, y grows downward, all coordinates >= 0.
 */
function generateMailerBox({ width = 120, height = 80, depth = 40, thickness = DEFAULT_THICKNESS }) {
  const W = width;
  const H = height;
  const D = depth;

  const TL = Math.max(10, H * 0.65);                 // lid tuck flap length
  const TC = Math.min(W * 0.06, TL * 0.3);            // tuck chamfer
  const FD = Math.max(8, Math.min(D, H * 0.6));       // lid dust flap width

  // x coordinates (offset by H so the left wall starts at x = 0)
  const X0 = H;             // base left / wall attach
  const X1 = H + W;         // base right
  const X2 = H + W + H;     // right wall outer edge

  // y coordinates
  const YT = H + D + TL;    // top edge of the base (= bottom edge of back wall)
  const YB = YT + D;        // bottom edge of the base (= top edge of front wall)
  const YF = YB + H;        // bottom of front wall
  const YLID = TL;          // top edge of the lid (below tuck)
  const YD = YLID + D;      // bottom edge of the lid (= top edge of back wall)

  const parts = [
    { name: 'base',          poly: [[X0, YT], [X1, YT], [X1, YB], [X0, YB]] },
    { name: 'back',          poly: [[X0, YD], [X1, YD], [X1, YT], [X0, YT]] },
    { name: 'front',         poly: [[X0, YB], [X1, YB], [X1, YF], [X0, YF]] },
    { name: 'left',          poly: [[X0 - H, YT], [X0, YT], [X0, YB], [X0 - H, YB]] },
    { name: 'right',         poly: [[X1, YT], [X2, YT], [X2, YB], [X1, YB]] },
    { name: 'lid',           poly: [[X0, YLID], [X1, YLID], [X1, YD], [X0, YD]] },
    { name: 'lid-tuck',      poly: [[X0, YLID], [X1, YLID], [X1 - TC, 0], [X0 + TC, 0]] },
    { name: 'lid-dust-left', poly: [[X0 - FD, YLID], [X0, YLID], [X0, YD], [X0 - FD, YD]] },
    { name: 'lid-dust-right', poly: [[X1, YLID], [X1 + FD, YLID], [X1 + FD, YD], [X1, YD]] },
  ];

  // Dedupe vertices
  const vertexMap = new Map();
  const vertices = [];
  const vid = (x, y) => {
    const rx = Math.round(x * 1000) / 1000;
    const ry = Math.round(y * 1000) / 1000;
    const k = `${rx},${ry}`;
    if (!vertexMap.has(k)) {
      vertexMap.set(k, vertices.length);
      vertices.push([rx, ry, 0]);
    }
    return vertexMap.get(k);
  };

  const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const edgeMap = new Map();
  const faces_vertices = [];

  for (const part of parts) {
    const idx = part.poly.map(([x, y]) => vid(x, y));
    faces_vertices.push(idx);
    for (let i = 0; i < idx.length; i++) {
      const a = idx[i];
      const b = idx[(i + 1) % idx.length];
      if (a === b) continue;
      const k = edgeKey(a, b);
      if (!edgeMap.has(k)) edgeMap.set(k, { a: Math.min(a, b), b: Math.max(a, b), count: 0 });
      edgeMap.get(k).count += 1;
    }
  }

  // Lid dust flaps fold = V (fold inward); everything else shared = M
  const dustLeftKey = edgeKey(vid(X0, YLID), vid(X0, YD));
  const dustRightKey = edgeKey(vid(X1, YLID), vid(X1, YD));

  const edges_vertices = [];
  const edges_assignment = [];
  const edges_foldAngle = [];
  for (const [k, e] of edgeMap) {
    const isCrease = e.count >= 2;
    const assignment = isCrease
      ? ((k === dustLeftKey || k === dustRightKey) ? 'V' : 'M')
      : 'B';
    edges_vertices.push([e.a, e.b]);
    edges_assignment.push(assignment);
    edges_foldAngle.push(assignment === 'B' ? 0 : calculateFoldAngle(thickness, assignment));
  }

  return {
    file_spec: 1.1,
    file_creator: 'OrigamiSimulator CLI Box Template Generator v3',
    file_classes: ['singleModel'],
    frame_title: `Mailer Box ${width}×${height}×${depth}mm (t=${thickness}mm)`,
    vertices_coords: vertices,
    edges_vertices,
    faces_vertices,
    edges_assignment,
    edges_foldAngle,
    box_dimensions: { width, height, depth },
    thickness,
    box_type: 'mailer',
    dieline_parts: parts.map((p) => p.name),
  };
}

/**
 * Generate a real one-piece pizza box dieline (rebuilt 2026-12-15, v3)
 *
 * Previously a placeholder: 2 nested squares (8 vertices / 12 edges / 2 faces).
 * The layout below is a one-piece clamshell pizza box (hinge at the back wall):
 *
 *        +------------------------+
 *        |   lid tuck flap (TL)   |
 *        +------------------------+
 *        |   lid (W x D)          |
 *   +----+------------------------+----+
 *   | L  |   back wall (H)        | R  |   <- lid dust tabs attach to lid sides
 *   |    +------------------------+    |
 *   |    |   base (W x D)         |    |
 *   |    +------------------------+    |
 *   |    |   front wall (H)       |    |
 *   +----+------------------------+----+
 *
 *   - parameters: width W, height D (base depth), depth H (wall height)
 *   - lid has 2 side dust tabs (fold = V), everything else shared = M
 *   - coordinates in mm, y grows downward, all coordinates >= 0
 */
function generatePizzaBox({ width = 300, height = 300, depth = 40, thickness = DEFAULT_THICKNESS }) {
  const W = width;
  const D = height;  // base depth
  const H = depth;   // wall height (kept as "depth" for backwards compatibility)

  const TL = Math.max(10, H);            // lid tuck flap height
  const ST = Math.max(8, Math.min(D, H * 0.6)); // lid side dust tab width

  const X0 = H;        // base left
  const X1 = H + W;    // base right

  const YTUCK = TL;
  const YLID0 = TL;
  const YLID1 = TL + D;
  const YBACK1 = YLID1 + H;
  const YB0 = YBACK1;
  const YB1 = YB0 + D;
  const YF0 = YB1;
  const YF1 = YF0 + H;

  const parts = [
    { name: 'lid-tuck', poly: [[X0, 0], [X1, 0], [X1, YTUCK], [X0, YTUCK]] },
    { name: 'lid', poly: [[X0, YLID0], [X1, YLID0], [X1, YLID1], [X0, YLID1]] },
    { name: 'back', poly: [[X0, YLID1], [X1, YLID1], [X1, YBACK1], [X0, YBACK1]] },
    { name: 'base', poly: [[X0, YB0], [X1, YB0], [X1, YB1], [X0, YB1]] },
    { name: 'front', poly: [[X0, YF0], [X1, YF0], [X1, YF1], [X0, YF1]] },
    { name: 'left', poly: [[X0 - H, YB0], [X0, YB0], [X0, YB1], [X0 - H, YB1]] },
    { name: 'right', poly: [[X1, YB0], [X1 + H, YB0], [X1 + H, YB1], [X1, YB1]] },
    { name: 'lid-dust-left', poly: [[X0 - ST, YLID0], [X0, YLID0], [X0, YLID1], [X0 - ST, YLID1]] },
    { name: 'lid-dust-right', poly: [[X1, YLID0], [X1 + ST, YLID0], [X1 + ST, YLID1], [X1, YLID1]] },
  ];

  const vertexMap = new Map();
  const vertices = [];
  const vid = (x, y) => {
    const rx = Math.round(x * 1000) / 1000;
    const ry = Math.round(y * 1000) / 1000;
    const k = `${rx},${ry}`;
    if (!vertexMap.has(k)) {
      vertexMap.set(k, vertices.length);
      vertices.push([rx, ry, 0]);
    }
    return vertexMap.get(k);
  };
  const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const edgeMap = new Map();
  const faces_vertices = [];

  for (const part of parts) {
    const idx = part.poly.map(([x, y]) => vid(x, y));
    faces_vertices.push(idx);
    for (let i = 0; i < idx.length; i++) {
      const a = idx[i];
      const b = idx[(i + 1) % idx.length];
      if (a === b) continue;
      const k = edgeKey(a, b);
      if (!edgeMap.has(k)) edgeMap.set(k, { a: Math.min(a, b), b: Math.max(a, b), count: 0 });
      edgeMap.get(k).count += 1;
    }
  }

  const dustLeftKey = edgeKey(vid(X0, YLID0), vid(X0, YLID1));
  const dustRightKey = edgeKey(vid(X1, YLID0), vid(X1, YLID1));

  const edges_vertices = [];
  const edges_assignment = [];
  const edges_foldAngle = [];
  for (const [k, e] of edgeMap) {
    const isCrease = e.count >= 2;
    const assignment = isCrease
      ? ((k === dustLeftKey || k === dustRightKey) ? 'V' : 'M')
      : 'B';
    edges_vertices.push([e.a, e.b]);
    edges_assignment.push(assignment);
    edges_foldAngle.push(assignment === 'B' ? 0 : calculateFoldAngle(thickness, assignment));
  }

  return {
    file_spec: 1.1,
    file_creator: 'OrigamiSimulator CLI Box Template Generator v3',
    file_classes: ['singleModel'],
    frame_title: `Pizza Box ${width}×${height}×${depth}mm (t=${thickness}mm)`,
    vertices_coords: vertices,
    edges_vertices,
    faces_vertices,
    edges_assignment,
    edges_foldAngle,
    box_dimensions: { width, height, depth },
    thickness,
    box_type: 'pizza',
    dieline_parts: parts.map((p) => p.name),
  };
}

/**
 * Generate a real cylindrical tube box dieline (rebuilt 2026-12-15, v3)
 *
 * Previously a placeholder: a 12-gon ring (12 vertices / 12 edges) that could
 * not actually be folded into a tube. New layout = flattened cylinder body
 * (circumference = π·diameter) + glue tab + 12 top/bottom fold-in flaps:
 *
 *        [12 top trapezoid flaps]
 *        +------------------------+----+
 *        |   body  (C x H)        |glue|
 *        +------------------------+----+
 *        [12 bottom trapezoid flaps]
 *
 *   - width = circumference C = π*D (approx), height = H
 *   - glue tab G = clamp(D*0.5, 8, 20), fold = V
 *   - 12 top + 12 bottom flaps (trapezoids, fold = M) — fold inward to close
 *   - body polygon carries collinear vertices at each flap boundary so the
 *     per-segment fold edges are shared exactly
 *
 * Coordinates mm, y grows downward, all coordinates >= 0.
 */
function generateTube({ width = 50, height = 120, diameter = 30, thickness = DEFAULT_THICKNESS }) {
  const D = diameter;
  const H = height;
  const N = 12;
  const C = Math.PI * D;      // flattened circumference
  const segW = C / N;
  const G = Math.max(8, Math.min(20, D * 0.5));
  const FH = D * 0.5;         // flap height
  const taper = segW * 0.18;
  const YT = FH;
  const YB = YT + H;

  const parts = [];

  // body polygon (N+1 top pts + right bottom + N bottom pts → 2N+2 edges)
  const bodyPoly = [];
  for (let i = 0; i <= N; i++) bodyPoly.push([i * segW, YT]);
  bodyPoly.push([C, YB]);
  for (let i = N - 1; i >= 0; i--) bodyPoly.push([i * segW, YB]);
  parts.push({ name: 'body', poly: bodyPoly });

  // glue tab on the right edge
  parts.push({ name: 'glue', poly: [[C, YT], [C + G, YT], [C + G, YB], [C, YB]] });

  // top and bottom flaps
  for (let i = 0; i < N; i++) {
    const x0 = i * segW;
    const x1 = (i + 1) * segW;
    parts.push({
      name: `top-flap-${String(i + 1).padStart(2, '0')}`,
      poly: [[x0, YT], [x1, YT], [x1 - taper, YT - FH], [x0 + taper, YT - FH]],
    });
  }
  for (let i = 0; i < N; i++) {
    const x0 = i * segW;
    const x1 = (i + 1) * segW;
    parts.push({
      name: `bottom-flap-${String(i + 1).padStart(2, '0')}`,
      poly: [[x0, YB], [x1, YB], [x1 - taper, YB + FH], [x0 + taper, YB + FH]],
    });
  }

  const vertexMap = new Map();
  const vertices = [];
  const vid = (x, y) => {
    const rx = Math.round(x * 1000) / 1000;
    const ry = Math.round(y * 1000) / 1000;
    const k = `${rx},${ry}`;
    if (!vertexMap.has(k)) {
      vertexMap.set(k, vertices.length);
      vertices.push([rx, ry, 0]);
    }
    return vertexMap.get(k);
  };
  const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const edgeMap = new Map();
  const faces_vertices = [];

  for (const part of parts) {
    const idx = part.poly.map(([x, y]) => vid(x, y));
    faces_vertices.push(idx);
    for (let i = 0; i < idx.length; i++) {
      const a = idx[i];
      const b = idx[(i + 1) % idx.length];
      if (a === b) continue;
      const k = edgeKey(a, b);
      if (!edgeMap.has(k)) edgeMap.set(k, { a: Math.min(a, b), b: Math.max(a, b), count: 0 });
      edgeMap.get(k).count += 1;
    }
  }

  const glueFoldKey = edgeKey(vid(C, YT), vid(C, YB));

  const edges_vertices = [];
  const edges_assignment = [];
  const edges_foldAngle = [];
  for (const [k, e] of edgeMap) {
    const isCrease = e.count >= 2;
    const assignment = isCrease ? (k === glueFoldKey ? 'V' : 'M') : 'B';
    edges_vertices.push([e.a, e.b]);
    edges_assignment.push(assignment);
    edges_foldAngle.push(assignment === 'B' ? 0 : calculateFoldAngle(thickness, assignment));
  }

  return {
    file_spec: 1.1,
    file_creator: 'OrigamiSimulator CLI Box Template Generator v3',
    file_classes: ['singleModel'],
    frame_title: `Tube ${diameter}×${height}mm (t=${thickness}mm)`,
    vertices_coords: vertices,
    edges_vertices,
    faces_vertices,
    edges_assignment,
    edges_foldAngle,
    box_dimensions: { width, height, depth: diameter, diameter },
    thickness,
    box_type: 'tube',
    dieline_parts: parts.map((p) => p.name),
  };
}

/**
 * Generate a real aircraft box (飞机盒 / tube with top & bottom tuck + wing tabs)
 * dieline (rebuilt 2026-12-15, v3)
 *
 * Previously a placeholder: 12 vertices / 20 edges / 1 face.
 * New layout = 4-wall tube strip with a glue tab, top tuck lid on the front
 * panel, bottom tuck lid on the back panel, and "airplane wings" on both
 * lids' left/right edges (fold inward, lock the lid):
 *
 *                 [top wing-l][ top lid + tongue ][top wing-r]
 *   +------+------+------+------+--------+
 *   | back | left | front| right|  glue  |
 *   +------+------+------+------+--------+
 *      [bot wing-l][ bottom lid + tongue ][bot wing-r]
 *
 *   - 4 walls: back(W) · left(D) · front(W) · right(D), height H
 *   - glue tab G = clamp(D*0.5, 8, 20)        (fold = V)
 *   - top lid + tongue: TL = max(10, D*0.5), corner chamfer TC = min(W*0.06, TL*0.3)
 *   - bottom lid + tongue: same, attached to back panel
 *   - 4 wing tabs: WW = max(8, H*0.45) on both lids' left/right edges (fold = V)
 *
 * All polygons are closed faces on the flat sheet; shared edges become creases
 * (M except glue + wings = V); outer edges are cuts (B). Coordinates mm, y
 * grows downward, all coordinates >= 0.
 */
function generateAircraftBox({ width = 200, height = 100, depth = 60, thickness = DEFAULT_THICKNESS }) {
  const W = width;
  const H = height;
  const D = depth;

  const G = Math.max(8, Math.min(20, D * 0.5));    // glue tab
  const TL = Math.max(10, D * 0.5);                 // tongue length (top & bottom)
  const TC = Math.min(W * 0.06, TL * 0.3);          // tongue corner chamfer
  const WW = Math.max(8, H * 0.45);                 // wing tab width

  const XOFF = WW;
  const X0 = XOFF;
  const X1 = X0 + W;
  const X2 = X1 + D;
  const X3 = X2 + W;
  const X4 = X3 + D;
  const X5 = X4 + G;

  const YT = D + TL;    // top edge of wall strip
  const YB = YT + H;    // bottom edge of wall strip

  const parts = [
    // wall strip + glue tab
    { name: 'back',  poly: [[X0, YT], [X1, YT], [X1, YB], [X0, YB]] },
    { name: 'left',  poly: [[X1, YT], [X2, YT], [X2, YB], [X1, YB]] },
    { name: 'front', poly: [[X2, YT], [X3, YT], [X3, YB], [X2, YB]] },
    { name: 'right', poly: [[X3, YT], [X4, YT], [X4, YB], [X3, YB]] },
    { name: 'glue',  poly: [[X4, YT], [X5, YT], [X5, YB], [X4, YB]] },

    // top lid on front panel
    { name: 'top-lid', poly: [[X2, YT], [X3, YT], [X3, YT - D], [X2, YT - D]] },
    { name: 'top-tongue', poly: [[X2, YT - D], [X3, YT - D], [X3 - TC, YT - D - TL], [X2 + TC, YT - D - TL]] },
    { name: 'top-wing-left',  poly: [[X2 - WW, YT - D], [X2, YT - D], [X2, YT], [X2 - WW, YT]] },
    { name: 'top-wing-right', poly: [[X3, YT - D], [X3 + WW, YT - D], [X3 + WW, YT], [X3, YT]] },

    // bottom lid on back panel
    { name: 'bottom-lid', poly: [[X0, YB], [X1, YB], [X1, YB + D], [X0, YB + D]] },
    { name: 'bottom-tongue', poly: [[X0, YB + D], [X1, YB + D], [X1 - TC, YB + D + TL], [X0 + TC, YB + D + TL]] },
    { name: 'bottom-wing-left',  poly: [[X0 - WW, YB], [X0, YB], [X0, YB + D], [X0 - WW, YB + D]] },
    { name: 'bottom-wing-right', poly: [[X1, YB], [X1 + WW, YB], [X1 + WW, YB + D], [X1, YB + D]] },
  ];

  const vertexMap = new Map();
  const vertices = [];
  const vid = (x, y) => {
    const rx = Math.round(x * 1000) / 1000;
    const ry = Math.round(y * 1000) / 1000;
    const k = `${rx},${ry}`;
    if (!vertexMap.has(k)) {
      vertexMap.set(k, vertices.length);
      vertices.push([rx, ry, 0]);
    }
    return vertexMap.get(k);
  };
  const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const edgeMap = new Map();
  const faces_vertices = [];

  for (const part of parts) {
    const idx = part.poly.map(([x, y]) => vid(x, y));
    faces_vertices.push(idx);
    for (let i = 0; i < idx.length; i++) {
      const a = idx[i];
      const b = idx[(i + 1) % idx.length];
      if (a === b) continue;
      const k = edgeKey(a, b);
      if (!edgeMap.has(k)) edgeMap.set(k, { a: Math.min(a, b), b: Math.max(a, b), count: 0 });
      edgeMap.get(k).count += 1;
    }
  }

  // V creases: glue tab fold + 4 wing folds
  const vKeys = new Set([
    edgeKey(vid(X4, YT), vid(X4, YB)),
    edgeKey(vid(X2, YT - D), vid(X2, YT)),      // top-wing-left fold
    edgeKey(vid(X3, YT - D), vid(X3, YT)),      // top-wing-right fold
    edgeKey(vid(X0, YB), vid(X0, YB + D)),      // bottom-wing-left fold
    edgeKey(vid(X1, YB), vid(X1, YB + D)),      // bottom-wing-right fold
  ]);

  const edges_vertices = [];
  const edges_assignment = [];
  const edges_foldAngle = [];
  for (const [k, e] of edgeMap) {
    const isCrease = e.count >= 2;
    const assignment = isCrease ? (vKeys.has(k) ? 'V' : 'M') : 'B';
    edges_vertices.push([e.a, e.b]);
    edges_assignment.push(assignment);
    edges_foldAngle.push(assignment === 'B' ? 0 : calculateFoldAngle(thickness, assignment));
  }

  return {
    file_spec: 1.1,
    file_creator: 'OrigamiSimulator CLI Box Template Generator v3',
    file_classes: ['singleModel'],
    frame_title: `Aircraft Box ${width}×${height}×${depth}mm (t=${thickness}mm)`,
    vertices_coords: vertices,
    edges_vertices,
    faces_vertices,
    edges_assignment,
    edges_foldAngle,
    box_dimensions: { width, height, depth },
    thickness,
    box_type: 'aircraft',
    dieline_parts: parts.map((p) => p.name),
  };
}

/**
 * Get all available template generators
 */
function getTemplateGenerators() {
  return {
    'folding-carton': generateFoldingCarton,
    'carton': generateFoldingCarton,
    'mailer': generateMailerBox,
    'mailer-box': generateMailerBox,
    'pizza': generatePizzaBox,
    'pizza-box': generatePizzaBox,
    'tube': generateTube,
    'cylinder': generateTube,
    'aircraft': generateAircraftBox,
    'aircraft-box': generateAircraftBox,
  };
}

/**
 * Get all available template names
 */
function getAvailableTemplates() {
  return [
    { id: 'folding-carton', name: 'Folding Carton', nameCN: '折叠纸盒', category: 'carton' },
    { id: 'mailer', name: 'Mailer Box', nameCN: '邮寄盒', category: 'mailer' },
    { id: 'pizza', name: 'Pizza Box', nameCN: '披萨盒', category: 'food' },
    { id: 'tube', name: 'Tube', nameCN: '圆管盒', category: 'tube' },
    { id: 'aircraft', name: 'Aircraft Box', nameCN: '飞机盒', category: 'carton' },
  ];
}

/**
 * Generate a template by name
 */
function generateTemplate(templateName, dimensions) {
  const generators = getTemplateGenerators();
  const generator = generators[templateName.toLowerCase()];

  if (!generator) {
    const available = Object.keys(generators).join(', ');
    throw new Error(`Unknown template: ${templateName}. Available: ${available}`);
  }

  const dieline = generator(dimensions);

  // Validate
  const validation = validateDieline(dieline);
  if (!validation.valid) {
    throw new Error(`Invalid dieline generated: ${validation.errors.join(', ')}`);
  }

  return dieline;
}

module.exports = {
  generateFoldingCarton,
  generateMailerBox,
  generatePizzaBox,
  generateTube,
  generateAircraftBox,
  generateTemplate,
  getTemplateGenerators,
  getAvailableTemplates,
  calculateFoldAngle,
  DEFAULT_THICKNESS,
};