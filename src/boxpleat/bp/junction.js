// @ts-nocheck
'use strict';

/**
 * Port of BP Studio's junction creation (junction.ts factory).
 * Source: https://github.com/bp-studio/box-pleating-studio
 *         src/core/design/layout/junction/junction.ts (MIT)
 *
 * The ValidJunction / InvalidJunction classes live in ./validJunction and
 * ./invalidJunction (faithful ports of BP's validJunction.ts /
 * invalidJunction.ts) and are re-exported here for consumers that import
 * them from ./junction (as BP's junction.ts barrel does).
 *
 * Quadrant codes: BP-faithful numeric codes via makeQuadrantCode
 * ((id << 2) | q). The older {id, q} object representation used by earlier
 * partial ports is replaced; adapters (rawPiece.qOf, stretch.qcode) accept
 * both forms.
 */

const { dist } = require('./tree');
const { ValidJunction } = require('./validJunction');
const { InvalidJunction } = require('./invalidJunction');

/**
 * Creates the junction between two flaps (tree nodes), or an
 * InvalidJunction when they do not overlap validly.
 *
 * Valid iff sx > 0, sy > 0 and sx^2 + sy^2 >= d^2, where
 *   sx = max(l1 - r2, l2 - r1), sy = max(b1 - t2, b2 - t1),
 *   d  = structural distance a.$dist + b.$dist - 2*lca.$dist.
 */
function createJunction(a, b, lca) {
  if (a.id > b.id) [a, b] = [b, a];
  const d = dist(a, b, lca);

  const [t1, r1, b1, l1] = a.$AABB.$toValues();
  const [t2, r2, b2, l2] = b.$AABB.$toValues();

  const x = l2 - r1;
  const y = b2 - t1;
  const sx = Math.max(l1 - r2, x);
  const sy = Math.max(b1 - t2, y);
  if (sx <= 0 || sy <= 0 || sx * sx + sy * sy < d * d) {
    return new InvalidJunction(a, b, d);
  }

  const s = { x: sx, y: sy };
  const o = { x: d - sx, y: d - sy };
  const f = { x: Math.sign(x), y: Math.sign(y) };
  const dir = (f.x === f.y ? 0 : 1) + (y > 0 ? 0 : 2);
  const tip = a.$AABB.$points[dir];

  return new ValidJunction(a, b, { lca, s, o, f, dir, tip });
}

module.exports = { createJunction, ValidJunction, InvalidJunction, dist };