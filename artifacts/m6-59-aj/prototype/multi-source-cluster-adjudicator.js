'use strict';
/**
 * M6-59-AJ — Multi-source cluster identity & merge eligibility adjudicator.
 */
function tokenOf(m) {
  if (m.type === 'endpoint') return `E:${m.line}:${m.side}`;
  const l = (m.left_lines || []).slice().sort((a, b) => a - b).join(',');
  const r = (m.right_lines || []).slice().sort((a, b) => a - b).join(',');
  return `I:${l}|${r}`;
}
function parseToken(t) {
  if (t.startsWith('E:')) { const [, l, s] = t.split(':'); return { kind: 'endpoint', line: Number(l), side: Number(s) }; }
  const body = t.slice(2).split('|');
  return { kind: 'intersection', left: body[0].split(',').filter(Boolean).map(Number), right: body[1].split(',').filter(Boolean).map(Number) };
}
function lineIntersection(a, b) {
  const [p, q] = a, [r, s] = b;
  const dx = q[0] - p[0], dy = q[1] - p[1], ex = s[0] - r[0], ey = s[1] - r[1];
  const den = dx * ey - dy * ex;
  if (Math.abs(den) < 1e-18) return null;
  const t = ((r[0] - p[0]) * ey - (r[1] - p[1]) * ex) / den;
  return [p[0] + t * dx, p[1] + t * dy];
}
function endpointVertexId(c, member) {
  const line = c.L[member.line];
  if (!line || !c.EV[member.line]) return null;
  let idx = line.findIndex((p) => p[0] === member.raw_coord[0] && p[1] === member.raw_coord[1]);
  if (idx < 0) idx = line.findIndex((p) => Math.hypot(p[0] - member.raw_coord[0], p[1] - member.raw_coord[1]) <= 1e-9);
  return idx >= 0 ? c.EV[member.line][idx] : null;
}
function analyzeCluster(cl, c, eps) {
  const toks = [...new Set((cl.members || []).map(tokenOf).filter(Boolean))].sort();
  const endpoints = toks.filter((t) => t.startsWith('E:'));
  const intersections = toks.filter((t) => t.startsWith('I:'));
  const multiLineTokens = intersections.filter((t) => { const p = parseToken(t); return p.left.length > 1 || p.right.length > 1; });
  const points = [];
  const endpointVids = [];
  for (const m of cl.members || []) {
    if (m.type === 'endpoint') {
      points.push(m.raw_coord);
      const vid = endpointVertexId(c, m);
      endpointVids.push({ token: tokenOf(m), line: m.line, side: m.side, raw_coord: m.raw_coord, original_ev_vertex: vid });
    }
  }
  for (const t of intersections) {
    const p = parseToken(t);
    for (const li of p.left) for (const rj of p.right) {
      const pt = lineIntersection(c.L[li], c.L[rj]);
      if (pt) points.push(pt);
    }
  }
  let spread = 0;
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) spread = Math.max(spread, Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]));
  const vidSet = new Set(endpointVids.map((x) => x.original_ev_vertex));
  const endpointsShareOriginalVertex = endpointVids.length >= 2 && endpointVids.every((x) => x.original_ev_vertex !== null) && vidSet.size === 1;
  const endpointVidUnresolved = endpointVids.some((x) => x.original_ev_vertex === null);
  const exactPointEquality = spread <= 1e-12;
  let classification, reason;
  if (multiLineTokens.length > 0) {
    classification = 'evidence_insufficient_to_distinguish';
    reason = 'multi-line-set intersection token cannot identify a unique source line-pair event';
  } else if (!exactPointEquality) {
    classification = 'evidence_insufficient_to_distinguish';
    reason = `source exact points differ by ${spread} (<= eps or numeric scatter) -> cannot prove same event nor independent events`;
  } else if (intersections.length === 0 && endpoints.length >= 2 && endpointsShareOriginalVertex && !endpointVidUnresolved) {
    classification = 'same_event_repeated_records';
    reason = 'multiple endpoint tokens resolve to the same original EV vertex and exact coordinate';
  } else {
    classification = 'multiple_independent_events_coincident';
    reason = 'different source event identities (original vertex ids and/or distinct source line pairs) coincide at the exact same geometric point';
  }
  let mergeEligibility;
  if (classification === 'same_event_repeated_records') mergeEligibility = 'identity_merge_candidate_proven_downstream_policy_unapproved';
  else if (classification === 'multiple_independent_events_coincident') mergeEligibility = 'not_merge_eligible_topology_proof_required';
  else mergeEligibility = 'fail_closed_not_merge_eligible';
  return {
    cluster: cl.canonical_vertex, finalP: cl.final_P_index, snapped_coord: cl.snapped_coord,
    token_count: toks.length, tokens: toks, endpoint_token_count: endpoints.length, intersection_token_count: intersections.length,
    multi_line_tokens: multiLineTokens,
    endpoint_ev_vertex_ids: endpointVids,
    endpoints_share_original_vertex: endpointsShareOriginalVertex,
    endpoint_vid_unresolved: endpointVidUnresolved,
    exact_point_count: points.length,
    exact_point_spread: spread,
    exact_point_equality_within_1e12: exactPointEquality,
    classification, reason, merge_eligibility: mergeEligibility
  };
}
function analyzeAll(clusters, c, eps) {
  const rows = [];
  for (const cl of clusters) {
    const toks = new Set((cl.members || []).map(tokenOf).filter(Boolean));
    if (toks.size > 1) rows.push(analyzeCluster(cl, c, eps));
  }
  return rows;
}
module.exports = { tokenOf, parseToken, lineIntersection, endpointVertexId, analyzeCluster, analyzeAll };
