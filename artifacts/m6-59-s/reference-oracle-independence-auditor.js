'use strict';
/**
 * M6-59-S — Independent Oracle Independence Auditor
 * Pure functions; does NOT require/import v2, O/P/Q/R evaluators, pipeline, or oracle.
 * Provides an independent geometry-only polygon oracle (no FaceHealth input)
 * plus counterfactual/dependency auditing helpers.
 */

const GEOM_EPS = 1e-12;
const PROOF_RANK = { missing: 0, unknown: 1, 'sampling-estimate': 2, 'health-shortcut': 2, exact: 3 };

function orient(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
function signedArea(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    s += a[0] * b[1] - a[1] * b[0];
  }
  return s / 2;
}
function areaAbs(poly) { return Math.abs(signedArea(poly)); }
function pointInPoly(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / ((yj - yi) || 1e-30) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}
function pointSegDist(p, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const wx = p[0] - a[0], wy = p[1] - a[1];
  const l2 = vx * vx + vy * vy;
  if (l2 <= 1e-30) return Math.hypot(wx, wy);
  let t = (wx * vx + wy * vy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - (a[0] + t * vx), p[1] - (a[1] + t * vy));
}
function isConvexPoly(poly) {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const o = orient(poly[i], poly[(i + 1) % poly.length], poly[(i + 2) % poly.length]);
    if (Math.abs(o) <= GEOM_EPS) continue;
    const s = o > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
}
function pointInTriangle(p, a, b, c) {
  const d1 = orient(a, b, p), d2 = orient(b, c, p), d3 = orient(c, a, p);
  const hasNeg = d1 < -GEOM_EPS || d2 < -GEOM_EPS || d3 < -GEOM_EPS;
  const hasPos = d1 > GEOM_EPS || d2 > GEOM_EPS || d3 > GEOM_EPS;
  return !(hasNeg && hasPos);
}
function triangulatePoly(poly) {
  if (poly.length < 3) return null;
  if (poly.length === 3) return [poly.slice()];
  let pts = poly.map((p) => [p[0], p[1]]);
  if (signedArea(pts) < 0) pts.reverse();
  const tris = [];
  let guard = 0;
  while (pts.length > 3 && guard++ < 10000) {
    let clipped = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i - 1 + pts.length) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
      if (orient(a, b, c) <= GEOM_EPS) continue;
      let contains = false;
      for (let j = 0; j < pts.length; j++) {
        if (j === i || j === (i - 1 + pts.length) % pts.length || j === (i + 1) % pts.length) continue;
        if (pointInTriangle(pts[j], a, b, c)) { contains = true; break; }
      }
      if (contains) continue;
      tris.push([a, b, c]);
      pts.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) return null;
  }
  if (pts.length === 3) tris.push(pts);
  return tris.length ? tris : null;
}
function lineIntersect(p1, p2, q1, q2) {
  const a1 = p2[1] - p1[1], b1 = p1[0] - p2[0], c1 = a1 * p1[0] + b1 * p1[1];
  const a2 = q2[1] - q1[1], b2 = q1[0] - q2[0], c2 = a2 * q1[0] + b2 * q1[1];
  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) <= 1e-24) return null;
  return [(b2 * c1 - b1 * c2) / det, (a1 * c2 - a2 * c1) / det];
}
function clipConvex(subject, clipper) {
  let clip = clipper.map((p) => [p[0], p[1]]);
  if (signedArea(clip) < 0) clip.reverse();
  let out = subject.map((p) => [p[0], p[1]]);
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length];
    const input = out.slice(); out = [];
    for (let j = 0; j < input.length; j++) {
      const p = input[j], q = input[(j + 1) % input.length];
      const ip = orient(a, b, p) >= -GEOM_EPS;
      const iq = orient(a, b, q) >= -GEOM_EPS;
      if (ip && iq) out.push(q);
      else if (ip && !iq) {
        const x = lineIntersect(p, q, a, b);
        if (x) out.push(x);
      } else if (!ip && iq) {
        const x = lineIntersect(p, q, a, b);
        if (x) out.push(x);
        out.push(q);
      }
    }
  }
  return out;
}
function intersectionAreaGeometryOnly(polyA, polyB, cfg) {
  cfg = cfg || {};
  const convA = isConvexPoly(polyA), convB = isConvexPoly(polyB);
  const ta = convA ? [polyA] : triangulatePoly(polyA);
  const tb = convB ? [polyB] : triangulatePoly(polyB);
  if (!ta || !tb) return { area: null, method: 'triangulation_failed', proof: 'unknown', trianglesA: 0, trianglesB: 0 };
  let area = 0;
  for (const t1 of ta) for (const t2 of tb) {
    const ip = clipConvex(t1, t2);
    if (ip.length >= 3) {
      const a = areaAbs(ip);
      if (a > 1e-14) area += a;
    }
  }
  return {
    area,
    method: convA && convB ? 'convex-clip' : 'triangulation+clip',
    proof: 'exact',
    trianglesA: ta.length,
    trianglesB: tb.length,
    convexA: convA,
    convexB: convB
  };
}
function minBoundaryDistance(polyA, polyB) {
  let best = Infinity;
  for (const p of polyA) for (let i = 0; i < polyB.length; i++) {
    best = Math.min(best, pointSegDist(p, polyB[i], polyB[(i + 1) % polyB.length]));
  }
  for (const p of polyB) for (let i = 0; i < polyA.length; i++) {
    best = Math.min(best, pointSegDist(p, polyA[i], polyA[(i + 1) % polyA.length]));
  }
  return best;
}
function geometryOnlyRelation(polyA, polyB, cfg) {
  cfg = cfg || {};
  const positiveRel = cfg.positiveRel !== undefined ? cfg.positiveRel : 1e-4;
  const degenerateRel = cfg.degenerateRel !== undefined ? cfg.degenerateRel : 1e-5;
  const boundaryEps = cfg.boundaryEps !== undefined ? cfg.boundaryEps : 1e-3;
  const zeroAreaTol = cfg.zeroAreaTol !== undefined ? cfg.zeroAreaTol : 1e-7;
  const ia = intersectionAreaGeometryOnly(polyA, polyB, cfg);
  if (ia.area === null) return { relation: 'unknown', proof: 'unknown', method: ia.method, area: null, ratio: null, trianglesA: ia.trianglesA, trianglesB: ia.trianglesB };
  const minA = Math.min(areaAbs(polyA), areaAbs(polyB));
  const effectiveArea = ia.area <= zeroAreaTol ? 0 : ia.area;
  const ratio = minA > 0 ? effectiveArea / minA : null;
  let relation;
  if (effectiveArea > 0 && ratio !== null) {
    if (ratio >= positiveRel) relation = 'positive-area-overlap';
    else if (ratio < degenerateRel) relation = 'degenerate-contact';
    else relation = 'ambiguous';
  } else {
    const dist = minBoundaryDistance(polyA, polyB);
    relation = dist <= boundaryEps ? 'boundary-touch' : 'disjoint';
  }
  return {
    relation,
    proof: 'exact',
    method: ia.method,
    area: effectiveArea,
    raw_intersection_area: ia.area,
    zero_area_snapped: ia.area > 0 && effectiveArea === 0,
    ratio,
    trianglesA: ia.trianglesA,
    trianglesB: ia.trianglesB,
    boundary_contact: effectiveArea === 0 ? (relation === 'boundary-touch') : null,
    health_independent: true
  };
}

// Simulated source dispatch using FaceHealth metadata (for dependency/counterfactual audit).
function simulateSourceWithHealth(polyA, polyB, healthA, healthB, cfg) {
  cfg = cfg || {};
  const hA = healthA || null, hB = healthB || null;
  if ((hA && hA.validity === 'collapsed-zero-area') || (hB && hB.validity === 'collapsed-zero-area')) {
    return { relation: 'zero-area-face', proof: 'health-shortcut', method: 'FaceHealth', health_dependency: 'health_affects_method_selection_and_proof_label' };
  }
  const simpleA = hA ? hA.simple : null;
  const simpleB = hB ? hB.simple : null;
  const convA = hA ? hA.convex : null;
  const convB = hB ? hB.convex : null;
  let base;
  if (simpleA === false || simpleB === false) {
    base = { relation: 'ambiguous', proof: 'sampling-estimate', method: 'sampling-estimate', health_dependency: 'health_affects_method_selection' };
  } else if (convA === true && convB === true) {
    base = { ...geometryOnlyRelation(polyA, polyB, cfg), method: 'convex-clip', proof: 'exact' };
  } else if (convA === false || convB === false) {
    base = { ...geometryOnlyRelation(polyA, polyB, cfg), method: 'triangulation+clip', proof: 'exact' };
  } else {
    base = geometryOnlyRelation(polyA, polyB, cfg);
  }
  const issue = (hA && hA.validity && hA.validity !== 'valid') ? hA.validity : ((hB && hB.validity && hB.validity !== 'valid') ? hB.validity : null);
  if (issue === 'self-intersecting') base.relation = 'ambiguous';
  if (issue === 'degenerate-sliver') base.relation = 'degenerate-contact';
  if (issue) base.health_dependency = 'health_affects_result_filtering_and_method_selection';
  return base;
}

function fingerprintGeometry(polyA, polyB, extra) {
  const canonical = JSON.stringify({ a: polyA, b: polyB, extra: extra || null }, (k, v) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return Object.keys(v).sort().reduce((o, kk) => { o[kk] = v[kk]; return o; }, {});
    }
    return v;
  });
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < canonical.length; i++) {
    h1 ^= canonical.charCodeAt(i); h1 = (h1 >>> 0) * 16777619 >>> 0;
    h2 = (h2 + canonical.charCodeAt(i) * (i + 1)) >>> 0;
  }
  return ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8);
}
function rankProof(p) {
  if (p === null || p === undefined || p === '') return 0;
  return Object.prototype.hasOwnProperty.call(PROOF_RANK, p) ? PROOF_RANK[p] : 1;
}
function auditRecord(record) {
  const r = record || {};
  const geometry = r.geometry || {};
  const facehealth = r.facehealth || {};
  const derived = r.derived_evidence === true || (Array.isArray(r.derived_chain) && r.derived_chain.length > 0);
  const shared = r.shared_evidence === true || (Array.isArray(r.shared_root_evidence) && r.shared_root_evidence.length > 0);
  const invalidFaces = new Set((facehealth.invalid_faces || []).map(Number));
  const pair = Array.isArray(geometry.pair) ? geometry.pair.map(Number) : [];
  const touchesInvalid = pair.some((f) => invalidFaces.has(f));
  const proofRank = rankProof(geometry.proof || 'missing');
  const relationKnown = geometry.relation && geometry.relation !== 'unknown';
  const independent = !!r.provenance_present && proofRank === 3 && geometry.method && ['convex-clip', 'triangulation+clip'].includes(geometry.method) &&
    geometry.health_a === 'valid' && geometry.health_b === 'valid' && !touchesInvalid && !r.dispatch_health_dependent &&
    !r.proof_health_dependent && !r.derived && !derived && !shared && relationKnown && r.eps_sensitive !== true;
  return {
    classification: !r.provenance_present ? 'provenance_incomplete' : derived ? 'derived_or_shared_not_independent' : shared ? 'derived_or_shared_not_independent' :
      independent ? 'independent_exact' : (relationKnown && proofRank >= 2 ? 'dependent_or_unverified' : 'insufficient_or_unknown_fail_closed'),
    independent_confirmed: independent,
    proof_rank: proofRank,
    dispatch_health_dependent: !!r.dispatch_health_dependent,
    proof_health_dependent: !!r.proof_health_dependent,
    touches_invalid_face: touchesInvalid,
    pair_touches_invalid: touchesInvalid,
    trace: [
      { step: 'provenance', pass: !!r.provenance_present },
      { step: 'proof_rank_exact', pass: proofRank === 3, rank: proofRank },
      { step: 'method_exact', pass: ['convex-clip', 'triangulation+clip'].includes(geometry.method), method: geometry.method || null },
      { step: 'invalid_face_excluded', pass: !touchesInvalid },
      { step: 'dispatch_not_health_dependent', pass: !r.dispatch_health_dependent },
      { step: 'proof_not_health_dependent', pass: !r.proof_health_dependent },
      { step: 'not_derived_or_shared', pass: !derived && !shared },
      { step: 'relation_known', pass: !!relationKnown },
      { step: 'eps_context_preserved', pass: r.eps_present !== false, eps_sensitive: r.eps_sensitive === true, eps_context: r.eps_context || null }
    ]
  };
}
function auditCounterfactual(original, variant) {
  const o = original || {}, v = variant || {};
  const methodDiff = (o.method || null) !== (v.method || null);
  const relationDiff = (o.relation || null) !== (v.relation || null);
  const proofDiff = (o.proof || null) !== (v.proof || null);
  const areaDiff = Math.abs((o.area || 0) - (v.area || 0)) > 1e-9;
  return {
    method_dispatch_changed: methodDiff,
    geometry_result_changed: relationDiff || areaDiff,
    proof_level_changed: proofDiff,
    health_dependency_detected: methodDiff || relationDiff || proofDiff || areaDiff,
    original: { relation: o.relation, proof: o.proof, method: o.method, area: o.area || null },
    variant: { relation: v.relation, proof: v.proof, method: v.method, area: v.area || null }
  };
}
function diffFieldOrder(recordA, recordB) {
  return JSON.stringify(recordA) === JSON.stringify(recordB);
}

module.exports = {
  GEOM_EPS, PROOF_RANK, signedArea, areaAbs, pointInPoly, pointSegDist, isConvexPoly,
  triangulatePoly, clipConvex, intersectionAreaGeometryOnly, minBoundaryDistance,
  geometryOnlyRelation, simulateSourceWithHealth, fingerprintGeometry, rankProof,
  auditRecord, auditCounterfactual, diffFieldOrder
};
