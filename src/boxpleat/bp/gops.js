// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's GOPS (Generalized Offset Pythagorean Stretch) generator.
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/math/gops.ts (MIT)
 *
 * generate(ox, oy, sx) yields pieces { ox, oy, u, v } with u*v = ox*oy/2,
 * ordered from the "most efficient" (u near sqrt(halfArea)) outwards, with
 * sx = u + v + oy; only pieces with sx <= given limit are yielded.
 */

function gcd(a, b) {
  if (a === 0 && b === 0) return 1;
  if (a < 0) a = -a;
  if (b < 0) b = -b;
  while (a && b) {
    a %= b;
    if (a) b %= a;
  }
  return a ? a : b;
}

function reduceInt(a, b) {
  const g = gcd(a, b);
  return [a / g, b / g, g];
}

const Memo = new Map();

function getOrderedKey(ox, oy) {
  // BP getOrderedKey(key1, key2) = key1 << 16 | key2 — ORDERED, not symmetric
  return `${ox},${oy}`;
}

function rank(p) {
  const r1 = reduceInt(p.oy + p.v, p.oy)[0];
  const r2 = reduceInt(p.ox + p.u, p.ox)[0];
  return Math.max(r1, r2);
}

function* generate(ox, oy, sx = Number.POSITIVE_INFINITY) {
  if (ox % 2 && oy % 2) return;

  const memo = getOrCreateMemo(ox, oy);
  for (const m of memo) {
    if (m.sx <= sx) yield m.p;
    else break;
  }
}

function getOrCreateMemo(ox, oy) {
  const key = getOrderedKey(ox, oy);
  const exist = Memo.get(key);
  if (exist) return exist;

  const halfArea = (ox * oy) / 2;
  const array = [];
  for (let u = Math.floor(Math.sqrt(halfArea)); u > 0; u--) {
    if (halfArea % u === 0) {
      const v = halfArea / u;
      if (u === v) {
        addMemo({ ox, oy, u, v }, array);
      } else {
        const p1 = { ox, oy, u, v };
        const p2 = { ox, oy, u: v, v: u };
        const r1 = rank(p1);
        const r2 = rank(p2);
        if (r1 > r2) {
          addMemo(p2, array);
          addMemo(p1, array);
        } else {
          addMemo(p1, array);
          addMemo(p2, array);
        }
      }
    }
  }
  Memo.set(key, array);
  return array;
}

function addMemo(p, array) {
  array.push({ p, sx: p.u + p.v + p.oy });
}

module.exports = { generate, rank };
