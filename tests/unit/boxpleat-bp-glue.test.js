'use strict';

const { glue } = require('../../src/boxpleat/bp/glue');

describe('BP glue (contour/glue.ts)', () => {
  const sq = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }];

  test('union of a square path and an adjacent rectangle', () => {
    const res = glue([sq], [{ x1: 2, y1: 0, x2: 4, y2: 2 }]);
    expect(res).not.toBeNull();
    expect(res.length).toBe(1);
    expect(res[0].length).toBe(6);
  });

  test('identical direction edges -> null', () => {
    const res = glue([sq], [{ x1: 0, y1: 0, x2: 2, y2: 2 }]);
    expect(res).toBeNull();
  });
});
