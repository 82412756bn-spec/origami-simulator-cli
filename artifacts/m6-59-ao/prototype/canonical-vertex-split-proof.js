'use strict';
/**
 * M6-59-AO — Canonical vertex split / point_comp operational causality helpers.
 */
function pointComp(a, b, eps) {
  const dx = a[0] - b[0], dy = a[1] - b[1];
  if (Math.abs(dy) > eps) return dy < 0 ? -1 : 1;
  if (Math.abs(dx) > eps) return dx < 0 ? -1 : 1;
  return 0;
}
function pairMatrix(events, eps) {
  const rows = [];
  for (let i = 0; i < events.length; i++) for (let j = i + 1; j < events.length; j++) {
    const a = events[i].raw_point, b = events[j].raw_point;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const dist = Math.hypot(dx, dy);
    const pc = pointComp(a, b, eps);
    let boxClass;
    const withinX = Math.abs(dx) <= eps, withinY = Math.abs(dy) <= eps;
    if (pc === 0) boxClass = 'point_comp_equal_epsilon_box';
    else if (Math.abs(dx) > eps) boxClass = 'ordered_by_x_gap_gt_eps';
    else boxClass = 'ordered_by_y_gap_gt_eps';
    rows.push({ i, j, dx, dy, distance: dist, distance_over_eps: dist / eps, abs_dx_gt_eps: Math.abs(dx) > eps, abs_dy_gt_eps: Math.abs(dy) > eps, point_comp: pc, box_class: boxClass });
  }
  return rows;
}
function nonTransitiveTriples(events, eps) {
  const out = [];
  for (let i = 0; i < events.length; i++) for (let j = 0; j < events.length; j++) for (let k = 0; k < events.length; k++) {
    if (i === j || j === k || i === k) continue;
    const a = events[i].raw_point, b = events[j].raw_point, c = events[k].raw_point;
    const ab = pointComp(a, b, eps), bc = pointComp(b, c, eps), ac = pointComp(a, c, eps);
    if (ab === 0 && bc === 0 && ac !== 0) out.push({ i, j, k, ab, bc, ac });
  }
  return out;
}
module.exports = { pointComp, pairMatrix, nonTransitiveTriples };
