'use strict';

/**
 * R11 regression: Repository must apply BP's `$toOrientedJSON` normalization
 * (repository.ts:108) to the junction set it is given — even when the caller
 * feeds raw `computeJunctions` output (mixed f.x) directly, bypassing the
 * stretch layer.
 *
 * Before this fix (commit before 6829a3c..orientation), `new Repository` kept
 * each junction's OWN f.x as-is: junctions whose f.x disagreed with the
 * reference stayed un-oriented, so the config generator's joint-corner branch
 * (UR/LL, keyed on c[0]) produced id-dependent config counts. The threeFlap
 * scenario makes this visible because its raw junctions carry mixed f.x:
 *
 *   raw (computeJunctions, threeFlap)          after Repository normalize
 *   j0 f.x=-1 c0e=1 c2e=2  f={-1,-1}      ->  j0 f.x=-1 c0e=1 c2e=2  f={-1,-1}
 *   j1 f.x=-1 c0e=1 c2e=3  f={-1,+1}      ->  j1 f.x=-1 c0e=1 c2e=3  f={-1,+1}
 *   j2 f.x=+1 c0e=2 c2e=3  f={+1,+1}      ->  j2 f.x=-1 c0e=3 c2e=2  f={-1,-1}
 *                                              (reference j0.f={-1,-1}; j2 f.x
 *                                              differs -> c[0]<->c[2] swapped,
 *                                              f set to reference)
 *
 * The swap is the exact BP $toOrientedJSON contract (validJunction.ts:237):
 *   if(result.f.x !== f.x){ result.f = f; [c[0],c[2]] = [c[2],c[0]]; }
 */

const { buildTree } = require('../../src/boxpleat/bp/tree');
const JT = require('../../src/boxpleat/bp/junctionTask');
const C = require('../../src/boxpleat/bp/configuration');

function threeFlapRawJunctions() {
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
  const junctions = js.map((j) => ({
    ...j.toJSON(),
    tip: { x: j.$tip.x, y: j.$tip.y },
  }));
  return { t, raw: js, junctions };
}

describe('Repository $toOrientedJSON normalization (raw computeJunctions input)', () => {
  test('reference f = first junction; all junctions re-oriented to it', () => {
    const { t, junctions } = threeFlapRawJunctions();
    const repo = new C.Repository(junctions, t);
    // Reference is the first raw junction's f (BP repository.ts:108).
    expect(repo.f).toEqual({ x: -1, y: -1 });
    // Every oriented junction now shares the reference f.x.
    expect(repo.junctions.length).toBe(3);
    for (const j of repo.junctions) {
      expect(j.f.x).toBe(-1);
    }
  });

  test('junction whose own f.x differed from reference is c[0]<->c[2] swapped', () => {
    const { t, raw, junctions } = threeFlapRawJunctions();
    const repo = new C.Repository(junctions, t);
    // raw j2 had f.x=+1 (the only one differing from reference f.x=-1),
    // c[0].e=2 / c[2].e=3. After normalization it must be swapped:
    // c[0].e=3 / c[2].e=2, and f set to the reference {x:-1,y:-1}.
    const rawJ2 = raw[2];
    expect(rawJ2.$f.x).toBe(1); // precondition: this is the mixed one
    const j2 = repo.junctions[2];
    expect(j2.f).toEqual({ x: -1, y: -1 }); // reference, not its own {+1,+1}
    expect(j2.c[0].e).toBe(3); // was 2 -> swapped
    expect(j2.c[2].e).toBe(2); // was 3 -> swapped
  });

  test('junctions whose own f.x already matched reference are left un-swapped', () => {
    const { t, junctions } = threeFlapRawJunctions();
    const repo = new C.Repository(junctions, t);
    // j0 / j1 had f.x=-1 == reference -> c order preserved, own f.y kept.
    expect(repo.junctions[0].c[0].e).toBe(1);
    expect(repo.junctions[0].c[2].e).toBe(2);
    expect(repo.junctions[0].f).toEqual({ x: -1, y: -1 });
    expect(repo.junctions[1].c[0].e).toBe(1);
    expect(repo.junctions[1].c[2].e).toBe(3);
    expect(repo.junctions[1].f).toEqual({ x: -1, y: 1 }); // own y preserved
  });
});
