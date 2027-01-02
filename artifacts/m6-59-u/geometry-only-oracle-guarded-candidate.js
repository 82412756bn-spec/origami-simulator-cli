'use strict';
/**
 * M6-59-U — Guarded geometry-only Oracle stability wrapper.
 * Wraps T geometry-only candidate with:
 *  - degenerate/zero-area polygon fail-closed guard
 *  - non-simple raw geometry fail-closed
 *  - eps sweep / eps_context preservation (class_by_eps, eps_sensitive)
 * Prototype only; does not modify production or frozen T files.
 */
const T = require('../m6-59-t/geometry-only-oracle-candidate.js');
const A = require('../m6-59-s/reference-oracle-independence-auditor.js');

const DEFAULT_CFG = {
  positiveRel: 1e-4,
  degenerateRel: 1e-5,
  boundaryEps: 1e-3,
  zeroAreaTol: 1e-7,
  eps_list: [1e-7, 1e-6, 1e-4, 1e-3, 1e-2, 1e-1],
  canonicalEps: 1e-3
};

function finitePoly(poly) {
  return Array.isArray(poly) && poly.length >= 3 && poly.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
}

function evaluateGuarded(polyA, polyB, cfg) {
  cfg = Object.assign({}, DEFAULT_CFG, cfg || {});
  if (!finitePoly(polyA) || !finitePoly(polyB)) {
    return { relation: 'unknown', proof: 'inconclusive', method: 'fail-closed:nonfinite-polygon', fail_closed: true, fail_closed_reason: 'polygon coordinates missing or non-finite', health_input: 'absent', eps_context: { eps_list: cfg.eps_list, canonical_eps: cfg.canonicalEps } };
  }
  const areaA = A.areaAbs(polyA), areaB = A.areaAbs(polyB);
  if (!(areaA > 1e-12) || !(areaB > 1e-12)) {
    return {
      relation: 'unknown', proof: 'inconclusive', method: 'fail-closed:degenerate-zero-area-polygon',
      area: null, ratio: null, fail_closed: true,
      fail_closed_reason: 'polygon area <= 1e-12 (degenerate/zero-area)',
      polygon_areas: { a: areaA, b: areaB },
      health_input: 'absent',
      eps_context: { eps_list: cfg.eps_list, canonical_eps: cfg.canonicalEps }
    };
  }
  const dispatch = T.rawGeometryDispatch(polyA, polyB);
  if (!dispatch.simple_a || !dispatch.simple_b) {
    return {
      relation: 'unknown', proof: 'inconclusive', method: 'fail-closed:non-simple-raw-geometry',
      area: null, ratio: null, fail_closed: true,
      fail_closed_reason: 'raw geometry non-simple/triangulation failed',
      dispatch_basis: dispatch,
      health_input: 'absent',
      eps_context: { eps_list: cfg.eps_list, canonical_eps: cfg.canonicalEps }
    };
  }
  const classByEps = {};
  const methodByEps = {};
  const areaByEps = {};
  let canonical = null;
  for (const eps of cfg.eps_list) {
    const r = T.evaluateGeometryOnlyPair(polyA, polyB, {
      positiveRel: cfg.positiveRel, degenerateRel: cfg.degenerateRel,
      boundaryEps: eps, zeroAreaTol: cfg.zeroAreaTol
    });
    classByEps[String(eps)] = r.relation;
    methodByEps[String(eps)] = r.method;
    areaByEps[String(eps)] = r.area;
    if (Math.abs(eps - cfg.canonicalEps) < 1e-15) canonical = r;
  }
  if (!canonical) {
    canonical = T.evaluateGeometryOnlyPair(polyA, polyB, {
      positiveRel: cfg.positiveRel, degenerateRel: cfg.degenerateRel,
      boundaryEps: cfg.canonicalEps, zeroAreaTol: cfg.zeroAreaTol
    });
    classByEps[String(cfg.canonicalEps)] = canonical.relation;
  }
  const classes = new Set(Object.values(classByEps));
  const epsSensitive = classes.size > 1;
  return {
    ...canonical,
    eps_context: {
      eps_list: cfg.eps_list,
      canonical_eps: cfg.canonicalEps,
      class_by_eps: classByEps,
      method_by_eps: methodByEps,
      area_by_eps: areaByEps,
      eps_sensitive: epsSensitive
    },
    eps_sensitive: epsSensitive,
    polygon_areas: { a: areaA, b: areaB },
    fail_closed: canonical.fail_closed || false,
    dispatch_basis: dispatch,
    health_input: 'absent'
  };
}

module.exports = { DEFAULT_CFG, finitePoly, evaluateGuarded };
