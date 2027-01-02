'use strict';
/**
 * M6-59-AA — Independent incidence graph construction and comparison with production.
 */
function buildIncidence(arr) {
  const vertexToSegments = new Map();
  const segmentToCells = new Map();
  const segmentToFaces = new Map();
  const segmentToLeaves = new Map();
  const cellToSegments = new Map();
  for (const g of arr.geometric_segments) {
    segmentToCells.set(g.gs_id, (arr.segment_adjacent_cells[g.gs_id] || []).slice());
    segmentToFaces.set(g.gs_id, g.EF_union_faces.slice());
    segmentToLeaves.set(g.gs_id, g.leaves.map((l) => l.leaf_id));
    for (const v of [g.u, g.v]) {
      if (!vertexToSegments.has(v)) vertexToSegments.set(v, []);
      vertexToSegments.get(v).push(g.gs_id);
    }
  }
  for (const cell of arr.cells) {
    cellToSegments.set(cell.cell_id, cell.segments.slice());
  }
  return { vertexToSegments, segmentToCells, segmentToFaces, segmentToLeaves, cellToSegments };
}
function segmentKey(u, v) { return [u, v].sort((a, b) => a - b).join('-'); }
function compareIncidence(arr, c, encodeOrderPair) {
  const inc = buildIncidence(arr);
  const indByKey = new Map(arr.geometric_segments.map((g) => [g.key, g]));
  const prodByKey = new Map();
  for (let i = 0; i < c.SP.length; i++) prodByKey.set(segmentKey(c.SP[i][0], c.SP[i][1]), { sp: i, seg: c.SP[i], se: c.SE[i] || [], sf: [...new Set(c.sfMap.get(encodeOrderPair(c.SP[i])) || [])].sort((a, b) => a - b) });
  const missingKeys = [...prodByKey.keys()].filter((k) => !indByKey.has(k));
  const extraKeys = [...indByKey.keys()].filter((k) => !prodByKey.has(k));
  const common = [...prodByKey.keys()].filter((k) => indByKey.has(k));
  let seExact = 0, sePartial = 0, seMismatch = 0, sfExact = 0, sfMismatch = 0;
  const seMismatchSamples = [], sfMismatchSamples = [];
  for (const k of common) {
    const ind = indByKey.get(k), prod = prodByKey.get(k);
    const indLines = ind.source_edge_ids.slice().sort((a, b) => a - b);
    const prodLines = prod.se.slice().sort((a, b) => a - b);
    if (JSON.stringify(indLines) === JSON.stringify(prodLines)) seExact++;
    else if (indLines.some((x) => prodLines.includes(x))) { sePartial++; if (seMismatchSamples.length < 10) seMismatchSamples.push({ key: k, indLines, prodLines }); }
    else { seMismatch++; if (seMismatchSamples.length < 10) seMismatchSamples.push({ key: k, indLines, prodLines }); }
    if (JSON.stringify(ind.EF_union_faces) === JSON.stringify(prod.sf)) sfExact++;
    else { sfMismatch++; if (sfMismatchSamples.length < 10) sfMismatchSamples.push({ key: k, indFaces: ind.EF_union_faces, prodFaces: prod.sf }); }
  }
  // Cell adjacency compare by cell vertex key
  const prodCellByKey = new Map();
  for (let ci = 0; ci < c.CP.length; ci++) {
    const key = c.CP[ci].slice().sort((a, b) => a - b).join(',');
    prodCellByKey.set(key, { ci, poly: c.cellPoly[ci], verts: c.CP[ci] });
  }
  const indCellByKey = new Map(arr.cells.map((cell) => [cell.vertex_key, cell]));
  const commonCellKeys = [...prodCellByKey.keys()].filter((k) => indCellByKey.has(k));
  let cellAdjExact = 0, cellAdjMismatch = 0;
  const cellMismatchSamples = [];
  for (const k of commonCellKeys) {
    const ind = indCellByKey.get(k), prod = prodCellByKey.get(k);
    const indSegKeys = ind.segments.map((sid) => arr.geometric_segments[sid].key).sort();
    // production cell boundary edge keys from CP cyclic vertices
    const prodSegKeys = [];
    const vs = prod.verts;
    for (let i = 0; i < vs.length; i++) prodSegKeys.push(segmentKey(vs[i], vs[(i + 1) % vs.length]));
    prodSegKeys.sort();
    if (JSON.stringify(indSegKeys) === JSON.stringify(prodSegKeys)) cellAdjExact++;
    else { cellAdjMismatch++; if (cellMismatchSamples.length < 10) cellMismatchSamples.push({ cellKey: k, indSegKeys, prodSegKeys }); }
  }
  // Face boundary signatures: per face independent segments vs production SP where SF contains face
  const F = c.facePoly.length;
  const indFaceSegs = Array.from({ length: F }, () => new Set());
  for (const g of arr.geometric_segments) for (const f of g.EF_union_faces) if (f >= 0 && f < F) indFaceSegs[f].add(g.key);
  const prodFaceSegs = Array.from({ length: F }, () => new Set());
  for (const [k, p] of prodByKey.entries()) for (const f of p.sf) if (f >= 0 && f < F) prodFaceSegs[f].add(k);
  let faceSigExact = 0, faceSigMismatch = 0;
  const faceSigMismatchSamples = [];
  for (let f = 0; f < F; f++) {
    const a = [...indFaceSegs[f]].sort(), b = [...prodFaceSegs[f]].sort();
    if (JSON.stringify(a) === JSON.stringify(b)) faceSigExact++;
    else { faceSigMismatch++; if (faceSigMismatchSamples.length < 10) faceSigMismatchSamples.push({ face: f, indCount: a.length, prodCount: b.length, missing_from_ind: b.filter((x) => !indFaceSegs[f].has(x)).slice(0, 5), extra_in_ind: a.filter((x) => !prodFaceSegs[f].has(x)).slice(0, 5) }); }
  }
  return {
    sp_se_comparison: {
      independent_geometric_segments: arr.geometric_segments.length,
      production_sp: c.SP.length,
      common_keys: common.length, missing_from_independent: missingKeys.length, extra_in_independent: extraKeys.length,
      missing_sample: missingKeys.slice(0, 10), extra_sample: extraKeys.slice(0, 10),
      se_line_sets: { exact: seExact, partial: sePartial, mismatch: seMismatch, mismatch_samples: seMismatchSamples },
      sf_union: { exact: sfExact, mismatch: sfMismatch, mismatch_samples: sfMismatchSamples }
    },
    cell_adjacency_comparison: {
      independent_cells: arr.cells.length, production_cells: c.CP.length,
      matched_cell_vertex_keys: commonCellKeys.length,
      exact_boundary_segment_sets: cellAdjExact, mismatched_boundary_segment_sets: cellAdjMismatch,
      mismatch_samples: cellMismatchSamples
    },
    face_boundary_comparison: { faces: F, exact: faceSigExact, mismatch: faceSigMismatch, mismatch_samples: faceSigMismatchSamples },
    incidence_summary: {
      vertex_count: arr.vertex_count, leaf_segments: arr.leaf_segments.length,
      geometric_segments: arr.geometric_segments.length, cells: arr.cells.length,
      vertex_to_segment_entries: [...inc.vertexToSegments.values()].reduce((s, a) => s + a.length, 0),
      segment_to_face_entries: [...inc.segmentToFaces.values()].reduce((s, a) => s + a.length, 0),
      segment_to_cell_entries: [...inc.segmentToCells.values()].reduce((s, a) => s + a.length, 0)
    },
    classifications: {
      sp_se_structure: common.length > 0 ? (missingKeys.length === 0 && extraKeys.length === 0 && seMismatch === 0 && sePartial === 0 ? 'exact_match' : 'partial_match') : 'mismatch',
      sf_union: sfMismatch === 0 && sfExact === common.length ? 'exact_match' : 'partial_match',
      cell_adjacency: commonCellKeys.length > 0 && cellAdjMismatch === 0 ? 'exact_match' : 'partial_match',
      face_boundary_signature: faceSigMismatch === 0 ? 'exact_match' : 'partial_match'
    }
  };
}
module.exports = { buildIncidence, compareIncidence };
