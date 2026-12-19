'use strict';

/**
 * Tests for the BP Studio port P2 (partial): GOPS generator + universal GPS
 * gadget, verified against BP Studio's twoFlap oracle
 * (test/specs/pattern/twoFlap.spec.ts: gadget has 2 pieces, slack 0.25).
 */

const { generate } = require('../../src/boxpleat/bp/gops');
const { Piece, Gadget, universalGPS, Direction } = require('../../src/boxpleat/bp/gadget');
const { buildTree, getLCA } = require('../../src/boxpleat/bp/tree');
const { createJunction } = require('../../src/boxpleat/bp/junction');
const C = require('../../src/boxpleat/bp/configuration');

describe('BP P2: gops (generalized offset Pythagorean stretch) generator', () => {
  test('both odd (1,7): no GPS piece exists', () => {
    expect([...generate(1, 7)]).toEqual([]);
  });

  test('(2,14) pieces with u*v = ox*oy/2 = 14', () => {
    const pieces = [...generate(2, 14)];
    expect(pieces.length).toBe(4);
    for (const p of pieces) expect(p.u * p.v).toBe(14);
  });

  test('(4,28) with sx bound 44 yields the two (u,v)=(8,7)/(7,8) pieces', () => {
    const pieces = [...generate(4, 28, 44)];
    expect(pieces).toEqual([
      { ox: 4, oy: 28, u: 8, v: 7 },
      { ox: 4, oy: 28, u: 7, v: 8 },
    ]);
  });
});

describe('BP P2: universal GPS gadget (two-flap oracle)', () => {
  // junction from the twoFlap oracle: o = (1,7), s.x = 11
  const it = universalGPS({ ox: 1, oy: 7 }, 11);

  test('first gadget: 2 pieces (ox 1, oy 7, u 1.75, v 2), slack [0,0,0.25,0]', () => {
    const g = it.next().value;
    expect(g.pieces.length).toBe(2);
    const p1 = g.pieces[0];
    expect(p1.ox).toBe(1);
    expect(p1.oy).toBe(7);
    expect(p1.u).toBe(1.75);
    expect(p1.v).toBe(2);
    expect(g.$slack).toEqual([0, 0, 0.25, 0]);
    expect(g.$slack).toContain(0.25); // oracle: slack includes 0.25
  });

  test('second gadget is the reversed GPS (slack on UR quadrant)', () => {
    const g2 = it.next().value;
    expect(g2.pieces.length).toBe(2);
    expect(g2.$slack).toEqual([0.25, 0, 0, 0]);
  });

  test('Gadget.$addSlack accumulates per quadrant; $reverseGPS swaps shift', () => {
    const p = new Piece({ ox: 1, oy: 7, u: 1.75, v: 2 });
    const g = new Gadget({ pieces: [p, { ox: 1, oy: 7, u: 2, v: 1.75 }] });
    expect(g.$slack).toEqual([0, 0, 0, 0]);
    g.$addSlack(Direction.LL, 0.25);
    expect(g.$slack).toEqual([0, 0, 0.25, 0]);
    const r = g.$reverseGPS();
    expect(r.pieces[0].shift).toEqual({ x: 0.25, y: 0.25 });
  });
});

describe('BP P2: single-junction Configuration/Pattern pipeline (two-flap oracle)', () => {
  function buildRepo() {
    const t = buildTree(
      [
        { n1: 0, n2: 1, length: 6 },
        { n1: 0, n2: 2, length: 6 },
      ],
      [
        { id: 1, x: 0, y: 0, width: 0, height: 0 },
        { id: 2, x: 11, y: 5, width: 0, height: 0 },
      ]
    );
    const j = createJunction(t.nodes.get(1), t.nodes.get(2), getLCA(t.nodes.get(1), t.nodes.get(2)));
    const jj = C.junctionToJSON(j);
    const repo = new C.Repository([jj], t);
    repo.$complete();
    return repo;
  }

  test("twoFlap oracle: 1 configuration, 2 patterns, 1 device", () => {
    const repo = buildRepo();
    expect(repo.$configurations.length).toBe(1);
    const config = repo.$configurations[0];
    expect(config.$patterns.length).toBe(2);
    expect(config.$length).toBe(2);
    for (const p of config.$patterns) {
      expect(p.$valid).toBe(true);
      expect(p.$devices.length).toBe(1);
      expect(p.$gadgets.length).toBe(1);
      expect(p.$gadgets[0].pieces.length).toBe(2);
      expect(p.$gadgets[0].$slack).toContain(0.25);
    }
  });

  test('junction -> JJunction JSON carries c/f/ox/oy/sx matching the oracle', () => {
    const repo = buildRepo();
    const j = repo.junctions[0];
    expect(j.ox).toBe(1);
    expect(j.oy).toBe(7);
    expect(j.sx).toBe(11);
    expect(j.f).toEqual({ x: 1, y: 1 });
    expect(j.c[0]).toEqual({ type: C.CornerType.flap, e: 1, q: 0 });
    expect(j.c[2]).toEqual({ type: C.CornerType.flap, e: 2, q: 2 });
  });
});
