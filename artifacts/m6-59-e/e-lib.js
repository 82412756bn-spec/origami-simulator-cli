'use strict';
/**
 * M6-59-E helper library (experimental, under artifacts/m6-59-e only).
 * Read-only w.r.t. production; requires M6-59-D shadow oracle/pipeline (also read-only).
 */
const path = require('path');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const O = require(path.join(REPO, 'artifacts/m6-59-d/oracle.js'));
const Dvalidators = require(path.join(REPO, 'artifacts/m6-59-d/validators.js'));
const Mp = require(path.join(REPO, 'src/solver/defox/math.js')).M;
const CFG = O.CFG;

// Effective FaceHealth under a configurable sliver threshold.
// Keep collapsed-zero-area and self-intersecting as-is; recompute degenerate-sliver from isoperimetric ratio.
function healthAtThreshold(h, thr) {
  if (h.validity === 'collapsed-zero-area') return { ...h, validity: 'collapsed-zero-area' };
  if (h.validity === 'self-intersecting') return { ...h, validity: 'self-intersecting' };
  return { ...h, validity: h.isoperimetric_ratio < thr ? 'degenerate-sliver' : 'valid' };
}
function applyThreshold(c, thr) {
  const fh = c.faceHealth.map((h) => healthAtThreshold(h, thr));
  return { ...c, faceHealth: fh };
}

// Fast relation cache:
//  - invalid health => shortcut (zero-area / ambiguous-no-sampling for self-intersecting / degenerate-contact for sliver)
//  - both valid => exact convex clip / triangulation+clip (faces are simple; no sampling)
//  - no expensive non-simple sampling (counts unaffected; B1 evidence is evaluated separately in E2)
function makeFastRelCache(c) {
  const cache = new Map();
  function get(a, b) {
    if (a === b) return { relation: 'self', proof: 'n/a', method: 'n/a' };
    const k = a < b ? a + '_' + b : b + '_' + a;
    if (cache.has(k)) return cache.get(k);
    const ha = c.faceHealth[a], hb = c.faceHealth[b];
    const inv = (ha.validity !== 'valid' || hb.validity !== 'valid');
    let r;
    if (inv) {
      const v = ha.validity !== 'valid' ? ha.validity : hb.validity;
      if (v === 'collapsed-zero-area') r = { relation: 'zero-area-face', proof: 'health-shortcut', method: 'FaceHealth', reason: 'face-health-invalid:collapsed-zero-area' };
      else if (v === 'self-intersecting') r = { relation: 'ambiguous', proof: 'health-shortcut', method: 'FaceHealth', reason: 'face-health-invalid:self-intersecting;sampling-skipped' };
      else r = { relation: 'degenerate-contact', proof: 'health-shortcut', method: 'FaceHealth', reason: 'face-health-invalid:degenerate-sliver' };
      r.health_issue = v; r.health = { a: ha.validity, b: hb.validity };
    } else {
      r = O.faceRelation(c.facePoly[a], c.facePoly[b], ha, hb, CFG);
    }
    r.pair = [a, b];
    cache.set(k, r);
    return r;
  }
  return { cache, get };
}

// Shadow BF builder with fast relation cache (same membership rule as M6-59-D)
function buildShadowFast(c, relaxed = false) {
  const F = c.FV.length;
  const bboxes = c.facePoly.map((p) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const q of p) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
    return [x0, x1, y0, y1];
  });
  const overlap = (a, b) => a[0] <= b[1] && b[0] <= a[1] && a[2] <= b[3] && b[2] <= a[3];
  const candidates = new Map();
  for (let a = 0; a < F; a++) for (let b = a + 1; b < F; b++) if (overlap(bboxes[a], bboxes[b])) candidates.set(a + '_' + b, { a, b, from: 'bbox' });
  for (const k of c.BF_cell) { const d = Mp.decode(k); const kk = (d[0] < d[1] ? d[0] + '_' + d[1] : d[1] + '_' + d[0]); if (!candidates.has(kk)) candidates.set(kk, { a: d[0], b: d[1], from: 'cell' }); else candidates.get(kk).from += '+cell'; }
  for (const k of c.BF) { const d = Mp.decode(k); const kk = (d[0] < d[1] ? d[0] + '_' + d[1] : d[1] + '_' + d[0]); if (!candidates.has(kk)) candidates.set(kk, { a: d[0], b: d[1], from: 'bf' }); }
  const rel = makeFastRelCache(c);
  const shadowSet = new Set(); const shadowPairs = []; const quarantine = []; const relCounts = {};
  for (const [, cand] of candidates) {
    const r = rel.get(cand.a, cand.b);
    const cls = r.relation;
    relCounts[cls] = (relCounts[cls] || 0) + 1;
    const rec = { pair: [cand.a, cand.b], relation: cls, proof: r.proof, method: r.method, ratio: r.score && r.score.ratio_to_min_area !== undefined ? r.score.ratio_to_min_area : null, health_a: c.faceHealth[cand.a].validity, health_b: c.faceHealth[cand.b].validity, candidate_from: cand.from };
    if (cls === 'positive-area-overlap' && r.proof === 'exact') {
      shadowSet.add(Mp.encode_order_pair([cand.a, cand.b])); shadowPairs.push(rec);
    } else if (cls === 'disjoint') {
      if (cand.from.includes('cell') || cand.from.includes('bf')) quarantine.push({ ...rec, quarantine_reason: 'CF/BF pseudo-variable (geometry disjoint)' });
    } else {
      let reason = cls;
      const hv = rec.health_a !== 'valid' ? rec.health_a : (rec.health_b !== 'valid' ? rec.health_b : null);
      if (cls === 'zero-area-face') reason = 'zero-area-face';
      else if (hv) reason = 'face-health-invalid:' + hv + ' (relation=' + cls + ')';
      quarantine.push({ ...rec, quarantine_reason: reason });
    }
  }
  return { shadowSet, shadowPairs, quarantine, relCounts, candidateCount: candidates.size, relCache: rel };
}

// Fast cached cell-face relation for full R3.
// Reuses per-cell and per-face triangulation; invalid face health -> shortcut; no sampling.
function makeR3Engine(c) {
  const faceTris = new Array(c.FV.length).fill(null);
  for (let f = 0; f < c.FV.length; f++) {
    if (c.faceHealth[f].validity === 'valid' && !c.faceHealth[f].convex) {
      faceTris[f] = O.triangulate(c.facePoly[f]);
    }
  }
  const cellInfo = new Array(c.CP.length);
  for (let ci = 0; ci < c.CP.length; ci++) {
    const poly = c.cellPoly[ci];
    const h = O.polygonHealth(poly, null);
    let tris = null;
    if (h.validity === 'valid' && !h.convex) tris = O.triangulate(poly);
    cellInfo[ci] = { h, tris };
  }
  function relation(ci, f) {
    const hf = c.faceHealth[f];
    if (hf.validity === 'collapsed-zero-area') return { relation: 'zero-area-face', proof: 'health-shortcut' };
    if (hf.validity === 'self-intersecting') return { relation: 'ambiguous', proof: 'health-shortcut' };
    if (hf.validity === 'degenerate-sliver') return { relation: 'degenerate-contact', proof: 'health-shortcut' };
    const ci_ = cellInfo[ci];
    if (ci_.h.validity === 'collapsed-zero-area') return { relation: 'zero-area-face', proof: 'cell-health-shortcut' };
    if (ci_.h.validity === 'self-intersecting') return { relation: 'ambiguous', proof: 'cell-health-shortcut' };
    if (ci_.h.validity === 'degenerate-sliver') return { relation: 'degenerate-contact', proof: 'cell-health-shortcut' };
    const A = c.cellPoly[ci], B = c.facePoly[f];
    const convA = ci_.h.convex, convB = hf.convex;
    let interArea = 0;
    if (convA && convB) {
      const ip = O.clipConvex(A, B);
      interArea = ip.length >= 3 ? O.areaAbs(ip) : 0;
    } else {
      const ta = convA ? [A] : (ci_.tris || null);
      const tb = convB ? [B] : (faceTris[f] || null);
      if (!ta || !tb) return { relation: 'ambiguous', proof: 'triangulation-failed' };
      for (const t1 of ta) for (const t2 of tb) {
        const ip = O.clipConvex(t1, t2);
        if (ip.length >= 3) { const a = O.areaAbs(ip); if (a > 1e-14) interArea += a; }
      }
      // note: if convA, [A] is a polygon, clipConvex requires clipper convex; [A] as subject & t2 clipper works
    }
    const minA = Math.min(ci_.h.area, hf.area);
    if (interArea <= 0 || minA <= 0) {
      // boundary vs disjoint quick check using centroid/bbox? exact boundary check cheap on small polys
      const bc = O.boundaryClassify(A, B, CFG.boundaryEpsForDisjointCheck);
      const contact = bc.proper_crossings > 0 || bc.endpoint_touches > 0 || bc.collinear_overlaps > 0 || bc.strict_vertices_A_in_B > 0 || bc.strict_vertices_B_in_A > 0;
      return { relation: contact ? 'boundary-touch' : 'disjoint', proof: 'exact' };
    }
    const ratio = interArea / minA;
    if (ratio >= CFG.positiveRel) return { relation: 'positive-area-overlap', proof: 'exact', ratio };
    if (ratio < CFG.degenerateRel) return { relation: 'degenerate-contact', proof: 'exact', ratio };
    return { relation: 'ambiguous', proof: 'exact', ratio };
  }
  return { relation, cellInfo };
}

module.exports = { healthAtThreshold, applyThreshold, makeFastRelCache, buildShadowFast, makeR3Engine, O, Dvalidators, Mp, CFG, REPO };
