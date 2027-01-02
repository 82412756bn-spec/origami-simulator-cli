'use strict';
/**
 * M6-59-D shadow validators:
 *  - Geometry Oracle relation cache
 *  - Shadow BF/BI builder (D3)
 *  - CF/FC validator R1-R6 (D2)
 *  - Constraint premise validator ExF/ExE + transitivity lazy (D4)
 */
const oracle = require('./oracle.js');
const M = require('/home/rayna/文档/origami-simulator-cli/src/solver/defox/math.js').M;
const CON = require('/home/rayna/文档/origami-simulator-cli/src/solver/defox/constraints.js').CON;

function keyPair(a, b) { return a < b ? a + '_' + b : b + '_' + a; }

function makeRelationCache(c) {
  const cache = new Map();
  function get(a, b) {
    if (a === b) return { relation: 'self', proof: 'n/a', method: 'n/a' };
    const k = keyPair(a, b);
    if (cache.has(k)) return cache.get(k);
    const r = oracle.faceRelation(c.facePoly[a], c.facePoly[b], c.faceHealth[a], c.faceHealth[b], oracle.CFG);
    r.pair = [a, b];
    cache.set(k, r);
    return r;
  }
  return { cache, get };
}

function bboxOf(poly) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of poly) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  return [x0, x1, y0, y1];
}
function bboxOverlap(b1, b2) { return b1[0] <= b2[1] && b2[0] <= b1[1] && b1[2] <= b2[3] && b2[2] <= b1[3]; }

// ---------------- D3 Shadow BF/BI builder ----------------
function buildShadowBF(c, relCache) {
  const F = c.FV.length;
  const bboxes = c.facePoly.map(bboxOf);
  const candidates = new Map();
  // all bbox-overlap face pairs (geometry candidate recall, not BFS order)
  for (let a = 0; a < F; a++) for (let b = a + 1; b < F; b++) {
    if (bboxOverlap(bboxes[a], bboxes[b])) candidates.set(keyPair(a, b), { a, b, from: 'bbox' });
  }
  // cell/legacy pairs are candidates too (so we can expose CF pseudo variables)
  for (const k of c.BF_cell) { const d = M.decode(k); const kk = keyPair(d[0], d[1]); if (!candidates.has(kk)) candidates.set(kk, { a: d[0], b: d[1], from: 'cell' }); else candidates.get(kk).from += '+cell'; }
  for (const k of c.BF) { const d = M.decode(k); const kk = keyPair(d[0], d[1]); if (!candidates.has(kk)) candidates.set(kk, { a: d[0], b: d[1], from: 'bf' }); }
  const shadowSet = new Set(); const shadowPairs = []; const quarantine = []; const relCounts = {}; let disjointCount = 0;
  for (const [, cand] of candidates) {
    const rel = relCache.get(cand.a, cand.b);
    const cls = rel.relation;
    relCounts[cls] = (relCounts[cls] || 0) + 1;
    const rec = {
      pair: [cand.a, cand.b], relation: cls, proof: rel.proof, method: rel.method,
      ratio: rel.score && rel.score.ratio_to_min_area !== undefined ? rel.score.ratio_to_min_area : null,
      threshold_sensitive: rel.threshold_sensitive || false,
      health_a: c.faceHealth[cand.a].validity, health_b: c.faceHealth[cand.b].validity,
      candidate_from: cand.from
    };
    if (cls === 'positive-area-overlap' && rel.proof === 'exact') {
      const key = M.encode_order_pair([cand.a, cand.b]);
      shadowSet.add(key); shadowPairs.push(rec);
    } else if (cls === 'disjoint') {
      if (cand.from.includes('cell') || cand.from.includes('bf')) quarantine.push({ ...rec, quarantine_reason: 'CF/BF pseudo-variable (geometry disjoint)' });
      else disjointCount++;
    } else {
      let reason = cls;
      const hv = rec.health_a !== 'valid' ? rec.health_a : (rec.health_b !== 'valid' ? rec.health_b : null);
      if (cls === 'zero-area-face') reason = 'zero-area-face';
      else if (hv && hv !== 'valid') reason = 'face-health-invalid:' + hv + ' (relation=' + cls + ')';
      else if (cls === 'ambiguous') reason = 'ambiguous';
      else if (cls === 'degenerate-contact') reason = 'degenerate-contact';
      else if (cls === 'boundary-touch') reason = 'boundary-touch';
      quarantine.push({ ...rec, quarantine_reason: reason });
    }
  }
  shadowPairs.sort((x, y) => x.pair[0] - y.pair[0] || x.pair[1] - y.pair[1]);
  return { shadowSet, shadowPairs, quarantine, relCounts, disjointCount, candidateCount: candidates.size, bboxes };
}

// ---------------- D2 CF/FC validator R1-R6 ----------------
function validateCF(c, relCache, shadowRes, opts = {}) {
  const { CF, FC, CP, SC, SP, SE, EF, sfMap, cellPoly, cellArea, bboxArea } = c;
  const out = { R1_mismatch: 0, R1_samples: [], R2_bad: 0, R2_samples: [] };
  // R1/R2
  for (let ci = 0; ci < CF.length; ci++) {
    for (const f of CF[ci]) {
      if (f === undefined || f === null) { out.R2_bad++; if (out.R2_samples.length < 10) out.R2_samples.push({ cell: ci, face: f }); continue; }
      const fc = FC[f];
      if (!fc || fc.indexOf(ci) < 0) { out.R1_mismatch++; if (out.R1_samples.length < 10) out.R1_samples.push({ cell: ci, face: f }); }
    }
  }
  for (let f = 0; f < FC.length; f++) for (const ci of FC[f]) if (!CF[ci] || CF[ci].indexOf(f) < 0) { out.R1_mismatch++; if (out.R1_samples.length < 10) out.R1_samples.push({ cell: ci, face: f, reverse: true }); }
  // R6 orphan faces (valid geometry, FC empty)
  out.orphan_faces = [];
  for (let f = 0; f < c.FV.length; f++) {
    if (c.faceHealth[f].validity === 'valid' && FC[f].length === 0) out.orphan_faces.push({ face: f, area: c.faceArea[f], validity: c.faceHealth[f].validity });
  }
  // R5 dual invariant
  out.dual_segments = 0; out.dual_violations = [];
  const categoryCounts = {};
  for (let s = 0; s < SC.length; s++) {
    if (SC[s].length !== 2) continue;
    out.dual_segments++;
    const [c1, c2] = SC[s];
    const A = new Set(CF[c1]), B = new Set(CF[c2]);
    const diff = new Set(); for (const f of A) if (!B.has(f)) diff.add(f); for (const f of B) if (!A.has(f)) diff.add(f);
    const sf = new Set(sfMap.get(M.encode_order_pair(SP[s])) || []);
    let same = diff.size === sf.size; if (same) for (const f of diff) if (!sf.has(f)) same = false;
    if (!same) {
      const faces = [...new Set([...diff, ...sf])];
      const cat = [];
      if (faces.some((f) => c.faceHealth[f] && c.faceHealth[f].validity !== 'valid')) cat.push('invalid-face');
      if (faces.some((f) => c.faceHealth[f] && c.faceHealth[f].self_intersection_pairs && c.faceHealth[f].self_intersection_pairs.length > 0)) cat.push('self-intersect-face');
      if (SE[s].length > 1) cat.push('SE_len>1');
      const relMed = c.cellArea.slice().sort((x, y) => x - y)[Math.floor(c.cellArea.length / 2)] || 1;
      if ((cellArea[c1] / relMed < 1e-3) || (cellArea[c2] / relMed < 1e-3) || (cellArea[c1] / bboxArea < 1e-5) || (cellArea[c2] / bboxArea < 1e-5)) cat.push('small-adjacent-cell');
      if (!cat.length) cat.push('unexplained');
      for (const x of cat) categoryCounts[x] = (categoryCounts[x] || 0) + 1;
      if (out.dual_violations.length < 50) out.dual_violations.push({ seg: s, SC: [c1, c2], CF_XOR_diff: [...diff].sort((a, b) => a - b), SF_map: [...sf].sort((a, b) => a - b), SE_len: SE[s].length, categories: cat });
    }
  }
  out.R5_dual_violations = out.dual_violations.length ? undefined : undefined; // placeholder; set below
  out.R5_violation_count = out.dual_violations.length;
  // recompute count fully (we capped list at 50)
  let fullViol = 0;
  for (let s = 0; s < SC.length; s++) {
    if (SC[s].length !== 2) continue;
    const [c1, c2] = SC[s];
    const A = new Set(CF[c1]), B = new Set(CF[c2]);
    const diff = new Set(); for (const f of A) if (!B.has(f)) diff.add(f); for (const f of B) if (!A.has(f)) diff.add(f);
    const sf = new Set(sfMap.get(M.encode_order_pair(SP[s])) || []);
    let same = diff.size === sf.size; if (same) for (const f of diff) if (!sf.has(f)) same = false;
    if (!same) fullViol++;
  }
  out.R5_violation_count = fullViol;
  out.R5_category_counts = categoryCounts;
  // R4 coverage for shadow BF pairs: each geometry-positive pair must share >=1 cell
  out.R4_coverage_gaps = [];
  for (const rec of shadowRes.shadowPairs) {
    const [a, b] = rec.pair;
    const shared = FC[a].filter((ci) => FC[b].includes(ci));
    if (shared.length === 0) { out.R4_coverage_gaps.push({ pair: rec.pair, ratio: rec.ratio }); }
  }
  // R3 CF geometry alignment (optional/full)
  const r3 = opts.r3 || { enabled: false };
  out.R3 = { enabled: !!r3.enabled, checked: 0, counts: {}, samples: [] };
  if (r3.enabled) {
    const limit = r3.limit || Infinity;
    const cellHealth = new Map();
    for (let ci = 0; ci < CF.length; ci++) {
      if (limit !== Infinity && out.R3.checked >= limit) break;
      const cHealth = oracle.polygonHealth(cellPoly[ci], null);
      for (const f of CF[ci]) {
        if (limit !== Infinity && out.R3.checked >= limit) break;
        out.R3.checked++;
        const r = oracle.faceRelation(cellPoly[ci], c.facePoly[f], cHealth, c.faceHealth[f], oracle.CFG);
        const k = r.relation;
        out.R3.counts[k] = (out.R3.counts[k] || 0) + 1;
        if (k !== 'positive-area-overlap' && out.R3.samples.length < 30) out.R3.samples.push({ cell: ci, face: f, relation: k, cell_validity: cHealth.validity, face_validity: c.faceHealth[f].validity, method: r.method, proof: r.proof });
      }
    }
  }
  return out;
}

// ---------------- D4 ExF/ExE premise validator ----------------
function validateExF(c, relCache, shadowRes, opts = {}) {
  const EF = c.EF, CF = c.CF, SC = c.SC, SE = c.SE, BI = c.BI;
  const shadowSet = shadowRes.shadowSet;
  const quarSet = new Set(shadowRes.quarantine.map((q) => M.encode_order_pair(q.pair)));
  const ExF = EF.map(() => new Set());
  for (let i = 0; i < SC.length; i++) {
    const C = SC[i]; if (C.length !== 2) continue;
    const [c1, c2] = C; const F1 = new Set(CF[c1]); const F = [];
    for (const fi of CF[c2]) if (F1.has(fi)) F.push(fi);
    for (const ei of SE[i]) for (const fi of F) ExF[ei].add(fi);
  }
  const out = {
    total: 0, by_type: { 1: {}, 2: {} }, by_status: {}, by_type_status: {},
    f1f2_expect_mismatch: 0, missing_required_pair: 0, missing_samples: [],
    samples: [], premise_samples: []
  };
  const edgeFaceCache = new Map();
  const efRel = (e, f3) => {
    const k = e + '_' + f3;
    if (edgeFaceCache.has(k)) return edgeFaceCache.get(k);
    const seg = [c.Vf[c.EV[e][0]], c.Vf[c.EV[e][1]]];
    const r = oracle.edgeFaceRelation(seg, c.facePoly[f3], oracle.CFG);
    edgeFaceCache.set(k, r); return r;
  };
  for (let e = 0; e < ExF.length; e++) {
    if (EF[e].length !== 2) continue;
    const [f1, f2] = EF[e];
    for (const f3 of ExF[e]) {
      if (f1 === f3 || f2 === f3) continue;
      out.total++;
      const f1f2rel = relCache.get(f1, f2).relation;
      const type = (f1f2rel === 'positive-area-overlap') ? 1 : 2; // conceptual type per oracle (vs legacy BI below)
      const legacyType = BI.has(M.encode_order_pair([f1, f2])) ? 1 : 2;
      if ((type === 1) !== (legacyType === 1)) out.f1f2_expect_mismatch++;
      const ef = efRel(e, f3);
      const cls = ef.relation;
      let status;
      if (cls === 'proper-crossing') status = 'supported-proper-crossing';
      else if (cls === 'strict-inside') status = 'needs-review-strict-inside';
      else if (cls === 'endpoint-touch' || cls === 'collinear-overlap' || cls === 'boundary-touch') status = 'unsupported-boundary-contact';
      else if (cls === 'no-intersection') status = 'unsupported-no-intersection';
      else status = 'ambiguous';
      if (ef.eps_sensitive) status += '+eps-sensitive';
      out.by_status[status] = (out.by_status[status] || 0) + 1;
      out.by_type[legacyType] = out.by_type[legacyType] || {};
      out.by_type[legacyType][cls] = (out.by_type[legacyType][cls] || 0) + 1;
      out.by_type_status[legacyType] = out.by_type_status[legacyType] || {};
      out.by_type_status[legacyType][status] = (out.by_type_status[legacyType][status] || 0) + 1;
      // required pairs
      const F = legacyType === 1 ? [f1, f2, f3] : [f1, f2, f3, f3];
      const req = legacyType === 1 ? [[f1, f3], [f3, f2]] : [[f1, f3], [f2, f3]];
      let missing = false;
      for (const [a, b] of req) {
        const k = M.encode_order_pair([a, b]);
        if (!shadowSet.has(k)) {
          missing = true;
          out.missing_required_pair++;
          if (out.missing_samples.length < 30) out.missing_samples.push({ edge: e, f1, f2, f3, pair: [a, b], in_BF_BFS: c.setBF.has(k), in_CF2: c.setCellBF.has(k), in_quarantine: quarSet.has(k), face_health: [c.faceHealth[a].validity, c.faceHealth[b].validity] });
        }
      }
      if (opts.collectSamples !== false && out.samples.length < 100 && (status.startsWith('unsupported') || status.startsWith('needs-review') || missing)) {
        out.samples.push({ edge: e, EF: [f1, f2], f3, legacyType, oracleF1F2: f1f2rel, edge_face_relation: cls, class_by_eps: ef.class_by_eps, status, missing_required_pair: missing, required_pairs: req });
      }
    }
  }
  return out;
}

function validateExE(c, relCache, shadowRes) {
  const EF = c.EF, SE = c.SE, BI = c.BI;
  const shadowSet = shadowRes.shadowSet;
  const ExE = EF.map(() => new Set());
  for (const edges of SE) for (let j = 0; j < edges.length; j++) for (let k = j + 1; k < edges.length; k++) {
    const a = Math.min(edges[j], edges[k]), b = Math.max(edges[j], edges[k]); ExE[a].add(b);
  }
  const out = { total: 0, by_type: { 0: 0, 1: 0, 2: 0 }, missing_required_pair: 0, missing_samples: [], non_unique_quads: 0, non_unique_samples: [], nonparallel_edges: 0 };
  for (let e1 = 0; e1 < ExE.length; e1++) {
    for (const e2 of ExE[e1]) {
      if (EF[e1].length !== 2 || EF[e2].length !== 2) continue;
      const [f1, f2] = EF[e1], [f3, f4] = EF[e2];
      const uniq = new Set([f1, f2, f3, f4]);
      if (uniq.size < 4) { out.non_unique_quads++; if (out.non_unique_samples.length < 20) out.non_unique_samples.push({ e1, e2, EF1: EF[e1], EF2: EF[e2] }); }
      const a1 = c.Vf[c.EV[e1][0]], b1 = c.Vf[c.EV[e1][1]], a2 = c.Vf[c.EV[e2][0]], b2 = c.Vf[c.EV[e2][1]];
      const LA = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]), LB = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]);
      const sinA = LA > 0 && LB > 0 ? Math.abs((b1[0] - a1[0]) * (b2[1] - a2[1]) - (b1[1] - a1[1]) * (b2[0] - a2[0])) / (LA * LB) : 0;
      if (sinA > oracle.CFG.angleSinFloor) out.nonparallel_edges++;
      const f1f2 = BI.has(M.encode_order_pair([f1, f2])) ? 1 : 0;
      const f1f3 = BI.has(M.encode_order_pair([f1, f3])) ? 1 : 0;
      const f1f4 = BI.has(M.encode_order_pair([f1, f4])) ? 1 : 0;
      const choice = (f1f2 << 2) | (f1f3 << 1) | f1f4;
      if (choice === 4) continue;
      let type = null, F = null;
      switch (choice) {
        case 0: type = 1; F = [f3, f4, f2]; break;
        case 1: type = 2; F = [f1, f2, f4, f3]; break;
        case 2: type = 2; F = [f1, f2, f3, f4]; break;
        case 3: type = 1; F = [f3, f4, f1]; break;
        case 5: type = 1; F = [f1, f2, f4]; break;
        case 6: type = 1; F = [f1, f2, f3]; break;
        case 7: type = 0; F = [f1, f2, f3, f4]; break;
      }
      if (type === null) continue;
      out.total++; out.by_type[type]++;
      const pairs = CON.type_F_2_pairs(type, F);
      let miss = false;
      for (const [a, b] of pairs) if (!shadowSet.has(M.encode_order_pair([a, b]))) {
        miss = true; out.missing_required_pair++;
        if (out.missing_samples.length < 30) out.missing_samples.push({ e1, e2, type, F, pair: [a, b] });
      }
    }
  }
  return out;
}

// ---------------- D4 transitivity lazy ----------------
function lazyTransitivity(FC, CF, f1, f2) {
  // lazy: intersect FC sets first, then union CF card of shared cells; no global materialization
  const A = FC[f1], B = FC[f2];
  let small = A, big = B;
  if (A.length > B.length) { small = B; big = A; }
  const bigSet = new Set(big);
  const cells = [];
  for (const ci of small) if (bigSet.has(ci)) cells.push(ci);
  if (cells.length === 0) return [];
  const T = new Set();
  for (const ci of cells) for (const f3 of CF[ci]) { if (f3 !== f1 && f3 !== f2) T.add(f3); }
  return Array.from(T).sort((a, b) => a - b);
}
function referenceTransitivity(FC, CF, f1, f2) {
  const T = new Set();
  for (let ci = 0; ci < CF.length; ci++) {
    if (!FC[f1].includes(ci) || !FC[f2].includes(ci)) continue;
    for (const f3 of CF[ci]) { if (f3 !== f1 && f3 !== f2) T.add(f3); }
  }
  return Array.from(T).sort((a, b) => a - b);
}
function validateTransitivityLazy(c, opts = {}) {
  const { FC, CF, BF } = c;
  const sampleSize = opts.sampleSize === undefined ? 100 : opts.sampleSize;
  const out = { variables: BF.length, sample_checked: 0, mismatches: [], raw_triples_total: 0, max_triples_per_var: 0, zero_triple_vars: 0 };
  // streaming full lazy to compute count without materializing
  for (const key of BF) {
    const [f1, f2] = M.decode(key);
    const t = lazyTransitivity(FC, CF, f1, f2);
    out.raw_triples_total += t.length;
    if (t.length > out.max_triples_per_var) out.max_triples_per_var = t.length;
    if (t.length === 0) out.zero_triple_vars++;
  }
  // deterministic sample reference comparison
  let step = Math.max(1, Math.floor(BF.length / Math.max(1, sampleSize)));
  for (let i = 0; i < BF.length && out.sample_checked < sampleSize; i += step) {
    const [f1, f2] = M.decode(BF[i]);
    const a = lazyTransitivity(FC, CF, f1, f2);
    const b = referenceTransitivity(FC, CF, f1, f2);
    out.sample_checked++;
    if (a.length !== b.length || a.some((x, j) => x !== b[j])) out.mismatches.push({ pair: [f1, f2], lazy_len: a.length, ref_len: b.length });
  }
  return out;
}
// measured lazy benchmark with LRU cache & streaming for a case (e.g. honeycombKiri)
function benchmarkTransitivityLazy(c, opts = {}) {
  const { FC, CF, BF } = c;
  const cacheLimit = opts.cacheLimit || 1024;
  const cache = new Map(); let hits = 0, misses = 0;
  const t0 = Date.now();
  let total = 0, maxPerVar = 0;
  const checksum = { sum: 0, xor: 0 };
  for (const key of BF) {
    let t;
    if (cache.has(key)) { t = cache.get(key); hits++; }
    else {
      misses++;
      const [f1, f2] = M.decode(key);
      t = lazyTransitivity(FC, CF, f1, f2);
      if (cacheLimit > 0) {
        if (cache.size >= cacheLimit) { const first = cache.keys().next().value; cache.delete(first); }
        cache.set(key, t);
      }
    }
    total += t.length;
    if (t.length > maxPerVar) maxPerVar = t.length;
    let s = 0, x = 0; for (const v of t) { s += v; x ^= v; }
    checksum.sum += s; checksum.xor ^= x;
  }
  const ms = Date.now() - t0;
  return { variables: BF.length, cache_limit: cacheLimit, cache_hits: hits, cache_misses: misses, cache_size_at_end: cache.size, expanded_triples_streamed: total, max_triples_per_var: maxPerVar, checksum, ms };
}

module.exports = { keyPair, makeRelationCache, buildShadowBF, validateCF, validateExF, validateExE, lazyTransitivity, referenceTransitivity, validateTransitivityLazy, benchmarkTransitivityLazy };
