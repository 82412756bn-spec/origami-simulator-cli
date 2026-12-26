/**
 * 面片（faces）重叠检测
 *
 * 背景：下游折叠模拟假定面片是纸的划分（互不重叠），重叠会让层序/厚度计算失真。
 */
const { detectFaceOverlaps } = require('../../src/utils/face-overlap');

describe('面片重叠检测', () => {
  test('两个完全重合的面 → 判为重叠', () => {
    const fold = {
      vertices_coords: [[0, 0], [1, 0], [1, 1], [0, 1]],
      faces_vertices: [[0, 1, 2, 3], [0, 1, 2, 3]],
    };
    const r = detectFaceOverlaps(fold);
    expect(r.faces).toBe(2);
    expect(r.overlaps.length).toBe(1);
    expect(r.ok).toBe(false);
  });

  test('两个相邻不重叠的面 → 通过', () => {
    const fold = {
      vertices_coords: [[0, 0], [1, 0], [1, 1], [0, 1], [2, 0], [2, 1]],
      faces_vertices: [[0, 1, 2, 3], [1, 4, 5, 2]],
    };
    const r = detectFaceOverlaps(fold);
    expect(r.overlaps.length).toBe(0);
    expect(r.ok).toBe(true);
  });

  test('没有 faces → 不报错', () => {
    const r = detectFaceOverlaps({ vertices_coords: [[0, 0], [1, 1]], faces_vertices: [] });
    expect(r.faces).toBe(0);
    expect(r.ok).toBe(true);
  });
});
