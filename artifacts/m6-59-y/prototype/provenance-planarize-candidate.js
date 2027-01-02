'use strict';
/**
 * M6-59-Y — Provenance-complete planarize replay candidate (read-only prototype).
 * Port of production conversion.js L_2_V_EV_EL / L_eps_2_V_EV_EL with instrumentation.
 * Does not modify src/. Records endpoint snap, intersection candidates, on_line hits,
 * SL merges, redundant SP merges, clipped intervals and bidirectional SP/SE mappings.
 */
const path = require('path');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const { M } = require(path.join(REPO, 'src/solver/defox/math.js'));
const { AVL } = require(path.join(REPO, 'src/solver/defox/avl.js'));

function replayPlanarize(L, eps, opts) {
  opts = opts || {};
  const onLineLimit = opts.onLineLimit !== undefined ? opts.onLineLimit : 50000;
  const prov = {
    eps,
    raw_line_count: L.length,
    endpoint_snap_events: [],
    intersection_candidates: [],
    on_line_hits: [],
    on_line_calls: 0,
    on_line_hit_count: 0,
    on_line_truncated: false,
    sl_merge_events: [],
    sl_new_segment_count: 0,
    redundant_sp_merges: [],
    snap_cluster_members: new Map(),
    final_sp_provenance: [],
    line_to_sp: new Map(),
    sp_to_se: [],
    se_to_sp: new Map(),
    clipped_intervals: []
  };
  function addClusterMember(vi, entry) {
    if (!prov.snap_cluster_members.has(vi)) prov.snap_cluster_members.set(vi, []);
    prov.snap_cluster_members.get(vi).push(entry);
  }
  const point_comp = ([x1, y1], [x2, y2]) => {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return ((Math.abs(dy) > eps) ? ((dy < 0) ? -1 : 1) :
           ((Math.abs(dx) > eps) ? ((dx < 0) ? -1 : 1) : 0));
  };
  const line_intersect = ([x1, y1], [x2, y2], [x3, y3], [x4, y4]) => {
    const dx12 = x1 - x2, dx34 = x3 - x4;
    const dy12 = y1 - y2, dy34 = y3 - y4;
    const denom = dx12 * dy34 - dx34 * dy12;
    if (Math.abs(denom) < eps * eps) return undefined;
    const x = ((x1 * y2 - y1 * x2) * dx34 - (x3 * y4 - y3 * x4) * dx12) / denom;
    const y = ((x1 * y2 - y1 * x2) * dy34 - (x3 * y4 - y3 * x4) * dy12) / denom;
    return [x, y];
  };
  const V = [[-Infinity, -Infinity]];
  const VL = [[]];
  const LV = [];
  const LU = [];
  const LA = [];
  const LD = [];
  const Q = new AVL((vi, vj) => point_comp(V[vi], V[vj]));
  for (let li = 0; li < L.length; ++li) {
    let [p, q] = L[li];
    if (point_comp(p, q) > 0) [p, q] = [q, p];
    const rawSides = [[p, 0], [q, 1]];
    const [vi, vj] = rawSides.map(([v, side]) => {
      const vn = V.length;
      V.push(v);
      VL.push([]);
      const j = Q.insert(vn);
      if (j == undefined) {
        prov.endpoint_snap_events.push({ line: li, side, raw_coord: v, canonical_vertex: vn, merged: false });
        addClusterMember(vn, { type: 'endpoint', line: li, side, raw_coord: v });
        return vn;
      }
      V.pop();
      VL.pop();
      prov.endpoint_snap_events.push({ line: li, side, raw_coord: v, canonical_vertex: j, merged: true });
      addClusterMember(j, { type: 'endpoint', line: li, side, raw_coord: v, merged_from_vertex: vn });
      return j;
    });
    LV.push([vi, vj]);
    const d = M.sub(V[vj], V[vi]);
    const u = M.unit(d);
    LU.push(u);
    LA.push((d[1] < eps) ? 0 : M.angle(d));
    LD.push(M.dot(M.perp(u), V[vj]));
    VL[vi].push(li);
  }
  const [[x_min, y_min], [x_max, y_max]] = M.bounding_box(V.slice(1));
  const HEIGHT = y_max - y_min, WIDTH = x_max - x_min;
  const SCALE = (HEIGHT < WIDTH) ? WIDTH : HEIGHT;
  const SV = [[undefined, undefined]];
  const SU = [[-1, 0]];
  const SA = [Infinity];
  const SD = [undefined];
  const SL = [[]];
  const point_seg_dist = (vi, si) => SD[si] - M.dot(M.perp(SU[si]), V[vi]);
  const on_line = (vi, si) => {
    prov.on_line_calls++;
    const d = point_seg_dist(vi, si);
    const hit = Math.abs(d) < eps;
    if (hit) {
      prov.on_line_hit_count++;
      if (prov.on_line_hits.length < onLineLimit) {
        prov.on_line_hits.push({ vertex: vi, segment: si, distance: d, coord: V[vi], outside_segment_bounds_possible: true });
      } else {
        prov.on_line_truncated = true;
      }
    }
    return hit;
  };
  let curr;
  const seg_comp = (si, sj) => {
    const dj = point_seg_dist(curr, sj);
    if (Math.abs(dj) < eps) {
      if (si === sj) return 0;
      const pi = SV[si][1];
      if ((pi != null) && on_line(pi, sj)) return 0;
      return (SA[sj] - SA[si] > 0) ? 1 : -1;
    }
    return ((-dj) > 0) ? 1 : -1;
  };
  const T = new AVL(seg_comp);
  const VP = Array(V).fill();
  const P = [];
  while (Q.length > 0) {
    const vi = Q.remove_next(0);
    curr = vi;
    const v = V[vi];
    const S1 = [];
    SV[0][0] = vi;
    SD[0] = M.dot(M.perp(SU[0]), v);
    if (SA[T.prev(0)] == 0) S1.push(T.remove_prev(0));
    while (true) {
      const si = T.next(0);
      if ((si == undefined) || !on_line(curr, si)) break;
      S1.push(T.remove_next(0));
    }
    if ((VL[vi].length == 0) && (S1.length < 2)) {
      if (S1.length == 0) continue;
      const si = S1[0];
      let ends = false;
      for (const li of SL[si]) {
        if (point_comp(V[LV[li][1]], V[vi]) <= 0) { ends = true; break; }
      }
      if (!ends) { T.insert(si); continue; }
    }
    if (S1.length == 1) {
      const s0 = S1[0];
      let all_parallel = true;
      for (const ll of VL[vi]) {
        if (!on_line(LV[ll][1], s0)) { all_parallel = false; break; }
      }
      if (all_parallel) {
        T.insert(s0);
        for (const ll of VL[vi]) {
          SL[s0].push(ll);
          prov.sl_merge_events.push({ reason: 'all_parallel_vertex_unused', existing_segment: s0, line: ll, vertex: vi });
        }
        continue;
      }
    }
    VP[vi] = P.length;
    P.push(v);
    for (const si of S1) {
      SV[si][1] = vi;
      for (const li of SL[si]) {
        if (point_comp(V[LV[li][1]], V[vi]) <= 0) continue;
        VL[vi].push(li);
      }
    }
    VL[vi].sort((i, j) => {
      const dj = M.distsq(v, V[LV[j][1]]);
      const di = M.distsq(v, V[LV[i][1]]);
      return (dj == di) ? (i - j) : ((dj < di) ? -1 : 1);
    });
    for (const li of VL[vi]) {
      const si = SV.length;
      SV.push([vi, LV[li][1]]);
      SU.push(LU[li]);
      SA.push(LA[li]);
      SD.push(LD[li]);
      SL.push([li]);
      prov.sl_new_segment_count++;
      const sj = T.insert(si);
      if (sj != undefined) {
        SV.pop(); SU.pop(); SA.pop(); SD.pop(); SL.pop();
        SL[sj].push(li);
        prov.sl_merge_events.push({ reason: 'existing_segment_T_insert_merge', existing_segment: sj, line: li, vertex: vi });
      } else {
        SV[si][1] = undefined;
      }
    }
    const pairs = [];
    SA[0] = -1; pairs.push([T.prev(0), T.next(0)]);
    SA[0] = Infinity; pairs.push([T.prev(0), T.next(0)]);
    for (const [l, r] of pairs) {
      if ((l == undefined) || (r == undefined)) continue;
      const vl = SV[l][0];
      const vr = SV[r][0];
      const x = line_intersect(V[vl], M.add(V[vl], M.mul(SU[l], SCALE)), V[vr], M.add(V[vr], M.mul(SU[r], SCALE)));
      if (x == undefined) continue;
      const c = point_comp(x, v);
      const evt = { left_segment: l, right_segment: r, left_lines: SL[l].slice(), right_lines: SL[r].slice(), raw_point: x, point_comp_to_curr: c, behind_check: (c < 0) ? (x[1] - v[1]) : null, action: null };
      if (c == 0) { evt.action = 'skip_point_equals_curr'; prov.intersection_candidates.push(evt); continue; }
      if ((c < 0) && ((x[1] - v[1]) < eps)) { evt.action = 'skip_behind_within_eps'; prov.intersection_candidates.push(evt); continue; }
      const vx = V.length;
      V.push(x);
      const vj = Q.insert(vx);
      if (vj != undefined) {
        V.pop();
        evt.action = 'merged_into_existing_vertex';
        evt.target_vertex = vj;
        addClusterMember(vj, { type: 'intersection', left_lines: SL[l].slice(), right_lines: SL[r].slice(), raw_coord: x, merged_from_vertex: vx });
      } else {
        VL.push([]);
        evt.action = 'new_intersection_vertex';
        evt.target_vertex = vx;
        addClusterMember(vx, { type: 'intersection', left_lines: SL[l].slice(), right_lines: SL[r].slice(), raw_coord: x });
      }
      prov.intersection_candidates.push(evt);
    }
  }
  if (T.length != 0) return { status: 'leftover_segments', P: [], SP: [], SE: [], provenance: prov };
  const X = [];
  const X_map = new Map();
  for (let si = 1; si < SV.length; ++si) {
    let pp = SV[si].map(vi => VP[vi]);
    if (pp[1] < pp[0]) pp.reverse();
    const k = M.encode(pp);
    let xi = X_map.get(k);
    if (xi == undefined) {
      xi = X.length;
      X.push({ pp: pp.slice(), lines: [], sv_sources: [] });
      X_map.set(k, xi);
    } else {
      prov.redundant_sp_merges.push({ key: k, p_pair: pp.slice(), existing_x_index: xi, merged_sv_segment: si, merged_lines: SL[si].slice(), reason: 'same_snapped_P_pair' });
    }
    X[xi].lines.push(...SL[si]);
    X[xi].sv_sources.push({ sv_segment: si, lines: SL[si].slice() });
  }
  X.sort((a, b) => (a.pp[0] === b.pp[0]) ? (a.pp[1] - b.pp[1]) : (a.pp[0] - b.pp[0]));
  const SP = X.map(x => x.pp.slice());
  const SE = X.map(x => x.lines.slice().sort((a, b) => a - b));
  for (let spi = 0; spi < SP.length; spi++) {
    const pp = SP[spi];
    const p0 = P[pp[0]], p1 = P[pp[1]];
    const lines = SE[spi];
    const spProv = {
      sp_index: spi,
      SP: pp.slice(),
      SP_points: [p0, p1],
      SE_lines: lines.slice(),
      source_sv_segments: X[spi].sv_sources,
      redundant_merge: X[spi].sv_sources.length > 1,
      clipped_intervals: []
    };
    for (const li of lines) {
      const a = L[li][0], b = L[li][1];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const L2 = dx * dx + dy * dy;
      const proj = (p) => {
        const t = L2 > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0;
        return { t, distance: Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)) };
      };
      const t0 = proj(p0), t1 = proj(p1);
      const interval = { line: li, t0: t0.t, t1: t1.t, t_min: Math.min(t0.t, t1.t), t_max: Math.max(t0.t, t1.t), perpendicular_distance_0: t0.distance, perpendicular_distance_1: t1.distance };
      spProv.clipped_intervals.push(interval);
      prov.clipped_intervals.push({ sp_index: spi, ...interval });
      if (!prov.line_to_sp.has(li)) prov.line_to_sp.set(li, []);
      prov.line_to_sp.get(li).push(spi);
      if (!prov.se_to_sp.has(li)) prov.se_to_sp.set(li, []);
      prov.se_to_sp.get(li).push(spi);
    }
    prov.final_sp_provenance.push(spProv);
    prov.sp_to_se.push(lines.slice());
  }
  prov.snap_clusters = [...prov.snap_cluster_members.entries()].map(([vertex, members]) => ({
    canonical_vertex: vertex,
    final_P_index: VP[vertex] !== undefined ? VP[vertex] : null,
    snapped_coord: V[vertex],
    member_count: members.length,
    members
  }));
  prov.line_to_sp = [...prov.line_to_sp.entries()].map(([line, sps]) => ({ line, sp_indices: sps.slice().sort((a, b) => a - b) }));
  prov.se_to_sp = [...prov.se_to_sp.entries()].map(([line, sps]) => ({ line, sp_indices: sps.slice().sort((a, b) => a - b) }));
  return { status: 'ok', P, SP, SE, provenance: prov };
}

function selectAndReplay(L, opts) {
  opts = opts || {};
  const d = M.min_line_length(L);
  const k = 3, N = 25;
  let k_ = 0, i_ = 1, nV = 0, nE = 0, count = 0;
  const epsSelectionLog = [];
  for (let i = 3; i < (N + 3); ++i) {
    const eps = d / Math.pow(2, i);
    if (eps < M.FLOAT_EPS) break;
    const r = replayPlanarize(L, eps, { onLineLimit: 0 });
    const nVcur = r.P.length, nEcur = r.SP.length;
    let accepted = false;
    if (nVcur == 0) { nV = nE = count = 0; }
    else {
      count = ((nVcur == nV) && (nEcur == nE)) ? (count + 1) : 1;
      nV = nVcur; nE = nEcur;
      if (count > k_) { k_ = count; i_ = i; accepted = true; }
      if (k_ == k) { epsSelectionLog.push({ i, eps, nV: nVcur, nE: nEcur, count, selected: true }); break; }
    }
    epsSelectionLog.push({ i, eps, nV: nVcur, nE: nEcur, count, selected: accepted });
  }
  const eps_i = i_ - k_ + 1;
  const eps = d / Math.pow(2, eps_i);
  const replay = replayPlanarize(L, eps, opts);
  return { eps_i, eps, eps_selection_log: epsSelectionLog, ...replay };
}

function buildProvenanceViews(P, SP, SE, EF) {
  const spRows = SP.map((pp, spi) => {
    const lines = SE[spi] || [];
    const unionFaces = [...new Set(lines.flatMap((li) => EF[li] || []))].sort((a, b) => a - b);
    return {
      sp_index: spi,
      SP: pp.slice(),
      SE_lines: lines.slice(),
      EF_union_faces: unionFaces,
      leaves: lines.map((li) => ({ line: li, EF_faces: (EF[li] || []).slice() }))
    };
  });
  return {
    aggregated_view: { P, SP, SE, SF_union_by_sp: spRows.map((r) => ({ sp_index: r.sp_index, faces: r.EF_union_faces })) },
    provenance_leaf_view: spRows,
    bidirectional_maps: {
      sp_to_se: SP.map((_, i) => SE[i].slice()),
      se_to_sp: (() => {
        const m = {};
        for (let spi = 0; spi < SE.length; spi++) for (const li of SE[spi]) { if (!m[li]) m[li] = []; m[li].push(spi); }
        return m;
      })(),
      sp_to_ef_union: spRows.map((r) => r.EF_union_faces)
    }
  };
}

module.exports = { replayPlanarize, selectAndReplay, buildProvenanceViews };
