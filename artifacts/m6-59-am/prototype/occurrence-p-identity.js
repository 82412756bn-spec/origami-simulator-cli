'use strict';
/**
 * M6-59-AM — Intersection occurrence identity & production vertex mapping helpers.
 */
function setIntersection(a, b) { return [...a].filter((x) => b.has(x)); }
function setUnionSize(a, b) { return new Set([...a, ...b]).size; }
function incidenceOfP(c, pi, encodeOrderPair) {
  const sps = [];
  for (let sp = 0; sp < c.SP.length; sp++) if (c.SP[sp][0] === pi || c.SP[sp][1] === pi) sps.push(sp);
  const lines = new Set(), faces = new Set(), cells = new Set();
  for (const sp of sps) {
    for (const li of (c.SE[sp] || [])) lines.add(li);
    for (const f of (c.sfMap.get(encodeOrderPair(c.SP[sp])) || [])) faces.add(f);
    if (c.SC) for (const cell of (c.SC[sp] || [])) cells.add(cell);
  }
  return {
    p_index: pi, coord: c.P[pi],
    incident_SP_segments: sps.sort((a, b) => a - b),
    incident_SE_lines: [...lines].sort((a, b) => a - b),
    incident_faces: [...faces].sort((a, b) => a - b),
    incident_cells: [...cells].sort((a, b) => a - b),
    signature: JSON.stringify({ sps: sps.slice().sort((a, b) => a - b), lines: [...lines].sort((a, b) => a - b), faces: [...faces].sort((a, b) => a - b) })
  };
}
function comparePIncidence(a, b) {
  const sa = new Set(a.incident_SP_segments), sb = new Set(b.incident_SP_segments);
  const la = new Set(a.incident_SE_lines), lb = new Set(b.incident_SE_lines);
  const fa = new Set(a.incident_faces), fb = new Set(b.incident_faces);
  const ca = new Set(a.incident_cells), cb = new Set(b.incident_cells);
  return {
    p_a: a.p_index, p_b: b.p_index,
    identical_incidence_signature: a.signature === b.signature,
    shared_SP_segments: setIntersection(sa, sb),
    shared_SE_lines: setIntersection(la, lb),
    shared_faces: setIntersection(fa, fb),
    shared_cells: setIntersection(ca, cb),
    jaccard_SP: setUnionSize(sa, sb) > 0 ? setIntersection(sa, sb).length / setUnionSize(sa, sb) : null,
    jaccard_lines: setUnionSize(la, lb) > 0 ? setIntersection(la, lb).length / setUnionSize(la, lb) : null,
    topology_equivalence_status: a.signature === b.signature ? 'incidence_signature_identical_candidate' : 'not_equivalent_distinct_incidence_signature'
  };
}
function sourceLinePresence(sourcePair, incidence) {
  const set = new Set(incidence.incident_SE_lines);
  return {
    source_pair: sourcePair,
    line_a_present: set.has(sourcePair[0]),
    line_b_present: set.has(sourcePair[1]),
    both_present: set.has(sourcePair[0]) && set.has(sourcePair[1]),
    mode: set.has(sourcePair[0]) && set.has(sourcePair[1]) ? 'both_source_lines_incident' : (set.has(sourcePair[0]) || set.has(sourcePair[1]) ? 'one_source_line_incident_alias_or_substitution' : 'neither_source_line_incident'),
    incident_lines: [...set].sort((a, b) => a - b)
  };
}
module.exports = { incidenceOfP, comparePIncidence, sourceLinePresence };
