'use strict';
/**
 * M6-58-B — 71/112 folded-state geometry verification & evidence pinning (read-only)
 *
 * Inputs:
 *   /tmp/fix84/Kirigami_miyamotoTower.fold   (normalized corpus file, same as M6-57)
 *   /tmp/hw84/Kirigami__miyamotoTower.fold   (original corpus file, hash only)
 *
 * Pipeline (identical to M6-57 A1):
 *   normalizeFaces -> rebuildFaces -> IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE
 *   -> X.V_FV_EV_EA_2_Vf_Ff -> X.L_2_V_EV_EL -> V_EV_2_VV_FV -> EV_FV_2_EF_FE
 *   -> EF_FV_P_SP_SE_CP_SC_2_CF_FC (with EF zero-face edges stripped as []: same as M6-57 A1)
 *   -> EF_SP_SE_CP_CF_2_BF / CF_2_BF
 *
 * Writes only: artifacts/m6-58-b/{input-pin,face-polygons,overlap-tests,cf-vs-geometry}.json
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = '/home/rayna/文档/origami-simulator-cli';
const OUT_DIR = path.join(REPO, 'artifacts/m6-58-b');
const INPUT = process.argv[2] || '/tmp/fix84/Kirigami_miyamotoTower.fold';
const ORIG = '/tmp/hw84/Kirigami__miyamotoTower.fold';

const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces.js'));
const { rebuildFaces } = require(path.join(REPO, 'src/utils/rebuild-faces.js'));
const IO = require(path.join(REPO, 'src/solver/defox/io.js')).IO;
const X = require(path.join(REPO, 'src/solver/defox/conversion.js')).X;
const M = require(path.join(REPO, 'src/solver/defox/math.js')).M;

fs.mkdirSync(OUT_DIR, { recursive: true });
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT_DIR, name), JSON.stringify(obj, null, 1));

// ---------- geometry helpers ----------
const signedArea = (poly) => {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
};
const areaAbs = (poly) => Math.abs(signedArea(poly));
const convexitySigns = (poly) => {
  const s = new Set();
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], c = poly[(i + 2) % poly.length];
    const o = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    s.add(o > 0 ? '+' : (o < 0 ? '-' : '0'));
  }
  return [...s].sort();
};
const isConvex = (poly) => {
  const s = new Set();
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], c = poly[(i + 2) % poly.length];
    const o = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    s.add(o > 1e-12 ? '+' : (o < -1e-12 ? '-' : '0'));
  }
  s.delete('0');
  return s.size <= 1;
};
const orient = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const pointSegDist = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L2 = dx * dx + dy * dy;
  if (L2 === 0) return dist(p, a);
  let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};
const pointInPoly = (p, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (((a[1] > p[1]) !== (b[1] > p[1])) &&
        (p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0])) inside = !inside;
  }
  return inside;
};
const polyBoundaryDistance = (p, poly) => {
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) d = Math.min(d, pointSegDist(p, poly[i], poly[(i + 1) % poly.length]));
  return d;
};
// Sutherland-Hodgman: subject any polygon, clipper MUST be convex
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
const selfIntersections = (poly) => {
  const n = poly.length; const hits = [];
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = poly[i], b = poly[(i + 1) % n], c = poly[j], d = poly[(j + 1) % n];
    if (orient(a, b, c) * orient(a, b, d) < -1e-12 && orient(c, d, a) * orient(c, d, b) < -1e-12) hits.push([i, j]);
  }
  return hits;
};

// boundary classification for a pair of convex/simple polygons at tolerance eps
const boundaryClassify = (A, B, eps) => {
  const res = {
    raw_proper_crossings: 0,
    proper_crossings: 0,
    endpoint_touches: 0,
    collinear_overlaps: 0,
    collinear_overlap_max_len: 0,
    strict_vertices_A_in_B: 0,
    strict_vertices_B_in_A: 0,
    raw_proper_crossing_points: []
  };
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
        res.raw_proper_crossing_points.push(p);
        const minEnd = Math.min(dist(p, a), dist(p, b), dist(p, c), dist(p, d));
        if (minEnd > eps && sinAngle > 1e-3) res.proper_crossings++;
        else res.endpoint_touches++;
        continue;
      }
      // collinear overlap check (parallel + near on same line)
      if (sinAngle < 1e-6) {
        const dA = Math.max(pointSegDist(a, c, d), pointSegDist(b, c, d));
        const dB = Math.max(pointSegDist(c, a, b), pointSegDist(d, a, b));
        if (Math.max(dA, dB) <= eps) {
          const ux = dirA[0] / LA, uy = dirA[1] / LA;
          const ta = (a[0] - c[0]) * ux + (a[1] - c[1]) * uy;
          const tb = (b[0] - c[0]) * ux + (b[1] - c[1]) * uy;
          const tc = 0, td = (d[0] - c[0]) * ux + (d[1] - c[1]) * uy;
          const lo = Math.max(Math.min(ta, tb), Math.min(tc, td));
          const hi = Math.min(Math.max(ta, tb), Math.max(tc, td));
          if (hi - lo > eps) {
            res.collinear_overlaps++;
            res.collinear_overlap_max_len = Math.max(res.collinear_overlap_max_len, hi - lo);
            continue;
          }
        }
      }
      // endpoint touches
      const touches = [pointSegDist(a, c, d), pointSegDist(b, c, d), pointSegDist(c, a, b), pointSegDist(d, a, b)]
        .filter((x) => x <= eps).length;
      if (touches > 0) res.endpoint_touches++;
    }
  }
  for (const p of A) if (pointInPoly(p, B) && polyBoundaryDistance(p, B) > eps) res.strict_vertices_A_in_B++;
  for (const p of B) if (pointInPoly(p, A) && polyBoundaryDistance(p, A) > eps) res.strict_vertices_B_in_A++;
  return res;
};

const sampleGrid = (A, B, N) => {
  const ax0 = Math.min(...A.map((p) => p[0])), ax1 = Math.max(...A.map((p) => p[0]));
  const ay0 = Math.min(...A.map((p) => p[1])), ay1 = Math.max(...A.map((p) => p[1]));
  const bx0 = Math.min(...B.map((p) => p[0])), bx1 = Math.max(...B.map((p) => p[0]));
  const by0 = Math.min(...B.map((p) => p[1])), by1 = Math.max(...B.map((p) => p[1]));
  const x0 = Math.max(ax0, bx0), x1 = Math.min(ax1, bx1), y0 = Math.max(ay0, by0), y1 = Math.min(ay1, by1);
  if (!(x1 > x0) || !(y1 > y0)) return { N, bbox: [x0, x1, y0, y1], hits: 0, ratio: 0, approx_area: 0 };
  let hits = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const p = [x0 + (i + 0.5) * (x1 - x0) / N, y0 + (j + 0.5) * (y1 - y0) / N];
    if (pointInPoly(p, A) && pointInPoly(p, B)) hits++;
  }
  return { N, bbox: [x0, x1, y0, y1], hits, ratio: hits / (N * N), approx_area: hits / (N * N) * (x1 - x0) * (y1 - y0) };
};

// ---------- load & pipeline ----------
const inputBuf = fs.readFileSync(INPUT);
const d0 = JSON.parse(inputBuf.toString('utf8'));
const nf = normalizeFaces(d0);
const rb = rebuildFaces(nf.foldData);

const [V, VV, EV, EA, EF_raw, FV, FE] = IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE(JSON.stringify(rb), 'fold', true);
const EF = EF_raw.map((e) => (e || []).filter((x) => x !== undefined && x != null));
const efLenRaw = EF_raw.reduce((a, e) => { const k = e.length; a[k] = (a[k] || 0) + 1; return a; }, {});
const efLenSan = EF.reduce((a, e) => { const k = e.length; a[k] = (a[k] || 0) + 1; return a; }, {});

const [Vf, Ff] = X.V_FV_EV_EA_2_Vf_Ff(V, FV, EV, EA);
const L = EV.map((p) => M.expand(p, Vf));
const minLineLen = M.min_line_length(L);
const [P, SP, SE, eps_i] = X.L_2_V_EV_EL(L);
const [, CP] = X.V_EV_2_VV_FV(P, SP);
const [SC] = X.EV_FV_2_EF_FE(SP, CP);
const [CF, FC] = X.EF_FV_P_SP_SE_CP_SC_2_CF_FC(EF, FV, P, SP, SE, CP, SC);
const BF = X.EF_SP_SE_CP_CF_2_BF(EF, SP, SE, CP, CF);
const BI = new Map(); for (const [i, k] of BF.entries()) BI.set(k, i);
const BF_cell = X.CF_2_BF(CF);

// face key mapping: FV index -> rb.faces_vertices index (vertex set)
const faceKey = (F) => [...new Set(F)].sort((a, b) => a - b).join(',');
const rbKeys = rb.faces_vertices.map(faceKey);
const fvToInput = FV.map((F) => { const k = faceKey(F); return rbKeys.indexOf(k); });
const faceMapInfo = {};
for (const f of [71, 112, 113, 46]) faceMapInfo[f] = { defox_fv_index: f, input_rb_face_index: fvToInput[f], vertex_set_key: faceKey(FV[f]) };

// ---------- input-pin.json ----------
const commit = cp.execSync(`git -C ${JSON.stringify(REPO)} rev-parse HEAD`).toString().trim();
const dirty = cp.execSync(`git -C ${JSON.stringify(REPO)} status --porcelain`).toString().split('\n').filter((l) => l && !l.includes('artifacts/m6-58-b/')).length;
const rebuiltHash = crypto.createHash('sha256').update(JSON.stringify(rb)).digest('hex');
writeJson('input-pin.json', {
  phase: 'M6-58-B',
  generated_at_utc: new Date().toISOString(),
  project_commit: commit,
  project_dirty_files_excluding_m6_58b: dirty,
  node_version: process.version,
  input_file: INPUT,
  input_sha256: sha256(INPUT),
  input_bytes: inputBuf.length,
  original_corpus_file: fs.existsSync(ORIG) ? ORIG : null,
  original_corpus_sha256: fs.existsSync(ORIG) ? sha256(ORIG) : null,
  rebuilt_fold_sha256: rebuiltHash,
  pipeline: [
    'normalizeFaces(JSON.parse(input)).foldData',
    'rebuildFaces(...)',
    "IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE(JSON.stringify(rb), 'fold', true)",
    'EF_sanitized = EF.map(e => (e||[]).filter(x => x!==undefined && x!=null))   // M6-57 A1 equivalent',
    'X.V_FV_EV_EA_2_Vf_Ff(V, FV, EV, EA)',
    'X.L_2_V_EV_EL(L)',
    'X.V_EV_2_VV_FV(P, SP) ; X.EV_FV_2_EF_FE(SP, CP)',
    'X.EF_FV_P_SP_SE_CP_SC_2_CF_FC(EF_sanitized, FV, P, SP, SE, CP, SC)',
    'X.EF_SP_SE_CP_CF_2_BF(EF_sanitized, SP, SE, CP, CF) ; X.CF_2_BF(CF)'
  ],
  params: {
    side: true,
    normalizeFaces_changed: nf.changed,
    eps_i,
    min_line_length: minLineLen,
    eps: minLineLen / Math.pow(2, eps_i),
    ef_raw_len_counts: efLenRaw,
    ef_sanitized_len_counts: efLenSan,
    ef_raw_zero_face_edges: EF_raw.map((e, i) => (e.length === 1 && e[0] === undefined) ? { edge: i, EV: EV[i] } : null).filter(Boolean),
    V_count: V.length, EV_count: EV.length, FV_count: FV.length,
    P_count: P.length, SP_count: SP.length, SE_count: SE.length, cell_count: CF.length,
    BF_EF_SP_SE_count: BF.length, BF_CF_2_BF_count: BF_cell.length
  },
  face_id_convention: 'face ids used in this artifact (71/112/113/46) are the FV indices AFTER IO (M.sort_faces reorders by area). Mapping to rebuildFaces input faces is in face-polygons.json -> face_id_map',
  face_id_map: faceMapInfo,
  face_id_map_unmapped_total: fvToInput.filter((i) => i < 0).length
});

// ---------- face-polygons.json ----------
const facePoly = (f) => {
  const poly = FV[f].map((v) => Vf[v]);
  const edges = (FE[f] || []).map((e, i) => {
    const v1 = FV[f][i], v2 = FV[f][(i + 1) % FV[f].length];
    return { edge_index: e, EV: EV[e], EA: EA[e], EF: EF_raw[e], v1, v2 };
  });
  return {
    defox_fv_index: f,
    input_rb_face_index: fvToInput[f],
    FV_vertices: FV[f],
    folded_polygon: poly,
    signed_area: signedArea(poly),
    abs_area: areaAbs(poly),
    Ff: Ff[f],
    convex: isConvex(poly),
    convexity_signs: convexitySigns(poly),
    self_intersections: selfIntersections(poly),
    edges,
    adjacency_shared_vertices_with: {
      '113': [...new Set(FV[f])].filter((v) => FV[113].includes(v)),
      '46': [...new Set(FV[f])].filter((v) => FV[46].includes(v)),
      '112': [...new Set(FV[f])].filter((v) => FV[112].includes(v))
    }
  };
};
writeJson('face-polygons.json', {
  phase: 'M6-58-B',
  note: 'folded-state polygons from Vf (vendored DEFOX V_FV_EV_EA_2_Vf_Ff). Signed area uses shoelace; sign follows vertex order (flipped faces are negative).',
  faces: { '71': facePoly(71), '112': facePoly(112), '113': facePoly(113), '46': facePoly(46) },
  shared: {
    '71_112_shared_vertices': [...new Set(FV[71])].filter((v) => FV[112].includes(v)),
    '71_113_shared_vertices': [...new Set(FV[71])].filter((v) => FV[113].includes(v)),
    '112_113_shared_vertices': [...new Set(FV[112])].filter((v) => FV[113].includes(v)),
    '71_46_shared_vertices': [...new Set(FV[71])].filter((v) => FV[46].includes(v)),
    '71_112_shared_edges': EV.map((e, i) => ({ e, EV: e })).filter((x) => x.EV.length === 2 && FV[71].includes(x.EV[0]) && FV[71].includes(x.EV[1]) && FV[112].includes(x.EV[0]) && FV[112].includes(x.EV[1])).map((x) => ({ edge: x.e, EV: EV[x.e], EF: EF_raw[x.e] }))
  },
  face_id_map: faceMapInfo
});

// ---------- overlap-tests.json ----------
const CONVEX = (f) => isConvex(FV[f].map((v) => Vf[v]));
const polyOf = (f) => FV[f].map((v) => Vf[v]);
const EPS_LIST = [1e-4, 1e-3, 1e-2, 1e-1];
const TRUE_REL = 1e-4;   // true overlap: area >= 1e-4 * min(face areas) AND (proper crossing OR strict containment)
const DEG_REL = 1e-5;    // degenerate contact: area < 1e-5 * min(face areas) AND no proper crossing
const pairs = [['71', '112'], ['71', '113'], ['112', '113'], ['71', '46']];
const overlapOut = { phase: 'M6-58-B', criteria: { TRUE_REL, DEG_REL, proper_crossing_definition: 'strict interior-interior segment crossing with intersection-to-endpoint distance > eps and sin(angle) > 1e-3', note: 'area from exact convex clip; sampling is a cross-check only' }, pairs: {} };
for (const [sa, sb] of pairs) {
  const a = Number(sa), b = Number(sb);
  const A = polyOf(a), B = polyOf(b);
  const areaA = areaAbs(A), areaB = areaAbs(B);
  const minArea = Math.min(areaA, areaB);
  const bothConvex = CONVEX(a) && CONVEX(b);
  let interPoly = null, areaInter = null;
  if (bothConvex) {
    interPoly = clipConvex(A, B);
    areaInter = interPoly.length >= 3 ? areaAbs(interPoly) : 0;
  }
  const ratio = minArea > 0 && areaInter !== null ? areaInter / minArea : null;
  const sens = {};
  for (const eps of EPS_LIST) {
    const bc = boundaryClassify(A, B, eps);
    let cls;
    if (areaInter === 0) cls = 'no-overlap';
    else if (ratio >= TRUE_REL && (bc.proper_crossings > 0 || bc.strict_vertices_A_in_B > 0 || bc.strict_vertices_B_in_A > 0)) cls = 'true-overlap';
    else if (ratio < DEG_REL && bc.proper_crossings === 0) cls = 'degenerate-contact';
    else cls = 'ambiguous';
    sens[String(eps)] = { ...bc, classification: cls };
  }
  const sample = { N256: sampleGrid(A, B, 256), N512: sampleGrid(A, B, 512) };
  overlapOut.pairs[`${sa}_${sb}`] = {
    faceA: a, faceB: b,
    convexA: CONVEX(a), convexB: CONVEX(b),
    areaA, areaB, minArea,
    clip_supported: bothConvex,
    intersection_polygon: interPoly,
    intersection_area: areaInter,
    ratio_to_min_area: ratio,
    sensitivity_by_eps: sens,
    sampling_cross_check: sample
  };
}
writeJson('overlap-tests.json', overlapOut);

// ---------- cf-vs-geometry.json ----------
const sfMap = new Map();
for (const [i, vs] of SP.entries()) {
  const Fs = [];
  for (const ei of SE[i]) for (const f of EF[ei]) Fs.push(f);
  sfMap.set(M.encode_order_pair(vs), Fs);
}
const scMap = new Map();
for (const [i, C] of CP.entries()) {
  let v1 = C[C.length - 1];
  for (const v2 of C) { scMap.set(M.encode([v2, v1]), i); v1 = v2; }
}
// dual invariant violations
const dualViolations = [];
let dualTotal = 0;
for (let s = 0; s < SC.length; s++) {
  if (SC[s].length !== 2) continue;
  dualTotal++;
  const [c1, c2] = SC[s];
  const A = new Set(CF[c1]), B = new Set(CF[c2]);
  const diff = new Set(); for (const f of A) if (!B.has(f)) diff.add(f); for (const f of B) if (!A.has(f)) diff.add(f);
  const sf = new Set(sfMap.get(M.encode_order_pair(SP[s])) || []);
  let same = diff.size === sf.size; if (same) for (const f of diff) if (!sf.has(f)) same = false;
  if (!same) dualViolations.push({ seg: s, SP: SP[s], SE: SE[s], SC: [c1, c2], CF_XOR_diff: [...diff].sort((x, y) => x - y), SF_map: [...sf].sort((x, y) => x - y) });
}
// BFS path dependence: recompute CF with same toggle rule starting from cell 694
const bfsFrom = (startCell) => {
  const out = new Array(CP.length);
  const seen = new Set([startCell]);
  const Q = [startCell];
  out[startCell] = CF[startCell].slice();
  let k = 0;
  while (k < Q.length) {
    const ci = Q[k++]; const C = CP[ci]; let v1 = C[C.length - 1];
    for (const v2 of C) {
      const cj = scMap.get(M.encode([v1, v2]));
      if (cj !== undefined && !seen.has(cj)) {
        seen.add(cj); Q.push(cj);
        const s = new Set(out[ci]);
        for (const f of (sfMap.get(M.encode_order_pair([v1, v2])) || [])) { if (s.has(f)) s.delete(f); else s.add(f); }
        out[cj] = Array.from(s).sort((x, y) => x - y);
      }
      v1 = v2;
    }
  }
  return out;
};
const altCF = bfsFrom(694);
let cellsDiff = 0;
for (let c = 0; c < CP.length; c++) {
  if (!altCF[c]) continue;
  const A = new Set(CF[c]), B = new Set(altCF[c]);
  let same = A.size === B.size; if (same) for (const f of A) if (!B.has(f)) same = false;
  if (!same) cellsDiff++;
}
// BF symmetric diff
const setBF = new Set(BF), setCell = new Set(BF_cell);
const onlyBF = BF.filter((k) => !setCell.has(k)).map((k) => M.decode(k));
const onlyCell = BF_cell.filter((k) => !setBF.has(k)).map((k) => M.decode(k));
// cell 694 geometry
const cellPoly = (c) => CP[c].map((p) => P[p]);
const c694poly = cellPoly(694);
const centroid = (poly) => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
const c694c = centroid(c694poly);
const cellInter = (c, f) => {
  const polyF = polyOf(f);
  const sub = cellPoly(c), clip = polyF;
  if (!isConvex(clip)) return null;
  const o = clipConvex(sub, clip);
  return o.length >= 3 ? areaAbs(o) : 0;
};
// ExF replay for missing pairs
const missing = [];
const ExF = EF.map(() => new Set());
for (const [i, C] of SC.entries()) {
  if (C.length !== 2) continue;
  const E = SE[i]; const [c1, c2] = C;
  const F1 = new Set(CF[c1]);
  const F = [];
  for (const fi of CF[c2]) if (F1.has(fi)) F.push(fi);
  for (const ei of E) for (const fi of F) ExF[ei].add(fi);
}
let exfConstraints = 0;
const exfMissing = [];
for (const [e, F] of ExF.entries()) {
  if (EF[e].length !== 2) continue;
  const [f1, f2] = EF[e];
  for (const f3 of F) {
    if (f1 === f3 || f2 === f3) continue;
    exfConstraints++;
    const f1f2overlap = BI.has(M.encode_order_pair([f1, f2])) ? 1 : 0;
    const cons = f1f2overlap === 1 ? [1, [f1, f2, f3]] : [2, [f1, f2, f3, f3]];
    const pairsReq = f1f2overlap === 1 ? [[f1, f3], [f3, f2]] : [[f1, f3], [f2, f3]];
    for (const [a, b] of pairsReq) if (!BI.has(M.encode_order_pair([a, b]))) {
      exfMissing.push({ edge: e, EF: EF[e], f3, cons });
    }
  }
}
// verify geometric premise for the 2 missing-pair constraints
const premiseChecks = [];
for (const inst of exfMissing) {
  const e = inst.edge, f3 = inst.f3;
  const [f1, f2] = EF[e];
  const segs = [];
  for (let s = 0; s < SE.length; s++) if (SE[s].indexOf(e) >= 0) segs.push(s);
  for (const s of segs) {
    if (SC[s].length !== 2) { premiseChecks.push({ edge: e, seg: s, note: 'SC len != 2', SC: SC[s] }); continue; }
    const [c1, c2] = SC[s];
    const shared = CF[c1].filter((f) => CF[c2].includes(f));
    const segP1 = P[SP[s][0]], segP2 = P[SP[s][1]];
    // face f3 polygon
    const p3 = polyOf(f3);
    const A = [segP1, segP2];
    const bc = {};
    for (const eps of EPS_LIST) bc[String(eps)] = boundaryClassify(A, p3, eps);
    // segment vs face: interior crossing evidence (midpoint strictly inside + crossings)
    const mid = [(segP1[0] + segP2[0]) / 2, (segP1[1] + segP2[1]) / 2];
    const midIn = pointInPoly(mid, p3) && polyBoundaryDistance(mid, p3) > 1e-4;
    // endpoint distances to face boundary
    const endDist = [polyBoundaryDistance(segP1, p3), polyBoundaryDistance(segP2, p3)];
    premiseChecks.push({
      edge: e, EF: EF[e], f3, constraint: inst.cons,
      seg: s, SP: SP[s], SC: SC[s], cells: [c1, c2],
      CF_shared_has_f3: shared.includes(f3),
      segment_endpoints: [segP1, segP2],
      segment_endpoint_boundary_distance: endDist,
      segment_midpoint_strictly_inside_f3: midIn,
      boundary_classification_by_eps: bc,
      required_pairs: inst.cons[1].length === 4 ? [[inst.cons[1][0], inst.cons[1][2]], [inst.cons[1][1], inst.cons[1][3]]] : [[inst.cons[1][0], inst.cons[1][2]], [inst.cons[1][2], inst.cons[1][1]]],
      required_pairs_in_BI: (inst.cons[1].length === 4 ? [[inst.cons[1][0], inst.cons[1][2]], [inst.cons[1][1], inst.cons[1][3]]] : []).map(([a, b]) => ({ pair: [a, b], in_BI: BI.has(M.encode_order_pair([a, b])) }))
    });
  }
}
writeJson('cf-vs-geometry.json', {
  phase: 'M6-58-B',
  summary: {
    cells: CF.length,
    BF_EF_SP_SE_count: BF.length,
    BF_CF_2_BF_count: BF_cell.length,
    BF_only_in_EF_SP_SE: onlyBF,
    BF_only_in_CF_2_BF: onlyCell,
    dual_segments_total: dualTotal,
    dual_violation_count: dualViolations.length,
    cf_path_dependence_cells_diff: cellsDiff,
    cf_path_dependence_cells_compared: altCF.filter(Boolean).length,
    exf_constraints_total: exfConstraints,
    exf_missing_pair_refs: exfMissing
  },
  cell_694: {
    CF: CF[694],
    CP_points: CP[694],
    polygon: c694poly,
    area: areaAbs(c694poly),
    centroid: c694c,
    centroid_in_71: pointInPoly(c694c, polyOf(71)),
    centroid_in_112: pointInPoly(c694c, polyOf(112)),
    centroid_in_113: pointInPoly(c694c, polyOf(113)),
    cell_polygon_convex: isConvex(c694poly),
    area_inter_71: cellInter(694, 71),
    area_inter_112: cellInter(694, 112),
    area_inter_113: cellInter(694, 113),
    shared_cells_71_112: FC[71].filter((c) => FC[112].includes(c)),
    CF_735: CF[735],
    CF_diff_735_694: CF[735].filter((f) => !CF[694].includes(f)).concat(CF[694].filter((f) => !CF[735].includes(f))).sort((a, b) => a - b),
    seg113_SF_map: sfMap.get(M.encode_order_pair(SP[113])),
    seg113_SE: SE[113], seg113_SC: SC[113], seg113_SP: SP[113]
  },
  dual_violations: dualViolations,
  cf_path_dependence: { start_cell: 694, cells_diff: cellsDiff, CF_694_start0: CF[694], CF_694_start694: altCF[694], CF_735_start0: CF[735], CF_735_start694: altCF[735] },
  exf_premise_checks: premiseChecks
});

console.log(JSON.stringify({
  ok: true,
  out_dir: OUT_DIR,
  summary: {
    input_sha256: sha256(INPUT), commit,
    BF_EF_SP_SE: BF.length, BF_CF_2_BF: BF_cell.length, only_in_CF_2_BF: onlyCell,
    dual_violations: dualViolations.length, dual_total: dualTotal, cf_path_diff: cellsDiff,
    overlap_71_112: overlapOut.pairs['71_112'].intersection_area,
    ratio_71_112: overlapOut.pairs['71_112'].ratio_to_min_area,
    exf_missing: exfMissing.length
  }
}, null, 1));
