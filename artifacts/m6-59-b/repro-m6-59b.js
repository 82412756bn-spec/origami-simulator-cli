'use strict';
/**
 * M6-59-B — minimal reproduction: BF true-overlap misses, cell absence, zero-area faces, ExF semantics, CF/BF/BFS comparison
 * Read-only. No changes to src/ or production data.
 *
 * Outputs (artifacts/m6-59-b/):
 *   true-overlap-reproduction.json   (B1: 8 bf_diff true-overlap candidates)
 *   polygami-cell-missing.json       (B2: Polygami 36 true-overlap pairs)
 *   moosers-zero-area-audit.json     (B3: Moosers 23 zero-area faces + zero-area unique pairs)
 *   exf-semantic-audit.json          (B4: ExF/ExE/transitivity constraint semantics)
 *   bf-cf-bfs-comparison.json        (B5: FTpoly7 / Curved_shell14 / miyamotoTower)
 *
 * Usage: node artifacts/m6-59-b/repro-m6-59b.js [--section=B1|B2|B3|B4|B5]
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPO = '/home/rayna/文档/origami-simulator-cli';
const OUT_DIR = path.join(REPO, 'artifacts/m6-59-b');
const CORPUS = '/tmp/fix84';
const A_DIR = path.join(REPO, 'artifacts/m6-59-a');
const SECTION = (process.argv.find((a) => a.startsWith('--section=')) || '').split('=')[1] || null;

const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces.js'));
const { rebuildFaces } = require(path.join(REPO, 'src/utils/rebuild-faces.js'));
const IO = require(path.join(REPO, 'src/solver/defox/io.js')).IO;
const X = require(path.join(REPO, 'src/solver/defox/conversion.js')).X;
const M = require(path.join(REPO, 'src/solver/defox/math.js')).M;

const EPS_LIST = [1e-4, 1e-3, 1e-2, 1e-1];
const TRUE_REL = 1e-4;
const DEG_REL = 1e-5;
fs.mkdirSync(OUT_DIR, { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT_DIR, name), JSON.stringify(obj, null, 1));

// ---------------- geometry helpers ----------------
const signedArea = (poly) => { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const areaAbs = (poly) => Math.abs(signedArea(poly));
const isConvex = (poly) => {
  if (poly.length < 3) return false;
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
const selfIntersections = (poly, maxReport = 50) => {
  const n = poly.length; const hits = [];
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = poly[i], b = poly[(i + 1) % n], c = poly[j], d = poly[(j + 1) % n];
    if (orient(a, b, c) * orient(a, b, d) < -1e-12 && orient(c, d, a) * orient(c, d, b) < -1e-12) { hits.push([i, j]); if (hits.length >= maxReport) return hits; }
  }
  return hits;
};
const pointInTri = (p, a, b, c) => {
  const o1 = orient(a, b, p), o2 = orient(b, c, p), o3 = orient(c, a, p);
  return (o1 >= -1e-12 && o2 >= -1e-12 && o3 >= -1e-12);
};
const triangulate = (poly) => {
  if (poly.length < 3) return null;
  let V = poly.map((p) => p.slice());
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
  return { area, ratio: area / Math.min(areaAbs(A), areaAbs(B)), hits };
};
// robust intersection area (convex clip / triangulation / sampling fallback)
const robustOverlap = (A, B, label) => {
  const areaA = areaAbs(A), areaB = areaAbs(B);
  const minA = Math.min(areaA, areaB);
  const simpleA = selfIntersections(A).length === 0;
  const simpleB = selfIntersections(B).length === 0;
  const convA = isConvex(A), convB = isConvex(B);
  const out = { areaA, areaB, minArea: minA, simpleA, simpleB, convexA: convA, convexB: convB, method: null, intersection_area: null, ratio: null, intersection_polygons: [], ambiguous: false };
  if (minA <= 1e-12) { out.method = 'zero-area-face'; out.classification = 'zero-area-face'; return out; }
  if (!simpleA || !simpleB) {
    const s256 = samplingOverlap(A, B, 256), s512 = samplingOverlap(A, B, 512);
    out.method = 'sampling-256/512 (non-simple)';
    out.sampling = { n256: s256, n512: s512 };
    out.intersection_area = s512.area; out.ratio = s512.ratio;
    const relDiff = Math.abs(s512.ratio - s256.ratio) / Math.max(1e-12, Math.max(s512.ratio, s256.ratio));
    out.ambiguous = relDiff > 0.25 || (s512.ratio >= DEG_REL && s512.ratio < TRUE_REL) || (s512.ratio >= TRUE_REL*0.5 && s512.ratio <= TRUE_REL*2);
    out.classification = out.ambiguous ? 'ambiguous' : (s512.ratio >= TRUE_REL ? 'true-overlap-candidate' : (s512.ratio < DEG_REL ? 'degenerate-contact' : 'ambiguous'));
    return out;
  }
  if (convA && convB) {
    const ip = clipConvex(A, B);
    const ia = ip.length >= 3 ? areaAbs(ip) : 0;
    out.method = 'convex-clip';
    out.intersection_area = ia; out.ratio = ia / minA;
    out.intersection_polygons = ip.length >= 3 ? [ip] : [];
  } else {
    const ta = triangulate(A), tb = triangulate(B);
    if (!ta || !tb) {
      const s256 = samplingOverlap(A, B, 256), s512 = samplingOverlap(A, B, 512);
      out.method = 'sampling-256/512 (triangulation-failed)';
      out.sampling = { n256: s256, n512: s512 };
      out.intersection_area = s512.area; out.ratio = s512.ratio;
      out.ambiguous = true; out.classification = 'ambiguous';
      return out;
    }
    let ia = 0; const polys = [];
    for (const t1 of ta) for (const t2 of tb) {
      const ip = clipConvex(t1, t2);
      if (ip.length >= 3) { const a = areaAbs(ip); if (a > 1e-14) { ia += a; polys.push(ip); } }
    }
    out.method = 'triangulation+convex-clip';
    out.intersection_area = ia; out.ratio = ia / minA;
    out.intersection_polygons = polys;
  }
  out.classification = out.ratio >= TRUE_REL ? 'true-overlap-candidate' : (out.ratio < DEG_REL ? 'degenerate-contact' : 'ambiguous');
  return out;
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
        if (minEnd > eps && sinAngle > 1e-3) res.proper_crossings++; else res.endpoint_touches++;
        continue;
      }
      if (sinAngle < 1e-6) {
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
      if (minEnd > eps && sinAngle > 1e-3) res.proper_crossings++; else res.endpoint_touches++;
      continue;
    }
    if (sinAngle < 1e-6) {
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

// ---------------- pipeline loading ----------------
const faceKeyV = (F) => [...new Set(F)].sort((a, b) => a - b).join(',');
const faceKeyCoord = (F, V) => F.map((v) => V[v]).map((p) => p.map((x) => Math.round(x * 1e9) / 1e9).join(',')).sort().join('|');

function loadCase(fn) {
  const p = path.join(CORPUS, fn);
  const d0 = JSON.parse(fs.readFileSync(p, 'utf8'));
  const nf = normalizeFaces(d0);
  const rb = rebuildFaces(nf.foldData);
  let [V, VV, EV, EA, EFraw, FV, FE] = IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE(JSON.stringify(rb), 'fold', true);
  const EF = EFraw.map((e) => (e || []).filter((x) => x !== undefined && x != null));
  const [Vf, Ff] = X.V_FV_EV_EA_2_Vf_Ff(V, FV, EV, EA);
  const L = EV.map((pq) => M.expand(pq, Vf));
  const [P, SP, SE, eps_i] = X.L_2_V_EV_EL(L);
  const [, CP] = X.V_EV_2_VV_FV(P, SP);
  const [SC] = X.EV_FV_2_EF_FE(SP, CP);
  const [CF, FC] = X.EF_FV_P_SP_SE_CP_SC_2_CF_FC(EF, FV, P, SP, SE, CP, SC);
  const BF = X.EF_SP_SE_CP_CF_2_BF(EF, SP, SE, CP, CF);
  const BF_cell = X.CF_2_BF(CF);
  const BI = new Map(); for (let i = 0; i < BF.length; i++) BI.set(BF[i], i);
  const setBF = new Set(BF), setCellBF = new Set(BF_cell);
  // face maps
  const rbKeys = rb.faces_vertices.map(faceKeyV);
  const fvToRb = FV.map((F) => rbKeys.indexOf(faceKeyV(F)));
  const origMap = new Map();
  for (let i = 0; i < (d0.faces_vertices || []).length; i++) {
    const k = faceKeyCoord(d0.faces_vertices[i], d0.vertices_coords);
    if (!origMap.has(k)) origMap.set(k, i);
  }
  const fvToOrig = FV.map((F) => { const k = faceKeyCoord(F, V); const x = origMap.get(k); return x === undefined ? null : x; });
  const facePoly = (f) => FV[f].map((v) => Vf[v]);
  const faceArea = FV.map((_, f) => areaAbs(facePoly(f)));
  // build sf/sc maps used by CF/BF BFS
  const sfMap = new Map();
  for (let i = 0; i < SP.length; i++) {
    const Fs = [];
    for (const ei of SE[i]) for (const f of EF[ei]) Fs.push(f);
    sfMap.set(M.encode_order_pair(SP[i]), Fs);
  }
  const scMap = new Map();
  for (let i = 0; i < CP.length; i++) {
    const C = CP[i]; let v1 = C[C.length - 1];
    for (const v2 of C) { scMap.set(M.encode([v2, v1]), i); v1 = v2; }
  }
  return { fn, d0, rb, V, VV, EV, EA, EF, EFraw, FV, FE, Vf, Ff, L, P, SP, SE, eps_i, CP, SC, CF, FC, BF, BI, BF_cell, setBF, setCellBF, sfMap, scMap, facePoly, faceArea, fvToRb, fvToOrig, rbKeys };
}

// BFS BF replay with configurable start cell (same algorithm as EF_SP_SE_CP_CF_2_BF)
function bfsBF(c, startCell, trace) {
  const { EF, SP, SE, CP, CF, sfMap, scMap } = c;
  const SF_map = sfMap;
  const BF_set = new Set();
  const Q = [startCell]; const seen = new Set();
  const initial = CF[startCell];
  for (let j = 1; j < initial.length; ++j) for (let i = 0; i < j; ++i) BF_set.add(M.encode_order_pair([initial[i], initial[j]]));
  let next = 0;
  const CF_set = CF.map((F) => new Set(F));
  const parents = trace ? new Array(CF.length).fill(null) : null;
  while (next < Q.length) {
    const ci = Q[next++];
    const C = CP[ci];
    let v1 = C[C.length - 1];
    for (const v2 of C) {
      const cj = scMap.get(M.encode([v1, v2]));
      if ((cj !== undefined) && !seen.has(cj)) {
        Q.push(cj); seen.add(cj);
        const Fi_set = CF_set[ci], Fj_set = CF_set[cj];
        const k = M.encode_order_pair([v1, v2]);
        const sf = SF_map.get(k) || [];
        if (trace) parents[cj] = { from: ci, segKey: k, SP: SP[SP.indexOf ? 0 : 0] };
        for (const fi of sf) {
          if (Fi_set.has(fi) || !Fj_set.has(fi)) continue;
          for (const fj of Fj_set) { if (fi == fj) continue; BF_set.add(M.encode_order_pair([fi, fj])); }
        }
        if (trace) {
          const segIdx = SP.findIndex((sp) => M.encode_order_pair(sp) === k);
          parents[cj].segIdx = segIdx;
          parents[cj].sf = sf;
          parents[cj].Fi = Array.from(Fi_set).sort((a, b) => a - b);
          parents[cj].Fj = Array.from(Fj_set).sort((a, b) => a - b);
        }
      }
      v1 = v2;
    }
  }
  return { BF: Array.from(BF_set).sort(), parents, seen: Array.from(seen) };
}

// trace why a pair (a,b) shared in cell c was not added by BFS BF (start 0)
function tracePairMiss(c, a, b) {
  const cellIds = c.FC[a].filter((ci) => c.FC[b].includes(ci));
  const rep = bfsBF(c, 0, true);
  const out = { sharedCells: cellIds, cells: [] };
  for (const cid of cellIds) {
    const par = rep.parents[cid];
    let reason = 'unknown';
    let details = null;
    if (!par) {
      reason = 'cell_is_start_cell_or_unreachable';
      details = { cid };
    } else {
      const { Fi, Fj, sf } = par;
      const FiS = new Set(Fi), FjS = new Set(Fj);
      const sfS = new Set(sf);
      const aNew = sfS.has(a) && !FiS.has(a) && FjS.has(a);
      const bNew = sfS.has(b) && !FiS.has(b) && FjS.has(b);
      const added = (aNew && FjS.has(b)) || (bNew && FjS.has(a));
      if (added) reason = 'pair_would_be_added (unexpected miss)';
      else if (FiS.has(a) && FiS.has(b)) reason = 'both_faces_already_in_parent_CF';
      else if (FiS.has(a) || FiS.has(b)) reason = 'one_face_in_parent_and_other_not_new_in_SF_map';
      else reason = 'neither_face_new_in_SF_map_or_not_in_SF_map';
      details = { parent: par.from, seg: par.segIdx, SP: par.segIdx >= 0 ? c.SP[par.segIdx] : null, sf, Fi, Fj, aNew, bNew, reason };
    }
    out.cells.push({ cell: cid, cell_area: areaAbs(c.CP[cid].map((pi) => c.P[pi])), parent: par ? par.from : null, reason, details });
  }
  return out;
}

// ---------------- read previous M6-59-A data ----------------
function readA() {
  const metrics = JSON.parse(fs.readFileSync(path.join(A_DIR, 'per-case-metrics.json'), 'utf8'));
  const exf = JSON.parse(fs.readFileSync(path.join(A_DIR, 'exf-geometry-audit.json'), 'utf8'));
  const summary = JSON.parse(fs.readFileSync(path.join(A_DIR, 'corpus-summary.json'), 'utf8'));
  return { metrics, exf, summary };
}

// ============================================================
// B1: 8 true-overlap candidates from bf_diff
// ============================================================
function runB1() {
  const A = readA();
  const targets = ['Origami_6ptHypar-anti.fold', 'Origami_MoosersTrainRigid-Gardner.fold', 'Tessellations_FTpoly7.fold'];
  const out = { phase: 'M6-59-B/B1', generated_at_utc: new Date().toISOString(), source: 'artifacts/m6-59-a/per-case-metrics.json -> bf_diff.only_in_CF_2_BF_geometry (classification=true-overlap-candidate)', pairs: [] };
  for (const fn of targets) {
    const m = A.metrics[fn];
    const pairs = (m.bf_diff.only_in_CF_2_BF_geometry || []).filter((x) => x.classification === 'true-overlap-candidate');
    const c = loadCase(fn);
    for (const pr of pairs) {
      const [a, b] = pr.pair;
      const A_ = c.facePoly(a), B_ = c.facePoly(b);
      const geom = robustOverlap(A_, B_);
      const bc = {}; for (const eps of EPS_LIST) bc[String(eps)] = boundaryClassify(A_, B_, eps);
      const sharedCells = c.FC[a].filter((ci) => c.FC[b].includes(ci));
      const inBFS = c.setBF.has(M.encode_order_pair([a, b]));
      const inCell = c.setCellBF.has(M.encode_order_pair([a, b]));
      const trace = tracePairMiss(c, a, b);
      let classification;
      if (geom.classification === 'ambiguous') classification = 'D:ambiguous';
      else if (geom.classification === 'true-overlap-candidate') classification = sharedCells.length > 0 ? 'A:true-overlap-BF-missing' : 'B:true-overlap-no-shared-cell';
      else classification = 'C:geometry-false-positive';
      out.pairs.push({
        file: fn, pair: [a, b],
        face_ids: { defox_fv: [a, b], rebuild_input_face: [c.fvToRb[a], c.fvToRb[b]], original_fix84_face: [c.fvToOrig[a], c.fvToOrig[b]] },
        polygons: { a: A_, b: B_ },
        source_bf_diff_ratio: pr.ratio_to_min_area, source_method: pr.method,
        independent_geometry: geom,
        boundary_classification_by_eps: bc,
        membership: { in_CF_shared_cells: sharedCells, CF_shared_cell_count: sharedCells.length, in_BF_BFS: inBFS, in_CF_2_BF: inCell, BF_cell_count: c.BF_cell.length, BF_count: c.BF.length },
        shared_cell_details: sharedCells.map((ci) => ({ cell: ci, polygon: c.CP[ci].map((p) => c.P[p]), area: areaAbs(c.CP[ci].map((p) => c.P[p])), CF: c.CF[ci] })),
        bfs_miss_trace: trace,
        classification
      });
    }
  }
  writeJson('true-overlap-reproduction.json', out);
  console.error('B1 done pairs=' + out.pairs.length);
}

// ============================================================
// B2: Polygami 36 true-overlap pairs
// ============================================================
function runB2() {
  const A = readA();
  const fn = 'Polygami_polygamiCross.fold';
  const o = A.exf[fn];
  const uniq = new Map();
  for (const r of o.missing_refs) {
    if (r.pair_geometry.classification !== 'true-overlap-candidate') continue;
    const k = [r.missing_pair[0], r.missing_pair[1]].sort((x, y) => x - y).join(',');
    if (!uniq.has(k)) uniq.set(k, r);
  }
  const c = loadCase(fn);
  const out = { phase: 'M6-59-B/B2', generated_at_utc: new Date().toISOString(), file: fn, pairs: [] };
  const cells = c.CP.map((_, ci) => ci);
  const cellPolys = c.CP.map((C) => C.map((pi) => c.P[pi]));
  for (const [k, r] of uniq.entries()) {
    const [a, b] = r.missing_pair;
    const A_ = c.facePoly(a), B_ = c.facePoly(b);
    const geom = robustOverlap(A_, B_);
    const bc = {}; for (const eps of EPS_LIST) bc[String(eps)] = boundaryClassify(A_, B_, eps);
    const sharedCells = c.FC[a].filter((ci) => c.FC[b].includes(ci));
    // sample interior points of geometric intersection
    const pts = [];
    if (geom.intersection_polygons && geom.intersection_polygons.length) {
      for (const ip of geom.intersection_polygons) {
        const cx = ip.reduce((s, p) => s + p[0], 0) / ip.length, cy = ip.reduce((s, p) => s + p[1], 0) / ip.length;
        pts.push([cx, cy]);
      }
    }
    // add deterministic grid samples inside both
    const ax0 = Math.min(...A_.map((p) => p[0])), ax1 = Math.max(...A_.map((p) => p[0]));
    const ay0 = Math.min(...A_.map((p) => p[1])), ay1 = Math.max(...A_.map((p) => p[1]));
    for (let i = 0; i < 24 && pts.length < 32; i++) for (let j = 0; j < 24 && pts.length < 32; j++) {
      const p = [ax0 + (i + 0.5) * (ax1 - ax0) / 24, ay0 + (j + 0.5) * (ay1 - ay0) / 24];
      if (pointInPoly(p, A_) && pointInPoly(p, B_)) pts.push(p);
    }
    const pointCells = [];
    for (const p of pts.slice(0, 16)) {
      const hits = [];
      for (const ci of cells) if (pointInPoly(p, cellPolys[ci])) hits.push(ci);
      pointCells.push({ point: p, cells: hits.map((ci) => ({ cell: ci, CF: c.CF[ci], hasA: c.CF[ci].includes(a), hasB: c.CF[ci].includes(b), FC_a_has: c.FC[a].includes(ci), FC_b_has: c.FC[b].includes(ci) })) });
    }
    const anyCellHit = pointCells.some((x) => x.cells.length > 0);
    const anyCellHasBothInCF = pointCells.some((x) => x.cells.some((cc) => cc.hasA && cc.hasB));
    const anyCellHasAorB = pointCells.some((x) => x.cells.some((cc) => cc.hasA || cc.hasB));
    let stageWhereMissing = 'unknown';
    if (sharedCells.length > 0) stageWhereMissing = 'cell_CF_has_both_but_BF_missing';
    else if (anyCellHasBothInCF) stageWhereMissing = 'point-cell-has-both-CF-but-FC-intersection-empty (FC/CF inconsistent)';
    else if (anyCellHit && !anyCellHasAorB) stageWhereMissing = 'cell_covers_intersection_point_but_CF_misses_both_faces';
    else if (anyCellHit && anyCellHasAorB) stageWhereMissing = 'cell_covers_point_but_CF_misses_one_face';
    else if (!anyCellHit) stageWhereMissing = 'no_planar_cell_contains_intersection_point (cell decomposition/topology)';
    const areaA = areaAbs(A_), areaB = areaAbs(B_);
    const areaRatio = Math.min(areaA, areaB) / Math.max(areaA, areaB);
    const perim = (poly) => { let p = 0; for (let i = 0; i < poly.length; i++) p += dist(poly[i], poly[(i + 1) % poly.length]); return p; };
    const polyStats = (poly) => { const a = areaAbs(poly), p = perim(poly); return { area: a, perimeter: p, isoperimetric_ratio: p > 0 ? 4 * Math.PI * a / (p * p) : 0, convex: isConvex(poly), self_intersections: selfIntersections(poly).length }; };
    const degeneracyA = polyStats(A_);
    const degeneracyB = polyStats(B_);
    const degenerateSliver = degeneracyA.isoperimetric_ratio < 1e-4 || degeneracyB.isoperimetric_ratio < 1e-4;
    const tinyFaceDominated = areaRatio < 1e-4 || degenerateSliver;
    out.pairs.push({
      pair: [a, b], face_ids: { defox_fv: [a, b], rebuild_input_face: [c.fvToRb[a], c.fvToRb[b]], original_fix84_face: [c.fvToOrig[a], c.fvToOrig[b]] },
      polygons: { a: A_, b: B_ },
      independent_geometry: geom,
      face_degeneracy: { a: degeneracyA, b: degeneracyB, area_ratio_small_to_large: areaRatio, degenerate_sliver_face: degenerateSliver, tiny_face_dominated: tinyFaceDominated },
      boundary_classification_by_eps: bc,
      memberships: {
        CF_shared_cells: sharedCells, CF_shared_cell_count: sharedCells.length,
        in_BF_BFS: c.setBF.has(M.encode_order_pair([a, b])),
        in_CF_2_BF: c.setCellBF.has(M.encode_order_pair([a, b])),
        FC_a_cells: c.FC[a], FC_b_cells: c.FC[b], FC_intersection: sharedCells
      },
      intersection_point_cells: pointCells,
      stage_where_overlap_disappears: stageWhereMissing,
      pair_classification: tinyFaceDominated ? 'tiny-face-dominated (not a robust positive-area overlap between real faces)' : (geom.classification === 'true-overlap-candidate' ? 'true-overlap-candidate' : geom.classification),
      source_missing_ref: { edge: r.edge, EF: r.EF, f3: r.f3, constraint_type: r.constraint_type, constraint_F: r.constraint_F }
    });
  }
  out.summary = {
    pair_count: out.pairs.length,
    stage_counts: out.pairs.reduce((m, p) => { m[p.stage_where_overlap_disappears] = (m[p.stage_where_overlap_disappears] || 0) + 1; return m; }, {}),
    pair_classification_counts: out.pairs.reduce((m, p) => { m[p.pair_classification] = (m[p.pair_classification] || 0) + 1; return m; }, {}),
    faces_in_true_overlap_pairs: (() => { const f = {}; for (const p of out.pairs) for (const x of p.pair) f[x] = (f[x] || 0) + 1; return f; })(),
    duplicates_from_A_exf_unique: uniq.size
  };
  writeJson('polygami-cell-missing.json', out);
  console.error('B2 done pairs=' + out.pairs.length);
}

// ============================================================
// B3: Moosers zero-area faces
// ============================================================
function runB3() {
  const A = readA();
  const fn = 'Origami_MoosersTrainRigid-Gardner.fold';
  const c = loadCase(fn);
  const bboxArea = (() => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const p of c.P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } return (x1 - x0) * (y1 - y0); })();
  const faceInfo = [];
  for (let f = 0; f < c.FV.length; f++) {
    const polyF = c.facePoly(f);
    const areaF = areaAbs(polyF);
    const polyU = c.FV[f].map((v) => [c.V[v][0], c.V[v][1]]);
    const areaU = areaAbs(polyU);
    const uniqV = new Set(c.FV[f]);
    const coordSet = new Set(c.FV[f].map((v) => Math.round(c.Vf[v][0] * 1e9) + ',' + Math.round(c.Vf[v][1] * 1e9)));
    const selfInt = selfIntersections(polyF);
    if (areaF <= 1e-12) {
      // degeneration features
      let maxLineDev = 0;
      if (polyF.length >= 2) {
        const p0 = polyF[0], p1 = polyF.find((p) => dist(p, p0) > 1e-12) || polyF[0];
        const L = dist(p0, p1) || 1;
        for (const p of polyF) maxLineDev = Math.max(maxLineDev, Math.abs(orient(p0, p1, p)));
      }
      faceInfo.push({
        face: f, rb_face: c.fvToRb[f], orig_face: c.fvToOrig[f],
        FV: c.FV[f], vertices_unfolded: polyU, vertices_folded: polyF,
        unfolded_signed_area: signedArea(polyU), unfolded_abs_area: areaU,
        folded_signed_area: signedArea(polyF), folded_abs_area: areaF,
        vertex_count: c.FV[f].length, unique_vertex_count: uniqV.size,
        repeated_vertex_ids: c.FV[f].length - uniqV.size,
        unique_folded_coords: coordSet.size,
        repeated_folded_coords: c.FV[f].length - coordSet.size,
        self_intersection_pairs: selfInt,
        max_line_deviation: maxLineDev,
        degeneracy_flags: {
          zero_area_folded: true,
          zero_area_unfolded: areaU <= 1e-12,
          repeated_vertex_ids: uniqV.size < c.FV[f].length,
          repeated_folded_coords: coordSet.size < c.FV[f].length,
          self_intersecting: selfInt.length > 0,
          collinear_vertices: maxLineDev <= 1e-9
        },
        edges: (c.FE[f] || []).map((e, i) => ({ edge: e, EV: c.EV[e], EA: c.EA[e], EF_raw: c.EFraw[e] })),
        CF_cells: c.FC[f], CF_cell_count: c.FC[f].length,
        BF_pairs_involving: c.BF.filter((k) => { const d = M.decode(k); return d[0] === f || d[1] === f; }).map((k) => M.decode(k)),
        BF_cell_pairs_involving: c.BF_cell.filter((k) => { const d = M.decode(k); return d[0] === f || d[1] === f; }).map((k) => M.decode(k))
      });
    }
  }
  // ExF constraints referencing zero-area faces (replay)
  const zset = new Set(faceInfo.map((x) => x.face));
  const ExF = c.EF.map(() => new Set());
  for (let i = 0; i < c.SC.length; i++) {
    const C = c.SC[i]; if (C.length !== 2) continue;
    const [c1, c2] = C; const F1 = new Set(c.CF[c1]); const F = [];
    for (const fi of c.CF[c2]) if (F1.has(fi)) F.push(fi);
    for (const ei of c.SE[i]) for (const fi of F) ExF[ei].add(fi);
  }
  let exfRefTotal = 0, exfRefMissing = 0;
  const perFaceExf = new Map();
  for (let e = 0; e < ExF.length; e++) {
    if (c.EF[e].length !== 2) continue;
    const [f1, f2] = c.EF[e];
    for (const f3 of ExF[e]) {
      if (f1 === f3 || f2 === f3) continue;
      const involved = [f1, f2, f3].filter((x) => zset.has(x));
      if (!involved.length) continue;
      exfRefTotal++;
      const f1f2 = c.BI.has(M.encode_order_pair([f1, f2])) ? 1 : 0;
      const req = f1f2 ? [[f1, f3], [f3, f2]] : [[f1, f3], [f2, f3]];
      const missing = req.some(([a, b]) => !c.BI.has(M.encode_order_pair([a, b])));
      if (missing) exfRefMissing++;
      for (const f of involved) {
        if (!perFaceExf.has(f)) perFaceExf.set(f, { constraints_total: 0, constraints_missing_pair: 0 });
        const s = perFaceExf.get(f); s.constraints_total++; if (missing) s.constraints_missing_pair++;
      }
    }
  }
  // ExE constraints referencing zero-area faces (replay)
  const ExE = c.EF.map(() => new Set());
  for (const edges of c.SE) for (let j = 0; j < edges.length; j++) for (let k = j + 1; k < edges.length; k++) {
    const a = Math.min(edges[j], edges[k]), b = Math.max(edges[j], edges[k]);
    ExE[a].add(b);
  }
  let exeRefTotal = 0, exeRefMissing = 0; let nonUniqueQuad = 0;
  for (let e1 = 0; e1 < ExE.length; e1++) {
    for (const e2 of ExE[e1]) {
      if (c.EF[e1].length !== 2 || c.EF[e2].length !== 2) continue;
      const [f1, f2] = c.EF[e1], [f3, f4] = c.EF[e2];
      if (new Set([f1, f2, f3, f4]).size < 4) nonUniqueQuad++;
      const f1f2 = c.BI.has(M.encode_order_pair([f1, f2])) ? 1 : 0;
      const f1f3 = c.BI.has(M.encode_order_pair([f1, f3])) ? 1 : 0;
      const f1f4 = c.BI.has(M.encode_order_pair([f1, f4])) ? 1 : 0;
      const choice = (f1f2 << 2) | (f1f3 << 1) | f1f4;
      if (choice === 4) continue;
      let cons = null;
      switch (choice) {
        case 0: cons = [1, [f3, f4, f2]]; break;
        case 1: cons = [2, [f1, f2, f4, f3]]; break;
        case 2: cons = [2, [f1, f2, f3, f4]]; break;
        case 3: cons = [1, [f3, f4, f1]]; break;
        case 5: cons = [1, [f1, f2, f4]]; break;
        case 6: cons = [1, [f1, f2, f3]]; break;
        case 7: cons = [0, [f1, f2, f3, f4]]; break;
      }
      if (!cons) continue;
      const involved = cons[1].filter((x) => zset.has(x));
      if (!involved.length) continue;
      exeRefTotal++;
      const pairs = require(path.join(REPO, 'src/solver/defox/constraints.js')).CON.type_F_2_pairs(cons[0], cons[1]);
      if (pairs.some(([a, b]) => !c.BI.has(M.encode_order_pair([a, b])))) exeRefMissing++;
    }
  }
  // global 658 zero-area-face unique pairs from M6-59-A
  const zeroPairsByFile = {}; let zeroPairsTotal = 0, zeroPairsInMoosers = 0;
  const seenPair = new Set();
  for (const [f, o] of Object.entries(A.exf)) {
    for (const r of o.missing_refs) {
      if (r.pair_geometry.classification !== 'zero-area-face') continue;
      const key = f + '|' + [r.missing_pair[0], r.missing_pair[1]].sort((x, y) => x - y).join(',');
      if (seenPair.has(key)) continue; seenPair.add(key);
      zeroPairsTotal++;
      zeroPairsByFile[f] = (zeroPairsByFile[f] || 0) + 1;
      if (f === fn) zeroPairsInMoosers++;
    }
  }
  // per-face association in Moosers from A exf unique zero-area pairs
  const facePairCount = new Map();
  for (const r of A.exf[fn].missing_refs) {
    if (r.pair_geometry.classification !== 'zero-area-face') continue;
    const [a, b] = r.missing_pair;
    for (const f of [a, b]) if (zset.has(f)) facePairCount.set(f, (facePairCount.get(f) || 0) + 1);
  }
  for (const x of faceInfo) {
    x.exf_face_stats = (perFaceExf.get(x.face) || { constraints_total: 0, constraints_missing_pair: 0 });
    x.zero_area_pair_ref_count_in_missing_refs = facePairCount.get(x.face) || 0;
    x.exf_involved_in_missing_pair_face = zset.has(x.face);
  }
  const tinyFaces = [];
  for (let f = 0; f < c.FV.length; f++) { const a = areaAbs(c.facePoly(f)); if (a > 1e-12 && a <= 1e-10 * bboxArea) tinyFaces.push({ face: f, area: a, rel_bbox: a / bboxArea }); }
  const out = {
    phase: 'M6-59-B/B3', generated_at_utc: new Date().toISOString(), file: fn,
    bbox_area: bboxArea,
    zero_area_face_count: faceInfo.length,
    zero_area_faces: faceInfo,
    tiny_positive_faces: tinyFaces.slice(0, 200), tiny_positive_count: tinyFaces.length,
    zero_area_pairs_global: { total_unique: zeroPairsTotal, by_file: zeroPairsByFile, moosers_unique: zeroPairsInMoosers },
    zero_area_union_with_other_categories: {
      self_intersecting_faces_total: c.FV.map((_, f) => selfIntersections(c.facePoly(f)).length ? f : -1).filter((f) => f >= 0).length,
      faces_with_repeated_vertex_ids: c.FV.map((F, f) => new Set(F).size < F.length ? f : -1).filter((f) => f >= 0).length,
      zero_area_and_self_intersecting: faceInfo.filter((x) => x.degeneracy_flags.self_intersecting).length,
      zero_area_and_zero_unfolded_area: faceInfo.filter((x) => x.degeneracy_flags.zero_area_unfolded).length,
      zero_area_and_collinear_vertices: faceInfo.filter((x) => x.degeneracy_flags.collinear_vertices).length
    },
    exf_involvement: { constraints_total: exfRefTotal, constraints_missing_pair: exfRefMissing },
    exe_involvement: { constraints_total: exeRefTotal, constraints_missing_pair: exeRefMissing, non_unique_quadruples: nonUniqueQuad },
    note: 'zero-area faces are not deleted; no threshold filtering applied'
  };
  writeJson('moosers-zero-area-audit.json', out);
  console.error('B3 done zeroFaces=' + out.zero_area_face_count);
}

// ============================================================
// B4: ExF semantic audit by constraint type (all 33 ok cases)
// ============================================================
function runB4() {
  const A = readA();
  const okFiles = A.summary.stage_file_lists.ok;
  const out = {
    phase: 'M6-59-B/B4', generated_at_utc: new Date().toISOString(),
    files: okFiles.length,
    definitions: { eps_list: EPS_LIST, classes: 'per-edge-face exclusive priority: proper-crossing > boundary-contact(endpoint or collinear) > strict-inside > no-intersection', note: 'ExF only emits constraint types 1 (taco-tortilla) and 2 (tortilla-tortilla); ExE emits types 0/1/2; transitivity(3) is dynamic from FC/CF cell triple.' },
    exf_by_type: {}, exe_by_type: {}, transitivity: {},
    per_case_summary: {}
  };
  const exfAgg = {};
  for (const eps of EPS_LIST) exfAgg[String(eps)] = {};
  const exeAgg = { total: 0, by_type: { 0: 0, 1: 0, 2: 0 }, missing_pair_refs: 0, non_unique_quads: 0, edge_pair_sin_angle: { max_sin: 0, count_nonparallel: 0 } };
  const transAgg = { variables: 0, raw_triples: 0, variables_with_triples: 0, cc_reduction_note: 'not computed in B4; raw FC∩CF triples' };
  for (const fn of okFiles) {
    const c = loadCase(fn);
    // ExF by type
    const ExF = c.EF.map(() => new Set());
    for (let i = 0; i < c.SC.length; i++) {
      const C = c.SC[i]; if (C.length !== 2) continue;
      const [c1, c2] = C; const F1 = new Set(c.CF[c1]); const F = [];
      for (const fi of c.CF[c2]) if (F1.has(fi)) F.push(fi);
      for (const ei of c.SE[i]) for (const fi of F) ExF[ei].add(fi);
    }
    const caseExf = {};
    for (const eps of EPS_LIST) caseExf[String(eps)] = { 1: { proper: 0, boundary: 0, strict: 0, none: 0, collinear: 0, endpoint: 0 }, 2: { proper: 0, boundary: 0, strict: 0, none: 0, collinear: 0, endpoint: 0 } };
    for (let e = 0; e < ExF.length; e++) {
      if (c.EF[e].length !== 2) continue;
      const [f1, f2] = c.EF[e];
      for (const f3 of ExF[e]) {
        if (f1 === f3 || f2 === f3) continue;
        const type = c.BI.has(M.encode_order_pair([f1, f2])) ? 1 : 2;
        const p1 = c.Vf[c.EV[e][0]], p2 = c.Vf[c.EV[e][1]];
        const p3 = c.facePoly(f3);
        for (const eps of EPS_LIST) {
          const g = segmentFaceClassify([p1, p2], p3, eps);
          const cls = g.proper_crossings > 0 ? 'proper' : ((g.endpoint_touches > 0 || g.collinear_overlaps > 0) ? 'boundary' : (g.strict_endpoints_inside > 0 ? 'strict' : 'none'));
          const dst = caseExf[String(eps)][type];
          dst[cls]++;
          if (g.collinear_overlaps > 0) dst.collinear++;
          if (g.endpoint_touches > 0) dst.endpoint++;
        }
      }
    }
    // ExE by type
    const ExE = c.EF.map(() => new Set());
    for (const edges of c.SE) for (let j = 0; j < edges.length; j++) for (let k = j + 1; k < edges.length; k++) {
      const a = Math.min(edges[j], edges[k]), b = Math.max(edges[j], edges[k]); ExE[a].add(b);
    }
    const caseExe = { 0: 0, 1: 0, 2: 0, missing_pair_refs: 0, non_unique_quads: 0 };
    for (let e1 = 0; e1 < ExE.length; e1++) {
      for (const e2 of ExE[e1]) {
        if (c.EF[e1].length !== 2 || c.EF[e2].length !== 2) continue;
        const [f1, f2] = c.EF[e1], [f3, f4] = c.EF[e2];
        if (new Set([f1, f2, f3, f4]).size < 4) caseExe.non_unique_quads++;
        // edge-edge angle (should be collinear overlap since share segment)
        const a1 = c.Vf[c.EV[e1][0]], b1 = c.Vf[c.EV[e1][1]], a2 = c.Vf[c.EV[e2][0]], b2 = c.Vf[c.EV[e2][1]];
        const LA = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]), LB = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]);
        const sinA = LA > 0 && LB > 0 ? Math.abs((b1[0] - a1[0]) * (b2[1] - a2[1]) - (b1[1] - a1[1]) * (b2[0] - a2[0])) / (LA * LB) : 0;
        if (sinA > exeAgg.edge_pair_sin_angle.max_sin) exeAgg.edge_pair_sin_angle.max_sin = sinA;
        if (sinA > 1e-3) exeAgg.edge_pair_sin_angle.count_nonparallel++;
        const f1f2 = c.BI.has(M.encode_order_pair([f1, f2])) ? 1 : 0;
        const f1f3 = c.BI.has(M.encode_order_pair([f1, f3])) ? 1 : 0;
        const f1f4 = c.BI.has(M.encode_order_pair([f1, f4])) ? 1 : 0;
        const choice = (f1f2 << 2) | (f1f3 << 1) | f1f4;
        if (choice === 4) continue;
        let type = null, F = null;
        switch (choice) {
          case 0: type = 1; F = [f3, f4, f2]; break;
          case 1: type = 2; F = [f1, f2, f4, f3]; break;
          case 2: type = 2; F = [f1, f2, f3, f4]; break;
          case 3: type = 1; F = [f3, f4, f1]; break;
          case 5: type = 1; F = [f1, f2, f4]; break;
          case 6: type = 1; F = [f1, f2, f3]; break;
          case 7: type = 0; F = [f1, f2, f3, f4]; break;
        }
        if (type === null) continue;
        caseExe[type]++;
        const pairs = require(path.join(REPO, 'src/solver/defox/constraints.js')).CON.type_F_2_pairs(type, F);
        if (pairs.some(([a, b]) => !c.BI.has(M.encode_order_pair([a, b])))) caseExe.missing_pair_refs++;
      }
    }
    // transitivity raw triple counts
    let triples = 0, varsWith = 0;
    for (const key of c.BF) {
      const [a, b] = M.decode(key);
      const shared = c.FC[a].filter((ci) => c.FC[b].includes(ci));
      if (!shared.length) continue;
      const T = new Set();
      for (const ci of shared) for (const f3 of c.CF[ci]) { if (f3 !== a && f3 !== b) T.add(f3); }
      if (T.size > 0) { triples += T.size; varsWith++; }
    }
    transAgg.variables += c.BF.length;
    transAgg.raw_triples += triples;
    transAgg.variables_with_triples += varsWith;
    // accumulate
    for (const eps of EPS_LIST) {
      const E = exfAgg[String(eps)];
      for (const type of [1, 2]) {
        if (!E[type]) E[type] = { proper: 0, boundary: 0, strict: 0, none: 0, collinear: 0, endpoint: 0 };
        const d = caseExf[String(eps)][type];
        for (const k of Object.keys(E[type])) E[type][k] += d[k];
      }
    }
    for (const t of [0, 1, 2]) exeAgg.by_type[t] += caseExe[t];
    exeAgg.total += caseExe[0] + caseExe[1] + caseExe[2];
    exeAgg.missing_pair_refs += caseExe.missing_pair_refs;
    exeAgg.non_unique_quads += caseExe.non_unique_quads;
    out.per_case_summary[fn] = { exf_by_type_eps1e_3: caseExf['0.001'], exe_by_type: caseExe, transitivity_raw_triples: triples };
    console.error('B4 ' + fn + ' exfType1=' + caseExf['0.001'][1].proper + '+' + caseExf['0.001'][1].boundary + '+' + caseExf['0.001'][1].strict + '+' + caseExf['0.001'][1].none);
  }
  out.exf_by_type = exfAgg;
  out.exe_by_type = exeAgg;
  out.transitivity = transAgg;
  writeJson('exf-semantic-audit.json', out);
  console.error('B4 done');
}

// ============================================================
// B5: CF/BF/BFS comparison (FTpoly7, Curved_shell14, miyamotoTower)
// ============================================================
function runB5() {
  const targets = ['Tessellations_FTpoly7.fold', 'Curved_shell14.fold', 'Kirigami_miyamotoTower.fold'];
  const out = { phase: 'M6-59-B/B5', generated_at_utc: new Date().toISOString(), cases: {} };
  for (const fn of targets) {
    const c = loadCase(fn);
    const cells = c.CP.length;
    // alt BFS seeds
    let seedArea = 0, bestA = -1;
    for (let ci = 0; ci < cells; ci++) { const ar = areaAbs(c.CP[ci].map((pi) => c.P[pi])); if (ar > bestA) { bestA = ar; seedArea = ci; } }
    let seedCard = 0, bestC = -1;
    for (let ci = 0; ci < cells; ci++) if (c.CF[ci].length > bestC) { bestC = c.CF[ci].length; seedCard = ci; }
    const bfs0 = bfsBF(c, 0, false).BF;
    const bfsCard = bfsBF(c, seedCard === 0 && cells > 1 ? 1 : seedCard, false).BF;
    const bfsArea = bfsBF(c, seedArea === 0 && cells > 1 ? 1 : seedArea, false).BF;
    const setOf = (a) => new Set(a);
    const S0 = setOf(bfs0), SCard = setOf(bfsCard), SArea = setOf(bfsArea), SC2 = c.setCellBF, SBase = c.setBF;
    // union candidate pairs = CF_2_BF ∪ BF
    const cand = new Map();
    for (const k of c.BF_cell) cand.set(k, { in_CF2: true });
    for (const k of c.BF) if (!cand.has(k)) cand.set(k, { in_CF2: false });
    // evaluate geometry for each candidate pair (only if counts manageable)
    let geomEval = [];
    for (const [key, meta] of cand.entries()) {
      const [a, b] = M.decode(key);
      if (a === b) continue;
      let geom;
      try { geom = robustOverlap(c.facePoly(a), c.facePoly(b)); } catch (e) { geom = { classification: 'error', ratio: null }; }
      geomEval.push({ pair: [a, b], in_BF_BFS: SBase.has(key), in_CF_2_BF: SC2.has(key), in_bfs_card: SCard.has(key), in_bfs_area: SArea.has(key), ratio: geom.ratio, classification: geom.classification, method: geom.method, inter_area: geom.intersection_area });
    }
    const onlyCF2 = geomEval.filter((x) => x.in_CF_2_BF && !x.in_BF_BFS);
    const onlyBF = geomEval.filter((x) => !x.in_CF_2_BF && x.in_BF_BFS);
    const trueGeom = geomEval.filter((x) => x.classification === 'true-overlap-candidate');
    const missingTrue = trueGeom.filter((x) => !x.in_BF_BFS);
    const falsePosBF = geomEval.filter((x) => x.in_BF_BFS && x.classification !== 'true-overlap-candidate');
    // per-pair trace for diff pairs
    const diffTrace = [];
    for (const x of [...onlyCF2, ...onlyBF].slice(0, 200)) {
      const key = M.encode_order_pair(x.pair);
      let trace = null;
      try { trace = tracePairMiss(c, x.pair[0], x.pair[1]); } catch (e) { trace = { error: String(e && e.message || e) }; }
      diffTrace.push({ pair: x.pair, in_BF_BFS: x.in_BF_BFS, in_CF_2_BF: x.in_CF_2_BF, ratio: x.ratio, geometry_classification: x.classification, bfs_miss_trace: trace });
    }
    out.cases[fn] = {
      counts: {
        cells, faces: c.FV.length,
        BF_BFS_start0: bfs0.length, BF_CF_2_BF: c.BF_cell.length,
        BF_bfs_seed_card: bfsCard.length, BF_bfs_seed_area: bfsArea.length,
        seed_card: seedCard, seed_area: seedArea,
        only_CF2_not_BFS: onlyCF2.length, only_BFS_not_CF2: onlyBF.length,
        bfs_start0_vs_seed_card_diff: (() => { let n = 0; for (const k of new Set([...bfs0, ...bfsCard])) if (S0.has(k) !== SCard.has(k)) n++; return n; })(),
        bfs_start0_vs_seed_area_diff: (() => { let n = 0; for (const k of new Set([...bfs0, ...bfsArea])) if (S0.has(k) !== SArea.has(k)) n++; return n; })(),
        geometry_evaluated_candidates: geomEval.length,
        true_geometry_pairs_among_candidates: trueGeom.length,
        true_geometry_pairs_missing_from_BF_BFS: missingTrue.length,
        BF_pairs_not_true_geometry: falsePosBF.length,
        only_CF2_geometry_classes: (() => { const m = {}; for (const x of onlyCF2) m[x.classification] = (m[x.classification] || 0) + 1; return m; })(),
        BF_geometry_classes: (() => { const m = {}; for (const x of geomEval.filter((y) => y.in_BF_BFS)) m[x.classification] = (m[x.classification] || 0) + 1; return m; })()
      },
      only_CF2_not_BFS: onlyCF2.slice(0, 200),
      only_BFS_not_CF2: onlyBF.slice(0, 200),
      bfs_seed_diffs: {
        start0_vs_seed_card_only_start0: (() => { const out = []; for (const k of S0) if (!SCard.has(k)) out.push(M.decode(k)); return out.slice(0, 200); })(),
        start0_vs_seed_card_only_seed_card: (() => { const out = []; for (const k of SCard) if (!S0.has(k)) out.push(M.decode(k)); return out.slice(0, 200); })(),
        start0_vs_seed_area_only_start0: (() => { const out = []; for (const k of S0) if (!SArea.has(k)) out.push(M.decode(k)); return out.slice(0, 200); })(),
        start0_vs_seed_area_only_seed_area: (() => { const out = []; for (const k of SArea) if (!S0.has(k)) out.push(M.decode(k)); return out.slice(0, 200); })()
      },
      true_geometry_pairs_missing_from_BF_BFS: missingTrue.slice(0, 200),
      BF_pairs_not_true_geometry_sample: falsePosBF.slice(0, 100),
      diff_pair_traces: diffTrace
    };
  }
  writeJson('bf-cf-bfs-comparison.json', out);
  console.error('B5 done');
}

// ---------------- dispatch ----------------
const runAll = !SECTION;
if (runAll || SECTION === 'B1') runB1();
if (runAll || SECTION === 'B2') runB2();
if (runAll || SECTION === 'B3') runB3();
if (runAll || SECTION === 'B4') runB4();
if (runAll || SECTION === 'B5') runB5();
console.log('M6-59-B done section=' + (SECTION || 'ALL'));
