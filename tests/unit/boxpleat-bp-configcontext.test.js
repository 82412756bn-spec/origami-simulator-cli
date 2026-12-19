'use strict';

/**
 * Tests for the ConfigGeneratorContext refactor (BP configGeneratorContext.ts)
 * and singleConfigGenerator on the threeFlap oracle.
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');

function threeFlapRepo() {
  const t = buildTree(
    [
      { n1: 0, n2: 1, length: 2 },
      { n1: 0, n2: 2, length: 8 },
      { n1: 0, n2: 3, length: 2 },
    ],
    [
      { id: 1, x: 9, y: 5, width: 0, height: 0 },
      { id: 2, x: 0, y: 0, width: 0, height: 0 },
      { id: 3, x: 6, y: 8, width: 0, height: 0 },
    ]
  );
  const js = JT.computeJunctions(t).filter((j) => j.$valid);
  const jj = js.map(C.junctionToJSON);
  return { junctions: jj, f: jj[0].f, origin: { x: jj[0].tip.x, y: jj[0].tip.y }, tree: t };
}

describe('BP ConfigGeneratorContext', () => {
  test('cleanUp replaces negative overlap ids with overlap indices', () => {
    const parts = [
      {
        overlaps: [
          { id: -1, c: [{ type: 4 }, { type: 2 }, { type: 4 }, { type: 2 }], ox: 1, oy: 1 },
        ],
      },
    ];
    C.cleanUp(parts);
    expect(parts[0].overlaps[0].id).toBeUndefined();
  });

  test('$make builds a Configuration from partitions (overlap id cleaned)', () => {
    const repo = threeFlapRepo();
    const ctx = new C.ConfigGeneratorContext(repo);
    const overlap = ctx.$toOverlap(repo.junctions[0], 0);
    expect(overlap.id).toBe(-1);
    const config = ctx.$make([{ overlaps: [overlap] }], true);
    expect(config).toBeInstanceOf(C.Configuration);
    expect(config.$overlaps[0].id).toBeUndefined();
  });

  test('threeFlap: each junction yields 1 single-junction config in singleMode context', () => {
    const repo = threeFlapRepo();
    for (let i = 0; i < repo.junctions.length; i++) {
      const ctx = new C.ConfigGeneratorContext(repo);
      ctx.singleMode = true;
      const configs = [...C.singleConfigGenerator(ctx, i)];
      expect(configs.length).toBe(1);
      expect(configs[0].$singleMode).toBe(true);
      expect(configs[0].$patterns.length).toBe(1);
      const p = configs[0].$pattern;
      expect(p.$valid).toBe(true);
      expect(p.$devices.length).toBe(1);
      expect(p.$gadgets.length).toBe(1);
      expect(p.$gadgets[0].pieces.length).toBeGreaterThanOrEqual(1);
      if (i < 2) expect(p.$gadgets[0].pieces.length).toBe(2); // kamiya half-integral
      if (i === 2) expect(p.$gadgets[0].pieces.length).toBe(1); // plain GOPS
    }
  });
});
