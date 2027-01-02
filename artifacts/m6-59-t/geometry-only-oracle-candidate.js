'use strict';
/**
 * M6-59-T — Geometry-only Oracle dispatch decoupling candidate.
 * Input API has NO FaceHealth parameter. Method dispatch is derived only from raw polygon geometry.
 * Prototype only; does not modify src/ or frozen artifacts.
 */
const A = require('../m6-59-s/reference-oracle-independence-auditor.js');

const DEFAULT_CFG = { positiveRel: 1e-4, degenerateRel: 1e-5, boundaryEps: 1e-3, zeroAreaTol: 1e-7 };

function segmentsProperlyIntersect(a, b, c, d) {
  const orient = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
  return ((o1 > 1e-12 && o2 < -1e-12) || (o1 < -1e-12 && o2 > 1e-12)) &&
         ((o3 > 1e-12 && o4 < -1e-12) || (o3 < -1e-12 && o4 > 1e-12));
}
function isSimplePoly(poly) {
  if (!Array.isArray(poly) || poly.length < 3) return false;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    for (let j = i + 1; j < poly.length; j++) {
      if (j === i || j === (i + 1) % poly.length || (j + 1) % poly.length === i) continue;
      const c = poly[j], d = poly[(j + 1) % poly.length];
      if (segmentsProperlyIntersect(a, b, c, d)) return false;
    }
  }
  return true;
}

function rawGeometryDispatch(polyA, polyB) {
  const convexA = A.isConvexPoly(polyA);
  const convexB = A.isConvexPoly(polyB);
  const simpleA = isSimplePoly(polyA) && (A.triangulatePoly(polyA) !== null || polyA.length === 3);
  const simpleB = isSimplePoly(polyB) && (A.triangulatePoly(polyB) !== null || polyB.length === 3);
  return { simple_a: simpleA, simple_b: simpleB, convex_a: convexA, convex_b: convexB, source: 'raw_geometry_only' };
}

function evaluateGeometryOnlyPair(polyA, polyB, cfg) {
  cfg = Object.assign({}, DEFAULT_CFG, cfg || {});
  const dispatch = rawGeometryDispatch(polyA, polyB);
  if (!dispatch.simple_a || !dispatch.simple_b) {
    return {
      relation: 'unknown', proof: 'inconclusive', method: 'fail-closed:non-simple-raw-geometry',
      area: null, ratio: null, health_input: 'absent', dispatch_basis: dispatch,
      fail_closed: true, fail_closed_reason: 'raw geometry triangulation failed (non-simple or unsupported polygon)'
    };
  }
  const r = A.geometryOnlyRelation(polyA, polyB, cfg);
  return {
    relation: r.relation,
    proof: r.proof,
    method: r.method,
    area: r.area,
    raw_intersection_area: r.raw_intersection_area,
    ratio: r.ratio,
    zero_area_snapped: r.zero_area_snapped,
    triangles_a: r.trianglesA,
    triangles_b: r.trianglesB,
    health_input: 'absent',
    dispatch_basis: dispatch,
    eps_context: { positiveRel: cfg.positiveRel, degenerateRel: cfg.degenerateRel, boundaryEps: cfg.boundaryEps, zeroAreaTol: cfg.zeroAreaTol },
    fail_closed: r.relation === 'unknown' || r.proof !== 'exact',
    fingerprint: A.fingerprintGeometry(polyA, polyB, cfg)
  };
}

module.exports = { DEFAULT_CFG, rawGeometryDispatch, evaluateGeometryOnlyPair };
