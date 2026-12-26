// @ts-nocheck
'use strict';

/**
 * Dinosaur BP-style layout (T-066): convert `dinosaur-layout.json` into the
 * BP Studio input (tree edges + flap rectangles) and build the tree.
 */

const layout = require('./dinosaur-layout.json');
const { buildTree } = require('./tree');

/** BP Studio input: edges [{n1,n2,length}] + flaps [{id,x,y,width,height}] */
function toBPInput(l = layout) {
  const edges = l.flaps.map((f) => ({ n1: l.root, n2: f.id, length: f.radius }));
  const flaps = l.flaps.map((f) => ({
    id: f.id,
    x: f.x,
    y: f.y,
    width: 0,
    height: 0,
  }));
  return { edges, flaps };
}

function buildDinosaurTree(l = layout) {
  const { edges, flaps } = toBPInput(l);
  return buildTree(edges, flaps);
}

module.exports = { layout, toBPInput, buildDinosaurTree };
