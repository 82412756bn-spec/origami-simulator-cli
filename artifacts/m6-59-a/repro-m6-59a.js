'use strict';
/**
 * M6-59-A — 84-case folded-state geometry degeneracy & CF/ExF consistency census (read-only)
 *
 * Pipeline = M6-58-B (rebuild path):
 *   normalizeFaces -> rebuildFaces -> IO import
 *   -> EF_sanitized (drop undefined/null: M6-57 A1 equivalent)
 *   -> V_FV_EV_EA_2_Vf_Ff -> L_2_V_EV_EL -> V_EV_2_VV_FV -> EV_FV_2_EF_FE
 *   -> EF_FV_P_SP_SE_CP_SC_2_CF_FC -> EF_SP_SE_CP_CF_2_BF / CF_2_BF
 *
 * Outputs (artifacts/m6-59-a/):
 *   corpus-summary.json, per-case-metrics.json, degenerate-cases.json,
 *   cf-duality-violations.json, exf-geometry-audit.json
 *
 * Optional argv filter for testing: node repro-m6-59a.js --only=<substr>
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = '/home/rayna/文档/origami-simulator-cli';
const OUT_DIR = path.join(REPO, 'artifacts/m6-59-a');
const CORPUS = '/tmp/fix84';
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').split('=')[1] || null;
const WRITE = !process.argv.includes('--dry');

const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces.js'));
const { rebuildFaces } = require(path.join(REPO, 'src/utils/rebuild-faces.js'));
const IO = require(path.join(REPO, 'src/solver/defox/io.js')).IO;
const X = require(path.join(REPO, 'src/solver/defox/conversion.js')).X;
const M = require(path.join(REPO, 'src/solver/defox/math.js')).M;

const EPS_LIST = [1e-4, 1e-3, 1e-2, 1e-1];
const ANG_EPS_LIST = [1e-4, 1e-3, 1e-2, 1e-1]; // sin(angle) thresholds for near-collinear at vertices
const TRUE_REL = 1e-4;
const DEG_REL = 1e-5;
const SLIVER_REL_THRESHOLDS = [1e-4, 1e-5, 1e-6, 1e-7]; // cell area / bbox area

if (WRITE) fs.mkdirSync(OUT_DIR, { recursive: true });

// ---------------- geometry helpers ----------------
const signedArea = (poly) => {
  let a = 0;
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
};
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
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L2 = dx * dx + dy * dy;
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
const polyBoundaryDistance = (p, poly) => {
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) d = Math.min(d, pointSegDistT(p, poly[i], poly[(i + 1) % poly.length]).d);
  return d;
};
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
    if (orient(a, b, c) * orient(a, b, d) < -1e-12 && orient(c, d, a) * orient(c, d, b) < -1e-12) {
      hits.push([i, j]);
      if (hits.length >= maxReport) return hits;
    }
  }
  return hits;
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
// edge (single segment) vs face polygon classification, per eps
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

const sampleOverlapRatio = (A, B, N = 64) => {
  const ax0 = Math.min(...A.map((p) => p[0])), ax1 = Math.max(...A.map((p) => p[0]));
  const ay0 = Math.min(...A.map((p) => p[1])), ay1 = Math.max(...A.map((p) => p[1]));
  const bx0 = Math.min(...B.map((p) => p[0])), bx1 = Math.max(...B.map((p) => p[0]));
  const by0 = Math.min(...B.map((p) => p[1])), by1 = Math.max(...B.map((p) => p[1]));
  const x0 = Math.max(ax0, bx0), x1 = Math.min(ax1, bx1), y0 = Math.max(ay0, by0), y1 = Math.min(ay1, by1);
  if (!(x1 > x0) || !(y1 > y0)) return 0;
  let hit = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const p = [x0 + (i + 0.5) * (x1 - x0) / N, y0 + (j + 0.5) * (y1 - y0) / N];
    if (pointInPoly(p, A) && pointInPoly(p, B)) hit++;
  }
  const interArea = hit / (N * N) * (x1 - x0) * (y1 - y0);
  return interArea / Math.min(areaAbs(A), areaAbs(B));
};

// ---------------- process one case ----------------
function processCase(fn) {
  const t0 = Date.now();
  const rec = { file: fn, stage: 'init' };
  let d0;
  try {
    d0 = JSON.parse(fs.readFileSync(path.join(CORPUS, fn), 'utf8'));
  } catch (e) { rec.stage = 'read-error'; rec.err = String(e && e.message || e); return { rec: rec, deep: null }; }
  rec.input_sha256 = crypto.createHash('sha256').update(fs.readFileSync(path.join(CORPUS, fn))).digest('hex');
  rec.input = { V: (d0.vertices_coords || []).length, E: (d0.edges_vertices || []).length, F: (d0.faces_vertices || []).length };

  // direct path stage (for funnel context; stop before heavy planarize for vf-undefined)
  const attemptStage = (foldData, stopAfterPlanarize) => {
    const res = IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE(JSON.stringify(foldData), 'fold', true);
    if (!res || res[0] === undefined) return { stage: 'import-fail' };
    const [V, VV, EV, EA, EFraw, FV, FE] = res;
    if (!FV || FV.length === 0) return { stage: 'no-faces' };
    const EF = EFraw.map((e) => (e || []).filter((x) => x !== undefined && x != null));
    const [Vf, Ff] = X.V_FV_EV_EA_2_Vf_Ff(V, FV, EV, EA);
    const undef = Vf.filter((p) => p === undefined).length;
    if (undef > 0) return { stage: 'vf-undefined', undef };
    const L = EV.map((p) => M.expand(p, Vf));
    const [P, SP, SE, eps_i] = X.L_2_V_EV_EL(L);
    if (P.length === 0) return { stage: 'precision-fail' };
    if (stopAfterPlanarize) return { stage: 'ok-through-planarize' };
    const [, CP] = X.V_EV_2_VV_FV(P, SP);
    const [SC] = X.EV_FV_2_EF_FE(SP, CP);
    return { stage: 'ok', FV: FV.length, P: P.length, SP: SP.length, cells: CP.length, eps_i };
  };

  let nf;
  try { nf = normalizeFaces(d0); } catch (e) { rec.stage = 'normalize-error'; rec.err = String(e && e.message || e); return { rec: rec, deep: null }; }
  rec.normalize_changed = nf.changed;
  let direct;
  try { direct = attemptStage(nf.foldData, false); } catch (e) { direct = { stage: 'error', err: String(e && e.message || e).slice(0, 160) }; }
  rec.direct_stage = direct.stage; if (direct.undef !== undefined) rec.direct_vf_undef = direct.undef;
  if (direct.err) rec.direct_err = direct.err;

  let rb;
  try { rb = rebuildFaces(nf.foldData); } catch (e) { rec.stage = 'rebuild-error'; rec.err = String(e && e.message || e); return { rec: rec, deep: null }; }
  rec.rebuilt = { V: (rb.vertices_coords || []).length, E: (rb.edges_vertices || []).length, F: (rb.faces_vertices || []).length };

  // rebuild path — full pipeline
  let res;
  try { res = IO.doc_type_side_2_V_VV_EV_EA_EF_FV_FE(JSON.stringify(rb), 'fold', true); }
  catch (e) { rec.stage = 'import-error'; rec.err = String(e && e.message || e).slice(0, 200); rec.ms = Date.now() - t0; return { rec: rec, deep: null }; }
  if (!res || res[0] === undefined) { rec.stage = 'import-fail'; rec.ms = Date.now() - t0; return { rec: rec, deep: null }; }
  let [V, VV, EV, EA, EFraw, FV, FE] = res;
  if (!FV || FV.length === 0) { rec.stage = 'no-faces'; rec.ms = Date.now() - t0; return { rec: rec, deep: null }; }
  rec.IO = { V: V.length, EV: EV.length, FV: FV.length };
  const EF = EFraw.map((e) => (e || []).filter((x) => x !== undefined && x != null));
  rec.EF_len_raw = EFraw.reduce((a, e) => { const k = e.length; a[k] = (a[k] || 0) + 1; return a; }, {});
  rec.EF_len_sanitized = EF.reduce((a, e) => { const k = e.length; a[k] = (a[k] || 0) + 1; return a; }, {});

  const [Vf, Ff] = X.V_FV_EV_EA_2_Vf_Ff(V, FV, EV, EA);
  const undef = Vf.filter((p) => p === undefined).length;
  rec.Vf_undef = undef;
  if (undef > 0) { rec.stage = 'vf-undefined'; rec.ms = Date.now() - t0; return { rec: rec, deep: null }; }

  const L = EV.map((p) => M.expand(p, Vf));
  const minLineLen = M.min_line_length(L);
  let P, SP, SE, eps_i;
  try { [P, SP, SE, eps_i] = X.L_2_V_EV_EL(L); } catch (e) { rec.stage = 'planarize-error'; rec.err = String(e && e.message || e).slice(0, 200); rec.ms = Date.now() - t0; return { rec: rec, deep: null }; }
  if (P.length === 0) { rec.stage = 'precision-fail'; rec.ms = Date.now() - t0; return { rec: rec, deep: null }; }
  rec.geo = { P: P.length, SP: SP.length, SE: SE.length, eps_i, min_line_length: minLineLen, eps: minLineLen / Math.pow(2, eps_i) };

  let CP, SC;
  try {
    [, CP] = X.V_EV_2_VV_FV(P, SP);
    [SC] = X.EV_FV_2_EF_FE(SP, CP);
  } catch (e) { rec.stage = 'cell-topology-error'; rec.err = String(e && e.message || e).slice(0, 200); rec.ms = Date.now() - t0; return { rec: rec, deep: null }; }
  rec.geo.cells = CP.length;

  let CF, FC;
  try {
    [CF, FC] = X.EF_FV_P_SP_SE_CP_SC_2_CF_FC(EF, FV, P, SP, SE, CP, SC);
  } catch (e) { rec.stage = 'cf-error'; rec.err = String(e && e.message || e).slice(0, 200); rec.ms = Date.now() - t0; return { rec: rec, deep: null }; }
  rec.geo.CF_max_card = CF.reduce((m, F) => Math.max(m, F.length), 0);

  let BF = [], BF_cell = [];
  try { BF = X.EF_SP_SE_CP_CF_2_BF(EF, SP, SE, CP, CF); } catch (e) { rec.BF_error = String(e && e.message || e).slice(0, 160); }
  try { BF_cell = X.CF_2_BF(CF); } catch (e) { rec.BF_cell_error = String(e && e.message || e).slice(0, 160); }
  const BI = new Map(); for (const [i, k] of BF.entries()) BI.set(k, i);

  // ---- scale ----
  let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
  for (const p of P) { if (p[0] < xmin) xmin = p[0]; if (p[0] > xmax) xmax = p[0]; if (p[1] < ymin) ymin = p[1]; if (p[1] > ymax) ymax = p[1]; }
  const scale = Math.hypot(xmax - xmin, ymax - ymin);
  const bboxArea = (xmax - xmin) * (ymax - ymin);
  rec.scale = scale; rec.bbox_area = bboxArea;

  // ---- face geometry (Vf polygons) ----
  const polyOf = (f) => FV[f].map((v) => Vf[v]);
  const facePoly = FV.map((F) => F.map((v) => Vf[v]));
  const faceArea = facePoly.map((p) => areaAbs(p));
  const faceConvex = facePoly.map((p) => isConvex(p));
  const selfIntFaces = [];
  for (let f = 0; f < FV.length; f++) {
    const hits = selfIntersections(facePoly[f]);
    if (hits.length > 0) {
      selfIntFaces.push({
        face: f,
        crossings: hits.map(([i, j]) => ({
          edgeA: [FV[f][i], FV[f][(i + 1) % FV[f].length]],
          edgeB: [FV[f][j], FV[f][(j + 1) % FV[f].length]]
        }))
      });
    }
  }
  rec.self_intersections = { count: selfIntFaces.length, faces: selfIntFaces.map((x) => x.face) };
  rec.zero_area_faces = faceArea.filter((a) => a <= 1e-12).length;
  rec.tiny_faces_rel_bbox_1e_10 = faceArea.filter((a) => bboxArea > 0 && a <= 1e-10 * bboxArea).length;

  // ---- cell areas / sliver ----
  const cellPoly = CF.map((_, c) => CP[c].map((pi) => P[pi]));
  const cellArea = cellPoly.map((p) => areaAbs(p));
  const cellAreaSorted = cellArea.slice().sort((a, b) => a - b);
  const medianCellArea = cellAreaSorted.length ? cellAreaSorted[Math.floor(cellAreaSorted.length / 2)] : 0;
  const sliverCounts = {};
  const SLIVER_LABELS = { '1e_4': 1e-4, '1e_5': 1e-5, '1e_6': 1e-6, '1e_7': 1e-7 };
  for (const [lab, th] of Object.entries(SLIVER_LABELS)) {
    sliverCounts['rel_bbox_' + lab] = cellArea.filter((a) => a > 0 && a / bboxArea < th).length;
  }
  sliverCounts['rel_median_1e_3'] = cellArea.filter((a) => medianCellArea > 0 && a / medianCellArea < 1e-3).length;
  const sliverList = [];
  for (let c = 0; c < cellArea.length; c++) {
    if (cellArea[c] > 0 && cellArea[c] / bboxArea < 1e-5) sliverList.push({ cell: c, area: cellArea[c], rel_bbox: cellArea[c] / bboxArea, CF: CF[c] });
  }
  const q = (arr, p) => arr.length ? arr[Math.min(arr.length - 1, Math.floor(p * (arr.length - 1)))] : 0;
  const relSorted = cellAreaSorted.map((a) => bboxArea > 0 ? a / bboxArea : 0);
  rec.sliver = {
    definition: 'cell area / bbox area < threshold (counts at 1e-4..1e-7); list stores rel_bbox<1e-5 (cap 300)',
    counts: sliverCounts,
    min_area: cellAreaSorted[0] || 0,
    median_area: medianCellArea,
    max_area: cellAreaSorted[cellAreaSorted.length - 1] || 0,
    rel_bbox_quantiles: { min: q(relSorted, 0), p01: q(relSorted, 0.01), p05: q(relSorted, 0.05), p50: q(relSorted, 0.5), p95: q(relSorted, 0.95), max: q(relSorted, 1) },
    list_count: sliverList.length,
    list: sliverList.slice(0, 300)
  };
  rec.zero_area_cells = cellArea.filter((a) => a <= 1e-15).length;

  // ---- near-collinear at vertices + endpoint contacts ----
  const vSeg = new Map();
  for (let s = 0; s < SP.length; s++) {
    for (const v of SP[s]) { if (!vSeg.has(v)) vSeg.set(v, []); vSeg.get(v).push(s); }
  }
  const nearCollinearCounts = {}; for (const t of ANG_EPS_LIST) nearCollinearCounts['sin_' + t] = 0;
  const nearCollinearExamples = [];
  for (const [v, segs] of vSeg.entries()) {
    if (segs.length < 2) continue;
    const p = P[v];
    const dirs = segs.map((s) => {
      const [a, b] = SP[s]; const o = (a === v) ? b : a;
      const dx = P[o][0] - p[0], dy = P[o][1] - p[1]; const l = Math.hypot(dx, dy) || 1;
      return [dx / l, dy / l, s];
    });
    for (let i = 0; i < dirs.length; i++) for (let j = i + 1; j < dirs.length; j++) {
      const sin = Math.abs(dirs[i][0] * dirs[j][1] - dirs[i][1] * dirs[j][0]);
      for (const t of ANG_EPS_LIST) if (sin <= t) nearCollinearCounts['sin_' + t]++;
      if (sin <= 1e-3 && nearCollinearExamples.length < 20) nearCollinearExamples.push({ vertex: v, segA: dirs[i][2], segB: dirs[j][2], sin });
    }
  }
  // endpoint contacts: vertex vs non-incident segment within eps; grid-bucketed vertex lookup
  const endpointCounts = {}; for (const t of EPS_LIST) endpointCounts[String(t)] = 0;
  let skippedSegGrid = 0;
  {
    const emax = Math.max(...EPS_LIST);
    const gcell = Math.max(emax * 4, scale / 128);
    const vgrid = new Map();
    const gk = (x, y) => Math.floor(x / gcell) + ':' + Math.floor(y / gcell);
    for (let v = 0; v < P.length; v++) {
      const k = gk(P[v][0], P[v][1]);
      if (!vgrid.has(k)) vgrid.set(k, []); vgrid.get(k).push(v);
    }
    for (let s = 0; s < SP.length; s++) {
      const [ia, ib] = SP[s]; const A = P[ia], B = P[ib];
      const dx = B[0] - A[0], dy = B[1] - A[1]; const len = Math.hypot(dx, dy);
      if (len === 0) continue;
      const steps = Math.max(1, Math.ceil(len / (gcell * 0.5)));
      if (steps > 2048) { skippedSegGrid++; continue; }
      const visited = new Set();
      for (let q = 0; q <= steps; q++) {
        const t = q / steps;
        const x = A[0] + dx * t, y = A[1] + dy * t;
        const gx = Math.floor(x / gcell), gy = Math.floor(y / gcell);
        for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) visited.add((gx + ox) + ':' + (gy + oy));
      }
      for (const cellKey of visited) {
        const arr = vgrid.get(cellKey); if (!arr) continue;
        for (const v of arr) {
          if (v === ia || v === ib) continue;
          const { d, t } = pointSegDistT(P[v], A, B);
          if (t <= 0 || t >= 1) continue; // projection interior only
          for (const th of EPS_LIST) if (d <= th) endpointCounts[String(th)]++;
        }
      }
    }
  }
  rec.near_collinear = { definition: 'pairs of SP segments sharing a vertex with sin(angle) <= threshold', counts: nearCollinearCounts, examples: nearCollinearExamples };
  rec.endpoint_contacts = { definition: 'vertex (not endpoint) with projection strictly inside a segment and distance <= eps', counts: endpointCounts, skipped_long_segments: skippedSegGrid };

  // ---- CF duality ----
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
    if (!same) {
      const facesInv = [...new Set([...diff, ...sf])];
      const segLen = Math.hypot(P[SP[s][0]][0] - P[SP[s][1]][0], P[SP[s][1]][1] - P[SP[s][0]][1]);
      const selfIntSet = new Set(selfIntFaces.map((x) => x.face));
      dualViolations.push({
        seg: s, SP: SP[s], SE: SE[s], SC: [c1, c2],
        CF_XOR_diff: [...diff].sort((a, b) => a - b), SF_map: [...sf].sort((a, b) => a - b),
        seg_len: segLen,
        cell_area_c1: cellArea[c1], cell_area_c2: cellArea[c2],
        cell_rel_median_c1: medianCellArea > 0 ? cellArea[c1] / medianCellArea : null,
        cell_rel_median_c2: medianCellArea > 0 ? cellArea[c2] / medianCellArea : null,
        involves_self_intersect_face: facesInv.some((f) => selfIntSet.has(f)),
        faces_involved: facesInv
      });
    }
  }
  rec.cf_duality = {
    dual_segments: dualTotal,
    violations: dualViolations.length,
    violation_faces: [...new Set(dualViolations.flatMap((v) => [...v.CF_XOR_diff, ...v.SF_map]))].sort((a, b) => a - b).length,
    sample: dualViolations.slice(0, 20)
  };

  // ---- BFS path dependence (fixed alternate seed = cell with max area; tie -> smallest id) ----
  let seedArea = 0, bestA = -1;
  for (let c = 0; c < cellArea.length; c++) if (cellArea[c] > bestA) { bestA = cellArea[c]; seedArea = c; }
  if (seedArea === 0 && cellArea.length > 1) seedArea = 1;
  let seedCard = 0, bestC = -1;
  for (let c = 0; c < CF.length; c++) if (CF[c].length > bestC) { bestC = CF[c].length; seedCard = c; }
  if (seedCard === 0 && CF.length > 1) seedCard = 1;
  const bfsFrom = (startCell) => {
    const out = new Array(CP.length);
    const seen = new Set([startCell]); const Q = [startCell];
    out[startCell] = CF[startCell].slice();
    let k = 0;
    while (k < Q.length) {
      const ci = Q[k++]; const C = CP[ci]; let v1 = C[C.length - 1];
      for (const v2 of C) {
        const cj = scMap.get(M.encode([v1, v2]));
        if (cj !== undefined && !seen.has(cj)) {
          seen.add(cj); Q.push(cj);
          const set = new Set(out[ci]);
          for (const f of (sfMap.get(M.encode_order_pair([v1, v2])) || [])) { if (set.has(f)) set.delete(f); else set.add(f); }
          out[cj] = Array.from(set).sort((a, b) => a - b);
        }
        v1 = v2;
      }
    }
    return out;
  };
  const seedsToTry = [seedCard];
  if (seedArea !== seedCard) seedsToTry.push(seedArea);
  const seedResults = [];
  let cellsDiff = 0, cellsCompared = 0;
  for (const rulePair of [['max_face_card', seedCard], ['max_area', seedArea]]) {
    if (seedResults.some((x) => x.seed === rulePair[1])) continue;
    let altCF = null; try { altCF = bfsFrom(rulePair[1]); } catch (e) { altCF = null; }
    let diff = 0, compared = 0;
    if (altCF) {
      for (let c = 0; c < CF.length; c++) {
        if (!altCF[c]) continue;
        compared++;
        const A = new Set(CF[c]), B = new Set(altCF[c]);
        let same = A.size === B.size; if (same) for (const f of A) if (!B.has(f)) same = false;
        if (!same) diff++;
      }
    }
    seedResults.push({ rule: rulePair[0], seed: rulePair[1], cells_compared: compared, cells_changed: diff, ratio: compared ? diff / compared : null });
    if (compared > cellsCompared) cellsCompared = compared;
    if (diff > cellsDiff) cellsDiff = diff;
  }
  rec.bfs_path_dependence = {
    seed_rule: 'alternative BFS starts: (a) cell with max CF cardinality, (b) cell with max polygon area (tie -> smallest id); baseline = cell 0',
    seeds: seedResults,
    cells_compared: cellsCompared, cells_changed: cellsDiff, ratio: cellsCompared ? cellsDiff / cellsCompared : null
  };

  // ---- BF vs CF_2_BF ----
  const setBF = new Set(BF), setCellBF = new Set(BF_cell);
  const onlyCell = BF_cell.filter((k) => !setBF.has(k)).map((k) => M.decode(k));
  const onlyB = BF.filter((k) => !setCellBF.has(k)).map((k) => M.decode(k));
  const missed = [];
  for (const [a, b] of onlyCell) {
    if (faceArea[a] === undefined || faceArea[b] === undefined) continue;
    let ratio = null, method = 'convex-clip';
    if (faceConvex[a] && faceConvex[b]) {
      const interPoly = clipConvex(facePoly[a], facePoly[b]);
      const interArea = interPoly.length >= 3 ? areaAbs(interPoly) : 0;
      ratio = interArea / Math.min(faceArea[a], faceArea[b]);
    } else {
      method = 'sampling-64'; ratio = sampleOverlapRatio(facePoly[a], facePoly[b], 64);
    }
    missed.push({ pair: [a, b], ratio_to_min_area: ratio, method, classification: ratio === null ? 'unknown' : (ratio >= TRUE_REL ? 'true-overlap-candidate' : (ratio < DEG_REL ? 'degenerate-contact' : 'ambiguous')) });
  }
  rec.bf_diff = {
    BF_count: BF.length, CF_2_BF_count: BF_cell.length,
    only_in_CF_2_BF_count: onlyCell.length,
    only_in_EF_SP_SE_count: onlyB.length,
    only_in_CF_2_BF_geometry: missed.slice(0, 200),
    any_true_overlap_missed: missed.filter((x) => x.classification === 'true-overlap-candidate').length
  };

  // ---- ExF audit: all constraints geometry + missing pair refs ----
  const ExF = EF.map(() => new Set());
  for (let i = 0; i < SC.length; i++) {
    const C = SC[i]; if (C.length !== 2) continue;
    const [c1, c2] = C; const F1 = new Set(CF[c1]); const F = [];
    for (const fi of CF[c2]) if (F1.has(fi)) F.push(fi);
    for (const ei of SE[i]) for (const fi of F) ExF[ei].add(fi);
  }
  const edgeSegs = new Map();
  for (let si = 0; si < SE.length; si++) {
    for (const ei of SE[si]) {
      if (!edgeSegs.has(ei)) edgeSegs.set(ei, []);
      edgeSegs.get(ei).push(si);
    }
  }
  const exfGeoCache = new Map(); // key e_f3 -> {per_eps, class_by_eps, midpoint_inside_f3, midpoint_boundary_dist}
  const edgeVsFaceGeo = (e, f3) => {
    const key = e + '_' + f3;
    if (exfGeoCache.has(key)) return exfGeoCache.get(key);
    const p1 = Vf[EV[e][0]], p2 = Vf[EV[e][1]];
    const p3 = facePoly[f3];
    const perEps = {}; const cls = {};
    for (const eps of EPS_LIST) {
      const c = segmentFaceClassify([p1, p2], p3, eps);
      perEps[String(eps)] = c;
      cls[String(eps)] = c.proper_crossings > 0 ? 'proper-crossing'
        : ((c.endpoint_touches > 0 || c.collinear_overlaps > 0) ? 'boundary-contact'
          : (c.strict_endpoints_inside > 0 ? 'strict-inside' : 'no-intersection'));
    }
    const mid = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    const g = {
      per_eps: perEps, class_by_eps: cls,
      midpoint_inside_f3: pointInPoly(mid, p3), midpoint_boundary_dist: polyBoundaryDistance(mid, p3),
      edge_endpoints_boundary_distance: [polyBoundaryDistance(p1, p3), polyBoundaryDistance(p2, p3)]
    };
    exfGeoCache.set(key, g);
    return g;
  };
  const pairGeoCache = new Map();
  const pairGeo = (a, b) => {
    const k = a < b ? a + '_' + b : b + '_' + a;
    if (pairGeoCache.has(k)) return pairGeoCache.get(k);
    const minA = Math.min(faceArea[a], faceArea[b]);
    const tinyThr = Math.max(1e-12, 1e-10 * (bboxArea || 0));
    let ratio = null, method = 'convex-clip';
    if (minA <= tinyThr) {
      method = 'n/a'; ratio = null;
    } else if (faceConvex[a] && faceConvex[b]) {
      const ip = clipConvex(facePoly[a], facePoly[b]);
      const ia = ip.length >= 3 ? areaAbs(ip) : 0;
      ratio = ia / minA;
    } else {
      method = 'sampling-128'; ratio = sampleOverlapRatio(facePoly[a], facePoly[b], 128);
    }
    const cls = ratio === null ? 'zero-area-face' : (ratio >= TRUE_REL ? 'true-overlap-candidate' : (ratio < DEG_REL ? 'degenerate-contact' : 'ambiguous'));
    const g = { pair: [a, b], overlap_ratio: ratio, method, classification: cls, area_a: faceArea[a], area_b: faceArea[b], convex_a: faceConvex[a], convex_b: faceConvex[b] };
    pairGeoCache.set(k, g); return g;
  };
  const exfGeoCounts = {};
  for (const eps of EPS_LIST) exfGeoCounts[String(eps)] = { total: 0, proper_crossing: 0, boundary_contact: 0, strict_inside: 0, no_intersection: 0, any_endpoint_touch: 0, any_collinear_overlap: 0, any_proper_crossing: 0, any_strict_inside: 0 };
  let exfTotal = 0;
  const exfMissing = [];
  for (let e = 0; e < ExF.length; e++) {
    if (EF[e].length !== 2) continue;
    const [f1, f2] = EF[e];
    for (const f3 of ExF[e]) {
      if (f1 === f3 || f2 === f3) continue;
      exfTotal++;
      const g = edgeVsFaceGeo(e, f3);
      for (const eps of EPS_LIST) {
        const key = String(eps); const bc = g.per_eps[key]; const acc = exfGeoCounts[key];
        acc.total++;
        const cls = g.class_by_eps[key];
        if (cls === 'proper-crossing') acc.proper_crossing++;
        else if (cls === 'boundary-contact') acc.boundary_contact++;
        else if (cls === 'strict-inside') acc.strict_inside++;
        else acc.no_intersection++;
        if (bc.endpoint_touches > 0) acc.any_endpoint_touch++;
        if (bc.collinear_overlaps > 0) acc.any_collinear_overlap++;
        if (bc.proper_crossings > 0) acc.any_proper_crossing++;
        if (bc.strict_endpoints_inside > 0) acc.any_strict_inside++;
      }
      const f1f2overlap = BI.has(M.encode_order_pair([f1, f2])) ? 1 : 0;
      const F = f1f2overlap === 1 ? [f1, f2, f3] : [f1, f2, f3, f3];
      const reqPairs = f1f2overlap === 1 ? [[f1, f3], [f3, f2]] : [[f1, f3], [f2, f3]];
      for (const [a, b] of reqPairs) if (!BI.has(M.encode_order_pair([a, b]))) {
        exfMissing.push({ edge: e, EF: EF[e], f3, constraint_type: f1f2overlap === 1 ? 1 : 2, constraint_F: F, missing_pair: [a, b], in_BF_cell: setCellBF.has(M.encode_order_pair([a, b])), geometry: g, pair_geometry: pairGeo(a, b) });
      }
    }
  }
  // attach segment context to each missing ref (dedup by edge+f3)
  const segCtxCache = new Map();
  const segCtxFor = (e, f3) => {
    const key = e + '_' + f3;
    if (segCtxCache.has(key)) return segCtxCache.get(key);
    const segs = edgeSegs.get(e) || [];
    const list = segs.map((s) => {
      const sc = SC[s]; const shared = sc.length === 2 ? CF[sc[0]].filter((f) => CF[sc[1]].includes(f)) : [];
      return { seg: s, SC: sc, CF_shared_has_f3: shared.includes(f3), SP: SP[s], SE_len: SE[s].length };
    });
    segCtxCache.set(key, list);
    return list;
  };
  for (const inst of exfMissing) inst.segments = segCtxFor(inst.edge, inst.f3);
  rec.exf = {
    constraints_total: exfTotal,
    missing_pair_refs: exfMissing.length,
    missing_pair_unique: [...new Set(exfMissing.map((x) => x.missing_pair.join(',')))].length,
    geometry_counts_by_eps: exfGeoCounts
  };

  const ms = Date.now() - t0;
  rec.ms = ms; rec.stage = 'ok';
  return {
    rec,
    deep: {
      cf_violations: dualViolations,
      exf_missing: exfMissing,
      self_intersections: selfIntFaces
    }
  };
}

// ---------------- run ----------------
const files = fs.readdirSync(CORPUS).filter((f) => f.endsWith('.fold')).sort().filter((f) => !ONLY || f.includes(ONLY));
const perCase = {};
const cfOut = {};
const exfOut = {};
const degenerate = [];
const tAll = Date.now();
let done = 0;
for (const fn of files) {
  let out;
  try { out = processCase(fn); }
  catch (e) {
    out = { rec: { file: fn, stage: 'fatal', err: String(e && e.stack || e).slice(0, 500) }, deep: null };
  }
  perCase[fn] = out.rec;
  if (out.deep) {
    cfOut[fn] = {
      dual_segments: out.rec.cf_duality.dual_segments,
      violations: out.rec.cf_duality.violations,
      violation_list: out.deep.cf_violations
    };
    exfOut[fn] = {
      constraints_total: out.rec.exf.constraints_total,
      missing_pair_refs: out.rec.exf.missing_pair_refs,
      geometry_counts_by_eps: out.rec.exf.geometry_counts_by_eps,
      missing_refs: out.deep.exf_missing
    };
    const flags = [];
    if (out.rec.self_intersections.count > 0) flags.push('self-intersecting-faces');
    if (out.rec.cf_duality.violations > 0) flags.push('cf-duality-violation');
    if (out.rec.sliver.list_count > 0) flags.push('sliver-cell');
    if (out.rec.exf.missing_pair_refs > 0) flags.push('exf-missing-pair');
    if (out.rec.bfs_path_dependence.cells_changed > 0) flags.push('bfs-path-dependence');
    if (out.rec.bf_diff.any_true_overlap_missed > 0) flags.push('bf-missed-true-overlap');
    if (out.rec.near_collinear.counts['sin_0.001'] > 0) flags.push('near-collinear-at-vertex');
    if (out.rec.endpoint_contacts.counts['0.001'] > 0) flags.push('endpoint-contact');
    degenerate.push({ file: fn, flags, stage: out.rec.stage });
  }
  done++;
  if (done % 10 === 0 || done === files.length) console.error(`[progress] ${done}/${files.length} elapsed=${((Date.now() - tAll) / 1000).toFixed(1)}s last=${fn} stage=${out.rec.stage} ms=${out.rec.ms || '-'}`);
}

// ---------------- aggregate ----------------
const stageCount = (key) => {
  const m = {};
  for (const fn of Object.keys(perCase)) { const s = perCase[fn][key] || 'n/a'; m[s] = (m[s] || 0) + 1; }
  return m;
};
const okFiles = Object.keys(perCase).filter((fn) => perCase[fn].stage === 'ok');
const sum = (arr, f) => arr.reduce((s, x) => s + (f(x) || 0), 0);
const aggregate = {
  corpus: CORPUS,
  files_scanned: Object.keys(perCase).length,
  generated_at_utc: new Date().toISOString(),
  project_commit: (() => { try { return cp.execSync(`git -C ${JSON.stringify(REPO)} rev-parse HEAD`).toString().trim(); } catch (e) { return null; } })(),
  node_version: process.version,
  pipeline: 'M6-58-B rebuild path: normalizeFaces -> rebuildFaces -> IO -> EF_sanitized -> V_FV_EV_EA_2_Vf_Ff -> L_2_V_EV_EL -> CF/FC -> BF/BF_cell (see repro-m6-59a.js)',
  thresholds: { EPS_LIST, ANG_EPS_LIST, TRUE_REL, DEG_REL, SLIVER_REL_THRESHOLDS },
  funnel: {
    rebuild_path_stage_counts: stageCount('stage'),
    direct_path_stage_counts: stageCount('direct_stage'),
    ok_count: okFiles.length
  },
  ok_cases: okFiles,
  aggregate_over_ok_cases: okFiles.length ? {
    total_self_intersecting_faces: sum(okFiles, (fn) => perCase[fn].self_intersections.count),
    cases_with_self_intersecting_faces: okFiles.filter((fn) => perCase[fn].self_intersections.count > 0).length,
    total_zero_area_faces: sum(okFiles, (fn) => perCase[fn].zero_area_faces),
    total_tiny_faces_rel_bbox_1e_10: sum(okFiles, (fn) => perCase[fn].tiny_faces_rel_bbox_1e_10),
    cases_with_tiny_faces_rel_bbox_1e_10: okFiles.filter((fn) => perCase[fn].tiny_faces_rel_bbox_1e_10 > 0).length,
    cases_with_zero_area_faces: okFiles.filter((fn) => perCase[fn].zero_area_faces > 0).length,
    total_dual_segments: sum(okFiles, (fn) => perCase[fn].cf_duality.dual_segments),
    total_dual_violations: sum(okFiles, (fn) => perCase[fn].cf_duality.violations),
    cases_with_dual_violations: okFiles.filter((fn) => perCase[fn].cf_duality.violations > 0).length,
    total_cells: sum(okFiles, (fn) => perCase[fn].geo.cells),
    cases_with_bfs_path_dependence: okFiles.filter((fn) => perCase[fn].bfs_path_dependence.cells_changed > 0).length,
    total_bfs_cells_changed: sum(okFiles, (fn) => perCase[fn].bfs_path_dependence.cells_changed),
    total_bfs_cells_compared: sum(okFiles, (fn) => perCase[fn].bfs_path_dependence.cells_compared),
    cases_with_sliver_cells_rel1e_6: okFiles.filter((fn) => (perCase[fn].sliver.counts['rel_bbox_1e_6'] || 0) > 0).length,
    total_sliver_cells_rel1e_6: sum(okFiles, (fn) => perCase[fn].sliver.counts['rel_bbox_1e_6']),
    cases_with_exf_missing_pair_refs: okFiles.filter((fn) => perCase[fn].exf.missing_pair_refs > 0).length,
    total_exf_missing_pair_refs: sum(okFiles, (fn) => perCase[fn].exf.missing_pair_refs),
    total_exf_constraints: sum(okFiles, (fn) => perCase[fn].exf.constraints_total),
    cases_with_near_collinear_sin_1e_3: okFiles.filter((fn) => (perCase[fn].near_collinear.counts['sin_0.001'] || 0) > 0).length,
    total_near_collinear_sin_1e_3: sum(okFiles, (fn) => perCase[fn].near_collinear.counts['sin_0.001']),
    cases_with_endpoint_contacts_1e_3: okFiles.filter((fn) => (perCase[fn].endpoint_contacts.counts['0.001'] || 0) > 0).length,
    total_endpoint_contacts_1e_3: sum(okFiles, (fn) => perCase[fn].endpoint_contacts.counts['0.001']),
    cases_with_bf_diff: okFiles.filter((fn) => perCase[fn].bf_diff.only_in_CF_2_BF_count > 0).length,
    total_bf_diff_pairs: sum(okFiles, (fn) => perCase[fn].bf_diff.only_in_CF_2_BF_count),
    cases_with_true_overlap_missed_by_BF: okFiles.filter((fn) => perCase[fn].bf_diff.any_true_overlap_missed > 0).length,
    total_true_overlap_missed_by_BF: sum(okFiles, (fn) => perCase[fn].bf_diff.any_true_overlap_missed)
  } : null,
  degenerate_case_count: degenerate.length,
  degenerate_by_flag: degenerate.reduce((m, d) => { for (const f of d.flags) m[f] = (m[f] || 0) + 1; return m; }, {})
};

// ExF geometry summary over ok cases: classify missing refs
const exfClassSummary = {
  total_missing_refs: 0,
  by_class_eps1e_3: {},
  by_class_eps1e_4: {},
  missing_refs_any_proper_crossing_eps1e_3: 0,
  missing_refs_any_proper_crossing_eps1e_4: 0,
  missing_refs_any_boundary_contact_eps1e_3: 0,
  missing_refs_any_strict_inside_eps1e_3: 0,
  missing_refs_no_intersection_eps1e_3: 0,
  missing_refs_pair_geometry_classification: {},
  missing_refs_pair_geometry_true_overlap_by_method: {},
  missing_refs_pair_true_overlap_in_BF_cell: 0,
  missing_refs_pair_true_overlap_not_in_BF_cell: 0,
  missing_refs_pair_true_overlap_with_proper_crossing_eps1e_3: 0,
  missing_refs_pair_true_overlap_without_proper_crossing_eps1e_3: 0,
  missing_refs_pair_degenerate_contact: 0,
  missing_refs_pair_ambiguous: 0,
  missing_refs_pair_unknown: 0
};
for (const [fn, o] of Object.entries(exfOut)) {
  for (const r of o.missing_refs) {
    exfClassSummary.total_missing_refs++;
    const g = r.geometry;
    const c3 = g.class_by_eps['0.001']; const c4 = g.class_by_eps['0.0001'];
    exfClassSummary.by_class_eps1e_3[c3] = (exfClassSummary.by_class_eps1e_3[c3] || 0) + 1;
    exfClassSummary.by_class_eps1e_4[c4] = (exfClassSummary.by_class_eps1e_4[c4] || 0) + 1;
    if (g.per_eps['0.001'].proper_crossings > 0) exfClassSummary.missing_refs_any_proper_crossing_eps1e_3++;
    if (g.per_eps['0.0001'].proper_crossings > 0) exfClassSummary.missing_refs_any_proper_crossing_eps1e_4++;
    if (g.per_eps['0.001'].endpoint_touches > 0 || g.per_eps['0.001'].collinear_overlaps > 0) exfClassSummary.missing_refs_any_boundary_contact_eps1e_3++;
    if (g.per_eps['0.001'].strict_endpoints_inside > 0) exfClassSummary.missing_refs_any_strict_inside_eps1e_3++;
    if (c3 === 'no-intersection') exfClassSummary.missing_refs_no_intersection_eps1e_3++;
    const pc = r.pair_geometry ? r.pair_geometry.classification : 'unknown';
    exfClassSummary.missing_refs_pair_geometry_classification[pc] = (exfClassSummary.missing_refs_pair_geometry_classification[pc] || 0) + 1;
    if (pc === 'true-overlap-candidate') {
      if (g.per_eps['0.001'].proper_crossings > 0) exfClassSummary.missing_refs_pair_true_overlap_with_proper_crossing_eps1e_3++;
      else exfClassSummary.missing_refs_pair_true_overlap_without_proper_crossing_eps1e_3++;
    }
    if (pc === 'degenerate-contact') exfClassSummary.missing_refs_pair_degenerate_contact++;
    if (pc === 'ambiguous') exfClassSummary.missing_refs_pair_ambiguous++;
    if (pc === 'unknown') exfClassSummary.missing_refs_pair_unknown++;
    if (pc === 'true-overlap-candidate') {
      const mth = r.pair_geometry.method || 'unknown';
      exfClassSummary.missing_refs_pair_geometry_true_overlap_by_method[mth] = (exfClassSummary.missing_refs_pair_geometry_true_overlap_by_method[mth] || 0) + 1;
      if (r.in_BF_cell) exfClassSummary.missing_refs_pair_true_overlap_in_BF_cell++;
      else exfClassSummary.missing_refs_pair_true_overlap_not_in_BF_cell++;
    }
  }
}
aggregate.exf_missing_geometry = exfClassSummary;

// unique missing-pair statistics (dedupe by case + unordered pair)
{
  const uniq = new Map();
  for (const [fn, o] of Object.entries(exfOut)) {
    for (const r of o.missing_refs) {
      const k = fn + '|' + [r.missing_pair[0], r.missing_pair[1]].sort((a, b) => a - b).join(',');
      if (!uniq.has(k)) uniq.set(k, { fn, r });
    }
  }
  const byCls = {}; let trueInCell = 0, trueNotInCell = 0;
  const truePairs = [];
  for (const { fn, r } of uniq.values()) {
    const cls = r.pair_geometry.classification;
    byCls[cls] = (byCls[cls] || 0) + 1;
    if (cls === 'true-overlap-candidate') {
      if (r.in_BF_cell) trueInCell++; else trueNotInCell++;
      truePairs.push({ file: fn, pair: r.missing_pair, ratio: r.pair_geometry.overlap_ratio, method: r.pair_geometry.method, in_BF_cell: r.in_BF_cell, edge: r.edge, f3: r.f3, constraint_F: r.constraint_F });
    }
  }
  aggregate.exf_missing_unique_pairs = { total: uniq.size, by_pair_geometry: byCls, true_overlap_in_BF_cell: trueInCell, true_overlap_not_in_BF_cell: trueNotInCell, true_overlap_pairs: truePairs.slice(0, 200) };
}
// stage file lists
aggregate.stage_file_lists = {};
for (const [fn, r] of Object.entries(perCase)) { const st = r.stage; (aggregate.stage_file_lists[st] = aggregate.stage_file_lists[st] || []).push(fn); }

// all-ExF-constraint geometry aggregate (per eps)
aggregate.exf_all_constraints_geometry = {};
for (const eps of EPS_LIST) {
  const key = String(eps); const tot = { total: 0, proper_crossing: 0, boundary_contact: 0, strict_inside: 0, no_intersection: 0, any_endpoint_touch: 0, any_collinear_overlap: 0, any_proper_crossing: 0, any_strict_inside: 0 };
  for (const fn of okFiles) {
    const c = perCase[fn].exf.geometry_counts_by_eps && perCase[fn].exf.geometry_counts_by_eps[key];
    if (!c) continue;
    for (const k of Object.keys(tot)) tot[k] += (c[k] || 0);
  }
  aggregate.exf_all_constraints_geometry['eps_' + key] = tot;
}
// dual violation attribution stats
{
  const allViol = [];
  for (const fn of okFiles) {
    for (const v of (cfOut[fn] ? cfOut[fn].violation_list : [])) allViol.push({ fn, v });
  }
  aggregate.dual_violation_attribution = {
    total_violations: allViol.length,
    violations_involving_self_intersect_face: allViol.filter((x) => x.v.involves_self_intersect_face).length,
    violations_with_adjacent_sliver_cell_rel_median_1e_3: allViol.filter((x) => (x.v.cell_rel_median_c1 !== null && x.v.cell_rel_median_c1 < 1e-3) || (x.v.cell_rel_median_c2 !== null && x.v.cell_rel_median_c2 < 1e-3)).length,
    violations_with_adjacent_sliver_cell_rel_bbox_1e_5: allViol.filter((x) => (x.v.cell_area_c1 / (perCase[x.fn].bbox_area || 1) < 1e-5) || (x.v.cell_area_c2 / (perCase[x.fn].bbox_area || 1) < 1e-5)).length,
    violating_cases_with_self_intersect_faces: okFiles.filter((fn) => perCase[fn].cf_duality.violations > 0 && perCase[fn].self_intersections.count > 0).length,
    violating_cases_total: okFiles.filter((fn) => perCase[fn].cf_duality.violations > 0).length,
    violating_cases_with_sliver_cells_rel_bbox_1e_6: okFiles.filter((fn) => perCase[fn].cf_duality.violations > 0 && (perCase[fn].sliver.counts['rel_bbox_1e_6'] || 0) > 0).length,
    violating_cases_with_near_collinear_sin_1e_3: okFiles.filter((fn) => perCase[fn].cf_duality.violations > 0 && (perCase[fn].near_collinear.counts['sin_0.001'] || 0) > 0).length,
    violating_cases_with_endpoint_contacts_1e_3: okFiles.filter((fn) => perCase[fn].cf_duality.violations > 0 && (perCase[fn].endpoint_contacts.counts['0.001'] || 0) > 0).length
  };
}

if (WRITE) {
  fs.writeFileSync(path.join(OUT_DIR, 'corpus-summary.json'), JSON.stringify(aggregate, null, 1));
  fs.writeFileSync(path.join(OUT_DIR, 'per-case-metrics.json'), JSON.stringify(perCase, null, 1));
  fs.writeFileSync(path.join(OUT_DIR, 'degenerate-cases.json'), JSON.stringify(degenerate, null, 1));
  fs.writeFileSync(path.join(OUT_DIR, 'cf-duality-violations.json'), JSON.stringify(cfOut, null, 1));
  fs.writeFileSync(path.join(OUT_DIR, 'exf-geometry-audit.json'), JSON.stringify(exfOut, null, 1));
}
console.log(JSON.stringify({ ok: true, files: Object.keys(perCase).length, stageCounts: stageCount('stage'), okFiles: okFiles.length, degenerate: degenerate.length, ms: Date.now() - tAll }, null, 1));
