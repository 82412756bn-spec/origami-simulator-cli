/**
 * faceOrders 自洽检查（FOLD v1.2 面层序）
 *
 * faceOrders: [[f, g, s], ...]  s=+1 → f 在 g 上面；s=-1 → f 在 g 下面；s=0 → 未知
 *
 * 检什么：
 *   - invalid   ：条目格式错误（非 3 元组 / 面 id 越界 / s ∉ {-1,0,1}）
 *   - self      ：f === g（自指，无意义）
 *   - conflict  ：同一对面同时被断言"上"和"下"（a>b 且 b>a）
 *   - cycle     ：层序有向图（a→b 表示 a 在上）存在环（传递性矛盾）
 *
 * 不检什么：
 *   - 是否与几何/约束一致（那是 DEFOX flat-folder 的 CSP / infer 的活，不在这里）
 */

'use strict';

/**
 * @param {Array} faceOrders
 * @param {number} nFaces - faces_vertices.length
 * @returns {{invalid:number, self:number, conflict:number, cycle:boolean, pairs:number}}
 */
function analyzeFaceOrders(faceOrders, nFaces) {
  const fo = Array.isArray(faceOrders) ? faceOrders : [];
  let invalid = 0, self = 0;
  const dir = new Map(); // "a>b" -> true（a 在 b 上）

  for (const o of fo) {
    if (!Array.isArray(o) || o.length !== 3) { invalid++; continue; }
    const [f, g, s] = o;
    if (!(Number.isInteger(f) && f >= 0 && f < nFaces)) { invalid++; continue; }
    if (!(Number.isInteger(g) && g >= 0 && g < nFaces)) { invalid++; continue; }
    if (!(s === -1 || s === 0 || s === 1)) { invalid++; continue; }
    if (f === g) { self++; continue; }
    if (s === 0) continue;
    const above = s === 1 ? f : g;
    const below = s === 1 ? g : f;
    dir.set(`${above}>${below}`, true);
  }

  // conflict: 同时存在 a>b 与 b>a
  let conflict = 0;
  for (const k of dir.keys()) {
    const [a, b] = k.split('>').map(Number);
    if (dir.has(`${b}>${a}`)) conflict++;
  }
  conflict = conflict / 2; // 每对 count 两次

  // cycle: 有向图找环（Kahn 拓扑排序）
  const adj = new Map();
  const indeg = new Map();
  const touch = (v) => { if (!adj.has(v)) { adj.set(v, []); indeg.set(v, 0); } };
  for (const k of dir.keys()) {
    const [a, b] = k.split('>').map(Number);
    touch(a); touch(b);
    adj.get(a).push(b);
    indeg.set(b, indeg.get(b) + 1);
  }
  const queue = [];
  for (const [v, d] of indeg) if (d === 0) queue.push(v);
  let seen = 0;
  while (queue.length) {
    const v = queue.shift(); seen++;
    for (const to of adj.get(v) || []) {
      indeg.set(to, indeg.get(to) - 1);
      if (indeg.get(to) === 0) queue.push(to);
    }
  }
  const cycle = seen < adj.size;

  return { invalid, self, conflict, cycle, pairs: dir.size };
}

/**
 * FOLD v1.2 `faceOrders`（[[f, g, s]]）→ 每个面的整数层号（1 = 最底）。
 *
 * 给 `fold-analyzer.analyzeLayers()` 用（它原先只认 snake 的 `face_orders` 整数数组）。
 * s=+1 → f 在 g 上（f 层号更大）；s=-1 → g 在 f 上；s=0 → 无约束。
 *
 * @param {Array} faceOrders
 * @param {number} nFaces
 * @returns {number[]|null} 层号数组；有环/不一致 → null
 */
function faceOrdersToLayers(faceOrders, nFaces) {
  const fo = Array.isArray(faceOrders) ? faceOrders : [];
  const layers = new Array(nFaces).fill(1);
  const adj = new Map();     // below -> [above...]
  const indeg = new Map();
  for (let i = 0; i < nFaces; i++) { adj.set(i, []); indeg.set(i, 0); }

  for (const o of fo) {
    if (!Array.isArray(o) || o.length !== 3) continue;
    const [f, g, s] = o;
    if (!Number.isInteger(f) || !Number.isInteger(g)) continue;
    if (f < 0 || f >= nFaces || g < 0 || g >= nFaces || f === g) continue;
    if (s === 0) continue;
    const above = s === 1 ? f : g;
    const below = s === 1 ? g : f;
    adj.get(below).push(above);
    indeg.set(above, indeg.get(above) + 1);
  }

  const q = [];
  for (const [v, d] of indeg) if (d === 0) q.push(v);
  let seen = 0;
  for (let qi = 0; qi < q.length; qi++) {
    const v = q[qi]; seen++;
    for (const a of adj.get(v)) {
      if (layers[a] < layers[v] + 1) layers[a] = layers[v] + 1;
      indeg.set(a, indeg.get(a) - 1);
      if (indeg.get(a) === 0) q.push(a);
    }
  }
  if (seen < nFaces) return null;   // 有环 → 分不了层
  return layers;
}

module.exports = { analyzeFaceOrders, faceOrdersToLayers };
