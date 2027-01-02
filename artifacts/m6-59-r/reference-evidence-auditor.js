'use strict';
/**
 * M6-59-R — Independent Reference Evidence Auditor
 * Pure function implementation. Does NOT require/import v2, O/P/Q evaluators, pipeline, or oracle.
 * Audits evidence records for geometry independence, shared cause, derived dependency and pending support.
 */

const PROOF_RANK = { missing: 0, unknown: 1, 'sampling-estimate': 2, sampling_only: 2, exact: 3 };
const EXACT_METHODS = new Set(['convex-clip', 'triangulation+clip']);
const NON_POSITIVE = new Set(['disjoint', 'boundary-touch', 'degenerate-contact', 'zero-area-face']);

function rankProof(p) {
  if (p === null || p === undefined || p === '') return 0;
  if (Object.prototype.hasOwnProperty.call(PROOF_RANK, p)) return PROOF_RANK[p];
  return 1;
}

function sortedUnique(a) {
  const arr = Array.isArray(a) ? a : (a && typeof a[Symbol.iterator] === 'function' ? Array.from(a) : []);
  return [...new Set(arr.map((x) => String(x)))].sort();
}

function auditRecord(record) {
  const r = record || {};
  const ev = r.evidence || r;
  const geometry = ev.geometry || {};
  const facehealth = ev.facehealth || {};
  const provenance = ev.provenance;
  const eps = ev.eps_context || null;
  const pair = Array.isArray(geometry.pair) ? geometry.pair.map(Number) : [];
  const invalidFaces = new Set((facehealth.invalid_faces || []).map(Number));
  const hygiene = {
    pair,
    proof: geometry.proof || 'missing',
    proof_rank: rankProof(geometry.proof || (geometry.proof === undefined ? 'missing' : geometry.proof)),
    relation: geometry.relation || 'unknown',
    method: geometry.method || 'unknown',
    threshold_sensitive: geometry.threshold_sensitive === true,
    health_a: geometry.health_a || 'unknown',
    health_b: geometry.health_b || 'unknown',
    invalid_faces: [...invalidFaces].sort((a, b) => a - b),
    shared_face_overlap: ev.shared_face_overlap === true,
    shared_root_evidence: Array.isArray(ev.shared_root_evidence) ? ev.shared_root_evidence.slice() : [],
    derived_chain: Array.isArray(ev.derived_chain) ? ev.derived_chain.slice() : [],
    provenance_present: !(provenance === null || provenance === undefined || provenance === '' || (typeof provenance === 'object' && Object.keys(provenance).length === 0)),
    eps_sensitive: !!(eps && (eps.eps_sensitive === true || (eps.class_by_eps && new Set(Object.values(eps.class_by_eps)).size > 1))),
    relation_known: geometry.relation !== null && geometry.relation !== undefined && geometry.relation !== 'unknown'
  };
  const pairTouchesInvalid = pair.some((f) => invalidFaces.has(f));
  const hasDerivedChain = hygiene.derived_chain.length > 0 && hygiene.derived_chain.some((e) => e && (e.facehealth_as_geometry_proof === true || e.edge === 'FaceHealth->GeometryProof'));
  const provenanceOk = hygiene.provenance_present;
  const exactGeometry = hygiene.proof === 'exact' && rankProof(hygiene.proof) === 3;
  const methodOk = EXACT_METHODS.has(hygiene.method);
  const nonPositive = hygiene.relation_known && (NON_POSITIVE.has(hygiene.relation) || geometry.exact_non_positive === true);
  const independentConfirmed = provenanceOk && exactGeometry && methodOk && hygiene.relation_known && hygiene.health_a === 'valid' && hygiene.health_b === 'valid' &&
    !pairTouchesInvalid && !hygiene.threshold_sensitive && !hygiene.eps_sensitive && !hasDerivedChain && nonPositive;
  const sharedCauseConfirmed = hygiene.shared_root_evidence.length > 0 && (pairTouchesInvalid || hygiene.shared_root_evidence.some((e) => e && (e.same_upstream_event === true || e.shared_root_confirmed === true)));
  const derivedConfirmed = hasDerivedChain && !independentConfirmed;
  let classification;
  if (!provenanceOk) classification = 'provenance_incomplete';
  else if (hasDerivedChain && !independentConfirmed) classification = 'geometry_derived_from_facehealth_confirmed';
  else if (sharedCauseConfirmed) classification = 'shared_causal_mechanism_confirmed';
  else if (independentConfirmed) classification = 'independent_geometry_evidence_confirmed';
  else if (!hygiene.relation_known || hygiene.proof === 'missing' || hygiene.proof === 'sampling-estimate' || hygiene.proof === 'unknown') classification = 'insufficient_geometry_evidence';
  else classification = 'causal_relation_still_unknown';

  const r4 = ev.r4 || null;
  let r4Result = null;
  if (r4) {
    const cert = r4.cell_support_certificate || null;
    r4Result = {
      status_before: r4.status_before || 'V_topology_pending',
      status_after: r4.status_after || r4.status_before || 'V_topology_pending',
      status_unchanged: (r4.status_after || r4.status_before || 'V_topology_pending') === (r4.status_before || 'V_topology_pending'),
      support_certificate_present: !!cert,
      support_evidence_sufficient: !!(cert && cert.covered_cells > 0 && cert.coverage_ratio > 0.999 && cert.all_cells_positive),
      missing_support_cause: r4.missing_support_cause || null,
      pending_retained: r4.keep_pending === true
    };
  }

  const trace = [];
  trace.push({ check: 'provenance', pass: provenanceOk });
  trace.push({ check: 'exact_geometry_rank', pass: exactGeometry, rank: hygiene.proof_rank });
  trace.push({ check: 'exact_method', pass: methodOk, method: hygiene.method });
  trace.push({ check: 'valid_face_endpoints', pass: hygiene.health_a === 'valid' && hygiene.health_b === 'valid', health_a: hygiene.health_a, health_b: hygiene.health_b });
  trace.push({ check: 'invalid_face_excluded', pass: !pairTouchesInvalid, pair, invalidFaces: hygiene.invalid_faces });
  trace.push({ check: 'not_eps_or_threshold_sensitive', pass: !hygiene.threshold_sensitive && !hygiene.eps_sensitive });
  trace.push({ check: 'derived_chain_absent_for_independent', pass: !hasDerivedChain });
  trace.push({ check: 'shared_face_is_not_root_cause', pass: hygiene.shared_root_evidence.length > 0 || !hygiene.shared_face_overlap, shared_face_overlap: hygiene.shared_face_overlap, shared_root_evidence: hygiene.shared_root_evidence });
  if (r4Result) trace.push({ check: 'r4_pending_status_preserved', pass: r4Result.status_unchanged && r4Result.pending_retained, result: r4Result });

  return {
    classification,
    independent_geometry_evidence_confirmed: independentConfirmed,
    shared_causal_mechanism_confirmed: sharedCauseConfirmed,
    geometry_derived_from_facehealth_confirmed: hasDerivedChain,
    causal_relation_still_unknown: classification === 'causal_relation_still_unknown',
    proof_rank: hygiene.proof_rank,
    pair_touches_invalid_face: pairTouchesInvalid,
    shared_face_overlap_is_only_association: hygiene.shared_face_overlap && !sharedCauseConfirmed,
    r4: r4Result,
    evidence_trace: trace,
    normalized: {
      pair: sortedUnique(pair),
      invalid_faces: sortedUnique(invalidFaces),
      derived_events: hygiene.derived_chain.length,
      shared_root_events: hygiene.shared_root_evidence.length
    }
  };
}

function dedupRootCausesWithObservations(entries) {
  const out = [];
  const seenCause = new Set();
  for (const e of entries || []) {
    const causeKey = e.root_cause_id || JSON.stringify(e.root_cause || null);
    const obsKey = e.observation_id || JSON.stringify(e.observation || null);
    if (seenCause.has(causeKey) && e.observation_id) {
      // dedup root cause only; observation facts must remain
      out.push({ ...e, root_cause_deduped: true, observation_preserved: true });
    } else {
      seenCause.add(causeKey);
      out.push({ ...e, root_cause_deduped: false, observation_preserved: true });
    }
    if (obsKey === undefined) out[out.length - 1].observation_preserved = false;
  }
  return out;
}

module.exports = { PROOF_RANK, rankProof, auditRecord, dedupRootCausesWithObservations };
