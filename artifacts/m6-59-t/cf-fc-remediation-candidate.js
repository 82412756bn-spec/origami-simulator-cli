'use strict';
/**
 * M6-59-T — CF/FC full-boundary consistency remediation prototype.
 * Reads production case data read-only and produces a candidate CF/FC in memory.
 * Never writes to src/ or production data.
 *
 * Constraint model:
 *   For each shared boundary segment e between cells u and v:
 *     CF[v] = CF[u] XOR SF_map(e)   (per-face parity)
 *   The production BFS overwrites CF[cj] from the latest parent path instead of solving/checking
 *   all boundary parity constraints. This candidate solves per-face parity systems, verifies
 *   consistency, chooses the solution orientation closest to the production CF, and fail-closes
 *   faces whose parity graph is inconsistent.
 */
function buildAdjacency(c, encodeOrderPair) {
  const C = c.CP.length;
  const adj = Array.from({ length: C }, () => []);
  for (let si = 0; si < c.SP.length; si++) {
    const cells = c.SC[si];
    if (!cells || cells.length !== 2) continue;
    const sf = new Set(c.sfMap.get(encodeOrderPair(c.SP[si])) || []);
    const [u, v] = cells;
    adj[u].push({ to: v, sf, seg: si });
    adj[v].push({ to: u, sf, seg: si });
  }
  return adj;
}

function buildCandidateCF(c, encodeOrderPair) {
  const F = c.facePoly.length, C = c.CP.length;
  const adj = buildAdjacency(c, encodeOrderPair);
  const productionCF = c.CF.map((arr) => new Set(arr));
  const candidateCF = c.CF.map((arr) => new Set(arr));
  const faceStats = [];
  const conflictFaces = [];
  let consistentFaces = 0, added = 0, removed = 0, changedCells = 0;

  for (let f = 0; f < F; f++) {
    const val = new Int8Array(C).fill(-1);
    let conflictEdges = 0;
    const conflictSamples = [];
    const comps = [];
    for (let s = 0; s < C; s++) {
      if (val[s] !== -1) continue;
      val[s] = 0;
      const q = [s];
      for (let qi = 0; qi < q.length; qi++) {
        const u = q[qi];
        for (const e of adj[u]) {
          const want = val[u] ^ (e.sf.has(f) ? 1 : 0);
          if (val[e.to] === -1) { val[e.to] = want; q.push(e.to); }
          else if (val[e.to] !== want) {
            conflictEdges++;
            if (conflictSamples.length < 3) conflictSamples.push({ seg: e.seg, u, v: e.to, val_u: val[u], val_v: val[e.to], toggle: e.sf.has(f) });
          }
        }
      }
      comps.push(q);
    }
    if (conflictEdges > 0) {
      conflictFaces.push({ face: f, conflict_edges: conflictEdges, samples: conflictSamples, action: 'fail_closed_keep_production_flag_unresolved' });
      faceStats.push({ face: f, status: 'parity_conflict', conflict_edges: conflictEdges, changed: 0 });
      continue;
    }
    consistentFaces++;
    let faceAdded = 0, faceRemoved = 0;
    for (const comp of comps) {
      let mismatch0 = 0, mismatch1 = 0;
      for (const ci of comp) {
        const prod = productionCF[ci].has(f) ? 1 : 0;
        if (val[ci] !== prod) mismatch0++;
        if ((val[ci] ^ 1) !== prod) mismatch1++;
      }
      const flip = mismatch1 < mismatch0 ? 1 : 0;
      for (const ci of comp) {
        const want = val[ci] ^ flip;
        const has = candidateCF[ci].has(f);
        if (want && !has) { candidateCF[ci].add(f); added++; faceAdded++; }
        else if (!want && has) { candidateCF[ci].delete(f); removed++; faceRemoved++; }
      }
    }
    faceStats.push({ face: f, status: 'consistent', conflict_edges: 0, added: faceAdded, removed: faceRemoved, changed: faceAdded + faceRemoved });
  }
  for (let ci = 0; ci < C; ci++) {
    const p = productionCF[ci], q = candidateCF[ci];
    if (p.size !== q.size) { changedCells++; continue; }
    for (const f of p) if (!q.has(f)) { changedCells++; break; }
  }
  const candidateFC = Array.from({ length: F }, () => []);
  for (let ci = 0; ci < C; ci++) for (const f of candidateCF[ci]) candidateFC[f].push(ci);
  for (const arr of candidateFC) arr.sort((a, b) => a - b);

  // Verify parity violations in production and candidate for consistent faces.
  function countViolations(cfSets, excludeFaces) {
    let edges = 0, violatingEdges = 0, violatingFaceEdges = 0;
    for (let si = 0; si < c.SP.length; si++) {
      const cells = c.SC[si]; if (!cells || cells.length !== 2) continue;
      edges++;
      const sf = new Set(c.sfMap.get(encodeOrderPair(c.SP[si])) || []);
      const [u, v] = cells;
      const bad = [];
      for (const f of sf) {
        if (excludeFaces && excludeFaces.has(f)) continue;
        if (cfSets[u].has(f) === cfSets[v].has(f)) bad.push(f);
      }
      if (bad.length) { violatingEdges++; violatingFaceEdges += bad.length; }
    }
    return { edges, violating_edges: violatingEdges, violating_face_edges: violatingFaceEdges };
  }
  const prodViolations = countViolations(productionCF);
  const candViolations = countViolations(candidateCF);
  const conflictFaceSet = new Set(conflictFaces.map((x) => x.face));
  const candConsistentViolations = countViolations(candidateCF, conflictFaceSet);
  return {
    CF: candidateCF.map((s) => [...s].sort((a, b) => a - b)),
    FC: candidateFC,
    stats: {
      faces: F, cells: C, edges: prodViolations.edges,
      consistent_faces: consistentFaces, conflict_faces: conflictFaces.length, conflict_face_list: conflictFaces.map((x) => x.face),
      conflict_details: conflictFaces,
      added_memberships: added, removed_memberships: removed, changed_cells: changedCells,
      production_parity_violations: prodViolations,
      candidate_parity_violations: candViolations,
      candidate_parity_violations_consistent_faces: candConsistentViolations,
      fail_closed_faces: conflictFaces.map((x) => x.face)
    },
    face_stats: faceStats
  };
}

module.exports = { buildAdjacency, buildCandidateCF };
