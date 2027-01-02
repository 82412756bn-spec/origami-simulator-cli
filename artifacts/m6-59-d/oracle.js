'use strict';
/**
 * M6-59-D Shadow Geometry Oracle (read-only shadow module; no production imports mutated)
 * Implements FaceHealth / FaceRelation / EdgeFaceRelation with proof levels:
 *   exact            - convex clip or ear-clipping triangulation + triangle clip
 *   sampling-estimate- only used for non-simple polygons; always flagged, never proof of exactness
 *   inconclusive     - method disagreement / gray band
 * Sampling is never accepted as exact proof; ambiguous is a first-class result.
 */
const CFG = {
  epsRelList: [1e-4, 1e-3, 1e-2, 1e-1],
  positiveRel: 1e-4,
  degenerateRel: 1e-5,
  angleSinFloor: 1e-3,
  collinearSinFloor: 1e-6,
  sliverIsoperimetricFloor: 1e-4,
  samplingN: [256, 512],
  boundaryEpsForDisjointCheck: 1e-3
};

const signedArea = (poly) => { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const areaAbs = (poly) => Math.abs(signedArea(poly));
const orient = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const pointSegDistT = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1]; const L2 = dx * dx + dy * dy;
  if (L2 === 0) return { d: dist(p, a), t: 0 };
  let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2;
  t = Math.max(0, Math.min(1, t));
  return { d: Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)), t };
};
const pointInPoly = (p, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (((a[1] > p[1]) !== (b[1] > p[1])) && (p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0])) inside = !inside;
  }
  return inside;
};
const polyBoundaryDistance = (p, poly) => { let d = Infinity; for (let i = 0; i < poly.length; i++) d = Math.min(d, pointSegDistT(p, poly[i], poly[(i + 1) % poly.length]).d); return d; };
const isConvex = (poly) => {
  if (poly.length < 3) return false;
  const s = new Set();
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], c = poly[(i + 2) % poly.length];
    const o = orient(a, b, c);
    s.add(o > 1e-12 ? '+' : (o < -1e-12 ? '-' : '0'));
  }
  s.delete('0');
  return s.size <= 1;
};
const selfIntersections = (poly, maxReport = 50) => {
  const n = poly.length; const hits = [];
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = poly[i], b = poly[(i + 1) % n], c = poly[j], d = poly[(j + 1) % n];
    if (orient(a, b, c) * orient(a, b, d) < -1e-12 && orient(c, d, a) * orient(c, d, b) < -1e-12) { hits.push([i, j]); if (hits.length >= maxReport) return hits; }
  }
  return hits;
};
const clipConvex = (subject, clipper) => {
  let out = subject.map((p) => p.slice());
  const ccw = signedArea(clipper) < 0 ? clipper.slice().reverse() : clipper;
  const inside = (p, a, b) => orient(a, b, p) >= -1e-12;
  const lineInter = (p, q, a, b) => {
    const r = [q[0] - p[0], q[1] - p[1]], s = [b[0] - a[0], b[1] - a[1]];
    const den = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(den) < 1e-18) return q;
    const t = ((a[0] - p[0]) * s[1] - (a[1] - p[1]) * s[0]) / den;
    return [p[0] + t * r[0], p[1] + t * r[1]];
  };
  for (let e = 0; e < ccw.length; e++) {
    const a = ccw[e], b = ccw[(e + 1) % ccw.length];
    const input = out; out = [];
    if (input.length === 0) break;
    let prev = input[input.length - 1];
    for (const cur of input) {
      const pin = inside(prev, a, b), cin = inside(cur, a, b);
      if (cin) { if (!pin) out.push(lineInter(prev, cur, a, b)); out.push(cur); }
      else if (pin) out.push(lineInter(prev, cur, a, b));
      prev = cur;
    }
  }
  return out;
};
const pointInTri = (p, a, b, c) => (orient(a, b, p) >= -1e-12 && orient(b, c, p) >= -1e-12 && orient(c, a, p) >= -1e-12);
const triangulate = (poly) => {
  if (poly.length < 3) return null;
  const V = poly.map((p) => p.slice());
  if (signedArea(V) < 0) V.reverse();
  const idx = V.map((_, i) => i);
  const tris = []; let guard = 0;
  while (idx.length > 3 && guard++ < 10000) {
    let found = false;
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i - 1 + idx.length) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length];
      const A = V[ia], B = V[ib], C = V[ic];
      if (orient(A, B, C) <= 1e-12) continue;
      let contains = false;
      for (const j of idx) { if (j === ia || j === ib || j === ic) continue; if (pointInTri(V[j], A, B, C)) { contains = true; break; } }
      if (contains) continue;
      tris.push([A, B, C]); idx.splice(i, 1); found = true; break;
    }
    if (!found) return null;
  }
  if (idx.length === 3 && orient(V[idx[0]], V[idx[1]], V[idx[2]]) > 1e-12) tris.push([V[idx[0]], V[idx[1]], V[idx[2]]]);
  return tris;
};
const samplingOverlap = (A, B, N) => {
  const ax0 = Math.min(...A.map((p) => p[0])), ax1 = Math.max(...A.map((p) => p[0]));
  const ay0 = Math.min(...A.map((p) => p[1])), ay1 = Math.max(...A.map((p) => p[1]));
  const bx0 = Math.min(...B.map((p) => p[0])), bx1 = Math.max(...B.map((p) => p[0]));
  const by0 = Math.min(...B.map((p) => p[1])), by1 = Math.max(...B.map((p) => p[1]));
  const x0 = Math.max(ax0, bx0), x1 = Math.min(ax1, bx1), y0 = Math.max(ay0, by0), y1 = Math.min(ay1, by1);
  if (!(x1 > x0) || !(y1 > y0)) return { area: 0, ratio: 0, hits: 0 };
  let hits = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const p = [x0 + (i + 0.5) * (x1 - x0) / N, y0 + (j + 0.5) * (y1 - y0) / N];
    if (pointInPoly(p, A) && pointInPoly(p, B)) hits++;
  }
  const area = hits / (N * N) * (x1 - x0) * (y1 - y0);
  const minA = Math.min(areaAbs(A), areaAbs(B));
  return { area, ratio: minA > 0 ? area / minA : null, hits, n: N };
};
const boundaryClassify = (A, B, eps) => {
  const res = { raw_proper_crossings: 0, proper_crossings: 0, endpoint_touches: 0, collinear_overlaps: 0, collinear_overlap_max_len: 0, strict_vertices_A_in_B: 0, strict_vertices_B_in_A: 0 };
  const nA = A.length, nB = B.length;
  for (let i = 0; i < nA; i++) {
    const a = A[i], b = A[(i + 1) % nA];
    for (let j = 0; j < nB; j++) {
      const c = B[j], d = B[(j + 1) % nB];
      const o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
      const dirA = [b[0] - a[0], b[1] - a[1]], dirB = [d[0] - c[0], d[1] - c[1]];
      const LA = Math.hypot(dirA[0], dirA[1]), LB = Math.hypot(dirB[0], dirB[1]);
      const sinAngle = LA > 0 && LB > 0 ? Math.abs(dirA[0] * dirB[1] - dirA[1] * dirB[0]) / (LA * LB) : 0;
      if (o1 * o2 < 0 && o3 * o4 < 0) {
        res.raw_proper_crossings++;
        const den = dirA[0] * dirB[1] - dirA[1] * dirB[0];
        const t = ((c[0] - a[0]) * dirB[1] - (c[1] - a[1]) * dirB[0]) / den;
        const p = [a[0] + t * dirA[0], a[1] + t * dirA[1]];
        const minEnd = Math.min(dist(p, a), dist(p, b), dist(p, c), dist(p, d));
        if (minEnd > eps && sinAngle > CFG.angleSinFloor) res.proper_crossings++; else res.endpoint_touches++;
        continue;
      }
      if (sinAngle < CFG.collinearSinFloor) {
        const dA = Math.max(pointSegDistT(a, c, d).d, pointSegDistT(b, c, d).d);
        const dB = Math.max(pointSegDistT(c, a, b).d, pointSegDistT(d, a, b).d);
        if (Math.max(dA, dB) <= eps) {
          const ux = dirA[0] / LA, uy = dirA[1] / LA;
          const ta = (a[0] - c[0]) * ux + (a[1] - c[1]) * uy, tb = (b[0] - c[0]) * ux + (b[1] - c[1]) * uy;
          const tc = 0, td = (d[0] - c[0]) * ux + (d[1] - c[1]) * uy;
          const lo = Math.max(Math.min(ta, tb), Math.min(tc, td)), hi = Math.min(Math.max(ta, tb), Math.max(tc, td));
          if (hi - lo > eps) { res.collinear_overlaps++; res.collinear_overlap_max_len = Math.max(res.collinear_overlap_max_len, hi - lo); continue; }
        }
      }
      const touches = [pointSegDistT(a, c, d).d, pointSegDistT(b, c, d).d, pointSegDistT(c, a, b).d, pointSegDistT(d, a, b).d].filter((x) => x <= eps).length;
      if (touches > 0) res.endpoint_touches++;
    }
  }
  for (const p of A) if (pointInPoly(p, B) && polyBoundaryDistance(p, B) > eps) res.strict_vertices_A_in_B++;
  for (const p of B) if (pointInPoly(p, A) && polyBoundaryDistance(p, A) > eps) res.strict_vertices_B_in_A++;
  return res;
};

// ---------- FaceHealth ----------
function polygonHealth(poly, unfoldedPoly) {
  const areaF = areaAbs(poly);
  const areaU = unfoldedPoly ? areaAbs(unfoldedPoly) : null;
  const selfInt = selfIntersections(poly);
  const perim = (() => { let p = 0; for (let i = 0; i < poly.length; i++) p += dist(poly[i], poly[(i + 1) % poly.length]); return p; })();
  const iso = perim > 0 ? 4 * Math.PI * areaF / (perim * perim) : 0;
  const coordSet = new Set(poly.map((p) => Math.round(p[0] * 1e9) + ',' + Math.round(p[1] * 1e9)));
  let validity = 'valid';
  if (areaF <= 1e-12) validity = 'collapsed-zero-area';
  else if (selfInt.length > 0) validity = 'self-intersecting';
  else if (iso < CFG.sliverIsoperimetricFloor) validity = 'degenerate-sliver';
  return { area: areaF, unfolded_area: areaU, convex: isConvex(poly), simple: selfInt.length === 0, self_intersection_pairs: selfInt, perim, isoperimetric_ratio: iso, unique_coords: coordSet.size, repeated_coords: poly.length - coordSet.size, validity };
}
function faceHealth(faceId, FV, Vf, V) {
  const polyF = FV[faceId].map((v) => Vf[v]);
  const polyU = FV[faceId].map((v) => [V[v][0], V[v][1]]);
  const h = polygonHealth(polyF, polyU);
  return { face: faceId, ...h, collapsed: h.area <= 1e-12 && h.unfolded_area > 1e-12 };
}

// ---------- FaceRelation ----------
function faceRelation(polyA, polyB, healthA, healthB, cfg = CFG) {
  const out = { relation: null, proof: null, method: null, score: {}, boundary: {}, threshold_margin: null, threshold_sensitive: false, reason: null, cfg_used: { positiveRel: cfg.positiveRel, degenerateRel: cfg.degenerateRel, epsRelList: cfg.epsRelList } };
  // invalid face health shortcuts
  const invalidA = healthA && healthA.validity !== 'valid';
  const invalidB = healthB && healthB.validity !== 'valid';
  const healthIssue = invalidA ? healthA.validity : (invalidB ? healthB.validity : null);
  if ((invalidA && healthA.validity === 'collapsed-zero-area') || (invalidB && healthB.validity === 'collapsed-zero-area')) {
    out.relation = 'zero-area-face'; out.proof = 'health-shortcut'; out.method = 'FaceHealth';
    out.reason = 'face-health-invalid:collapsed-zero-area'; out.health_issue = healthIssue;
    return out;
  }
  // self-intersecting / degenerate-sliver: still evaluate geometry (sampling for non-simple; exact for simple)
  // so a potentially valid overlap is not silently dropped; relation is downgraded by health below.
  const areaA = areaAbs(polyA), areaB = areaAbs(polyB), minA = Math.min(areaA, areaB);
  let interArea = null, polygons = [], method = null, proof = null, sampling = null;
  const simpleA = healthA ? healthA.simple : selfIntersections(polyA).length === 0;
  const simpleB = healthB ? healthB.simple : selfIntersections(polyB).length === 0;
  const convA = healthA ? healthA.convex : isConvex(polyA);
  const convB = healthB ? healthB.convex : isConvex(polyB);
  if (!simpleA || !simpleB) {
    method = 'sampling-estimate'; proof = 'sampling-estimate';
    const s256 = samplingOverlap(polyA, polyB, cfg.samplingN[0]);
    const s512 = samplingOverlap(polyA, polyB, cfg.samplingN[1]);
    sampling = { n256: s256, n512: s512 };
    interArea = s512.area;
    out.relation = 'ambiguous';
    out.reason = 'non-simple-face: sampling-only';
  } else if (convA && convB) {
    method = 'convex-clip'; proof = 'exact';
    const ip = clipConvex(polyA, polyB);
    interArea = ip.length >= 3 ? areaAbs(ip) : 0;
    polygons = ip.length >= 3 ? [ip] : [];
  } else {
    const ta = triangulate(polyA), tb = triangulate(polyB);
    if (ta && tb) {
      method = 'triangulation+clip'; proof = 'exact';
      interArea = 0;
      for (const t1 of ta) for (const t2 of tb) {
        const ip = clipConvex(t1, t2);
        if (ip.length >= 3) { const a = areaAbs(ip); if (a > 1e-14) { interArea += a; polygons.push(ip); } }
      }
    } else {
      method = 'sampling-estimate'; proof = 'sampling-estimate';
      const s256 = samplingOverlap(polyA, polyB, cfg.samplingN[0]);
      const s512 = samplingOverlap(polyA, polyB, cfg.samplingN[1]);
      sampling = { n256: s256, n512: s512 };
      interArea = s512.area;
      out.relation = 'ambiguous'; out.reason = 'triangulation-failed: sampling-only';
    }
  }
  const ratio = minA > 0 ? interArea / minA : null;
  out.method = method; out.proof = proof;
  out.score = { area_a: areaA, area_b: areaB, intersection_area: interArea, ratio_to_min_area: ratio, sampling };
  out.health = { a: healthA ? healthA.validity : 'unknown', b: healthB ? healthB.validity : 'unknown' };
  if (healthIssue) out.health_issue = healthIssue;
  if (out.relation === 'ambiguous' && proof === 'sampling-estimate') {
    out.reason = out.reason || 'sampling-only';
    if (healthIssue) out.reason += ';face-health-invalid:' + healthIssue;
    return out;
  }
  if (proof === 'exact') {
    if (interArea === 0 || ratio === null) {
      // distinguish boundary-touch vs disjoint cheaply at one eps
      const epsAbs = (cfg.epsRelList[1] || 1e-3);
      const bc = boundaryClassify(polyA, polyB, epsAbs);
      out.boundary = { eps_rel: epsAbs, ...bc };
      const contact = bc.proper_crossings > 0 || bc.endpoint_touches > 0 || bc.collinear_overlaps > 0 || bc.strict_vertices_A_in_B > 0 || bc.strict_vertices_B_in_A > 0;
      out.relation = contact ? 'boundary-touch' : 'disjoint';
      return out;
    }
    out.threshold_margin = ratio / cfg.positiveRel;
    out.threshold_sensitive = ratio < 2 * cfg.positiveRel;
    if (ratio >= cfg.positiveRel) { out.relation = 'positive-area-overlap'; }
    else if (ratio < cfg.degenerateRel) { out.relation = 'degenerate-contact'; }
    else { out.relation = 'ambiguous'; out.reason = 'ratio-in-grey-band:' + ratio; }
    if (healthIssue) {
      out.reason = 'face-health-invalid:' + healthIssue + (out.reason ? ';' + out.reason : '');
      out.health_issue = healthIssue;
      if (healthIssue === 'self-intersecting') out.relation = 'ambiguous';
      else if (healthIssue === 'degenerate-sliver') out.relation = 'degenerate-contact';
    }
  }
  return out;
}

// ---------- EdgeFaceRelation ----------
const segmentFaceClassify = (seg, poly, eps) => {
  const [a, b] = seg;
  const res = { raw_proper_crossings: 0, proper_crossings: 0, endpoint_touches: 0, collinear_overlaps: 0, collinear_overlap_max_len: 0, strict_endpoints_inside: 0 };
  const dirA = [b[0] - a[0], b[1] - a[1]]; const LA = Math.hypot(dirA[0], dirA[1]);
  const nB = poly.length;
  for (let j = 0; j < nB; j++) {
    const c = poly[j], d = poly[(j + 1) % nB];
    const o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
    const dirB = [d[0] - c[0], d[1] - c[1]]; const LB = Math.hypot(dirB[0], dirB[1]);
    const sinAngle = LA > 0 && LB > 0 ? Math.abs(dirA[0] * dirB[1] - dirA[1] * dirB[0]) / (LA * LB) : 0;
    if (o1 * o2 < 0 && o3 * o4 < 0) {
      res.raw_proper_crossings++;
      const den = dirA[0] * dirB[1] - dirA[1] * dirB[0];
      const t = ((c[0] - a[0]) * dirB[1] - (c[1] - a[1]) * dirB[0]) / den;
      const p = [a[0] + t * dirA[0], a[1] + t * dirA[1]];
      const minEnd = Math.min(dist(p, a), dist(p, b), dist(p, c), dist(p, d));
      if (minEnd > eps && sinAngle > CFG.angleSinFloor) res.proper_crossings++; else res.endpoint_touches++;
      continue;
    }
    if (sinAngle < CFG.collinearSinFloor) {
      const dA = Math.max(pointSegDistT(a, c, d).d, pointSegDistT(b, c, d).d);
      const dB = Math.max(pointSegDistT(c, a, b).d, pointSegDistT(d, a, b).d);
      if (Math.max(dA, dB) <= eps) {
        const ux = dirA[0] / LA, uy = dirA[1] / LA;
        const ta = 0, tb = LA;
        const tc = (c[0] - a[0]) * ux + (c[1] - a[1]) * uy, td = (d[0] - a[0]) * ux + (d[1] - a[1]) * uy;
        const lo = Math.max(Math.min(ta, tb), Math.min(tc, td)), hi = Math.min(Math.max(ta, tb), Math.max(tc, td));
        if (hi - lo > eps) { res.collinear_overlaps++; res.collinear_overlap_max_len = Math.max(res.collinear_overlap_max_len, hi - lo); continue; }
      }
    }
    const touches = [pointSegDistT(a, c, d).d, pointSegDistT(b, c, d).d, pointSegDistT(c, a, b).d, pointSegDistT(d, a, b).d].filter((x) => x <= eps).length;
    if (touches > 0) res.endpoint_touches++;
  }
  for (const p of [a, b]) if (pointInPoly(p, poly) && polyBoundaryDistance(p, poly) > eps) res.strict_endpoints_inside++;
  return res;
};
function classifyEdgeFaceFromFlags(flags) {
  if (flags.proper_crossings > 0) return 'proper-crossing';
  if (flags.collinear_overlaps > 0) return 'collinear-overlap';
  if (flags.endpoint_touches > 0) return 'endpoint-touch';
  if (flags.strict_endpoints_inside > 0) return 'strict-inside';
  return 'no-intersection';
}
function edgeFaceRelation(seg, facePoly, cfg = CFG) {
  const perEps = {}; const classByEps = {};
  for (const eps of cfg.epsRelList) {
    const f = segmentFaceClassify(seg, facePoly, eps);
    perEps[String(eps)] = f;
    classByEps[String(eps)] = classifyEdgeFaceFromFlags(f);
  }
  const canonical = classByEps['0.001'] || classByEps[Object.keys(classByEps)[0]];
  const classes = new Set(Object.values(classByEps));
  return { relation: canonical, class_by_eps: classByEps, flags_by_eps: perEps, eps_sensitive: classes.size > 1, proof: 'exact-orient', method: 'segment-vs-polygon' };
}

module.exports = { CFG, signedArea, areaAbs, orient, dist, pointSegDistT, pointInPoly, polyBoundaryDistance, isConvex, selfIntersections, clipConvex, triangulate, samplingOverlap, boundaryClassify, polygonHealth, faceHealth, faceRelation, segmentFaceClassify, edgeFaceRelation };
