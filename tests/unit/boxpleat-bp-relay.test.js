'use strict';

/**
 * Tests for the ported BP Studio relayOntoKept (searchUtils/relay.ts).
 */

const { relayOntoKept, CornerType } = require('../../src/boxpleat/bp/relay');

describe('BP relayOntoKept', () => {
  function overlaps() {
    const o0 = {
      id: 0, ox: 1, oy: 5, parent: 0,
      c: [
        { type: CornerType.flap, e: 1, q: 2 },
        { type: CornerType.side },
        { type: CornerType.flap, e: 2, q: 0 },
        { type: CornerType.side },
      ],
    };
    const o1 = {
      id: 1, ox: 4, oy: 2, parent: 2,
      c: [
        { type: CornerType.flap, e: 1, q: 1 },
        { type: CornerType.side },
        { type: CornerType.flap, e: 3, q: 3 },
        { type: CornerType.side },
      ],
    };
    return { o0, o1 };
  }

  test('relay onto narrower only (s = LL)', () => {
    const { o0, o1 } = overlaps();
    const far = (o) => (o === o0 ? 2 : 3);
    relayOntoKept(o1, 2 /* LL */, o0, undefined, far);

    expect(o1.ox).toBe(3); // 4 - 1
    expect(o1.oy).toBe(2);
    // joint corner LL -> internal to target at side corner q=LR(3)
    expect(o1.c[2]).toEqual({ type: CornerType.internal, e: 0, q: 3 });
    // b = (2+3)%4 = 1 (UL) -> intersection with far flap of narrow
    expect(o1.c[1]).toEqual({ type: CornerType.intersection, e: far(o0) });
    // target socket back
    expect(o0.c[3]).toEqual({ type: CornerType.socket, e: 1, q: 2 });
    expect(o1.shift).toBeUndefined(); // s != UR
  });

  test('relay onto wider only (s = UR) sets shift', () => {
    const { o0, o1 } = overlaps();
    const far = () => 9;
    relayOntoKept(o0, 0 /* UR */, undefined, o1, far);

    expect(o0.ox).toBe(1);
    expect(o0.oy).toBe(5 - 2); // 5 - wide.oy(2)
    // b = (0+3)%4 = 3 (LR), d = opposite(b) = 1 (UL)
    expect(o0.c[0]).toEqual({ type: CornerType.internal, e: 1, q: 3 });
    expect(o0.c[1]).toEqual({ type: CornerType.intersection, e: 9 });
    expect(o1.c[3]).toEqual({ type: CornerType.socket, e: 0, q: 0 });
    expect(o0.shift).toEqual({ x: 0, y: 2 });
  });
});
