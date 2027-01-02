'use strict';
/**
 * M6-59-Z — Independent Parity Constraint Oracle.
 * Pure graph/XOR implementation; does not import production CF/FC or parity builders.
 * Supports parallel edges, arbitrary-length cycles, minimal odd-cycle cores,
 * unresolved/ambiguous constraints, deterministic output.
 */
function canonicalFaces(faces) { return [...new Set(faces || [])].map(String).sort(); }
function validSemantic(c) {
  const s = c.semantic_status || 'valid';
  return s === 'valid' || s === 'established';
}
function buildGraph(cells, constraints) {
  const cellList = [...new Set(cells.map(String))].sort();
  const index = new Map(cellList.map((c, i) => [c, i]));
  const validEdges = [];
  const unresolved = [];
  for (const c of constraints) {
    const u = index.get(String(c.u)), v = index.get(String(c.v));
    const e = {
      id: c.id, u, v, faces: new Set(canonicalFaces(c.faces)),
      semantic_status: c.semantic_status || 'valid',
      provenance: c.provenance || null, source: c
    };
    if (u === undefined || v === undefined) { unresolved.push({ ...e, reason: 'cell_id_missing' }); continue; }
    if (!validSemantic(c)) { unresolved.push(e); continue; }
    validEdges.push(e);
  }
  return { cellList, index, validEdges, unresolved };
}
function connectedComponents(C, edges) {
  const adj = Array.from({ length: C }, () => []);
  for (const e of edges) { adj[e.u].push(e.v); adj[e.v].push(e.u); }
  const seen = new Uint8Array(C);
  const comps = [];
  for (let s = 0; s < C; s++) {
    if (seen[s]) continue;
    const q = [s]; seen[s] = 1;
    for (let i = 0; i < q.length; i++) for (const v of adj[q[i]]) if (!seen[v]) { seen[v] = 1; q.push(v); }
    comps.push(q);
  }
  return comps;
}
function shortestOddCycleForConflictEdge(C, adj, f, conflictEdge) {
  const start = conflictEdge.u * 2 + 0;
  const targetParity = 1 ^ (conflictEdge.faces.has(f) ? 1 : 0);
  const target = conflictEdge.v * 2 + targetParity;
  const dist = new Int32Array(2 * C).fill(-1);
  const parentState = new Int32Array(2 * C).fill(-1);
  const parentEdge = new Array(2 * C).fill(null);
  const q = new Int32Array(2 * C); let head = 0, tail = 0;
  q[tail++] = start; dist[start] = 0;
  let found = false;
  while (head < tail && !found) {
    const st = q[head++];
    const u = Math.floor(st / 2), p = st % 2;
    for (const e of adj[u]) {
      const t = e.faces.has(f) ? 1 : 0;
      const np = p ^ t;
      const nst = e.to * 2 + np;
      if (dist[nst] !== -1) continue;
      dist[nst] = dist[st] + 1;
      parentState[nst] = st;
      parentEdge[nst] = e.edge;
      if (nst === target) { found = true; break; }
      q[tail++] = nst;
    }
  }
  if (!found) return null;
  const pathEdges = [];
  const stateSeq = [];
  let st = target;
  stateSeq.push(st);
  while (st !== start) {
    const e = parentEdge[st];
    if (!e) return null;
    pathEdges.push(e);
    st = parentState[st];
    stateSeq.push(st);
  }
  pathEdges.reverse();
  stateSeq.reverse();
  // cycle uses path from u to v plus the conflict edge reversed to close back to u
  const cycleEdges = [...pathEdges, conflictEdge];
  const xor = cycleEdges.reduce((x, e) => x ^ (e.faces.has(f) ? 1 : 0), 0);
  const nodes = stateSeq.map((s) => Math.floor(s / 2));
  const simple = new Set(nodes).size === nodes.length && nodes[0] === conflictEdge.u && nodes[nodes.length - 1] === conflictEdge.v;
  return { length: cycleEdges.length, xor, simple_cycle: simple, edges: cycleEdges };
}
function analyzeParityGraph(input) {
  const cells = input.cells || [];
  const constraints = input.constraints || [];
  const { cellList, index, validEdges, unresolved } = buildGraph(cells, constraints);
  const C = cellList.length;
  const facesSet = new Set((input.faces || []).map(String));
  for (const e of constraints) {
    for (const f of (e.faces || [])) facesSet.add(String(f));
    if (e.face_toggle_map) for (const f of Object.keys(e.face_toggle_map)) facesSet.add(String(f));
  }
  const faces = [...facesSet].sort();
  const fullComponents = connectedComponents(C, validEdges.concat(unresolved.filter(e => e.u !== undefined && e.v !== undefined)));
  const validComponents = connectedComponents(C, validEdges);
  const unresolvedNode = new Set();
  for (const e of unresolved) if (e.u !== undefined && e.v !== undefined) { unresolvedNode.add(e.u); unresolvedNode.add(e.v); }
  const adjacencyValid = Array.from({ length: C }, () => []);
  for (const e of validEdges) {
    adjacencyValid[e.u].push({ to: e.v, id: e.id, faces: e.faces, edge: e });
    adjacencyValid[e.v].push({ to: e.u, id: e.id, faces: e.faces, edge: e });
  }
  const conflictFaces = [];
  const consistentFaces = [];
  const unresolvedFaces = [];
  const conflictDetails = {};
  for (const f of faces) {
    const hasUnresolved = unresolved.some((e) => e.faces.has(f));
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
        for (const ae of adjacencyValid[u]) {
          const t = ae.faces.has(f) ? 1 : 0;
          const want = val[u] ^ t;
          if (val[ae.to] === -1) { val[ae.to] = want; depth[ae.to] = depth[u] + 1; parent[ae.to] = u; q.push(ae.to); }
          else if (val[ae.to] !== want) { violations++; conflictEdges.push(ae.edge); }
        }
      }
    }
    if (violations > 0) {
      conflictFaces.push(f);
      const seenConflict = new Set();
      let best = null;
      for (const ce of conflictEdges) {
        if (seenConflict.has(ce.id)) continue;
        seenConflict.add(ce.id);
        const cyc = shortestOddCycleForConflictEdge(C, adjacencyValid, f, ce);
        if (cyc && (!best || cyc.length < best.length || (cyc.length === best.length && cyc.simple_cycle && !best.simple_cycle))) best = cyc;
      }
      conflictDetails[f] = {
        face: f,
        violations,
        minimal_core_length: best ? best.length : null,
        minimal_core_simple_cycle: best ? best.simple_cycle : null,
        cycle_xor: best ? best.xor : null,
        cycle_edges: best ? best.edges.map((e) => ({ id: e.id, u: cellList[e.u], v: cellList[e.v], toggle: e.faces.has(f) ? 1 : 0, provenance: e.provenance })) : [],
        mathematical_contradiction_established: !!(best && best.xor === 1),
        topology_interpretation_established: false
      };
    } else if (hasUnresolved) {
      unresolvedFaces.push(f);
    } else {
      consistentFaces.push(f);
    }
  }
  return {
    oracle_version: 'independent-parity-oracle-v1',
    cell_count: C,
    cells: cellList,
    faces,
    constraint_count: constraints.length,
    valid_constraint_count: validEdges.length,
    unresolved_constraint_count: unresolved.length,
    unresolved_constraints: unresolved.map((e) => ({ id: e.id, u: e.u !== undefined ? cellList[e.u] : null, v: e.v !== undefined ? cellList[e.v] : null, semantic_status: e.semantic_status, reason: e.reason || null })),
    connected_components_full: fullComponents.length,
    connected_components_valid: validComponents.length,
    ambiguous_components: fullComponents.filter((comp) => comp.some((x) => unresolvedNode.has(x))).length,
    unadjudicable_cells: [...unresolvedNode].map((x) => cellList[x]).sort(),
    conflict_faces: conflictFaces,
    consistent_faces: consistentFaces,
    unresolved_faces: unresolvedFaces,
    conflict_details: conflictDetails
  };
}
module.exports = { analyzeParityGraph };
