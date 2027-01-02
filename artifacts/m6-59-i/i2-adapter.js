'use strict';
/**
 * M6-59-I — Shadow Transitivity Adapter module (standalone; no production mutation).
 *
 * Contract: takes a transitivity triple {A,B,C} from production FC∩CF generation,
 * queries G/C/V/R pair states, and returns an exclusive status:
 *   eligible | blocked_missing_pair | blocked_quarantine | blocked_pending |
 *   blocked_invalid_triple | blocked_contract_error
 * Provenance inherited; blocked triples are never silently dropped.
 */
const crypto = require('crypto');
const path = require('path');
const REPO = path.resolve(__dirname, '../..');
const M = require(path.join(REPO, 'src/solver/defox/math.js')).M;

function canonicalPairKey(a, b) { return M.encode_order_pair([a, b]); }
function canonicalTripleKey(sourceCase, faces) {
  return sourceCase + '|' + [...faces].sort((x, y) => x - y).join(',');
}
function normalizeTripleInput(input) {
  // input: { source_case, faces:[A,B,C], source_variable?:[f1,f2], source?:'FC∩CF', provenance? }
  const faces = input && Array.isArray(input.faces) ? input.faces.slice() : null;
  const valid = !!faces && faces.length === 3 && faces.every((x) => Number.isInteger(x) && x >= 0) && new Set(faces).size === 3;
  const required = valid ? [[faces[0], faces[1]], [faces[1], faces[2]], [faces[2], faces[0]]] : [];
  return {
    triple_id: valid ? canonicalTripleKey(input.source_case || '', faces) : (input && input.triple_id) || 'invalid',
    source_case: input && input.source_case || null,
    faces,
    original_order: faces,
    required_pairs: required.map(([a, b]) => ({ ordered: [a, b], key: canonicalPairKey(a, b) })),
    source: (input && input.source) || 'FC∩CF',
    source_variable: input && input.source_variable || null,
    provenance: (input && input.provenance) || null,
    valid_structure: valid
  };
}

/**
 * classifyTriple(input, ctx)
 * ctx.getPairState(a,b) -> { v_state, relation, proof, reason, bi_has, health? }
 */
function classifyTriple(input, ctx) {
  const norm = normalizeTripleInput(input);
  const out = {
    triple_id: norm.triple_id,
    source_case: norm.source_case,
    faces: norm.faces,
    original_order: norm.original_order,
    source: norm.source,
    source_variable: norm.source_variable,
    provenance: norm.provenance,
    required_pairs: [],
    status: null,
    blocked_pairs: [],
    diagnosis_tags: []
  };
  if (!norm.valid_structure) {
    out.status = 'blocked_invalid_triple';
    out.diagnosis_tags.push('invalid_triple_structure');
    return out;
  }
  const states = [];
  for (const rp of norm.required_pairs) {
    const [a, b] = rp.ordered;
    let st = null;
    try { st = ctx.getPairState(a, b); } catch (e) { st = { v_state: 'unknown', relation: null, proof: null, reason: 'state_query_error:' + (e && e.message || e), bi_has: false }; }
    st = st || { v_state: 'unknown', relation: null, proof: null, reason: 'no_state', bi_has: false };
    const rec = { ordered: [a, b], key: rp.key, v_state: st.v_state, relation: st.relation || null, proof: st.proof || null, reason: st.reason || null, bi_has: !!st.bi_has, _st: st };
    states.push(rec);
  }
  out.required_pairs = states.map((x) => ({ ordered: x.ordered, key: x.key, v_state: x.v_state, relation: x.relation, proof: x.proof, reason: x.reason, bi_has: x.bi_has }));
  const invalid = states.filter((x) => x.v_state === 'invalid_face' || x.v_state === 'invalid');
  const contract = states.filter((x) => x.v_state === 'core_BF' && !x.bi_has);
  const pending = states.filter((x) => x.v_state === 'V_topology_pending');
  const quarantine = states.filter((x) => x.v_state === 'quarantine');
  const missing = states.filter((x) => !['core_BF', 'V_topology_pending', 'quarantine'].includes(x.v_state));
  const coreOk = states.every((x) => x.v_state === 'core_BF' && x.bi_has);
  // diagnosis tags preserve all observed categories (multi-tag)
  if (contract.length) out.diagnosis_tags.push('contract_error_core_without_BI');
  if (pending.length) out.diagnosis_tags.push('pending_pair_present');
  if (quarantine.length) out.diagnosis_tags.push('quarantine_pair_present');
  if (missing.length) out.diagnosis_tags.push('missing_or_non_variable_pair_present');
  if (invalid.length) out.diagnosis_tags.push('invalid_pair_state');
  // exclusive priority
  if (contract.length) out.status = 'blocked_contract_error';
  else if (pending.length) out.status = 'blocked_pending';
  else if (quarantine.length) out.status = 'blocked_quarantine';
  else if (missing.length) out.status = 'blocked_missing_pair';
  else if (coreOk) out.status = 'eligible';
  else out.status = 'blocked_missing_pair';
  out.blocked_pairs = states.filter((x) => !(x.v_state === 'core_BF' && x.bi_has)).map((x) => ({ ordered: x.ordered, key: x.key, v_state: x.v_state, relation: x.relation, proof: x.proof, reason: x.reason, bi_has: x.bi_has }));
  // suppress internal helper property
  return out;
}

// process a list of raw triple occurrences; dedupe by canonical triple key for BT but preserve raw occurrence accounting
function processTripleOccurrences(occurrences, ctx, opts = {}) {
  const rawRecords = [];
  const uniqueMap = new Map();
  for (let i = 0; i < occurrences.length; i++) {
    const occ = occurrences[i];
    const res = classifyTriple(occ, ctx);
    rawRecords.push(res);
    const key = res.triple_id;
    if (!uniqueMap.has(key)) uniqueMap.set(key, { triple_id: key, source_case: res.source_case, faces: res.faces, first_original_order: res.original_order, occurrences: 0, source_variables: [], status: res.status, diagnosis_tags: res.diagnosis_tags, required_pairs: res.required_pairs, status_consistent: true });
    const u = uniqueMap.get(key);
    u.occurrences++;
    if (res.source_variable && u.source_variables.length < 20) u.source_variables.push(res.source_variable);
    if (u.status !== res.status) u.status_consistent = false;
  }
  const uniqueList = [...uniqueMap.values()];
  const counts = { raw_triples: rawRecords.length, eligible: 0, blocked: 0, by_status: {}, by_status_unique: {} };
  for (const r of rawRecords) { if (r.status === 'eligible') counts.eligible++; else { counts.blocked++; counts.by_status[r.status] = (counts.by_status[r.status] || 0) + 1; } }
  for (const u of uniqueList) { if (u.status !== 'eligible') counts.by_status_unique[u.status] = (counts.by_status_unique[u.status] || 0) + 1; }
  counts.unique_triples = uniqueList.length;
  counts.unique_eligible = uniqueList.filter((u) => u.status === 'eligible').length;
  counts.duplicate_occurrences = counts.raw_triples - counts.unique_triples;
  const stable = rawRecords.map((r) => [r.triple_id, r.original_order.join(','), r.status, r.diagnosis_tags.join('|'), r.required_pairs.map((p) => p.v_state + ':' + p.bi_has).join('|')].join('/')).join('\n');
  counts.checksum = crypto.createHash('sha256').update(stable).digest('hex');
  return { rawRecords, uniqueList, counts };
}

module.exports = { canonicalPairKey, canonicalTripleKey, normalizeTripleInput, classifyTriple, processTripleOccurrences };
