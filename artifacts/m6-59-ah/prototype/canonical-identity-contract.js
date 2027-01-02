'use strict';
/**
 * M6-59-AH — Canonical point identity / provenance contract analysis prototypes.
 */
function provenanceToken(member) {
  if (!member) return null;
  if (member.type === 'endpoint') return `E:${member.line}:${member.side}`;
  if (member.type === 'intersection') {
    const l = (member.left_lines || []).slice().sort((a, b) => a - b).join(',');
    const r = (member.right_lines || []).slice().sort((a, b) => a - b).join(',');
    return `I:${l}|${r}`;
  }
  return null;
}
function clusterTokenSet(cluster) {
  return [...new Set((cluster.members || []).map(provenanceToken).filter(Boolean))].sort();
}
function analyzeClusters(clusters, eps) {
  let stats = {
    clusters: clusters.length, members: 0, endpoint_members: 0, intersection_members: 0,
    single_token_clusters: 0, multi_token_clusters: 0, no_token_clusters: 0,
    endpoint_only_clusters: 0, intersection_only_clusters: 0, mixed_clusters: 0,
    clusters_spread_gt_eps: 0, token_set_collision_clusters: 0,
    total_tokens: 0, tokens_repeated_within_cluster: 0, tokens_cross_cluster_collisions: 0,
    endpoint_token_cross_cluster_collisions: 0, intersection_token_cross_cluster_collisions: 0
  };
  const tokenToClusters = new Map();
  const tokenSetToClusters = new Map();
  for (const cl of clusters) {
    const ms = cl.members || [];
    stats.members += ms.length;
    const toks = new Set();
    const memberTokenCounts = new Map();
    let ep = 0, it = 0;
    let xs = [], ys = [];
    for (const m of ms) {
      const t = provenanceToken(m);
      if (t) { toks.add(t); memberTokenCounts.set(t, (memberTokenCounts.get(t) || 0) + 1); }
      if (m.type === 'endpoint') { stats.endpoint_members++; ep++; } else if (m.type === 'intersection') { stats.intersection_members++; it++; }
      if (m.raw_coord) { xs.push(m.raw_coord[0]); ys.push(m.raw_coord[1]); }
    }
    if (toks.size === 0) stats.no_token_clusters++;
    else if (toks.size === 1) stats.single_token_clusters++;
    else stats.multi_token_clusters++;
    if (ep && it) stats.mixed_clusters++; else if (ep) stats.endpoint_only_clusters++; else if (it) stats.intersection_only_clusters++;
    if (xs.length) {
      const spread = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      if (spread > eps) stats.clusters_spread_gt_eps++;
    }
    for (const [t, n] of memberTokenCounts.entries()) {
      if (n > 1) stats.tokens_repeated_within_cluster++;
      if (!tokenToClusters.has(t)) tokenToClusters.set(t, []);
      tokenToClusters.get(t).push({ canonical_vertex: cl.canonical_vertex, final_P_index: cl.final_P_index, snapped_coord: cl.snapped_coord });
    }
    const setKey = JSON.stringify([...toks].sort());
    if (!tokenSetToClusters.has(setKey)) tokenSetToClusters.set(setKey, []);
    tokenSetToClusters.get(setKey).push(cl.canonical_vertex);
  }
  stats.total_tokens = tokenToClusters.size;
  for (const [t, arr] of tokenToClusters.entries()) {
    if (arr.length > 1) {
      stats.tokens_cross_cluster_collisions++;
      if (t.startsWith('E:')) stats.endpoint_token_cross_cluster_collisions++;
      else stats.intersection_token_cross_cluster_collisions++;
    }
  }
  let tokenSetCollisions = 0;
  for (const arr of tokenSetToClusters.values()) if (arr.length > 1) tokenSetCollisions++;
  stats.token_set_collision_clusters = tokenSetCollisions;
  return { stats, token_to_clusters: [...tokenToClusters.entries()].map(([token, arr]) => ({ token, clusters: arr })), token_set_collision_count: tokenSetCollisions };
}
function chooseSurvivorMember(cluster, rule) {
  const ms = (cluster.members || []).filter((m) => m.raw_coord);
  if (!ms.length) return null;
  const tok = (m) => provenanceToken(m) || '';
  const withKey = ms.map((m) => ({ m, token: tok(m), x: m.raw_coord[0], y: m.raw_coord[1] }));
  if (rule === 'endpoint_first_token') {
    const eps = withKey.filter((z) => z.m.type === 'endpoint');
    const pool = eps.length ? eps : withKey;
    return pool.sort((a, b) => a.token.localeCompare(b.token) || a.y - b.y || a.x - b.x)[0].m;
  }
  if (rule === 'min_token') return withKey.sort((a, b) => a.token.localeCompare(b.token) || a.y - b.y || a.x - b.x)[0].m;
  if (rule === 'min_coordinate') return withKey.sort((a, b) => a.y - b.y || a.x - b.x || a.token.localeCompare(b.token))[0].m;
  return null;
}
module.exports = { provenanceToken, clusterTokenSet, analyzeClusters, chooseSurvivorMember };
