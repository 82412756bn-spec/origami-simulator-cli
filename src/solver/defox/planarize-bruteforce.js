/**
 * planarize-bruteforce —— 暴力（O(n²)）平面图化，替代 DEFOX 的 L_2_V_EV_EL（实验，不接入主流程）
 *
 * 输入 L = 线段数组，每条 [ [x,y], [x,y] ]
 * 输出 [P, SP, SE, eps_i]（与 X.L_2_V_EV_EL 同格式）：
 *   P   顶点坐标数组（吸附后的代表点）
 *   SP  切分后段的索引对 [i, j]（去重 + 字典序排序）
 *   SE  每条段 → 覆盖它的原 L line 索引（排序）
 *   eps_i  选中的 eps 指数（eps = d / 2^eps_i）—— 这里直接用来回算的整数
 *
 * 流程（不依赖 sweep / 树）：
 *   1. 端点为候选点；两两求交 → 真交点也加入候选点
 *   2. 以 eps 网格 + 并查集吸附（等价类取代表坐标）
 *   3. 每条 line 收集「在它上面」的点（自己的端点 + 交点 + 容差内的其他点 → 覆盖 T 形接头）
 *   4. 按参数排序 → 相邻点连边；同一边由多条 line 覆盖则合并 SE
 *   5. SP 字典序排序
 */

'use strict';

function planarizeLines(L, eps, tau) {
  const TAU = tau === undefined ? eps : tau;
  const n = L.length;
  if (n === 0) return [[], [], [], 0];

  const d = Math.min(...L.map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1])));
  const eps_i = d > 0 && eps > 0 ? Math.round(Math.log2(d / eps)) : 0;

  // ---- 1. 候选点 ----
  const raw = [];                    // {x,y}
  const endIds = [];                 // line -> [idA, idB]
  for (let i = 0; i < n; i++) {
    const a = raw.length; raw.push({ x: L[i][0][0], y: L[i][0][1] });
    const b = raw.length; raw.push({ x: L[i][1][0], y: L[i][1][1] });
    endIds.push([a, b]);
  }

  const interOf = new Map();         // line -> Set(rawId)
  const addInter = (li, id) => {
    if (!interOf.has(li)) interOf.set(li, new Set());
    interOf.get(li).add(id);
  };

  for (let i = 0; i < n; i++) {
    const [ax, ay] = L[i][0], [bx, by] = L[i][1];
    const dx1 = bx - ax, dy1 = by - ay;
    for (let j = i + 1; j < n; j++) {
      const [cx, cy] = L[j][0], [dx2, dy2] = [L[j][1][0] - cx, L[j][1][1] - cy];
      const den = dx1 * dy2 - dx2 * dy1;
      if (Math.abs(den) < eps * eps) continue;      // 平行/共线
      const t = ((cx - ax) * dy2 - (cy - ay) * dx2) / den;
      const u = ((cx - ax) * dy1 - (cy - ay) * dx1) / den;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const id = raw.length;
      raw.push({ x: ax + t * dx1, y: ay + t * dy1 });
      addInter(i, id); addInter(j, id);
    }
  }

  // ---- 2. 吸附（并查集：网格哈希）----
  const parent = raw.map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[b] = a; };
  const cell = eps;
  const grid = new Map();
  const gkey = (x, y) => Math.round(x / cell) + ':' + Math.round(y / cell);
  for (let i = 0; i < raw.length; i++) {
    const gx = Math.round(raw[i].x / cell), gy = Math.round(raw[i].y / cell);
    for (let ddx = -1; ddx <= 1; ddx++) for (let ddy = -1; ddy <= 1; ddy++) {
      const arr = grid.get((gx + ddx) + ':' + (gy + ddy));
      if (!arr) continue;
      for (const j of arr) if (Math.hypot(raw[i].x - raw[j].x, raw[i].y - raw[j].y) <= eps) uni(i, j);
    }
    const k = gkey(raw[i].x, raw[i].y);
    if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i);
  }
  // 代表坐标（用簇内第一个）
  const repOf = new Map();
  const P = [];
  const idOf = new Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    const r = find(i);
    let pidx = repOf.get(r);
    if (pidx === undefined) { pidx = P.length; P.push([raw[i].x, raw[i].y]); repOf.set(r, pidx); }
    idOf[i] = pidx;
  }

  // ---- 3. 每条 line 上的点（参数 t 集合）----
  // 通过：自己的端点、交点、以及「任一点到 line 距离 < eps」的其它点（T 形接头）
  const perLine = new Map();     // line -> Map(pointIndex -> t)
  {
    let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
    for (const p of P) { if (p[0] < xmin) xmin = p[0]; if (p[0] > xmax) xmax = p[0]; if (p[1] < ymin) ymin = p[1]; if (p[1] > ymax) ymax = p[1]; }
    const cell2 = Math.max((xmax - xmin) / 64, (ymax - ymin) / 64, eps);
    const pg = new Map();
    for (let k = 0; k < P.length; k++) {
      const gx = Math.floor(P[k][0] / cell2), gy = Math.floor(P[k][1] / cell2);
      const kk = gx + ':' + gy;
      if (!pg.has(kk)) pg.set(kk, []);
      pg.get(kk).push(k);
    }
    const put = (i, k, t) => {
      if (!perLine.has(i)) perLine.set(i, new Map());
      const m = perLine.get(i);
      const prev = m.get(k);
      if (prev === undefined || Math.abs(t - 0.5) < Math.abs(prev - 0.5)) m.set(k, Math.max(0, Math.min(1, t)));
    };
    for (let i = 0; i < n; i++) {
      const [ax, ay] = L[i][0], [bx, by] = L[i][1];
      const dx = bx - ax, dy = by - ay;
      const L2 = dx * dx + dy * dy;
      if (L2 === 0) continue;
      const x0 = Math.min(ax, bx) - eps, x1 = Math.max(ax, bx) + eps;
      const y0 = Math.min(ay, by) - eps, y1 = Math.max(ay, by) + eps;
      const gx0 = Math.floor(x0 / cell2), gx1 = Math.floor(x1 / cell2);
      const gy0 = Math.floor(y0 / cell2), gy1 = Math.floor(y1 / cell2);
      for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) {
        const arr = pg.get(gx + ':' + gy);
        if (!arr) continue;
        for (const k of arr) {
          const X = P[k][0], Y = P[k][1];
          const t = ((X - ax) * dx + (Y - ay) * dy) / L2;
          if (t < 0 || t > 1) continue;
          const px = ax + t * dx, py = ay + t * dy;
          if (Math.hypot(X - px, Y - py) <= TAU) put(i, k, t);
        }
      }
    }
  }
  // ---- 4. 切分 + 去重 + 合并 SE ----
  const edgeMap = new Map();     // "a-b" -> Set(line)
  for (const [i, m] of perLine) {
    const arr = [...m.entries()].sort((a, b) => a[1] - b[1]).map(([k]) => k);
    for (let q = 0; q + 1 < arr.length; q++) {
      const a = arr[q], b = arr[q + 1];
      if (a === b) continue;
      const key = a < b ? a + '_' + b : b + '_' + a;
      if (!edgeMap.has(key)) edgeMap.set(key, new Set());
      edgeMap.get(key).add(i);
    }
  }

  // ---- 5. 输出 SP / SE ----
  const keys = [...edgeMap.keys()].map((k) => k.split('_').map(Number));
  keys.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
  const SP = keys;
  const SE = keys.map((k) => [...edgeMap.get(k[0] < k[1] ? k[0] + '_' + k[1] : k[1] + '_' + k[0])].sort((x, y) => x - y));

  return [P, SP, SE, eps_i];
}

module.exports = { planarizeLines };
