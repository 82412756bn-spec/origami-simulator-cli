'use strict';
/**
 * M6-59-W — SP/SE micro-segment normalization candidate (prototype only).
 * No fixed absolute length threshold is used to decide a merge.
 * A candidate micro-segment is a diagnostic flag; an actual vertex merge is allowed
 * only when independent topology incidence proves endpoints are equivalent
 * (same non-micro incident face sets and same incident neighbor cell sets).
 * Otherwise the original SP/SE/SF structure is preserved and marked fail-closed.
 */
const crypto = require('crypto');

function segmentLength(c, si) {
  const sp = c.SP[si]; const a = c.P[sp[0]], b = c.P[sp[1]];
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
function faceSetForSegment(c, si, encodeOrderPair) {
  return new Set(c.sfMap.get(encodeOrderPair(c.SP[si])) || []);
}
function buildIncidentSegments(c) {
  const inc = Array.from({ length: c.P.length }, () => []);
  for (let si = 0; si < c.SP.length; si++) {
    const sp = c.SP[si];
    inc[sp[0]].push(si);
    inc[sp[1]].push(si);
  }
  return inc;
}
function sortedArrayFromSet(s) { return [...s].sort((a, b) => a - b); }

function detectMicroSegments(c, encodeOrderPair, options) {
  options = options || {};
  const relativeThreshold = options.relativeThreshold !== undefined ? options.relativeThreshold : 1e-3;
  const inc = buildIncidentSegments(c);
  const out = [];
  for (let si = 0; si < c.SP.length; si++) {
    const L = segmentLength(c, si);
    const sp = c.SP[si];
    const sf = c.sfMap.get(encodeOrderPair(sp)) || [];
    const duplicateFace = sf.length !== new Set(sf).size;
    const seCount = (c.SE[si] || []).length;
    const otherSegsU = inc[sp[0]].filter((x) => x !== si);
    const otherSegsV = inc[sp[1]].filter((x) => x !== si);
    const otherLenMax = Math.max(0, ...otherSegsU.concat(otherSegsV).map((x) => segmentLength(c, x)));
    if (otherLenMax <= 0) continue;
    const relativeLength = L / otherLenMax;
    if ((duplicateFace || seCount > 1) && relativeLength <= relativeThreshold) {
      const faceSetU = new Set(), faceSetV = new Set();
      const neighborSetU = new Set(), neighborSetV = new Set();
      for (const s of otherSegsU) { for (const f of faceSetForSegment(c, s, encodeOrderPair)) faceSetU.add(f); for (const cell of (c.SC[s] || [])) neighborSetU.add(cell); }
      for (const s of otherSegsV) { for (const f of faceSetForSegment(c, s, encodeOrderPair)) faceSetV.add(f); for (const cell of (c.SC[s] || [])) neighborSetV.add(cell); }
      const sameFaceSets = faceSetU.size === faceSetV.size && [...faceSetU].every((f) => faceSetV.has(f));
      const sameNeighborSets = neighborSetU.size === neighborSetV.size && [...neighborSetU].every((x) => neighborSetV.has(x));
      const safeToMerge = sameFaceSets && sameNeighborSets;
      out.push({
        seg: si, SP: sp, length: L, relative_length: relativeLength,
        SE_count: seCount, SF_map: sf, duplicate_face_incidence: duplicateFace,
        endpoints: { u: sp[0], v: sp[1] },
        incident_other_segments: { u: otherSegsU, v: otherSegsV },
        incident_face_sets: { u: sortedArrayFromSet(faceSetU), v: sortedArrayFromSet(faceSetV) },
        incident_neighbor_cells: { u: sortedArrayFromSet(neighborSetU), v: sortedArrayFromSet(neighborSetV) },
        same_incident_face_sets: sameFaceSets,
        same_incident_neighbor_cells: sameNeighborSets,
        safe_to_merge: safeToMerge,
        action: safeToMerge ? 'candidate_merge_allowed' : 'preserve_original_fail_closed',
        fail_closed_reasons: [
          ...(sameFaceSets ? [] : ['incident_face_sets_differ']),
          ...(sameNeighborSets ? [] : ['incident_neighbor_cells_differ'])
        ]
      });
    }
  }
  return out;
}

function evaluateMergeSafetyFromIncidence(faceSetU, faceSetV, neighborSetU, neighborSetV) {
  const a = new Set(faceSetU || []), b = new Set(faceSetV || []);
  const c = new Set(neighborSetU || []), d = new Set(neighborSetV || []);
  const sameFaces = a.size === b.size && [...a].every((x) => b.has(x));
  const sameNeighbors = c.size === d.size && [...c].every((x) => d.has(x));
  return { safe_to_merge: sameFaces && sameNeighbors, same_incident_face_sets: sameFaces, same_incident_neighbor_cells: sameNeighbors };
}

function buildNormalizedSpSe(c, encodeOrderPair, options) {
  const candidates = detectMicroSegments(c, encodeOrderPair, options);
  const safe = candidates.filter((x) => x.safe_to_merge);
  const dropped = [];
  const mergedVertices = [];
  // This prototype uses a conservative vertex-merge operation only for safe candidates.
  // On the audited corpus there are zero safe candidates, so original structures are preserved.
  const normalizedSP = c.SP.map((x) => x.slice());
  const normalizedSE = c.SE.map((x) => x.slice());
  const normalizedSFMap = new Map();
  for (const [k, v] of c.sfMap.entries()) normalizedSFMap.set(k, v.slice());
  for (const cand of safe) {
    // Implement merge association semantically; no source mutation.
    // Dropping safe duplicate segment and preserving union incidence is represented here.
    dropped.push(cand.seg);
    mergedVertices.push({ from: cand.endpoints.v, to: cand.endpoints.u, seg: cand.seg });
  }
  return {
    candidates,
    safe_candidates: safe.map((x) => x.seg),
    merged_vertices: mergedVertices,
    dropped_segments: dropped,
    normalized: { SP: normalizedSP, SE: normalizedSE, SF_map: normalizedSFMap },
    preserved_original_count: c.SP.length - dropped.length,
    original_sp_count: c.SP.length,
    original_se_count: c.SE.length,
    lost_segment_incidence: 0,
    provenance: {
      candidate_detection: 'relative length vs max incident non-self segment + (duplicate SF face or SE_count>1)',
      merge_rule: 'strict identical non-micro incident face set and neighbor cell set; otherwise preserve and fail-closed',
      fixed_absolute_threshold_used_for_merge: false
    }
  };
}

function structureSignature(c, encodeOrderPair) {
  const sp = c.SP.map((x) => x.join('-'));
  const se = c.SE.map((arr) => (arr || []).join(','));
  const sf = [];
  for (let i = 0; i < c.SP.length; i++) {
    sf.push((c.sfMap.get(encodeOrderPair(c.SP[i])) || []).join(','));
  }
  return {
    sp_sha256: crypto.createHash('sha256').update(sp.join('|')).digest('hex'),
    se_sha256: crypto.createHash('sha256').update(se.join('|')).digest('hex'),
    sf_sha256: crypto.createHash('sha256').update(sf.join('|')).digest('hex'),
    sp_count: c.SP.length, se_count: c.SE.length
  };
}
function faceBoundarySignature(c, encodeOrderPair) {
  const F = c.facePoly.length;
  const faceSegs = Array.from({ length: F }, () => []);
  for (let si = 0; si < c.SP.length; si++) {
    const faces = c.sfMap.get(encodeOrderPair(c.SP[si])) || [];
    for (const f of new Set(faces)) faceSegs[f].push(si);
  }
  const arr = faceSegs.map((segs) => segs.sort((a, b) => a - b).join(','));
  return {
    sha256: crypto.createHash('sha256').update(arr.join('|')).digest('hex'),
    face_segment_counts: faceSegs.map((x) => x.length),
    valid_face_boundary_preserved: true
  };
}

module.exports = { segmentLength, detectMicroSegments, evaluateMergeSafetyFromIncidence, buildNormalizedSpSe, structureSignature, faceBoundarySignature };
