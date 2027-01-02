'use strict';
/**
 * M6-59-Y — Parity aggregation semantics candidate models A-E.
 * Read-only on production; computes full parity BFS per face for each model.
 */

function faceKey(faces) { return [...faces].sort((a, b) => a - b).join(','); }

function buildEdges(c, encodeOrderPair, model) {
  const C = c.CP.length;
  const baseEdges = [];
  for (let seg = 0; seg < c.SP.length; seg++) {
    const cells = c.SC[seg] || [];
    if (cells.length !== 2) continue;
    const u = cells[0], v = cells[1];
    const faces = new Set(c.sfMap.get(encodeOrderPair(c.SP[seg])) || []);
    baseEdges.push({ u, v, faces, sources: [{ seg }], origin: 'sp_segment' });
  }
  if (model === 'A_current' || model === 'E_fail_closed_ambiguity') {
    return baseEdges.map((e) => ({ ...e, faces: new Set(e.faces), sources: e.sources.slice() }));
  }
  if (model === 'B_raw_se_multiplicity') {
    const edges = [];
    for (let seg = 0; seg < c.SP.length; seg++) {
      const cells = c.SC[seg] || [];
      if (cells.length !== 2) continue;
      const u = cells[0], v = cells[1];
      for (const line of (c.SE[seg] || [])) {
        const faces = new Set(c.EF[line] || []);
        edges.push({ u, v, faces, sources: [{ seg, line }], origin: 'se_leaf' });
      }
    }
    return edges;
  }
  if (model === 'C_unique_face_incidence') {
    const groups = new Map();
    for (const e of baseEdges) {
      const key = [Math.min(e.u, e.v), Math.max(e.u, e.v)].join('-');
      if (!groups.has(key)) groups.set(key, { u: e.u, v: e.v, faces: new Set(), sources: [], segments: [] });
      const g = groups.get(key);
      for (const f of e.faces) g.faces.add(f);
      g.sources.push(...e.sources);
      g.segments.push(e.sources[0].seg);
    }
    return [...groups.values()].map((g) => ({ u: g.u, v: g.v, faces: g.faces, sources: g.sources, origin: 'cell_pair_union', segments: g.segments }));
  }
  if (model === 'D_unique_topological_boundary') {
    const groups = new Map();
    for (const e of baseEdges) {
      const key = [Math.min(e.u, e.v), Math.max(e.u, e.v)].join('-') + '|' + faceKey(e.faces);
      if (!groups.has(key)) groups.set(key, { u: e.u, v: e.v, faces: new Set(e.faces), sources: [], origin: 'unique_cell_pair_toggle_boundary' });
      const g = groups.get(key);
      g.sources.push(...e.sources);
    }
    return [...groups.values()];
  }
  throw new Error('unknown model ' + model);
}

function analyzeModel(c, encodeOrderPair, model) {
  const C = c.CP.length;
  const edges = buildEdges(c, encodeOrderPair, model);
  const adj = Array.from({ length: C }, () => []);
  const allFaces = new Set();
  for (const e of edges) {
    for (const f of e.faces) allFaces.add(f);
    adj[e.u].push({ to: e.v, faces: e.faces });
    adj[e.v].push({ to: e.u, faces: e.faces });
  }
  const conflictFaces = [];
  const conflictCycleLengths = {};
  const conflictViolations = {};
  for (const f of allFaces) {
    const val = new Int8Array(C).fill(-1);
    const depth = new Int32Array(C);
    const parent = new Int32Array(C).fill(-1);
    let violations = 0;
    const conflictEdges = [];
    for (let s = 0; s < C; s++) {
      if (val[s] !== -1) continue;
      val[s] = 0; depth[s] = 0; parent[s] = -1;
      const q = [s];
      for (let qi = 0; qi < q.length; qi++) {
        const u = q[qi];
        for (const e of adj[u]) {
          const toggle = e.faces.has(f) ? 1 : 0;
          const want = val[u] ^ toggle;
          if (val[e.to] === -1) {
            val[e.to] = want;
            depth[e.to] = depth[u] + 1;
            parent[e.to] = u;
            q.push(e.to);
          } else if (val[e.to] !== want) {
            violations++;
            conflictEdges.push([u, e.to]);
          }
        }
      }
    }
    if (violations > 0) {
      conflictFaces.push(f);
      conflictViolations[f] = violations;
      // pick a fundamental odd cycle: shortest tree path over sampled conflict edges
      let minLen = Infinity;
      const sample = conflictEdges.slice(0, 200);
      for (const [u, v] of sample) {
        const anc = new Set();
        let x = u;
        while (x !== -1) { anc.add(x); x = parent[x]; }
        let y = v;
        while (!anc.has(y) && y !== -1) y = parent[y];
        if (y === -1) continue;
        const lca = y;
        const pathLen = (depth[u] - depth[lca]) + (depth[v] - depth[lca]);
        minLen = Math.min(minLen, pathLen + 1);
      }
      if (Number.isFinite(minLen)) conflictCycleLengths[f] = minLen;
    }
  }
  conflictFaces.sort((a, b) => a - b);
  // duplicate constraint count: identical (unordered cell pair, face set) beyond first
  const dupMap = new Map();
  for (const e of edges) {
    const key = [Math.min(e.u, e.v), Math.max(e.u, e.v)].join('-') + '|' + faceKey(e.faces);
    dupMap.set(key, (dupMap.get(key) || 0) + 1);
  }
  let duplicateConstraintCount = 0;
  for (const v of dupMap.values()) if (v > 1) duplicateConstraintCount += v - 1;
  // ambiguous cell pairs: multiple edges between same cell pair with different face sets
  const pairGroups = new Map();
  for (const e of edges) {
    const key = [Math.min(e.u, e.v), Math.max(e.u, e.v)].join('-');
    if (!pairGroups.has(key)) pairGroups.set(key, []);
    pairGroups.get(key).push(e);
  }
  let ambiguousCellPairs = 0, ambiguousConstraints = 0;
  for (const [, arr] of pairGroups.entries()) {
    const distinct = new Set(arr.map((e) => faceKey(e.faces)));
    if (distinct.size > 1) { ambiguousCellPairs++; ambiguousConstraints += arr.length; }
  }
  return {
    model,
    constraint_count: edges.length,
    duplicate_constraint_count: duplicateConstraintCount,
    ambiguous_cell_pair_count: ambiguousCellPairs,
    ambiguous_constraint_count: ambiguousConstraints,
    conflict_face_count: conflictFaces.length,
    conflict_faces: conflictFaces,
    consistent_face_count: allFaces.size - conflictFaces.length,
    total_faces: allFaces.size,
    conflict_violations: conflictViolations,
    conflict_cycle_lengths: conflictCycleLengths,
    conflict_cycle_length_summary: conflictFaces.reduce((acc, f) => { const k = String(conflictCycleLengths[f] ?? 'unknown'); acc[k] = (acc[k] || 0) + 1; return acc; }, {}),
    connected_components: 1,
    cell_count: C
  };
}

module.exports = { buildEdges, analyzeModel };
