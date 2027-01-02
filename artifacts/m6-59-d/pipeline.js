'use strict';
/**
 * M6-59-D shadow loader: runs the existing production pipeline read-only on a /tmp/fix84 case
 * and exposes production data + shadow face health.
 */
const fs = require('fs');
const path = require('path');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const { normalizeFaces } = require(path.join(REPO, 'src/utils/normalize-faces.js'));
const { rebuildFaces } = require(path.join(REPO, 'src/utils/rebuild-faces.js'));
const IO = require(path.join(REPO, 'src/solver/defox/io.js')).IO;
const X = require(path.join(REPO, 'src/solver/defox/conversion.js')).X;
const M = require(path.join(REPO, 'src/solver/defox/math.js')).M;
const oracle = require('./oracle.js');

const CORPUS = '/tmp/fix84';

function loadCase(fn) {
  const d0 = JSON.parse(fs.readFileSync(path.join(CORPUS, fn), 'utf8'));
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
  const facePoly = FV.map((F) => F.map((v) => Vf[v]));
  const faceHealth = FV.map((_, f) => oracle.faceHealth(f, FV, Vf, V));
  const faceArea = faceHealth.map((h) => h.area);
  // SF/SC maps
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
  const cellPoly = CP.map((C) => C.map((pi) => P[pi]));
  const cellArea = cellPoly.map((p) => oracle.areaAbs(p));
  // bbox area
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of P) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  const bboxArea = (x1 - x0) * (y1 - y0);
  const scale = Math.hypot(x1 - x0, y1 - y0);
  // face maps
  const faceKeyV = (F) => [...new Set(F)].sort((a, b) => a - b).join(',');
  const rbKeys = rb.faces_vertices.map(faceKeyV);
  const fvToRb = FV.map((F) => rbKeys.indexOf(faceKeyV(F)));
  return { fn, d0, rb, V, VV, EV, EA, EF, EFraw, FV, FE, Vf, Ff, L, P, SP, SE, eps_i, CP, SC, CF, FC, BF, BI, BF_cell, setBF, setCellBF, facePoly, faceHealth, faceArea, sfMap, scMap, cellPoly, cellArea, bboxArea, scale, fvToRb };
}

module.exports = { loadCase, CORPUS, REPO, M };
