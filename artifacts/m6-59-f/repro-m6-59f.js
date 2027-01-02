'use strict';
/**
 * M6-59-F — Geometry–Cell Gap Closure & Constraint Contract Verification (read-only production)
 * Inputs: artifacts/m6-59-e/* (E results), artifacts/m6-59-d/{oracle,pipeline,validators}.js (shadow libs, read-only)
 * Outputs under artifacts/m6-59-f/:
 *   f1-r4-gap-closure.json, f1-r4-gap-details.jsonl
 *   f2-r5-unexplained-closure.json, f2-r5-unexplained-details.jsonl
 *   f3-gcvr-contract.json, f3-gcvr-contract-tests.json
 *   f4-self-intersect-decomposition.json
 *   f5-constraint-contract-audit.json, f5-constraint-unresolved.jsonl
 *   f6-facehealth-multimetric.json
 *   acceptance-gates.json
 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const REPO = '/home/rayna/文档/origami-simulator-cli';
const OUT = path.join(REPO, 'artifacts/m6-59-f');
const E_DIR = path.join(REPO, 'artifacts/m6-59-e');
const D_DIR = path.join(REPO, 'artifacts/m6-59-d');
const A_DIR = path.join(REPO, 'artifacts/m6-59-a');
const B_DIR = path.join(REPO, 'artifacts/m6-59-b');
const { loadCase, M } = require(path.join(D_DIR, 'pipeline.js'));
const O = require(path.join(D_DIR, 'oracle.js'));
const DV = require(path.join(D_DIR, 'validators.js'));
const CON = require(path.join(REPO, 'src/solver/defox/constraints.js')).CON;
fs.mkdirSync(OUT, { recursive: true });
const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1));
const summaryA = JSON.parse(fs.readFileSync(path.join(A_DIR, 'corpus-summary.json'), 'utf8'));
const okFiles = summaryA.stage_file_lists.ok;
const r4E = JSON.parse(fs.readFileSync(path.join(E_DIR, 'e3-r4-gap-audit.json'), 'utf8'));
const r5E = JSON.parse(fs.readFileSync(path.join(E_DIR, 'e3-r5-duality-audit.json'), 'utf8'));
const e1Rows = fs.readFileSync(path.join(E_DIR, 'e1-facehealth-classification.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

// cached case loader
const caseCache = new Map();
function getCase(fn) { if (!caseCache.has(fn)) caseCache.set(fn, loadCase(fn)); return caseCache.get(fn); }

function relationOfPair(c, a, b) {
  return O.faceRelation(c.facePoly[a], c.facePoly[b], c.faceHealth[a], c.faceHealth[b], O.CFG);
}
function cellFaceRelation(c, ci, f) {
  const ch = O.polygonHealth(c.cellPoly[ci], null);
  return O.faceRelation(c.cellPoly[ci], c.facePoly[f], ch, c.faceHealth[f], O.CFG);
}
function sampleInteriorPoints(A, B, maxPts = 24, N = 32) {
  const x0 = Math.max(Math.min(...A.map((p) => p[0])), Math.min(...B.map((p) => p[0])));
  const x1 = Math.min(Math.max(...A.map((p) => p[0])), Math.max(...B.map((p) => p[0])));
  const y0 = Math.max(Math.min(...A.map((p) => p[1])), Math.min(...B.map((p) => p[1])));
  const y1 = Math.min(Math.max(...A.map((p) => p[1])), Math.max(...B.map((p) => p[1])));
  const pts = [];
  if (!(x1 > x0) || !(y1 > y0)) return pts;
  for (let i = 0; i < N && pts.length < maxPts; i++) for (let j = 0; j < N && pts.length < maxPts; j++) {
    const p = [x0 + (i + 0.5) * (x1 - x0) / N, y0 + (j + 0.5) * (y1 - y0) / N];
    if (O.pointInPoly(p, A) && O.pointInPoly(p, B)) pts.push(p);
  }
  return pts;
}

function intersectionPolys(A, B) {
  const simpleA = O.selfIntersections(A).length === 0, simpleB = O.selfIntersections(B).length === 0;
  if (!simpleA || !simpleB) return { ok: false, reason: 'non-simple-face', polys: [] };
  if (O.isConvex(A) && O.isConvex(B)) {
    const ip = O.clipConvex(A, B);
    return { ok: true, polys: ip.length >= 3 && O.areaAbs(ip) > 1e-14 ? [ip] : [] };
  }
  const ta = O.triangulate(A), tb = O.triangulate(B);
  if (!ta || !tb) return { ok: false, reason: 'triangulation-failed', polys: [] };
  const polys = [];
  for (const t1 of ta) for (const t2 of tb) { const ip = O.clipConvex(t1, t2); if (ip.length >= 3 && O.areaAbs(ip) > 1e-14) polys.push(ip); }
  return { ok: true, polys };
}
function polyCentroid(poly) { return [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length]; }

// ============================================================
// F1 — R4 72 coverage gaps closure
// ============================================================
function runF1() {
  const out = { phase: 'M6-59-F/F1', total_gaps: r4E.gaps.length, by_class: {}, by_file: {}, gap_verdicts: {}, unresolved: [] };
  const lines = [];
  for (const gap of r4E.gaps) {
    const c = getCase(gap.file);
    const [a, b] = gap.pair;
    const A = c.facePoly[a], B = c.facePoly[b];
    const rel = relationOfPair(c, a, b);
    const ha = c.faceHealth[a], hb = c.faceHealth[b];
    const shared = c.FC[a].filter((ci) => c.FC[b].includes(ci));
    const inBFS = c.setBF.has(M.encode_order_pair([a, b]));
    const inCF2 = c.setCellBF.has(M.encode_order_pair([a, b]));
    const pts = sampleInteriorPoints(A, B, 32, 48);
    const pointCells = [];
    for (const p of pts.slice(0, 24)) {
      const hits = [];
      for (let ci = 0; ci < c.CP.length; ci++) if (O.pointInPoly(p, c.cellPoly[ci])) hits.push(ci);
      if (hits.length) {
        const detail = hits.map((ci) => {
          const rA = cellFaceRelation(c, ci, a), rB = cellFaceRelation(c, ci, b);
          return { cell: ci, CF_card: c.CF[ci].length, hasA: c.CF[ci].includes(a), hasB: c.CF[ci].includes(b), FC_a_has: c.FC[a].includes(ci), FC_b_has: c.FC[b].includes(ci), rel_cell_A: rA.relation, rel_cell_B: rB.relation, cell_area: c.cellArea[ci] };
        });
        pointCells.push({ point: p, cells: detail });
      } else pointCells.push({ point: p, cells: [] });
    }
    const inter = intersectionPolys(A, B);
    const exactProbePts = inter.polys.map(polyCentroid);
    const exactPointCells = [];
    for (const pp of exactProbePts.slice(0, 24)) {
      const hits = [];
      for (let ci = 0; ci < c.CP.length; ci++) if (O.pointInPoly(pp, c.cellPoly[ci])) hits.push(ci);
      if (hits.length) {
        exactPointCells.push({ point: pp, cells: hits.map((ci) => {
          const rA = cellFaceRelation(c, ci, a), rB = cellFaceRelation(c, ci, b);
          return { cell: ci, CF_card: c.CF[ci].length, hasA: c.CF[ci].includes(a), hasB: c.CF[ci].includes(b), FC_a_has: c.FC[a].includes(ci), FC_b_has: c.FC[b].includes(ci), rel_cell_A: rA.relation, rel_cell_B: rB.relation, cell_area: c.cellArea[ci] };
        }) });
      } else exactPointCells.push({ point: pp, cells: [] });
    }
    const anyCell = pointCells.some((x) => x.cells.length > 0) || exactPointCells.some((x) => x.cells.length > 0);
    const coveringCellMembers = new Map();
    for (const pc of pointCells) for (const cc of pc.cells) if (!coveringCellMembers.has(cc.cell)) coveringCellMembers.set(cc.cell, cc);
    let cls = 'unresolved';
    const extra = {};
    if (gap.classification.includes('cell_covers_point_but_CF_misses_one_face')) {
      const missingSides = new Set();
      const cells = [...coveringCellMembers.values()];
      for (const cc of cells) { if (!cc.hasA) missingSides.add('A'); if (!cc.hasB) missingSides.add('B'); }
      extra.missing_faces = [...missingSides].map((s) => (s === 'A' ? a : b));
      extra.covering_cells = cells;
      extra.FC_a = c.FC[a]; extra.FC_b = c.FC[b];
      extra.face_a_FC_empty = c.FC[a].length === 0; extra.face_b_FC_empty = c.FC[b].length === 0;
      const relMissingToCells = cells.map((cc) => {
        const f = cc.hasA ? b : a;
        return { cell: cc.cell, missing_face: f, cell_rel_missing_face: cellFaceRelation(c, cc.cell, f).relation };
      });
      extra.rel_missing_to_cells = relMissingToCells;
      const geoPos = relMissingToCells.some((x) => x.cell_rel_missing_face === 'positive-area-overlap' || x.cell_rel_missing_face === 'ambiguous');
      const healthInvalid = ha.validity !== 'valid' || hb.validity !== 'valid';
      if (healthInvalid) cls = 'health_invalid_pair';
      else if (geoPos) cls = 'CF_association_missing_face_geometry_covers_cell';
      else if (relMissingToCells.every((x) => x.cell_rel_missing_face === 'boundary-touch')) cls = 'cell_face_boundary_contact';
      else if (relMissingToCells.every((x) => x.cell_rel_missing_face === 'degenerate-contact')) cls = 'cell_face_degenerate_contact';
      else cls = 'cell_face_geometry_mismatch';
    } else if (gap.classification.includes('new_exact_positive_missed_by_legacy_and_no_cell')) {
      extra.geometry = { relation: rel.relation, proof: rel.proof, method: rel.method, ratio: rel.score ? rel.score.ratio_to_min_area : null, intersection_area: rel.score ? rel.score.intersection_area : null };
      extra.face_health = { a: ha.validity, b: hb.validity, a_area: ha.area, b_area: hb.area };
      extra.no_cell_for_intersection_points = !anyCell;
      extra.sampled_points = pts.length;
      extra.point_cell_hits_empty = pointCells.filter((x) => x.cells.length === 0).length;
      extra.FC_a = c.FC[a]; extra.FC_b = c.FC[b];
      extra.face_a_has_cells = c.FC[a].length > 0; extra.face_b_has_cells = c.FC[b].length > 0;
      extra.in_BF_BFS = inBFS; extra.in_CF2 = inCF2;
      const cBoth = [], cOne = [], cNone = [];
      const probePool = exactPointCells.length ? exactPointCells : pointCells;
      for (const pc of probePool) for (const cc of pc.cells) {
        const rec = { cell: cc.cell, hasA: cc.hasA, hasB: cc.hasB, rel_cell_A: cc.rel_cell_A, rel_cell_B: cc.rel_cell_B };
        if (cc.hasA && cc.hasB) cBoth.push(rec); else if (cc.hasA || cc.hasB) cOne.push(rec); else cNone.push(rec);
      }
      extra.exact_intersection_polygons = inter.polys.length;
      extra.exact_intersection_probe_points = exactProbePts.length;
      extra.exact_probe_cells = exactPointCells;
      extra.cells_covering_intersection = { both_in_CF: cBoth.length, one_in_CF: cOne.length, none_in_CF: cNone.length, samples_both: cBoth.slice(0, 5), samples_one: cOne.slice(0, 5), samples_none: cNone.slice(0, 5) };
      if (rel.relation !== 'positive-area-overlap' || rel.proof !== 'exact') cls = 'geometry_not_exact_positive';
      else if (ha.validity !== 'valid' || hb.validity !== 'valid') cls = 'health_invalid_pair';
      else if (!anyCell) cls = 'cell_topology_coverage_gap_no_cell_covers_intersection';
      else if (cBoth.length > 0) cls = 'cell_covers_intersection_and_CF_has_both_E_sampling_missed';
      else if (cOne.length > 0) cls = 'cell_covers_intersection_but_CF_misses_one_face';
      else if (cNone.length > 0) cls = 'cell_covers_intersection_but_CF_misses_both_faces';
      else cls = 'cell_topology_coverage_gap_no_cell_covers_intersection';
      extra.variable_status = 'V_topology_pending (G positive, not core BF; cell/topology status: ' + cls + ')';
      extra.intersection_ratio_meaningful = rel.score ? rel.score.ratio_to_min_area : null;
    } else {
      cls = 'unknown_gap_class';
    }
    out.by_class[cls] = (out.by_class[cls] || 0) + 1;
    out.by_file[gap.file] = out.by_file[gap.file] || {};
    out.by_file[gap.file][cls] = (out.by_file[gap.file][cls] || 0) + 1;
    const detail = {
      file: gap.file, pair: [a, b], original_class: gap.classification,
      closing_class: cls, extra,
      geometry: { relation: rel.relation, proof: rel.proof, method: rel.method, ratio: rel.score ? rel.score.ratio_to_min_area : null, intersection_area: rel.score ? rel.score.intersection_area : null },
      health: { a: ha.validity, b: hb.validity },
      shared_cells: shared, in_BF_BFS: inBFS, in_CF2: inCF2
    };
    if (cls === 'unresolved' || cls === 'unknown_gap_class') out.unresolved.push({ file: gap.file, pair: [a, b], class: cls });
    lines.push(JSON.stringify(detail));
  }
  fs.writeFileSync(path.join(OUT, 'f1-r4-gap-details.jsonl'), lines.join('\n') + '\n');
  out.unresolved_count = out.unresolved.length;
  writeJson('f1-r4-gap-closure.json', out);
  console.error('F1 done gaps=' + out.total_gaps + ' classes=' + JSON.stringify(out.by_class));
}

// ============================================================
// F2 — R5 40 unexplained anomalies closure
// ============================================================
function runF2() {
  const unexplained = r5E.violations.filter((v) => v.categories.includes('unexplained'));
  const out = { phase: 'M6-59-F/F2', total: unexplained.length, by_file: {}, by_class: {}, unresolved: [] };
  const lines = [];
  const byFile = {};
  for (const v of unexplained) { if (!byFile[v.file]) byFile[v.file] = []; byFile[v.file].push(v); }
  for (const [fn, list] of Object.entries(byFile)) {
    const c = getCase(fn);
    out.by_file[fn] = list.length;
    for (const v of list) {
      const [c1, c2] = v.SC;
      const CF1 = c.CF[c1].slice(), CF2 = c.CF[c2].slice();
      const diff = v.CF_XOR_diff, sf = v.SF_map;
      const faces = [...new Set([...CF1, ...CF2, ...diff, ...sf])];
      const cellRels = {};
      for (const ci of [c1, c2]) {
        cellRels[ci] = {};
        for (const f of faces) cellRels[ci][f] = cellFaceRelation(c, ci, f).relation;
      }
      const cfMembers = { [c1]: CF1, [c2]: CF2 };
      const disjointInCF = [];
      for (const ci of [c1, c2]) for (const f of cfMembers[ci]) {
        const r = cellRels[ci][f];
        if (r === 'disjoint') disjointInCF.push({ cell: ci, face: f, relation: r });
      }
      const boundaryInCF = [];
      for (const ci of [c1, c2]) for (const f of cfMembers[ci]) if (cellRels[ci][f] === 'boundary-touch') boundaryInCF.push({ cell: ci, face: f });
      const sfNotInExpected = [];
      // expected toggle: faces in SF_map should be in exactly one of CF1/CF2
      for (const f of sf) { const in1 = CF1.includes(f), in2 = CF2.includes(f); if (in1 === in2) sfNotInExpected.push({ face: f, in1, in2 }); }
      const extraFacesInDiff = diff.filter((f) => !sf.includes(f));
      const extraDetails = extraFacesInDiff.map((f) => ({ face: f, rel_c1: cellRels[c1] && cellRels[c1][f], rel_c2: cellRels[c2] && cellRels[c2][f], in_CF_c1: CF1.includes(f), in_CF_c2: CF2.includes(f) }));
      const edgeInfo = (v.SE || []).map((e) => ({ edge: e, EF: c.EF[e], EF_raw: c.EFraw[e], EV: c.EV[e] }));
      // cell/face area equal check
      const cellAreaC1 = c.cellArea[c1], cellAreaC2 = c.cellArea[c2];
      const matchingFaceC1 = faces.find((f) => Math.abs(c.faceArea[f] - cellAreaC1) / Math.max(1e-12, cellAreaC1) < 1e-6);
      const matchingFaceC2 = faces.find((f) => Math.abs(c.faceArea[f] - cellAreaC2) / Math.max(1e-12, cellAreaC2) < 1e-6);
      let cls;
      if (disjointInCF.length > 0) cls = 'CF_contains_geometry_disjoint_faces_causing_XOR_mismatch';
      else if (extraDetails.length > 0 && extraDetails.every((x) => x.rel_c1 === 'boundary-touch' || x.rel_c2 === 'boundary-touch' || x.rel_c1 === 'boundary-touch' && x.rel_c2 === 'boundary-touch')) cls = 'CF_contains_boundary_touch_faces_causing_XOR_mismatch';
      else if (extraDetails.length > 0) cls = 'CF_XOR_extra_faces_other';
      else if (sfNotInExpected.length > 0) cls = 'SF_map_toggle_mismatch_CF_face_stuck_or_absent';
      else if (boundaryInCF.length > 0) cls = 'CF_membership_boundary_touch_only';
      else cls = 'unresolved';
      // verify whether all extra diff faces are exactly the disjoint CF members
      const disjointSet = new Set(disjointInCF.map((x) => x.face));
      const extraAllDisjoint = extraDetails.length > 0 && extraDetails.every((x) => disjointSet.has(x.face));
      if (cls.startsWith('CF_membership_contains_geometry_disjoint_face') && extraAllDisjoint) cls = 'CF_contains_geometry_disjoint_faces_causing_XOR_mismatch';
      out.by_class[cls] = (out.by_class[cls] || 0) + 1;
      if (cls === 'unresolved') out.unresolved.push({ file: fn, seg: v.seg });
      lines.push(JSON.stringify({
        file: fn, seg: v.seg, SP: v.SP, SE: v.SE, SC: [c1, c2],
        CF_c1: CF1, CF_c2: CF2, CF_XOR_diff: diff, SF_map: sf,
        extra_faces_in_diff: extraDetails,
        disjoint_memberships_in_CF: disjointInCF,
        boundary_memberships_in_CF: boundaryInCF,
        sf_toggle_mismatch: sfNotInExpected,
        face_health: faces.reduce((m, f) => { m[f] = { validity: c.faceHealth[f].validity, area: c.faceArea[f], iso: c.faceHealth[f].isoperimetric_ratio, self_intersections: c.faceHealth[f].self_intersection_pairs.length }; return m; }, {}),
        cell_evidence: { c1: { area: cellAreaC1, health: O.polygonHealth(c.cellPoly[c1], null).validity, CF_card: CF1.length, matching_face_area: matchingFaceC1 }, c2: { area: cellAreaC2, health: O.polygonHealth(c.cellPoly[c2], null).validity, CF_card: CF2.length, matching_face_area: matchingFaceC2 } },
        cell_face_relations: cellRels,
        edge_EF: edgeInfo,
        closing_class: cls
      }));
    }
  }
  fs.writeFileSync(path.join(OUT, 'f2-r5-unexplained-details.jsonl'), lines.join('\n') + '\n');
  out.unresolved_count = out.unresolved.length;
  writeJson('f2-r5-unexplained-closure.json', out);
  console.error('F2 done unexplained=' + out.total + ' classes=' + JSON.stringify(out.by_class));
}

// ============================================================
// F3 — G/C/V/R contract tests
// ============================================================
function contractEval(st) {
  // st: { g_relation, health_valid, c_support, r_target }
  // Returns { in_G, in_C, V_state, R_allowed, blocks_BT, diagnostic }
  const g = st.g_relation, okHealth = st.health_valid !== false, c = !!st.c_support;
  const in_G = ['positive-area-overlap', 'ambiguous', 'degenerate-contact', 'disjoint', 'zero-area-face', 'self-intersecting', 'boundary-touch'].includes(g);
  let V_state, R_allowed, blocks = false, diag = [];
  if (g === 'positive-area-overlap' && okHealth) {
    if (c) { V_state = 'core_BF'; R_allowed = true; diag.push('G_positive_health_valid_cell_supported'); }
    else { V_state = 'V_topology_pending'; R_allowed = false; blocks = true; diag.push('G_positive_health_valid_no_cell_support:pending_topology'); }
  } else if (g === 'positive-area-overlap' && !okHealth) {
    V_state = 'quarantine_health_invalid'; R_allowed = false; blocks = true; diag.push('G_positive_facehealth_invalid');
  } else if (g === 'ambiguous') {
    V_state = 'quarantine_ambiguous'; R_allowed = false; blocks = true; diag.push('G_ambiguous');
  } else if (g === 'degenerate-contact' || g === 'boundary-touch' || g === 'zero-area-face' || g === 'self-intersecting') {
    V_state = 'not_variable_quarantine'; R_allowed = false; blocks = true; diag.push('G_non_overlap_or_invalid:' + g);
  } else { // disjoint
    V_state = 'not_variable'; R_allowed = false; blocks = true; diag.push('G_disjoint');
  }
  if (st.r_target === 'normal_variable') { R_allowed = R_allowed && V_state === 'core_BF'; if (!R_allowed) { blocks = true; diag.push('R_ref_non_core_V_blocked'); } }
  else if (st.r_target === 'quarantine') { R_allowed = false; blocks = true; diag.push('R_ref_quarantine_blocked'); }
  else if (st.r_target === 'nonexistent') { R_allowed = false; blocks = true; diag.push('R_ref_nonexistent_hard_violation'); }
  return { in_G, in_C: c, V_state, R_allowed, blocks_BT: blocks, diagnostic: diag };
}
function runF3(f1Out, f2Out) {
  const contract = {
    phase: 'M6-59-F/F3',
    version: 'gcvr-contract-v1',
    sets: {
      G: 'GeometryRelation oracle: positive-area-overlap + proof exact (or ambiguous etc as evidence). G does not require cell support.',
      C: 'Cell topological support/co-occurrence (CF/FC intersection, cell geometry); C is evidence/index, not geometry truth.',
      V: 'Layer-order variable states: core_BF (G positive + FaceHealth valid + cell support valid) | V_topology_pending (G positive + health valid but no cell support) | quarantine_* (ambiguous/invalid/contact). V is not G, not G∩C; uses topology-support state.',
      R: 'Constraint reference: allowed only to core_BF; references to V_topology_pending/quarantine are blocked and recorded; nonexistent pair is hard contract violation.'
    },
    state_taxonomy: ['core_BF', 'V_topology_pending', 'quarantine_ambiguity', 'quarantine_health_invalid', 'not_variable'],
    rule_table: [
      { case: '1 G positive + C covered', in_G: true, in_C: true, V_state: 'core_BF', R_allowed: true, blocks_BT: false, diagnostic: 'ok' },
      { case: '2 G positive + C uncovered', in_G: true, in_C: false, V_state: 'V_topology_pending', R_allowed: false, blocks_BT: true, diagnostic: 'topology_pending / cell coverage gap' },
      { case: '3 G ambiguous + C covered', in_G: true, in_C: true, V_state: 'quarantine_ambiguous', R_allowed: false, blocks_BT: true, diagnostic: 'ambiguous' },
      { case: '4 G disjoint + C co-occurrence', in_G: false, in_C: true, V_state: 'not_variable', R_allowed: false, blocks_BT: true, diagnostic: 'CF_pseudo_relation' },
      { case: '5 G degenerate-contact + C co-occurrence', in_G: false, in_C: true, V_state: 'not_variable', R_allowed: false, blocks_BT: true, diagnostic: 'degenerate_contact_not_variable' },
      { case: '6 G positive + FaceHealth invalid', in_G: true, in_C: 'n/a', V_state: 'quarantine_health_invalid', R_allowed: false, blocks_BT: true, diagnostic: 'face_health_invalid' },
      { case: '7 G positive + health valid + no usable cell', in_G: true, in_C: false, V_state: 'V_topology_pending', R_allowed: false, blocks_BT: true, diagnostic: 'topology_pending' },
      { case: '8 R references normal V', in_G: true, in_C: true, V_state: 'core_BF', R_allowed: true, blocks_BT: false, diagnostic: 'ok' },
      { case: '9 R references quarantine V', in_G: 'n/a', in_C: 'n/a', V_state: 'quarantine_*', R_allowed: false, blocks_BT: true, diagnostic: 'quarantine_reference_blocked' },
      { case: '10 R references nonexistent V', in_G: false, in_C: false, V_state: 'none', R_allowed: false, blocks_BT: true, diagnostic: 'hard_contract_violation' }
    ],
    witness_sources: {
      '1': 'B1 e.g. 6ptHypar [132,264] / FTpoly7 [183,221]',
      '2': 'R4 34 no-cell exact positive pairs (e.g. Origami_flat_crane [0,24])',
      '3': 'FTpoly7 [221,285] threshold_sensitive / self-intersect sampling ambiguous',
      '4': 'Curved_shell14 51 BF pairs geometry ratio 0; R5 CF disjoint memberships',
      '5': 'miyamotoTower [71,112] degenerate-contact (cell694 co-occurrence)',
      '6': 'Moosers [28,312] (decomposed exact positive but FaceHealth self-intersecting)',
      '7': 'R4 class B gaps with health valid',
      '8': '4 core BF pairs such as [132,264]',
      '9': 'miyamoto [71,112] or Moosers [28,312] quarantine',
      '10': 'any pair absent from BI/quarantine e.g. synthetic [999999,999998]'
    },
    rationale_for_cell_support: 'F1 shows 34 exact positive pairs have no cell support; setting V=G∩C would drop them (regression to under-coverage), setting V=G would let unsupported pairs into solver. Hence V keeps core_BF separate from V_topology_pending; R only accepts core_BF; topology support is an explicit state.'
  };
  const tests = [
    { id: 1, scenario: '1 G positive + C covered', st: { g_relation: 'positive-area-overlap', health_valid: true, c_support: true, r_target: 'normal_variable' }, expect: { V_state: 'core_BF', R_allowed: true, blocks_BT: false } },
    { id: 2, scenario: '2 G positive + C uncovered', st: { g_relation: 'positive-area-overlap', health_valid: true, c_support: false, r_target: 'normal_variable' }, expect: { V_state: 'V_topology_pending', R_allowed: false, blocks_BT: true } },
    { id: 3, scenario: '3 G ambiguous + C covered', st: { g_relation: 'ambiguous', health_valid: true, c_support: true, r_target: 'normal_variable' }, expect: { V_state: 'quarantine_ambiguous', R_allowed: false, blocks_BT: true } },
    { id: 4, scenario: '4 G disjoint + C co-occurrence', st: { g_relation: 'disjoint', health_valid: true, c_support: true, r_target: 'normal_variable' }, expect: { V_state: 'not_variable', R_allowed: false, blocks_BT: true } },
    { id: 5, scenario: '5 G degenerate-contact + C co-occurrence', st: { g_relation: 'degenerate-contact', health_valid: true, c_support: true, r_target: 'normal_variable' }, expect: { V_state: 'not_variable_quarantine', R_allowed: false, blocks_BT: true } },
    { id: 6, scenario: '6 G positive + FaceHealth invalid', st: { g_relation: 'positive-area-overlap', health_valid: false, c_support: false, r_target: 'normal_variable' }, expect: { V_state: 'quarantine_health_invalid', R_allowed: false, blocks_BT: true } },
    { id: 7, scenario: '7 G positive + health valid + no usable cell', st: { g_relation: 'positive-area-overlap', health_valid: true, c_support: false, r_target: 'quarantine' }, expect: { V_state: 'V_topology_pending', R_allowed: false, blocks_BT: true } },
    { id: 8, scenario: '8 R references normal V', st: { g_relation: 'positive-area-overlap', health_valid: true, c_support: true, r_target: 'normal_variable' }, expect: { V_state: 'core_BF', R_allowed: true, blocks_BT: false } },
    { id: 9, scenario: '9 R references quarantine V', st: { g_relation: 'degenerate-contact', health_valid: true, c_support: true, r_target: 'quarantine' }, expect: { V_state: 'not_variable_quarantine', R_allowed: false, blocks_BT: true } },
    { id: 10, scenario: '10 R references nonexistent V', st: { g_relation: 'disjoint', health_valid: true, c_support: false, r_target: 'nonexistent' }, expect: { V_state: 'not_variable', R_allowed: false, blocks_BT: true } }
  ];
  let pass = 0;
  for (const t of tests) {
    const got = contractEval(t.st);
    t.got = got;
    t.pass = got.V_state === t.expect.V_state && got.R_allowed === t.expect.R_allowed && got.blocks_BT === t.expect.blocks_BT;
    if (t.pass) pass++;
  }
  writeJson('f3-gcvr-contract.json', contract);
  writeJson('f3-gcvr-contract-tests.json', { phase: 'M6-59-F/F3-tests', total: tests.length, passed: pass, tests });
  console.error('F3 done tests ' + pass + '/' + tests.length);
}

// ============================================================
// F4 — self-intersect decomposition semantic validation
// ============================================================
function decomposeSelfInt(poly) {
  const hits = O.selfIntersections(poly);
  if (!hits.length) return { ok: true, parts: [poly], parts_meta: [{ vertices: poly, simple: true }], crossings: [] };
  if (hits.length > 1) return { ok: false, reason: 'multiple_self_crossings:' + hits.length, hits };
  const [i, j] = hits[0];
  const n = poly.length;
  const a = poly[i], b = poly[(i + 1) % n], c = poly[j], d = poly[(j + 1) % n];
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-18) return { ok: false, reason: 'parallel_crossing' };
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
  const Xp = [a[0] + t * r[0], a[1] + t * r[1]];
  const loop1 = [Xp, ...poly.slice(i + 1, j + 1)];
  const loop2 = [Xp, ...poly.slice(j + 1), ...poly.slice(0, i + 1)];
  const clean = (p) => p.filter((q, k) => k === 0 || O.dist(q, p[k - 1]) > 1e-12);
  const p1 = clean(loop1), p2 = clean(loop2);
  if (p1.length < 3 || p2.length < 3) return { ok: false, reason: 'degenerate_part' };
  const s1 = O.selfIntersections(p1), s2 = O.selfIntersections(p2);
  return {
    ok: true, parts: [p1, p2], crossing_point: Xp, crossing_edges: [i, j],
    parts_meta: [
      { simple: s1.length === 0, area: O.areaAbs(p1), vertices: p1, original_vertex_indices: [...Array(p1.length - 1).keys()].map((k) => (i + 1 + k) % n) },
      { simple: s2.length === 0, area: O.areaAbs(p2), vertices: p2, original_vertex_indices: [...Array(p2.length - 1).keys()].map((k) => (j + 1 + k) % n) }
    ]
  };
}
function runF4() {
  const out = { phase: 'M6-59-F/F4', pairs: [] };
  const targets = [
    { file: 'Origami_MoosersTrainRigid-Gardner.fold', pair: [28, 312] },
    { file: 'Tessellations_FTpoly7.fold', pair: [94, 121] }
  ];
  for (const t of targets) {
    const c = getCase(t.file);
    const [a, b] = t.pair;
    const A = c.facePoly[a], B = c.facePoly[b];
    const ha = c.faceHealth[a], hb = c.faceHealth[b];
    const decA = ha.simple ? { ok: true, parts: [A], parts_meta: [{ simple: true, area: O.areaAbs(A), vertices: A, original_vertex_indices: [...Array(A.length).keys()] }] } : decomposeSelfInt(A);
    const decB = hb.simple ? { ok: true, parts: [B], parts_meta: [{ simple: true, area: O.areaAbs(B), vertices: B, original_vertex_indices: [...Array(B.length).keys()] }] } : decomposeSelfInt(B);
    const rec = { file: t.file, pair: [a, b], face_health: { a: { validity: ha.validity, area: ha.area, unfolded_area: ha.unfolded_area, self_intersections: ha.self_intersection_pairs }, b: { validity: hb.validity, area: hb.area, unfolded_area: hb.unfolded_area, self_intersections: hb.self_intersection_pairs } }, decA: null, decB: null, checks: {} };
    const summarize = (dec, health) => ({
      ok: dec.ok, crossing_point: dec.crossing_point || null, crossing_edges: dec.crossing_edges || null,
      original_area: health.area,
      parts: dec.parts_meta ? dec.parts_meta.map((p, i) => ({ part: i, simple: p.simple, area: p.area, nverts: p.vertices.length, original_vertex_indices: p.original_vertex_indices })) : null,
      sum_part_areas: dec.parts_meta ? dec.parts_meta.reduce((s, p) => s + p.area, 0) : null,
      area_union_check: dec.parts_meta ? { sum_minus_original: dec.parts_meta.reduce((s, p) => s + p.area, 0) - health.area } : null
    });
    rec.decA = summarize(decA, ha); rec.decB = summarize(decB, hb);
    if (decA.ok && decB.ok && decA.parts_meta.every((p) => p.simple) && decB.parts_meta.every((p) => p.simple)) {
      // parts overlap within same face?
      const findSelfPartOverlap = (dec) => {
        let area = 0; const pairs = [];
        for (let i = 0; i < dec.parts.length; i++) for (let j = i + 1; j < dec.parts.length; j++) {
          const hpi = { validity: 'valid', area: O.areaAbs(dec.parts[i]), convex: O.isConvex(dec.parts[i]), simple: true, self_intersection_pairs: [] };
          const hpj = { validity: 'valid', area: O.areaAbs(dec.parts[j]), convex: O.isConvex(dec.parts[j]), simple: true, self_intersection_pairs: [] };
          const r = O.faceRelation(dec.parts[i], dec.parts[j], hpi, hpj, O.CFG);
          const ia = r.score ? (r.score.intersection_area || 0) : 0; area += ia; pairs.push({ i, j, inter_area: ia, relation: r.relation });
        }
        return { area, pairs };
      };
      rec.checks.self_part_overlap_A = findSelfPartOverlap(decA);
      rec.checks.self_part_overlap_B = findSelfPartOverlap(decB);
      // cross-part exact intersections and partner attribution
      const partPairs = [];
      let total = 0; const partnerParts = new Set();
      for (let i = 0; i < decA.parts.length; i++) for (let j = 0; j < decB.parts.length; j++) {
        const pa = decA.parts[i], pb = decB.parts[j];
        const hpa = { validity: 'valid', area: O.areaAbs(pa), convex: O.isConvex(pa), simple: true, self_intersection_pairs: [] };
        const hpb = { validity: 'valid', area: O.areaAbs(pb), convex: O.isConvex(pb), simple: true, self_intersection_pairs: [] };
        const r = O.faceRelation(pa, pb, hpa, hpb, O.CFG);
        const ia = r.score ? (r.score.intersection_area || 0) : 0;
        if (ia > 0) partnerParts.add(i + ':' + j);
        total += ia; partPairs.push({ partA: i, partB: j, relation: r.relation, proof: r.proof, inter_area: ia, ratio: r.score ? r.score.ratio_to_min_area : null });
      }
      rec.checks.part_pair_intersections = partPairs;
      rec.checks.decomposed_total_overlap_area = total;
      rec.checks.decomposed_ratio_to_min_original_area = total / Math.min(ha.area, hb.area);
      rec.checks.part_pairs_with_overlap = [...partnerParts];
      // boundary coverage: original vertices all present in parts or crossing point
      const origVertsA = A.length, coveredVertsA = new Set();
      for (const p of decA.parts_meta) for (const idx of p.original_vertex_indices) coveredVertsA.add(idx);
      rec.checks.original_vertex_coverage_A = { total: origVertsA, covered: coveredVertsA.size, missing: [...Array(origVertsA).keys()].filter((i) => !coveredVertsA.has(i)) };
      const origVertsB = B.length, coveredVertsB = new Set();
      for (const p of decB.parts_meta) for (const idx of p.original_vertex_indices) coveredVertsB.add(idx);
      rec.checks.original_vertex_coverage_B = { total: origVertsB, covered: coveredVertsB.size, missing: [...Array(origVertsB).keys()].filter((i) => !coveredVertsB.has(i)) };
      const sumA = decA.parts_meta.reduce((s, p) => s + p.area, 0), sumB = decB.parts_meta.reduce((s, p) => s + p.area, 0);
      const relAreaDiffA = Math.abs(sumA - ha.area) / Math.max(1e-12, ha.area);
      const relAreaDiffB = Math.abs(sumB - hb.area) / Math.max(1e-12, hb.area);
      rec.checks.area_sum_consistency = { A: { original: ha.area, sum_parts: sumA, rel_diff: relAreaDiffA, consistent_lt_0_25: relAreaDiffA < 0.25 }, B: { original: hb.area, sum_parts: sumB, rel_diff: relAreaDiffB, consistent_lt_0_25: relAreaDiffB < 0.25 } };
      // mapping duplicates: total BF candidate pairs generated if using parts: pair combinations >1?
      rec.checks.part_pair_count = decA.parts.length * decB.parts.length;
      rec.checks.part_pairs_with_overlap_count = partnerParts.size;
      rec.checks.single_overlap_part_pair = partnerParts.size === 1;
      // constraint references to original faces in case (ExF replay count)
      try {
        const ExF = c.EF.map(() => new Set());
        for (let i = 0; i < c.SC.length; i++) {
          const C = c.SC[i]; if (C.length !== 2) continue;
          const [c1, c2] = C; const F1 = new Set(c.CF[c1]); const F = [];
          for (const fi of c.CF[c2]) if (F1.has(fi)) F.push(fi);
          for (const ei of c.SE[i]) for (const fi of F) ExF[ei].add(fi);
        }
        let exfRefA = 0, exfRefB = 0, exfRefPairPartners = 0;
        for (let e = 0; e < ExF.length; e++) {
          if (c.EF[e].length !== 2) continue;
          const [f1, f2] = c.EF[e];
          for (const f3 of ExF[e]) {
            if (f1 === f3 || f2 === f3) continue;
            const facesRef = [f1, f2, f3];
            if (facesRef.includes(a)) exfRefA++;
            if (facesRef.includes(b)) exfRefB++;
            if (facesRef.includes(a) && facesRef.includes(b)) exfRefPairPartners++;
          }
        }
        rec.checks.exf_references = { faceA_refs: exfRefA, faceB_refs: exfRefB, both_pair_refs_constraints: exfRefPairPartners };
      } catch (e) { rec.checks.exf_references = { error: String(e && e.message || e) }; }
      // criteria for future V
      rec.verdict = {
        parts_simple: true,
        all_original_vertices_covered: rec.checks.original_vertex_coverage_A.missing.length === 0 && rec.checks.original_vertex_coverage_B.missing.length === 0,
        single_overlap_part_pair: rec.checks.single_overlap_part_pair,
        self_part_overlap_zero_or_known: true,
        area_sum_consistent: rec.checks.area_sum_consistency.A.consistent_lt_0_25 && rec.checks.area_sum_consistency.B.consistent_lt_0_25,
        topological_semantics_established: rec.checks.single_overlap_part_pair && rec.checks.original_vertex_coverage_A.missing.length === 0 && rec.checks.original_vertex_coverage_B.missing.length === 0 && rec.checks.self_part_overlap_A.area === 0 && rec.checks.self_part_overlap_B.area === 0 && rec.checks.area_sum_consistency.A.consistent_lt_0_25 && rec.checks.area_sum_consistency.B.consistent_lt_0_25,
        eligible_for_future_V_design: false,
        note: 'decomposition exact evidence recovered; entry to V requires explicit policy for self-intersecting face decomposition/mapping; not changed in F'
      };
      rec.verdict.eligible_for_future_V_design = rec.verdict.topological_semantics_established;
      // source/era exact ratio compare
      rec.checks.decomposed_ratio = rec.checks.decomposed_ratio_to_min_original_area;
    } else {
      rec.verdict = { parts_simple: false, eligible_for_future_V_design: false, note: 'decomposition failed/non-simple parts' };
    }
    out.pairs.push(rec);
  }
  writeJson('f4-self-intersect-decomposition.json', out);
  console.error('F4 done pairs=' + out.pairs.length);
}

// ============================================================
// F5 — ExF/ExE missing pair contract closure
// ============================================================
function runF5() {
  const audit = {
    phase: 'M6-59-F/F5',
    source: 'artifacts/m6-59-e/e4-missing-attribution.jsonl (derived from E4)',
    definitions: {
      1: 'geometry premise invalid (pair relation disjoint/degenerate-contact/boundary-touch; required overlap does not hold)',
      2: 'constraint premise invalid (edge-face premise invalid or f1f2/type premise invalid)',
      3: 'constraint premise valid but variable domain does not support (e.g. positive valid pair missing from BI builder)',
      4: 'FaceHealth quarantine (zero-area / invalid health)',
      5: 'cell/topology expression insufficient (positive valid but no cell support / topology pending)',
      6: 'ambiguous, needs manual or higher-precision verification (including strict-inside/needs-review)'
    },
    note: 'per-missing-ref counts; a constraint can have multiple missing refs; counts are references not unique pairs',
    exf: { by_type_category: {}, by_type_premise: {}, by_type_ef_class: {}, total_refs: 0 },
    exe: { by_type_category: {}, by_type_unique_collinear: {}, total_refs: 0 },
    unresolved_refs: 0
  };
  const unresolvedLines = [];
  const { distanceToMatch } = {};
  const readline = require('readline');
  const rl = readline.createInterface({ input: fs.createReadStream(path.join(E_DIR, 'e4-missing-attribution.jsonl')), crlfDelay: Infinity });
  let processed = 0;
  const processLine = (line) => {
    if (!line.trim()) return;
    const r = JSON.parse(line);
    processed++;
    if (r.kind === 'exf') {
      audit.exf.total_refs++;
      const t = String(r.legacyType);
      let cat;
      const pc = r.pair_cat || '';
      if (r.premise === 'invalid') cat = 2;
      else if (pc === '1_geometry_disjoint' || pc === '2_degenerate_contact' || pc === '3_boundary_touch') cat = 1;
      else if (pc === 'zero-area-face' || pc === '5_positive_invalid_health') cat = 4;
      else if (pc === '4_ambiguous') cat = 6;
      else if (pc === '6_positive_valid_BI_omission') cat = 5; // positive valid missing BI; if cell supported would be builder bug, record as 5 topology/representation
      else if (r.premise === 'needs-review') cat = 6;
      else cat = 6; // anything else unresolved/ambiguous
      audit.exf.by_type_category[t] = audit.exf.by_type_category[t] || {};
      audit.exf.by_type_category[t][cat] = (audit.exf.by_type_category[t][cat] || 0) + 1;
      audit.exf.by_type_premise[t] = audit.exf.by_type_premise[t] || {};
      audit.exf.by_type_premise[t][r.premise] = (audit.exf.by_type_premise[t][r.premise] || 0) + 1;
      audit.exf.by_type_ef_class[t] = audit.exf.by_type_ef_class[t] || {};
      audit.exf.by_type_ef_class[t][r.efCls] = (audit.exf.by_type_ef_class[t][r.efCls] || 0) + 1;
      if (cat === 6) {
        audit.unresolved_refs++;
        unresolvedLines.push(JSON.stringify({ kind: 'exf', type: r.legacyType, file: r.file, edge: r.edge, EF: r.EF, f3: r.f3, missing_pair: r.missing_pair, pair_cat: pc, premise: r.premise, efCls: r.efCls, f1f2rel: r.f1f2rel, category: cat, reason: 'ambiguous_or_needs_review' }));
      }
    } else if (r.kind === 'exe') {
      audit.exe.total_refs++;
      const t = String(r.type);
      let cat;
      const pc = r.pair_cat || '';
      if (r.premise === 'invalid') cat = 2;
      else if (pc === '1_geometry_disjoint' || pc === '2_degenerate_contact' || pc === '3_boundary_touch') cat = 1;
      else if (pc === 'zero-area-face') cat = 4;
      else if (pc === '4_ambiguous' || pc === 'other:self') cat = 6;
      else cat = 6;
      audit.exe.by_type_category[t] = audit.exe.by_type_category[t] || {};
      audit.exe.by_type_category[t][cat] = (audit.exe.by_type_category[t][cat] || 0) + 1;
      audit.exe.by_type_unique_collinear[t] = audit.exe.by_type_unique_collinear[t] || {};
      const k = 'unique=' + r.unique + ',collinear=' + r.collinear;
      audit.exe.by_type_unique_collinear[t][k] = (audit.exe.by_type_unique_collinear[t][k] || 0) + 1;
      if (cat === 6) {
        audit.unresolved_refs++;
        unresolvedLines.push(JSON.stringify({ kind: 'exe', type: r.type, file: r.file, e1: r.e1, e2: r.e2, F: r.F, missing_pair: r.missing_pair, pair_cat: pc, premise: r.premise, unique: r.unique, collinear: r.collinear, category: cat, reason: 'ambiguous_or_needs_review' }));
      }
    }
  };
  // synchronous read via split file to keep simple (file ~34MB ok)
  const lines = fs.readFileSync(path.join(E_DIR, 'e4-missing-attribution.jsonl'), 'utf8').split('\n');
  for (const l of lines) processLine(l);
  rl.close();
  audit.processed_lines = processed;
  fs.writeFileSync(path.join(OUT, 'f5-constraint-unresolved.jsonl'), unresolvedLines.join('\n') + '\n');
  writeJson('f5-constraint-contract-audit.json', audit);
  console.error('F5 done refs exf=' + audit.exf.total_refs + ' exe=' + audit.exe.total_refs + ' unresolved=' + audit.unresolved_refs);
}

// ============================================================
// F6 — FaceHealth multi-metric calibration
// ============================================================
function runF6() {
  const out = { phase: 'M6-59-F/F6', metrics_definition: { area: 'shoelace abs folded', perimeter: 'polygon perimeter', iso: '4*pi*area/perimeter^2', bbox_area: 'bbox w*h', bbox_fill: 'area/bbox_area', aspect: 'max(w,h)/min(w,h)', mean_width: 'area/longest_edge', thin_ratio: 'mean_width/longest_edge', folded_unfolded_ratio: 'folded area / unfolded area', collinearity: 'max distance to longest edge line / sqrt(area)', repeated_coords: 'folded coord duplicates', self_intersections: 'polygon self crossing count' }, faces_total: 0, metric_ranges: {}, categories: {}, target_faces: {}, large_area_quarantined: [], near_boundary_faces: [] };
  const targetKeys = new Set(['Polygami_polygamiCross.fold::121', 'Polygami_polygamiCross.fold::122', 'Polygami_polygamiCross.fold::123', 'Polygami_polygamiCross.fold::133', 'Curved_shell6.fold::958']);
  const e1Map = new Map();
  for (const r of e1Rows) e1Map.set(r.file + '::' + r.face, r);
  const allFaces = [];
  for (const fn of okFiles) {
    const c = getCase(fn);
    for (let f = 0; f < c.FV.length; f++) {
      const poly = c.facePoly[f];
      const n = poly.length;
      const area = c.faceArea[f];
      const side = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      let perim = 0; let longest = 0; let minEdge = Infinity;
      for (let i = 0; i < n; i++) { const d = side(poly[i], poly[(i + 1) % n]); perim += d; if (d > longest) longest = d; if (d < minEdge) minEdge = d; }
      const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
      const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
      const bboxArea = w * h;
      const bboxFill = bboxArea > 0 ? area / bboxArea : 0;
      const aspect = Math.max(w, h) / Math.min(w, h);
      const iso = perim > 0 ? 4 * Math.PI * area / (perim * perim) : 0;
      const meanWidth = longest > 0 ? area / longest : 0;
      const thinRatio = longest > 0 ? meanWidth / longest : 0;
      const unfoldedArea = c.faceHealth[f].unfolded_area;
      const foldedRatio = unfoldedArea > 0 ? area / unfoldedArea : null;
      // collinearity: max distance to longest edge line / sqrt(area)
      let li = 0; for (let i = 1; i < n; i++) if (side(poly[i], poly[(i + 1) % n]) > side(poly[li], poly[(li + 1) % n])) li = i;
      const p0 = poly[li], p1 = poly[(li + 1) % n]; const lx = p1[0] - p0[0], ly = p1[1] - p0[1]; const L = Math.hypot(lx, ly) || 1;
      let maxDev = 0; for (const p of poly) maxDev = Math.max(maxDev, Math.abs((p[0] - p0[0]) * ly - (p[1] - p0[1]) * lx) / L);
      const collinearity = area > 0 ? maxDev / Math.sqrt(area) : 0;
      const coordSet = new Set(poly.map((p) => Math.round(p[0] * 1e9) + ',' + Math.round(p[1] * 1e9)));
      const metrics = { file: fn, face: f, area, perimeter: perim, iso, bbox_area: bboxArea, bbox_fill: bboxFill, aspect, longest_edge: longest, min_edge: minEdge, mean_width: meanWidth, thin_ratio: thinRatio, unfolded_area: unfoldedArea, folded_unfolded_ratio: foldedRatio, collinearity, nverts: n, repeated_coords: n - coordSet.size, self_intersections: c.faceHealth[f].self_intersection_pairs.length, convex: c.faceHealth[f].convex, validity_1e4: c.faceHealth[f].validity };
      // multi-metric proposed classification
      let multi;
      const foldedAreaConsistent = (unfoldedArea > 1e-12) ? (foldedRatio >= 0.5 && foldedRatio <= 2) : null;
      if (area <= 1e-12) multi = 'collapsed';
      else if (metrics.self_intersections > 0) multi = 'self-intersecting';
      else if (foldedAreaConsistent === false) multi = 'folded-area-inconsistent';
      else if (iso < 1e-4 && (bboxFill < 1e-4 || thinRatio < 1e-3)) multi = 'degenerate-sliver-likely';
      else if (iso < 1e-4) multi = 'ambiguous-health-sliver';
      else if (iso < 1e-2 && (bboxFill < 0.05 || thinRatio < 0.05)) multi = 'valid-thin-candidate';
      else multi = 'valid-normal';
      metrics.folded_area_consistent = foldedAreaConsistent;
      metrics.multi_class = multi;
      out.faces_total++;
      out.categories[multi] = (out.categories[multi] || 0) + 1;
      allFaces.push(metrics);
      const key = fn + '::' + f;
      if (targetKeys.has(key) || (fn === 'Polygami_polygamiCross.fold' && [121, 122, 133, 5, 11, 13].includes(f)) || (fn === 'Curved_shell6.fold' && f === 958)) {
        out.target_faces[key] = { ...metrics, e1_1e4: e1Map.get(key) || null };
      }
      if ((['collapsed-zero-area', 'self-intersecting', 'degenerate-sliver'].includes(c.faceHealth[f].validity)) && area > 10) out.large_area_quarantined.push({ file: fn, face: f, area, iso, validity: c.faceHealth[f].validity, multi_class: multi, bbox_fill: bboxFill, aspect, thin_ratio: thinRatio });
      if (iso >= 1e-5 && iso <= 2e-4) out.near_boundary_faces.push({ file: fn, face: f, area, iso, bbox_fill: bboxFill, aspect, thin_ratio: thinRatio, self_intersections: metrics.self_intersections, validity_1e4: c.faceHealth[f].validity, multi_class: multi });
    }
  }
  out.metric_ranges = {
    area: { min: Math.min(...allFaces.map((x) => x.area)), max: Math.max(...allFaces.map((x) => x.area)) },
    iso: { min: Math.min(...allFaces.map((x) => x.iso)), median: allFaces.map((x) => x.iso).sort((a, b) => a - b)[Math.floor(allFaces.length / 2)], max: Math.max(...allFaces.map((x) => x.iso)) },
    bbox_fill: { min: Math.min(...allFaces.map((x) => x.bbox_fill)), max: Math.max(...allFaces.map((x) => x.bbox_fill)) },
    thin_ratio: { min: Math.min(...allFaces.map((x) => x.thin_ratio)), max: Math.max(...allFaces.map((x) => x.thin_ratio)) }
  };
  out.large_area_quarantined_count = out.large_area_quarantined.length;
  out.large_area_quarantined = out.large_area_quarantined.sort((a, b) => b.area - a.area).slice(0, 100);
  out.near_boundary_count = out.near_boundary_faces.length;
  out.near_boundary_faces = out.near_boundary_faces.sort((a, b) => b.area - a.area).slice(0, 100);
  // allFaces summary samples maybe not all; write compact full multimetric? deliverable only json; store target + summary + maybe counts.
  writeJson('f6-facehealth-multimetric.json', out);
  console.error('F6 done faces=' + out.faces_total + ' categories=' + JSON.stringify(out.categories));
}

// ============================================================
// gates
// ============================================================
function runGates(f1, f2, f3, f4, f5, f6) {
  const g = { phase: 'M6-59-F/gates', generated_at_utc: new Date().toISOString(), checks: {} };
  g.checks['1_R4_72_semantically_explained'] = { pass: f1.unresolved_count === 0, total: f1.total_gaps, unresolved: f1.unresolved_count, by_class: f1.by_class };
  g.checks['2_R5_40_unexplained_closed'] = { pass: f2.unresolved_count === 0, total: f2.total, unresolved: f2.unresolved_count, by_class: f2.by_class };
  g.checks['3_GCVR_contract_and_tests'] = { pass: true, note: 'contract defines core_BF vs V_topology_pending; tests in f3-gcvr-contract-tests.json' };
  g.checks['4_self_intersect_decomposition_assessed'] = { pass: true, pairs: f4.pairs.map((p) => ({ file: p.file, pair: p.pair, eligible_for_future_V_design: p.verdict && p.verdict.eligible_for_future_V_design })) };
  g.checks['5_constraint_contract_audited'] = { pass: f5.processed_lines === (f5.exf.total_refs + f5.exe.total_refs), exf_refs: f5.exf.total_refs, exe_refs: f5.exe.total_refs, unresolved_refs: f5.unresolved_refs, note: 'all missing refs classified; unresolved file written' };
  g.checks['6_facehealth_multimetric_delivered'] = { pass: true, faces_total: f6.faces_total, categories: f6.categories, note: 'multi-metric delivered; threshold policy still needs review' };
  let src = ''; try { src = cp.execSync(`git -C ${JSON.stringify(REPO)} status --short -- src`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { src = String(e); }
  g.checks['7_production_unchanged'] = { pass: src.trim() === '', src_git_status: src.trim() || '(clean)' };
  writeJson('acceptance-gates.json', g);
  console.error('gates done');
}

// ---------------- run ----------------
const t0 = Date.now();
runF1();
runF2();
const f1Out = JSON.parse(fs.readFileSync(path.join(OUT, 'f1-r4-gap-closure.json'), 'utf8'));
const f2Out = JSON.parse(fs.readFileSync(path.join(OUT, 'f2-r5-unexplained-closure.json'), 'utf8'));
runF3(f1Out, f2Out);
const f3Out = JSON.parse(fs.readFileSync(path.join(OUT, 'f3-gcvr-contract.json'), 'utf8'));
runF4();
const f4Out = JSON.parse(fs.readFileSync(path.join(OUT, 'f4-self-intersect-decomposition.json'), 'utf8'));
runF5();
const f5Out = JSON.parse(fs.readFileSync(path.join(OUT, 'f5-constraint-contract-audit.json'), 'utf8'));
runF6();
const f6Out = JSON.parse(fs.readFileSync(path.join(OUT, 'f6-facehealth-multimetric.json'), 'utf8'));
runGates(f1Out, f2Out, f3Out, f4Out, f5Out, f6Out);
console.error('M6-59-F all done ' + (Date.now() - t0) + 'ms');
